extends "res://scripts/GTA6VehiclePhysics.gd"
class_name CampusCar

const VEHICLE_AUDIO_SCRIPT := preload("res://scripts/VehicleAudioController.gd")
const VEHICLE_CAMERA_SCRIPT := preload("res://scripts/VehicleCameraController.gd")

var vehicle_id: String = "supercar"
var vehicle_category: String = "Supercar"
var is_boat: bool = false

var driver_active: bool = false
var steering: float = 0.0
var is_ai_loop: bool = false
var ai_waypoints: Array = []
var ai_wp_index: int = 1
var ai_speed: float = 7.5
var _ai_wait: float = 0.0

var body_visual: Node3D
var rider_seat: Marker3D = null
var headlight_left: SpotLight3D
var headlight_right: SpotLight3D
var brake_light_mesh: MeshInstance3D
var lightbar_red: MeshInstance3D
var lightbar_blue: MeshInstance3D
var steer_visuals: Array[Node3D] = []
var pedal_crank: Node3D = null

var campus_builder_ref: Node = null
var audio_controller: Node3D = null
var cam_controller: VehicleCameraController = null
var _wheel_spin_accum: float = 0.0
var _boat_speed: float = 0.0
var _time_accum: float = 0.0


func configure_vehicle(spec: Dictionary, builder_ref: Node = null) -> void:
	campus_builder_ref = builder_ref
	vehicle_id = str(spec.get("type", "supercar"))
	vehicle_name = str(spec.get("name", "Campus Vehicle"))
	vehicle_category = str(spec.get("category", "Car"))
	var color: Color = spec.get("color", Color(0.82, 0.1, 0.14))
	var accent: Color = spec.get("accent", Color(0.05, 0.45, 0.85))
	is_boat = vehicle_id == "boat"
	forward_axis_sign = 1.0

	if vehicle_id == "shuttle_bus":
		apply_class_preset(VehicleClass.SHUTTLE_BUS)
	elif vehicle_id == "campus_bus":
		apply_class_preset(VehicleClass.CAMPUS_BUS)
	elif vehicle_id == "ambulance":
		apply_class_preset(VehicleClass.AMBULANCE)
	elif vehicle_id == "boat":
		apply_class_preset(VehicleClass.SEDAN)
		mass = 680.0
		freeze = true
	elif vehicle_id == "supercar":
		apply_class_preset(VehicleClass.SUPERCAR)
	elif vehicle_id == "sedan":
		apply_class_preset(VehicleClass.SEDAN)
	elif vehicle_id == "motorbike":
		apply_class_preset(VehicleClass.MOTORBIKE)
	elif vehicle_id == "scooter":
		apply_class_preset(VehicleClass.MOTORBIKE)
		mass = 190.0
		max_engine_force = 2400.0
		brake_force = 3200.0
		top_speed_kmh = 88.0
		suspension_stiffness = 8800.0
		suspension_bump_damping = 820.0
		suspension_rebound_damping = 980.0
	elif vehicle_id == "bicycle":
		apply_class_preset(VehicleClass.BICYCLE)

	center_of_mass_mode = RigidBody3D.CENTER_OF_MASS_MODE_CUSTOM
	center_of_mass = Vector3(0.0, -0.42, 0.0)
	linear_damp = 0.06
	angular_damp = 0.35
	can_sleep = false
	continuous_cd = true

	_build_vehicle_geometry(color, accent)
	_build_camera_and_lights()

	body_visual_node = body_visual
	if body_visual_node:
		_body_base_transform = body_visual_node.transform
	rider_seat_node = rider_seat

	headlight_nodes.clear()
	if headlight_left:
		headlight_nodes.append(headlight_left)
	if headlight_right:
		headlight_nodes.append(headlight_right)

	brakelight_meshes.clear()
	if brake_light_mesh:
		brakelight_meshes.append(brake_light_mesh)

	_set_headlights(false)

	var route: Array = spec.get("ai_waypoints", [])
	if not route.is_empty():
		is_ai_loop = true
		ai_waypoints = route
		ai_speed = float(spec.get("ai_speed", 7.2))
		freeze = true

	if audio_controller == null:
		audio_controller = VEHICLE_AUDIO_SCRIPT.new() as Node3D
		audio_controller.name = "VehicleAudioController"
		add_child(audio_controller)
	audio_controller.call("setup", self, vehicle_id)


func get_rider_seat() -> Marker3D:
	return rider_seat


func _make_mat(
	col: Color,
	metallic: float = 0.2,
	roughness: float = 0.45,
	alpha: float = 1.0,
	emission_power: float = 0.0,
	clearcoat_amt: float = 0.0,
	clearcoat_rough: float = 0.08
) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.metallic = metallic
	m.roughness = roughness
	if clearcoat_amt > 0.0:
		m.clearcoat_enabled = true
		m.clearcoat = clearcoat_amt
		m.clearcoat_roughness = clearcoat_rough
	if alpha < 0.99:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	if emission_power > 0.0:
		m.emission_enabled = true
		m.emission = col
		m.emission_energy_multiplier = emission_power
	return m


func _add_box(parent: Node3D, size: Vector3, pos: Vector3, mat: Material, rot_deg: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	mi.position = pos
	mi.rotation_degrees = rot_deg
	parent.add_child(mi)
	return mi


func _add_cyl(parent: Node3D, r_top: float, r_bot: float, h: float, pos: Vector3, mat: Material, rot_deg: Vector3 = Vector3.ZERO, segs: int = 18) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = r_top
	cm.bottom_radius = r_bot
	cm.height = h
	cm.radial_segments = segs
	mi.mesh = cm
	mi.material_override = mat
	mi.position = pos
	mi.rotation_degrees = rot_deg
	parent.add_child(mi)
	return mi


func _emit_quad(st: SurfaceTool, p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, out_hint: Vector3) -> void:
	var n := (p1 - p0).cross(p2 - p0)
	if n.dot(out_hint) >= 0.0:
		st.add_vertex(p0); st.add_vertex(p1); st.add_vertex(p2)
		st.add_vertex(p0); st.add_vertex(p2); st.add_vertex(p3)
	else:
		st.add_vertex(p0); st.add_vertex(p2); st.add_vertex(p1)
		st.add_vertex(p0); st.add_vertex(p3); st.add_vertex(p2)


func _add_lofted_hull(parent: Node3D, slices: Array, mat: Material) -> MeshInstance3D:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var rings: Array = []
	for sl in slices:
		var z := float(sl["z"])
		var hw := float(sl["hw"])
		var tw := float(sl.get("tw", hw * 0.88))
		var yb := float(sl["yb"])
		var yt := float(sl["yt"])
		var ym := lerpf(yb, yt, 0.52)
		var mw := maxf(hw, tw) * 1.03
		rings.append([
			Vector3(-hw, yb, z),
			Vector3(-mw, ym, z),
			Vector3(-tw, yt, z),
			Vector3(tw, yt, z),
			Vector3(mw, ym, z),
			Vector3(hw, yb, z),
		])

	for i in range(rings.size() - 1):
		var r0: Array = rings[i]
		var r1: Array = rings[i + 1]
		var center_mid: Vector3 = (r0[0] + r0[3] + r1[0] + r1[3]) * 0.25
		for j in range(6):
			var jn := (j + 1) % 6
			var qmid: Vector3 = (r0[j] + r0[jn] + r1[j] + r1[jn]) * 0.25
			_emit_quad(st, r0[j], r1[j], r1[jn], r0[jn], qmid - center_mid)

	var rb: Array = rings[0]
	var bc := Vector3(0.0, (rb[0].y + rb[2].y) * 0.5, rb[0].z)
	for j in range(6):
		var jn := (j + 1) % 6
		_emit_quad(st, bc, rb[j], rb[jn], bc, Vector3(0.0, 0.0, rb[0].z - (rings[1][0].z if rings.size() > 1 else 0.0)))

	var rf: Array = rings[rings.size() - 1]
	var fc := Vector3(0.0, (rf[0].y + rf[2].y) * 0.5, rf[0].z)
	for j in range(6):
		var jn := (j + 1) % 6
		_emit_quad(st, fc, rf[j], rf[jn], fc, Vector3(0.0, 0.0, rf[0].z - (rings[rings.size() - 2][0].z if rings.size() > 1 else 0.0)))

	st.generate_normals()
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = mat
	parent.add_child(mi)
	return mi


func _build_vehicle_geometry(paint_col: Color, accent_col: Color) -> void:
	body_visual = Node3D.new()
	body_visual.name = "BodyVisual"
	add_child(body_visual)

	var col_shape := CollisionShape3D.new()
	var box_shape := BoxShape3D.new()
	add_child(col_shape)

	var is_white_paint := paint_col.get_luminance() > 0.78
	var paint_mat := _make_mat(paint_col, 0.28 if is_white_paint else 0.65, 0.18, 1.0, 0.0, 1.0, 0.08)
	var accent_mat := _make_mat(accent_col, 0.55, 0.22, 1.0, 0.0, 1.0, 0.08)
	var white_mat := _make_mat(Color(0.95, 0.96, 0.98), 0.22, 0.18, 1.0, 0.0, 1.0, 0.08)
	var wood_mat := _make_mat(Color(0.50, 0.30, 0.14), 0.05, 0.68)
	var glass_mat := _make_mat(Color(0.06, 0.11, 0.18, 0.35), 0.35, 0.05, 0.35, 0.0, 1.0, 0.04)
	var tire_mat := _make_mat(Color(0.09, 0.10, 0.12), 0.06, 0.85)
	var carbon_mat := _make_mat(Color(0.10, 0.11, 0.13), 0.28, 0.32, 1.0, 0.0, 0.6, 0.12)
	var chrome_mat := _make_mat(Color(0.88, 0.91, 0.96), 0.90, 0.18)
	var caliper_col := Color(0.95, 0.72, 0.08) if paint_col.r < 0.35 else Color(0.88, 0.12, 0.12)
	var caliper_mat := _make_mat(caliper_col, 0.45, 0.26)
	var seat_mat := _make_mat(Color(0.14, 0.16, 0.20), 0.08, 0.72)
	var blue_seat_mat := _make_mat(Color(0.16, 0.32, 0.62), 0.05, 0.76)
	var head_mat := _make_mat(Color(0.98, 0.96, 0.88), 0.1, 0.15, 1.0, 2.2)
	var drl_mat := _make_mat(Color(0.92, 0.97, 1.0), 0.1, 0.15, 1.0, 2.6)
	var brake_mat := _make_mat(Color(0.96, 0.10, 0.12), 0.1, 0.2, 1.0, 0.65)
	var plate_mat := _make_mat(Color(0.95, 0.96, 0.98), 0.05, 0.35, 1.0, 0.55)

	if is_boat:
		box_shape.size = Vector3(1.85, 0.75, 4.1)
		col_shape.position = Vector3(0.0, 0.18, 0.0)
		col_shape.shape = box_shape

		_add_lofted_hull(body_visual, [
			{"z": -1.85, "hw": 0.78, "tw": 0.88, "yb": -0.24, "yt": 0.28},
			{"z": -0.35, "hw": 0.84, "tw": 0.92, "yb": -0.26, "yt": 0.28},
			{"z": 1.15,  "hw": 0.62, "tw": 0.76, "yb": -0.20, "yt": 0.32},
			{"z": 2.15,  "hw": 0.16, "tw": 0.24, "yb": -0.06, "yt": 0.36},
		], paint_mat)
		_add_box(body_visual, Vector3(1.42, 0.06, 2.55), Vector3(0, -0.04, -0.25), wood_mat)
		_add_box(body_visual, Vector3(1.52, 0.09, 0.48), Vector3(0, 0.16, 0.65), wood_mat)
		_add_box(body_visual, Vector3(1.52, 0.09, 0.48), Vector3(0, 0.16, 0.24), wood_mat)
		_add_box(body_visual, Vector3(1.52, 0.09, 0.48), Vector3(0, 0.16, -0.45), wood_mat)
		_add_box(body_visual, Vector3(1.52, 0.09, 0.48), Vector3(0, 0.16, -1.25), wood_mat)
		_add_box(body_visual, Vector3(1.28, 0.38, 0.06), Vector3(0, 0.46, 0.96), glass_mat, Vector3(-28, 0, 0))
		_add_box(body_visual, Vector3(0.45, 0.32, 0.32), Vector3(0.28, 0.28, 0.78), white_mat)
		_add_cyl(body_visual, 0.17, 0.17, 0.035, Vector3(0.28, 0.42, 0.68), chrome_mat, Vector3(68, 0, 0))
		_add_box(body_visual, Vector3(0.32, 0.56, 0.38), Vector3(0, 0.25, -1.88), carbon_mat)
		_add_box(body_visual, Vector3(0.14, 0.42, 0.12), Vector3(0, -0.18, -1.94), chrome_mat)
		_add_cyl(body_visual, 0.028, 0.028, 1.9, Vector3(-0.92, 0.26, -0.1), wood_mat, Vector3(78, 0, 12))
		_add_cyl(body_visual, 0.028, 0.028, 1.9, Vector3(0.92, 0.26, -0.1), wood_mat, Vector3(78, 0, -12))
		_add_box(body_visual, Vector3(0.16, 0.1, 0.12), Vector3(0, 0.40, 2.08), head_mat)
		brake_light_mesh = _add_box(body_visual, Vector3(0.18, 0.08, 0.08), Vector3(0, 0.54, -1.86), brake_mat)
		rider_seat = Marker3D.new()
		rider_seat.name = "RiderSeat"
		rider_seat.position = Vector3(0.28, -0.30, 0.28)
		body_visual.add_child(rider_seat)
		return

	var length := 4.4
	var width := 1.9
	var wheel_base := 2.7
	var track_x := 0.86
	var w_radius := 0.34
	var w_width := 0.24

	if vehicle_id == "shuttle_bus" or vehicle_id == "campus_bus":
		var is_shuttle := vehicle_id == "shuttle_bus"
		length = 8.4 if is_shuttle else 9.4
		width = 2.45 if is_shuttle else 2.55
		wheel_base = 4.6 if is_shuttle else 5.2
		track_x = 1.08
		w_radius = 0.44
		w_width = 0.30
		suspension_rest_length = 0.38
		suspension_max_travel = 0.24

		box_shape.size = Vector3(width, 2.55, length)
		col_shape.position = Vector3(0.0, 1.78, 0.0)
		col_shape.shape = box_shape

		var body_primary := white_mat if is_shuttle else paint_mat
		var skirt_mat := accent_mat if is_shuttle else _make_mat(Color(0.09, 0.2, 0.45), 0.45, 0.24, 1.0, 0.0, 1.0, 0.08)

		_add_lofted_hull(body_visual, [
			{"z": -length * 0.50, "hw": width * 0.48, "tw": width * 0.49, "yb": 0.38, "yt": 1.38},
			{"z": -length * 0.42, "hw": width * 0.50, "tw": width * 0.50, "yb": 0.38, "yt": 1.42},
			{"z": length * 0.43,  "hw": width * 0.50, "tw": width * 0.50, "yb": 0.38, "yt": 1.42},
			{"z": length * 0.505, "hw": width * 0.46, "tw": width * 0.44, "yb": 0.42, "yt": 1.24},
		], skirt_mat)
		_add_box(body_visual, Vector3(width * 0.98, 0.34, length * 0.96), Vector3(0, 1.28, 0), body_primary)
		_add_lofted_hull(body_visual, [
			{"z": -length * 0.49, "hw": width * 0.49, "tw": width * 0.44, "yb": 2.62, "yt": 2.86},
			{"z": length * 0.42,  "hw": width * 0.49, "tw": width * 0.44, "yb": 2.62, "yt": 2.86},
			{"z": length * 0.49,  "hw": width * 0.46, "tw": width * 0.40, "yb": 2.52, "yt": 2.74},
		], white_mat if is_shuttle else body_primary)
		_add_box(body_visual, Vector3(1.38, 0.24, 2.0), Vector3(0, 2.96, 0.4), white_mat)
		_add_box(body_visual, Vector3(1.24, 0.18, 1.35), Vector3(0, 2.93, -2.1), white_mat)
		_add_box(body_visual, Vector3(width * 0.95, 1.18, length * 0.93), Vector3(0, 2.04, 0), glass_mat)
		_add_box(body_visual, Vector3(width * 0.90, 1.14, 0.08), Vector3(0, 2.02, length * 0.48), glass_mat, Vector3(-8, 0, 0))
		for z_p in [-3.4, -1.7, 0.0, 1.7, 3.4]:
			_add_box(body_visual, Vector3(width + 0.02, 1.22, 0.14), Vector3(0, 2.04, z_p), carbon_mat)
		for r_z in [-2.6, -1.4, -0.2, 1.0, 2.2]:
			_add_box(body_visual, Vector3(0.75, 0.55, 0.45), Vector3(-0.65, 1.45, r_z), blue_seat_mat)
			_add_box(body_visual, Vector3(0.75, 0.55, 0.45), Vector3(0.65, 1.45, r_z), blue_seat_mat)
		_add_box(body_visual, Vector3(width * 0.98, 0.24, 0.22), Vector3(0, 0.48, length * 0.505), carbon_mat)
		_add_box(body_visual, Vector3(width * 0.98, 0.22, 0.20), Vector3(0, 0.48, -length * 0.505), carbon_mat)
		_add_box(body_visual, Vector3(1.18, 0.28, 0.08), Vector3(0, 0.78, length * 0.505), carbon_mat)
		_add_box(body_visual, Vector3(0.24, 0.12, 0.09), Vector3(0, 0.80, length * 0.51), chrome_mat)
		_add_box(body_visual, Vector3(1.5, 0.22, 0.12), Vector3(0, 2.66, length * 0.485), _make_mat(Color(0.98, 0.72, 0.12), 0, 0.3, 1.0, 1.5))
		for sx in [-1.0, 1.0]:
			_add_box(body_visual, Vector3(0.16, 0.34, 0.12), Vector3(sx * (width * 0.54), 1.95, length * 0.46), carbon_mat)
			_add_box(body_visual, Vector3(0.38, 0.18, 0.08), Vector3(sx * 0.85, 0.78, length * 0.505), head_mat)
			_add_box(body_visual, Vector3(0.42, 0.05, 0.08), Vector3(sx * 0.85, 0.66, length * 0.506), drl_mat)
		_add_box(body_visual, Vector3(0.54, 0.14, 0.04), Vector3(0, 0.50, length * 0.515), plate_mat)
		_add_box(body_visual, Vector3(0.54, 0.14, 0.04), Vector3(0, 0.64, -length * 0.512), plate_mat)
		brake_light_mesh = _add_box(body_visual, Vector3(width * 0.78, 0.18, 0.08), Vector3(0, 0.86, -length * 0.505), brake_mat)

	elif vehicle_id == "ambulance":
		length = 5.4
		width = 2.12
		wheel_base = 3.25
		track_x = 0.94
		w_radius = 0.38
		w_width = 0.25
		suspension_rest_length = 0.35

		box_shape.size = Vector3(width, 1.95, length)
		col_shape.position = Vector3(0.0, 1.38, 0.0)
		col_shape.shape = box_shape

		var red_emissive := _make_mat(Color(0.95, 0.10, 0.12), 0.1, 0.25, 1.0, 2.4)
		var blue_emissive := _make_mat(Color(0.12, 0.45, 0.98), 0.1, 0.25, 1.0, 2.4)
		var red_paint := _make_mat(Color(0.84, 0.10, 0.14), 0.45, 0.22, 1.0, 0.0, 1.0, 0.08)

		_add_lofted_hull(body_visual, [
			{"z": -2.62, "hw": 1.04, "tw": 0.98, "yb": 0.44, "yt": 2.34},
			{"z": 0.65,  "hw": 1.06, "tw": 1.00, "yb": 0.44, "yt": 2.34},
		], white_mat)
		_add_lofted_hull(body_visual, [
			{"z": 0.66, "hw": 0.98, "tw": 0.92, "yb": 0.42, "yt": 1.62},
			{"z": 1.72, "hw": 0.98, "tw": 0.90, "yb": 0.42, "yt": 1.12},
			{"z": 2.60, "hw": 0.92, "tw": 0.86, "yb": 0.42, "yt": 0.88},
		], white_mat)
		_add_box(body_visual, Vector3(1.78, 0.68, 0.12), Vector3(0, 1.38, 1.76), glass_mat, Vector3(-30, 0, 0))
		_add_box(body_visual, Vector3(width * 0.98, 0.26, 0.24), Vector3(0, 0.44, 2.62), carbon_mat)
		_add_box(body_visual, Vector3(width * 0.98, 0.24, 0.20), Vector3(0, 0.44, -2.64), carbon_mat)
		_add_box(body_visual, Vector3(1.15, 0.28, 0.08), Vector3(0, 0.68, 2.61), carbon_mat)
		_add_box(body_visual, Vector3(0.24, 0.12, 0.09), Vector3(0, 0.70, 2.62), chrome_mat)
		_add_box(body_visual, Vector3(2.00, 0.50, 0.85), Vector3(0, 1.38, 1.15), glass_mat)
		_add_box(body_visual, Vector3(width + 0.02, 0.48, 1.15), Vector3(0, 1.72, -0.95), glass_mat)
		_add_box(body_visual, Vector3(width + 0.03, 0.22, 3.25), Vector3(0, 1.04, -0.98), red_paint)
		_add_box(body_visual, Vector3(2.00, 0.16, 1.18), Vector3(0, 0.92, 1.25), red_paint)
		for sx in [-1.06, 1.06]:
			_add_box(body_visual, Vector3(0.04, 0.56, 0.18), Vector3(sx, 1.56, -0.25), red_paint)
			_add_box(body_visual, Vector3(0.04, 0.18, 0.56), Vector3(sx, 1.56, -0.25), red_paint)
		_add_box(body_visual, Vector3(0.52, 0.04, 0.16), Vector3(0, 1.08, 2.15), red_paint, Vector3(8, 0, 0))
		_add_box(body_visual, Vector3(0.16, 0.04, 0.52), Vector3(0, 1.08, 2.15), red_paint, Vector3(8, 0, 0))
		_add_box(body_visual, Vector3(1.52, 0.14, 0.34), Vector3(0, 2.40, 0.85), carbon_mat)
		lightbar_red = _add_box(body_visual, Vector3(0.56, 0.16, 0.30), Vector3(-0.46, 2.44, 0.85), red_emissive)
		_add_box(body_visual, Vector3(0.32, 0.16, 0.30), Vector3(0.0, 2.44, 0.85), white_mat)
		lightbar_blue = _add_box(body_visual, Vector3(0.56, 0.16, 0.30), Vector3(0.46, 2.44, 0.85), blue_emissive)
		for sx in [-1.06, 1.06]:
			_add_box(body_visual, Vector3(0.16, 0.24, 0.12), Vector3(sx, 1.28, 1.65), carbon_mat)
			_add_box(body_visual, Vector3(0.36, 0.18, 0.08), Vector3(sx * 0.70, 0.72, 2.59), head_mat)
			_add_cyl(body_visual, 0.045, 0.045, 0.22, Vector3(sx * 0.58, 0.32, -2.66), chrome_mat, Vector3(90, 0, 0))
		_add_box(body_visual, Vector3(0.52, 0.12, 0.04), Vector3(0, 0.44, 2.74), plate_mat)
		_add_box(body_visual, Vector3(0.52, 0.12, 0.04), Vector3(0, 0.54, -2.74), plate_mat)
		brake_light_mesh = _add_box(body_visual, Vector3(1.76, 0.20, 0.08), Vector3(0, 0.78, -2.64), brake_mat)

	elif vehicle_id == "supercar":
		length = 4.55
		width = 1.98
		wheel_base = 2.72
		track_x = 0.90
		w_radius = 0.34
		w_width = 0.26
		suspension_rest_length = 0.34

		box_shape.size = Vector3(width, 0.72, length)
		col_shape.position = Vector3(0.0, 0.68, 0.0)
		col_shape.shape = box_shape

		_add_lofted_hull(body_visual, [
			{"z": -2.24, "hw": 0.90, "tw": 0.82, "yb": 0.28, "yt": 0.76},
			{"z": -1.45, "hw": 0.98, "tw": 0.90, "yb": 0.24, "yt": 0.80},
			{"z": 0.82,  "hw": 0.98, "tw": 0.90, "yb": 0.24, "yt": 0.78},
			{"z": 1.85,  "hw": 0.93, "tw": 0.82, "yb": 0.26, "yt": 0.62},
			{"z": 2.26,  "hw": 0.82, "tw": 0.72, "yb": 0.24, "yt": 0.48},
		], paint_mat)
		_add_box(body_visual, Vector3(1.88, 0.055, 0.34), Vector3(0, 0.22, 2.18), carbon_mat)
		_add_box(body_visual, Vector3(1.98, 0.055, 2.2), Vector3(0, 0.22, 0.0), carbon_mat)
		_add_box(body_visual, Vector3(1.82, 0.14, 0.28), Vector3(0, 0.29, -2.22), carbon_mat)
		_add_lofted_hull(body_visual, [
			{"z": -1.35, "hw": 0.76, "tw": 0.62, "yb": 0.74, "yt": 0.88},
			{"z": -0.70, "hw": 0.78, "tw": 0.68, "yb": 0.74, "yt": 1.15},
			{"z": 0.25,  "hw": 0.78, "tw": 0.68, "yb": 0.74, "yt": 1.15},
			{"z": 0.95,  "hw": 0.74, "tw": 0.62, "yb": 0.72, "yt": 0.80},
		], glass_mat)
		_add_box(body_visual, Vector3(1.32, 0.07, 0.96), Vector3(0, 1.15, -0.22), paint_mat)
		for sx in [-0.36, 0.36]:
			_add_box(body_visual, Vector3(0.42, 0.38, 0.42), Vector3(sx, 0.80, -0.18), seat_mat, Vector3(-12, 0, 0))
		_add_box(body_visual, Vector3(1.22, 0.18, 0.10), Vector3(0, 0.36, 2.25), carbon_mat)
		_add_box(body_visual, Vector3(0.18, 0.09, 0.04), Vector3(0, 0.50, 2.26), chrome_mat)
		for sx in [-1.0, 1.0]:
			_add_box(body_visual, Vector3(0.08, 0.26, 0.58), Vector3(sx * 0.98, 0.56, -0.45), carbon_mat)
			_add_box(body_visual, Vector3(0.16, 0.09, 0.14), Vector3(sx * 0.98, 0.82, 0.52), paint_mat)
			_add_box(body_visual, Vector3(0.04, 0.04, 0.18), Vector3(sx * 0.99, 0.64, -0.05), chrome_mat)
			for wz in [wheel_base * 0.5, -wheel_base * 0.5]:
				_add_box(body_visual, Vector3(0.12, 0.14, 0.86), Vector3(sx * 0.94, 0.70, wz), paint_mat)
			_add_box(body_visual, Vector3(0.38, 0.11, 0.10), Vector3(sx * 0.66, 0.54, 2.20), head_mat, Vector3(10, 0, 0))
			_add_box(body_visual, Vector3(0.42, 0.03, 0.10), Vector3(sx * 0.66, 0.47, 2.21), drl_mat)
			_add_cyl(body_visual, 0.042, 0.042, 0.20, Vector3(sx * 0.52, 0.29, -2.28), chrome_mat, Vector3(90, 0, 0))
			_add_cyl(body_visual, 0.042, 0.042, 0.20, Vector3(sx * 0.64, 0.29, -2.28), chrome_mat, Vector3(90, 0, 0))
		_add_box(body_visual, Vector3(1.80, 0.06, 0.28), Vector3(0, 1.06, -2.08), carbon_mat, Vector3(-6, 0, 0))
		_add_box(body_visual, Vector3(0.05, 0.28, 0.16), Vector3(-0.56, 0.90, -2.06), carbon_mat)
		_add_box(body_visual, Vector3(0.05, 0.28, 0.16), Vector3(0.56, 0.90, -2.06), carbon_mat)
		_add_box(body_visual, Vector3(0.48, 0.11, 0.04), Vector3(0, 0.44, -2.27), plate_mat)
		_add_box(body_visual, Vector3(0.48, 0.11, 0.04), Vector3(0, 0.34, 2.29), plate_mat)
		brake_light_mesh = _add_box(body_visual, Vector3(1.66, 0.10, 0.08), Vector3(0, 0.66, -2.25), brake_mat)

	elif vehicle_id == "sedan":
		length = 4.72
		width = 1.92
		wheel_base = 2.82
		track_x = 0.88
		w_radius = 0.34
		w_width = 0.23
		suspension_rest_length = 0.34

		box_shape.size = Vector3(width, 0.84, length)
		col_shape.position = Vector3(0.0, 0.78, 0.0)
		col_shape.shape = box_shape

		_add_lofted_hull(body_visual, [
			{"z": -2.34, "hw": 0.88, "tw": 0.84, "yb": 0.30, "yt": 0.84},
			{"z": -1.55, "hw": 0.96, "tw": 0.90, "yb": 0.28, "yt": 0.88},
			{"z": 1.05,  "hw": 0.96, "tw": 0.90, "yb": 0.28, "yt": 0.86},
			{"z": 1.95,  "hw": 0.92, "tw": 0.84, "yb": 0.28, "yt": 0.76},
			{"z": 2.34,  "hw": 0.84, "tw": 0.78, "yb": 0.30, "yt": 0.66},
		], paint_mat)
		_add_lofted_hull(body_visual, [
			{"z": -1.55, "hw": 0.80, "tw": 0.68, "yb": 0.84, "yt": 1.04},
			{"z": -0.85, "hw": 0.82, "tw": 0.72, "yb": 0.84, "yt": 1.36},
			{"z": 0.42,  "hw": 0.82, "tw": 0.72, "yb": 0.84, "yt": 1.36},
			{"z": 1.15,  "hw": 0.78, "tw": 0.68, "yb": 0.84, "yt": 0.92},
		], glass_mat)
		_add_box(body_visual, Vector3(1.42, 0.07, 1.30), Vector3(0, 1.36, -0.22), paint_mat)
		_add_box(body_visual, Vector3(1.86, 0.16, 0.18), Vector3(0, 0.34, 2.32), carbon_mat)
		_add_box(body_visual, Vector3(1.86, 0.16, 0.18), Vector3(0, 0.34, -2.32), carbon_mat)
		_add_box(body_visual, Vector3(0.92, 0.24, 0.08), Vector3(0, 0.56, 2.34), carbon_mat)
		_add_box(body_visual, Vector3(0.96, 0.04, 0.09), Vector3(0, 0.66, 2.34), chrome_mat)
		_add_box(body_visual, Vector3(0.18, 0.10, 0.05), Vector3(0, 0.56, 2.37), chrome_mat)
		for sx in [-1.0, 1.0]:
			_add_box(body_visual, Vector3(0.16, 0.10, 0.14), Vector3(sx * 0.96, 0.96, 0.68), paint_mat)
			_add_box(body_visual, Vector3(0.04, 0.04, 0.18), Vector3(sx * 0.97, 0.74, 0.18), chrome_mat)
			_add_box(body_visual, Vector3(0.04, 0.04, 0.18), Vector3(sx * 0.97, 0.74, -0.58), chrome_mat)
			_add_box(body_visual, Vector3(0.36, 0.13, 0.08), Vector3(sx * 0.66, 0.60, 2.32), head_mat)
			_add_box(body_visual, Vector3(0.38, 0.03, 0.08), Vector3(sx * 0.66, 0.52, 2.33), drl_mat)
			_add_cyl(body_visual, 0.04, 0.04, 0.20, Vector3(sx * 0.55, 0.32, -2.36), chrome_mat, Vector3(90, 0, 0))
		_add_box(body_visual, Vector3(0.48, 0.11, 0.04), Vector3(0, 0.50, -2.37), plate_mat)
		_add_box(body_visual, Vector3(0.48, 0.11, 0.04), Vector3(0, 0.38, 2.38), plate_mat)
		brake_light_mesh = _add_box(body_visual, Vector3(1.62, 0.13, 0.08), Vector3(0, 0.72, -2.34), brake_mat)

	elif vehicle_id == "motorbike":
		length = 2.15
		width = 0.78
		wheel_base = 1.44
		track_x = 0.0
		w_radius = 0.32
		w_width = 0.16
		suspension_rest_length = 0.28

		box_shape.size = Vector3(0.65, 0.85, 2.05)
		col_shape.position = Vector3(0.0, 0.72, 0.0)
		col_shape.shape = box_shape

		_add_box(body_visual, Vector3(0.30, 0.34, 0.78), Vector3(0, 0.60, -0.04), carbon_mat)
		_add_cyl(body_visual, 0.14, 0.14, 0.34, Vector3(0, 0.54, 0.04), chrome_mat, Vector3(0, 0, 90))
		_add_lofted_hull(body_visual, [
			{"z": -0.05, "hw": 0.14, "tw": 0.12, "yb": 0.78, "yt": 0.94},
			{"z": 0.22,  "hw": 0.20, "tw": 0.16, "yb": 0.78, "yt": 1.00},
			{"z": 0.48,  "hw": 0.16, "tw": 0.13, "yb": 0.80, "yt": 0.96},
		], paint_mat)
		_add_box(body_visual, Vector3(0.28, 0.12, 0.56), Vector3(0, 0.82, -0.28), seat_mat)
		_add_box(body_visual, Vector3(0.24, 0.12, 0.34), Vector3(0, 0.88, -0.60), seat_mat, Vector3(10, 0, 0))
		_add_cyl(body_visual, 0.045, 0.058, 0.78, Vector3(0.22, 0.44, -0.45), chrome_mat, Vector3(84, 0, 0))
		var steer_pivot := Node3D.new()
		steer_pivot.name = "SteerHead"
		steer_pivot.position = Vector3(0.0, 0.74, 0.52)
		body_visual.add_child(steer_pivot)
		steer_visuals.append(steer_pivot)
		_add_cyl(steer_pivot, 0.028, 0.028, 0.76, Vector3(-0.095, -0.08, 0.06), chrome_mat, Vector3(24, 0, 0))
		_add_cyl(steer_pivot, 0.028, 0.028, 0.76, Vector3(0.095, -0.08, 0.06), chrome_mat, Vector3(24, 0, 0))
		_add_cyl(steer_pivot, 0.018, 0.018, 0.70, Vector3(0, 0.28, -0.06), carbon_mat, Vector3(0, 0, 90))
		_add_box(steer_pivot, Vector3(0.32, 0.22, 0.26), Vector3(0, 0.16, 0.14), paint_mat, Vector3(-16, 0, 0))
		_add_box(steer_pivot, Vector3(0.28, 0.20, 0.05), Vector3(0, 0.34, 0.12), glass_mat, Vector3(-34, 0, 0))
		_add_box(steer_pivot, Vector3(0.11, 0.07, 0.04), Vector3(-0.32, 0.42, -0.04), carbon_mat)
		_add_box(steer_pivot, Vector3(0.11, 0.07, 0.04), Vector3(0.32, 0.42, -0.04), carbon_mat)
		_add_box(steer_pivot, Vector3(0.22, 0.14, 0.10), Vector3(0, 0.15, 0.26), head_mat)
		_add_box(body_visual, Vector3(0.20, 0.12, 0.04), Vector3(0, 0.64, -0.92), plate_mat)
		brake_light_mesh = _add_box(body_visual, Vector3(0.18, 0.09, 0.08), Vector3(0, 0.84, -0.82), brake_mat)

		rider_seat = Marker3D.new()
		rider_seat.name = "RiderSeat"
		rider_seat.position = Vector3(0.0, 0.02, -0.18)
		body_visual.add_child(rider_seat)

	elif vehicle_id == "scooter":
		length = 1.92
		width = 0.72
		wheel_base = 1.32
		track_x = 0.0
		w_radius = 0.27
		w_width = 0.15
		suspension_rest_length = 0.28

		box_shape.size = Vector3(0.62, 0.82, 1.88)
		col_shape.position = Vector3(0.0, 0.68, 0.0)
		col_shape.shape = box_shape

		_add_box(body_visual, Vector3(0.42, 0.08, 0.56), Vector3(0, 0.34, 0.12), carbon_mat)
		_add_lofted_hull(body_visual, [
			{"z": -0.76, "hw": 0.22, "tw": 0.18, "yb": 0.44, "yt": 0.78},
			{"z": -0.20, "hw": 0.26, "tw": 0.22, "yb": 0.40, "yt": 0.78},
		], paint_mat)
		_add_box(body_visual, Vector3(0.32, 0.14, 0.64), Vector3(0, 0.82, -0.34), seat_mat)
		_add_cyl(body_visual, 0.02, 0.02, 0.28, Vector3(0, 0.88, -0.72), chrome_mat, Vector3(0, 0, 90))
		_add_cyl(body_visual, 0.04, 0.05, 0.54, Vector3(0.22, 0.38, -0.44), chrome_mat, Vector3(86, 0, 0))
		var steer_pivot := Node3D.new()
		steer_pivot.name = "SteerHead"
		steer_pivot.position = Vector3(0.0, 0.70, 0.48)
		body_visual.add_child(steer_pivot)
		steer_visuals.append(steer_pivot)
		_add_box(steer_pivot, Vector3(0.36, 0.58, 0.18), Vector3(0, -0.10, 0.04), paint_mat, Vector3(-12, 0, 0))
		_add_cyl(steer_pivot, 0.024, 0.024, 0.62, Vector3(0, 0.08, 0.02), chrome_mat, Vector3(14, 0, 0))
		_add_cyl(steer_pivot, 0.02, 0.02, 0.66, Vector3(0, 0.34, -0.02), carbon_mat, Vector3(0, 0, 90))
		_add_box(steer_pivot, Vector3(0.24, 0.14, 0.14), Vector3(0, 0.35, 0.04), paint_mat)
		_add_box(steer_pivot, Vector3(0.28, 0.22, 0.04), Vector3(0, 0.48, 0.08), glass_mat, Vector3(-24, 0, 0))
		_add_box(steer_pivot, Vector3(0.20, 0.14, 0.08), Vector3(0, 0.02, 0.14), head_mat)
		_add_box(body_visual, Vector3(0.18, 0.11, 0.04), Vector3(0, 0.56, -0.82), plate_mat)
		brake_light_mesh = _add_box(body_visual, Vector3(0.20, 0.10, 0.08), Vector3(0, 0.74, -0.78), brake_mat)

		rider_seat = Marker3D.new()
		rider_seat.name = "RiderSeat"
		rider_seat.position = Vector3(0.0, -0.04, -0.18)
		body_visual.add_child(rider_seat)

	elif vehicle_id == "bicycle":
		length = 1.75
		width = 0.62
		wheel_base = 1.12
		track_x = 0.0
		w_radius = 0.33
		w_width = 0.06
		suspension_rest_length = 0.26

		box_shape.size = Vector3(0.55, 0.78, 1.7)
		col_shape.position = Vector3(0.0, 0.68, 0.0)
		col_shape.shape = box_shape

		_add_cyl(body_visual, 0.022, 0.022, 0.66, Vector3(0, 0.76, 0.04), paint_mat, Vector3(82, 0, 0))
		_add_cyl(body_visual, 0.022, 0.022, 0.62, Vector3(0, 0.64, 0.06), paint_mat, Vector3(44, 0, 0))
		_add_cyl(body_visual, 0.022, 0.022, 0.58, Vector3(0, 0.68, -0.22), paint_mat, Vector3(-16, 0, 0))
		_add_box(body_visual, Vector3(0.22, 0.06, 0.28), Vector3(0, 0.94, -0.25), seat_mat)
		pedal_crank = Node3D.new()
		pedal_crank.position = Vector3(0.0, 0.40, -0.12)
		body_visual.add_child(pedal_crank)
		_add_cyl(pedal_crank, 0.09, 0.09, 0.03, Vector3(0.04, 0, 0), chrome_mat, Vector3(0, 0, 90))
		_add_box(pedal_crank, Vector3(0.10, 0.03, 0.08), Vector3(-0.14, -0.12, 0.04), carbon_mat)
		_add_box(pedal_crank, Vector3(0.10, 0.03, 0.08), Vector3(0.14, 0.12, -0.04), carbon_mat)
		var steer_pivot := Node3D.new()
		steer_pivot.name = "SteerHead"
		steer_pivot.position = Vector3(0.0, 0.68, 0.42)
		body_visual.add_child(steer_pivot)
		steer_visuals.append(steer_pivot)
		_add_cyl(steer_pivot, 0.02, 0.02, 0.64, Vector3(0, -0.04, 0.02), chrome_mat, Vector3(18, 0, 0))
		_add_cyl(steer_pivot, 0.018, 0.018, 0.56, Vector3(0, 0.28, -0.06), chrome_mat, Vector3(0, 0, 90))
		_add_box(steer_pivot, Vector3(0.24, 0.18, 0.20), Vector3(0, 0.16, 0.10), wood_mat)
		_add_box(steer_pivot, Vector3(0.1, 0.08, 0.08), Vector3(0, 0.04, 0.14), head_mat)
		brake_light_mesh = _add_box(body_visual, Vector3(0.08, 0.08, 0.06), Vector3(0, 0.62, -0.58), brake_mat)

		rider_seat = Marker3D.new()
		rider_seat.name = "RiderSeat"
		rider_seat.position = Vector3(0.0, 0.06, -0.22)
		body_visual.add_child(rider_seat)

	wheel_radius = w_radius
	var comp_eq := (0.25 * mass * 9.81) / maxf(suspension_stiffness, 100.0)
	var dist_eq := clampf(suspension_rest_length - comp_eq, 0.05, suspension_rest_length)
	var mount_y := wheel_radius + dist_eq
	var half_wb := wheel_base * 0.5

	# Exact [FL, FR, RL, RR] order for GTA6VehiclePhysics (+X is Left when +Z is Forward)
	wheel_offsets = [
		Vector3(track_x, mount_y, half_wb),
		Vector3(-track_x, mount_y, half_wb),
		Vector3(track_x, mount_y, -half_wb),
		Vector3(-track_x, mount_y, -half_wb),
	]

	wheel_visual_nodes.clear()
	if is_two_wheeler():
		var w_front := _create_wheel_mesh(w_radius, w_width, tire_mat, chrome_mat, carbon_mat, 1.0)
		w_front.position = Vector3(0.0, wheel_radius, half_wb)
		add_child(w_front)
		var w_rear := _create_wheel_mesh(w_radius, w_width, tire_mat, chrome_mat, carbon_mat, 1.0)
		w_rear.position = Vector3(0.0, wheel_radius, -half_wb)
		add_child(w_rear)
		wheel_visual_nodes = [w_front, null, w_rear, null]
		if vehicle_id != "bicycle":
			_add_box(w_front, Vector3(0.045, w_radius * 0.34, w_radius * 0.26), Vector3(-w_width * 0.25, w_radius * 0.28, -w_radius * 0.22), caliper_mat)
	else:
		for i in range(4):
			var mo := wheel_offsets[i]
			var side_sign := -1.0 if (i % 2 == 1) else 1.0
			var w_mesh := _create_wheel_mesh(w_radius, w_width, tire_mat, chrome_mat, carbon_mat, side_sign)
			w_mesh.position = Vector3(mo.x, wheel_radius, mo.z)
			add_child(w_mesh)
			wheel_visual_nodes.append(w_mesh)
			_add_box(
				body_visual,
				Vector3(0.055, w_radius * 0.42, w_radius * 0.30),
				Vector3(mo.x - side_sign * (w_width * 0.24), wheel_radius - 0.12, mo.z + (w_radius * 0.24)),
				caliper_mat
			)


func _create_wheel_mesh(radius: float, w_width: float, tire_mat: Material, rim_mat: Material, carbon_mat: Material, side_sign: float) -> Node3D:
	var pivot := Node3D.new()
	var core_w := w_width * 0.72
	_add_cyl(pivot, radius, radius, core_w, Vector3.ZERO, tire_mat, Vector3(0, 0, 90), 22)
	var bevel_w := w_width * 0.14
	_add_cyl(pivot, radius * 0.90, radius, bevel_w, Vector3(side_sign * (core_w * 0.5 + bevel_w * 0.5), 0, 0), tire_mat, Vector3(0, 0, 90), 22)
	_add_cyl(pivot, radius, radius * 0.90, bevel_w, Vector3(-side_sign * (core_w * 0.5 + bevel_w * 0.5), 0, 0), tire_mat, Vector3(0, 0, 90), 22)

	_add_cyl(pivot, radius * 0.64, radius * 0.64, w_width * 0.85, Vector3.ZERO, carbon_mat, Vector3(0, 0, 90), 20)
	_add_cyl(pivot, radius * 0.66, radius * 0.66, 0.022, Vector3(side_sign * (w_width * 0.44), 0, 0), rim_mat, Vector3(0, 0, 90), 20)
	_add_cyl(pivot, radius * 0.52, radius * 0.52, 0.025, Vector3(side_sign * (w_width * 0.20), 0, 0), rim_mat, Vector3(0, 0, 90), 18)

	var face_x := side_sign * (w_width * 0.44)
	for s in range(5):
		var ang := (float(s) / 5.0) * TAU
		var sp_len := radius * 0.58
		var spoke := _add_box(
			pivot,
			Vector3(0.024, sp_len, maxf(radius * 0.11, 0.024)),
			Vector3(face_x, cos(ang) * sp_len * 0.48, sin(ang) * sp_len * 0.48),
			rim_mat
		)
		spoke.rotation.x = -ang
	_add_cyl(pivot, radius * 0.16, radius * 0.16, 0.036, Vector3(face_x, 0, 0), rim_mat, Vector3(0, 0, 90), 12)
	return pivot


func _build_camera_and_lights() -> void:
	var z_front := 4.3 if vehicle_id in ["shuttle_bus", "campus_bus"] else (2.6 if vehicle_id == "ambulance" else (0.9 if is_two_wheeler() else 2.25))
	var x_off := 0.0 if is_two_wheeler() or is_boat else 0.70
	var h_y := 0.85

	headlight_left = SpotLight3D.new()
	headlight_left.position = Vector3(-x_off, h_y, z_front)
	headlight_left.rotation_degrees = Vector3(0, 180, 0)
	headlight_left.light_color = Color(1.0, 0.96, 0.86)
	headlight_left.light_energy = 5.5
	headlight_left.spot_range = 42.0
	headlight_left.spot_angle = 36.0
	headlight_left.visible = false
	add_child(headlight_left)

	if not is_two_wheeler() and not is_boat:
		headlight_right = SpotLight3D.new()
		headlight_right.position = Vector3(x_off, h_y, z_front)
		headlight_right.rotation_degrees = Vector3(0, 180, 0)
		headlight_right.light_color = Color(1.0, 0.96, 0.86)
		headlight_right.light_energy = 5.5
		headlight_right.spot_range = 42.0
		headlight_right.spot_angle = 36.0
		headlight_right.visible = false
		add_child(headlight_right)

	if cam_controller == null:
		cam_controller = VEHICLE_CAMERA_SCRIPT.new() as VehicleCameraController
		cam_controller.name = "VehicleCameraController"
		add_child(cam_controller)
	cam_controller.setup(self, vehicle_id, body_visual, forward_axis_sign)


func set_driver_active(enabled: bool) -> void:
	driver_active = enabled
	set_driver(enabled)
	if enabled:
		freeze = is_boat
		is_ai_loop = false
		_set_headlights(true)
		if cam_controller:
			cam_controller.on_driver_entered()
		if audio_controller and audio_controller.has_method("on_driver_entered"):
			audio_controller.call("on_driver_entered")
	else:
		_boat_speed = 0.0
		_set_headlights(false)
		if cam_controller:
			cam_controller.on_driver_exited()
		if audio_controller and audio_controller.has_method("on_driver_exited"):
			audio_controller.call("on_driver_exited")


func cycle_camera_mode() -> String:
	return cam_controller.cycle_camera_mode() if cam_controller else "3rd Person"


func is_first_person_camera() -> bool:
	return cam_controller != null and cam_controller.is_first_person_active()


func _unhandled_input(event: InputEvent) -> void:
	super._unhandled_input(event)
	if not is_player_driving:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_H:
			if audio_controller and audio_controller.has_method("trigger_horn_or_bell"):
				audio_controller.call("trigger_horn_or_bell")
	if cam_controller:
		cam_controller.handle_input(event)


func _physics_process(delta: float) -> void:
	_time_accum += delta
	if vehicle_id == "ambulance" and lightbar_red and lightbar_blue:
		var flash := sin(_time_accum * 10.0) > 0.0
		(lightbar_red.material_override as StandardMaterial3D).emission_energy_multiplier = 3.6 if (flash and (driver_active or headlights_on)) else 0.5
		(lightbar_blue.material_override as StandardMaterial3D).emission_energy_multiplier = 3.6 if (not flash and (driver_active or headlights_on)) else 0.5

	if is_boat:
		_step_boat_physics(delta)
		return

	if is_ai_loop and not is_player_driving and ai_waypoints.size() >= 2:
		_step_ai_cruise(delta)
		return

	super._physics_process(delta)
	steering = current_steer_rad

	if is_two_wheeler():
		for sv in steer_visuals:
			if is_instance_valid(sv):
				sv.rotation.y = current_steer_rad * 0.85
		if pedal_crank:
			var fwd_spd := linear_velocity.dot(global_basis.z * forward_axis_sign)
			pedal_crank.rotation.x += (fwd_spd / maxf(wheel_radius, 0.1)) * delta * 0.55

	if is_player_driving and cam_controller:
		cam_controller.update_camera(delta, get_speed_kmh(), current_steer_rad)


func _step_boat_physics(delta: float) -> void:
	var wave_y := 1.05 + sin(_time_accum * 2.1 + global_position.x * 0.15) * 0.045
	global_position.y = lerpf(global_position.y, wave_y, clampf(delta * 6.0, 0.0, 1.0))

	if not driver_active:
		if body_visual:
			body_visual.rotation.z = sin(_time_accum * 1.7 + global_position.z * 0.1) * 0.035
			body_visual.rotation.x = cos(_time_accum * 1.4) * 0.025
		return

	var throttle := 0.0
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		throttle += 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		throttle -= 0.55

	var turn := 0.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		turn += 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		turn -= 1.0

	var boost := 1.45 if Input.is_key_pressed(KEY_SHIFT) else 1.0
	if Input.is_key_pressed(KEY_SPACE):
		_boat_speed = move_toward(_boat_speed, 0.0, delta * 12.0)
	else:
		var target_spd := throttle * 11.5 * boost
		_boat_speed = move_toward(_boat_speed, target_spd, delta * 6.5)

	current_steer_rad = move_toward(current_steer_rad, turn * 0.35, 2.2 * delta)
	steering = current_steer_rad
	rotation.y += turn * delta * 1.35 * (0.45 + 0.55 * clampf(absf(_boat_speed) / 4.0, 0.2, 1.0))
	var fwd := global_transform.basis.z
	var next_x := global_position.x + fwd.x * _boat_speed * delta
	var next_z := global_position.z + fwd.z * _boat_speed * delta

	if campus_builder_ref and campus_builder_ref.is_point_in_vit_lake(next_x, next_z):
		global_position.x = next_x
		global_position.z = next_z
	else:
		_boat_speed *= -0.2

	if body_visual:
		body_visual.rotation.z = lerpf(body_visual.rotation.z, turn * 0.14, clampf(delta * 5.0, 0.0, 1.0))
		body_visual.rotation.x = lerpf(body_visual.rotation.x, -clampf(_boat_speed * 0.012, -0.06, 0.12), clampf(delta * 5.0, 0.0, 1.0))

	if cam_controller:
		cam_controller.update_camera(delta, get_speed_kmh(), current_steer_rad)


func _step_ai_cruise(delta: float) -> void:
	if _ai_wait > 0.0:
		_ai_wait -= delta
		return

	var wp: Dictionary = ai_waypoints[ai_wp_index]
	var target_x := float(wp.get("x", 0.0))
	var target_z := float(wp.get("z", 0.0))
	var dx := target_x - global_position.x
	var dz := target_z - global_position.z
	var dist := sqrt(dx * dx + dz * dz)

	if dist < 2.2:
		_ai_wait = float(wp.get("stop", 0.0))
		ai_wp_index = (ai_wp_index + 1) % ai_waypoints.size()
		return

	var target_yaw := atan2(dx, dz)
	rotation.y = lerp_angle(rotation.y, target_yaw, clampf(delta * 3.8, 0.0, 1.0))
	var step := minf(dist, ai_speed * delta)
	global_position.x += (dx / dist) * step
	global_position.z += (dz / dist) * step

	var space := get_world_3d().direct_space_state
	if space:
		var ray_top := minf(global_position.y + 1.8, 3.2)
		var q := PhysicsRayQueryParameters3D.create(
			Vector3(global_position.x, ray_top, global_position.z),
			Vector3(global_position.x, -10.0, global_position.z)
		)
		q.collide_with_bodies = true
		q.collide_with_areas = false
		q.exclude = [get_rid()]
		var hit := space.intersect_ray(q)
		if not hit.is_empty():
			var hit_y: float = float(hit["position"].y)
			if hit_y <= 1.2:
				global_position.y = lerpf(global_position.y, hit_y + 0.04, clampf(delta * 10.0, 0.0, 1.0))

	_wheel_spin_accum += (ai_speed / maxf(wheel_radius, 0.2)) * delta
	for wv in wheel_visual_nodes:
		if is_instance_valid(wv):
			wv.rotation.x = _wheel_spin_accum


func get_speed_kmh() -> float:
	if is_boat:
		return absf(_boat_speed) * 3.6
	if is_ai_loop and not is_player_driving:
		return 0.0 if _ai_wait > 0.0 else ai_speed * 3.6
	return super.get_speed_kmh()


func get_exit_position() -> Vector3:
	if is_boat:
		return Vector3(300.0, 1.6, -56.0) if global_position.distance_to(Vector3(300.0, 1.0, -56.0)) < 18.0 else (global_position + Vector3(0.0, 1.2, 0.0))
	return global_position + (global_transform.basis.x * 2.4) + Vector3(0.0, 0.6, 0.0)
