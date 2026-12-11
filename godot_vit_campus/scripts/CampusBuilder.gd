extends Node3D
class_name CampusBuilder

const MANIFEST_PATH := "res://assets/campus_manifest.json"
const GRASS_SHADER := preload("res://shaders/realistic_grass.gdshader")
const WATER_SHADER := preload("res://shaders/vit_water.gdshader")

# Exact VIT Lake OSM Polygon (water surface Y = 1.05m, max central abyss depth = 12.0m)
const VIT_LAKE_SURFACE_Y := 1.05
const VIT_LAKE_MAX_DEPTH := 12.0
const VIT_LAKE_MIN := Vector2(280.0, -128.0)
const VIT_LAKE_SIZE := Vector2(202.0, 124.0)
const VIT_LAKE_POLY := [
	Vector2(280.0, -4.0),
	Vector2(295.0, -72.0),
	Vector2(318.0, -78.0),
	Vector2(336.0, -118.0),
	Vector2(348.0, -124.0),
	Vector2(445.0, -128.0),
	Vector2(468.0, -122.0),
	Vector2(482.0, -115.0),
	Vector2(425.0, -82.0),
	Vector2(355.0, -38.0),
	Vector2(286.0, -4.0),
]

@onready var world_env: WorldEnvironment = $WorldEnvironment
@onready var sun_light: DirectionalLight3D = $SunLight
@onready var moon_light: DirectionalLight3D = get_node_or_null("MoonLight")
@onready var fill_light: DirectionalLight3D = get_node_or_null("FillLight")
@onready var campus_root: Node3D = $CampusGeometry

var manifest: Dictionary = {}
var landmarks: Array = []
var loaded_chunks: Dictionary = {}

var grass_material: ShaderMaterial
var grass_multimesh_node: MultiMeshInstance3D
var water_materials: Array[ShaderMaterial] = []
var weather_controller: WeatherController = null
var _pending_road_mats: Array[BaseMaterial3D] = []
var _pending_shop_lights: Array[OmniLight3D] = []
var _pending_window_mats: Array[BaseMaterial3D] = []

var _fishes: Array[Dictionary] = []
var _fish_tick: float = 0.0
var _bird_perch_positions: Array[Vector3] = []
var _bird_streams: Array[AudioStream] = []
var _bird_players: Array[AudioStreamPlayer3D] = []
var _bird_timers: Array[float] = []
var _lake_depth_tex: ImageTexture = null
var lake_measured_max_depth: float = 0.0

var current_quality: String = "4K Ultra"
var vsync_enabled: bool = true


func _ready() -> void:
	_load_manifest()
	_configure_environment()
	_spawn_exported_campus()
	_build_deep_vit_lake_basin()
	_setup_bird_chirp_audio()
	_spawn_shop_and_canopy_lights()
	_spawn_tunnel_lights()
	_build_subway_stair_ramps_and_guardrails()
	_spawn_lake_fish()
	_spawn_lake_bubbles()
	apply_quality_preset(current_quality)
	call_deferred("_populate_gpu_grass")


func bind_weather(wc: WeatherController) -> void:
	weather_controller = wc
	if weather_controller == null:
		return
	for m in _pending_road_mats:
		weather_controller.register_road_material(m)
	for l in _pending_shop_lights:
		weather_controller.register_shop_light(l)
	for wm in _pending_window_mats:
		weather_controller.register_night_window_mat(wm)


func _load_manifest() -> void:
	if not FileAccess.file_exists(MANIFEST_PATH):
		push_error("CampusBuilder: Missing manifest at %s" % MANIFEST_PATH)
		return
	var f := FileAccess.open(MANIFEST_PATH, FileAccess.READ)
	if f == null:
		return
	var parsed = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(parsed) == TYPE_DICTIONARY:
		manifest = parsed
		landmarks = manifest.get("landmarks", [])


func _configure_environment() -> void:
	if sun_light:
		sun_light.shadow_enabled = true
		sun_light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
		sun_light.directional_shadow_max_distance = 220.0
		sun_light.directional_shadow_blend_splits = true
		sun_light.shadow_bias = 0.035
		sun_light.shadow_normal_bias = 1.4
		sun_light.shadow_blur = 1.35

	if fill_light:
		fill_light.shadow_enabled = false
		fill_light.light_energy = 0.45
		fill_light.light_color = Color(0.82, 0.90, 1.0)
		fill_light.rotation_degrees = Vector3(-34.0, 138.0, 0.0)

	if world_env and world_env.environment:
		var env := world_env.environment
		env.tonemap_mode = Environment.TONE_MAPPER_ACES
		env.tonemap_exposure = 1.05
		env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
		env.ambient_light_sky_contribution = 0.85
		env.ambient_light_energy = 1.35
		env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
		env.ssao_enabled = true
		env.ssao_radius = 1.25
		env.ssao_intensity = 0.72
		env.sdfgi_enabled = true
		env.sdfgi_use_occlusion = true
		env.sdfgi_energy = 1.25
		env.glow_enabled = true
		env.glow_intensity = 0.18
		env.glow_bloom = 0.0
		env.glow_hdr_threshold = 1.8
		env.fog_enabled = false
		env.volumetric_fog_enabled = false
		env.fog_aerial_perspective = 0.0


func _spawn_exported_campus() -> void:
	var models: Array = manifest.get("models", [])
	for entry in models:
		var id: String = str(entry.get("id", ""))
		var file_path: String = str(entry.get("file", ""))
		var category: String = str(entry.get("category", "academic"))
		if file_path.is_empty() or not ResourceLoader.exists(file_path):
			push_warning("CampusBuilder: Missing GLB resource %s" % file_path)
			continue

		var packed: PackedScene = ResourceLoader.load(file_path) as PackedScene
		if packed == null:
			continue

		var instance := packed.instantiate()
		instance.name = id
		campus_root.add_child(instance)
		loaded_chunks[id] = instance
		_process_chunk_meshes(instance, id, category)


func _process_chunk_meshes(root: Node, chunk_id: String, category: String) -> void:
	var is_terrain := chunk_id == "terrain"
	var is_roads := chunk_id == "roads_and_paths"
	var is_water_zone := chunk_id == "VIT_Lake" or chunk_id == "North_Sports_Pool_Helipad"
	var is_shop_chunk := chunk_id in [
		"Foodys_Greenos", "East_Food_Plaza", "Woodys_Garden", "Silver_Jubilee_Tower",
		"Mens_Hostels_AC", "Mens_Hostels_East_STP", "PRP_And_MGB", "Walkway_Sheds",
		"Main_Gate_Exterior"
	]
	var is_hospital_chunk := chunk_id == "GDN_Hospital"

	var chunk_body := StaticBody3D.new()
	chunk_body.name = "%s_CollisionBody" % chunk_id
	if is_terrain:
		chunk_body.set_meta("surface_kind", "terrain")
		chunk_body.collision_layer = 3
	elif is_roads:
		chunk_body.set_meta("surface_kind", "road")
		chunk_body.collision_layer = 3
	else:
		chunk_body.set_meta("surface_kind", category)
		chunk_body.collision_layer = 5
	root.add_child(chunk_body)
	var root_inv: Transform3D = root.global_transform.affine_inverse()

	var queue: Array[Node] = [root]
	while not queue.is_empty():
		var node: Node = queue.pop_back()
		if not (node is MeshInstance3D) and (node is Node3D) and node.get_child_count() in [7, 8]:
			var c0 := node.get_child(0) as MeshInstance3D
			if c0 != null and c0.mesh != null:
				var csz := c0.get_aabb().size
				var wp := (node as Node3D).global_position
				if maxf(csz.x, maxf(csz.y, csz.z)) <= 0.50 and wp.y >= 3.0 and wp.y <= 10.5:
					_bird_perch_positions.append(wp)
		for child in node.get_children():
			if child != chunk_body:
				queue.append(child)

		if node is MeshInstance3D:
			var mi := node as MeshInstance3D
			if mi.mesh == null:
				continue

			# Hide old blocky static ambulances in GDN_Hospital so upgraded 3D drivable ambulances replace them
			if is_hospital_chunk:
				var gp := mi.global_position
				if gp.x < -100.0 and gp.x > -130.0 and gp.z > -52.5 and gp.z < -46.0 and gp.y < 3.5:
					mi.visible = false
					continue
			# Hide partial rotorless static helicopter display hull beside Helipad
			if chunk_id == "North_Sports_Pool_Helipad":
				var gp := mi.global_position
				if gp.x > 529.0 and gp.x < 547.0 and gp.z < -585.0 and gp.z > -600.0 and gp.y > 0.02 and gp.y < 5.0:
					mi.visible = false
					continue

			# Hide old shallow flat pool-tile lakebed mesh in VIT_Lake so our 12m deep underwater basin is visible & enterable
			if chunk_id == "VIT_Lake":
				var gp := mi.global_position
				var l_aabb := mi.get_aabb()
				if gp.y >= 0.04 and gp.y <= 0.20 and l_aabb.size.x > 100.0 and l_aabb.size.z < 0.15:
					var m_check := mi.get_active_material(0)
					if m_check == null or not m_check.resource_name.begins_with("__VIT_WATER_"):
						mi.visible = false
						continue

			# Carve exact VIT Lake polygon hole + subway/stairwell shafts out of flat Y=0 terrain mesh + collider
			if is_terrain:
				_carve_vit_lake_hole_from_terrain(mi)
				_carve_xz_rects_from_mesh(mi, [
					Rect2(-69.0, -274.0, 11.5, 44.0),
					Rect2(942.5, -174.5, 14.5, 43.0),
					Rect2(942.5, -384.5, 14.5, 43.0),
					Rect2(953.0, -245.0, 4.0, 13.5),
					Rect2(953.0, -274.5, 4.0, 13.5),
					Rect2(477.5, -271.5, 12.5, 29.2),
				])
			elif is_roads and mi.name == "Mesh876":
				_carve_xz_rects_from_mesh(mi, [Rect2(-69.5, -274.0, 12.0, 44.0)])
			elif chunk_id == "Mens_Hostels_East_STP" and mi.name in ["Mesh7", "Mesh8"]:
				_carve_xz_rects_from_mesh(mi, [Rect2(477.55, -271.50, 7.60, 29.20)])
			elif chunk_id == "Mens_Hostels_FarEast" and mi.name in ["Mesh107", "Mesh108", "Mesh115", "Mesh116"]:
				_carve_xz_rects_from_mesh(mi, [Rect2(953.0, -274.5, 4.0, 13.5)])
			elif chunk_id == "Railway_Corridor":
				if mi.name == "Mesh950":
					_carve_xz_rects_from_mesh(mi, [
						Rect2(953.0, -245.0, 4.0, 13.5),
						Rect2(953.0, -274.5, 4.0, 13.5),
					])
				elif mi.name == "Mesh977" or mi.name == "Mesh1005":
					_carve_zy_rects_from_mesh(mi, [Rect2(-244.45, -6.00, 3.20, 2.90)])
				elif mi.name == "Mesh1012" or mi.name == "Mesh1040":
					_carve_zy_rects_from_mesh(mi, [Rect2(-264.75, -6.00, 3.20, 2.90)])

			mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC

			var swapped_water := false
			var surface_count := mi.mesh.get_surface_count()
			for s in range(surface_count):
				var mat := mi.get_active_material(s)
				if mat != null and mat.resource_name.begins_with("__VIT_WATER_"):
					var w_mat := ShaderMaterial.new()
					w_mat.shader = WATER_SHADER
					var is_lake_water := chunk_id == "VIT_Lake"
					var is_pool := mat.resource_name == "__VIT_WATER_POOL__" and not is_lake_water
					w_mat.set_shader_parameter("is_pool", is_pool)
					if is_lake_water:
						w_mat.set_shader_parameter("use_depth_tex", true)
						w_mat.set_shader_parameter("depth_tex", _get_or_create_lake_depth_texture())
						w_mat.set_shader_parameter("lake_min", VIT_LAKE_MIN)
						w_mat.set_shader_parameter("lake_size", VIT_LAKE_SIZE)
						w_mat.set_shader_parameter("max_depth", VIT_LAKE_MAX_DEPTH)
						w_mat.set_shader_parameter("shallow_color", Color(0.18, 0.78, 0.84, 0.60))
						w_mat.set_shader_parameter("mid_color", Color(0.05, 0.44, 0.48, 0.79))
						w_mat.set_shader_parameter("deep_color", Color(0.02, 0.15, 0.27, 0.91))
					elif is_pool:
						w_mat.set_shader_parameter("use_depth_tex", false)
						w_mat.set_shader_parameter("shallow_color", Color(0.18, 0.78, 0.94, 0.78))
						w_mat.set_shader_parameter("deep_color", Color(0.05, 0.36, 0.56, 0.88))
					else:
						w_mat.set_shader_parameter("use_depth_tex", false)
						w_mat.set_shader_parameter("shallow_color", Color(0.14, 0.58, 0.68, 0.82))
						w_mat.set_shader_parameter("deep_color", Color(0.03, 0.24, 0.34, 0.92))
					mi.set_surface_override_material(s, w_mat)
					water_materials.append(w_mat)
					swapped_water = true
				elif mat is BaseMaterial3D:
					var bm := mat as BaseMaterial3D
					if is_roads:
						if weather_controller:
							weather_controller.register_road_material(bm)
						else:
							_pending_road_mats.append(bm)
					if is_shop_chunk:
						# Ensure shop walls, canopies, counters & signs render cleanly on both sides and never crush black under roofs
						bm.cull_mode = BaseMaterial3D.CULL_DISABLED
						bm.ao_light_affect = 0.2
						if bm.metallic > 0.45 and bm.albedo_color.get_luminance() < 0.25:
							bm.metallic = 0.25
					if category in ["academic", "hostel", "exterior", "sports", "food", "infrastructure"]:
						# Calibrate building & concrete materials for ACES tonemapping so shaded facades retain rich detail
						bm.ao_light_affect = minf(bm.ao_light_affect, 0.25)
						if bm.transparency == BaseMaterial3D.TRANSPARENCY_DISABLED and bm.metallic < 0.65:
							bm.roughness = clampf(bm.roughness, 0.18, 0.92)
						if category in ["academic", "hostel"] and bm.roughness <= 0.25 and bm.albedo_color.b > bm.albedo_color.r * 1.15 and not bm.emission_enabled:
							var wmat := bm.duplicate() as BaseMaterial3D
							mi.set_surface_override_material(s, wmat)
							if weather_controller:
								weather_controller.register_night_window_mat(wmat)
							else:
								_pending_window_mats.append(wmat)

			var skip_collision := swapped_water
			if not skip_collision and surface_count > 0:
				var m0 := mi.get_active_material(0)
				if m0 is BaseMaterial3D:
					var bm := m0 as BaseMaterial3D
					if bm.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED and bm.alpha_scissor_threshold < 0.05:
						skip_collision = true
					elif mi.name.to_lower().contains("leaf") or mi.name.to_lower().contains("foliage"):
						skip_collision = true

			if not skip_collision:
				var shape := mi.mesh.create_trimesh_shape()
				if shape != null:
					var cs := CollisionShape3D.new()
					cs.shape = shape
					cs.transform = root_inv * mi.global_transform
					chunk_body.add_child(cs)

			if not is_terrain and not is_roads and not is_water_zone:
				var aabb := mi.get_aabb()
				var max_dim: float = maxf(aabb.size.x, maxf(aabb.size.y, aabb.size.z))
				if max_dim < 2.5:
					mi.visibility_range_end = 185.0
				elif max_dim < 8.0:
					mi.visibility_range_end = 360.0
				elif max_dim < 20.0:
					mi.visibility_range_end = 560.0

			if category in ["academic", "hostel"] and not swapped_water:
				var aabb := mi.get_aabb()
				if aabb.size.x > 14.0 and aabb.size.y > 8.0 and aabb.size.z > 10.0:
					var occ := OccluderInstance3D.new()
					var box_occ := BoxOccluder3D.new()
					box_occ.size = Vector3(aabb.size.x * 0.86, aabb.size.y * 0.86, aabb.size.z * 0.86)
					occ.occluder = box_occ
					occ.position = aabb.get_center()
					mi.add_child(occ)


func _spawn_shop_and_canopy_lights() -> void:
	# Shadowless warm fill lights illuminate shop interiors, counters, kiosks & cycle canopies brightly at zero shadow cost
	var light_spots := [
		{"name": "Foodys_W", "pos": Vector3(226.0, 4.4, -28.0), "range": 22.0, "energy": 3.2},
		{"name": "Foodys_E", "pos": Vector3(242.0, 4.4, -28.0), "range": 22.0, "energy": 3.2},
		{"name": "Greenos", "pos": Vector3(234.0, 3.8, -66.0), "range": 18.0, "energy": 2.8},
		{"name": "Woodys_1", "pos": Vector3(148.0, 4.0, -192.0), "range": 20.0, "energy": 3.0},
		{"name": "Woodys_2", "pos": Vector3(148.0, 4.0, -162.0), "range": 18.0, "energy": 2.6},
		{"name": "Dominos", "pos": Vector3(785.0, 3.1, -204.0), "range": 16.0, "energy": 3.2},
		{"name": "LassiHouse", "pos": Vector3(794.0, 2.8, -214.2), "range": 14.0, "energy": 2.8},
		{"name": "Nescafe_SJT", "pos": Vector3(770.0, 2.9, -214.5), "range": 14.0, "energy": 3.0},
		{"name": "CycleStand_SJT", "pos": Vector3(796.0, 3.0, -236.5), "range": 16.0, "energy": 2.6},
		{"name": "SJT_Foodys", "pos": Vector3(920.0, 3.8, -162.0), "range": 20.0, "energy": 3.0},
		{"name": "SJT_Annex", "pos": Vector3(796.0, 3.6, -148.0), "range": 18.0, "energy": 2.6},
		{"name": "OneFoodWorld", "pos": Vector3(27.0, 3.6, -356.0), "range": 20.0, "energy": 3.2},
		{"name": "HairSalon", "pos": Vector3(90.0, 2.9, -361.0), "range": 14.0, "energy": 2.6},
		{"name": "MedicalShop", "pos": Vector3(228.0, 2.9, -361.0), "range": 14.0, "energy": 2.6},
		{"name": "RGMart", "pos": Vector3(188.0, 3.4, -447.0), "range": 18.0, "energy": 2.8},
		{"name": "JustBake", "pos": Vector3(329.0, 3.4, -381.0), "range": 16.0, "energy": 3.2},
		{"name": "Enzo", "pos": Vector3(292.0, 3.6, -354.0), "range": 18.0, "energy": 3.2},
		{"name": "ChotaDhobi", "pos": Vector3(292.0, 3.2, -332.0), "range": 15.0, "energy": 2.6},
		{"name": "PaidLaundry", "pos": Vector3(386.0, 3.2, -352.0), "range": 16.0, "energy": 2.8},
		{"name": "DCBakery", "pos": Vector3(273.0, 3.2, -108.0), "range": 15.0, "energy": 2.8},
		{"name": "FoodCourtPlaza", "pos": Vector3(289.0, 3.6, -108.0), "range": 18.0, "energy": 3.0},
		{"name": "Amul", "pos": Vector3(193.5, 3.0, -66.0), "range": 14.0, "energy": 2.6},
		{"name": "SugarcaneJuice", "pos": Vector3(195.5, 3.0, -53.0), "range": 14.0, "energy": 2.6},
		{"name": "GatewayCafe", "pos": Vector3(46.0, 3.2, 12.0), "range": 15.0, "energy": 2.8},
		{"name": "HotMomos", "pos": Vector3(140.0, 3.2, 12.0), "range": 15.0, "energy": 2.8},
		{"name": "MadrasCoffee", "pos": Vector3(1164.0, 3.2, -206.0), "range": 16.0, "energy": 2.8},
		{"name": "MainGateArch", "pos": Vector3(0.0, 6.5, 34.0), "range": 24.0, "energy": 2.4},
		{"name": "MainGateShelter", "pos": Vector3(12.3, 2.3, 46.2), "range": 16.0, "energy": 2.4},
		{"name": "HealthCentreCanopy", "pos": Vector3(-114.0, 4.2, -49.5), "range": 18.0, "energy": 2.8},
		{"name": "McDonaldsPlaza", "pos": Vector3(-108.0, 3.4, 104.0), "range": 18.0, "energy": 2.6},
		{"name": "VITTIBank", "pos": Vector3(-32.0, 3.4, 105.0), "range": 16.0, "energy": 2.5},
		{"name": "WestCycleParking", "pos": Vector3(-90.0, 3.2, 14.0), "range": 18.0, "energy": 2.4},
		{"name": "EastCycleParking", "pos": Vector3(271.0, 3.2, -48.0), "range": 18.0, "energy": 2.4},
		{"name": "CDMMCanopy", "pos": Vector3(-92.0, 3.5, -14.0), "range": 16.0, "energy": 2.5},
		{"name": "LibraryCanopy", "pos": Vector3(92.0, 3.6, -34.0), "range": 18.0, "energy": 2.6},
		{"name": "SMVPortico", "pos": Vector3(162.0, 4.4, -40.0), "range": 18.0, "energy": 2.6},
		{"name": "PRPMainPortico", "pos": Vector3(1054.0, 4.4, -96.0), "range": 20.0, "energy": 2.6},
		{"name": "MGBPortico", "pos": Vector3(1206.0, 4.0, -172.0), "range": 18.0, "energy": 2.5},
		{"name": "BalajiBookStore", "pos": Vector3(423.0, 3.2, -191.5), "range": 16.0, "energy": 2.6},
		{"name": "KamdarOpticians", "pos": Vector3(235.0, 3.0, -208.0), "range": 16.0, "energy": 2.5},
		{"name": "NorthCampusShelter", "pos": Vector3(914.0, 3.2, -432.0), "range": 18.0, "energy": 2.4},
		{"name": "SouthHostelShelter", "pos": Vector3(914.0, 3.2, -362.0), "range": 18.0, "energy": 2.4},
	]

	var container := Node3D.new()
	container.name = "ShopInteriorLights"
	add_child(container)

	var tube_positions: Array[Vector3] = []
	for sp in light_spots:
		var l_range := maxf(float(sp["range"]), 16.0)
		var l_energy := maxf(float(sp["energy"]), 2.4)
		var omni := OmniLight3D.new()
		omni.name = "Light_%s" % str(sp["name"])
		omni.position = sp["pos"]
		omni.light_color = Color(1.0, 0.94, 0.84)
		omni.light_energy = l_energy
		omni.omni_range = l_range
		omni.omni_attenuation = 0.9
		omni.shadow_enabled = false
		omni.set_meta("base_energy", l_energy)
		container.add_child(omni)
		tube_positions.append(Vector3(sp["pos"].x, sp["pos"].y + 0.18, sp["pos"].z))
		if weather_controller:
			weather_controller.register_shop_light(omni)
		else:
			_pending_shop_lights.append(omni)

	_add_batched_led_tubes(container, "ShopCanopyLEDTubes", tube_positions)


func _spawn_tunnel_lights() -> void:
	# Spaced shadowless warm-white OmniLight3D ceiling & portal fixtures across Chandra, S1, S2 & portico corridors
	var tunnel_container := Node3D.new()
	tunnel_container.name = "TunnelAndPortalLights"
	add_child(tunnel_container)

	var specs: Array[Dictionary] = []

	# 1. Chandra Ave Vehicle + Student Subway (x = -63.1, z = -230.6 .. -273.5)
	specs.append({"name": "Chandra_Portal_S", "pos": Vector3(-63.1, 1.8, -230.6), "range": 22.0, "energy": 3.4})
	specs.append({"name": "Chandra_Portal_N", "pos": Vector3(-63.1, 1.8, -273.5), "range": 22.0, "energy": 3.4})
	for lz in [-236.0, -245.5, -250.5, -255.5, -265.0]:
		var ly := -0.82 if (lz <= -244.0 and lz >= -257.0) else -0.35
		specs.append({"name": "Chandra_Ceil_%d" % int(abs(lz)), "pos": Vector3(-63.1, ly, lz), "range": 18.0, "energy": 2.8})

	# 2. S1 Deep Underground Tunnel (x = 950.0, culvert z = -174..-342, open ramps z = -132..-384)
	specs.append({"name": "S1_Portal_S", "pos": Vector3(950.0, 2.2, -132.0), "range": 24.0, "energy": 3.6})
	specs.append({"name": "S1_Portal_N", "pos": Vector3(950.0, 2.2, -384.0), "range": 24.0, "energy": 3.6})
	specs.append({"name": "S1_Culvert_S", "pos": Vector3(950.0, -0.95, -174.0), "range": 22.0, "energy": 3.4})
	specs.append({"name": "S1_Culvert_N", "pos": Vector3(950.0, -0.95, -342.0), "range": 22.0, "energy": 3.4})
	for rz in [-144.0, -159.0, -357.0, -372.0]:
		specs.append({"name": "S1_Ramp_%d" % int(abs(rz)), "pos": Vector3(950.0, -0.55, rz), "range": 18.0, "energy": 2.8})
	var s1_z := -184.0
	while s1_z >= -334.0:
		specs.append({"name": "S1_Ceil_%d" % int(abs(s1_z)), "pos": Vector3(950.0, -1.25, s1_z), "range": 18.0, "energy": 2.8})
		s1_z -= 16.0
	# S1 Tin-Box Student Stairwells (x = 954.8)
	specs.append({"name": "S1_Stair_S_Top", "pos": Vector3(954.8, 2.1, -234.0), "range": 16.0, "energy": 2.8})
	specs.append({"name": "S1_Stair_S_Low", "pos": Vector3(954.8, -2.4, -242.0), "range": 18.0, "energy": 2.8})
	specs.append({"name": "S1_Stair_N_Top", "pos": Vector3(954.8, 2.1, -272.0), "range": 16.0, "energy": 2.8})
	specs.append({"name": "S1_Stair_N_Low", "pos": Vector3(954.8, -2.4, -264.0), "range": 18.0, "energy": 2.8})

	# 3. S2 / Mother Teresa Pedestrian Underpass (x = 480.0, z = -243.0 .. -270.8)
	specs.append({"name": "S2_Portal_S", "pos": Vector3(480.0, 1.6, -243.0), "range": 20.0, "energy": 3.2})
	specs.append({"name": "S2_Portal_N", "pos": Vector3(480.0, 1.6, -270.8), "range": 20.0, "energy": 3.2})
	specs.append({"name": "S2_Stair_Top", "pos": Vector3(488.5, 1.9, -244.2), "range": 14.0, "energy": 1.6})
	specs.append({"name": "S2_Stair", "pos": Vector3(485.2, -0.5, -244.3), "range": 16.0, "energy": 2.8})
	specs.append({"name": "S2_Stair_Bot", "pos": Vector3(481.2, -1.4, -244.2), "range": 14.0, "energy": 1.8})
	for sz in [-246.0, -253.0, -260.0, -267.0]:
		specs.append({"name": "S2_Ceil_%d" % int(abs(sz)), "pos": Vector3(480.0, -1.05, sz), "range": 18.0, "energy": 2.8})

	# 4. Shaded Building Porticos & Covered Breezeways (MGR, TT, SJT, MH Breezeway, PRP)
	specs.append({"name": "MGR_Portico", "pos": Vector3(0.0, 4.2, -21.0), "range": 24.0, "energy": 2.8})
	specs.append({"name": "TT_Portico", "pos": Vector3(338.0, 4.4, -198.0), "range": 22.0, "energy": 2.8})
	specs.append({"name": "SJT_Portico", "pos": Vector3(846.0, 4.4, -162.0), "range": 24.0, "energy": 2.8})
	specs.append({"name": "MHP_Breezeway", "pos": Vector3(860.0, 4.2, -292.0), "range": 22.0, "energy": 2.8})
	specs.append({"name": "PRP_Colonnade", "pos": Vector3(1054.0, 4.5, -182.0), "range": 24.0, "energy": 2.8})

	var tube_positions: Array[Vector3] = []
	for sp in specs:
		var l_range := maxf(float(sp["range"]), 16.0)
		var l_energy := maxf(float(sp["energy"]), 2.4)
		var omni := OmniLight3D.new()
		omni.name = str(sp["name"])
		omni.position = sp["pos"]
		omni.light_color = Color(1.0, 0.95, 0.85)
		omni.light_energy = l_energy
		omni.omni_range = l_range
		omni.omni_attenuation = 0.9
		omni.shadow_enabled = false
		omni.set_meta("base_energy", l_energy)
		omni.set_meta("is_tunnel_light", true)
		tunnel_container.add_child(omni)
		tube_positions.append(Vector3(sp["pos"].x, sp["pos"].y + 0.16, sp["pos"].z))
		if weather_controller:
			weather_controller.register_shop_light(omni)
		else:
			_pending_shop_lights.append(omni)

	_add_batched_led_tubes(tunnel_container, "SubwayPorticoLEDTubes", tube_positions)


func _add_batched_led_tubes(parent: Node3D, node_name: String, positions: Array[Vector3]) -> void:
	if positions.is_empty():
		return
	var led_mesh := BoxMesh.new()
	led_mesh.size = Vector3(1.4, 0.06, 0.22)
	var led_mat := StandardMaterial3D.new()
	led_mat.albedo_color = Color(0.96, 0.98, 1.0)
	led_mat.emission_enabled = true
	led_mat.emission = Color(1.0, 0.98, 0.94)
	led_mat.emission_energy_multiplier = 2.2
	led_mat.roughness = 0.25
	led_mesh.material = led_mat

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = led_mesh
	mm.instance_count = positions.size()
	for i in range(positions.size()):
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, positions[i]))

	var mmi := MultiMeshInstance3D.new()
	mmi.name = node_name
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mmi)


func _spawn_lake_fish() -> void:
	var fish_container := Node3D.new()
	fish_container.name = "VITLakeFish"
	add_child(fish_container)

	var colors := [
		Color(0.98, 0.45, 0.08),
		Color(0.98, 0.80, 0.08),
		Color(0.96, 0.97, 0.99),
		Color(0.92, 0.22, 0.16),
		Color(0.32, 0.78, 0.95),
		Color(0.45, 0.88, 0.72),
	]
	var mats: Array[StandardMaterial3D] = []
	for col in colors:
		var m := StandardMaterial3D.new()
		m.albedo_color = col
		m.roughness = 0.35
		m.metallic = 0.15
		mats.append(m)

	var body_mesh := SphereMesh.new()
	body_mesh.radius = 0.16
	body_mesh.height = 0.32
	body_mesh.radial_segments = 8
	body_mesh.rings = 5

	var tail_mesh := PrismMesh.new()
	tail_mesh.size = Vector3(0.05, 0.22, 0.24)

	# Three distinct depth tiers (-1.8m shallow, -5.0m mid-slope, -9.0m deep abyss)
	var depth_tiers := [1.8, 5.0, 9.0]
	var fish_idx := 0
	var rng := RandomNumberGenerator.new()
	rng.seed = 20260412

	for tier_idx in range(depth_tiers.size()):
		var tier_depth: float = depth_tiers[tier_idx]
		var target_y := VIT_LAKE_SURFACE_Y - tier_depth
		var placed_in_tier := 0
		var attempts := 0
		while placed_in_tier < 14 and attempts < 240:
			attempts += 1
			var fx := rng.randf_range(312.0, 456.0)
			var fz := rng.randf_range(-122.0, -32.0)
			if not is_point_in_vit_lake(fx, fz):
				continue
			# Require enough clearance above sloped lakebed + margin so orbit stays strictly inside water
			if get_vit_lake_bed_y(fx, fz) > target_y - 0.85:
				continue
			if get_vit_lake_shore_distance(fx, fz) < (4.2 if tier_idx == 0 else 8.5):
				continue

			var root := Node3D.new()
			root.name = "LakeFish_T%d_%d" % [tier_idx, placed_in_tier]
			var mat := mats[(fish_idx + tier_idx * 2) % mats.size()]
			var size_scale := 1.0 if tier_idx == 0 else (1.15 if tier_idx == 1 else 1.32)

			var body := MeshInstance3D.new()
			body.mesh = body_mesh
			body.material_override = mat
			body.scale = Vector3(0.65, 0.72, 1.85) * size_scale
			root.add_child(body)

			var tail := MeshInstance3D.new()
			tail.mesh = tail_mesh
			tail.material_override = mat
			tail.rotation_degrees = Vector3(90, 0, 0)
			tail.position = Vector3(0.0, 0.0, -0.34 * size_scale)
			tail.scale = Vector3.ONE * size_scale
			root.add_child(tail)

			var base_y := target_y + rng.randf_range(-0.35, 0.35)
			root.position = Vector3(fx, base_y, fz)
			fish_container.add_child(root)

			_fishes.append({
				"node": root,
				"tail": tail,
				"cx": fx,
				"cz": fz,
				"rx": rng.randf_range(2.6, 5.2),
				"rz": rng.randf_range(2.0, 4.0),
				"base_y": base_y,
				"speed": rng.randf_range(0.42, 0.86),
				"phase": float(fish_idx) * 1.15,
			})
			placed_in_tier += 1
			fish_idx += 1


func _spawn_lake_bubbles() -> void:
	var bubble_root := Node3D.new()
	bubble_root.name = "VITLakeBubbles"
	add_child(bubble_root)

	var gp := GPUParticles3D.new()
	gp.name = "AbyssBubbleEmitter"
	gp.position = Vector3(378.0, VIT_LAKE_SURFACE_Y - 11.4, -88.0)
	gp.amount = 160
	gp.lifetime = 5.4
	gp.preprocess = 3.0
	gp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	gp.visibility_aabb = AABB(Vector3(-60, -2, -35), Vector3(120, 16, 70))

	var proc := ParticleProcessMaterial.new()
	proc.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	proc.emission_box_extents = Vector3(36.0, 1.0, 18.0)
	proc.direction = Vector3(0.0, 1.0, 0.0)
	proc.spread = 8.0
	proc.initial_velocity_min = 1.6
	proc.initial_velocity_max = 2.6
	proc.gravity = Vector3(0.0, 0.15, 0.0)
	proc.scale_min = 0.55
	proc.scale_max = 1.35
	gp.process_material = proc

	var b_mesh := SphereMesh.new()
	b_mesh.radius = 0.055
	b_mesh.height = 0.11
	b_mesh.radial_segments = 6
	b_mesh.rings = 4
	var b_mat := StandardMaterial3D.new()
	b_mat.albedo_color = Color(0.76, 0.96, 1.0, 0.55)
	b_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	b_mat.emission_enabled = true
	b_mat.emission = Color(0.45, 0.85, 0.96)
	b_mat.emission_energy_multiplier = 0.45
	b_mat.roughness = 0.1
	b_mesh.material = b_mat
	gp.draw_pass_1 = b_mesh
	bubble_root.add_child(gp)


func get_vit_lake_shore_distance(x: float, z: float) -> float:
	var min_sq := INF
	var n := VIT_LAKE_POLY.size()
	for i in range(n):
		var a: Vector2 = VIT_LAKE_POLY[i]
		var b: Vector2 = VIT_LAKE_POLY[(i + 1) % n]
		var ab := b - a
		var len_sq := ab.length_squared()
		if len_sq < 0.0001:
			continue
		var t := clampf((Vector2(x, z) - a).dot(ab) / len_sq, 0.0, 1.0)
		var p := a + ab * t
		var d_sq := Vector2(x, z).distance_squared_to(p)
		if d_sq < min_sq:
			min_sq = d_sq
	return sqrt(min_sq)


func get_vit_lake_depth(x: float, z: float) -> float:
	if not is_point_in_vit_lake(x, z):
		return 0.0
	var sd := get_vit_lake_shore_distance(x, z)
	# 1. Shallow wade-in bank (0..5.5m -> -0.5m to -2.5m)
	var depth := 0.50
	if sd <= 5.5:
		depth = lerpf(0.50, 2.50, sd / 5.5)
	# 2. Steep rocky drop-off (5.5..13.5m -> -2.5m to -6.5m)
	elif sd <= 13.5:
		var t1 := smoothstep(5.5, 13.5, sd)
		depth = lerpf(2.50, 6.50, t1)
	# 3. Deep abyss descent (13.5..28.0m -> -6.5m down to -12.0m abyss)
	else:
		var t2 := smoothstep(13.5, 28.0, sd)
		depth = lerpf(6.50, VIT_LAKE_MAX_DEPTH, t2)
		if sd >= 28.0:
			depth = VIT_LAKE_MAX_DEPTH

	# Subtle natural riverbed undulation without exceeding 12.0m max depth
	var ripple_fade := clampf(sd / 4.5, 0.0, 1.0) * (1.0 - smoothstep(25.0, 30.0, sd))
	depth += sin(x * 0.17) * cos(z * 0.15) * 0.18 * ripple_fade
	return clampf(depth, 0.50, VIT_LAKE_MAX_DEPTH)


func get_vit_lake_bed_y(x: float, z: float) -> float:
	if is_point_in_vit_lake(x, z):
		return VIT_LAKE_SURFACE_Y - get_vit_lake_depth(x, z)
	return -0.25


func _get_or_create_lake_depth_texture() -> ImageTexture:
	if _lake_depth_tex != null:
		return _lake_depth_tex
	var w := 128
	var h := 128
	var img := Image.create(w, h, false, Image.FORMAT_RF)
	for py in range(h):
		var wz := VIT_LAKE_MIN.y + (float(py) / float(h - 1)) * VIT_LAKE_SIZE.y
		for px in range(w):
			var wx := VIT_LAKE_MIN.x + (float(px) / float(w - 1)) * VIT_LAKE_SIZE.x
			var d_norm := clampf(get_vit_lake_depth(wx, wz) / VIT_LAKE_MAX_DEPTH, 0.0, 1.0)
			img.set_pixel(px, py, Color(d_norm, d_norm, d_norm, 1.0))
	_lake_depth_tex = ImageTexture.create_from_image(img)
	return _lake_depth_tex


func _carve_xz_rects_from_mesh(mi: MeshInstance3D, rects_xz: Array[Rect2]) -> void:
	_carve_rects_from_mesh_plane(mi, rects_xz, true)


func _carve_zy_rects_from_mesh(mi: MeshInstance3D, rects_zy: Array[Rect2]) -> void:
	_carve_rects_from_mesh_plane(mi, rects_zy, false)


func _carve_rects_from_mesh_plane(mi: MeshInstance3D, rects: Array[Rect2], use_xz: bool) -> void:
	if mi.mesh == null or mi.mesh.get_surface_count() == 0 or rects.is_empty():
		return
	var xf := mi.global_transform
	var inv_xf := xf.affine_inverse()
	var hole_polys: Array[PackedVector2Array] = []
	for r in rects:
		var hp := PackedVector2Array([
			r.position,
			r.position + Vector2(r.size.x, 0.0),
			r.end,
			r.position + Vector2(0.0, r.size.y),
		])
		if Geometry2D.is_polygon_clockwise(hp):
			hp.reverse()
		hole_polys.append(hp)

	var new_mesh := ArrayMesh.new()
	for surf_idx in range(mi.mesh.get_surface_count()):
		var arrays := mi.mesh.surface_get_arrays(surf_idx)
		if arrays.is_empty():
			continue
		var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var norms: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL] if arrays.size() > Mesh.ARRAY_NORMAL and arrays[Mesh.ARRAY_NORMAL] != null else PackedVector3Array()
		var uvs: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV] if arrays.size() > Mesh.ARRAY_TEX_UV and arrays[Mesh.ARRAY_TEX_UV] != null else PackedVector2Array()
		var idx_var: Variant = arrays[Mesh.ARRAY_INDEX]
		var indices: PackedInt32Array = idx_var if idx_var != null else PackedInt32Array()
		var mat := mi.get_active_material(surf_idx)

		var tri_count := int(indices.size() / 3) if not indices.is_empty() else int(verts.size() / 3)
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)

		for t in range(tri_count):
			var i0 := indices[t * 3] if not indices.is_empty() else (t * 3)
			var i1 := indices[t * 3 + 1] if not indices.is_empty() else (t * 3 + 1)
			var i2 := indices[t * 3 + 2] if not indices.is_empty() else (t * 3 + 2)

			var w0 := xf * verts[i0]
			var w1 := xf * verts[i1]
			var w2 := xf * verts[i2]
			var p0 := Vector2(w0.x, w0.z) if use_xz else Vector2(w0.z, w0.y)
			var p1 := Vector2(w1.x, w1.z) if use_xz else Vector2(w1.z, w1.y)
			var p2 := Vector2(w2.x, w2.z) if use_xz else Vector2(w2.z, w2.y)
			var front_sign := (p1 - p0).cross(p2 - p0)

			var n0 := norms[i0] if i0 < norms.size() else Vector3.UP
			var n1 := norms[i1] if i1 < norms.size() else Vector3.UP
			var n2 := norms[i2] if i2 < norms.size() else Vector3.UP
			var uv0 := uvs[i0] if i0 < uvs.size() else Vector2.ZERO
			var uv1 := uvs[i1] if i1 < uvs.size() else Vector2.ZERO
			var uv2 := uvs[i2] if i2 < uvs.size() else Vector2.ZERO

			var tri_rect := Rect2(
				Vector2(minf(p0.x, minf(p1.x, p2.x)), minf(p0.y, minf(p1.y, p2.y))),
				Vector2.ZERO
			)
			tri_rect.end = Vector2(maxf(p0.x, maxf(p1.x, p2.x)), maxf(p0.y, maxf(p1.y, p2.y)))

			var overlaps := false
			for r in rects:
				if tri_rect.intersects(r, true):
					overlaps = true
					break

			if not overlaps or absf(front_sign) < 0.0001:
				for k_v in [[verts[i0], n0, uv0], [verts[i1], n1, uv1], [verts[i2], n2, uv2]]:
					st.set_normal(k_v[1])
					st.set_uv(k_v[2])
					st.add_vertex(k_v[0])
				continue

			# Subdivide overlapping triangle 3 passes so inner rectangular holes never sit inside a single sub-triangle
			var sub_tris: Array = [[p0, p1, p2]]
			for _pass in range(3):
				var next_subs: Array = []
				for st_tri in sub_tris:
					var sa: Vector2 = st_tri[0]
					var sb: Vector2 = st_tri[1]
					var sc: Vector2 = st_tri[2]
					var s_rect := Rect2(
						Vector2(minf(sa.x, minf(sb.x, sc.x)), minf(sa.y, minf(sb.y, sc.y))),
						Vector2.ZERO
					)
					s_rect.end = Vector2(maxf(sa.x, maxf(sb.x, sc.x)), maxf(sa.y, maxf(sb.y, sc.y)))
					var s_ov := false
					for r in rects:
						if s_rect.intersects(r, true):
							s_ov = true
							break
					if not s_ov:
						next_subs.append(st_tri)
					else:
						var mab := (sa + sb) * 0.5
						var mbc := (sb + sc) * 0.5
						var mca := (sc + sa) * 0.5
						next_subs.append([sa, mab, mca])
						next_subs.append([mab, sb, mbc])
						next_subs.append([mca, mbc, sc])
						next_subs.append([mab, mbc, mca])
				sub_tris = next_subs

			var polys: Array[PackedVector2Array] = []
			for st_tri in sub_tris:
				var sa: Vector2 = st_tri[0]
				var sb: Vector2 = st_tri[1]
				var sc: Vector2 = st_tri[2]
				var ccw_tri := PackedVector2Array([sa, sb, sc])
				if Geometry2D.is_polygon_clockwise(ccw_tri):
					ccw_tri = PackedVector2Array([sa, sc, sb])
				var sub_polys: Array[PackedVector2Array] = [ccw_tri]
				for hp in hole_polys:
					var next_polys: Array[PackedVector2Array] = []
					for cur in sub_polys:
						var clipped := Geometry2D.clip_polygons(cur, hp)
						for cp in clipped:
							if cp.size() >= 3 and not Geometry2D.is_polygon_clockwise(cp):
								next_polys.append(cp)
					sub_polys = next_polys
				for sp_poly in sub_polys:
					polys.append(sp_poly)

			for poly in polys:
				var c_tris := Geometry2D.triangulate_polygon(poly)
				var k := 0
				while k + 2 < c_tris.size():
					var qa := poly[c_tris[k]]
					var qb := poly[c_tris[k + 1]]
					var qc := poly[c_tris[k + 2]]
					var c_sign := (qb - qa).cross(qc - qa)
					var pts2: Array[Vector2] = [qa, qb, qc]
					if (c_sign * front_sign) < 0.0:
						pts2 = [qa, qc, qb]
					for q2 in pts2:
						var v0 := p1 - p0
						var v1 := p2 - p0
						var v2 := q2 - p0
						var denom := v0.x * v1.y - v1.x * v0.y
						var bu := 1.0
						var bv := 0.0
						var bw := 0.0
						if absf(denom) >= 0.000001:
							bv = (v2.x * v1.y - v1.x * v2.y) / denom
							bw = (v0.x * v2.y - v2.x * v0.y) / denom
							bu = 1.0 - bv - bw
						var wpos := w0 * bu + w1 * bv + w2 * bw
						var lpos := inv_xf * wpos
						var lnorm := (n0 * bu + n1 * bv + n2 * bw).normalized()
						var luv := uv0 * bu + uv1 * bv + uv2 * bw
						st.set_normal(lnorm)
						st.set_uv(luv)
						st.add_vertex(lpos)
					k += 3

		var built := st.commit(new_mesh)
		if built != null and mat != null and new_mesh.get_surface_count() > 0:
			new_mesh.surface_set_material(new_mesh.get_surface_count() - 1, mat)

	if new_mesh.get_surface_count() > 0:
		mi.mesh = new_mesh


func _build_subway_stair_ramps_and_guardrails() -> void:
	var body := StaticBody3D.new()
	body.name = "SubwayStairRampsAndParapets"
	body.collision_layer = 3
	body.set_meta("surface_kind", "road")
	add_child(body)

	var concrete_mat := StandardMaterial3D.new()
	concrete_mat.albedo_color = Color(0.56, 0.57, 0.59)
	concrete_mat.roughness = 0.85

	# Helper to add continuous sloped BoxShape3D stair collider (flush with step nosings)
	var add_ramp := func(rname: String, top_pt: Vector3, bot_pt: Vector3, width: float, _along_x: bool) -> void:
		var delta := bot_pt - top_pt
		var length := delta.length()
		var mid := (top_pt + bot_pt) * 0.5
		var cs := CollisionShape3D.new()
		cs.name = rname
		var box := BoxShape3D.new()
		box.size = Vector3(width, 0.22, length)
		cs.shape = box
		var dir := delta.normalized()
		cs.transform = Transform3D(Basis.looking_at(dir, Vector3.UP), mid + Vector3(0.0, -0.14, 0.0))
		body.add_child(cs)

	# 1. S1 South Stairwell (x=954.8, z=-232.10 -> -244.10, y=0.00 -> -5.85)
	add_ramp.call("S1_Stair_S_Ramp", Vector3(954.8, 0.00, -232.10), Vector3(954.8, -5.85, -244.10), 2.65, false)
	# 2. S1 North Stairwell (x=954.8, z=-273.90 -> -261.90, y=0.00 -> -5.85)
	add_ramp.call("S1_Stair_N_Ramp", Vector3(954.8, 0.00, -273.90), Vector3(954.8, -5.85, -261.90), 2.65, false)
	# 3. S2 East Staircase (x=489.45 -> 481.56, z=-244.20, y=0.00 -> -3.18)
	add_ramp.call("S2_Stair_E_Ramp", Vector3(489.45, 0.00, -244.20), Vector3(481.56, -3.18, -244.20), 1.48, true)

	# Flat bottom landing pads for S1 & S2
	var landings := [
		["S1_Stair_S_Landing", Vector3(954.8, -6.04, -244.20), Vector3(2.8, 0.20, 1.2)],
		["S1_Stair_N_Landing", Vector3(954.8, -6.04, -261.80), Vector3(2.8, 0.20, 1.2)],
		["S2_Stair_Bot_Landing", Vector3(481.10, -3.28, -244.20), Vector3(1.2, 0.20, 1.6)],
	]
	for ld in landings:
		var lcs := CollisionShape3D.new()
		lcs.name = ld[0]
		var lb := BoxShape3D.new()
		lb.size = ld[2]
		lcs.shape = lb
		lcs.position = ld[1]
		body.add_child(lcs)

	# Concrete 1.0m retaining parapets / guardrails separating road traffic from open stairwell shafts
	var parapets := [
		# S1 South & North stairwell side parapets
		["Parapet_S1_S_W", Vector3(953.20, 0.50, -238.25), Vector3(0.24, 1.00, 12.60)],
		["Parapet_S1_S_E", Vector3(956.40, 0.50, -238.25), Vector3(0.24, 1.00, 12.60)],
		["Parapet_S1_N_W", Vector3(953.20, 0.50, -267.75), Vector3(0.24, 1.00, 12.60)],
		["Parapet_S1_N_E", Vector3(956.40, 0.50, -267.75), Vector3(0.24, 1.00, 12.60)],
		# S2 North ramp side parapets & East staircase side parapets
		["Parapet_S2_N_W", Vector3(477.85, 0.50, -263.00), Vector3(0.24, 1.00, 15.60)],
		["Parapet_S2_N_E", Vector3(482.15, 0.50, -263.00), Vector3(0.24, 1.00, 15.60)],
		["Parapet_S2_Stair_N", Vector3(485.50, 0.50, -245.15), Vector3(8.20, 1.00, 0.22)],
		["Parapet_S2_Stair_S", Vector3(485.50, 0.50, -243.25), Vector3(8.20, 1.00, 0.22)],
	]
	for p in parapets:
		var pcs := CollisionShape3D.new()
		pcs.name = p[0]
		var pb := BoxShape3D.new()
		pb.size = p[2]
		pcs.shape = pb
		pcs.position = p[1]
		body.add_child(pcs)

		var pmi := MeshInstance3D.new()
		pmi.name = p[0] + "_Vis"
		var bm := BoxMesh.new()
		bm.size = p[2]
		pmi.mesh = bm
		pmi.material_override = concrete_mat
		pmi.position = p[1]
		body.add_child(pmi)


func _carve_vit_lake_hole_from_terrain(mi: MeshInstance3D) -> void:
	if mi.mesh == null or mi.mesh.get_surface_count() == 0:
		return
	var arrays := mi.mesh.surface_get_arrays(0)
	if arrays.is_empty():
		return
	var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var uvs: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV] if arrays.size() > Mesh.ARRAY_TEX_UV else PackedVector2Array()
	var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX] if arrays.size() > Mesh.ARRAY_INDEX else PackedInt32Array()
	var mat := mi.get_active_material(0)

	var xf := mi.global_transform
	var inv_xf := xf.affine_inverse()
	var up_local := (inv_xf.basis * Vector3.UP).normalized()
	var lake_poly := PackedVector2Array(VIT_LAKE_POLY.slice(0, VIT_LAKE_POLY.size() - 1))
	if Geometry2D.is_polygon_clockwise(lake_poly):
		lake_poly.reverse()

	var tri_count := int(indices.size() / 3) if not indices.is_empty() else int(verts.size() / 3)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	for t in range(tri_count):
		var i0 := indices[t * 3] if not indices.is_empty() else (t * 3)
		var i1 := indices[t * 3 + 1] if not indices.is_empty() else (t * 3 + 1)
		var i2 := indices[t * 3 + 2] if not indices.is_empty() else (t * 3 + 2)

		var w0 := xf * verts[i0]
		var w1 := xf * verts[i1]
		var w2 := xf * verts[i2]
		var p0 := Vector2(w0.x, w0.z)
		var p1 := Vector2(w1.x, w1.z)
		var p2 := Vector2(w2.x, w2.z)
		var front_sign := (p1 - p0).cross(p2 - p0)
		if absf(front_sign) < 0.0001:
			continue

		var uv0 := uvs[i0] if i0 < uvs.size() else Vector2.ZERO
		var uv1 := uvs[i1] if i1 < uvs.size() else Vector2.ZERO
		var uv2 := uvs[i2] if i2 < uvs.size() else Vector2.ZERO

		var min_x := minf(p0.x, minf(p1.x, p2.x))
		var max_x := maxf(p0.x, maxf(p1.x, p2.x))
		var min_z := minf(p0.y, minf(p1.y, p2.y))
		var max_z := maxf(p0.y, maxf(p1.y, p2.y))

		if max_x < 279.0 or min_x > 483.0 or max_z < -129.0 or min_z > -3.0:
			_emit_terrain_tri(st, verts[i0], verts[i1], verts[i2], uv0, uv1, uv2, up_local)
			continue

		# Subdivide overlapping triangle 3 passes so lake polygon cannot sit strictly inside a single sub-triangle
		var sub_tris: Array = [[p0, p1, p2]]
		for _pass in range(3):
			var next_subs: Array = []
			for st_tri in sub_tris:
				var a: Vector2 = st_tri[0]
				var b: Vector2 = st_tri[1]
				var c: Vector2 = st_tri[2]
				var smin_x := minf(a.x, minf(b.x, c.x))
				var smax_x := maxf(a.x, maxf(b.x, c.x))
				var smin_z := minf(a.y, minf(b.y, c.y))
				var smax_z := maxf(a.y, maxf(b.y, c.y))
				if smax_x < 279.0 or smin_x > 483.0 or smax_z < -129.0 or smin_z > -3.0:
					next_subs.append(st_tri)
				else:
					var mab := (a + b) * 0.5
					var mbc := (b + c) * 0.5
					var mca := (c + a) * 0.5
					next_subs.append([a, mab, mca])
					next_subs.append([mab, b, mbc])
					next_subs.append([mca, mbc, c])
					next_subs.append([mab, mbc, mca])
			sub_tris = next_subs

		for st_tri in sub_tris:
			var a: Vector2 = st_tri[0]
			var b: Vector2 = st_tri[1]
			var c: Vector2 = st_tri[2]
			var smin_x := minf(a.x, minf(b.x, c.x))
			var smax_x := maxf(a.x, maxf(b.x, c.x))
			var smin_z := minf(a.y, minf(b.y, c.y))
			var smax_z := maxf(a.y, maxf(b.y, c.y))
			if smax_x < 279.0 or smin_x > 483.0 or smax_z < -129.0 or smin_z > -3.0:
				_emit_terrain_subtri_world(st, inv_xf, p0, p1, p2, uv0, uv1, uv2, a, b, c, front_sign, up_local)
				continue

			# Always normalize sub-triangle to CCW before Geometry2D.clip_polygons so outer polygons are never discarded
			var ccw_tri := PackedVector2Array([a, b, c])
			if Geometry2D.is_polygon_clockwise(ccw_tri):
				ccw_tri = PackedVector2Array([a, c, b])
			var clipped := Geometry2D.clip_polygons(ccw_tri, lake_poly)
			for poly in clipped:
				if poly.size() < 3 or Geometry2D.is_polygon_clockwise(poly):
					continue
				var c_tris := Geometry2D.triangulate_polygon(poly)
				var k := 0
				while k + 2 < c_tris.size():
					var qa: Vector2 = poly[c_tris[k]]
					var qb: Vector2 = poly[c_tris[k + 1]]
					var qc: Vector2 = poly[c_tris[k + 2]]
					_emit_terrain_subtri_world(st, inv_xf, p0, p1, p2, uv0, uv1, uv2, qa, qb, qc, front_sign, up_local)
					k += 3

	var carved := st.commit()
	if carved != null:
		if mat != null:
			carved.surface_set_material(0, mat)
		mi.mesh = carved


func _bary_uv(p: Vector2, a: Vector2, b: Vector2, c: Vector2, uva: Vector2, uvb: Vector2, uvc: Vector2) -> Vector2:
	var v0 := b - a
	var v1 := c - a
	var v2 := p - a
	var denom := v0.x * v1.y - v1.x * v0.y
	if absf(denom) < 0.000001:
		return uva
	var v := (v2.x * v1.y - v1.x * v2.y) / denom
	var w := (v0.x * v2.y - v2.x * v0.y) / denom
	var u := 1.0 - v - w
	return uva * u + uvb * v + uvc * w


func _emit_terrain_tri(
	st: SurfaceTool,
	v0: Vector3, v1: Vector3, v2: Vector3,
	uv0: Vector2, uv1: Vector2, uv2: Vector2,
	up_local: Vector3
) -> void:
	st.set_normal(up_local)
	st.set_uv(uv0)
	st.add_vertex(v0)
	st.set_normal(up_local)
	st.set_uv(uv1)
	st.add_vertex(v1)
	st.set_normal(up_local)
	st.set_uv(uv2)
	st.add_vertex(v2)


func _emit_terrain_subtri_world(
	st: SurfaceTool,
	inv_xf: Transform3D,
	p0: Vector2, p1: Vector2, p2: Vector2,
	uv0: Vector2, uv1: Vector2, uv2: Vector2,
	qa: Vector2, qb: Vector2, qc: Vector2,
	front_sign: float,
	up_local: Vector3
) -> void:
	var uqa := _bary_uv(qa, p0, p1, p2, uv0, uv1, uv2)
	var uqb := _bary_uv(qb, p0, p1, p2, uv0, uv1, uv2)
	var uqc := _bary_uv(qc, p0, p1, p2, uv0, uv1, uv2)
	var va := inv_xf * Vector3(qa.x, 0.0, qa.y)
	var vb := inv_xf * Vector3(qb.x, 0.0, qb.y)
	var vc := inv_xf * Vector3(qc.x, 0.0, qc.y)
	var c_sign := (qb - qa).cross(qc - qa)
	if (c_sign * front_sign) >= 0.0:
		_emit_terrain_tri(st, va, vb, vc, uqa, uqb, uqc, up_local)
	else:
		_emit_terrain_tri(st, va, vc, vb, uqa, uqc, uqb, up_local)


func _make_rocky_silt_textures() -> Dictionary:
	var size := 256
	var col_img := Image.create(size, size, false, Image.FORMAT_RGBA8)
	var nrm_img := Image.create(size, size, false, Image.FORMAT_RGBA8)
	var h_map := PackedFloat32Array()
	h_map.resize(size * size)

	for y in range(size):
		for x in range(size):
			var u := float(x) / float(size)
			var v := float(y) / float(size)
			var w1 := sin(u * TAU * 4.0) * cos(v * TAU * 4.0) * 0.35
			var w2 := sin(u * TAU * 11.0 + v * TAU * 7.0) * 0.25
			var grit := fposmod(sin(float(x * 127 + y * 311)) * 43758.5453, 1.0) * 0.40
			var h := clampf(0.5 + (w1 + w2) * 0.45 + (grit - 0.2) * 0.6, 0.0, 1.0)
			h_map[y * size + x] = h
			var tint := clampf(0.76 + (h - 0.5) * 0.44, 0.55, 1.0)
			col_img.set_pixel(x, y, Color(tint, tint * 0.98, tint * 0.92, 1.0))

	for y in range(size):
		for x in range(size):
			var hl := h_map[y * size + ((x - 1 + size) % size)]
			var hr := h_map[y * size + ((x + 1) % size)]
			var hu := h_map[((y - 1 + size) % size) * size + x]
			var hd := h_map[((y + 1) % size) * size + x]
			var n := Vector3((hl - hr) * 2.2, (hu - hd) * 2.2, 1.0).normalized()
			nrm_img.set_pixel(x, y, Color(n.x * 0.5 + 0.5, n.y * 0.5 + 0.5, n.z * 0.5 + 0.5, 1.0))

	col_img.generate_mipmaps()
	nrm_img.generate_mipmaps()
	return {
		"albedo": ImageTexture.create_from_image(col_img),
		"normal": ImageTexture.create_from_image(nrm_img),
	}


func _build_deep_vit_lake_basin() -> void:
	var underwater_root := Node3D.new()
	underwater_root.name = "VITLakeUnderwaterWorld"
	add_child(underwater_root)

	var step := 2.0
	var min_x := 276.0
	var max_x := 486.0
	var min_z := -132.0
	var max_z := 0.0
	var nx := int(round((max_x - min_x) / step)) + 1
	var nz := int(round((max_z - min_z) / step)) + 1

	var grid_y := PackedFloat32Array()
	var grid_depth := PackedFloat32Array()
	var grid_inside := PackedByteArray()
	grid_y.resize(nx * nz)
	grid_depth.resize(nx * nz)
	grid_inside.resize(nx * nz)
	lake_measured_max_depth = 0.0

	for iz in range(nz):
		var z := min_z + float(iz) * step
		for ix in range(nx):
			var x := min_x + float(ix) * step
			var idx := iz * nx + ix
			var inside := is_point_in_vit_lake(x, z)
			var d := 0.0
			var y := -0.25
			if inside:
				d = get_vit_lake_depth(x, z)
				y = VIT_LAKE_SURFACE_Y - d
				if d > lake_measured_max_depth:
					lake_measured_max_depth = d
			grid_inside[idx] = 1 if inside else 0
			grid_depth[idx] = d
			grid_y[idx] = y

	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	for iz in range(nz - 1):
		for ix in range(nx - 1):
			var i00 := iz * nx + ix
			var i10 := i00 + 1
			var i01 := (iz + 1) * nx + ix
			var i11 := i01 + 1

			var x0 := min_x + float(ix) * step
			var z0 := min_z + float(iz) * step
			var x1 := x0 + step
			var z1 := z0 + step

			var any_in := (grid_inside[i00] + grid_inside[i10] + grid_inside[i01] + grid_inside[i11]) > 0
			if not any_in:
				var cx := x0 + 1.0
				var cz := z0 + 1.0
				if get_vit_lake_shore_distance(cx, cz) > 2.8:
					continue

			var verts := [
				Vector3(x0, grid_y[i00], z0),
				Vector3(x1, grid_y[i10], z0),
				Vector3(x1, grid_y[i11], z1),
				Vector3(x0, grid_y[i01], z1),
			]
			var depths := [grid_depth[i00], grid_depth[i10], grid_depth[i11], grid_depth[i01]]
			var uvs := [
				Vector2(x0 * 0.14, z0 * 0.14),
				Vector2(x1 * 0.14, z0 * 0.14),
				Vector2(x1 * 0.14, z1 * 0.14),
				Vector2(x0 * 0.14, z1 * 0.14),
			]

			for tri_idx in [[0, 1, 2], [0, 2, 3]]:
				for k in tri_idx:
					var dp := float(depths[k])
					var col := Color(0.68, 0.60, 0.44)
					if dp > 2.4 and dp <= 6.8:
						col = col.lerp(Color(0.32, 0.34, 0.30), smoothstep(2.4, 6.8, dp))
					elif dp > 6.8:
						col = Color(0.32, 0.34, 0.30).lerp(Color(0.13, 0.21, 0.20), smoothstep(6.8, 12.0, dp))
					st.set_color(col)
					st.set_uv(uvs[k])
					st.add_vertex(verts[k])

	st.generate_normals()
	var basin_mesh := st.commit()

	var tex_pack := _make_rocky_silt_textures()
	var bed_mat := StandardMaterial3D.new()
	bed_mat.vertex_color_use_as_albedo = true
	bed_mat.albedo_texture = tex_pack["albedo"]
	bed_mat.normal_enabled = true
	bed_mat.normal_texture = tex_pack["normal"]
	bed_mat.normal_scale = 1.15
	bed_mat.roughness = 0.90
	bed_mat.metallic = 0.02

	var basin_mi := MeshInstance3D.new()
	basin_mi.name = "VITLakeDeepBasinMesh"
	basin_mi.mesh = basin_mesh
	basin_mi.material_override = bed_mat
	basin_mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
	underwater_root.add_child(basin_mi)

	var basin_body := StaticBody3D.new()
	basin_body.name = "VITLakeDeepBasinCollider"
	basin_body.collision_layer = 3
	basin_body.set_meta("surface_kind", "lakebed")
	var basin_shape := basin_mesh.create_trimesh_shape()
	if basin_shape != null:
		var bcs := CollisionShape3D.new()
		bcs.shape = basin_shape
		basin_body.add_child(bcs)
	underwater_root.add_child(basin_body)

	_populate_underwater_props(underwater_root)


func _populate_underwater_props(underwater_root: Node3D) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026041288

	# 1. Underwater shadowless teal-blue fill lights so the -12m abyss has atmospheric visibility
	for spec in [
		{"name": "AbyssFillWest", "pos": Vector3(362.0, -3.5, -86.0), "range": 70.0, "energy": 0.95},
		{"name": "AbyssFillEast", "pos": Vector3(416.0, -3.2, -100.0), "range": 62.0, "energy": 0.85},
	]:
		var ulight := OmniLight3D.new()
		ulight.name = spec["name"]
		ulight.position = spec["pos"]
		ulight.light_color = Color(0.28, 0.76, 0.88)
		ulight.light_energy = spec["energy"]
		ulight.omni_range = spec["range"]
		ulight.omni_attenuation = 1.15
		ulight.shadow_enabled = false
		underwater_root.add_child(ulight)

	# 2. Mossy Boulders (MultiMesh + colliders for hero boulders)
	var boulder_xforms: Array[Transform3D] = []
	var boulder_body := StaticBody3D.new()
	boulder_body.name = "UnderwaterBouldersCollider"
	boulder_body.collision_layer = 5
	underwater_root.add_child(boulder_body)

	var b_attempts := 0
	while boulder_xforms.size() < 70 and b_attempts < 550:
		b_attempts += 1
		var bx := rng.randf_range(296.0, 466.0)
		var bz := rng.randf_range(-124.0, -24.0)
		if not is_point_in_vit_lake(bx, bz):
			continue
		var sd := get_vit_lake_shore_distance(bx, bz)
		if sd < 4.5:
			continue
		var by := get_vit_lake_bed_y(bx, bz)
		var sx := rng.randf_range(0.75, 2.2)
		var sy := sx * rng.randf_range(0.55, 0.88)
		var sz := sx * rng.randf_range(0.72, 1.25)
		var xf := Transform3D(
			Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(sx, sy, sz)),
			Vector3(bx, by + sy * 0.35, bz)
		)
		boulder_xforms.append(xf)
		if sx > 1.45:
			var sc := CollisionShape3D.new()
			var sph := SphereShape3D.new()
			sph.radius = maxf(sx, maxf(sy, sz)) * 0.82
			sc.shape = sph
			sc.position = Vector3(bx, by + sy * 0.35, bz)
			boulder_body.add_child(sc)

	if not boulder_xforms.is_empty():
		var b_mesh := SphereMesh.new()
		b_mesh.radius = 0.95
		b_mesh.height = 1.45
		b_mesh.radial_segments = 10
		b_mesh.rings = 6
		var b_mat := StandardMaterial3D.new()
		b_mat.albedo_color = Color(0.24, 0.32, 0.25)
		b_mat.roughness = 0.88
		b_mesh.material = b_mat
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = b_mesh
		mm.instance_count = boulder_xforms.size()
		for i in range(boulder_xforms.size()):
			mm.set_instance_transform(i, boulder_xforms[i])
		var mmi := MultiMeshInstance3D.new()
		mmi.name = "UnderwaterMossyBoulders"
		mmi.multimesh = mm
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		underwater_root.add_child(mmi)

	# 3. Swaying Underwater Kelp / Seagrass Clusters
	var kelp_xforms: Array[Transform3D] = []
	var k_attempts := 0
	while kelp_xforms.size() < 210 and k_attempts < 950:
		k_attempts += 1
		var kx := rng.randf_range(298.0, 464.0)
		var kz := rng.randf_range(-124.0, -26.0)
		if not is_point_in_vit_lake(kx, kz):
			continue
		var sd := get_vit_lake_shore_distance(kx, kz)
		if sd < 4.0:
			continue
		var ky := get_vit_lake_bed_y(kx, kz)
		var kh := rng.randf_range(1.1, 2.8)
		var kw := rng.randf_range(0.75, 1.35)
		kelp_xforms.append(Transform3D(
			Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(kw, kh, kw)),
			Vector3(kx, ky - 0.05, kz)
		))

	if not kelp_xforms.is_empty():
		var st_k := SurfaceTool.new()
		st_k.begin(Mesh.PRIMITIVE_TRIANGLES)
		for blade in range(3):
			var ang := float(blade) * (TAU / 3.0)
			var bx := cos(ang) * 0.14
			var bz := sin(ang) * 0.14
			var b0 := Vector3(-bz * 0.65, 0.0, bx * 0.65)
			var b1 := Vector3(bz * 0.65, 0.0, -bx * 0.65)
			var m0 := Vector3(bx * 0.5 - bz * 0.5, 0.55, bz * 0.5 + bx * 0.5)
			var m1 := Vector3(bx * 0.5 + bz * 0.5, 0.55, bz * 0.5 - bx * 0.5)
			var tip := Vector3(bx * 0.9, 1.15, bz * 0.9)
			for tri_pts in [[b0, b1, m1], [b0, m1, m0], [m0, m1, tip]]:
				for p_idx in range(3):
					var vp: Vector3 = tri_pts[p_idx]
					st_k.set_normal(Vector3.UP)
					st_k.set_uv(Vector2(0.5, clampf(vp.y / 1.15, 0.0, 1.0)))
					st_k.add_vertex(vp)
		var kelp_mesh := st_k.commit()
		var kelp_mat := ShaderMaterial.new()
		kelp_mat.shader = GRASS_SHADER
		kelp_mat.set_shader_parameter("base_color", Color(0.08, 0.28, 0.18))
		kelp_mat.set_shader_parameter("tip_color", Color(0.22, 0.56, 0.34))
		kelp_mat.set_shader_parameter("wind_speed", 0.95)
		kelp_mat.set_shader_parameter("wind_strength", 0.14)
		var mmk := MultiMesh.new()
		mmk.transform_format = MultiMesh.TRANSFORM_3D
		mmk.mesh = kelp_mesh
		mmk.instance_count = kelp_xforms.size()
		for i in range(kelp_xforms.size()):
			mmk.set_instance_transform(i, kelp_xforms[i])
		var mmik := MultiMeshInstance3D.new()
		mmik.name = "UnderwaterKelp"
		mmik.multimesh = mmk
		mmik.material_override = kelp_mat
		mmik.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		underwater_root.add_child(mmik)

	# 4. Sunken Wooden Dock Pilings near shore drop-off
	var wood_mat := StandardMaterial3D.new()
	wood_mat.albedo_color = Color(0.32, 0.24, 0.18)
	wood_mat.roughness = 0.92
	var piling_body := StaticBody3D.new()
	piling_body.name = "SunkenDockPilings"
	piling_body.collision_layer = 5
	underwater_root.add_child(piling_body)

	var pilings := [
		{"pos": Vector2(314.0, -56.0), "h": 3.4, "tilt": Vector3(0.18, 0.3, -0.22)},
		{"pos": Vector2(318.5, -59.5), "h": 4.2, "tilt": Vector3(-0.24, -0.1, 0.16)},
		{"pos": Vector2(325.0, -64.0), "h": 3.8, "tilt": Vector3(0.14, 0.5, 0.28)},
	]
	for pi in range(pilings.size()):
		var spec: Dictionary = pilings[pi]
		var p2: Vector2 = spec["pos"]
		var by := get_vit_lake_bed_y(p2.x, p2.y)
		var h: float = float(spec["h"])
		var tilt: Vector3 = spec["tilt"]
		var post_mi := MeshInstance3D.new()
		var cyl := CylinderMesh.new()
		cyl.top_radius = 0.17
		cyl.bottom_radius = 0.21
		cyl.height = h
		cyl.radial_segments = 10
		post_mi.mesh = cyl
		post_mi.material_override = wood_mat
		post_mi.position = Vector3(p2.x, by + h * 0.42, p2.y)
		post_mi.rotation = tilt
		underwater_root.add_child(post_mi)

		var pcs := CollisionShape3D.new()
		var cshape := CylinderShape3D.new()
		cshape.radius = 0.22
		cshape.height = h
		pcs.shape = cshape
		pcs.position = post_mi.position
		pcs.rotation = tilt
		piling_body.add_child(pcs)

	# 5. Scattered Small Rocks / Pebbles across lakebed
	var pebble_xforms: Array[Transform3D] = []
	var p_attempts := 0
	while pebble_xforms.size() < 220 and p_attempts < 800:
		p_attempts += 1
		var px := rng.randf_range(290.0, 472.0)
		var pz := rng.randf_range(-126.0, -16.0)
		if not is_point_in_vit_lake(px, pz):
			continue
		var py := get_vit_lake_bed_y(px, pz)
		var s := rng.randf_range(0.18, 0.48)
		pebble_xforms.append(Transform3D(
			Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(s, s * 0.55, s * 0.82)),
			Vector3(px, py + s * 0.12, pz)
		))

	if not pebble_xforms.is_empty():
		var pm := SphereMesh.new()
		pm.radius = 0.5
		pm.height = 0.6
		pm.radial_segments = 6
		pm.rings = 4
		var pmat := StandardMaterial3D.new()
		pmat.albedo_color = Color(0.36, 0.34, 0.30)
		pmat.roughness = 0.85
		pm.material = pmat
		var mmp := MultiMesh.new()
		mmp.transform_format = MultiMesh.TRANSFORM_3D
		mmp.mesh = pm
		mmp.instance_count = pebble_xforms.size()
		for i in range(pebble_xforms.size()):
			mmp.set_instance_transform(i, pebble_xforms[i])
		var mmip := MultiMeshInstance3D.new()
		mmip.name = "UnderwaterPebbles"
		mmip.multimesh = mmp
		mmip.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		underwater_root.add_child(mmip)


func _process(delta: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var cam_pos := cam.global_position
	_update_bird_chirps(delta, cam_pos)

	if _fishes.is_empty():
		return
	_fish_tick += delta
	for f in _fishes:
		var node: Node3D = f["node"]
		if node.global_position.distance_to(cam_pos) > 130.0:
			continue
		var t := _fish_tick * float(f["speed"]) + float(f["phase"])
		var nx := float(f["cx"]) + cos(t) * float(f["rx"])
		var nz := float(f["cz"]) + sin(t) * float(f["rz"])
		var ny := float(f["base_y"]) + sin(t * 2.1) * 0.08
		var vx := -sin(t) * float(f["rx"])
		var vz := cos(t) * float(f["rz"])
		node.position = Vector3(nx, ny, nz)
		node.rotation.y = atan2(vx, vz)
		var tail: Node3D = f["tail"]
		tail.rotation.y = sin(_fish_tick * 9.5 + float(f["phase"])) * 0.42


func _setup_bird_chirp_audio() -> void:
	for idx in range(1, 5):
		var path := "res://assets/audio/ambient/bird_chirp_%d.wav" % idx
		if ResourceLoader.exists(path):
			var st := ResourceLoader.load(path) as AudioStream
			if st != null:
				_bird_streams.append(st)

	var container := Node3D.new()
	container.name = "PerchedBirdAudio"
	add_child(container)

	for i in range(6):
		var p := AudioStreamPlayer3D.new()
		p.name = "BirdChirp_%d" % i
		p.bus = &"SFX"
		p.max_distance = 52.0
		p.unit_size = 6.5
		p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
		p.volume_db = -4.5
		container.add_child(p)
		_bird_players.append(p)
		_bird_timers.append(0.25 + float(i) * 0.45)


func _update_bird_chirps(delta: float, cam_pos: Vector3) -> void:
	if _bird_perch_positions.is_empty() or _bird_streams.is_empty() or _bird_players.is_empty():
		return

	var silence := weather_controller != null and (weather_controller.is_indoors or weather_controller.current_mode == "Rain")
	if silence:
		for p in _bird_players:
			if p.playing:
				p.stop()
		return

	var is_night := weather_controller != null and weather_controller.current_mode == "Night"
	var nearby: Array[Vector3] = []
	for pos in _bird_perch_positions:
		if pos.distance_squared_to(cam_pos) <= 2704.0:
			nearby.append(pos)

	if nearby.is_empty():
		return

	for i in range(_bird_players.size()):
		var p := _bird_players[i]
		if p.playing:
			continue
		_bird_timers[i] -= delta
		if _bird_timers[i] <= 0.0:
			p.global_position = nearby[randi() % nearby.size()]
			p.stream = _bird_streams[randi() % _bird_streams.size()]
			p.pitch_scale = randf_range(0.90, 1.14)
			p.volume_db = -12.5 if is_night else -4.5
			p.play()
			_bird_timers[i] = randf_range(1.2, 3.6) if not is_night else randf_range(3.5, 7.5)


func is_point_in_vit_lake(x: float, z: float) -> bool:
	if x < 279.0 or x > 483.0 or z < -129.0 or z > -3.0:
		return false
	var inside := false
	var n := VIT_LAKE_POLY.size()
	var j := n - 1
	for i in range(n):
		var pi: Vector2 = VIT_LAKE_POLY[i]
		var pj: Vector2 = VIT_LAKE_POLY[j]
		if ((pi.y > z) != (pj.y > z)) and (x < (pj.x - pi.x) * (z - pi.y) / (pj.y - pi.y + 0.00001) + pi.x):
			inside = not inside
		j = i
	return inside


func is_point_in_water(x: float, z: float) -> Dictionary:
	if is_point_in_vit_lake(x, z):
		return {
			"in_water": true,
			"surface_y": VIT_LAKE_SURFACE_Y,
			"bed_y": get_vit_lake_bed_y(x, z),
			"name": "VIT Lake",
		}
	# North Sports Complex Swimming Pool
	if x >= 538.0 and x <= 558.0 and z >= -514.0 and z <= -478.0:
		return {"in_water": true, "surface_y": 1.05, "bed_y": 0.15, "name": "Olympic Pool"}
	return {"in_water": false}


func _build_grass_blade_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	for i in range(3):
		var ang := float(i) * (TAU / 3.0)
		var sx := cos(ang)
		var sz := sin(ang)
		var lean_x := -sz * 0.065
		var lean_z := sx * 0.065
		var hw := 0.03

		var b0 := Vector3(-sx * hw, 0.0, -sz * hw)
		var b1 := Vector3(sx * hw, 0.0, sz * hw)
		var m0 := Vector3(lean_x * 0.45 - sx * (hw * 0.55), 0.24, lean_z * 0.45 - sz * (hw * 0.55))
		var m1 := Vector3(lean_x * 0.45 + sx * (hw * 0.55), 0.24, lean_z * 0.45 + sz * (hw * 0.55))
		var tip := Vector3(lean_x, 0.48, lean_z)

		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(0.0, 0.0))
		st.add_vertex(b0)
		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(1.0, 0.0))
		st.add_vertex(b1)
		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(1.0, 0.5))
		st.add_vertex(m1)

		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(0.0, 0.0))
		st.add_vertex(b0)
		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(1.0, 0.5))
		st.add_vertex(m1)
		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(0.0, 0.5))
		st.add_vertex(m0)

		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(0.0, 0.5))
		st.add_vertex(m0)
		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(1.0, 0.5))
		st.add_vertex(m1)
		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(0.5, 1.0))
		st.add_vertex(tip)

	return st.commit()


func _populate_gpu_grass() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame

	var space_state := get_world_3d().direct_space_state
	if space_state == null:
		return

	var rng := RandomNumberGenerator.new()
	rng.seed = 20260405

	var transforms: Array[Transform3D] = []
	var colors: Array[Color] = []
	var max_clumps := 42000
	var attempts := 95000

	var query := PhysicsRayQueryParameters3D.new()
	query.collide_with_areas = false
	query.collide_with_bodies = true

	var palette: Array[Color] = [
		Color(0.80, 0.92, 0.76),
		Color(0.88, 0.96, 0.80),
		Color(0.94, 0.95, 0.74),
		Color(0.74, 0.86, 0.70),
	]

	for i in range(attempts):
		if transforms.size() >= max_clumps:
			break
		var rx := rng.randf_range(-175.0, 910.0)
		var rz := rng.randf_range(-495.0, 125.0)
		query.from = Vector3(rx, 45.0, rz)
		query.to = Vector3(rx, -4.0, rz)
		var hit := space_state.intersect_ray(query)
		if hit.is_empty():
			continue
		var collider = hit.get("collider")
		if collider == null or str(collider.get_meta("surface_kind", "")) != "terrain":
			continue
		var pos: Vector3 = hit.get("position", Vector3.ZERO)
		if pos.y < -0.1 or pos.y > 0.12 or is_point_in_vit_lake(pos.x, pos.z):
			continue

		var yaw := rng.randf_range(0.0, TAU)
		var scale_xz := rng.randf_range(0.85, 1.25)
		var scale_y := rng.randf_range(0.75, 1.35)
		var basis := Basis(Vector3.UP, yaw).scaled(Vector3(scale_xz, scale_y, scale_xz))
		transforms.append(Transform3D(basis, pos))
		colors.append(palette[rng.randi() % palette.size()])

	if transforms.is_empty():
		return

	grass_material = ShaderMaterial.new()
	grass_material.shader = GRASS_SHADER

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = _build_grass_blade_mesh()
	mm.instance_count = transforms.size()
	for idx in range(transforms.size()):
		mm.set_instance_transform(idx, transforms[idx])
		mm.set_instance_color(idx, colors[idx])

	grass_multimesh_node = MultiMeshInstance3D.new()
	grass_multimesh_node.name = "GPUCampusGrass"
	grass_multimesh_node.multimesh = mm
	grass_multimesh_node.material_override = grass_material
	grass_multimesh_node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(grass_multimesh_node)


func update_grass_interactor(world_pos: Vector3) -> void:
	if grass_material:
		grass_material.set_shader_parameter("player_pos", world_pos)


func apply_quality_preset(preset_name: String) -> void:
	current_quality = preset_name
	var vp := get_viewport()
	var env := world_env.environment if world_env else null

	match preset_name:
		"4K Ultra":
			if vp:
				vp.scaling_3d_scale = 1.0
				vp.use_taa = false
				vp.msaa_3d = Viewport.MSAA_4X
			if env:
				env.ssao_enabled = true
				env.sdfgi_enabled = true
				env.glow_enabled = true
				if not (weather_controller and weather_controller.is_indoors):
					env.glow_bloom = 0.0
					env.glow_hdr_threshold = 1.8
			RenderingServer.directional_shadow_atlas_set_size(4096, true)
		"High":
			if vp:
				vp.scaling_3d_scale = 0.85
				vp.use_taa = false
				vp.msaa_3d = Viewport.MSAA_2X
			if env:
				env.ssao_enabled = true
				env.sdfgi_enabled = false
				env.glow_enabled = true
				if not (weather_controller and weather_controller.is_indoors):
					env.glow_bloom = 0.0
					env.glow_hdr_threshold = 1.8
			RenderingServer.directional_shadow_atlas_set_size(2048, true)
		"Performance":
			if vp:
				vp.scaling_3d_scale = 0.70
				vp.use_taa = false
				vp.msaa_3d = Viewport.MSAA_DISABLED
			if env:
				env.ssao_enabled = false
				env.sdfgi_enabled = false
				env.glow_enabled = false
			RenderingServer.directional_shadow_atlas_set_size(2048, true)

	if weather_controller:
		var want_sdfgi := preset_name == "4K Ultra"
		weather_controller.notify_quality_updated(want_sdfgi, 0.72)


func set_vsync_enabled(enabled: bool) -> void:
	vsync_enabled = enabled
	DisplayServer.window_set_vsync_mode(
		DisplayServer.VSYNC_ENABLED if enabled else DisplayServer.VSYNC_DISABLED
	)


func get_player_spawn() -> Vector3:
	var sp: Dictionary = manifest.get("playerSpawn", {})
	var arr: Array = sp.get("position", [0.0, 1.2, 50.0])
	return Vector3(float(arr[0]), float(arr[1]), float(arr[2]))


func get_nearest_landmark_name(pos: Vector3) -> String:
	var best_name := "VIT Vellore Campus"
	var best_dist := INF
	for lm in landmarks:
		var p: Array = lm.get("position", [0.0, 0.0, 0.0])
		var lpos := Vector3(float(p[0]), float(p[1]), float(p[2]))
		var d := pos.distance_to(lpos)
		if d < best_dist:
			best_dist = d
			best_name = str(lm.get("name", best_name))
	if best_dist > 140.0:
		return "VIT Campus Grounds (%dm to %s)" % [int(best_dist), best_name]
	return best_name
