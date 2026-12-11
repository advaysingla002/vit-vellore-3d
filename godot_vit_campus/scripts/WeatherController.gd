extends Node3D
class_name WeatherController

const MODES := ["Morning", "Sunny", "Golden", "Rain", "Night", "Cycle"]

var current_mode: String = "Sunny"
var _mode_index: int = 1
var _cycle_hour: float = 13.0
var _cycle_rain_timer: float = 0.0
var _cycle_is_raining: bool = false
var is_indoors: bool = false
var is_camera_underwater: bool = false
var campus_builder_ref: Node = null
var hud_ref: Node = null

var world_env: WorldEnvironment
var sun_light: DirectionalLight3D
var fill_light: DirectionalLight3D
var moon_light: DirectionalLight3D
var sky_mat: ShaderMaterial
var shop_lights: Array[OmniLight3D] = []
var lamp_bulbs: Array[StandardMaterial3D] = []
var night_window_mats: Array[BaseMaterial3D] = []
var road_materials: Array[BaseMaterial3D] = []
var _orig_road_roughness: Array[float] = []

var _sky_time: float = 0.0
var _env_is_indoors: bool = false
var _is_open_courtyard: bool = false
var _saved_sdfgi_enabled: bool = true
var _saved_ssao_intensity: float = 0.72
var _saved_tonemap_exposure: float = 1.05
var _saved_glow_hdr_threshold: float = 1.8
var _saved_glow_intensity: float = 0.18
var _saved_glow_bloom: float = 0.0

var rain_particles: GPUParticles3D
var rain_splash_particles: GPUParticles3D


func setup(
	env_ref: WorldEnvironment,
	sun_ref: DirectionalLight3D,
	fill_ref: DirectionalLight3D = null,
	moon_ref: DirectionalLight3D = null
) -> void:
	world_env = env_ref
	sun_light = sun_ref
	fill_light = fill_ref
	moon_light = moon_ref
	if moon_light == null:
		moon_light = DirectionalLight3D.new()
		moon_light.name = "MoonLight"
		moon_light.light_color = Color(0.45, 0.74, 1.0)
		moon_light.light_energy = 0.45
		moon_light.shadow_enabled = true
		moon_light.visible = false
		add_child(moon_light)
	if world_env and world_env.environment and world_env.environment.sky:
		sky_mat = world_env.environment.sky.sky_material as ShaderMaterial
	_build_rain_system()
	if world_env and world_env.environment:
		var env := world_env.environment
		_saved_sdfgi_enabled = env.sdfgi_enabled
		_saved_ssao_intensity = env.ssao_intensity
		_saved_tonemap_exposure = env.tonemap_exposure
		_saved_glow_hdr_threshold = env.glow_hdr_threshold
		_saved_glow_intensity = env.glow_intensity
		_saved_glow_bloom = env.glow_bloom
	set_mode("Sunny")


func register_shop_light(light: OmniLight3D) -> void:
	if light != null:
		shop_lights.append(light)


func register_night_window_mat(mat: BaseMaterial3D) -> void:
	if mat != null and not night_window_mats.has(mat):
		night_window_mats.append(mat)


func register_road_material(mat: BaseMaterial3D) -> void:
	if mat != null and not road_materials.has(mat):
		road_materials.append(mat)
		_orig_road_roughness.append(mat.roughness)


func _build_rain_system() -> void:
	# Overhead rain streaks box that tracks active camera position
	rain_particles = GPUParticles3D.new()
	rain_particles.name = "CampusRainParticles"
	rain_particles.amount = 1800
	rain_particles.lifetime = 0.85
	rain_particles.preprocess = 0.5
	rain_particles.emitting = false
	rain_particles.visibility_aabb = AABB(Vector3(-45, -25, -45), Vector3(90, 50, 90))

	var proc := ParticleProcessMaterial.new()
	proc.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	proc.emission_box_extents = Vector3(24.0, 1.5, 24.0)
	proc.direction = Vector3(0.08, -1.0, 0.05)
	proc.spread = 3.0
	proc.initial_velocity_min = 24.0
	proc.initial_velocity_max = 31.0
	proc.gravity = Vector3(0.0, -9.8, 0.0)
	rain_particles.process_material = proc

	var streak_mesh := BoxMesh.new()
	streak_mesh.size = Vector3(0.018, 0.72, 0.018)
	var streak_mat := StandardMaterial3D.new()
	streak_mat.albedo_color = Color(0.76, 0.86, 0.98, 0.42)
	streak_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	streak_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	streak_mesh.material = streak_mat
	rain_particles.draw_pass_1 = streak_mesh

	add_child(rain_particles)


func set_world_refs(builder: Node, hud_node: Node) -> void:
	campus_builder_ref = builder
	hud_ref = hud_node


func set_indoors_mode(inside: bool, is_open_courtyard: bool = false) -> void:
	is_indoors = inside
	if inside and is_camera_underwater:
		is_camera_underwater = false
		_apply_underwater_visuals(false)
	if rain_particles:
		if inside:
			rain_particles.emitting = false
			rain_particles.visible = false
		elif current_mode == "Rain" or (current_mode == "Cycle" and _cycle_is_raining):
			rain_particles.emitting = true
			rain_particles.visible = true

	if world_env and world_env.environment:
		var env := world_env.environment
		if inside:
			if not _env_is_indoors:
				_saved_sdfgi_enabled = env.sdfgi_enabled
				_saved_ssao_intensity = env.ssao_intensity
				_saved_tonemap_exposure = env.tonemap_exposure
				_saved_glow_hdr_threshold = env.glow_hdr_threshold
				_saved_glow_intensity = env.glow_intensity
				_saved_glow_bloom = env.glow_bloom
			_env_is_indoors = true
			_is_open_courtyard = is_open_courtyard
			_apply_interior_environment(is_open_courtyard)
		else:
			_env_is_indoors = false
			_is_open_courtyard = false
			_restore_exterior_environment()


func _apply_interior_environment(is_open_courtyard: bool = false) -> void:
	if sun_light:
		if is_open_courtyard:
			sun_light.visible = true
			sun_light.light_energy = 0.65
		else:
			sun_light.light_energy = 0.0
			sun_light.visible = false
	if moon_light:
		moon_light.visible = false
		moon_light.light_energy = 0.0
	if fill_light:
		fill_light.light_energy = 0.15 if is_open_courtyard else 0.0
		fill_light.visible = is_open_courtyard

	if world_env and world_env.environment:
		var env := world_env.environment
		env.sdfgi_enabled = false
		env.ssao_intensity = 0.35
		env.fog_enabled = false
		env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
		env.ambient_light_color = Color(0.85, 0.88, 0.92)
		env.ambient_light_energy = 0.36
		env.tonemap_mode = Environment.TONE_MAPPER_ACES
		env.tonemap_exposure = 0.88
		env.glow_hdr_threshold = 2.2
		env.glow_intensity = 0.12
		env.glow_bloom = 0.0


func _restore_exterior_environment() -> void:
	if sun_light:
		sun_light.visible = true
	if fill_light:
		fill_light.visible = true

	if world_env and world_env.environment:
		var env := world_env.environment
		env.sdfgi_enabled = _saved_sdfgi_enabled
		env.ssao_intensity = _saved_ssao_intensity
		env.tonemap_exposure = _saved_tonemap_exposure
		env.glow_hdr_threshold = _saved_glow_hdr_threshold
		env.glow_intensity = _saved_glow_intensity
		env.glow_bloom = _saved_glow_bloom
		env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY

	if current_mode == "Cycle":
		_apply_atmosphere(_cycle_hour, _cycle_is_raining, false)
	else:
		set_mode(current_mode)


func notify_quality_updated(want_sdfgi: bool, want_ssao_intensity: float = 0.72) -> void:
	_saved_sdfgi_enabled = want_sdfgi
	_saved_ssao_intensity = want_ssao_intensity
	if is_indoors:
		_apply_interior_environment(_is_open_courtyard)


func cycle_mode() -> String:
	_mode_index = (_mode_index + 1) % MODES.size()
	set_mode(MODES[_mode_index])
	return current_mode


func set_mode(mode_name: String) -> void:
	if not MODES.has(mode_name):
		mode_name = "Sunny"
	current_mode = mode_name
	_mode_index = MODES.find(mode_name)

	match mode_name:
		"Morning":
			_apply_atmosphere(7.2, false, false)
		"Sunny":
			_apply_atmosphere(13.0, false, false)
		"Golden":
			_apply_atmosphere(18.0, false, true)
		"Rain":
			_apply_atmosphere(15.0, true, false)
		"Night":
			_apply_atmosphere(22.0, false, false)
		"Cycle":
			_cycle_rain_timer = 0.0
			_cycle_is_raining = false
			_apply_atmosphere(_cycle_hour, false, false)


func _process(delta: float) -> void:
	_sky_time += delta
	if sky_mat:
		sky_mat.set_shader_parameter("sky_time", _sky_time)

	var cam := get_viewport().get_camera_3d()
	if cam and rain_particles:
		rain_particles.global_position = cam.global_position + Vector3(0.0, 14.0, 0.0)

	var uw_now := false
	if not is_indoors and cam != null and campus_builder_ref != null and campus_builder_ref.has_method("is_point_in_water"):
		var w: Dictionary = campus_builder_ref.is_point_in_water(cam.global_position.x, cam.global_position.z)
		uw_now = bool(w.get("in_water", false)) and cam.global_position.y < float(w.get("surface_y", 1.05)) - 0.02
	if uw_now != is_camera_underwater:
		is_camera_underwater = uw_now
		_apply_underwater_visuals(is_camera_underwater)

	if current_mode == "Cycle":
		# 1 full day cycle in ~90 seconds (~0.266 hr/sec)
		_cycle_hour += delta * 0.266
		if _cycle_hour >= 24.0:
			_cycle_hour -= 24.0
		_cycle_rain_timer += delta
		# Brief rain shower every ~50s for 14s
		var want_rain := fmod(_cycle_rain_timer, 64.0) > 50.0
		_cycle_is_raining = want_rain
		_apply_atmosphere(_cycle_hour, want_rain, false)


func _apply_underwater_visuals(active: bool) -> void:
	if AudioServer.get_bus_effect_count(0) > 0:
		AudioServer.set_bus_effect_enabled(0, 0, active)
	if hud_ref and hud_ref.has_method("set_underwater_overlay"):
		hud_ref.call("set_underwater_overlay", active)
	if world_env == null or world_env.environment == null:
		return
	var env := world_env.environment
	if active:
		env.fog_enabled = true
		env.volumetric_fog_enabled = false
		env.fog_light_color = Color(0.05, 0.25, 0.38)
		env.fog_density = 0.045
		env.fog_aerial_perspective = 0.0
	else:
		var raining := current_mode == "Rain" or (current_mode == "Cycle" and _cycle_is_raining)
		if raining and not is_indoors:
			env.fog_enabled = true
			env.volumetric_fog_enabled = false
			env.fog_light_color = Color(0.46, 0.52, 0.60)
			env.fog_density = 0.0012
			env.fog_aerial_perspective = 0.15
		else:
			env.fog_enabled = false
			env.volumetric_fog_enabled = false
			env.fog_aerial_perspective = 0.0


func set_hour_manual(hour: float) -> void:
	_cycle_hour = clampf(hour, 0.0, 23.99)
	_apply_atmosphere(_cycle_hour, current_mode == "Rain", false)


func _dir_from_elev_azim(elev_deg: float, azim_deg: float) -> Vector3:
	var el := deg_to_rad(elev_deg)
	var az := deg_to_rad(azim_deg)
	var c := cos(el)
	return Vector3(sin(az) * c, sin(el), cos(az) * c).normalized()


func _aim_directional_from_sky_dir(light: DirectionalLight3D, sky_dir: Vector3) -> void:
	if light == null:
		return
	var d := sky_dir.normalized()
	if d.y < 0.02:
		d.y = 0.02
		d = d.normalized()
	var up_ref := Vector3.FORWARD if absf(d.y) > 0.96 else Vector3.UP
	light.transform.basis = Basis.looking_at(-d, up_ref)


func _preset_profile(kind: String) -> Dictionary:
	match kind:
		"Morning":
			return {
				"zenith": Color(0.18, 0.44, 0.78),
				"mid": Color(0.48, 0.66, 0.86),
				"horizon": Color(0.92, 0.78, 0.66),
				"ground": Color(0.14, 0.17, 0.15),
				"sun_col": Color(1.0, 0.88, 0.72),
				"sun_strength": 1.05,
				"sun_energy": 1.05,
				"sun_size": 0.022,
				"moon_strength": 0.0,
				"moon_energy": 0.0,
				"star_strength": 0.0,
				"cloud_cov": 0.24,
				"cloud_dark": Color(0.54, 0.60, 0.70),
				"cloud_lit": Color(1.0, 0.90, 0.78),
				"godray": 0.20,
				"fill_col": Color(0.78, 0.86, 1.0),
				"fill_energy": 0.36,
				"amb_col": Color(0.76, 0.86, 0.98),
				"amb_energy": 1.0,
				"light_mult": 0.92,
			}
		"Golden":
			return {
				"zenith": Color(0.13, 0.34, 0.46),
				"mid": Color(0.38, 0.36, 0.48),
				"horizon": Color(0.84, 0.34, 0.18),
				"ground": Color(0.14, 0.10, 0.09),
				"sun_col": Color(1.0, 0.42, 0.14),
				"sun_strength": 1.25,
				"sun_energy": 1.10,
				"sun_size": 0.020,
				"moon_strength": 0.08,
				"moon_energy": 0.0,
				"star_strength": 0.06,
				"cloud_cov": 0.55,
				"cloud_dark": Color(0.16, 0.21, 0.30),
				"cloud_lit": Color(1.0, 0.52, 0.16),
				"godray": 0.65,
				"fill_col": Color(0.32, 0.54, 0.68),
				"fill_energy": 0.32,
				"amb_col": Color(0.45, 0.58, 0.68),
				"amb_energy": 0.85,
				"light_mult": 1.25,
			}
		"Night":
			return {
				"zenith": Color(0.015, 0.04, 0.09),
				"mid": Color(0.025, 0.08, 0.17),
				"horizon": Color(0.04, 0.14, 0.26),
				"ground": Color(0.015, 0.03, 0.06),
				"sun_col": Color(0.25, 0.35, 0.55),
				"sun_strength": 0.0,
				"sun_energy": 0.0,
				"sun_size": 0.020,
				"moon_strength": 1.0,
				"moon_energy": 0.45,
				"star_strength": 1.0,
				"cloud_cov": 0.42,
				"cloud_dark": Color(0.03, 0.07, 0.14),
				"cloud_lit": Color(0.16, 0.52, 0.82),
				"godray": 0.0,
				"fill_col": Color(0.22, 0.42, 0.70),
				"fill_energy": 0.18,
				"amb_col": Color(0.14, 0.26, 0.44),
				"amb_energy": 0.55,
				"light_mult": 1.80,
			}
		"Rain":
			return {
				"zenith": Color(0.24, 0.29, 0.36),
				"mid": Color(0.34, 0.39, 0.46),
				"horizon": Color(0.46, 0.52, 0.59),
				"ground": Color(0.14, 0.17, 0.20),
				"sun_col": Color(0.68, 0.75, 0.84),
				"sun_strength": 0.15,
				"sun_energy": 0.42,
				"sun_size": 0.024,
				"moon_strength": 0.0,
				"moon_energy": 0.0,
				"star_strength": 0.0,
				"cloud_cov": 0.85,
				"cloud_dark": Color(0.20, 0.24, 0.30),
				"cloud_lit": Color(0.46, 0.52, 0.60),
				"godray": 0.0,
				"fill_col": Color(0.66, 0.74, 0.84),
				"fill_energy": 0.34,
				"amb_col": Color(0.50, 0.56, 0.64),
				"amb_energy": 0.90,
				"light_mult": 1.35,
			}
		_:
			# Sunny (Crystal clear, zero fog)
			return {
				"zenith": Color(0.12, 0.42, 0.82),
				"mid": Color(0.28, 0.62, 0.90),
				"horizon": Color(0.55, 0.78, 0.96),
				"ground": Color(0.11, 0.16, 0.13),
				"sun_col": Color(1.0, 0.99, 0.96),
				"sun_strength": 1.0,
				"sun_energy": 1.30,
				"sun_size": 0.022,
				"moon_strength": 0.0,
				"moon_energy": 0.0,
				"star_strength": 0.0,
				"cloud_cov": 0.12,
				"cloud_dark": Color(0.76, 0.84, 0.94),
				"cloud_lit": Color(1.0, 1.0, 0.99),
				"godray": 0.0,
				"fill_col": Color(0.78, 0.88, 1.0),
				"fill_energy": 0.36,
				"amb_col": Color(0.78, 0.88, 1.0),
				"amb_energy": 1.05,
				"light_mult": 1.0,
			}


func _lerp_profile(a: Dictionary, b: Dictionary, t: float) -> Dictionary:
	var out := {}
	for k in a.keys():
		var va = a[k]
		var vb = b[k]
		if typeof(va) == TYPE_COLOR:
			out[k] = (va as Color).lerp(vb as Color, t)
		else:
			out[k] = lerpf(float(va), float(vb), t)
	return out


func _sample_cycle_profile(hour: float) -> Dictionary:
	var stops := [
		[0.0, "Night"],
		[5.2, "Night"],
		[7.0, "Morning"],
		[10.2, "Sunny"],
		[15.6, "Sunny"],
		[17.9, "Golden"],
		[19.2, "Night"],
		[24.0, "Night"],
	]
	for i in range(stops.size() - 1):
		var h0 := float(stops[i][0])
		var h1 := float(stops[i + 1][0])
		if hour >= h0 and hour <= h1:
			var t := clampf((hour - h0) / maxf(h1 - h0, 0.001), 0.0, 1.0)
			t = smoothstep(0.0, 1.0, t)
			return _lerp_profile(_preset_profile(str(stops[i][1])), _preset_profile(str(stops[i + 1][1])), t)
	return _preset_profile("Night")


func _apply_atmosphere(hour: float, raining: bool, force_golden: bool) -> void:
	if sun_light == null or world_env == null or world_env.environment == null:
		return

	# Keep indoor brightness completely isolated from exterior night/storm lighting
	if is_indoors:
		return

	var env := world_env.environment
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY

	var show_rain := raining and not is_indoors
	if rain_particles:
		rain_particles.emitting = show_rain
		rain_particles.visible = show_rain

	# Wet / glossy road tuning during rain
	for i in range(road_materials.size()):
		var mat := road_materials[i]
		if is_instance_valid(mat):
			mat.roughness = 0.16 if raining else _orig_road_roughness[i]

	var prof: Dictionary
	var sdir: Vector3
	var mdir: Vector3

	if raining:
		prof = _preset_profile("Rain")
		sdir = _dir_from_elev_azim(42.0, -35.0)
		mdir = (-sdir).normalized()
	elif current_mode == "Sunny" and not force_golden:
		prof = _preset_profile("Sunny")
		sdir = _dir_from_elev_azim(58.0, -28.0)
		mdir = _dir_from_elev_azim(-42.0, 150.0)
	elif current_mode == "Morning" and not force_golden:
		prof = _preset_profile("Morning")
		sdir = _dir_from_elev_azim(16.0, 72.0)
		mdir = _dir_from_elev_azim(-16.0, -108.0)
	elif current_mode == "Golden" or force_golden:
		prof = _preset_profile("Golden")
		sdir = _dir_from_elev_azim(5.0, -68.0)
		mdir = _dir_from_elev_azim(22.0, 110.0)
	elif current_mode == "Night":
		prof = _preset_profile("Night")
		mdir = _dir_from_elev_azim(36.0, 34.0)
		sdir = (-mdir).normalized()
	else:
		# Continuous 360-degree 24h orbital path: Sunrise (+X) -> Noon (+Y) -> Sunset (-X) -> Moon (-sun)
		prof = _sample_cycle_profile(hour)
		var theta := ((hour - 6.0) / 24.0) * TAU
		sdir = Vector3(cos(theta), sin(theta) * 0.85, -0.34 * absf(sin(theta)) - 0.18).normalized()
		mdir = (-sdir).normalized()

	# Fog disabled cleanly in all clear modes; subtle atmospheric distance mist ONLY during Rain; dense teal fog when camera is underwater
	if is_camera_underwater:
		env.fog_enabled = true
		env.volumetric_fog_enabled = false
		env.fog_light_color = Color(0.05, 0.25, 0.38)
		env.fog_density = 0.045
		env.fog_aerial_perspective = 0.0
	elif raining:
		env.fog_enabled = true
		env.volumetric_fog_enabled = false
		env.fog_light_color = Color(0.46, 0.52, 0.60)
		env.fog_density = 0.0012
		env.fog_aerial_perspective = 0.15
	else:
		env.fog_enabled = false
		env.volumetric_fog_enabled = false
		env.fog_aerial_perspective = 0.0

	# Align SunLight & MoonLight with exact celestial directions
	var sun_active := float(prof["sun_energy"]) > 0.02 and (sdir.y > -0.02 or raining)
	sun_light.visible = sun_active
	sun_light.light_color = prof["sun_col"]
	sun_light.light_energy = float(prof["sun_energy"]) if sun_active else 0.0
	_aim_directional_from_sky_dir(sun_light, sdir)

	if moon_light:
		var moon_active := float(prof["moon_energy"]) > 0.02 and float(prof["moon_strength"]) > 0.15 and mdir.y > 0.02 and not raining
		moon_light.visible = moon_active
		moon_light.light_color = Color(0.45, 0.74, 1.0)
		moon_light.light_energy = float(prof["moon_energy"]) if moon_active else 0.0
		_aim_directional_from_sky_dir(moon_light, mdir)

	if fill_light:
		fill_light.visible = true
		fill_light.light_color = prof["fill_col"]
		fill_light.light_energy = float(prof["fill_energy"])
		_aim_directional_from_sky_dir(fill_light, Vector3(-sdir.x, 0.45, -sdir.z))

	env.ambient_light_color = prof["amb_col"]
	env.ambient_light_sky_contribution = 0.85
	env.ambient_light_energy = float(prof["amb_energy"])

	if sky_mat:
		sky_mat.set_shader_parameter("sun_dir", sdir)
		sky_mat.set_shader_parameter("moon_dir", mdir)
		sky_mat.set_shader_parameter("sky_zenith", prof["zenith"])
		sky_mat.set_shader_parameter("sky_mid", prof["mid"])
		sky_mat.set_shader_parameter("sky_horizon", prof["horizon"])
		sky_mat.set_shader_parameter("ground_color", prof["ground"])
		sky_mat.set_shader_parameter("sun_color", prof["sun_col"])
		sky_mat.set_shader_parameter("sun_strength", float(prof["sun_strength"]))
		sky_mat.set_shader_parameter("sun_size", float(prof["sun_size"]))
		sky_mat.set_shader_parameter("moon_strength", float(prof["moon_strength"]))
		sky_mat.set_shader_parameter("star_strength", float(prof["star_strength"]))
		sky_mat.set_shader_parameter("cloud_coverage", float(prof["cloud_cov"]))
		sky_mat.set_shader_parameter("cloud_dark_color", prof["cloud_dark"])
		sky_mat.set_shader_parameter("cloud_lit_color", prof["cloud_lit"])
		sky_mat.set_shader_parameter("godray_strength", float(prof["godray"]))

	if campus_builder_ref and campus_builder_ref.get("water_materials") != null:
		var refl_col: Color = (prof["horizon"] as Color).lerp(prof["mid"] as Color, 0.45)
		for wmat in campus_builder_ref.get("water_materials"):
			if is_instance_valid(wmat):
				wmat.set_shader_parameter("sky_reflect_color", Vector3(refl_col.r, refl_col.g, refl_col.b))

	_set_lights_night_boost(float(prof["light_mult"]) > 1.05, float(prof["light_mult"]))


func _set_lights_night_boost(boosted: bool, mult: float) -> void:
	for l in shop_lights:
		if is_instance_valid(l):
			var base_e := float(l.get_meta("base_energy", 2.8))
			var effective_mult := maxf(mult, 1.0) if bool(l.get_meta("is_tunnel_light", false)) else mult
			l.light_energy = base_e * effective_mult
	var is_night_win := boosted and mult >= 1.5
	for wm in night_window_mats:
		if is_instance_valid(wm):
			wm.emission_enabled = is_night_win
			if is_night_win:
				wm.emission = Color(1.0, 0.84, 0.56)
				wm.emission_energy_multiplier = 0.65
