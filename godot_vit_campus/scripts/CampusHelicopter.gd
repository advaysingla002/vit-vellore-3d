extends CharacterBody3D
class_name CampusHelicopter

const VEHICLE_AUDIO_SCRIPT := preload("res://scripts/VehicleAudioController.gd")
const VEHICLE_CAMERA_SCRIPT := preload("res://scripts/VehicleCameraController.gd")

const MAX_HORIZ_SPEED := 36.0
const MAX_CLIMB_SPEED := 14.5
const MAX_DESCENT_SPEED := 11.0
const YAW_RATE := 1.65
const MAX_PITCH_DEG := 18.0
const MAX_ROLL_DEG := 20.0
const CEILING_Y := 350.0
const GRAVITY := 16.0

@export var vehicle_name: String = "VIT Executive Helicopter"
var is_boat: bool = false
var is_helicopter: bool = true

var driver_active: bool = false
var searchlight_on: bool = false
var audio_controller: Node3D = null
var cam_controller: VehicleCameraController = null
var rotor_rpm: float = 0.0
var _rotor_angle: float = 0.0
var _tail_angle: float = 0.0
var _strobe_time: float = 0.0
var _pitch_deg: float = 0.0
var _roll_deg: float = 0.0

@onready var visual_root: Node3D = $VisualRoot
@onready var main_rotor_pivot: Node3D = $VisualRoot/MainRotorPivot
@onready var rotor_blur_disc: MeshInstance3D = $VisualRoot/MainRotorPivot/RotorBlurDisc
@onready var tail_rotor_pivot: Node3D = $VisualRoot/TailRotorPivot
@onready var searchlight: SpotLight3D = $VisualRoot/Searchlight
@onready var strobe_tail: MeshInstance3D = $VisualRoot/StrobeTail


func _ready() -> void:
	floor_max_angle = deg_to_rad(45.0)
	if searchlight:
		searchlight.visible = false
	if rotor_blur_disc:
		rotor_blur_disc.visible = false
	if audio_controller == null:
		audio_controller = VEHICLE_AUDIO_SCRIPT.new() as Node3D
		audio_controller.name = "VehicleAudioController"
		add_child(audio_controller)
	audio_controller.call("setup", self, "helicopter")
	if cam_controller == null:
		cam_controller = VEHICLE_CAMERA_SCRIPT.new() as VehicleCameraController
		cam_controller.name = "VehicleCameraController"
		add_child(cam_controller)
	var legacy_pivot := get_node_or_null("ChasePivot") as Node3D
	cam_controller.setup(self, "helicopter", visual_root, -1.0, legacy_pivot)


func set_driver_active(enabled: bool) -> void:
	driver_active = enabled
	if enabled:
		if cam_controller:
			cam_controller.on_driver_entered()
		if audio_controller and audio_controller.has_method("on_driver_entered"):
			audio_controller.call("on_driver_entered")
	else:
		if cam_controller:
			cam_controller.on_driver_exited()
		if audio_controller and audio_controller.has_method("on_driver_exited"):
			audio_controller.call("on_driver_exited")


func cycle_camera_mode() -> String:
	return cam_controller.cycle_camera_mode() if cam_controller else "3rd Person"


func is_first_person_camera() -> bool:
	return cam_controller != null and cam_controller.is_first_person_active()


func can_exit_safely() -> bool:
	if is_on_floor():
		return true
	var space := get_world_3d().direct_space_state
	if space:
		var q := PhysicsRayQueryParameters3D.create(global_position + Vector3(0, 0.5, 0), global_position - Vector3(0, 4.5, 0))
		q.exclude = [get_rid()]
		var hit := space.intersect_ray(q)
		if not hit.is_empty() and Vector2(velocity.x, velocity.z).length() < 4.5:
			return true
	return false


func _unhandled_input(event: InputEvent) -> void:
	if not driver_active:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_L:
			searchlight_on = not searchlight_on
			if searchlight:
				searchlight.visible = searchlight_on
		elif event.keycode == KEY_H:
			if audio_controller and audio_controller.has_method("trigger_horn_or_bell"):
				audio_controller.call("trigger_horn_or_bell")
	if cam_controller:
		cam_controller.handle_input(event)


func _physics_process(delta: float) -> void:
	_strobe_time += delta
	_update_lights_and_rotors(delta)

	if not driver_active:
		if not is_on_floor():
			velocity.y -= GRAVITY * delta
		else:
			velocity.y = 0.0
		velocity.x = lerpf(velocity.x, 0.0, clampf(delta * 4.0, 0.0, 1.0))
		velocity.z = lerpf(velocity.z, 0.0, clampf(delta * 4.0, 0.0, 1.0))
		_pitch_deg = lerpf(_pitch_deg, 0.0, clampf(delta * 5.0, 0.0, 1.0))
		_roll_deg = lerpf(_roll_deg, 0.0, clampf(delta * 5.0, 0.0, 1.0))
		if visual_root:
			visual_root.rotation_degrees = Vector3(_pitch_deg, 0.0, _roll_deg)
		move_and_slide()
		return

	# Spool rotor RPM cleanly during pilot control
	var ascend := Input.is_key_pressed(KEY_SPACE) or Input.is_key_pressed(KEY_R)
	var descend := Input.is_key_pressed(KEY_SHIFT) or Input.is_key_pressed(KEY_C) or Input.is_key_pressed(KEY_CTRL)
	var target_rpm := 1.0 if (not is_on_floor() or ascend or Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_S)) else 0.72
	rotor_rpm = move_toward(rotor_rpm, target_rpm, delta * 0.65)

	# Collective vertical thrust once rotor reaches flight threshold
	if rotor_rpm >= 0.55:
		if ascend:
			velocity.y = lerpf(velocity.y, MAX_CLIMB_SPEED, clampf(delta * 3.8, 0.0, 1.0))
		elif descend:
			velocity.y = lerpf(velocity.y, -MAX_DESCENT_SPEED, clampf(delta * 4.2, 0.0, 1.0))
		else:
			# Stable hover hold when airborne
			var hover_vy := 0.0 if is_on_floor() else -0.15
			velocity.y = lerpf(velocity.y, hover_vy, clampf(delta * 4.5, 0.0, 1.0))
	else:
		if not is_on_floor():
			velocity.y -= GRAVITY * delta
		else:
			velocity.y = 0.0

	# Enforce campus flight ceiling
	if global_position.y >= CEILING_Y and velocity.y > 0.0:
		velocity.y = 0.0
		global_position.y = CEILING_Y

	# Cyclic pitch (W/S) & yaw + bank turn (A/D)
	var pitch_input := 0.0
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		pitch_input += 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		pitch_input -= 1.0

	var yaw_input := 0.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		yaw_input += 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		yaw_input -= 1.0

	var airborne := not is_on_floor() or ascend
	if airborne and rotor_rpm >= 0.55:
		rotation.y += yaw_input * YAW_RATE * delta
		if cam_controller:
			cam_controller.add_yaw_follow(yaw_input * YAW_RATE * 0.55 * delta)

		var fwd := -global_transform.basis.z
		fwd.y = 0.0
		if fwd.length_squared() > 0.001:
			fwd = fwd.normalized()
		var target_vx := fwd.x * pitch_input * MAX_HORIZ_SPEED
		var target_vz := fwd.z * pitch_input * MAX_HORIZ_SPEED
		velocity.x = lerpf(velocity.x, target_vx, clampf(delta * 2.8, 0.0, 1.0))
		velocity.z = lerpf(velocity.z, target_vz, clampf(delta * 2.8, 0.0, 1.0))

		_pitch_deg = lerpf(_pitch_deg, -pitch_input * MAX_PITCH_DEG, clampf(delta * 5.0, 0.0, 1.0))
		_roll_deg = lerpf(_roll_deg, yaw_input * MAX_ROLL_DEG, clampf(delta * 5.0, 0.0, 1.0))
	else:
		velocity.x = lerpf(velocity.x, 0.0, clampf(delta * 6.0, 0.0, 1.0))
		velocity.z = lerpf(velocity.z, 0.0, clampf(delta * 6.0, 0.0, 1.0))
		_pitch_deg = lerpf(_pitch_deg, 0.0, clampf(delta * 6.0, 0.0, 1.0))
		_roll_deg = lerpf(_roll_deg, 0.0, clampf(delta * 6.0, 0.0, 1.0))

	if visual_root:
		visual_root.rotation_degrees = Vector3(_pitch_deg, 0.0, _roll_deg)

	move_and_slide()

	if cam_controller:
		cam_controller.update_camera(delta, get_speed_kmh(), yaw_input * 0.35)


func _update_lights_and_rotors(delta: float) -> void:
	if not driver_active:
		rotor_rpm = move_toward(rotor_rpm, 0.0, delta * 0.35)

	var spin_speed := pow(clampf(rotor_rpm, 0.0, 1.0), 1.35) * 28.0
	_rotor_angle = fmod(_rotor_angle + spin_speed * delta, TAU)
	_tail_angle = fmod(_tail_angle + spin_speed * 1.45 * delta, TAU)

	if main_rotor_pivot:
		main_rotor_pivot.rotation.y = _rotor_angle
	if tail_rotor_pivot:
		tail_rotor_pivot.rotation.x = _tail_angle

	if rotor_blur_disc:
		rotor_blur_disc.visible = rotor_rpm > 0.58
		var blur_mat := rotor_blur_disc.get_surface_override_material(0)
		if rotor_blur_disc.visible and blur_mat is StandardMaterial3D:
			(blur_mat as StandardMaterial3D).albedo_color.a = clampf((rotor_rpm - 0.58) * 0.7, 0.0, 0.28)

	if strobe_tail:
		var sm := strobe_tail.get_surface_override_material(0)
		if sm is StandardMaterial3D:
			var flash := fmod(_strobe_time, 1.1) < 0.14
			(sm as StandardMaterial3D).emission_energy_multiplier = 4.2 if (driver_active or searchlight_on) and flash else 0.4


func get_speed_kmh() -> float:
	return Vector2(velocity.x, velocity.z).length() * 3.6


func get_altitude_m() -> float:
	return maxf(0.0, global_position.y)


func get_exit_position() -> Vector3:
	return global_position + (-global_transform.basis.x * 2.8) + Vector3(0.0, 0.45, 0.0)
