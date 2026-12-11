extends Node3D
class_name VehicleSpawner

const HELI_SCENE := preload("res://scenes/CampusHelicopter.tscn")
const LAFERRARI_SCENE := preload("res://scenes/LaFerrariAperta.tscn")
const MAX_GARAGE_SPAWNS := 3

var vehicles: Array[Node] = []
var garage_spawned: Array[Node] = []
var campus_builder_ref: Node = null


func spawn_campus_fleet(builder_ref: Node = null) -> Array[Node]:
	campus_builder_ref = builder_ref
	vehicles.clear()
	garage_spawned.clear()

	# Hero 1:1 Rosso Corsa Ferrari LaFerrari Aperta spawns (Main Gate, West Parking, Dr. M.G.R Block, Q-Block Hostel)
	var laferrari_spawns := [
		{"name": "LaFerrari_Aperta_MainGate", "pos": Vector3(4.2, 0.5, 38.0), "yaw": PI},
		{"name": "LaFerrari_Aperta_WestParking", "pos": Vector3(-80.2, 0.5, 22.0), "yaw": 0.0},
		{"name": "LaFerrari_Aperta_MGRBlock", "pos": Vector3(18.0, 0.5, -14.5), "yaw": -PI * 0.5},
		{"name": "LaFerrari_Aperta_QBlock", "pos": Vector3(914.0, 0.5, -362.0), "yaw": PI},
	]
	for lf in laferrari_spawns:
		var ferrari := LAFERRARI_SCENE.instantiate() as LaFerrariAperta
		if ferrari:
			ferrari.name = str(lf["name"])
			add_child(ferrari)
			ferrari.global_position = lf["pos"]
			ferrari.rotation.y = float(lf["yaw"])
			ferrari.freeze = true
			vehicles.append(ferrari)

	var static_specs := [
		# Right beside Main Gate spawn (0, 1.2, 50)
		{
			"type": "shuttle_bus",
			"name": "VIT Campus Shuttle-01",
			"category": "Campus Shuttle",
			"color": Color(0.95, 0.96, 0.98),
			"accent": Color(0.02, 0.52, 0.78),
			"pos": Vector3(-10.5, 0.5, 32.0),
			"yaw": PI,
		},
		{
			"type": "motorbike",
			"name": "Sport Motorbike",
			"category": "Motorcycle",
			"color": Color(0.86, 0.14, 0.14),
			"pos": Vector3(3.8, 0.5, 44.0),
			"yaw": PI,
		},
		{
			"type": "bicycle",
			"name": "VIT Campus Bicycle",
			"category": "Bicycle",
			"color": Color(0.14, 0.42, 0.88),
			"pos": Vector3(-4.8, 0.5, 45.0),
			"yaw": PI,
		},
		{
			"type": "scooter",
			"name": "VIT Electric Scooter",
			"category": "Scooter",
			"color": Color(0.08, 0.66, 0.56),
			"pos": Vector3(6.0, 0.5, 42.0),
			"yaw": PI,
		},
		{
			"type": "supercar",
			"name": "Apex GT3 Coupe",
			"category": "Racing Coupe",
			"color": Color(0.02, 0.52, 0.78),
			"pos": Vector3(-4.4, 0.5, 22.0),
			"yaw": PI,
		},
		# Upgraded Multi-Part 3D Emergency Ambulances (3 outside VIT Health Centre + 1 near Main Gate)
		{
			"type": "ambulance",
			"name": "VIT Emergency Ambulance-01",
			"category": "Emergency Ambulance",
			"color": Color(0.95, 0.96, 0.98),
			"pos": Vector3(-119.6, 0.5, -48.5),
			"yaw": 0.0,
		},
		{
			"type": "ambulance",
			"name": "VIT Emergency Ambulance-02",
			"category": "Emergency Ambulance",
			"color": Color(0.95, 0.96, 0.98),
			"pos": Vector3(-124.2, 0.5, -48.5),
			"yaw": 0.0,
		},
		{
			"type": "ambulance",
			"name": "VIT Emergency Ambulance-03",
			"category": "Emergency Ambulance",
			"color": Color(0.95, 0.96, 0.98),
			"pos": Vector3(-104.8, 0.5, -48.5),
			"yaw": 0.0,
		},
		{
			"type": "ambulance",
			"name": "VIT Medical Response Van",
			"category": "Emergency Ambulance",
			"color": Color(0.95, 0.96, 0.98),
			"pos": Vector3(-17.0, 0.5, 38.5),
			"yaw": PI,
		},
		# West Parking Lot
		{
			"type": "campus_bus",
			"name": "VIT-05 Yellow Campus Bus",
			"category": "Campus Bus",
			"color": Color(0.96, 0.70, 0.02),
			"pos": Vector3(-87.2, 0.5, 2.5),
			"yaw": 0.0,
		},
		{
			"type": "sedan",
			"name": "Aurelia M-Saloon",
			"category": "Sports Sedan",
			"color": Color(0.62, 0.67, 0.73),
			"pos": Vector3(-80.2, 0.5, 15.5),
			"yaw": 0.0,
		},
		{
			"type": "motorbike",
			"name": "Campus Motorbike Blue",
			"category": "Motorcycle",
			"color": Color(0.05, 0.65, 0.92),
			"pos": Vector3(-86.6, 0.5, 26.5),
			"yaw": 0.0,
		},
		# Woodys / Foodys / East Parking
		{
			"type": "sedan",
			"name": "Solis GT-e EV",
			"category": "Electric Vehicle",
			"color": Color(0.06, 0.46, 0.44),
			"pos": Vector3(261.2, 0.5, -68.0),
			"yaw": PI * 0.5,
		},
		{
			"type": "supercar",
			"name": "Hyperion Venom-X",
			"category": "Hypercar",
			"color": Color(0.98, 0.45, 0.08),
			"pos": Vector3(261.2, 0.5, -32.0),
			"yaw": PI * 0.5,
		},
		# Technology Tower & SJT & Hostels
		{
			"type": "shuttle_bus",
			"name": "VIT Campus Shuttle-02",
			"category": "Campus Shuttle",
			"color": Color(0.95, 0.96, 0.98),
			"accent": Color(0.02, 0.52, 0.78),
			"pos": Vector3(308.0, 0.5, -166.0),
			"yaw": PI * 0.5,
		},
		{
			"type": "bicycle",
			"name": "TT Campus Bicycle",
			"category": "Bicycle",
			"color": Color(0.1, 0.65, 0.38),
			"pos": Vector3(318.0, 0.5, -172.0),
			"yaw": 0.0,
		},
		{
			"type": "shuttle_bus",
			"name": "VIT Campus Shuttle-03",
			"category": "Campus Shuttle",
			"color": Color(0.95, 0.96, 0.98),
			"accent": Color(0.02, 0.52, 0.78),
			"pos": Vector3(794.0, 0.5, -152.0),
			"yaw": -PI * 0.5,
		},
		{
			"type": "sedan",
			"name": "SJT Faculty Sedan",
			"category": "Sports Sedan",
			"color": Color(0.12, 0.22, 0.54),
			"pos": Vector3(806.0, 0.5, -164.0),
			"yaw": 0.0,
		},
		{
			"type": "motorbike",
			"name": "Hostel Sport Bike",
			"category": "Motorcycle",
			"color": Color(0.1, 0.12, 0.16),
			"pos": Vector3(22.0, 0.5, -324.0),
			"yaw": PI * 0.5,
		},
		{
			"type": "scooter",
			"name": "VIT Activa Scooter",
			"category": "Scooter",
			"color": Color(0.16, 0.36, 0.72),
			"pos": Vector3(102.0, 0.5, -324.0),
			"yaw": PI,
		},
		{
			"type": "scooter",
			"name": "VIT Vespa Scooter",
			"category": "Scooter",
			"color": Color(0.92, 0.34, 0.24),
			"pos": Vector3(244.0, 0.5, -46.0),
			"yaw": PI * 0.5,
		},
		{
			"type": "bicycle",
			"name": "Enzo Campus Bicycle",
			"category": "Bicycle",
			"color": Color(0.85, 0.55, 0.08),
			"pos": Vector3(274.0, 0.5, -324.0),
			"yaw": PI * 0.5,
		},
		# VIT Lake Boats (Right beside the Wooden Dock at x=300, z=-56 + center lake!)
		{
			"type": "boat",
			"name": "VIT Lake Boat-01",
			"category": "Lake Motorboat",
			"color": Color(0.88, 0.18, 0.18),
			"pos": Vector3(308.0, 1.05, -56.0),
			"yaw": PI * 0.45,
		},
		{
			"type": "boat",
			"name": "VIT Lake Boat-02",
			"category": "Lake Motorboat",
			"color": Color(0.12, 0.45, 0.88),
			"pos": Vector3(362.0, 1.05, -88.0),
			"yaw": 0.2,
		},
	]

	var ai_specs := [
		{
			"type": "campus_bus",
			"name": "VIT-01 Yellow Express Bus",
			"category": "Campus Bus",
			"color": Color(0.96, 0.70, 0.02),
			"pos": Vector3(-30.0, 0.3, -10.5),
			"yaw": PI * 0.5,
			"ai_speed": 7.6,
			"ai_waypoints": [
				{"x": -62.0, "z": -10.5, "stop": 0.0},
				{"x": 0.0, "z": -10.5, "stop": 1.8},
				{"x": 249.5, "z": -10.5, "stop": 1.5},
				{"x": 250.5, "z": -172.0, "stop": 1.5},
				{"x": 250.5, "z": -226.0, "stop": 0.0},
				{"x": 130.0, "z": -226.0, "stop": 1.2},
				{"x": -62.0, "z": -226.0, "stop": 0.0},
				{"x": -62.0, "z": -145.0, "stop": 1.5},
			],
		},
		{
			"type": "shuttle_bus",
			"name": "VIT Tunnel Shuttle-Live",
			"category": "Campus Shuttle",
			"color": Color(0.95, 0.96, 0.98),
			"accent": Color(0.02, 0.52, 0.78),
			"pos": Vector3(0.0, 0.3, 18.0),
			"yaw": PI,
			"ai_speed": 8.0,
			"ai_waypoints": [
				{"x": 0.0, "z": 22.0, "stop": 1.5},
				{"x": 0.0, "z": -10.5, "stop": 0.0},
				{"x": -63.1, "z": -10.5, "stop": 0.0},
				{"x": -63.1, "z": -145.0, "stop": 1.0},
				{"x": -63.1, "z": -226.0, "stop": 0.0},
				{"x": -63.1, "z": -250.5, "stop": 0.0},
				{"x": -63.1, "z": -278.0, "stop": 0.0},
				{"x": -63.1, "z": -370.0, "stop": 0.0},
				{"x": 18.0, "z": -370.0, "stop": 1.5},
				{"x": 130.0, "z": -370.0, "stop": 1.2},
				{"x": 274.0, "z": -370.0, "stop": 1.5},
				{"x": 274.0, "z": -304.0, "stop": 1.0},
				{"x": 130.0, "z": -304.0, "stop": 0.0},
				{"x": -66.0, "z": -304.0, "stop": 0.0},
				{"x": -66.0, "z": -250.5, "stop": 0.0},
				{"x": -66.0, "z": -226.0, "stop": 0.0},
				{"x": -66.0, "z": -10.5, "stop": 0.0},
				{"x": 0.0, "z": -10.5, "stop": 0.0},
			],
		},
		{
			"type": "shuttle_bus",
			"name": "VIT East Campus Shuttle-Live",
			"category": "Campus Shuttle",
			"color": Color(0.95, 0.96, 0.98),
			"accent": Color(0.02, 0.52, 0.78),
			"pos": Vector3(410.0, 0.3, -226.0),
			"yaw": PI * 0.5,
			"ai_speed": 7.5,
			"ai_waypoints": [
				{"x": 410.0, "z": -226.0, "stop": 0.0},
				{"x": 520.0, "z": -226.0, "stop": 1.5},
				{"x": 640.0, "z": -226.0, "stop": 1.8},
				{"x": 757.0, "z": -226.0, "stop": 0.0},
				{"x": 757.0, "z": -172.0, "stop": 1.5},
				{"x": 632.0, "z": -172.0, "stop": 1.5},
				{"x": 520.0, "z": -175.0, "stop": 0.0},
				{"x": 410.0, "z": -175.0, "stop": 1.2},
			],
		},
	]

	for spec in static_specs + ai_specs:
		var car := CampusCar.new()
		car.name = str(spec["name"]).replace(" ", "_")
		add_child(car)
		car.global_position = spec["pos"]
		car.rotation.y = float(spec.get("yaw", 0.0))
		car.configure_vehicle(spec, builder_ref)
		car.freeze = true
		vehicles.append(car)

	# Spawn flyable 3D Helicopter dead-center on VIT Helipad (562, -584)
	var heli := HELI_SCENE.instantiate() as CampusHelicopter
	if heli:
		heli.name = "VIT_Executive_Helicopter"
		add_child(heli)
		heli.global_position = Vector3(562.0, 0.25, -584.0)
		heli.rotation.y = PI * 0.2
		vehicles.append(heli)

	call_deferred("_ground_snap_fleet")
	return vehicles


func _ground_snap_fleet() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame

	var space := get_world_3d().direct_space_state
	for v in vehicles:
		if not is_instance_valid(v):
			continue
		if v.get("is_helicopter"):
			if space:
				var qh := PhysicsRayQueryParameters3D.create(
					Vector3(562.0, 40.0, -584.0),
					Vector3(562.0, -10.0, -584.0)
				)
				qh.collide_with_bodies = true
				qh.collide_with_areas = false
				qh.exclude = [v.get_rid()]
				var hh := space.intersect_ray(qh)
				v.global_position.y = (float(hh["position"].y) + 0.02) if not hh.is_empty() else 0.16
			else:
				v.global_position.y = 0.16
			continue

		var car := v as GTA6VehiclePhysics
		if car == null:
			continue
		if car.get("is_boat") == true:
			car.global_position.y = 1.05
			car.freeze = true
			continue

		if space:
			var gx := car.global_position.x
			var gz := car.global_position.z
			var q := PhysicsRayQueryParameters3D.create(
				Vector3(gx, 40.0, gz),
				Vector3(gx, -10.0, gz)
			)
			q.collide_with_bodies = true
			q.collide_with_areas = false
			q.exclude = [car.get_rid()]
			var hit := space.intersect_ray(q)
			if not hit.is_empty():
				var hit_y: float = float(hit["position"].y)
				if hit_y > 2.5:
					hit_y = 0.05
				car.global_position.y = hit_y + car.suspension_rest_length + car.wheel_radius + 0.05
			else:
				car.global_position.y = car.suspension_rest_length + car.wheel_radius + 0.05

		car.linear_velocity = Vector3.ZERO
		car.angular_velocity = Vector3.ZERO
		if not (car.get("is_ai_loop") == true):
			car.freeze = false


func get_garage_spawn_count() -> int:
	garage_spawned = garage_spawned.filter(func(v): return is_instance_valid(v))
	return garage_spawned.size()


func clear_garage_spawns(occupied_vehicle: Node = null) -> int:
	var removed := 0
	var kept: Array[Node] = []
	for v in garage_spawned:
		if not is_instance_valid(v):
			continue
		if v == occupied_vehicle:
			kept.append(v)
			continue
		vehicles.erase(v)
		v.queue_free()
		removed += 1
	garage_spawned = kept
	return removed


func _get_garage_spec(vehicle_id: String) -> Dictionary:
	match vehicle_id:
		"laferrari_aperta":
			return {"type": "laferrari_aperta", "name": "LaFerrari Aperta", "dist": 6.2}
		"supercar":
			return {"type": "supercar", "name": "Apex GT3 Supercar", "category": "Supercar", "color": Color(0.02, 0.52, 0.78), "dist": 6.2}
		"sedan":
			return {"type": "sedan", "name": "Campus Sedan", "category": "Sports Sedan", "color": Color(0.62, 0.67, 0.73), "dist": 6.2}
		"ambulance":
			return {"type": "ambulance", "name": "Emergency 24x7 Ambulance", "category": "Emergency Ambulance", "color": Color(0.95, 0.96, 0.98), "dist": 6.8}
		"campus_bus":
			return {"type": "campus_bus", "name": "VIT-01 Yellow Express Bus", "category": "Campus Bus", "color": Color(0.96, 0.70, 0.02), "dist": 9.5}
		"shuttle_bus":
			return {"type": "shuttle_bus", "name": "Campus Electric Shuttle", "category": "Campus Shuttle", "color": Color(0.95, 0.96, 0.98), "accent": Color(0.02, 0.52, 0.78), "dist": 9.5}
		"motorbike":
			return {"type": "motorbike", "name": "Sport Motorbike", "category": "Motorcycle", "color": Color(0.86, 0.14, 0.14), "dist": 5.5}
		"scooter":
			return {"type": "scooter", "name": "Campus Scooter", "category": "Scooter", "color": Color(0.08, 0.66, 0.56), "dist": 5.5}
		"bicycle":
			return {"type": "bicycle", "name": "Campus Bicycle", "category": "Bicycle", "color": Color(0.14, 0.42, 0.88), "dist": 5.0}
		"helicopter":
			return {"type": "helicopter", "name": "VIT Helicopter", "dist": 11.0}
		"boat":
			return {"type": "boat", "name": "VIT Lake Boat", "category": "Lake Motorboat", "color": Color(0.88, 0.18, 0.18), "dist": 6.5}
		_:
			return {"type": "sedan", "name": "Campus Sedan", "category": "Sports Sedan", "color": Color(0.62, 0.67, 0.73), "dist": 6.2}


func spawn_vehicle_near_player(vehicle_id: String, player_ref: Node3D, builder_ref: Node = null) -> Dictionary:
	if player_ref == null:
		return {"ok": false}
	var builder := builder_ref if builder_ref != null else campus_builder_ref
	var active_occ: Node = player_ref.get("active_car") if bool(player_ref.get("is_driving")) else null

	# Enforce max 3 garage spawns (despawn oldest unoccupied vehicle)
	garage_spawned = garage_spawned.filter(func(v): return is_instance_valid(v))
	while garage_spawned.size() >= MAX_GARAGE_SPAWNS:
		var victim: Node = null
		for candidate in garage_spawned:
			if candidate != active_occ:
				victim = candidate
				break
		if victim == null:
			break
		garage_spawned.erase(victim)
		vehicles.erase(victim)
		victim.queue_free()

	var spec := _get_garage_spec(vehicle_id)
	var subj_pos: Vector3 = (active_occ as Node3D).global_position if (active_occ is Node3D) else player_ref.global_position
	var cam := get_viewport().get_camera_3d()
	var fwd := -cam.global_basis.z if cam != null else -player_ref.global_basis.z
	fwd.y = 0.0
	if fwd.length_squared() < 0.001:
		fwd = Vector3.FORWARD
	fwd = fwd.normalized()
	var right := fwd.cross(Vector3.UP).normalized()

	var spawn_pos := subj_pos + fwd * float(spec.get("dist", 6.0))
	var spawn_yaw := atan2(fwd.x, fwd.z) + PI * 0.5
	var boat_dock_tp := false
	var tp_target := Vector3(301.0, 1.5, -56.0)

	# Special Case: VIT Lake Boat -> water near player if within 40m of VIT Lake, else VIT Lake Dock
	if vehicle_id == "boat":
		var near_lake := false
		if builder and builder.has_method("is_point_in_vit_lake") and builder.has_method("get_vit_lake_shore_distance"):
			near_lake = bool(builder.call("is_point_in_vit_lake", subj_pos.x, subj_pos.z)) or float(builder.call("get_vit_lake_shore_distance", subj_pos.x, subj_pos.z)) <= 40.0
		if near_lake:
			var lake_center := Vector2(364.0, -87.0)
			var p2 := Vector2(subj_pos.x, subj_pos.z)
			var chosen := lake_center
			for frac in [0.15, 0.30, 0.50, 0.70, 0.90, 1.0]:
				var probe := p2.lerp(lake_center, frac)
				if bool(builder.call("is_point_in_vit_lake", probe.x, probe.y)) and float(builder.call("get_vit_lake_shore_distance", probe.x, probe.y)) >= 4.5:
					chosen = probe
					break
			spawn_pos = Vector3(chosen.x, 1.05, chosen.y)
		else:
			spawn_pos = Vector3(312.0, 1.05, -59.0)
			spawn_yaw = PI * 0.45
			boat_dock_tp = true
	else:
		# Horizontal wall-clearance check + downward ground snap
		var dist := float(spec.get("dist", 6.0))
		var dirs: Array[Vector3] = [
			fwd,
			(fwd * 0.75 + right * 0.66).normalized(),
			(fwd * 0.75 - right * 0.66).normalized(),
			right,
			-right,
			-fwd,
		]
		var space := get_world_3d().direct_space_state
		var found_spot := false
		for d_vec in dirs:
			var cand: Vector3 = subj_pos + d_vec * dist
			if builder and builder.has_method("is_point_in_water"):
				var wi: Dictionary = builder.call("is_point_in_water", cand.x, cand.z)
				if bool(wi.get("in_water", false)):
					continue
			if space:
				var hq := PhysicsRayQueryParameters3D.create(
					Vector3(subj_pos.x, subj_pos.y + 0.9, subj_pos.z),
					Vector3(cand.x, subj_pos.y + 0.9, cand.z)
				)
				hq.collide_with_bodies = true
				hq.collide_with_areas = false
				hq.collision_mask = 5
				if player_ref is CollisionObject3D:
					hq.exclude = [(player_ref as CollisionObject3D).get_rid()]
				if not space.intersect_ray(hq).is_empty():
					continue

				var dq := PhysicsRayQueryParameters3D.create(
					Vector3(cand.x, subj_pos.y + 25.0, cand.z),
					Vector3(cand.x, subj_pos.y - 15.0, cand.z)
				)
				dq.collide_with_bodies = true
				dq.collide_with_areas = false
				var d_hit := space.intersect_ray(dq)
				if not d_hit.is_empty():
					var nrm: Vector3 = d_hit.get("normal", Vector3.UP)
					var hy := float(d_hit["position"].y)
					if nrm.y > 0.72 and absf(hy - subj_pos.y) < 5.0:
						spawn_pos = Vector3(cand.x, hy, cand.z)
						found_spot = true
						break
		if not found_spot:
			spawn_pos = Vector3(subj_pos.x + fwd.x * dist, subj_pos.y, subj_pos.z + fwd.z * dist)
			if space:
				var fq := PhysicsRayQueryParameters3D.create(
					Vector3(spawn_pos.x, subj_pos.y + 25.0, spawn_pos.z),
					Vector3(spawn_pos.x, subj_pos.y - 15.0, spawn_pos.z)
				)
				var fhit := space.intersect_ray(fq)
				if not fhit.is_empty():
					spawn_pos.y = float(fhit["position"].y)

	# Instantiate exact full-physics/audio/camera vehicle
	var spawned_node: Node3D = null
	if vehicle_id == "laferrari_aperta":
		var ferrari := LAFERRARI_SCENE.instantiate() as LaFerrariAperta
		if ferrari:
			ferrari.name = "Garage_LaFerrari_%d" % Time.get_ticks_msec()
			add_child(ferrari)
			ferrari.global_position = Vector3(spawn_pos.x, spawn_pos.y + ferrari.suspension_rest_length + ferrari.wheel_radius + 0.08, spawn_pos.z)
			ferrari.rotation = Vector3(0.0, spawn_yaw, 0.0)
			ferrari.linear_velocity = Vector3.ZERO
			ferrari.angular_velocity = Vector3.ZERO
			ferrari.freeze = false
			spawned_node = ferrari
	elif vehicle_id == "helicopter":
		var heli := HELI_SCENE.instantiate() as CampusHelicopter
		if heli:
			heli.name = "Garage_Helicopter_%d" % Time.get_ticks_msec()
			add_child(heli)
			heli.global_position = Vector3(spawn_pos.x, spawn_pos.y + 0.06, spawn_pos.z)
			heli.rotation = Vector3(0.0, spawn_yaw - PI, 0.0)
			spawned_node = heli
	else:
		var car := CampusCar.new()
		car.name = "Garage_%s_%d" % [vehicle_id, Time.get_ticks_msec()]
		add_child(car)
		car.configure_vehicle(spec, builder)
		if car.is_boat:
			car.global_position = Vector3(spawn_pos.x, 1.05, spawn_pos.z)
			car.freeze = true
		else:
			car.global_position = Vector3(spawn_pos.x, spawn_pos.y + car.suspension_rest_length + car.wheel_radius + 0.08, spawn_pos.z)
			car.linear_velocity = Vector3.ZERO
			car.angular_velocity = Vector3.ZERO
			car.freeze = false
		car.rotation = Vector3(0.0, spawn_yaw, 0.0)
		spawned_node = car

	if spawned_node == null:
		return {"ok": false}

	vehicles.append(spawned_node)
	garage_spawned.append(spawned_node)

	var disp_name := str(spec.get("name", vehicle_id))
	var toast_msg := "Boat spawned at VIT Lake Dock — [Click / B to Teleport]" if boat_dock_tp else ("Spawned %s nearby — Press [F] to %s" % [disp_name, "board" if vehicle_id == "boat" else "drive"])
	return {
		"ok": true,
		"node": spawned_node,
		"toast": toast_msg,
		"boat_dock_teleport": boat_dock_tp,
		"teleport_pos": tp_target,
	}
