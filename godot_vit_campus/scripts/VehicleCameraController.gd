extends Node3D
class_name VehicleCameraController

enum CamMode {
	THIRD_PERSON = 0,
	FIRST_PERSON = 1,
	SECOND_PERSON = 2,
}

var vehicle: Node3D = null
var vehicle_id: String = "supercar"
var forward_sign: float = 1.0
var fp_parent: Node3D = null

var cam_mode: CamMode = CamMode.THIRD_PERSON
var active_cam: Camera3D = null

# Mode 0: Third-person trailing SpringArm3D
var third_pivot: Node3D = null
var third_spring: SpringArm3D = null
var third_cam: Camera3D = null
var _third_yaw: float = 0.0
var _third_pitch: float = -0.20
var _third_dist: float = 6.0
var _third_min_dist: float = 3.5
var _third_max_dist: float = 12.0
var _third_pivot_y: float = 1.45

# Mode 1: First-person cockpit eye-level camera
var fp_pivot: Node3D = null
var fp_cam: Camera3D = null
var _fp_yaw: float = 0.0
var _fp_pitch: float = 0.0
var _fp_recenter_timer: float = 0.0
var _fp_base_pitch: float = 0.0

# Mode 2: Second-person front cinematic chase camera
var second_pivot: Node3D = null
var second_spring: SpringArm3D = null
var second_cam: Camera3D = null
var _sp_fwd_dist: float = 7.2
var _sp_elev: float = 1.85
var _sp_side: float = 1.55
var _sp_look_y: float = 0.80


func setup(
	vehicle_node: Node3D,
	v_id: String,
	body_node: Node3D = null,
	fwd_axis_sign: float = 1.0,
	legacy_chase_pivot: Node3D = null
) -> void:
	vehicle = vehicle_node
	vehicle_id = v_id
	forward_sign = fwd_axis_sign
	fp_parent = body_node if body_node != null else vehicle_node

	# Disable/remove legacy fixed chase pivot so only VehicleCameraController owns active cameras
	if legacy_chase_pivot != null and is_instance_valid(legacy_chase_pivot):
		legacy_chase_pivot.queue_free()

	var cfg := _get_profile_config(v_id)
	_third_pivot_y = float(cfg["tp_y"])
	_third_dist = float(cfg["tp_dist"])
	_third_min_dist = float(cfg["tp_min"])
	_third_max_dist = float(cfg["tp_max"])

	_sp_fwd_dist = float(cfg["sp_dist"])
	_sp_elev = float(cfg["sp_elev"])
	_sp_side = float(cfg["sp_side"])
	_sp_look_y = float(cfg["sp_look_y"])
	_fp_base_pitch = float(cfg.get("fp_pitch", 0.0))

	_build_cameras(cfg)


func _get_profile_config(v_id: String) -> Dictionary:
	match v_id:
		"laferrari_aperta":
			return {
				"tp_y": 1.38, "tp_dist": 5.6, "tp_min": 3.6, "tp_max": 11.5,
				"fp_pos": Vector3(0.36, 0.92, 0.06), "fp_pitch": -0.02, "fp_fov": 76.0,
				"sp_dist": 6.8, "sp_elev": 1.65, "sp_side": 1.65, "sp_look_y": 0.65,
			}
		"supercar":
			return {
				"tp_y": 1.48, "tp_dist": 6.0, "tp_min": 3.8, "tp_max": 12.0,
				"fp_pos": Vector3(0.36, 1.02, 0.14), "fp_pitch": -0.02, "fp_fov": 74.0,
				"sp_dist": 6.9, "sp_elev": 1.75, "sp_side": 1.65, "sp_look_y": 0.78,
			}
		"sedan":
			return {
				"tp_y": 1.55, "tp_dist": 6.4, "tp_min": 4.0, "tp_max": 12.5,
				"fp_pos": Vector3(0.38, 1.18, 0.22), "fp_pitch": -0.02, "fp_fov": 74.0,
				"sp_dist": 7.2, "sp_elev": 1.85, "sp_side": 1.60, "sp_look_y": 0.88,
			}
		"ambulance":
			return {
				"tp_y": 2.15, "tp_dist": 7.6, "tp_min": 4.8, "tp_max": 14.0,
				"fp_pos": Vector3(0.44, 1.56, 1.38), "fp_pitch": -0.04, "fp_fov": 74.0,
				"sp_dist": 8.4, "sp_elev": 2.35, "sp_side": 1.95, "sp_look_y": 1.25,
			}
		"shuttle_bus":
			return {
				"tp_y": 2.48, "tp_dist": 10.4, "tp_min": 6.5, "tp_max": 16.5,
				"fp_pos": Vector3(0.62, 2.08, 3.65), "fp_pitch": -0.04, "fp_fov": 76.0,
				"sp_dist": 10.2, "sp_elev": 2.95, "sp_side": 2.25, "sp_look_y": 1.55,
			}
		"campus_bus":
			return {
				"tp_y": 2.58, "tp_dist": 11.4, "tp_min": 7.0, "tp_max": 17.5,
				"fp_pos": Vector3(0.62, 2.08, 4.10), "fp_pitch": -0.04, "fp_fov": 76.0,
				"sp_dist": 10.8, "sp_elev": 3.10, "sp_side": 2.35, "sp_look_y": 1.60,
			}
		"motorbike":
			return {
				"tp_y": 1.28, "tp_dist": 4.4, "tp_min": 2.8, "tp_max": 9.5,
				"fp_pos": Vector3(0.0, 1.42, 0.05), "fp_pitch": -0.05, "fp_fov": 78.0,
				"sp_dist": 5.8, "sp_elev": 1.55, "sp_side": 1.25, "sp_look_y": 0.85,
			}
		"scooter":
			return {
				"tp_y": 1.24, "tp_dist": 4.2, "tp_min": 2.7, "tp_max": 9.0,
				"fp_pos": Vector3(0.0, 1.38, 0.02), "fp_pitch": -0.05, "fp_fov": 76.0,
				"sp_dist": 5.6, "sp_elev": 1.52, "sp_side": 1.20, "sp_look_y": 0.82,
			}
		"bicycle":
			return {
				"tp_y": 1.22, "tp_dist": 3.8, "tp_min": 2.5, "tp_max": 8.0,
				"fp_pos": Vector3(0.0, 1.44, -0.04), "fp_pitch": -0.06, "fp_fov": 76.0,
				"sp_dist": 5.2, "sp_elev": 1.50, "sp_side": 1.15, "sp_look_y": 0.85,
			}
		"boat":
			return {
				"tp_y": 1.48, "tp_dist": 6.2, "tp_min": 4.0, "tp_max": 12.0,
				"fp_pos": Vector3(0.28, 0.72, 0.34), "fp_pitch": -0.03, "fp_fov": 76.0,
				"sp_dist": 7.6, "sp_elev": 2.05, "sp_side": 1.75, "sp_look_y": 0.55,
			}
		"helicopter":
			return {
				"tp_y": 2.40, "tp_dist": 11.5, "tp_min": 6.5, "tp_max": 24.0,
				"fp_pos": Vector3(-0.38, 1.84, -0.92), "fp_pitch": 0.05, "fp_fov": 78.0,
				"sp_dist": 10.6, "sp_elev": 2.85, "sp_side": 2.50, "sp_look_y": 1.45,
			}
		_:
			return {
				"tp_y": 1.50, "tp_dist": 6.2, "tp_min": 3.8, "tp_max": 12.0,
				"fp_pos": Vector3(0.36, 1.12, 0.16), "fp_pitch": -0.02, "fp_fov": 74.0,
				"sp_dist": 7.0, "sp_elev": 1.80, "sp_side": 1.60, "sp_look_y": 0.85,
			}


func _build_cameras(cfg: Dictionary) -> void:
	# 1. Third-person rear trailing rig
	third_pivot = Node3D.new()
	third_pivot.name = "ThirdPersonPivot"
	third_pivot.position = Vector3(0.0, _third_pivot_y, 0.0)
	vehicle.add_child(third_pivot)

	third_spring = SpringArm3D.new()
	third_spring.spring_length = _third_dist
	third_spring.margin = 0.38
	third_spring.collision_mask = 1
	if vehicle is CollisionObject3D:
		third_spring.add_excluded_object((vehicle as CollisionObject3D).get_rid())
	third_pivot.add_child(third_spring)

	third_cam = Camera3D.new()
	third_cam.name = "ThirdPersonCam"
	third_cam.fov = 72.0
	third_cam.far = 4500.0
	third_cam.attributes = null
	third_spring.add_child(third_cam)

	# 2. First-person cockpit eye-level rig (parented to body_visual/visual_root so pitch/roll/lean follow)
	fp_pivot = Node3D.new()
	fp_pivot.name = "FirstPersonCamAnchor"
	fp_pivot.position = cfg["fp_pos"]
	var fp_base_yaw := PI if forward_sign > 0.0 else 0.0
	fp_pivot.rotation = Vector3(_fp_base_pitch, fp_base_yaw, 0.0)
	fp_parent.add_child(fp_pivot)

	fp_cam = Camera3D.new()
	fp_cam.name = "FirstPersonCam"
	fp_cam.fov = float(cfg.get("fp_fov", 75.0))
	fp_cam.near = 0.05
	fp_cam.far = 4500.0
	fp_cam.attributes = null
	fp_pivot.add_child(fp_cam)

	# 3. Second-person front-facing collision-checked SpringArm3D rig
	second_pivot = Node3D.new()
	second_pivot.name = "SecondPersonPivot"
	second_pivot.position = Vector3(0.0, _sp_look_y, 0.0)
	vehicle.add_child(second_pivot)

	second_spring = SpringArm3D.new()
	second_spring.spring_length = _sp_fwd_dist
	second_spring.margin = 0.40
	second_spring.collision_mask = 1
	if vehicle is CollisionObject3D:
		second_spring.add_excluded_object((vehicle as CollisionObject3D).get_rid())
	second_pivot.add_child(second_spring)

	second_cam = Camera3D.new()
	second_cam.name = "SecondPersonCam"
	second_cam.fov = 68.0
	second_cam.far = 4500.0
	second_cam.attributes = null
	second_spring.add_child(second_cam)

	active_cam = third_cam


func on_driver_entered() -> void:
	cam_mode = CamMode.THIRD_PERSON
	_third_yaw = vehicle.rotation.y + (PI if forward_sign > 0.0 else 0.0)
	_third_pitch = -0.20
	_fp_yaw = 0.0
	_fp_pitch = 0.0
	_apply_current_camera()


func on_driver_exited() -> void:
	cam_mode = CamMode.THIRD_PERSON
	_fp_yaw = 0.0
	_fp_pitch = 0.0


func cycle_camera_mode() -> String:
	cam_mode = ((int(cam_mode) + 1) % 3) as CamMode
	_fp_yaw = 0.0
	_fp_pitch = 0.0
	_apply_current_camera()
	return get_camera_mode_label()


func get_camera_mode_label() -> String:
	match cam_mode:
		CamMode.FIRST_PERSON:
			return "1st Person"
		CamMode.SECOND_PERSON:
			return "2nd Person"
		_:
			return "3rd Person"


func is_first_person_active() -> bool:
	return cam_mode == CamMode.FIRST_PERSON


func add_yaw_follow(yaw_delta: float) -> void:
	_third_yaw += yaw_delta


func _apply_current_camera() -> void:
	match cam_mode:
		CamMode.FIRST_PERSON:
			if fp_cam:
				fp_cam.make_current()
				active_cam = fp_cam
		CamMode.SECOND_PERSON:
			if second_cam:
				second_cam.make_current()
				active_cam = second_cam
		_:
			if third_cam:
				third_cam.make_current()
				active_cam = third_cam


func handle_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and cam_mode == CamMode.THIRD_PERSON and third_spring:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			_third_dist = clampf(_third_dist - 0.65, _third_min_dist, _third_max_dist)
			third_spring.spring_length = _third_dist
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_third_dist = clampf(_third_dist + 0.65, _third_min_dist, _third_max_dist)
			third_spring.spring_length = _third_dist
	elif event is InputEventMouseMotion and Input.get_mouse_mode() == Input.MOUSE_MODE_CAPTURED:
		var mm := event as InputEventMouseMotion
		if cam_mode == CamMode.THIRD_PERSON:
			_third_yaw -= mm.relative.x * 0.0022
			_third_pitch = clampf(_third_pitch - mm.relative.y * 0.0022, -0.92, 0.45)
		elif cam_mode == CamMode.FIRST_PERSON:
			_fp_yaw = clampf(_fp_yaw - mm.relative.x * 0.0022, -deg_to_rad(75.0), deg_to_rad(75.0))
			_fp_pitch = clampf(_fp_pitch - mm.relative.y * 0.0022, -deg_to_rad(35.0), deg_to_rad(35.0))
			_fp_recenter_timer = 1.6


func update_camera(delta: float, speed_kmh: float, steer_rad: float = 0.0) -> void:
	if vehicle == null or not is_instance_valid(vehicle):
		return

	# Dynamic FOV surge (72 -> 84 deg) with rising speed
	var spd_t := clampf(speed_kmh / 180.0, 0.0, 1.0)
	var target_fov := lerpf(72.0, 84.0, spd_t)

	if third_pivot and third_cam:
		third_pivot.global_rotation = Vector3(_third_pitch, _third_yaw, 0.0)
		third_cam.fov = lerpf(third_cam.fov, target_fov, clampf(delta * 6.0, 0.0, 1.0))

	if fp_pivot:
		_fp_recenter_timer = maxf(0.0, _fp_recenter_timer - delta)
		if (_fp_recenter_timer <= 0.0 and speed_kmh > 8.0) or absf(steer_rad) > 0.08:
			_fp_yaw = lerpf(_fp_yaw, 0.0, clampf(delta * 2.4, 0.0, 1.0))
			_fp_pitch = lerpf(_fp_pitch, 0.0, clampf(delta * 2.4, 0.0, 1.0))
		var base_yaw := PI if forward_sign > 0.0 else 0.0
		fp_pivot.rotation = Vector3(_fp_base_pitch + _fp_pitch, base_yaw + _fp_yaw, 0.0)

	if second_pivot and second_spring and second_cam:
		var fwd_w := (vehicle.global_basis.z * forward_sign).normalized()
		var right_w := fwd_w.cross(Vector3.UP).normalized()
		var pivot_w := vehicle.to_global(Vector3(0.0, _sp_look_y, 0.0))
		var desired_off := fwd_w * _sp_fwd_dist + (-right_w) * _sp_side + Vector3.UP * _sp_elev
		var offset_len := desired_off.length()
		second_spring.spring_length = offset_len
		if offset_len > 0.05:
			# Point -Z away from desired_off so SpringArm3D's +Z extends cleanly toward desired_off
			second_pivot.global_basis = Basis.looking_at(-(desired_off / offset_len), Vector3.UP)
		second_cam.global_position = second_cam.global_position
		if second_cam.global_position.distance_squared_to(pivot_w) > 0.04:
			second_cam.look_at(pivot_w, Vector3.UP)
		second_cam.fov = lerpf(second_cam.fov, lerpf(66.0, 78.0, spd_t), clampf(delta * 5.0, 0.0, 1.0))
