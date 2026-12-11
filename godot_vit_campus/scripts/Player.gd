extends CharacterBody3D
class_name PlayerController

const WALK_SPEED := 6.2
const SPRINT_SPEED := 12.8
const SWIM_SPEED := 5.4
const JUMP_VELOCITY := 6.6
const GRAVITY := 18.5
const MOUSE_SENS := 0.0022
const STEP_HEIGHT := 0.38
const ENTER_RANGE := 5.2
const OXYGEN_DURATION := 45.0
const OXYGEN_REFILL_RATE := 28.0

@onready var cam_pivot: Node3D = $CamPivot
@onready var spring_arm: SpringArm3D = $CamPivot/SpringArm3D
@onready var third_person_cam: Camera3D = $CamPivot/SpringArm3D/ThirdPersonCam
@onready var first_person_cam: Camera3D = $CamPivot/FirstPersonCam
@onready var body_mesh: Node3D = $AvatarVisual

@onready var torso_pivot: Node3D = $AvatarVisual/TorsoPivot
@onready var head_pivot: Node3D = $AvatarVisual/TorsoPivot/HeadPivot
@onready var left_shoulder: Node3D = $AvatarVisual/TorsoPivot/LeftShoulderPivot
@onready var left_elbow: Node3D = $AvatarVisual/TorsoPivot/LeftShoulderPivot/LeftElbowPivot
@onready var right_shoulder: Node3D = $AvatarVisual/TorsoPivot/RightShoulderPivot
@onready var right_elbow: Node3D = $AvatarVisual/TorsoPivot/RightShoulderPivot/RightElbowPivot
@onready var left_hip: Node3D = $AvatarVisual/LeftHipPivot
@onready var left_knee: Node3D = $AvatarVisual/LeftHipPivot/LeftKneePivot
@onready var right_hip: Node3D = $AvatarVisual/RightHipPivot
@onready var right_knee: Node3D = $AvatarVisual/RightHipPivot/RightKneePivot

var is_first_person: bool = false
var is_driving: bool = false
var is_swimming: bool = false
var is_diving_underwater: bool = false
var water_zone_name: String = ""
var active_car: Node = null
var vehicles: Array[Node] = []
var nearest_vehicle: Node = null
var nearest_door: Dictionary = {}
var menu_open: bool = false
var map_open: bool = false
var garage_open: bool = false

var health: float = 100.0
var stamina: float = 100.0
var oxygen: float = 100.0

var campus_builder: CampusBuilder = null
var weather_controller: WeatherController = null
var interior_manager: InteriorManager = null
var hud: CampusHUD = null

var _yaw: float = 0.0
var _pitch: float = -0.22
var _walk_phase: float = 0.0
var _idle_phase: float = 0.0
var _swim_phase: float = 0.0
var _kick_phase: float = 0.0
var _ride_pedal_phase: float = 0.0
var _original_parent: Node = null
var _mounted_on_seat: bool = false
var _interior_entry_grace: float = 0.0
var _interior_spawn_target: Vector3 = Vector3.ZERO
var _interior_snap_pending: bool = false


func _ready() -> void:
	add_to_group("player")
	_original_parent = get_parent()
	floor_max_angle = deg_to_rad(52.0)
	floor_snap_length = 0.40
	if third_person_cam:
		third_person_cam.far = 4500.0
		third_person_cam.attributes = null
	if first_person_cam:
		first_person_cam.far = 4500.0
		first_person_cam.attributes = null
	Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)
	_apply_camera_mode()


func setup(
	builder: CampusBuilder,
	hud_ref: CampusHUD,
	vehicle_list: Array[Node],
	weather_ref: WeatherController = null,
	interior_ref: InteriorManager = null
) -> void:
	campus_builder = builder
	hud = hud_ref
	vehicles = vehicle_list
	weather_controller = weather_ref
	interior_manager = interior_ref
	if campus_builder:
		global_position = campus_builder.get_player_spawn()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: int = event.keycode
		if kc == KEY_ESCAPE:
			if garage_open:
				set_garage_open(false)
			elif map_open:
				_toggle_map()
			else:
				_toggle_menu()
			return
		if kc == KEY_M:
			if not menu_open and not garage_open:
				_toggle_map()
			return
		if kc == KEY_G:
			if not menu_open and not map_open:
				if interior_manager != null and not interior_manager.active_interior_id.is_empty():
					if hud:
						hud.show_toast("Exit building [E] to open Garage")
					return
				set_garage_open(not garage_open)
			return
		if menu_open or map_open or garage_open:
			return
		if kc == KEY_V:
			if is_driving and active_car != null and active_car.has_method("cycle_camera_mode"):
				var cam_label := str(active_car.call("cycle_camera_mode"))
				_sync_driver_first_person_head()
				if hud:
					hud.show_toast("Camera: %s" % cam_label, 1.5)
			elif not is_driving:
				is_first_person = not is_first_person
				_apply_camera_mode()
		elif kc == KEY_T and weather_controller:
			var mode_label := weather_controller.cycle_mode()
			if hud:
				hud.show_toast("Weather / Time: %s" % mode_label)
		elif kc == KEY_P:
			_take_4k_screenshot()
		elif kc == KEY_F:
			_try_toggle_vehicle()
		elif kc == KEY_E:
			_try_toggle_building()

	if menu_open or map_open or garage_open:
		return

	if event is InputEventMouseButton and event.pressed and not is_driving and spring_arm:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			spring_arm.spring_length = clampf(spring_arm.spring_length - 0.5, 2.2, 11.5)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			spring_arm.spring_length = clampf(spring_arm.spring_length + 0.5, 2.2, 11.5)

	if event is InputEventMouseMotion and Input.get_mouse_mode() == Input.MOUSE_MODE_CAPTURED:
		if not is_driving:
			_yaw -= event.relative.x * MOUSE_SENS
			_pitch = clampf(_pitch - event.relative.y * MOUSE_SENS, -1.25, 1.15)
			cam_pivot.rotation = Vector3(_pitch, _yaw, 0.0)


func _physics_process(delta: float) -> void:
	if menu_open or map_open or garage_open:
		return

	if is_driving and active_car:
		oxygen = minf(100.0, oxygen + delta * OXYGEN_REFILL_RATE)
		stamina = minf(100.0, stamina + delta * 18.0)
		health = minf(100.0, health + delta * 1.5)
		is_diving_underwater = false
		if _mounted_on_seat:
			_animate_riding_pose(delta)
		if campus_builder:
			campus_builder.update_grass_interactor(active_car.global_position)
		return

	var inside_interior := interior_manager != null and not interior_manager.active_interior_id.is_empty()
	if inside_interior:
		var int_root := interior_manager.get_active_interior_root()
		var root_y := int_root.global_position.y if int_root != null else interior_manager.get_interior_origin().y
		if _interior_entry_grace > 0.0:
			_interior_entry_grace -= delta
			velocity = Vector3.ZERO
			if _interior_entry_grace <= 0.0 and _interior_snap_pending:
				_interior_snap_pending = false
				_snap_to_interior_floor(_interior_spawn_target, root_y)
			return
		# Void fall safety catch: never fall below interior floor
		if global_position.y < root_y - 3.0:
			_snap_to_interior_floor(_interior_spawn_target, root_y)
			velocity = Vector3.ZERO
			return

	_update_nearest_vehicle()
	if interior_manager and not is_driving:
		nearest_door = interior_manager.check_door_proximity(global_position)
	else:
		nearest_door = {}

	var input_vec := Vector2.ZERO
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		input_vec.y -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		input_vec.y += 1.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		input_vec.x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		input_vec.x += 1.0

	var move_dir := Vector3.ZERO
	var is_sprinting := Input.is_key_pressed(KEY_SHIFT)
	if input_vec.length_squared() > 0.001:
		input_vec = input_vec.normalized()
		var yaw_basis := Basis(Vector3.UP, _yaw)
		move_dir = (yaw_basis * Vector3(input_vec.x, 0.0, input_vec.y)).normalized()

	# Check VIT Lake / Pool swimming state (only outdoors)
	var water_info := {}
	if campus_builder and (interior_manager == null or interior_manager.active_interior_id.is_empty()):
		water_info = campus_builder.is_point_in_water(global_position.x, global_position.z)

	if bool(water_info.get("in_water", false)) and global_position.y <= float(water_info.get("surface_y", 1.05)) + 0.15:
		is_swimming = true
		water_zone_name = str(water_info.get("name", "VIT Lake"))
		var want_sprint := is_sprinting and stamina > 4.0
		if want_sprint and move_dir.length_squared() > 0.01:
			stamina = maxf(0.0, stamina - delta * 14.0)
		else:
			stamina = minf(100.0, stamina + delta * 16.0)
		_step_swimming_physics(delta, move_dir, want_sprint, water_info)
		if campus_builder:
			campus_builder.update_grass_interactor(global_position)
		return
	else:
		if is_swimming:
			# Cleanly restore upright stance upon exiting water
			if body_mesh:
				body_mesh.rotation.x = 0.0
				body_mesh.rotation.z = 0.0
				body_mesh.position = Vector3.ZERO
			if head_pivot:
				head_pivot.rotation = Vector3.ZERO
			if cam_pivot:
				cam_pivot.position.y = 1.56
			_reset_standing_pose()
		is_swimming = false
		is_diving_underwater = false
		water_zone_name = ""
		oxygen = minf(100.0, oxygen + delta * OXYGEN_REFILL_RATE)
		health = minf(100.0, health + delta * 1.5)

	if not is_on_floor():
		velocity.y -= GRAVITY * delta
	elif Input.is_key_pressed(KEY_SPACE):
		velocity.y = JUMP_VELOCITY

	var active_sprint := is_sprinting and move_dir.length_squared() > 0.01 and stamina > 4.0
	if active_sprint:
		stamina = maxf(0.0, stamina - delta * 16.0)
	else:
		stamina = minf(100.0, stamina + delta * 18.0)

	var target_speed := SPRINT_SPEED if active_sprint else WALK_SPEED
	var horiz := move_dir * target_speed
	velocity.x = lerpf(velocity.x, horiz.x, clampf(delta * 14.0, 0.0, 1.0))
	velocity.z = lerpf(velocity.z, horiz.z, clampf(delta * 14.0, 0.0, 1.0))

	if move_dir.length_squared() > 0.01 and not is_first_person and body_mesh:
		var target_angle := atan2(-move_dir.x, -move_dir.z)
		body_mesh.rotation.y = lerp_angle(body_mesh.rotation.y, target_angle, clampf(delta * 12.0, 0.0, 1.0))

	var was_on_floor := is_on_floor()
	var prev_pos := global_position
	move_and_slide()

	if was_on_floor and move_dir.length_squared() > 0.01 and is_on_wall():
		var horiz_moved := Vector2(global_position.x - prev_pos.x, global_position.z - prev_pos.z).length()
		if horiz_moved < target_speed * delta * 0.35:
			var saved := global_position
			global_position.y += STEP_HEIGHT
			var step_test := move_and_collide(move_dir * (target_speed * delta + 0.12))
			if step_test == null:
				move_and_collide(Vector3.DOWN * STEP_HEIGHT)
			else:
				global_position = saved

	_animate_character(delta, Vector2(velocity.x, velocity.z).length(), is_sprinting)

	if campus_builder:
		campus_builder.update_grass_interactor(global_position)


func _step_swimming_physics(delta: float, move_dir: Vector3, is_sprinting: bool, water_info: Dictionary) -> void:
	var surf_y := float(water_info.get("surface_y", 1.05))
	var bed_y := float(water_info.get("bed_y", 0.14))
	var spd := (SWIM_SPEED * 1.48) if is_sprinting else SWIM_SPEED
	var water_accel := 14.0
	var water_drag := 3.2

	var diving := Input.is_key_pressed(KEY_C) or Input.is_key_pressed(KEY_CTRL)
	var ascending := Input.is_key_pressed(KEY_SPACE)
	var underwater_now := global_position.y < (surf_y - 0.55)
	is_diving_underwater = underwater_now or diving

	# Oxygen (O2) depletion over 45s while submerged, rapid refill at surface
	var cam := get_viewport().get_camera_3d()
	var head_submerged := underwater_now or (cam != null and cam.global_position.y < surf_y - 0.02)
	if head_submerged:
		oxygen = maxf(0.0, oxygen - delta * (100.0 / OXYGEN_DURATION))
		if oxygen <= 0.0:
			health = maxf(0.0, health - delta * 6.5)
			if health <= 0.0:
				health = 100.0
				oxygen = 100.0
				global_position = Vector3(300.0, 1.55, -56.0)
				velocity = Vector3.ZERO
				is_swimming = false
				is_diving_underwater = false
				if hud:
					hud.show_toast("Out of Oxygen! Rescued to VIT Lake Dock")
				return
	else:
		oxygen = minf(100.0, oxygen + delta * OXYGEN_REFILL_RATE)
		health = minf(100.0, health + delta * 1.5)

	if move_dir.length_squared() > 0.001:
		velocity.x = lerpf(velocity.x, move_dir.x * spd, clampf(delta * water_accel, 0.0, 1.0))
		velocity.z = lerpf(velocity.z, move_dir.z * spd, clampf(delta * water_accel, 0.0, 1.0))
	else:
		velocity.x = lerpf(velocity.x, 0.0, clampf(delta * water_drag, 0.0, 1.0))
		velocity.z = lerpf(velocity.z, 0.0, clampf(delta * water_drag, 0.0, 1.0))

	if ascending:
		var near_shallow_shore := (is_on_wall() or is_on_floor() or (surf_y - bed_y) < 1.1) and global_position.y >= surf_y - 0.65
		if near_shallow_shore:
			velocity.y = 6.4
		else:
			velocity.y = lerpf(velocity.y, 5.2, clampf(delta * 7.5, 0.0, 1.0))
	elif diving:
		velocity.y = lerpf(velocity.y, -4.5, clampf(delta * 7.0, 0.0, 1.0))
	elif underwater_now:
		# Neutral depth hold underwater, or follow camera pitch smoothly while swimming in 3D
		var pitch_vy := 0.08
		if move_dir.length_squared() > 0.001:
			pitch_vy = clampf(sin(_pitch) * spd * 0.72, -3.5, 3.5)
		velocity.y = lerpf(velocity.y, pitch_vy, clampf(delta * 6.0, 0.0, 1.0))
	else:
		# Natural horizontal float keeping swimmer's back/shoulders right at water_y - 0.15m
		var float_target := surf_y - 0.15
		var err := float_target - global_position.y
		velocity.y = lerpf(velocity.y, clampf(err * 5.5, -2.6, 4.6), clampf(delta * 6.5, 0.0, 1.0))

	if move_dir.length_squared() > 0.01 and not is_first_person and body_mesh:
		var target_angle := atan2(-move_dir.x, -move_dir.z)
		body_mesh.rotation.y = lerp_angle(body_mesh.rotation.y, target_angle, clampf(delta * 8.5, 0.0, 1.0))

	move_and_slide()
	# Allow full exploration down to dynamic 12m lakebed without passing through
	if global_position.y < bed_y + 0.12:
		global_position.y = bed_y + 0.12
		if velocity.y < 0.0:
			velocity.y = 0.0
	if global_position.y > surf_y + 0.45 and ascending and not is_on_floor():
		velocity.y = minf(velocity.y, 2.4)

	var hspd := Vector2(velocity.x, velocity.z).length()
	var is_moving := hspd > 0.35 or diving or (underwater_now and ascending)
	if cam_pivot:
		var target_cam_y := 0.74 if underwater_now else (0.92 if is_moving else 1.25)
		cam_pivot.position.y = lerpf(cam_pivot.position.y, target_cam_y, clampf(delta * 6.0, 0.0, 1.0))

	if body_mesh and body_mesh.visible:
		var blend := clampf(delta * 10.0, 0.0, 1.0)
		_kick_phase += delta * (10.2 if diving else 9.0)
		var kick := sin(_kick_phase)
		var kick_c := cos(_kick_phase)

		if is_moving:
			# 78-degree horizontal freestyle crawl posture, pitched smoothly -45 deg down when diving (-123 deg) or +30 deg up when ascending (-48 deg)
			var dive_pitch := -deg_to_rad(78.0)
			if diving:
				dive_pitch = -deg_to_rad(123.0)
			elif ascending and underwater_now:
				dive_pitch = -deg_to_rad(48.0)
			elif underwater_now:
				dive_pitch = clampf(-deg_to_rad(78.0) + _pitch * 0.65, -deg_to_rad(123.0), -deg_to_rad(42.0))

			_swim_phase = wrapf(_swim_phase + delta * (7.2 if is_sprinting else 5.2), 0.0, TAU)
			body_mesh.rotation.x = lerpf(body_mesh.rotation.x, dive_pitch, blend)
			body_mesh.position = body_mesh.position.lerp(Vector3(0.0, -0.18, 0.0), blend)

			# Subtle body roll (+/-12 deg) + lifted head to sight forward
			torso_pivot.rotation.x = lerpf(torso_pivot.rotation.x, 0.0, blend)
			torso_pivot.rotation.y = lerpf(torso_pivot.rotation.y, sin(_swim_phase) * deg_to_rad(12.0), blend)
			if head_pivot:
				head_pivot.rotation.x = lerpf(head_pivot.rotation.x, deg_to_rad(36.0), blend)

			# Alternating 360-deg forward crawl strokes sweeping overhead (-160 deg) -> underwater pull (+40 deg)
			var l_norm := fposmod(_swim_phase, TAU) / TAU
			var r_norm := fposmod(_swim_phase + PI, TAU) / TAU
			var l_ang := deg_to_rad(lerpf(-160.0, 40.0, l_norm * 2.0) if l_norm < 0.5 else lerpf(40.0, -160.0, (l_norm - 0.5) * 2.0))
			var r_ang := deg_to_rad(lerpf(-160.0, 40.0, r_norm * 2.0) if r_norm < 0.5 else lerpf(40.0, -160.0, (r_norm - 0.5) * 2.0))
			left_shoulder.rotation.x = -_swim_phase
			right_shoulder.rotation.x = -(_swim_phase + PI)
			left_shoulder.rotation.z = lerpf(left_shoulder.rotation.z, -0.14, blend)
			right_shoulder.rotation.z = lerpf(right_shoulder.rotation.z, 0.14, blend)
			left_elbow.rotation.x = clampf(0.42 + sin(l_ang) * 0.25, 0.1, 0.75)
			right_elbow.rotation.x = clampf(0.42 + sin(r_ang) * 0.25, 0.1, 0.75)

			# Fast alternating hip & knee flutter kicks
			left_hip.rotation.x = kick * 0.26
			right_hip.rotation.x = -kick * 0.26
			left_hip.rotation.z = lerpf(left_hip.rotation.z, 0.0, blend)
			right_hip.rotation.z = lerpf(right_hip.rotation.z, 0.0, blend)
			left_knee.rotation.x = -0.18 + kick_c * 0.20
			right_knee.rotation.x = -0.18 - kick_c * 0.20
		else:
			# Idle treading water (~18 deg pitch + vertical bobbing + sculling hands)
			_swim_phase += delta * 2.4
			var bob := sin(_swim_phase) * 0.06
			body_mesh.rotation.x = lerpf(body_mesh.rotation.x, -deg_to_rad(18.0), blend)
			body_mesh.position = body_mesh.position.lerp(Vector3(0.0, bob - 0.05, 0.0), blend)
			torso_pivot.rotation.x = lerpf(torso_pivot.rotation.x, 0.0, blend)
			torso_pivot.rotation.y = lerpf(torso_pivot.rotation.y, 0.0, blend)
			if head_pivot:
				head_pivot.rotation.x = lerpf(head_pivot.rotation.x, deg_to_rad(10.0), blend)

			var scull := sin(_swim_phase * 1.4)
			left_shoulder.rotation.x = lerpf(left_shoulder.rotation.x, 0.62 + scull * 0.22, blend)
			right_shoulder.rotation.x = lerpf(right_shoulder.rotation.x, 0.62 - scull * 0.22, blend)
			left_shoulder.rotation.z = lerpf(left_shoulder.rotation.z, -0.38 - scull * 0.18, blend)
			right_shoulder.rotation.z = lerpf(right_shoulder.rotation.z, 0.38 + scull * 0.18, blend)
			left_elbow.rotation.x = lerpf(left_elbow.rotation.x, 0.48, blend)
			right_elbow.rotation.x = lerpf(right_elbow.rotation.x, 0.48, blend)

			left_hip.rotation.x = lerpf(left_hip.rotation.x, 0.28 + kick * 0.22, blend)
			right_hip.rotation.x = lerpf(right_hip.rotation.x, 0.28 - kick * 0.22, blend)
			left_knee.rotation.x = lerpf(left_knee.rotation.x, -0.45 + kick_c * 0.22, blend)
			right_knee.rotation.x = lerpf(right_knee.rotation.x, -0.45 - kick_c * 0.22, blend)


func _animate_character(delta: float, horiz_speed: float, is_sprinting: bool) -> void:
	if body_mesh == null or not body_mesh.visible:
		return
	if not is_on_floor():
		torso_pivot.rotation.x = lerpf(torso_pivot.rotation.x, -0.08, clampf(delta * 10.0, 0.0, 1.0))
		left_hip.rotation.x = lerpf(left_hip.rotation.x, 0.35, clampf(delta * 10.0, 0.0, 1.0))
		right_hip.rotation.x = lerpf(right_hip.rotation.x, -0.22, clampf(delta * 10.0, 0.0, 1.0))
		left_knee.rotation.x = lerpf(left_knee.rotation.x, -0.55, clampf(delta * 10.0, 0.0, 1.0))
		right_knee.rotation.x = lerpf(right_knee.rotation.x, -0.35, clampf(delta * 10.0, 0.0, 1.0))
		left_shoulder.rotation.x = lerpf(left_shoulder.rotation.x, -0.45, clampf(delta * 10.0, 0.0, 1.0))
		right_shoulder.rotation.x = lerpf(right_shoulder.rotation.x, -0.45, clampf(delta * 10.0, 0.0, 1.0))
		return

	if horiz_speed > 0.35:
		var cycle_rate := 8.8 if is_sprinting else 6.2
		_walk_phase += delta * cycle_rate * clampf(horiz_speed / WALK_SPEED, 0.4, 1.8)
		var amp := 0.72 if is_sprinting else 0.48
		var s := sin(_walk_phase)
		var c := cos(_walk_phase)

		left_hip.rotation.x = s * amp
		right_hip.rotation.x = -s * amp
		left_knee.rotation.x = -maxf(0.0, -c) * amp * 1.15
		right_knee.rotation.x = -maxf(0.0, c) * amp * 1.15

		left_shoulder.rotation.x = -s * amp * 0.82
		right_shoulder.rotation.x = s * amp * 0.82
		left_elbow.rotation.x = 0.25 + maxf(0.0, s) * 0.45
		right_elbow.rotation.x = 0.25 + maxf(0.0, -s) * 0.45

		torso_pivot.rotation.x = -0.14 if is_sprinting else -0.04
		torso_pivot.rotation.y = s * 0.06
		body_mesh.position.y = absf(c) * (0.045 if is_sprinting else 0.025)
	else:
		_idle_phase += delta * 2.1
		var breath := sin(_idle_phase) * 0.025
		body_mesh.position.y = lerpf(body_mesh.position.y, 0.0, clampf(delta * 10.0, 0.0, 1.0))
		torso_pivot.rotation.x = lerpf(torso_pivot.rotation.x, breath * 0.5, clampf(delta * 8.0, 0.0, 1.0))
		torso_pivot.rotation.y = lerpf(torso_pivot.rotation.y, 0.0, clampf(delta * 8.0, 0.0, 1.0))
		left_hip.rotation.x = lerpf(left_hip.rotation.x, 0.0, clampf(delta * 10.0, 0.0, 1.0))
		right_hip.rotation.x = lerpf(right_hip.rotation.x, 0.0, clampf(delta * 10.0, 0.0, 1.0))
		left_knee.rotation.x = lerpf(left_knee.rotation.x, 0.0, clampf(delta * 10.0, 0.0, 1.0))
		right_knee.rotation.x = lerpf(right_knee.rotation.x, 0.0, clampf(delta * 10.0, 0.0, 1.0))
		left_shoulder.rotation.x = lerpf(left_shoulder.rotation.x, breath, clampf(delta * 8.0, 0.0, 1.0))
		right_shoulder.rotation.x = lerpf(right_shoulder.rotation.x, -breath, clampf(delta * 8.0, 0.0, 1.0))
		left_elbow.rotation.x = lerpf(left_elbow.rotation.x, 0.14, clampf(delta * 8.0, 0.0, 1.0))
		right_elbow.rotation.x = lerpf(right_elbow.rotation.x, 0.14, clampf(delta * 8.0, 0.0, 1.0))


func _update_nearest_vehicle() -> void:
	nearest_vehicle = null
	var best_d := ENTER_RANGE
	for v in vehicles:
		if not is_instance_valid(v):
			continue
		var d := global_position.distance_to(v.global_position)
		if d < best_d:
			best_d = d
			nearest_vehicle = v


func _animate_riding_pose(delta: float) -> void:
	if body_mesh == null or not body_mesh.visible or active_car == null:
		return
	var vid: String = str(active_car.get("vehicle_id"))
	var raw_steer = active_car.get("current_steer_rad")
	if raw_steer == null:
		raw_steer = active_car.get("steering")
	var steer_val: float = float(raw_steer) if raw_steer != null else 0.0
	var spd_kmh: float = active_car.get_speed_kmh() if active_car.has_method("get_speed_kmh") else 0.0
	var blend := clampf(delta * 14.0, 0.0, 1.0)

	var torso_lean := -0.40
	var hip_x := 1.04
	var hip_z := 0.20
	var knee_x := -1.35
	var shoulder_x := 0.84
	var shoulder_z := 0.14
	var elbow_x := 0.42

	if vid == "scooter":
		torso_lean = -0.18
		hip_x = 1.38
		hip_z = 0.08
		knee_x = -1.42
		shoulder_x = 0.72
		shoulder_z = 0.14
		elbow_x = 0.50
	elif vid == "bicycle":
		torso_lean = -0.36
		hip_x = 1.08
		hip_z = 0.14
		knee_x = -1.30
		shoulder_x = 0.82
		shoulder_z = 0.12
		elbow_x = 0.44
	elif vid == "boat":
		torso_lean = -0.08
		hip_x = 1.42
		hip_z = 0.06
		knee_x = -1.42
		shoulder_x = 0.78
		shoulder_z = 0.06
		elbow_x = 0.55
	elif vid == "laferrari_aperta":
		body_mesh.position = body_mesh.position.lerp(Vector3(0.0, -0.84, -0.02), blend)
		torso_lean = 0.21
		hip_x = 1.62
		hip_z = 0.08
		knee_x = -0.26
		shoulder_x = 0.88
		shoulder_z = -0.08
		elbow_x = 0.58

	var ped_l := 0.0
	var ped_r := 0.0
	if vid == "bicycle":
		if spd_kmh > 0.8:
			_ride_pedal_phase += delta * (2.2 + spd_kmh * 0.38)
		var crank := sin(_ride_pedal_phase) * (0.34 if spd_kmh > 0.8 else 0.12)
		ped_l = crank
		ped_r = -crank

	torso_pivot.rotation.x = lerpf(torso_pivot.rotation.x, torso_lean, blend)
	torso_pivot.rotation.y = lerpf(torso_pivot.rotation.y, steer_val * (0.22 if vid == "laferrari_aperta" else 0.42), blend)
	if head_pivot and vid == "laferrari_aperta":
		head_pivot.rotation.y = lerpf(head_pivot.rotation.y, steer_val * 0.35, blend)
	var arm_steer_gain := -0.36 if vid == "laferrari_aperta" else 0.24
	left_shoulder.rotation.x = lerpf(left_shoulder.rotation.x, shoulder_x + steer_val * arm_steer_gain, blend)
	right_shoulder.rotation.x = lerpf(right_shoulder.rotation.x, shoulder_x - steer_val * arm_steer_gain, blend)
	left_shoulder.rotation.z = lerpf(left_shoulder.rotation.z, -shoulder_z, blend)
	right_shoulder.rotation.z = lerpf(right_shoulder.rotation.z, shoulder_z, blend)
	left_elbow.rotation.x = lerpf(left_elbow.rotation.x, elbow_x, blend)
	right_elbow.rotation.x = lerpf(right_elbow.rotation.x, elbow_x, blend)

	left_hip.rotation.x = lerpf(left_hip.rotation.x, hip_x + ped_l, blend)
	right_hip.rotation.x = lerpf(right_hip.rotation.x, hip_x + ped_r, blend)
	left_hip.rotation.z = lerpf(left_hip.rotation.z, -hip_z, blend)
	right_hip.rotation.z = lerpf(right_hip.rotation.z, hip_z, blend)
	left_knee.rotation.x = lerpf(left_knee.rotation.x, knee_x - ped_l * 1.15, blend)
	right_knee.rotation.x = lerpf(right_knee.rotation.x, knee_x - ped_r * 1.15, blend)


func _reset_standing_pose() -> void:
	if body_mesh:
		body_mesh.position = Vector3.ZERO
		body_mesh.rotation = Vector3.ZERO
	if head_pivot:
		head_pivot.rotation = Vector3.ZERO
	torso_pivot.rotation = Vector3.ZERO
	left_shoulder.rotation = Vector3.ZERO
	right_shoulder.rotation = Vector3.ZERO
	left_elbow.rotation = Vector3.ZERO
	right_elbow.rotation = Vector3.ZERO
	left_hip.rotation = Vector3.ZERO
	right_hip.rotation = Vector3.ZERO
	left_knee.rotation = Vector3.ZERO
	right_knee.rotation = Vector3.ZERO


func _try_toggle_vehicle() -> void:
	if interior_manager and not interior_manager.active_interior_id.is_empty():
		return
	if is_driving and active_car:
		if active_car.has_method("can_exit_safely") and not active_car.can_exit_safely():
			if hud:
				hud.show_toast("Descend near ground to exit Helicopter")
			return
		var exit_pos: Vector3 = active_car.get_exit_position()
		is_driving = false
		active_car.set_driver_active(false)
		if _mounted_on_seat and _original_parent != null and get_parent() != _original_parent:
			reparent(_original_parent, false)
		_mounted_on_seat = false
		rotation = Vector3.ZERO
		scale = Vector3.ONE
		if body_mesh:
			var bp := body_mesh.get_node_or_null("TorsoPivot/Backpack") as Node3D
			if bp:
				bp.visible = true
		if head_pivot:
			head_pivot.visible = true
		_reset_standing_pose()
		visible = true
		$CollisionShape3D.disabled = false
		global_position = exit_pos
		velocity = Vector3.ZERO
		active_car = null
		_apply_camera_mode()
		return

	if nearest_vehicle != null:
		active_car = nearest_vehicle
		is_driving = true
		is_swimming = false
		velocity = Vector3.ZERO
		$CollisionShape3D.disabled = true
		var rider_seat: Node3D = active_car.get_rider_seat() if active_car.has_method("get_rider_seat") else (active_car.get("rider_seat_node") as Node3D)
		if rider_seat != null:
			_mounted_on_seat = true
			visible = true
			if body_mesh:
				body_mesh.visible = true
				body_mesh.position = Vector3(0.0, -0.84, -0.02) if str(active_car.get("vehicle_id")) == "laferrari_aperta" else Vector3.ZERO
				body_mesh.rotation = Vector3.ZERO
				var bp := body_mesh.get_node_or_null("TorsoPivot/Backpack") as Node3D
				if bp:
					bp.visible = str(active_car.get("vehicle_id")) != "laferrari_aperta"
			reparent(rider_seat, false)
			position = Vector3.ZERO
			rotation = Vector3(0.0, PI, 0.0)
			_animate_riding_pose(0.5)
		else:
			_mounted_on_seat = false
			visible = false
		active_car.set_driver_active(true)
		_sync_driver_first_person_head()


func _sync_driver_first_person_head() -> void:
	if head_pivot == null:
		return
	var hide_head := is_driving and active_car != null and active_car.has_method("is_first_person_camera") and bool(active_car.call("is_first_person_camera"))
	head_pivot.visible = not hide_head


func _snap_to_interior_floor(base_pos: Vector3, fallback_root_y: float) -> void:
	var placed := base_pos
	var world := get_world_3d()
	if world and world.direct_space_state:
		var q := PhysicsRayQueryParameters3D.create(
			Vector3(base_pos.x, maxf(base_pos.y, fallback_root_y) + 2.2, base_pos.z),
			Vector3(base_pos.x, fallback_root_y - 4.0, base_pos.z)
		)
		q.collide_with_bodies = true
		q.collide_with_areas = false
		q.exclude = [get_rid()]
		var hit := world.direct_space_state.intersect_ray(q)
		if not hit.is_empty():
			var hit_y := float(hit["position"].y)
			if hit_y >= fallback_root_y - 0.5 and hit_y <= maxf(base_pos.y, fallback_root_y) + 1.2:
				placed.y = hit_y + 0.15
			else:
				placed.y = maxf(base_pos.y, fallback_root_y) + 0.15
		else:
			placed.y = maxf(base_pos.y, fallback_root_y) + 0.15
	global_position = placed
	velocity = Vector3.ZERO


func _try_toggle_building() -> void:
	if is_driving or nearest_door.is_empty() or interior_manager == null:
		return
	var res := interior_manager.execute_door_interaction(nearest_door, global_position)
	if not bool(res.get("ok", false)):
		return
	var mode := str(res.get("mode", "exterior"))
	var open_courtyard := bool(res.get("is_open_courtyard", false))
	if mode == "interior" or mode == "lift":
		var sp: Vector3 = res["spawn_pos"]
		var fallback_y := float(res.get("interior_root_y", sp.y))
		_interior_spawn_target = sp
		_interior_entry_grace = 0.15
		_interior_snap_pending = true
		_snap_to_interior_floor(sp, fallback_y)
	else:
		_interior_entry_grace = 0.0
		_interior_snap_pending = false
		global_position = res["spawn_pos"]
		velocity = Vector3.ZERO
	is_swimming = false
	if weather_controller:
		var inside := mode == "interior" or mode == "lift"
		weather_controller.set_indoors_mode(inside, open_courtyard)
	if hud:
		hud.show_toast(str(res.get("toast", "")))


func _apply_camera_mode() -> void:
	if third_person_cam == null or first_person_cam == null:
		return
	if is_first_person:
		first_person_cam.make_current()
		if body_mesh:
			body_mesh.visible = false
	else:
		third_person_cam.make_current()
		if body_mesh:
			body_mesh.visible = true


func _toggle_menu() -> void:
	menu_open = not menu_open
	if menu_open and map_open:
		map_open = false
		get_tree().paused = false
		if hud and hud.has_method("set_map_open"):
			hud.call("set_map_open", false)
	if menu_open and garage_open:
		garage_open = false
		if hud and hud.has_method("set_garage_open"):
			hud.call("set_garage_open", false)
	if menu_open or map_open or garage_open:
		Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	else:
		Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)
	if hud:
		hud.set_pause_menu_open(menu_open)


func _toggle_map() -> void:
	set_map_open(not map_open)


func set_map_open(open: bool) -> void:
	map_open = open
	if map_open and garage_open:
		garage_open = false
		if hud and hud.has_method("set_garage_open"):
			hud.call("set_garage_open", false)
	get_tree().paused = map_open
	if map_open or menu_open or garage_open:
		Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	else:
		Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)
	if hud and hud.has_method("set_map_open"):
		hud.call("set_map_open", map_open)


func set_garage_open(open: bool) -> void:
	garage_open = open
	if garage_open or menu_open or map_open:
		Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	else:
		Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)
	if hud and hud.has_method("set_garage_open"):
		hud.call("set_garage_open", garage_open)


func teleport_to(pos: Vector3) -> void:
	if interior_manager and not interior_manager.active_interior_id.is_empty():
		interior_manager.force_exit_to_exterior()
		if weather_controller:
			weather_controller.set_indoors_mode(false)
	if is_driving and active_car:
		active_car.global_position = pos + Vector3(0.0, 1.0, 0.0)
		active_car.linear_velocity = Vector3.ZERO
		active_car.angular_velocity = Vector3.ZERO
	else:
		global_position = pos + Vector3(0.0, 1.2, 0.0)
		velocity = Vector3.ZERO
	if menu_open:
		_toggle_menu()


func _take_4k_screenshot() -> void:
	var was_hud := hud != null and hud.visible
	if hud:
		hud.visible = false
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	DirAccess.make_dir_recursive_absolute("user://screenshots")
	var ts := Time.get_datetime_string_from_system().replace(":", "-")
	var out_path := "user://screenshots/VIT_4K_%s.png" % ts
	img.save_png(out_path)
	if hud:
		hud.visible = was_hud
		hud.show_toast("4K Photo saved: %s" % ProjectSettings.globalize_path(out_path))
