extends Node3D
class_name AutoDoor

## Proximity-animated hinged interior door that swings open smoothly when the player approaches
## and disables its leaf collider while opening/open so rooms can be entered cleanly.

const OPEN_RADIUS := 2.5
const CLOSE_RADIUS := 3.8
const OPEN_ANGLE_DEG := 95.0
const OPEN_DURATION := 0.45
const VERTICAL_FLOOR_TOLERANCE := 2.35

var swing_sign: float = 1.0
var door_label: String = ""

var _closed_rot_y: float = 0.0
var _is_open: bool = false
var _tween: Tween = null
var _door_center_node: Node3D = null
var _leaf_body: StaticBody3D = null
var _leaf_collider: CollisionShape3D = null
var _sensor_area: Area3D = null
var _overlapping_player: Node3D = null


func setup_door(
	leaf_mesh: MeshInstance3D,
	leaf_size: Vector3,
	inward_swing_sign: float = 1.0,
	label: String = ""
) -> void:
	swing_sign = 1.0 if inward_swing_sign >= 0.0 else -1.0
	door_label = label
	_closed_rot_y = rotation.y

	# Track fixed center of the doorway on parent so swinging the leaf doesn't shift trigger distance
	_door_center_node = Node3D.new()
	_door_center_node.name = "DoorCenterMarker"
	var leaf_local_pos := leaf_mesh.position if (leaf_mesh != null and leaf_mesh.get_parent() == self) else Vector3(leaf_size.x * 0.5, leaf_size.y * 0.5, 0.0)
	var parent_node := get_parent() as Node3D
	if parent_node != null:
		_door_center_node.position = self.transform * leaf_local_pos
		parent_node.add_child(_door_center_node)
	else:
		_door_center_node.position = leaf_local_pos
		add_child(_door_center_node)

	# Dedicated collider attached to the swinging pivot (disabled automatically when open/opening)
	_leaf_body = StaticBody3D.new()
	_leaf_body.name = "DoorLeafBody"
	_leaf_body.collision_layer = 1
	_leaf_body.collision_mask = 0
	if leaf_mesh != null and leaf_mesh.get_parent() == self:
		_leaf_body.transform = leaf_mesh.transform
	else:
		_leaf_body.position = Vector3(leaf_size.x * 0.5, leaf_size.y * 0.5, 0.0)
	add_child(_leaf_body)

	_leaf_collider = CollisionShape3D.new()
	_leaf_collider.name = "DoorLeafShape"
	var box := BoxShape3D.new()
	box.size = Vector3(
		maxf(leaf_size.x, 0.25),
		maxf(leaf_size.y, 1.5),
		clampf(leaf_size.z, 0.06, 0.14)
	)
	_leaf_collider.shape = box
	_leaf_body.add_child(_leaf_collider)

	# Proximity Area3D sensor around the fixed doorway center (matches CLOSE_RADIUS)
	_sensor_area = Area3D.new()
	_sensor_area.name = "DoorSensorArea"
	_sensor_area.monitoring = true
	_sensor_area.monitorable = false
	_sensor_area.collision_layer = 0
	_sensor_area.collision_mask = 1
	var sensor_shape := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = CLOSE_RADIUS
	sensor_shape.shape = sphere
	_sensor_area.add_child(sensor_shape)
	_door_center_node.add_child(_sensor_area)

	_sensor_area.body_entered.connect(_on_sensor_body_entered)
	_sensor_area.body_exited.connect(_on_sensor_body_exited)
	set_physics_process(true)


func _on_sensor_body_entered(body: Node3D) -> void:
	if body != null and body.is_in_group("player"):
		_overlapping_player = body


func _on_sensor_body_exited(body: Node3D) -> void:
	if body == _overlapping_player:
		_overlapping_player = null


func _physics_process(_delta: float) -> void:
	if not is_visible_in_tree():
		return
	var player := _get_player()
	if player == null:
		return

	var center_pos := _get_door_center_world()
	var p_pos := player.global_position
	var dy := absf((p_pos.y + 0.9) - center_pos.y)
	if dy > VERTICAL_FLOOR_TOLERANCE:
		if _is_open:
			_close_door()
		return

	var horiz_dist := Vector2(p_pos.x - center_pos.x, p_pos.z - center_pos.z).length()
	if not _is_open and horiz_dist <= OPEN_RADIUS:
		_open_door()
	elif _is_open and horiz_dist >= CLOSE_RADIUS:
		_close_door()


func is_door_open() -> bool:
	return _is_open


func get_door_center_world() -> Vector3:
	return _get_door_center_world()


func force_set_open(open_state: bool, instant: bool = false) -> void:
	if open_state:
		_open_door(instant)
	else:
		_close_door(instant)


func _get_player() -> Node3D:
	if _overlapping_player != null and is_instance_valid(_overlapping_player):
		return _overlapping_player
	var tree := get_tree()
	if tree == null:
		return null
	return tree.get_first_node_in_group("player") as Node3D


func _get_door_center_world() -> Vector3:
	if _door_center_node != null and is_instance_valid(_door_center_node):
		return _door_center_node.global_position
	return global_position


func _open_door(instant: bool = false) -> void:
	if _is_open:
		return
	_is_open = true
	if _leaf_collider != null:
		_leaf_collider.disabled = true
	if _tween != null and _tween.is_running():
		_tween.kill()

	var target_y := _closed_rot_y + swing_sign * deg_to_rad(OPEN_ANGLE_DEG)
	if instant or not is_inside_tree():
		rotation.y = target_y
		return

	_tween = create_tween()
	_tween.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	_tween.tween_property(self, "rotation:y", target_y, OPEN_DURATION)


func _close_door(instant: bool = false) -> void:
	if not _is_open:
		return
	_is_open = false
	if _tween != null and _tween.is_running():
		_tween.kill()

	if instant or not is_inside_tree():
		rotation.y = _closed_rot_y
		if _leaf_collider != null:
			_leaf_collider.disabled = false
		return

	_tween = create_tween()
	_tween.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	_tween.tween_property(self, "rotation:y", _closed_rot_y, OPEN_DURATION)
	_tween.finished.connect(func() -> void:
		if not _is_open and _leaf_collider != null and is_instance_valid(_leaf_collider):
			# Do not trap the player inside a doorway leaf if they paused near threshold
			var p := _get_player()
			if p != null:
				var c := _get_door_center_world()
				if Vector2(p.global_position.x - c.x, p.global_position.z - c.z).length() < 1.1:
					return
			_leaf_collider.disabled = false
	)
