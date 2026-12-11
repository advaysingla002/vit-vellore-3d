# ADVAY SINGLA
# 26BDS0087
class_name GTA6VehiclePhysics
extends RigidBody3D

## GTA-style Raycast Suspension + Tire-Slip Vehicle Controller for Godot 4.7 (Jolt Physics)
## Works cleanly for Supercars, Sedans, Ambulances, Buses/Shuttles, Motorbikes & Bicycles.

enum VehicleClass {
	SUPERCAR,
	SEDAN,
	AMBULANCE,
	SHUTTLE_BUS,
	CAMPUS_BUS,
	MOTORBIKE,
	BICYCLE
}

@export_group("Identity & Orientation")
@export var vehicle_name: String = "Veloce Corsa V8"
@export var vehicle_class: VehicleClass = VehicleClass.SUPERCAR
## Set +1.0 if your car mesh faces +Z (previous Godot export), or -1.0 if it faces -Z.
@export var forward_axis_sign: float = 1.0

@export_group("Dimensions & Wheel Hardpoints")
## Local positions of [FL, FR, RL, RR] suspension top mounts (2-wheelers use FL/FR + RL/RR narrow track for stability)
@export var wheel_offsets: Array[Vector3] = [
	Vector3(0.82, 0.42, 1.38),   # Front Left  (if +Z forward)
	Vector3(-0.82, 0.42, 1.38),  # Front Right
	Vector3(0.82, 0.42, -1.32),  # Rear Left
	Vector3(-0.82, 0.42, -1.32)  # Rear Right
]
@export var wheel_radius: float = 0.36
@export var suspension_rest_length: float = 0.34
@export var suspension_max_travel: float = 0.22
@export var suspension_stiffness: float = 38000.0
@export var suspension_bump_damping: float = 3400.0
@export var suspension_rebound_damping: float = 4200.0

@export_group("Powertrain & Gears")
@export var max_engine_force: float = 13500.0
@export var reverse_force: float = 6500.0
@export var brake_force: float = 16500.0
@export var top_speed_kmh: float = 185.0
@export var boost_multiplier: float = 1.45
@export var is_awd: bool = false
@export var gear_ratios: Array[float] = [3.2, 2.25, 1.65, 1.25, 0.98, 0.78]

@export_group("GTA Steering & Drift Tuning")
@export var low_speed_max_steer_deg: float = 38.0
@export var high_speed_max_steer_deg: float = 14.0
@export var steer_speed_scale_kmh: float = 120.0
@export var steer_input_rate: float = 5.2
@export var steer_return_rate: float = 7.5
@export var front_lateral_grip: float = 10.5
@export var rear_lateral_grip: float = 9.8
@export var handbrake_rear_grip: float = 2.4
@export var counter_steer_assist: float = 0.32
@export var yaw_alignment_strength: float = 3.8
@export var aero_downforce: float = 28.0
@export var rolling_drag: float = 0.16

@export_group("Visual Weight Transfer & Nodes")
@export var body_visual_node: Node3D
@export var wheel_visual_nodes: Array[Node3D] = [] # Must match [FL, FR, RL, RR] order
@export var rider_seat_node: Node3D
@export var headlight_nodes: Array[Light3D] = []
@export var brakelight_meshes: Array[MeshInstance3D] = []
@export var max_visual_pitch_deg: float = 3.2
@export var max_visual_roll_deg: float = 4.6
@export var bike_max_lean_deg: float = 26.0

# Runtime state
var is_player_driving: bool = false
var headlights_on: bool = false
var current_steer_rad: float = 0.0
var current_gear: int = 1
var current_rpm: float = 950.0
var speed_kmh: float = 0.0
var throttle_input: float = 0.0
var is_braking: bool = false
var is_drifting: bool = false
var grounded_wheels: int = 0

# Internal suspension & visual interpolation memory
var _prev_compression: Array[float] = [0.0, 0.0, 0.0, 0.0]
var _wheel_spin_rad: Array[float] = [0.0, 0.0, 0.0, 0.0]
var _visual_pitch: float = 0.0
var _visual_roll: float = 0.0
var _prev_forward_speed: float = 0.0
var _body_base_transform: Transform3D = Transform3D.IDENTITY


func _ready() -> void:
	apply_class_preset(vehicle_class)

	# Core RigidBody3D stability settings (prevents Jolt lockups and flips)
	center_of_mass_mode = RigidBody3D.CENTER_OF_MASS_MODE_CUSTOM
	center_of_mass = Vector3(0.0, -0.42, 0.0)
	linear_damp = 0.06
	angular_damp = 0.35
	can_sleep = false
	continuous_cd = true

	if body_visual_node:
		_body_base_transform = body_visual_node.transform

	_set_headlights(false)


func apply_class_preset(v_class: VehicleClass) -> void:
	vehicle_class = v_class
	match v_class:
		VehicleClass.SUPERCAR:
			mass = 1380.0
			max_engine_force = 16800.0
			brake_force = 20000.0
			top_speed_kmh = 215.0
			low_speed_max_steer_deg = 36.0
			high_speed_max_steer_deg = 14.0
			front_lateral_grip = 12.2
			rear_lateral_grip = 11.4
			handbrake_rear_grip = 2.6
			suspension_stiffness = 46000.0
			suspension_bump_damping = 4200.0
			suspension_rebound_damping = 5000.0
			is_awd = true
			max_visual_roll_deg = 3.2
		VehicleClass.SEDAN:
			mass = 1520.0
			max_engine_force = 12800.0
			brake_force = 17500.0
			top_speed_kmh = 165.0
			low_speed_max_steer_deg = 39.0
			high_speed_max_steer_deg = 15.0
			front_lateral_grip = 10.6
			rear_lateral_grip = 10.2
			handbrake_rear_grip = 2.3
			suspension_stiffness = 38000.0
			suspension_bump_damping = 3400.0
			suspension_rebound_damping = 4100.0
			is_awd = false
			max_visual_roll_deg = 4.5
		VehicleClass.AMBULANCE:
			mass = 2450.0
			max_engine_force = 18500.0
			brake_force = 24000.0
			top_speed_kmh = 145.0
			low_speed_max_steer_deg = 40.0
			high_speed_max_steer_deg = 16.0
			front_lateral_grip = 9.5
			rear_lateral_grip = 9.6
			handbrake_rear_grip = 3.0
			suspension_stiffness = 58000.0
			suspension_bump_damping = 5400.0
			suspension_rebound_damping = 6400.0
			is_awd = false
			max_visual_roll_deg = 5.2
		VehicleClass.SHUTTLE_BUS, VehicleClass.CAMPUS_BUS:
			mass = 4200.0 if v_class == VehicleClass.CAMPUS_BUS else 2800.0
			max_engine_force = 26000.0 if v_class == VehicleClass.CAMPUS_BUS else 17500.0
			brake_force = 34000.0
			top_speed_kmh = 95.0 if v_class == VehicleClass.CAMPUS_BUS else 75.0
			low_speed_max_steer_deg = 42.0
			high_speed_max_steer_deg = 18.0
			front_lateral_grip = 9.2
			rear_lateral_grip = 9.5
			handbrake_rear_grip = 3.6
			suspension_stiffness = mass * 24.0
			suspension_bump_damping = mass * 2.2
			suspension_rebound_damping = mass * 2.7
			is_awd = false
			max_visual_roll_deg = 4.0
		VehicleClass.MOTORBIKE:
			mass = 240.0
			max_engine_force = 3600.0
			brake_force = 4400.0
			top_speed_kmh = 175.0
			low_speed_max_steer_deg = 40.0
			high_speed_max_steer_deg = 15.0
			front_lateral_grip = 13.0
			rear_lateral_grip = 12.2
			handbrake_rear_grip = 3.2
			suspension_stiffness = 10500.0
			suspension_bump_damping = 950.0
			suspension_rebound_damping = 1150.0
			is_awd = false
			max_visual_roll_deg = 0.0
		VehicleClass.BICYCLE:
			mass = 95.0
			max_engine_force = 950.0
			brake_force = 1500.0
			top_speed_kmh = 42.0
			low_speed_max_steer_deg = 44.0
			high_speed_max_steer_deg = 22.0
			front_lateral_grip = 12.0
			rear_lateral_grip = 12.0
			handbrake_rear_grip = 4.0
			suspension_stiffness = 4800.0
			suspension_bump_damping = 460.0
			suspension_rebound_damping = 540.0
			is_awd = false
			max_visual_roll_deg = 0.0


func set_driver(active: bool) -> void:
	is_player_driving = active
	if active:
		sleeping = false


func is_two_wheeler() -> bool:
	return vehicle_class == VehicleClass.MOTORBIKE or vehicle_class == VehicleClass.BICYCLE


func get_speed_kmh() -> float:
	return speed_kmh


func get_current_gear() -> int:
	return current_gear


func get_rpm_normalized() -> float:
	return clampf((current_rpm - 900.0) / 6600.0, 0.0, 1.0)


func _unhandled_input(event: InputEvent) -> void:
	if not is_player_driving:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_L:
			_set_headlights(not headlights_on)
		elif event.keycode == KEY_R:
			_reset_upright()


func _physics_process(delta: float) -> void:
	var dt := maxf(delta, 0.001)
	var fwd := (global_basis.z * forward_axis_sign).normalized()
	var up := global_basis.y.normalized()
	var right := fwd.cross(up).normalized() # Right-hand vector invariant to +Z/-Z

	var forward_speed := linear_velocity.dot(fwd)
	var lateral_speed := linear_velocity.dot(right)
	speed_kmh = absf(forward_speed) * 3.6

	# 1. Read player inputs (or idle brake when parked)
	var throttle_in := 0.0
	var brake_in := 0.0
	var steer_in := 0.0
	var handbrake := false
	var boost := false

	if is_player_driving:
		var accel_key := 1.0 if Input.is_key_pressed(KEY_W) else 0.0
		var rev_key := 1.0 if Input.is_key_pressed(KEY_S) else 0.0
		steer_in = (1.0 if Input.is_key_pressed(KEY_A) else 0.0) - (1.0 if Input.is_key_pressed(KEY_D) else 0.0)
		handbrake = Input.is_key_pressed(KEY_SPACE)
		boost = Input.is_key_pressed(KEY_SHIFT)

		# GTA-style smart brake vs. reverse logic
		if accel_key > 0.0:
			if forward_speed < -1.5:
				brake_in = 1.0
			else:
				throttle_in = accel_key
		elif rev_key > 0.0:
			if forward_speed > 1.5:
				brake_in = 1.0
			else:
				throttle_in = -rev_key
	else:
		handbrake = true

	is_braking = brake_in > 0.1 or handbrake
	throttle_input = throttle_in
	_update_brakelights(is_braking or throttle_in < -0.1)

	# 2. Speed-sensitive steering + gentle GTA counter-steer assist
	var speed_t := clampf(speed_kmh / maxf(steer_speed_scale_kmh, 1.0), 0.0, 1.0)
	var max_steer_rad := deg_to_rad(lerpf(low_speed_max_steer_deg, high_speed_max_steer_deg, speed_t))
	var target_steer := steer_in * max_steer_rad

	# Counter-steer stabilization when tail slides out
	if absf(forward_speed) > 6.0 and absf(lateral_speed) > 1.8 and not handbrake:
		var slip_angle := atan2(lateral_speed, absf(forward_speed))
		target_steer = clampf(target_steer - slip_angle * counter_steer_assist, -max_steer_rad, max_steer_rad)

	var steer_rate := steer_input_rate if absf(steer_in) > 0.05 else steer_return_rate
	current_steer_rad = move_toward(current_steer_rad, target_steer, steer_rate * dt)

	# 3. Automatic 6-Speed Gearbox, Sawtooth Per-Gear RPM & Torque Multiplier
	var top_speed_ms := top_speed_kmh / 3.6
	var speed_ratio := clampf(absf(forward_speed) / maxf(top_speed_ms, 1.0), 0.0, 1.15)
	current_gear = clampi(int(floor(speed_ratio * float(gear_ratios.size()))) + 1, 1, gear_ratios.size())
	var gear_torque_scale := gear_ratios[current_gear - 1] * 0.52
	var gear_span := 1.0 / float(gear_ratios.size())
	var gear_low := maxf(0.0, float(current_gear - 1) * gear_span * 0.72)
	var gear_frac := clampf((speed_ratio - gear_low) / maxf(gear_span * 1.15, 0.08), 0.0, 1.0)
	var target_rpm := clampf(950.0 + gear_frac * 6100.0 + absf(throttle_in) * 550.0, 950.0, 7500.0)
	current_rpm = lerpf(current_rpm, target_rpm, 8.5 * dt)

	# 4. Four-Corner Raycast Suspension + Tire Forces
	var space_state := get_world_3d().direct_space_state
	grounded_wheels = 0
	var ray_total_len := suspension_rest_length + wheel_radius
	var steer_dir_sign := 1.0 if forward_speed >= -0.3 else -1.0

	for i in range(4):
		var local_mount := wheel_offsets[i]
		var world_mount := to_global(local_mount)
		var ray_end := world_mount - up * ray_total_len

		var query := PhysicsRayQueryParameters3D.create(world_mount, ray_end)
		query.exclude = [get_rid()]
		query.hit_from_inside = false
		var hit := space_state.intersect_ray(query)

		var is_front := i < 2
		var wheel_steer := current_steer_rad if is_front else 0.0
		var wheel_fwd := fwd.rotated(up, wheel_steer).normalized()
		var wheel_right := wheel_fwd.cross(up).normalized()

		var visual_dist := suspension_rest_length

		if not hit.is_empty():
			grounded_wheels += 1
			var hit_pos: Vector3 = hit["position"]
			var dist := world_mount.distance_to(hit_pos) - wheel_radius
			dist = clampf(dist, 0.0, suspension_rest_length + suspension_max_travel)
			visual_dist = dist

			# Spring + asymmetric bump/rebound damping
			var compression := suspension_rest_length - dist
			var comp_vel := (compression - _prev_compression[i]) / dt
			_prev_compression[i] = compression

			var spring_f := compression * suspension_stiffness
			var damp_k := suspension_bump_damping if comp_vel > 0.0 else suspension_rebound_damping
			var damper_f := comp_vel * damp_k
			var susp_force := maxf(spring_f + damper_f, 0.0)

			var force_offset := hit_pos - global_position
			apply_force(up * susp_force, force_offset)

			# Exact tire velocity at contact patch
			var tire_vel := linear_velocity + angular_velocity.cross(force_offset)
			var tire_fwd_vel := tire_vel.dot(wheel_fwd)
			var tire_lat_vel := tire_vel.dot(wheel_right)

			# Lateral Tire Grip (front bites cleanly; rear slides smoothly under Space handbrake)
			var grip := front_lateral_grip if is_front else (handbrake_rear_grip if handbrake else rear_lateral_grip)
			var desired_lat_accel := -tire_lat_vel * grip
			# Clamp maximum tire lateral Gs for realistic drift breakaway
			var max_lat_force := (mass * 0.25) * (15.5 if is_front else (5.0 if handbrake else 14.5))
			var lat_force := clampf((mass * 0.25) * desired_lat_accel, -max_lat_force, max_lat_force)
			# Apply lateral force near center-height to prevent high-CG rollover
			var flat_offset := Vector3(force_offset.x, clampf(force_offset.y, -0.25, 0.15), force_offset.z)
			apply_force(wheel_right * lat_force, flat_offset)

			# Longitudinal Drive / Brake Forces
			var is_driven := is_awd or (not is_front)
			var long_force := 0.0

			if brake_in > 0.05:
				var stop_dir := -signf(tire_fwd_vel) if absf(tire_fwd_vel) > 0.2 else 0.0
				long_force = stop_dir * brake_force * 0.25 * brake_in
			elif handbrake and not is_front:
				var hb_dir := -signf(tire_fwd_vel) if absf(tire_fwd_vel) > 0.15 else 0.0
				long_force = hb_dir * brake_force * 0.42
			elif is_driven and absf(throttle_in) > 0.01:
				var max_allowed_speed := top_speed_ms * (boost_multiplier if boost else 1.0)
				if throttle_in > 0.0 and forward_speed < max_allowed_speed:
					var boost_f := boost_multiplier if boost else 1.0
					var drive_split := 0.25 if is_awd else 0.5
					long_force = throttle_in * max_engine_force * gear_torque_scale * boost_f * drive_split
				elif throttle_in < 0.0 and forward_speed > -(top_speed_ms * 0.35):
					var drive_split_r := 0.25 if is_awd else 0.5
					long_force = throttle_in * reverse_force * drive_split_r
			else:
				# Gentle natural engine braking & rolling resistance
				long_force = -tire_fwd_vel * mass * rolling_drag * 0.25

			apply_force(wheel_fwd * long_force, flat_offset)
		else:
			_prev_compression[i] = 0.0

		# Update visual wheel mesh (position + steering + spin)
		_wheel_spin_rad[i] += (forward_speed / maxf(wheel_radius, 0.1)) * dt * forward_axis_sign
		if i < wheel_visual_nodes.size() and is_instance_valid(wheel_visual_nodes[i]):
			var wnode := wheel_visual_nodes[i]
			wnode.position = Vector3(local_mount.x, local_mount.y - visual_dist, local_mount.z)
			wnode.rotation = Vector3(_wheel_spin_rad[i], wheel_steer, 0.0)

	# 5. Guaranteed Active Yaw Alignment (Ensures Crisp GTA Turning at EVERY Speed)
	is_drifting = grounded_wheels >= 2 and absf(lateral_speed) > 2.6 and speed_kmh > 22.0
	if grounded_wheels >= 2:
		var wheelbase := maxf(absf(wheel_offsets[0].z - wheel_offsets[2].z), 1.8)
		var target_yaw_rate := (forward_speed / wheelbase) * tan(current_steer_rad)
		# Boost yaw authority slightly during handbrake drift
		if handbrake and absf(forward_speed) > 4.0:
			target_yaw_rate *= 1.38
		var yaw_error := target_yaw_rate - angular_velocity.y
		apply_torque(up * (yaw_error * mass * yaw_alignment_strength * steer_dir_sign * signf(steer_dir_sign)))

		# High-speed aerodynamic downforce keeps vehicle planted on campus roads & tunnels
		apply_central_force(-up * aero_downforce * speed_kmh)

	# 6. Anti-Launch & Anti-Flip Protection (Never fly into the sky)
	if linear_velocity.y > 4.5:
		linear_velocity.y = 4.5

	# Two-wheeler active upright gyro + turn lean
	if is_two_wheeler():
		_stabilize_two_wheeler(fwd, up, right, dt)
	elif is_player_driving and grounded_wheels == 0 and up.y < 0.35:
		# GTA-style roll recovery when flipped upside-down (hold A / D)
		if absf(steer_in) > 0.1:
			apply_torque(fwd * (-steer_in * mass * 6.5))

	# 7. Smooth Visual Chassis Weight Transfer (Squat, Dive & Corner Roll)
	_update_visual_body_transfer(forward_speed, lateral_speed, dt)
	_prev_forward_speed = forward_speed


func _stabilize_two_wheeler(fwd: Vector3, up: Vector3, right: Vector3, dt: float) -> void:
	var speed_factor := clampf(speed_kmh / 50.0, 0.0, 1.0)
	var desired_lean_rad := -current_steer_rad * 1.15 * speed_factor
	desired_lean_rad = clampf(desired_lean_rad, -deg_to_rad(bike_max_lean_deg), deg_to_rad(bike_max_lean_deg))

	var target_up := Vector3.UP.rotated(fwd, desired_lean_rad)
	var tilt_axis := up.cross(target_up)
	apply_torque(tilt_axis * mass * 28.0 - fwd * angular_velocity.dot(fwd) * mass * 4.5)

	if body_visual_node:
		_visual_roll = lerpf(_visual_roll, desired_lean_rad * 0.45, 8.0 * dt)


func _update_visual_body_transfer(forward_speed: float, lateral_speed: float, dt: float) -> void:
	if not body_visual_node:
		return

	var accel_g := clampf((forward_speed - _prev_forward_speed) / maxf(dt, 0.001) / 14.0, -1.0, 1.0)
	var target_pitch := -accel_g * deg_to_rad(max_visual_pitch_deg) * forward_axis_sign
	var target_roll := clampf(lateral_speed / 12.0, -1.0, 1.0) * deg_to_rad(max_visual_roll_deg) * forward_axis_sign

	_visual_pitch = lerpf(_visual_pitch, target_pitch, 7.0 * dt)
	if not is_two_wheeler():
		_visual_roll = lerpf(_visual_roll, target_roll, 7.0 * dt)

	var tilt_basis := Basis.from_euler(Vector3(_visual_pitch, 0.0, _visual_roll))
	body_visual_node.transform = Transform3D(_body_base_transform.basis * tilt_basis, _body_base_transform.origin)


func _set_headlights(enabled: bool) -> void:
	headlights_on = enabled
	for l in headlight_nodes:
		if is_instance_valid(l):
			l.visible = enabled


func _update_brakelights(lit: bool) -> void:
	for m in brakelight_meshes:
		if is_instance_valid(m) and m.material_override is StandardMaterial3D:
			var mat := m.material_override as StandardMaterial3D
			mat.emission_enabled = lit
			mat.emission = Color(1.0, 0.08, 0.05)
			mat.emission_energy_multiplier = 3.5 if lit else 0.2


func _reset_upright() -> void:
	linear_velocity = Vector3.ZERO
	angular_velocity = Vector3.ZERO
	global_position.y += 1.2
	rotation = Vector3(0.0, rotation.y, 0.0)
