extends Node3D
class_name InteriorManager

signal interior_mode_changed(inside: bool, is_open_courtyard: bool)

const MANIFEST_PATH := "res://assets/interiors_manifest.json"
const INTERIOR_BASE_POS := Vector3(5000.0, 0.0, 5000.0)
const OPEN_COURTYARD_IDS := ["mgrBlock", "gdnBlock", "smvBlock"]
const AUTO_DOOR_SCRIPT := preload("res://scripts/AutoDoor.gd")

var interiors_meta: Dictionary = {}
var exterior_triggers: Array = []
var _interior_origins: Dictionary = {}

var active_interior_id: String = ""
var active_interior_name: String = ""
var _active_origin: Vector3 = INTERIOR_BASE_POS
var _active_interior_node: Node3D = null
var _active_exit_triggers: Array = []
var _last_return_spawn: Vector3 = Vector3(0.0, 1.2, 30.0)

var _campus_builder_ref: Node3D = null
var _vehicle_spawner_ref: Node3D = null
var _npc_population_ref: Node3D = null

var _exterior_rings: Array[MeshInstance3D] = []
var _interior_rings: Array[MeshInstance3D] = []
var _active_auto_doors: Array[Node3D] = []
var _active_grid_lights: Array[OmniLight3D] = []
var _pending_room_lights: Array[Vector3] = []
var _active_floor_ys: Array[float] = []
var _overhead_slab_aabbs: Array[AABB] = []
var _startup_safety_bodies: Dictionary = {}
var _pulse_time: float = 0.0


func set_exterior_refs(builder_ref: Node3D, vspawn_ref: Node3D, npc_ref: Node3D) -> void:
	_campus_builder_ref = builder_ref
	_vehicle_spawner_ref = vspawn_ref
	_npc_population_ref = npc_ref


func _set_exterior_visible(vis: bool) -> void:
	if _campus_builder_ref and is_instance_valid(_campus_builder_ref):
		_campus_builder_ref.visible = vis
	if _vehicle_spawner_ref and is_instance_valid(_vehicle_spawner_ref):
		_vehicle_spawner_ref.visible = vis
	if _npc_population_ref and is_instance_valid(_npc_population_ref):
		_npc_population_ref.visible = vis


func _ready() -> void:
	_load_manifest()
	_build_startup_interior_colliders()
	_spawn_exterior_rings()


func _build_startup_interior_colliders() -> void:
	# Build thick solid 1.0m floor slabs (top at exact Y = 0.0) and tall perimeter walls
	# at startup for all interiors so Jolt Physics broadphase has active colliders BEFORE [E] entry.
	for id_key in interiors_meta.keys():
		var id := str(id_key)
		var origin: Vector3 = _interior_origins.get(id, INTERIOR_BASE_POS)
		var body := StaticBody3D.new()
		body.name = "StartupSafetyCollider_%s" % id
		body.position = origin
		body.collision_layer = 3

		# 140m x 1.0m x 140m solid floor slab, top surface at exact Y = 0.0
		var floor_cs := CollisionShape3D.new()
		var floor_box := BoxShape3D.new()
		floor_box.size = Vector3(140.0, 1.0, 140.0)
		floor_cs.shape = floor_box
		floor_cs.position = Vector3(0.0, -0.5, 0.0)
		body.add_child(floor_cs)

		# Perimeter containment walls (height = 24m) so open-courtyard interiors cannot fall off edge
		for wall_spec in [
			[Vector3(140.0, 24.0, 2.0), Vector3(0.0, 11.5, -69.0)],
			[Vector3(140.0, 24.0, 2.0), Vector3(0.0, 11.5, 69.0)],
			[Vector3(2.0, 24.0, 140.0), Vector3(-69.0, 11.5, 0.0)],
			[Vector3(2.0, 24.0, 140.0), Vector3(69.0, 11.5, 0.0)],
		]:
			var wcs := CollisionShape3D.new()
			var wbox := BoxShape3D.new()
			wbox.size = wall_spec[0]
			wcs.shape = wbox
			wcs.position = wall_spec[1]
			body.add_child(wcs)

		add_child(body)
		_startup_safety_bodies[id] = body


func get_active_interior_root() -> Node3D:
	return _active_interior_node


func get_interior_origin() -> Vector3:
	return _active_origin


func _vec3_from(arr, fallback: Vector3 = Vector3.ZERO) -> Vector3:
	if typeof(arr) != TYPE_ARRAY or arr.size() < 3:
		return fallback
	return Vector3(float(arr[0]), float(arr[1]), float(arr[2]))


func _load_manifest() -> void:
	if not FileAccess.file_exists(MANIFEST_PATH):
		push_error("InteriorManager: Missing interiors_manifest.json")
		return
	var f := FileAccess.open(MANIFEST_PATH, FileAccess.READ)
	if f == null:
		return
	var parsed = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(parsed) == TYPE_DICTIONARY:
		interiors_meta = parsed.get("interiors", {})
		exterior_triggers = parsed.get("exteriorTriggers", [])
		var idx := 0
		for id_key in interiors_meta.keys():
			_interior_origins[str(id_key)] = INTERIOR_BASE_POS + Vector3(float(idx) * 250.0, 0.0, 0.0)
			idx += 1


func _make_ring_mat(col: Color, energy: float = 1.45) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.emission_enabled = true
	m.emission = col
	m.emission_energy_multiplier = energy
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m


func _spawn_exterior_rings() -> void:
	var ring_mesh := CylinderMesh.new()
	ring_mesh.top_radius = 1.25
	ring_mesh.bottom_radius = 1.38
	ring_mesh.height = 0.06
	ring_mesh.radial_segments = 24
	var ring_mat := _make_ring_mat(Color(0.12, 0.78, 0.96), 1.4)

	for trig in exterior_triggers:
		var p := _vec3_from(trig.get("position"))
		var pad := MeshInstance3D.new()
		pad.mesh = ring_mesh
		pad.material_override = ring_mat
		pad.position = Vector3(p.x, p.y + 0.06, p.z)
		add_child(pad)
		_exterior_rings.append(pad)


func _process(delta: float) -> void:
	_pulse_time += delta
	var s := 1.0 + sin(_pulse_time * 3.0) * 0.08
	if active_interior_id.is_empty():
		for r in _exterior_rings:
			if is_instance_valid(r):
				r.scale = Vector3(s, 1.0, s)
	else:
		for r in _interior_rings:
			if is_instance_valid(r):
				r.scale = Vector3(s, 1.0, s)


func check_door_proximity(player_pos: Vector3) -> Dictionary:
	if not active_interior_id.is_empty():
		var best_int: Dictionary = {}
		var best_d := 3.4
		for t in _active_exit_triggers:
			var wp: Vector3 = t["world_pos"]
			var rad := float(t.get("radius", 3.0))
			var d := player_pos.distance_to(wp)
			if d <= maxf(rad + 0.6, 2.8) and d < best_d:
				best_d = d
				best_int = t
		return best_int

	var best_ext: Dictionary = {}
	var best_ed := 4.2
	for trig in exterior_triggers:
		var p := _vec3_from(trig.get("position"))
		var rad := maxf(float(trig.get("radius", 3.0)), 3.2)
		var d := player_pos.distance_to(p)
		if d <= rad + 0.8 and d < best_ed:
			best_ed = d
			best_ext = {
				"action": "enter",
				"id": str(trig.get("targetInterior", "")),
				"label": str(trig.get("label", "Enter Building")),
				"spawnKey": str(trig.get("spawnKey", "")),
				"returnSpawn": _vec3_from(trig.get("returnSpawn"), p + Vector3(0.0, 0.5, 4.0)),
			}
	return best_ext


func execute_door_interaction(info: Dictionary, current_player_pos: Vector3) -> Dictionary:
	var act := str(info.get("action", ""))
	if act == "use-lift":
		var local_tgt: Vector3 = _vec3_from(info.get("targetPos"))
		return {
			"ok": true,
			"mode": "lift",
			"is_open_courtyard": active_interior_id in OPEN_COURTYARD_IDS,
			"spawn_pos": _active_origin + local_tgt + Vector3(0.0, 0.25, 0.0),
			"toast": str(info.get("label", "Moved Floor")),
		}

	if act == "enter":
		var id := str(info.get("id", ""))
		var meta: Dictionary = interiors_meta.get(id, {})
		if meta.is_empty():
			return {"ok": false}
		var ret: Vector3 = info.get("returnSpawn", current_player_pos)
		_last_return_spawn = Vector3(ret.x, maxf(0.4, ret.y), ret.z)

		_unload_active_interior()
		_active_origin = _interior_origins.get(id, INTERIOR_BASE_POS)
		var loaded_ok := _load_interior_glb(id, meta, _active_origin)
		if not loaded_ok:
			return {"ok": false}

		_set_exterior_visible(false)
		active_interior_id = id
		active_interior_name = str(info.get("label", id)).replace("Enter ", "")
		interior_mode_changed.emit(true, id in OPEN_COURTYARD_IDS)

		var use_back := str(info.get("spawnKey", "")) == "back" and meta.get("backSpawnPoint") != null
		var sp_local := _vec3_from(meta.get("backSpawnPoint") if use_back else meta.get("spawnPoint"), Vector3(0, 0.2, 8))
		var target_pos := _active_origin + sp_local + Vector3(0.0, 0.15, 0.0)
		var world := get_world_3d()
		if world and world.direct_space_state:
			var ray_q := PhysicsRayQueryParameters3D.create(
				Vector3(target_pos.x, _active_origin.y + sp_local.y + 2.2, target_pos.z),
				Vector3(target_pos.x, _active_origin.y + sp_local.y - 4.0, target_pos.z)
			)
			ray_q.collide_with_bodies = true
			ray_q.collide_with_areas = false
			var hit := world.direct_space_state.intersect_ray(ray_q)
			if not hit.is_empty():
				var hit_y := float(hit["position"].y)
				if hit_y >= _active_origin.y - 0.5 and hit_y <= _active_origin.y + sp_local.y + 1.2:
					target_pos.y = hit_y + 0.15
		return {
			"ok": true,
			"mode": "interior",
			"is_open_courtyard": id in OPEN_COURTYARD_IDS,
			"spawn_pos": target_pos,
			"interior_root_y": _active_origin.y,
			"toast": "Entered %s" % active_interior_name,
		}

	if act == "exit-interior":
		var prev_name := active_interior_name
		_unload_active_interior()
		_set_exterior_visible(true)
		active_interior_id = ""
		active_interior_name = ""
		interior_mode_changed.emit(false, false)
		return {
			"ok": true,
			"mode": "exterior",
			"is_open_courtyard": false,
			"spawn_pos": _last_return_spawn + Vector3(0.0, 0.35, 0.0),
			"toast": "Exited %s" % prev_name,
		}

	return {"ok": false}


func force_exit_to_exterior() -> void:
	_set_exterior_visible(true)
	if not active_interior_id.is_empty():
		_unload_active_interior()
		active_interior_id = ""
		active_interior_name = ""
	interior_mode_changed.emit(false, false)


func _unload_active_interior() -> void:
	_active_exit_triggers.clear()
	_interior_rings.clear()
	_active_auto_doors.clear()
	_active_grid_lights.clear()
	_pending_room_lights.clear()
	_active_floor_ys.clear()
	_overhead_slab_aabbs.clear()
	if _active_interior_node != null and is_instance_valid(_active_interior_node):
		_active_interior_node.queue_free()
		_active_interior_node = null


func get_active_auto_doors() -> Array[Node3D]:
	return _active_auto_doors


func get_active_door_count() -> int:
	return _active_auto_doors.size()


func get_active_light_count() -> int:
	return _active_grid_lights.size()


func _load_interior_glb(id: String, meta: Dictionary, origin: Vector3) -> bool:
	var file_path := str(meta.get("file", ""))
	if file_path.is_empty() or not ResourceLoader.exists(file_path):
		push_error("InteriorManager: Missing interior GLB %s" % file_path)
		return false

	var packed := ResourceLoader.load(file_path) as PackedScene
	if packed == null:
		return false

	var inst := packed.instantiate() as Node3D
	inst.name = "ActiveInterior_%s" % id
	inst.position = origin
	add_child(inst)
	_active_interior_node = inst

	var inst_inv: Transform3D = inst.global_transform.affine_inverse()
	var door_info := _wire_glb_auto_doors(inst, inst_inv)
	var excluded_meshes: Dictionary = door_info.get("door_meshes", {})
	var room_lights: Array[Vector3] = door_info.get("room_lights", [])

	if id == "silverJubileeTower":
		var sjt_info := _upgrade_sjt_classrooms(inst, inst_inv)
		for mid in sjt_info.get("hidden_wall_ids", {}).keys():
			excluded_meshes[mid] = true
		for rpos in sjt_info.get("room_lights", []):
			room_lights.append(rpos)

	# 1. Chunked StaticBody3D trimesh colliders (max 64 shapes per body to respect Jolt sub-shape ID limit)
	var chunk_idx := 0
	var shapes_in_chunk := 0
	var col_body := StaticBody3D.new()
	col_body.name = "InteriorCollisionChunk_0"
	inst.add_child(col_body)

	var queue: Array[Node] = [inst]
	var mesh_count := 0
	var min_pt := Vector3(1e5, 1e5, 1e5)
	var max_pt := Vector3(-1e5, -1e5, -1e5)
	var collected_meshes: Array[Dictionary] = []

	while not queue.is_empty():
		var node: Node = queue.pop_back()
		if node is StaticBody3D or node.get_script() == AUTO_DOOR_SCRIPT:
			continue
		for c in node.get_children():
			if not (c is StaticBody3D):
				queue.append(c)

		if node is MeshInstance3D:
			var mi := node as MeshInstance3D
			if mi.mesh == null or not mi.visible:
				continue
			mesh_count += 1
			var xform := inst_inv * mi.global_transform
			var local_aabb := mi.get_aabb()
			var aabb := xform * local_aabb
			min_pt = min_pt.min(aabb.position)
			max_pt = max_pt.max(aabb.position + aabb.size)
			collected_meshes.append({"mi": mi, "aabb": aabb})

			if aabb.size.x >= 2.5 and aabb.size.z >= 2.5 and aabb.size.y <= 1.2:
				_overhead_slab_aabbs.append(aabb)

			if (aabb.size.x >= 10.0 or aabb.size.z >= 10.0) and aabb.size.x >= 5.0 and aabb.size.z >= 5.0 and aabb.size.y <= 0.65:
				var top_y := aabb.position.y + aabb.size.y
				var matched_floor := false
				for fy in _active_floor_ys:
					if absf(fy - top_y) < 2.6:
						matched_floor = true
						break
				if not matched_floor:
					_active_floor_ys.append(top_y)

			if excluded_meshes.has(mi.get_instance_id()):
				continue

			# Skip tiny decorative props (< 0.28m max dim) from physics trimeshes for fast Jolt performance
			var max_dim := maxf(aabb.size.x, maxf(aabb.size.y, aabb.size.z))
			if max_dim < 0.28:
				continue

			var shape := mi.mesh.create_trimesh_shape()
			if shape != null:
				if shapes_in_chunk >= 64:
					chunk_idx += 1
					shapes_in_chunk = 0
					col_body = StaticBody3D.new()
					col_body.name = "InteriorCollisionChunk_%d" % chunk_idx
					inst.add_child(col_body)
				var cs := CollisionShape3D.new()
				cs.shape = shape
				cs.transform = xform
				col_body.add_child(cs)
				shapes_in_chunk += 1

	# 1A. Normalize ceiling, floor, and near-black furniture materials so zero dark crushes occur
	if mesh_count > 0:
		_normalize_interior_materials(collected_meshes, id, max_pt.y)

	# 1B. Dedicated solid 1.0m floor slab (top at Y = 0.0) + perimeter walls >= 12.0m fit around exact interior bounds
	if mesh_count > 0:
		var safety_body := StaticBody3D.new()
		safety_body.name = "InteriorExactSafetyFloorWalls"
		safety_body.collision_layer = 3
		inst.add_child(safety_body)

		var bw := maxf(max_pt.x - min_pt.x + 12.0, 28.0)
		var bd := maxf(max_pt.z - min_pt.z + 12.0, 28.0)
		var cx := (min_pt.x + max_pt.x) * 0.5
		var cz := (min_pt.z + max_pt.z) * 0.5

		var exact_floor_cs := CollisionShape3D.new()
		var exact_floor_box := BoxShape3D.new()
		exact_floor_box.size = Vector3(bw, 1.0, bd)
		exact_floor_cs.shape = exact_floor_box
		exact_floor_cs.position = Vector3(cx, -0.5, cz)
		safety_body.add_child(exact_floor_cs)

		var wall_h := maxf(max_pt.y + 6.0, 12.0)
		var hw := bw * 0.5
		var hd := bd * 0.5
		for ws in [
			[Vector3(bw, wall_h, 1.2), Vector3(cx, wall_h * 0.5 - 0.5, cz - hd)],
			[Vector3(bw, wall_h, 1.2), Vector3(cx, wall_h * 0.5 - 0.5, cz + hd)],
			[Vector3(1.2, wall_h, bd), Vector3(cx - hw, wall_h * 0.5 - 0.5, cz)],
			[Vector3(1.2, wall_h, bd), Vector3(cx + hw, wall_h * 0.5 - 0.5, cz)],
		]:
			var pw_cs := CollisionShape3D.new()
			var pw_box := BoxShape3D.new()
			pw_box.size = ws[0]
			pw_cs.shape = pw_box
			pw_cs.position = ws[1]
			safety_body.add_child(pw_cs)

	# 2. Populate uniform 7m x 7m ceiling light grid + visible LED tubes + room lights
	_pending_room_lights = room_lights
	inst.set_meta("bounds_min", min_pt)
	inst.set_meta("bounds_max", max_pt)
	inst.set_meta("building_id", id)
	populate_interior_lighting(inst, _classify_room_type(id))

	# 3. Interior Exit & Multi-Floor Lift Triggers + Glowing Floor Pads
	var exit_ring_mesh := CylinderMesh.new()
	exit_ring_mesh.top_radius = 1.15
	exit_ring_mesh.bottom_radius = 1.28
	exit_ring_mesh.height = 0.05
	exit_ring_mesh.radial_segments = 24
	var exit_mat := _make_ring_mat(Color(0.98, 0.58, 0.14), 1.55)
	var lift_mat := _make_ring_mat(Color(0.22, 0.92, 0.48), 1.45)

	for key in ["exitTrigger", "backExitTrigger"]:
		var et = meta.get(key)
		if typeof(et) == TYPE_DICTIONARY and not et.is_empty():
			var lp := _vec3_from(et.get("position"))
			var pad := MeshInstance3D.new()
			pad.mesh = exit_ring_mesh
			pad.material_override = exit_mat
			pad.position = Vector3(lp.x, lp.y + 0.05, lp.z)
			inst.add_child(pad)
			_interior_rings.append(pad)
			_active_exit_triggers.append({
				"action": "exit-interior",
				"label": str(et.get("label", "Exit Building")),
				"world_pos": origin + lp,
				"radius": float(et.get("radius", 3.0)),
			})

	for lt in meta.get("liftTriggers", []):
		if typeof(lt) == TYPE_DICTIONARY:
			var lp := _vec3_from(lt.get("position"))
			var pad := MeshInstance3D.new()
			pad.mesh = exit_ring_mesh
			pad.material_override = lift_mat
			pad.position = Vector3(lp.x, lp.y + 0.05, lp.z)
			inst.add_child(pad)
			_interior_rings.append(pad)
			_active_exit_triggers.append({
				"action": "use-lift",
				"label": str(lt.get("label", "Use Lift")),
				"world_pos": origin + lp,
				"targetPos": lt.get("targetPos"),
				"radius": float(lt.get("radius", 2.2)),
			})

	return true


func _add_interior_omni(parent: Node3D, local_pos: Vector3, col: Color, omni_range: float, energy: float, attenuation: float = 1.6) -> OmniLight3D:
	var omni := OmniLight3D.new()
	omni.position = local_pos
	omni.light_color = col
	omni.omni_range = omni_range
	omni.light_energy = energy
	omni.omni_attenuation = attenuation
	omni.distance_fade_enabled = true
	omni.distance_fade_begin = 24.0
	omni.distance_fade_length = 8.0
	omni.shadow_enabled = false
	parent.add_child(omni)
	return omni


func _classify_room_type(id: String) -> String:
	var low := id.to_lower()
	if low.begins_with("mh") or low.begins_with("lh") or "hostel" in low:
		return "hostel"
	if "food" in low or "mess" in low or "cafe" in low:
		return "food"
	if "library" in low:
		return "library"
	if "auditorium" in low:
		return "auditorium"
	if "hospital" in low:
		return "hospital"
	if "stadium" in low or "sports" in low:
		return "sports"
	return "academic"


func _normalize_interior_materials(collected_meshes: Array[Dictionary], id: String, top_y: float) -> void:
	## Calibrates wall, ceiling, floor, courtyard foliage, and furniture reflectances
	## so interiors have natural 3D depth with zero washed-out glare or pure-black crushes.
	var is_mgr := (id == "mgrBlock")
	for entry in collected_meshes:
		var mi: MeshInstance3D = entry["mi"]
		var aabb: AABB = entry["aabb"]
		var is_large_horiz := (aabb.size.x >= 4.0 and aabb.size.z >= 4.0 and aabb.size.y <= 0.85)
		var slab_top := aabb.position.y + aabb.size.y
		var is_top_ceiling := is_large_horiz and (slab_top >= top_y - 1.1) and (top_y > 2.8)
		var is_floor := is_large_horiz and not is_top_ceiling and (aabb.size.y <= 0.65)
		var is_wall := (not is_large_horiz) and aabb.size.y >= 2.0 and (aabb.size.x >= 2.0 or aabb.size.z >= 2.0) and minf(aabb.size.x, aabb.size.z) <= 0.75
		var max_dim := maxf(aabb.size.x, maxf(aabb.size.y, aabb.size.z))

		for s in range(mi.mesh.get_surface_count()):
			var mat := mi.get_active_material(s)
			if not (mat is BaseMaterial3D):
				continue
			var bm := mat as BaseMaterial3D
			var dup := bm.duplicate() as BaseMaterial3D
			dup.cull_mode = BaseMaterial3D.CULL_DISABLED
			dup.ao_light_affect = 0.20

			var c := dup.albedo_color
			var is_foliage := (c.g > c.r * 1.12 and c.g > c.b * 1.12) and (not is_floor) and (not is_top_ceiling)

			if is_foliage:
				dup.emission_enabled = false
				if c.v > 0.45:
					c.v = 0.45
					dup.albedo_color = c
				dup.roughness = maxf(dup.roughness, 0.82)
				dup.metallic = 0.0
			elif is_top_ceiling:
				dup.albedo_color = Color(0.76, 0.77, 0.79)
				dup.roughness = 0.90
				dup.metallic = 0.0
			elif is_floor:
				dup.roughness = 0.50
				dup.metallic = minf(dup.metallic, 0.12)
				var floor_lum := dup.albedo_color.get_luminance()
				if dup.albedo_texture == null:
					if floor_lum < 0.24 or floor_lum > 0.58:
						dup.albedo_color = Color(0.58, 0.44, 0.36) if is_mgr else Color(0.54, 0.52, 0.48)
				elif floor_lum > 0.72:
					dup.albedo_color = Color(0.76, 0.64, 0.54) if is_mgr else Color(0.74, 0.72, 0.68)
			elif is_wall and not dup.emission_enabled:
				dup.roughness = 0.85
				dup.metallic = 0.0
				var wall_lum := dup.albedo_color.get_luminance()
				if dup.albedo_texture == null:
					if wall_lum > 0.72 or wall_lum < 0.18:
						dup.albedo_color = Color(0.72, 0.70, 0.65)
				elif wall_lum > 0.78:
					dup.albedo_color = Color(0.78, 0.76, 0.72)
			elif not dup.emission_enabled:
				var was_metallic := dup.metallic > 0.40
				dup.metallic = minf(dup.metallic, 0.25)
				if dup.albedo_color.get_luminance() < 0.12 and dup.albedo_texture == null:
					if was_metallic or max_dim < 0.45:
						dup.albedo_color = Color(0.62, 0.65, 0.68)
						dup.roughness = clampf(dup.roughness, 0.55, 0.68)
					elif aabb.size.x >= 0.45 and aabb.size.z >= 0.45 and aabb.size.y <= 1.5:
						dup.albedo_color = Color(0.55, 0.36, 0.22)
						dup.roughness = clampf(dup.roughness, 0.55, 0.72)
					else:
						dup.albedo_color = Color(0.36, 0.42, 0.52)
						dup.roughness = clampf(dup.roughness, 0.58, 0.75)

			mi.set_surface_override_material(s, dup)


func _has_ceiling_above(fixture_pos: Vector3, is_top_floor: bool, max_y: float) -> bool:
	## Verifies a real ceiling/upper-floor slab covers (fixture_pos.x, fixture_pos.z)
	## so no LED strips or OmniLights float above open courtyards or terraces.
	var max_delta := (max_y - fixture_pos.y + 1.0) if is_top_floor else 2.5
	for slab in _overhead_slab_aabbs:
		if fixture_pos.x < slab.position.x + 0.4 or fixture_pos.x > slab.position.x + slab.size.x - 0.4:
			continue
		if fixture_pos.z < slab.position.z + 0.4 or fixture_pos.z > slab.position.z + slab.size.z - 0.4:
			continue
		var s_bottom := slab.position.y
		if s_bottom >= fixture_pos.y - 0.35 and s_bottom <= fixture_pos.y + max_delta:
			return true
	return false


func populate_interior_lighting(room_root: Node3D, room_type: String) -> int:
	## Places a calibrated 15.0m x 15.0m ceiling LED fixture + shadowless OmniLight3D grid
	## ONLY where a real ceiling slab exists overhead (never over open courtyards).
	if room_root == null:
		return 0

	var min_pt: Vector3 = room_root.get_meta("bounds_min", Vector3(-16.0, 0.0, -16.0))
	var max_pt: Vector3 = room_root.get_meta("bounds_max", Vector3(16.0, 4.2, 16.0))
	var is_warm := (room_type == "hostel" or room_type == "food")
	var light_col := Color(1.0, 0.95, 0.86) if is_warm else Color(0.96, 0.98, 1.0)
	var span_x := maxf(max_pt.x - min_pt.x, 12.0)
	var span_z := maxf(max_pt.z - min_pt.z, 12.0)
	var is_tall_hall := (room_type in ["auditorium", "library", "sports"])

	var floor_ys: Array[float] = []
	for fy in _active_floor_ys:
		if fy < max_pt.y - 1.4 or max_pt.y <= 3.0:
			floor_ys.append(fy)
	if floor_ys.is_empty():
		floor_ys.append(maxf(min_pt.y, 0.0))
	floor_ys.sort()

	var fixture_positions: Array[Vector3] = []
	var light_specs: Array[Dictionary] = []

	var nx := maxi(1, int(ceil(maxf(span_x - 3.0, 1.0) / 15.0)))
	var nz := maxi(1, int(ceil(maxf(span_z - 3.0, 1.0) / 15.0)))
	var cx := (min_pt.x + max_pt.x) * 0.5
	var cz := (min_pt.z + max_pt.z) * 0.5
	var step_x := 15.0 if nx > 1 else 0.0
	var step_z := 15.0 if nz > 1 else 0.0
	var start_x := cx - step_x * float(nx - 1) * 0.5
	var start_z := cz - step_z * float(nz - 1) * 0.5

	for f_idx in range(floor_ys.size()):
		var fy := floor_ys[f_idx]
		var is_top_floor := (f_idx == floor_ys.size() - 1)
		var ceil_y: float
		if not is_top_floor:
			ceil_y = floor_ys[f_idx + 1]
		else:
			var rem_h := max_pt.y - fy
			var fallback_h := 7.5 if room_type in ["auditorium", "sports"] else 4.0
			ceil_y = fy + clampf(rem_h if rem_h >= 2.8 else fallback_h, 3.4, 9.5)

		var fixture_y := ceil_y - 0.35
		var light_y := fixture_y - 0.25
		var range_m := 15.0 if (is_tall_hall or (maxf(span_x, span_z) >= 40.0 and f_idx == 0)) else 12.0
		var energy := 0.70 if is_tall_hall else 0.55

		for ix in range(nx):
			var lx := start_x + float(ix) * step_x
			for iz in range(nz):
				var lz := start_z + float(iz) * step_z
				var fpos := Vector3(lx, fixture_y, lz)
				if not _has_ceiling_above(fpos, is_top_floor, max_pt.y):
					continue
				fixture_positions.append(fpos)
				light_specs.append({
					"pos": Vector3(lx, light_y, lz),
					"range": range_m,
					"energy": energy,
				})

	# Add a gentle ceiling light in individual auto-door rooms only if >= 11m away from existing lights
	for rpos in _pending_room_lights:
		var r_fix := Vector3(rpos.x, rpos.y + 0.25, rpos.z)
		if not _has_ceiling_above(r_fix, true, max_pt.y):
			continue
		var near_existing := false
		for sp in light_specs:
			var lp: Vector3 = sp["pos"]
			if absf(lp.y - rpos.y) < 2.2 and Vector2(lp.x - rpos.x, lp.z - rpos.z).length_squared() < 121.0:
				near_existing = true
				break
		if not near_existing:
			fixture_positions.append(r_fix)
			light_specs.append({
				"pos": rpos,
				"range": 12.0,
				"energy": 0.55,
			})

	# Batched MultiMeshInstance3D for crisp, glare-free emissive LED ceiling tubes (1 draw call)
	var lights_container := Node3D.new()
	lights_container.name = "InteriorCeilingLightGrid"
	room_root.add_child(lights_container)

	if not fixture_positions.is_empty():
		var led_mesh := BoxMesh.new()
		led_mesh.size = Vector3(1.4, 0.06, 0.22)
		var led_mat := StandardMaterial3D.new()
		led_mat.albedo_color = Color(0.92, 0.94, 0.96)
		led_mat.emission_enabled = true
		led_mat.emission = Color(1.0, 0.98, 0.94)
		led_mat.emission_energy_multiplier = 1.05
		led_mat.roughness = 0.30
		led_mesh.material = led_mat

		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = led_mesh
		mm.instance_count = fixture_positions.size()
		for idx in range(fixture_positions.size()):
			mm.set_instance_transform(idx, Transform3D(Basis.IDENTITY, fixture_positions[idx]))

		var mmi := MultiMeshInstance3D.new()
		mmi.name = "InteriorCeilingLEDTubes"
		mmi.multimesh = mm
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		lights_container.add_child(mmi)

	for sp in light_specs:
		var omni := _add_interior_omni(
			lights_container,
			sp["pos"],
			light_col,
			float(sp["range"]),
			float(sp["energy"]),
			1.6
		)
		_active_grid_lights.append(omni)

	return _active_grid_lights.size()


func _wire_glb_auto_doors(inst: Node3D, inst_inv: Transform3D) -> Dictionary:
	## Detects every Three.js createHingedDoor pivot node in an imported GLB interior,
	## excludes door leaf/handle meshes from static trimesh colliders, computes inward swing
	## direction away from the central hallway, and attaches AutoDoor.
	var door_meshes: Dictionary = {}
	var room_lights: Array[Vector3] = []
	var queue: Array[Node] = [inst]

	while not queue.is_empty():
		var node: Node = queue.pop_back()
		if node is Node3D and not (node is MeshInstance3D):
			var children := node.get_children()
			if children.size() >= 2 and children.size() <= 5:
				var leaf_mi: MeshInstance3D = null
				var leaf_size := Vector3.ZERO
				for ch in children:
					if ch is MeshInstance3D:
						var mi := ch as MeshInstance3D
						if mi.mesh == null:
							continue
						var sz := mi.get_aabb().size
						if sz.z >= 0.02 and sz.z <= 0.14 and sz.x >= 0.60 and sz.x <= 2.90 and sz.y >= 1.65 and sz.y <= 3.15:
							if absf(mi.position.x - sz.x * 0.5) < 0.18 and mi.position.y > 0.65:
								leaf_mi = mi
								leaf_size = sz
								break
				if leaf_mi != null:
					var pivot := node as Node3D
					for ch in children:
						if ch is MeshInstance3D:
							door_meshes[ch.get_instance_id()] = true
					var swing_info := _compute_inward_swing_sign(pivot, leaf_mi, leaf_size.x, inst_inv)
					var swing_sign: float = swing_info["swing_sign"]
					var room_light_local: Vector3 = swing_info["room_light_local"]
					pivot.set_script(AUTO_DOOR_SCRIPT)
					if pivot.has_method("setup_door"):
						pivot.call("setup_door", leaf_mi, leaf_size, swing_sign)
						_active_auto_doors.append(pivot)
						room_lights.append(room_light_local)
					continue

		for c in node.get_children():
			queue.append(c)

	return {
		"door_meshes": door_meshes,
		"room_lights": room_lights,
	}


func _compute_inward_swing_sign(
	pivot: Node3D,
	leaf_mi: MeshInstance3D,
	leaf_width: float,
	inst_inv: Transform3D
) -> Dictionary:
	var door_local: Vector3 = (inst_inv * pivot.global_transform) * leaf_mi.position
	var n_local: Vector3 = (inst_inv.basis * (pivot.global_transform.basis * Vector3(0.0, 0.0, 1.0))).normalized()
	var z_corridor := absf(n_local.z) >= absf(n_local.x)

	var best_sign := 1.0
	var best_score := -1e6
	var best_inward_dir := Vector3(0.0, 0.0, 1.0)
	for cand_sign in [1.0, -1.0]:
		var rot_basis := pivot.global_transform.basis.rotated(Vector3.UP, cand_sign * deg_to_rad(95.0))
		var tip_world: Vector3 = pivot.global_transform.origin + rot_basis * Vector3(leaf_width, 0.0, 0.0)
		var tip_local: Vector3 = inst_inv * tip_world
		var score := (absf(tip_local.z) - absf(door_local.z)) if z_corridor else (absf(tip_local.x) - absf(door_local.x))
		if score > best_score:
			best_score = score
			best_sign = cand_sign
			best_inward_dir = (tip_local - door_local)
			best_inward_dir.y = 0.0
			if best_inward_dir.length_squared() > 0.001:
				best_inward_dir = best_inward_dir.normalized()

	var room_light_local := Vector3(
		door_local.x + best_inward_dir.x * 2.8,
		door_local.y + 1.85,
		door_local.z + best_inward_dir.z * 2.8
	)
	return {
		"swing_sign": best_sign,
		"room_light_local": room_light_local,
	}


func _upgrade_sjt_classrooms(inst: Node3D, inst_inv: Transform3D) -> Dictionary:
	## Silver Jubilee Tower (SJT) exports furnished classrooms & labs behind unbroken 14m walls.
	## Replaces each front corridor wall with segmented piers + lintel + real AutoDoor cutout.
	var hidden_wall_ids: Dictionary = {}
	var room_lights: Array[Vector3] = []
	var sjt_body := StaticBody3D.new()
	sjt_body.name = "SJTClassroomWalls"
	sjt_body.collision_layer = 3
	inst.add_child(sjt_body)

	var frame_mat := StandardMaterial3D.new()
	frame_mat.albedo_color = Color(0.24, 0.14, 0.08)
	frame_mat.roughness = 0.55
	var door_mat := StandardMaterial3D.new()
	door_mat.albedo_color = Color(0.46, 0.27, 0.14)
	door_mat.roughness = 0.48
	var brass_mat := StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.84, 0.68, 0.26)
	brass_mat.metallic = 0.85
	brass_mat.roughness = 0.28
	var glass_mat := StandardMaterial3D.new()
	glass_mat.albedo_color = Color(0.75, 0.88, 0.96, 0.35)
	glass_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glass_mat.roughness = 0.1

	var queue: Array[Node] = [inst]
	while not queue.is_empty():
		var node: Node = queue.pop_back()
		if node == sjt_body:
			continue
		for c in node.get_children():
			queue.append(c)
		if node is MeshInstance3D:
			var mi := node as MeshInstance3D
			if mi.mesh == null:
				continue
			var sz := mi.get_aabb().size
			var local_pos := (inst_inv * mi.global_transform).origin
			if absf(sz.x - 14.0) < 0.4 and sz.y > 3.2 and sz.z < 0.35 and absf(local_pos.x) > 12.0 and absf(local_pos.z) > 4.5 and absf(local_pos.z) < 7.0:
				hidden_wall_ids[mi.get_instance_id()] = true
				mi.visible = false
				var wall_mat := mi.get_active_material(0)
				var wall_h := sz.y
				var door_w := 2.2
				var door_h := 2.65
				var pier_w := (sz.x - door_w) * 0.5
				var y_base := local_pos.y - wall_h * 0.5

				# Left & right wall piers + upper lintel above the doorway
				_add_sjt_box(sjt_body, Vector3(pier_w, wall_h, 0.22), Vector3(local_pos.x - (door_w * 0.5 + pier_w * 0.5), local_pos.y, local_pos.z), wall_mat)
				_add_sjt_box(sjt_body, Vector3(pier_w, wall_h, 0.22), Vector3(local_pos.x + (door_w * 0.5 + pier_w * 0.5), local_pos.y, local_pos.z), wall_mat)
				var lintel_h := maxf(wall_h - door_h, 0.3)
				_add_sjt_box(sjt_body, Vector3(door_w, lintel_h, 0.22), Vector3(local_pos.x, y_base + door_h + lintel_h * 0.5, local_pos.z), wall_mat)

				# Oak doorframe jambs + header (visual only inside sjt_body)
				_add_sjt_box(sjt_body, Vector3(0.08, door_h, 0.25), Vector3(local_pos.x - door_w * 0.5 + 0.04, y_base + door_h * 0.5, local_pos.z), frame_mat, false)
				_add_sjt_box(sjt_body, Vector3(0.08, door_h, 0.25), Vector3(local_pos.x + door_w * 0.5 - 0.04, y_base + door_h * 0.5, local_pos.z), frame_mat, false)
				_add_sjt_box(sjt_body, Vector3(door_w + 0.12, 0.10, 0.25), Vector3(local_pos.x, y_base + door_h + 0.04, local_pos.z), frame_mat, false)

				# Procedural hinged AutoDoor swinging into the room (away from central corridor Z = 0)
				var swing_sign := -1.0 if local_pos.z > 0.0 else 1.0
				var door_pos := Vector3(local_pos.x, y_base, local_pos.z)
				var ad: Node3D = _create_procedural_auto_door(inst, door_pos, door_w - 0.12, door_h - 0.05, swing_sign, door_mat, brass_mat, glass_mat)
				_active_auto_doors.append(ad)

				var room_dir_z := 3.6 if local_pos.z > 0.0 else -3.6
				room_lights.append(Vector3(local_pos.x, y_base + 3.45, local_pos.z + room_dir_z))

	return {
		"hidden_wall_ids": hidden_wall_ids,
		"room_lights": room_lights,
	}


func _add_sjt_box(parent: StaticBody3D, size: Vector3, pos: Vector3, mat: Material, with_collider: bool = true) -> void:
	var mi := MeshInstance3D.new()
	var box_mesh := BoxMesh.new()
	box_mesh.size = size
	mi.mesh = box_mesh
	mi.position = pos
	if mat != null:
		mi.material_override = mat
	parent.add_child(mi)

	if with_collider:
		var cs := CollisionShape3D.new()
		var box_shape := BoxShape3D.new()
		box_shape.size = size
		cs.shape = box_shape
		cs.position = pos
		parent.add_child(cs)


func _create_procedural_auto_door(
	parent: Node3D,
	doorway_base_pos: Vector3,
	leaf_w: float,
	leaf_h: float,
	swing_sign: float,
	door_mat: Material,
	brass_mat: Material,
	glass_mat: Material
) -> Node3D:
	var holder := Node3D.new()
	holder.position = doorway_base_pos
	parent.add_child(holder)

	var pivot := Node3D.new()
	pivot.name = "SJTAutoDoorPivot"
	pivot.position = Vector3(-leaf_w * 0.5, 0.0, 0.0)
	holder.add_child(pivot)

	var leaf_mi := MeshInstance3D.new()
	var leaf_box := BoxMesh.new()
	leaf_box.size = Vector3(leaf_w, leaf_h, 0.06)
	leaf_mi.mesh = leaf_box
	leaf_mi.material_override = door_mat
	leaf_mi.position = Vector3(leaf_w * 0.5, leaf_h * 0.5, 0.0)
	pivot.add_child(leaf_mi)

	var glass_mi := MeshInstance3D.new()
	var glass_box := BoxMesh.new()
	glass_box.size = Vector3(0.24, 0.85, 0.075)
	glass_mi.mesh = glass_box
	glass_mi.material_override = glass_mat
	glass_mi.position = Vector3(leaf_w * 0.65, leaf_h * 0.62, 0.0)
	pivot.add_child(glass_mi)

	for side_z in [-0.055, 0.055]:
		var handle_mi := MeshInstance3D.new()
		var handle_box := BoxMesh.new()
		handle_box.size = Vector3(0.14, 0.032, 0.04)
		handle_mi.mesh = handle_box
		handle_mi.material_override = brass_mat
		handle_mi.position = Vector3(leaf_w - 0.14, 1.05, side_z)
		pivot.add_child(handle_mi)

	pivot.set_script(AUTO_DOOR_SCRIPT)
	pivot.call("setup_door", leaf_mi, Vector3(leaf_w, leaf_h, 0.06), swing_sign)
	return pivot
