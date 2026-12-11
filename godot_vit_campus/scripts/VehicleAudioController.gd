extends Node3D
class_name VehicleAudioController

## Multi-layer 3D vehicle sound engine for Supercars, Sedans, Ambulances, Buses/Shuttles,
## Sport Motorbikes, Campus Scooters, and Bicycles, with DCT ignition-cut shifts, rev-match
## blips, Doppler 3D tracking, and dynamic Subway tunnel reverb.

const AUDIO_DIR := "res://assets/audio/vehicles/"
const MAX_AUDIBLE_DIST := 85.0

var vehicle_ref: Node = null
var profile: String = "supercar"

var _p_idle: AudioStreamPlayer3D
var _p_mid: AudioStreamPlayer3D
var _p_high: AudioStreamPlayer3D
var _p_oneshot: AudioStreamPlayer3D
var _p_horn: AudioStreamPlayer3D
var _p_siren: AudioStreamPlayer3D
var _p_screech: AudioStreamPlayer3D

var _streams: Dictionary = {}
var _siren_active: bool = false
var _was_driving: bool = false
var _engine_fade: float = 0.0
var _prev_gear: int = 1
var _ign_cut_timer: float = 0.0
var _rev_match_timer: float = 0.0
var _was_high_throttle: bool = false
var _prev_speed_kmh: float = 0.0
var _airbrake_cd: float = 0.0
var _crackle_cd: float = 0.0
var _prev_cycle_band: int = 0
var _prev_braking: bool = false
var _tunnel_wet: float = 0.04
var _lpf_hz: float = 16000.0


func setup(vehicle_node: Node, vehicle_type: String) -> void:
	vehicle_ref = vehicle_node
	profile = _resolve_profile(vehicle_type)
	_preload_profile_streams()
	_create_players()
	if vehicle_ref:
		_prev_gear = int(vehicle_ref.get("current_gear")) if vehicle_ref.get("current_gear") != null else 1


func _resolve_profile(vtype: String) -> String:
	match vtype:
		"supercar":
			return "supercar"
		"sedan", "boat":
			return "sedan"
		"ambulance":
			return "ambulance"
		"campus_bus", "shuttle_bus":
			return "bus"
		"motorbike":
			return "bike"
		"scooter":
			return "scooter"
		"bicycle":
			return "cycle"
		"helicopter":
			return "helicopter"
		_:
			return "sedan"


func _load_wav(fname: String, loop: bool = false) -> AudioStream:
	if fname.is_empty():
		return null
	var path := AUDIO_DIR + fname
	if not ResourceLoader.exists(path):
		return null
	var st := ResourceLoader.load(path)
	if st is AudioStreamWAV:
		var wav := st as AudioStreamWAV
		if loop and wav.loop_mode == AudioStreamWAV.LOOP_DISABLED:
			wav = wav.duplicate() as AudioStreamWAV
			wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
			wav.loop_begin = 0
			var byte_len := wav.data.size()
			if byte_len > 2:
				wav.loop_end = int(byte_len / 2)
		return wav
	return st


func _preload_profile_streams() -> void:
	_streams["screech"] = _load_wav("tire_screech.wav", true)
	match profile:
		"supercar":
			_streams["idle"] = _load_wav("supercar_idle.wav", true)
			_streams["mid"] = _load_wav("supercar_mid.wav", true)
			_streams["high"] = _load_wav("supercar_high.wav", true)
			_streams["shift_up"] = _load_wav("supercar_shift_up.wav", false)
			_streams["shift_down"] = _load_wav("supercar_shift_down.wav", false)
			_streams["startup"] = _load_wav("supercar_startup.wav", false)
			_streams["crackle"] = _load_wav("exhaust_crackle.wav", false)
			_streams["horn"] = _load_wav("horn_car.wav", false)
		"sedan":
			_streams["idle"] = _load_wav("sedan_idle.wav", true)
			_streams["mid"] = _load_wav("sedan_mid.wav", true)
			_streams["high"] = _load_wav("sedan_high.wav", true)
			_streams["shift_up"] = _load_wav("sedan_shift.wav", false)
			_streams["shift_down"] = _load_wav("sedan_shift.wav", false)
			_streams["horn"] = _load_wav("horn_car.wav", false)
		"ambulance":
			_streams["idle"] = _load_wav("sedan_idle.wav", true)
			_streams["mid"] = _load_wav("sedan_mid.wav", true)
			_streams["high"] = _load_wav("sedan_high.wav", true)
			_streams["shift_up"] = _load_wav("sedan_shift.wav", false)
			_streams["shift_down"] = _load_wav("sedan_shift.wav", false)
			_streams["siren"] = _load_wav("ambulance_siren.wav", true)
			_streams["horn"] = _load_wav("horn_car.wav", false)
		"bus":
			_streams["idle"] = _load_wav("bus_idle.wav", true)
			_streams["mid"] = _load_wav("bus_load.wav", true)
			_streams["high"] = _load_wav("bus_load.wav", true)
			_streams["shift_up"] = _load_wav("bus_shift.wav", false)
			_streams["shift_down"] = _load_wav("bus_shift.wav", false)
			_streams["airbrake"] = _load_wav("bus_airbrake.wav", false)
			_streams["horn"] = _load_wav("horn_bus.wav", false)
		"bike":
			_streams["idle"] = _load_wav("bike_idle.wav", true)
			_streams["mid"] = _load_wav("bike_mid.wav", true)
			_streams["high"] = _load_wav("bike_high.wav", true)
			_streams["shift_up"] = _load_wav("bike_shift_up.wav", false)
			_streams["shift_down"] = _load_wav("bike_shift_down.wav", false)
			_streams["crackle"] = _load_wav("exhaust_crackle.wav", false)
			_streams["horn"] = _load_wav("horn_bike.wav", false)
		"scooter":
			_streams["idle"] = _load_wav("scooter_idle.wav", true)
			_streams["mid"] = _load_wav("scooter_cvt.wav", true)
			_streams["high"] = _load_wav("scooter_cvt.wav", true)
			_streams["horn"] = _load_wav("horn_bike.wav", false)
		"cycle":
			_streams["idle"] = _load_wav("cycle_pedal.wav", true)
			_streams["mid"] = _load_wav("cycle_freehub.wav", true)
			_streams["siren"] = _load_wav("cycle_brake.wav", true)
			_streams["shift_up"] = _load_wav("cycle_shift.wav", false)
			_streams["shift_down"] = _load_wav("cycle_shift.wav", false)
			_streams["horn"] = _load_wav("cycle_bell.wav", false)
		"helicopter":
			_streams["idle"] = _load_wav("heli_rotor_idle.wav", true)
			_streams["mid"] = _load_wav("heli_rotor_flight.wav", true)
			_streams["high"] = _load_wav("heli_turbine.wav", true)
			_streams["startup"] = _load_wav("heli_startup.wav", false)
			_streams["horn"] = _load_wav("heli_horn.wav", false)


func _make_player3d(player_name: String, bus_name: StringName, stream: AudioStream = null) -> AudioStreamPlayer3D:
	var p := AudioStreamPlayer3D.new()
	p.name = player_name
	p.bus = bus_name
	p.max_distance = MAX_AUDIBLE_DIST
	p.unit_size = 7.0
	p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
	p.doppler_tracking = AudioStreamPlayer3D.DOPPLER_TRACKING_PHYSICS_STEP
	p.volume_db = -80.0
	if stream != null:
		p.stream = stream
	add_child(p)
	return p


func _create_players() -> void:
	_p_idle = _make_player3d("IdleLayer", &"Vehicles", _streams.get("idle"))
	_p_mid = _make_player3d("MidLayer", &"Vehicles", _streams.get("mid"))
	_p_high = _make_player3d("HighLayer", &"Vehicles", _streams.get("high"))
	_p_oneshot = _make_player3d("OneShotSFX", &"SFX")
	_p_oneshot.volume_db = 0.0
	_p_horn = _make_player3d("HornPlayer", &"SFX", _streams.get("horn"))
	_p_horn.volume_db = -1.0
	_p_siren = _make_player3d("AuxLoopPlayer", &"SFX", _streams.get("siren"))
	_p_screech = _make_player3d("TireScreechPlayer", &"SFX", _streams.get("screech"))


func on_driver_entered() -> void:
	_was_driving = true
	_engine_fade = 0.15
	if profile != "cycle":
		var st := _streams.get("startup") as AudioStream
		if st != null:
			_play_oneshot(st, -2.0, 1.0)
	_ensure_loops_playing(true)


func on_driver_exited() -> void:
	_was_driving = false
	_siren_active = false
	if _p_siren and _p_siren.playing:
		_p_siren.stop()


func trigger_horn_or_bell() -> void:
	if profile == "ambulance":
		_siren_active = not _siren_active
		if _p_siren:
			if _siren_active:
				if not _p_siren.playing:
					_p_siren.volume_db = -3.0
					_p_siren.play()
			else:
				_p_siren.stop()
		return

	var h_stream := _streams.get("horn") as AudioStream
	if h_stream != null and _p_horn:
		_p_horn.stream = h_stream
		_p_horn.volume_db = -1.5 if profile == "cycle" else -2.5
		_p_horn.pitch_scale = 1.0
		_p_horn.play()


func _play_oneshot(stream: AudioStream, vol_db: float = -2.0, pitch: float = 1.0) -> void:
	if stream == null or _p_oneshot == null:
		return
	_p_oneshot.stream = stream
	_p_oneshot.volume_db = vol_db
	_p_oneshot.pitch_scale = pitch
	_p_oneshot.play()


func _ensure_loops_playing(should_play: bool) -> void:
	for p in [_p_idle, _p_mid, _p_high]:
		if p == null or p.stream == null:
			continue
		if should_play:
			if not p.playing:
				p.play()
		elif p.playing:
			p.stop()


func _physics_process(delta: float) -> void:
	if vehicle_ref == null or not is_instance_valid(vehicle_ref):
		return

	_ign_cut_timer = maxf(0.0, _ign_cut_timer - delta)
	_rev_match_timer = maxf(0.0, _rev_match_timer - delta)
	_airbrake_cd = maxf(0.0, _airbrake_cd - delta)
	_crackle_cd = maxf(0.0, _crackle_cd - delta)

	var is_driving: bool = (vehicle_ref.get("driver_active") == true)
	var is_ai: bool = (vehicle_ref.get("is_ai_loop") == true) and not is_driving
	var spd_kmh := float(vehicle_ref.call("get_speed_kmh")) if vehicle_ref.has_method("get_speed_kmh") else (float(vehicle_ref.get("speed_kmh")) if vehicle_ref.get("speed_kmh") != null else 0.0)
	var rpm_norm := float(vehicle_ref.call("get_rpm_normalized")) if vehicle_ref.has_method("get_rpm_normalized") else clampf(spd_kmh / 120.0, 0.0, 1.0)
	var gear := int(vehicle_ref.get("current_gear")) if vehicle_ref.get("current_gear") != null else 1
	var throttle := absf(float(vehicle_ref.get("throttle_input"))) if vehicle_ref.get("throttle_input") != null else (1.0 if spd_kmh > 1.0 else 0.0)
	var is_braking: bool = (vehicle_ref.get("is_braking") == true)
	var is_drifting: bool = (vehicle_ref.get("is_drifting") == true)

	if is_driving and not _was_driving:
		on_driver_entered()
	elif not is_driving and _was_driving:
		on_driver_exited()

	# Spatial activation culling for AI / parked vehicles (keeps CPU near zero)
	var cam := get_viewport().get_camera_3d()
	var dist_to_cam := cam.global_position.distance_to(global_position) if cam else 0.0
	var max_dist := 160.0 if profile == "helicopter" else MAX_AUDIBLE_DIST
	var ai_audible := is_ai and dist_to_cam <= max_dist
	var heli_spool := (profile == "helicopter" and vehicle_ref.get("rotor_rpm") != null and float(vehicle_ref.get("rotor_rpm")) > 0.04 and dist_to_cam <= max_dist)

	if is_driving or ai_audible or heli_spool:
		var target_fade := float(vehicle_ref.get("rotor_rpm")) if (heli_spool and not is_driving) else 1.0
		_engine_fade = move_toward(_engine_fade, clampf(target_fade, 0.25 if is_driving else 0.0, 1.0), delta * 3.0)
	else:
		_engine_fade = move_toward(_engine_fade, 0.0, delta * 2.2)

	if _engine_fade <= 0.01:
		_ensure_loops_playing(false)
		if _p_screech and _p_screech.playing:
			_p_screech.stop()
		_prev_speed_kmh = spd_kmh
		_prev_gear = gear
		return

	if profile == "cycle":
		_update_bicycle_audio(delta, spd_kmh, throttle, is_braking)
	elif profile == "helicopter":
		_update_helicopter_audio(delta, spd_kmh)
	else:
		_update_engine_audio(delta, is_driving, is_ai, spd_kmh, rpm_norm, gear, throttle, is_braking, is_drifting)

	if is_driving:
		_update_bus_effects(delta, throttle, global_position)

	_prev_speed_kmh = spd_kmh
	_prev_gear = gear
	_prev_braking = is_braking


func _update_engine_audio(
	delta: float,
	is_driving: bool,
	is_ai: bool,
	spd_kmh: float,
	rpm_norm: float,
	gear: int,
	throttle: float,
	is_braking: bool,
	is_drifting: bool
) -> void:
	_ensure_loops_playing(true)

	# AI buses simulate smooth cruise RPM + stop air-brake hiss
	if is_ai:
		var cruising := spd_kmh > 1.5
		rpm_norm = 0.42 if cruising else 0.08
		throttle = 0.65 if cruising else 0.0
		if profile == "bus" and _prev_speed_kmh > 5.0 and spd_kmh <= 2.0 and _airbrake_cd <= 0.0:
			_play_oneshot(_streams.get("airbrake"), -4.5, 1.0)
			_airbrake_cd = 2.8

	# Discrete Gear Shift Detection (skip CVT scooter)
	if is_driving and profile != "scooter":
		if gear > _prev_gear:
			_ign_cut_timer = 0.065
			_play_oneshot(_streams.get("shift_up"), -1.5, randf_range(0.97, 1.03))
		elif gear < _prev_gear:
			_rev_match_timer = 0.22
			_play_oneshot(_streams.get("shift_down"), -2.0, randf_range(0.96, 1.04))

	# High-RPM lift-off overrun crackles on Supercar & Sportbike
	if is_driving and (profile == "supercar" or profile == "bike"):
		if throttle > 0.45 and rpm_norm > 0.62:
			_was_high_throttle = true
		elif throttle < 0.15 and _was_high_throttle:
			_was_high_throttle = false
			if _crackle_cd <= 0.0 and rpm_norm > 0.42:
				_play_oneshot(_streams.get("crackle"), -4.0, randf_range(0.94, 1.06))
				_crackle_cd = 0.95
		elif rpm_norm < 0.30:
			_was_high_throttle = false

	# Bus pneumatic air-brake hiss on heavy braking or stopping
	if is_driving and profile == "bus":
		var hard_brake := (is_braking and not _prev_braking and spd_kmh > 14.0) or (_prev_speed_kmh > 6.5 and spd_kmh <= 2.5)
		if hard_brake and _airbrake_cd <= 0.0:
			_play_oneshot(_streams.get("airbrake"), -2.0, randf_range(0.96, 1.04))
			_airbrake_cd = 2.2

	# 3-Layer Crossfade (Idle -> Mid -> High) + DCT Cut & Rev-Match
	var idle_w := clampf(1.0 - rpm_norm * 2.2, 0.0, 1.0)
	var mid_w := clampf(1.0 - absf(rpm_norm - 0.48) * 2.3, 0.0, 1.0)
	var high_w := clampf((rpm_norm - 0.42) * 1.75, 0.0, 1.0)
	if profile == "scooter":
		# CVT smooth sweep without multi-band shift notch
		var cvt_t := clampf(spd_kmh / 78.0, 0.0, 1.0)
		idle_w = clampf(1.0 - cvt_t * 1.8, 0.05, 1.0)
		mid_w = clampf(cvt_t * 1.2, 0.0, 1.0)
		high_w = 0.0

	var load_boost_db := throttle * 3.0
	var cut_dip_db := -14.0 if _ign_cut_timer > 0.0 else 0.0
	var is_deep_car := (profile == "supercar" or profile == "sedan")
	var bass_gain_db := 2.5 if is_deep_car else 0.0
	var base_gain := (-6.0 if is_ai else -2.5) + linear_to_db(maxf(_engine_fade, 0.001)) + cut_dip_db
	var rev_spike := 0.24 * (_rev_match_timer / 0.22) if _rev_match_timer > 0.0 else 0.0
	var cut_pitch := 0.86 if _ign_cut_timer > 0.0 else 1.0

	if _p_idle:
		var target_idle_db := base_gain + bass_gain_db + linear_to_db(maxf(idle_w, 0.001))
		var idle_pitch := (0.80 + rpm_norm * 0.48) if is_deep_car else (0.88 + rpm_norm * 0.55)
		_p_idle.volume_db = lerpf(_p_idle.volume_db, clampf(target_idle_db, -65.0, 3.0), clampf(delta * 14.0, 0.0, 1.0))
		_p_idle.pitch_scale = clampf((idle_pitch + rev_spike) * cut_pitch, 0.62, 1.85)

	if _p_mid:
		var mid_pitch := (0.76 + (clampf(spd_kmh / 78.0, 0.0, 1.0) * 0.95)) if profile == "scooter" else ((0.74 + rpm_norm * 0.62) if is_deep_car else (0.78 + rpm_norm * 0.72))
		var target_mid_db := base_gain + bass_gain_db * 0.6 + load_boost_db + linear_to_db(maxf(mid_w, 0.001))
		_p_mid.volume_db = lerpf(_p_mid.volume_db, clampf(target_mid_db, -65.0, 3.0), clampf(delta * 14.0, 0.0, 1.0))
		_p_mid.pitch_scale = clampf((mid_pitch + rev_spike) * cut_pitch, 0.62, 2.05)

	if _p_high:
		var high_pitch := (0.74 + rpm_norm * 0.72) if is_deep_car else (0.76 + rpm_norm * 0.88)
		var target_high_db := base_gain + load_boost_db + linear_to_db(maxf(high_w, 0.001))
		_p_high.volume_db = lerpf(_p_high.volume_db, clampf(target_high_db, -65.0, 2.5), clampf(delta * 14.0, 0.0, 1.0))
		_p_high.pitch_scale = clampf((high_pitch + rev_spike) * cut_pitch, 0.62, 2.25)

	# Tire screech on drift / handbrake slide
	if _p_screech and _p_screech.stream:
		if is_drifting and is_driving:
			if not _p_screech.playing:
				_p_screech.play()
			_p_screech.volume_db = lerpf(_p_screech.volume_db, -6.0, clampf(delta * 12.0, 0.0, 1.0))
			_p_screech.pitch_scale = clampf(0.88 + clampf(spd_kmh / 95.0, 0.0, 0.45), 0.85, 1.35)
		elif _p_screech.playing:
			_p_screech.volume_db = lerpf(_p_screech.volume_db, -60.0, clampf(delta * 10.0, 0.0, 1.0))
			if _p_screech.volume_db < -50.0:
				_p_screech.stop()


func _update_helicopter_audio(delta: float, spd_kmh: float) -> void:
	# _p_idle = heli_rotor_idle, _p_mid = heli_rotor_flight (heavy blade chop), _p_high = heli_turbine whine
	_ensure_loops_playing(true)
	var rpm := clampf(float(vehicle_ref.get("rotor_rpm")), 0.0, 1.0) if vehicle_ref.get("rotor_rpm") != null else 0.75
	var climb_vel := absf(float(vehicle_ref.get("velocity").y)) if vehicle_ref.get("velocity") != null else 0.0
	var load := clampf(spd_kmh / 120.0 + climb_vel / 18.0, 0.0, 0.65)

	var idle_w := clampf(1.0 - maxf(rpm - 0.35, 0.0) * 1.8, 0.0, 1.0)
	var flight_w := clampf((rpm - 0.30) * 1.45, 0.0, 1.0)
	var turb_w := clampf(rpm * 0.62, 0.0, 0.62)
	var base_gain := -1.5 + linear_to_db(maxf(_engine_fade, 0.001))

	if _p_idle:
		_p_idle.volume_db = lerpf(_p_idle.volume_db, clampf(base_gain + linear_to_db(maxf(idle_w, 0.001)), -65.0, 2.0), clampf(delta * 10.0, 0.0, 1.0))
		_p_idle.pitch_scale = clampf(0.55 + rpm * 0.65, 0.45, 1.25)

	if _p_mid:
		_p_mid.volume_db = lerpf(_p_mid.volume_db, clampf(base_gain + load * 2.5 + linear_to_db(maxf(flight_w, 0.001)), -65.0, 3.0), clampf(delta * 10.0, 0.0, 1.0))
		_p_mid.pitch_scale = clampf(0.78 + rpm * 0.28 + load * 0.14, 0.65, 1.25)

	if _p_high:
		_p_high.volume_db = lerpf(_p_high.volume_db, clampf(base_gain - 9.5 + linear_to_db(maxf(turb_w, 0.001)), -65.0, -5.0), clampf(delta * 10.0, 0.0, 1.0))
		_p_high.pitch_scale = clampf(0.65 + rpm * 0.42 + load * 0.08, 0.55, 1.25)


func _update_bicycle_audio(delta: float, spd_kmh: float, throttle: float, is_braking: bool) -> void:
	# Pure mechanical acoustics: _p_idle = cycle_pedal, _p_mid = cycle_freehub, _p_high = muted
	if _p_high and _p_high.playing:
		_p_high.stop()

	var spd_t := clampf(spd_kmh / 38.0, 0.0, 1.2)
	var pedaling := throttle > 0.1 and spd_kmh > 0.8
	var coasting := (throttle <= 0.1) and spd_kmh > 2.0

	if _p_idle and _p_idle.stream:
		if pedaling:
			if not _p_idle.playing:
				_p_idle.play()
			_p_idle.volume_db = lerpf(_p_idle.volume_db, -6.5, clampf(delta * 12.0, 0.0, 1.0))
			_p_idle.pitch_scale = clampf(0.75 + spd_t * 0.85, 0.65, 1.85)
		else:
			_p_idle.volume_db = lerpf(_p_idle.volume_db, -65.0, clampf(delta * 14.0, 0.0, 1.0))
			if _p_idle.volume_db < -55.0 and _p_idle.playing:
				_p_idle.stop()

	if _p_mid and _p_mid.stream:
		if coasting:
			if not _p_mid.playing:
				_p_mid.play()
			_p_mid.volume_db = lerpf(_p_mid.volume_db, -5.5, clampf(delta * 12.0, 0.0, 1.0))
			_p_mid.pitch_scale = clampf(0.70 + spd_t * 0.85, 0.65, 1.85)
		else:
			_p_mid.volume_db = lerpf(_p_mid.volume_db, -65.0, clampf(delta * 14.0, 0.0, 1.0))
			if _p_mid.volume_db < -55.0 and _p_mid.playing:
				_p_mid.stop()

	var band := clampi(int(floor(spd_kmh / 10.0)), 0, 4)
	if band != _prev_cycle_band and spd_kmh > 4.0:
		_play_oneshot(_streams.get("shift_up"), -4.5, 1.0)
	_prev_cycle_band = band

	if _p_siren and _p_siren.stream:
		if is_braking and spd_kmh > 4.0:
			if not _p_siren.playing:
				_p_siren.play()
			_p_siren.volume_db = lerpf(_p_siren.volume_db, -9.0, clampf(delta * 14.0, 0.0, 1.0))
		else:
			_p_siren.volume_db = lerpf(_p_siren.volume_db, -65.0, clampf(delta * 16.0, 0.0, 1.0))
			if _p_siren.volume_db < -55.0 and _p_siren.playing:
				_p_siren.stop()


func _is_inside_tunnel(pos: Vector3) -> bool:
	# Chandra Ave Subway (x: -72..-54, z: -280..-224)
	if pos.x >= -72.0 and pos.x <= -54.0 and pos.z >= -280.0 and pos.z <= -224.0:
		return true
	# S1 Deep Tunnel (x: 940..960, z: -386..-130)
	if pos.x >= 940.0 and pos.x <= 960.0 and pos.z >= -386.0 and pos.z <= -130.0:
		return true
	# S2 / Mother Teresa Underpass (x: 470..490, z: -274..-240)
	if pos.x >= 470.0 and pos.x <= 490.0 and pos.z >= -274.0 and pos.z <= -240.0:
		return true
	return false


func _update_bus_effects(delta: float, throttle: float, pos: Vector3) -> void:
	var target_lpf := lerpf(4200.0, 19000.0, clampf(throttle, 0.0, 1.0))
	if profile == "supercar" or profile == "bike":
		target_lpf = lerpf(6200.0, 20000.0, clampf(throttle, 0.0, 1.0))
	_lpf_hz = lerpf(_lpf_hz, target_lpf, clampf(delta * 8.0, 0.0, 1.0))

	var target_wet := 0.38 if _is_inside_tunnel(pos) else 0.04
	_tunnel_wet = lerpf(_tunnel_wet, target_wet, clampf(delta * 6.0, 0.0, 1.0))

	var veh_idx := AudioServer.get_bus_index(&"Vehicles")
	if veh_idx >= 0:
		var lpf := AudioServer.get_bus_effect(veh_idx, 0) as AudioEffectLowPassFilter
		if lpf:
			lpf.cutoff_hz = _lpf_hz
		var rev := AudioServer.get_bus_effect(veh_idx, 1) as AudioEffectReverb
		if rev:
			rev.wet = _tunnel_wet

	var sfx_idx := AudioServer.get_bus_index(&"SFX")
	if sfx_idx >= 0:
		var sfx_rev := AudioServer.get_bus_effect(sfx_idx, 0) as AudioEffectReverb
		if sfx_rev:
			sfx_rev.wet = _tunnel_wet * 0.85
