extends Node3D
class_name CampusNPCPopulation

const FLOOR_LAYER_MASK := 2
const OBSTACLE_LAYER_MASK := 1 | 4
const MAX_STEP_HEIGHT := 0.45
const OBSTACLE_PROBE_DIST := 1.2
const VEHICLE_AVOID_RADIUS := 6.0

var npcs: Array[Dictionary] = []
var vehicles_ref: Array[Node] = []

var _shared_meshes: Dictionary = {}
var _mat_skin: Array[StandardMaterial3D] = []
var _mat_hair: Array[StandardMaterial3D] = []
var _mat_shirt: Array[StandardMaterial3D] = []
var _mat_pants_jeans: StandardMaterial3D
var _mat_pants_navy: StandardMaterial3D
var _mat_guard_shirt: StandardMaterial3D
var _mat_pack: StandardMaterial3D
var _mat_shoe: StandardMaterial3D
var _mat_silver: StandardMaterial3D
var _ray_tick: int = 0


func _ready() -> void:
	_init_shared_resources()
	call_deferred("_populate_campus_npcs")


func set_vehicles_ref(v_list: Array[Node]) -> void:
	vehicles_ref = v_list


func _make_mat(col: Color, metallic: float = 0.05, roughness: float = 0.72) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.metallic = metallic
	m.roughness = roughness
	return m


func _init_shared_resources() -> void:
	var torso := CylinderMesh.new()
	torso.top_radius = 0.145
	torso.bottom_radius = 0.12
	torso.height = 0.48
	torso.radial_segments = 10

	var head := SphereMesh.new()
	head.radius = 0.11
	head.height = 0.22
	head.radial_segments = 10
	head.rings = 6

	var arm := CylinderMesh.new()
	arm.top_radius = 0.042
	arm.bottom_radius = 0.032
	arm.height = 0.46
	arm.radial_segments = 8

	var leg := CylinderMesh.new()
	leg.top_radius = 0.058
	leg.bottom_radius = 0.04
	leg.height = 0.78
	leg.radial_segments = 8

	var pack := BoxMesh.new()
	pack.size = Vector3(0.24, 0.32, 0.13)

	var cap_crown := CylinderMesh.new()
	cap_crown.top_radius = 0.115
	cap_crown.bottom_radius = 0.12
	cap_crown.height = 0.075
	cap_crown.radial_segments = 10

	var cap_visor := BoxMesh.new()
	cap_visor.size = Vector3(0.16, 0.018, 0.09)

	var badge := BoxMesh.new()
	badge.size = Vector3(0.055, 0.055, 0.014)

	_shared_meshes = {
		"torso": torso,
		"head": head,
		"arm": arm,
		"leg": leg,
		"pack": pack,
		"cap_crown": cap_crown,
		"cap_visor": cap_visor,
		"badge": badge,
	}

	for c in [Color(0.91, 0.74, 0.62), Color(0.85, 0.66, 0.53), Color(0.77, 0.55, 0.40), Color(0.66, 0.44, 0.31)]:
		_mat_skin.append(_make_mat(c, 0.0, 0.58))
	for c in [Color(0.10, 0.07, 0.05), Color(0.18, 0.11, 0.08), Color(0.26, 0.16, 0.10), Color(0.08, 0.10, 0.14)]:
		_mat_hair.append(_make_mat(c, 0.05, 0.68))
	for c in [
		Color(0.15, 0.39, 0.92),
		Color(0.86, 0.15, 0.15),
		Color(0.04, 0.58, 0.41),
		Color(0.48, 0.23, 0.92),
		Color(0.92, 0.35, 0.05),
		Color(0.06, 0.58, 0.53),
		Color(0.85, 0.16, 0.46),
		Color(0.95, 0.62, 0.05),
	]:
		_mat_shirt.append(_make_mat(c, 0.05, 0.72))

	_mat_pants_jeans = _make_mat(Color(0.12, 0.18, 0.28), 0.04, 0.78)
	_mat_pants_navy = _make_mat(Color(0.09, 0.14, 0.24), 0.05, 0.72)
	_mat_guard_shirt = _make_mat(Color(0.62, 0.78, 0.92), 0.05, 0.62)
	_mat_pack = _make_mat(Color(0.20, 0.25, 0.33), 0.05, 0.75)
	_mat_shoe = _make_mat(Color(0.11, 0.13, 0.18), 0.1, 0.55)
	_mat_silver = _make_mat(Color(0.88, 0.90, 0.94), 0.85, 0.25)


func _build_npc_node(role: String, seed_id: int) -> Dictionary:
	var root := Node3D.new()
	root.name = "%s_%d" % [role, seed_id]

	var is_guard := role == "security"
	var skin_mat := _mat_skin[seed_id % _mat_skin.size()]
	var hair_mat := _mat_hair[(seed_id * 3) % _mat_hair.size()]
	var shirt_mat := _mat_guard_shirt if is_guard else _mat_shirt[(seed_id * 5) % _mat_shirt.size()]
	var pants_mat := _mat_pants_navy if is_guard else _mat_pants_jeans

	var torso := MeshInstance3D.new()
	torso.mesh = _shared_meshes["torso"]
	torso.material_override = shirt_mat
	torso.position = Vector3(0.0, 1.15, 0.0)
	root.add_child(torso)

	if is_guard:
		var badge := MeshInstance3D.new()
		badge.mesh = _shared_meshes["badge"]
		badge.material_override = _mat_silver
		badge.position = Vector3(0.08, 0.1, -0.14)
		torso.add_child(badge)
	elif seed_id % 3 != 0:
		var pack := MeshInstance3D.new()
		pack.mesh = _shared_meshes["pack"]
		pack.material_override = _mat_pack
		pack.position = Vector3(0.0, 0.02, 0.15)
		torso.add_child(pack)

	var head := MeshInstance3D.new()
	head.mesh = _shared_meshes["head"]
	head.material_override = skin_mat
	head.position = Vector3(0.0, 1.54, 0.0)
	root.add_child(head)

	var hair := MeshInstance3D.new()
	hair.mesh = _shared_meshes["head"]
	hair.material_override = hair_mat
	hair.scale = Vector3(1.04, 0.82, 1.04)
	hair.position = Vector3(0.0, 0.04, 0.02)
	head.add_child(hair)

	if is_guard:
		var cap := MeshInstance3D.new()
		cap.mesh = _shared_meshes["cap_crown"]
		cap.material_override = _mat_pants_navy
		cap.position = Vector3(0.0, 0.11, 0.0)
		var visor := MeshInstance3D.new()
		visor.mesh = _shared_meshes["cap_visor"]
		visor.material_override = _mat_shoe
		visor.position = Vector3(0.0, -0.02, -0.1)
		cap.add_child(visor)
		head.add_child(cap)

	var arm_l := Node3D.new()
	arm_l.position = Vector3(-0.19, 1.36, 0.0)
	var arm_l_m := MeshInstance3D.new()
	arm_l_m.mesh = _shared_meshes["arm"]
	arm_l_m.material_override = shirt_mat
	arm_l_m.position = Vector3(0.0, -0.22, 0.0)
	arm_l.add_child(arm_l_m)
	root.add_child(arm_l)

	var arm_r := Node3D.new()
	arm_r.position = Vector3(0.19, 1.36, 0.0)
	var arm_r_m := MeshInstance3D.new()
	arm_r_m.mesh = _shared_meshes["arm"]
	arm_r_m.material_override = shirt_mat
	arm_r_m.position = Vector3(0.0, -0.22, 0.0)
	arm_r.add_child(arm_r_m)
	root.add_child(arm_r)

	var leg_l := Node3D.new()
	leg_l.position = Vector3(-0.085, 0.84, 0.0)
	var leg_l_m := MeshInstance3D.new()
	leg_l_m.mesh = _shared_meshes["leg"]
	leg_l_m.material_override = pants_mat
	leg_l_m.position = Vector3(0.0, -0.40, 0.0)
	leg_l.add_child(leg_l_m)
	root.add_child(leg_l)

	var leg_r := Node3D.new()
	leg_r.position = Vector3(0.085, 0.84, 0.0)
	var leg_r_m := MeshInstance3D.new()
	leg_r_m.mesh = _shared_meshes["leg"]
	leg_r_m.material_override = pants_mat
	leg_r_m.position = Vector3(0.0, -0.40, 0.0)
	leg_r.add_child(leg_r_m)
	root.add_child(leg_r)

	add_child(root)
	return {
		"node": root,
		"torso": torso,
		"head": head,
		"arm_l": arm_l,
		"arm_r": arm_r,
		"leg_l": leg_l,
		"leg_r": leg_r,
		"role": role,
		"phase": float(seed_id) * 1.17,
		"stall_timer": 0.0,
		"reverse_dir": 1,
		"steer_timer": 0.0,
		"steer_side": 1.0,
	}


func _add_patrol(role: String, wps: Array, speed: float, seed_id: int) -> void:
	var rec := _build_npc_node(role, seed_id)
	var p0: Vector2 = wps[0]
	var ground := _sample_walkway_y(p0.x, p0.y, 0.0, true)
	var spawn_y := float(ground["y"]) if bool(ground["ok"]) else 0.0
	rec["node"].position = Vector3(p0.x, spawn_y, p0.y)
	rec["mode"] = "patrol"
	rec["waypoints"] = wps
	rec["wp_idx"] = 1 % wps.size()
	rec["speed"] = speed
	npcs.append(rec)


func _add_cluster(cx: float, cz: float, roles: Array, seed_base: int) -> void:
	for i in range(roles.size()):
		var ang := (float(i) / float(roles.size())) * TAU + float(seed_base) * 0.3
		var rad := 0.92 + float(i % 2) * 0.22
		var gx := cx + cos(ang) * rad
		var gz := cz + sin(ang) * rad
		var rec := _build_npc_node(str(roles[i]), seed_base + i)
		var ground := _sample_walkway_y(gx, gz, 0.0, true)
		var spawn_y := float(ground["y"]) if bool(ground["ok"]) else 0.0
		rec["node"].position = Vector3(gx, spawn_y, gz)
		var yaw := atan2(-(cx - gx), -(cz - gz))
		rec["node"].rotation.y = yaw
		rec["base_yaw"] = yaw
		rec["mode"] = "group"
		npcs.append(rec)


func _add_guard_post(x: float, z: float, yaw: float, seed_id: int) -> void:
	var rec := _build_npc_node("security", seed_id)
	var ground := _sample_walkway_y(x, z, 0.0, true)
	var spawn_y := float(ground["y"]) if bool(ground["ok"]) else 0.0
	rec["node"].position = Vector3(x, spawn_y, z)
	rec["node"].rotation.y = yaw
	rec["base_yaw"] = yaw
	rec["mode"] = "guard"
	npcs.append(rec)


func _sample_walkway_y(x: float, z: float, cur_y: float, is_spawn: bool = false) -> Dictionary:
	var world := get_world_3d()
	if world == null:
		return {"ok": true, "y": 0.0}
	var space := world.direct_space_state
	if space == null:
		return {"ok": true, "y": 0.0}

	# Cast strictly against ground / road / sidewalk / stair layers (Layer 2), never building roofs!
	var ray_top := 2.4 if is_spawn else clampf(cur_y + 1.05, -8.0, 2.2)
	var ray_bot := -8.5 if is_spawn else maxf(cur_y - 2.2, -9.0)
	var q := PhysicsRayQueryParameters3D.create(Vector3(x, ray_top, z), Vector3(x, ray_bot, z))
	q.collide_with_bodies = true
	q.collide_with_areas = false
	q.collision_mask = FLOOR_LAYER_MASK
	var hit := space.intersect_ray(q)
	if hit.is_empty():
		return {"ok": false, "y": cur_y}

	var normal: Vector3 = hit.get("normal", Vector3.UP)
	if normal.y < 0.62:
		return {"ok": false, "y": cur_y}

	var hit_y := float(hit["position"].y)
	# Never climb onto building roofs, awnings, or vehicle tops (> 1.15m above world ground)
	if hit_y > 1.15:
		return {"ok": false, "y": cur_y}
	if not is_spawn and absf(hit_y - cur_y) > MAX_STEP_HEIGHT:
		return {"ok": false, "y": cur_y}
	return {"ok": true, "y": hit_y}


func _is_asphalt_road_lane(x: float, z: float) -> bool:
	# Dedicated subway pedestrian sidewalks are safe even inside X corridors
	if x >= -61.1 and x <= -58.6 and z <= -222.0 and z >= -280.0:
		return false
	if x >= 953.45 and x <= 956.15 and z <= -224.0 and z >= -282.0:
		return false

	# Main Gate Entry Road (x in [-6.8..6.8], z in [24..58], excluding zebra crossing 26..29)
	if x > -6.8 and x < 6.8 and z > 24.0 and z < 58.0 and not (z >= 26.0 and z <= 29.0):
		return true
	# King Road (z in [-16.6..-7.4], x in [-64..250])
	if z > -16.6 and z < -7.4 and x > -64.0 and x < 250.0:
		return true
	# Fleming Road (z in [-89.6..-82.4], x in [-64..204])
	if z > -89.6 and z < -82.4 and x > -64.0 and x < 204.0:
		return true
	# Library West & Khorana Ave (x=60..68, 120..128, z in [-86..-12])
	if z > -84.0 and z < -12.0 and ((x > 60.2 and x < 67.8) or (x > 120.2 and x < 127.8)):
		return true
	# Chandra Ave vehicle lanes (x in [-67.8..-61.4], z in [-280..40])
	if x > -67.8 and x < -61.4 and z > -280.0 and z < 40.0:
		return true
	# Naipaul Ave (x in [246.2..253.8], z in [-226..40])
	if x > 246.2 and x < 253.8 and z > -226.0 and z < 40.0:
		return true
	# Jimmy Carter Road (z in [-229.2..-222.8], x in [405..945])
	if z > -229.2 and z < -222.8 and x > 405.0 and x < 945.0:
		return true
	# Hostel North Loop (z in [-216.8..-211.2], x in [437..597])
	if z > -216.8 and z < -211.2 and x > 437.0 and x < 597.0:
		return true
	# MH K-L-M-P Breezeway Road (z in [-295.2..-288.8], x in [480..950])
	if z > -295.2 and z < -288.8 and x > 480.0 and x < 950.0:
		return true
	# S1 Vehicle carriageway (x in [943.8..953.1], z in [-465..-40])
	if x > 943.8 and x < 953.1 and z > -465.0 and z < -40.0:
		return true
	return false


func _probe_forward_blocked(pos: Vector3, dir: Vector3, probe_dist: float) -> bool:
	var world := get_world_3d()
	if world == null:
		return false
	var space := world.direct_space_state
	if space == null:
		return false

	for h_off in [0.95, 1.45]:
		var from := pos + Vector3(0.0, h_off, 0.0)
		var to := from + dir * probe_dist
		var q := PhysicsRayQueryParameters3D.create(from, to)
		q.collide_with_bodies = true
		q.collide_with_areas = false
		q.collision_mask = OBSTACLE_LAYER_MASK
		var hit := space.intersect_ray(q)
		if not hit.is_empty():
			return true

	# Also verify the terrain/walkway ahead doesn't have an abrupt ledge/wall step (> 0.45m) or enter asphalt
	var ahead_pos := pos + dir * minf(probe_dist, 0.9)
	var step_chk := _sample_walkway_y(ahead_pos.x, ahead_pos.z, pos.y, false)
	if not bool(step_chk["ok"]):
		return true
	if _is_asphalt_road_lane(ahead_pos.x, ahead_pos.z):
		return true
	return false


func _get_vehicle_avoidance_vector(pos: Vector3) -> Dictionary:
	var nearest_dist := VEHICLE_AVOID_RADIUS
	var push_dir := Vector3.ZERO
	var must_pause := false

	for v in vehicles_ref:
		if not is_instance_valid(v):
			continue
		var v3 := v as Node3D
		if v3 == null:
			continue
		if absf(v3.global_position.y - pos.y) > 2.4:
			continue
		var diff: Vector3 = pos - v3.global_position
		diff.y = 0.0
		var d: float = diff.length()
		if d < VEHICLE_AVOID_RADIUS and d > 0.05:
			var v_spd := 0.0
			if v.has_method("get_speed_kmh"):
				v_spd = float(v.get_speed_kmh())
			var moving_or_driven := v_spd > 1.2 or bool(v.get("driver_active"))
			if moving_or_driven or d < 3.0:
				if d < nearest_dist:
					nearest_dist = d
					push_dir = diff / d
				if d < 4.5 and moving_or_driven:
					must_pause = true

	return {
		"active": nearest_dist < VEHICLE_AVOID_RADIUS,
		"pause": must_pause,
		"away": push_dir,
	}


func _populate_campus_npcs() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame
	var s := 1

	# 1. Strict Sidewalks, Brick Walkways, Plazas & Tunnel Pedestrian Paths (zero road lanes or inside buildings!)
	var patrol_routes := [
		# Main Gate West & East Brick Sidewalks (outside [-7..7] entry road)
		{"r": "student", "spd": 1.55, "w": [Vector2(-8.6, 44.0), Vector2(-8.6, 15.0)]},
		{"r": "student", "spd": 1.48, "w": [Vector2(8.6, 15.0), Vector2(8.6, 44.0)]},
		# King Road South Sidewalk segments (West MGR, East MGR, SMV, Foodys)
		{"r": "student", "spd": 1.50, "w": [Vector2(-56.0, -5.2), Vector2(-24.0, -5.2)]},
		{"r": "student", "spd": 1.52, "w": [Vector2(24.0, -5.2), Vector2(56.0, -5.2)]},
		{"r": "student", "spd": 1.58, "w": [Vector2(129.0, -5.2), Vector2(155.0, -5.2)]},
		{"r": "student", "spd": 1.46, "w": [Vector2(173.0, -5.2), Vector2(242.0, -5.2)]},
		# Library Forecourt & Fleming South Sidewalk (strictly clear of King Rd & Fleming Rd)
		{"r": "student", "spd": 1.44, "w": [Vector2(70.0, -19.5), Vector2(118.0, -19.5), Vector2(118.0, -25.0), Vector2(70.0, -25.0)]},
		{"r": "student", "spd": 1.40, "w": [Vector2(70.0, -80.5), Vector2(118.0, -80.5)]},
		# Woodys South Sidewalk & Amartya Sen Ave Covered Walkway Shed
		{"r": "student", "spd": 1.50, "w": [Vector2(152.0, -91.5), Vector2(193.0, -91.5)]},
		{"r": "student", "spd": 1.56, "w": [Vector2(199.1, -98.0), Vector2(199.1, -212.0)]},
		# Foodys & Greenos Courtyard Plaza (West of Naipaul Ave)
		{"r": "student", "spd": 1.48, "w": [Vector2(226.0, -22.0), Vector2(242.0, -22.0), Vector2(242.0, -64.0), Vector2(226.0, -64.0)]},
		# Technology Tower Outer Perimeter Walkways (West, South, East, North)
		{"r": "student", "spd": 1.55, "w": [Vector2(280.0, -139.0), Vector2(403.0, -139.0)]},
		{"r": "student", "spd": 1.50, "w": [Vector2(257.2, -142.0), Vector2(257.2, -196.0), Vector2(325.0, -196.0)]},
		{"r": "student", "spd": 1.52, "w": [Vector2(351.0, -197.2), Vector2(405.0, -197.2), Vector2(405.0, -142.0)]},
		# Jimmy Carter Road North Median Walkway Sheds & Women's Sports Walkway
		{"r": "student", "spd": 1.46, "w": [Vector2(444.0, -218.7), Vector2(470.0, -218.7)]},
		{"r": "student", "spd": 1.48, "w": [Vector2(525.0, -218.7), Vector2(549.0, -218.7)]},
		{"r": "student", "spd": 1.45, "w": [Vector2(599.0, -218.7), Vector2(624.0, -218.7)]},
		{"r": "student", "spd": 1.50, "w": [Vector2(726.0, -218.7), Vector2(753.0, -218.7)]},
		{"r": "student", "spd": 1.52, "w": [Vector2(822.0, -220.4), Vector2(873.0, -220.4)]},
		{"r": "student", "spd": 1.46, "w": [Vector2(448.0, -170.8), Vector2(516.0, -170.8)]},
		# SJT Plaza & Domino's/Nescafe Plaza
		{"r": "student", "spd": 1.48, "w": [Vector2(774.0, -207.0), Vector2(798.0, -207.0)]},
		{"r": "student", "spd": 1.54, "w": [Vector2(800.0, -152.0), Vector2(824.0, -152.0), Vector2(824.0, -162.0), Vector2(800.0, -162.0)]},
		# Boys Hostels Plazas & Sidewalks (One Food World, Enzo Forecourt, MH K-L-M-P Breezeway, Chillout Plaza)
		{"r": "student", "spd": 1.48, "w": [Vector2(18.0, -326.0), Vector2(36.0, -326.0), Vector2(36.0, -338.0), Vector2(18.0, -338.0)]},
		{"r": "student", "spd": 1.50, "w": [Vector2(279.0, -346.0), Vector2(284.0, -362.0)]},
		{"r": "student", "spd": 1.46, "w": [Vector2(54.0, -376.0), Vector2(124.0, -376.0)]},
		{"r": "student", "spd": 1.48, "w": [Vector2(252.0, -376.0), Vector2(336.0, -376.0)]},
		{"r": "student", "spd": 1.52, "w": [Vector2(610.0, -286.8), Vector2(730.0, -286.8), Vector2(820.0, -286.8)]},
		{"r": "student", "spd": 1.45, "w": [Vector2(890.0, -303.0), Vector2(906.0, -303.0), Vector2(906.0, -313.0), Vector2(890.0, -313.0)]},
		# Dedicated Subway Pedestrian Walkways (Chandra Walkway & S1 Tin-Box Stair Walkway)
		{"r": "student", "spd": 1.58, "w": [Vector2(-59.85, -226.0), Vector2(-59.85, -276.0)]},
		{"r": "student", "spd": 1.56, "w": [Vector2(954.8, -229.0), Vector2(954.8, -245.0), Vector2(954.8, -262.0), Vector2(954.8, -277.0)]},
		# KC Ground Joggers (strictly on KC Lawn perimeter)
		{"r": "student", "spd": 2.85, "w": [Vector2(22.0, -150.0), Vector2(52.0, -150.0), Vector2(52.0, -174.0), Vector2(22.0, -174.0)]},
	]
	for pr in patrol_routes:
		_add_patrol(str(pr["r"]), pr["w"], float(pr["spd"]), s)
		s += 1

	# 2. Chatting Student Plaza Clusters (facing each other naturally inside plazas/lawns)
	_add_cluster(-12.5, 36.0, ["student", "student", "student"], s); s += 3 # Main Gate West Plaza
	_add_cluster(12.5, 36.0, ["student", "student", "student"], s); s += 3 # Main Gate East Plaza
	_add_cluster(76.0, -22.0, ["student", "student", "student"], s); s += 3 # Library Lawn
	_add_cluster(234.0, -32.0, ["student", "student", "student", "student"], s); s += 4 # Foodys Courtyard
	_add_cluster(36.0, -162.0, ["student", "student", "student"], s); s += 3 # KC Lawn
	_add_cluster(338.0, -203.0, ["student", "student", "student"], s); s += 3 # TT North Forecourt
	_add_cluster(814.0, -154.0, ["student", "student", "student"], s); s += 3 # SJT Plaza
	_add_cluster(24.0, -334.0, ["student", "student", "student"], s); s += 3 # One Food World Plaza
	_add_cluster(896.0, -308.0, ["student", "student", "student"], s); s += 3 # Chillout Plaza
	_add_cluster(714.0, -218.7, ["student", "student", "student"], s); s += 3 # Aurora Hall Walkway

	# 3. Sidewalk-Constrained VIT Security Guards
	var guard_patrols := [
		[Vector2(-12.5, 42.0), Vector2(-9.5, 30.0)], # Main Gate West Plaza
		[Vector2(9.5, 30.0), Vector2(12.5, 42.0)], # Main Gate East Plaza
		[Vector2(68.0, -20.5), Vector2(118.0, -20.5)], # Library/SMV Forecourt
		[Vector2(330.0, -200.0), Vector2(346.0, -200.0)], # TT North Portico Apron
		[Vector2(804.0, -152.0), Vector2(826.0, -152.0)], # SJT Forecourt
		[Vector2(-59.85, -222.0), Vector2(-59.85, -229.0)], # Chandra Subway Walkway Apron
	]
	for gp in guard_patrols:
		_add_patrol("security", gp, 1.15, s)
		s += 1

	var guard_posts := [
		[-13.5, 46.0, 0.2], [13.5, 46.0, -0.2],
		[-22.0, -5.2, 0.0], [22.0, -5.2, 0.0],
		[224.0, -18.5, -0.6],
		[332.0, -198.0, 0.0],
		[620.0, -218.7, 0.0],
		[820.0, -158.0, 0.0],
		[279.0, -324.0, 0.4],
		[954.8, -227.5, 0.0],
		[-92.0, 14.0, 0.0],
		[26.0, -146.0, 0.0],
		[128.0, -375.5, 0.0],
		[508.0, -218.7, 0.0],
		[26.0, -19.0, -0.3],
		[162.0, -24.0, 0.0],
		[40.0, -280.0, 0.0],
		[732.0, -286.8, 0.0],
	]
	for post in guard_posts:
		_add_guard_post(float(post[0]), float(post[1]), float(post[2]), s)
		s += 1


func _physics_process(delta: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var cam_pos := cam.global_position
	_ray_tick = (_ray_tick + 1) % 4

	for idx in range(npcs.size()):
		var npc: Dictionary = npcs[idx]
		var node: Node3D = npc["node"]
		var dist := node.global_position.distance_to(cam_pos)
		if dist > 125.0:
			continue

		var mode: String = str(npc["mode"])
		if mode == "patrol":
			_step_patrol_npc(npc, idx, delta)
		else:
			_step_idle_npc(npc, delta)


func _step_patrol_npc(npc: Dictionary, idx: int, delta: float) -> void:
	var node: Node3D = npc["node"]
	var wps: Array = npc["waypoints"]
	var wi: int = int(npc["wp_idx"])
	var tgt: Vector2 = wps[wi]
	var cur_pos := node.global_position

	# Vehicle avoidance (step back safely onto sidewalk or pause before entering 6m vehicle radius)
	var avoid := _get_vehicle_avoidance_vector(cur_pos)
	if bool(avoid["pause"]):
		var away: Vector3 = avoid["away"]
		if away.length_squared() > 0.01:
			var step_back := cur_pos + away * (1.25 * delta)
			var g_chk := _sample_walkway_y(step_back.x, step_back.z, cur_pos.y, false)
			if bool(g_chk["ok"]) and not _is_asphalt_road_lane(step_back.x, step_back.z) and not _probe_forward_blocked(cur_pos, away, 0.85):
				node.global_position = Vector3(step_back.x, float(g_chk["y"]), step_back.z)
				node.rotation.y = lerp_angle(node.rotation.y, atan2(-away.x, -away.z), clampf(delta * 8.0, 0.0, 1.0))
		_animate_idle_stand(npc, delta)
		return

	var dx := tgt.x - cur_pos.x
	var dz := tgt.y - cur_pos.z
	var d := sqrt(dx * dx + dz * dz)
	if d < 0.75:
		var rdir := int(npc["reverse_dir"])
		var next_wi := wi + rdir
		if next_wi >= wps.size() or next_wi < 0:
			if wps.size() <= 2:
				rdir = -rdir
				npc["reverse_dir"] = rdir
				next_wi = clampi(wi + rdir, 0, wps.size() - 1)
			else:
				next_wi = posmod(next_wi, wps.size())
		npc["wp_idx"] = next_wi
		return

	var desired_dir := Vector3(dx / d, 0.0, dz / d)
	if bool(avoid["active"]):
		var away_vec: Vector3 = avoid["away"]
		desired_dir = (desired_dir + away_vec * 0.85).normalized()

	var spd := float(npc["speed"])
	var move_dir := desired_dir
	var blocked := _probe_forward_blocked(cur_pos, desired_dir, OBSTACLE_PROBE_DIST)
	if blocked:
		var side := float(npc["steer_side"])
		var tan_a := Vector3(-desired_dir.z * side, 0.0, desired_dir.x * side)
		var tan_b := -tan_a
		if not _probe_forward_blocked(cur_pos, tan_a, OBSTACLE_PROBE_DIST):
			move_dir = tan_a
		elif not _probe_forward_blocked(cur_pos, tan_b, OBSTACLE_PROBE_DIST):
			move_dir = tan_b
			npc["steer_side"] = -side
		else:
			# Turn around cleanly to previous/next waypoint instead of pushing against wall
			npc["reverse_dir"] = -int(npc["reverse_dir"])
			npc["wp_idx"] = posmod(wi + int(npc["reverse_dir"]), wps.size())
			_animate_idle_stand(npc, delta)
			return

	var step := minf(d, spd * delta)
	var next_x := cur_pos.x + move_dir.x * step
	var next_z := cur_pos.z + move_dir.z * step

	# Ground-only check with strict MAX_STEP_HEIGHT <= 0.45m so NPCs NEVER snap up onto buildings/vehicles
	var next_y := cur_pos.y
	if idx % 4 == _ray_tick or blocked:
		var ground := _sample_walkway_y(next_x, next_z, cur_pos.y, false)
		if bool(ground["ok"]):
			next_y = lerpf(cur_pos.y, float(ground["y"]), 0.45)
		else:
			npc["reverse_dir"] = -int(npc["reverse_dir"])
			npc["wp_idx"] = posmod(wi + int(npc["reverse_dir"]), wps.size())
			_animate_idle_stand(npc, delta)
			return

	node.global_position = Vector3(next_x, next_y, next_z)
	node.rotation.y = lerp_angle(node.rotation.y, atan2(-move_dir.x, -move_dir.z), clampf(delta * 8.0, 0.0, 1.0))

	npc["phase"] = float(npc["phase"]) + delta * spd * 4.2
	var ph := float(npc["phase"])
	var swing := sin(ph) * 0.52
	npc["leg_l"].rotation.x = swing
	npc["leg_r"].rotation.x = -swing
	npc["arm_l"].rotation.x = -swing * 0.72
	npc["arm_r"].rotation.x = swing * 0.72
	npc["torso"].rotation.y = sin(ph * 0.5) * 0.04


func _animate_idle_stand(npc: Dictionary, delta: float) -> void:
	npc["phase"] = float(npc["phase"]) + delta * 1.9
	var ph := float(npc["phase"])
	npc["leg_l"].rotation.x = lerpf(npc["leg_l"].rotation.x, 0.0, clampf(delta * 8.0, 0.0, 1.0))
	npc["leg_r"].rotation.x = lerpf(npc["leg_r"].rotation.x, 0.0, clampf(delta * 8.0, 0.0, 1.0))
	npc["arm_l"].rotation.x = lerpf(npc["arm_l"].rotation.x, sin(ph) * 0.08, clampf(delta * 6.0, 0.0, 1.0))
	npc["arm_r"].rotation.x = lerpf(npc["arm_r"].rotation.x, -sin(ph) * 0.08, clampf(delta * 6.0, 0.0, 1.0))
	npc["torso"].rotation.x = sin(ph * 0.8) * 0.025


func _step_idle_npc(npc: Dictionary, delta: float) -> void:
	npc["phase"] = float(npc["phase"]) + delta * 1.85
	var ph := float(npc["phase"])
	var mode := str(npc["mode"])
	if mode == "group":
		npc["arm_l"].rotation.x = sin(ph) * 0.18 - 0.10
		npc["arm_r"].rotation.x = -cos(ph * 0.9) * 0.22 - 0.12
		npc["torso"].rotation.y = sin(ph * 0.55) * 0.09
		npc["torso"].rotation.x = sin(ph * 1.1) * 0.03
		if npc.has("head") and npc["head"]:
			npc["head"].rotation.y = sin(ph * 0.65) * 0.18
			npc["head"].rotation.x = sin(ph * 1.4) * 0.06
	else:
		# Stationary guard subtle scan & breathing
		npc["arm_l"].rotation.x = sin(ph * 0.6) * 0.05
		npc["arm_r"].rotation.x = -sin(ph * 0.6) * 0.05
		npc["torso"].rotation.y = sin(ph * 0.35) * 0.06
		if npc.has("head") and npc["head"]:
			npc["head"].rotation.y = sin(ph * 0.45) * 0.22
