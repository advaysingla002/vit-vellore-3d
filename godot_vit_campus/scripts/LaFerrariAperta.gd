extends "res://scripts/GTA6VehiclePhysics.gd"
class_name LaFerrariAperta

const VEHICLE_AUDIO_SCRIPT := preload("res://scripts/VehicleAudioController.gd")
const VEHICLE_CAMERA_SCRIPT := preload("res://scripts/VehicleCameraController.gd")
const STEER_COL_TILT_RAD := -0.36

var vehicle_id: String = "laferrari_aperta"
var vehicle_category: String = "Hypercar Roadster"
var is_boat: bool = false
var is_ai_loop: bool = false
var driver_active: bool = false
var steering: float = 0.0

var steering_wheel_node: Node3D = null
var driver_seat_anchor: Node3D = null
var passenger_seat_anchor: Node3D = null
var taillight_mesh: MeshInstance3D = null
var _taillight_mat: StandardMaterial3D = null
var audio_controller: Node3D = null
var cam_controller: VehicleCameraController = null


func _ready() -> void:
	vehicle_name = "LaFerrari Aperta"
	vehicle_class = VehicleClass.SUPERCAR
	forward_axis_sign = 1.0

	wheel_offsets = [
		Vector3(0.835, 0.42, 1.36),   # Front Left (+X)
		Vector3(-0.835, 0.42, 1.36),  # Front Right (-X)
		Vector3(0.865, 0.42, -1.29),  # Rear Left (+X)
		Vector3(-0.865, 0.42, -1.29), # Rear Right (-X)
	]
	wheel_radius = 0.355
	suspension_rest_length = 0.34
	suspension_max_travel = 0.22

	body_visual_node = get_node_or_null("BodyVisual") as Node3D
	_bind_glb_hierarchy()

	headlight_nodes.clear()
	for hl_name in ["HeadlightLeft", "HeadlightRight"]:
		var hl := get_node_or_null(hl_name) as Light3D
		if hl != null:
			headlight_nodes.append(hl)

	super._ready()

	# Calibrate LaFerrari Aperta 235 km/h hypercar tuning AFTER super._ready() preset load
	mass = 1365.0
	top_speed_kmh = 235.0
	max_engine_force = 18200.0
	brake_force = 22000.0
	reverse_force = 7800.0
	boost_multiplier = 1.38
	is_awd = true
	low_speed_max_steer_deg = 36.0
	high_speed_max_steer_deg = 14.0
	steer_speed_scale_kmh = 145.0
	front_lateral_grip = 12.6
	rear_lateral_grip = 11.8
	handbrake_rear_grip = 2.6
	suspension_stiffness = 46000.0
	suspension_bump_damping = 4200.0
	suspension_rebound_damping = 5000.0
	aero_downforce = 32.0
	max_visual_pitch_deg = 2.6
	max_visual_roll_deg = 3.0

	if audio_controller == null:
		audio_controller = VEHICLE_AUDIO_SCRIPT.new() as Node3D
		audio_controller.name = "VehicleAudioController"
		add_child(audio_controller)
	audio_controller.call("setup", self, "supercar")

	if cam_controller == null:
		cam_controller = VEHICLE_CAMERA_SCRIPT.new() as VehicleCameraController
		cam_controller.name = "VehicleCameraController"
		add_child(cam_controller)
	var legacy_pivot := get_node_or_null("ChasePivot") as Node3D
	cam_controller.setup(self, "laferrari_aperta", body_visual_node, forward_axis_sign, legacy_pivot)
	_update_brakelights(false)


func _bind_glb_hierarchy() -> void:
	var model_root := get_node_or_null("BodyVisual/Model")
	if model_root == null:
		return

	var w_names := ["Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"]
	wheel_visual_nodes.clear()
	for i in range(4):
		var wn := model_root.find_child(w_names[i], true, false) as Node3D
		if wn != null:
			wn.reparent(self, false)
			var mo := wheel_offsets[i]
			wn.position = Vector3(mo.x, mo.y - 0.26, mo.z)
			wn.rotation = Vector3.ZERO
			wheel_visual_nodes.append(wn)
		else:
			wheel_visual_nodes.append(null)

	steering_wheel_node = model_root.find_child("SteeringWheel", true, false) as Node3D
	driver_seat_anchor = model_root.find_child("DriverSeatAnchor", true, false) as Node3D
	passenger_seat_anchor = model_root.find_child("PassengerSeatAnchor", true, false) as Node3D
	rider_seat_node = driver_seat_anchor

	taillight_mesh = model_root.find_child("Taillights", true, false) as MeshInstance3D
	if taillight_mesh != null and taillight_mesh.mesh != null:
		var base_mat := taillight_mesh.get_active_material(0)
		var sm := base_mat.duplicate() as StandardMaterial3D if base_mat is StandardMaterial3D else StandardMaterial3D.new()
		sm.albedo_color = Color(0.86, 0.05, 0.05)
		sm.roughness = 0.16
		sm.emission_enabled = true
		sm.emission = Color(1.0, 0.08, 0.05)
		sm.emission_energy_multiplier = 0.55
		taillight_mesh.set_surface_override_material(0, sm)
		_taillight_mat = sm


func get_rider_seat() -> Node3D:
	return driver_seat_anchor


func get_passenger_seat() -> Node3D:
	return passenger_seat_anchor


func set_driver_active(enabled: bool) -> void:
	driver_active = enabled
	set_driver(enabled)
	if enabled:
		freeze = false
		_set_headlights(true)
		if cam_controller:
			cam_controller.on_driver_entered()
		if audio_controller and audio_controller.has_method("on_driver_entered"):
			audio_controller.call("on_driver_entered")
	else:
		_set_headlights(false)
		if cam_controller:
			cam_controller.on_driver_exited()
		if audio_controller and audio_controller.has_method("on_driver_exited"):
			audio_controller.call("on_driver_exited")


func cycle_camera_mode() -> String:
	return cam_controller.cycle_camera_mode() if cam_controller else "3rd Person"


func is_first_person_camera() -> bool:
	return cam_controller != null and cam_controller.is_first_person_active()


func get_exit_position() -> Vector3:
	return global_position + (global_basis.x * 2.15) + Vector3(0.0, 0.55, 0.0)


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
	super._physics_process(delta)
	steering = current_steer_rad

	# Smoothly rotate F1-style steering wheel in sync with front wheel angle
	if steering_wheel_node != null and is_instance_valid(steering_wheel_node):
		steering_wheel_node.basis = Basis(Vector3.RIGHT, STEER_COL_TILT_RAD) * Basis(Vector3.BACK, -current_steer_rad * 2.4)

	if is_player_driving and cam_controller:
		cam_controller.update_camera(delta, get_speed_kmh(), current_steer_rad)


func _update_brakelights(lit: bool) -> void:
	super._update_brakelights(lit)
	if _taillight_mat != null:
		_taillight_mat.emission_enabled = true
		_taillight_mat.emission = Color(1.0, 0.08, 0.05)
		_taillight_mat.emission_energy_multiplier = 4.2 if lit else 0.55
