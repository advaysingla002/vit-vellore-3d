extends CanvasLayer
class_name CampusHUD

const MINIMAP_SCRIPT := preload("res://scripts/GTAMinimap.gd")
const GARAGE_MENU_SCRIPT := preload("res://scripts/GarageMenu.gd")

@onready var telemetry_label: Label = $TopLeftPanel/Margin/VBox/TelemetryLabel
@onready var zone_label: Label = $TopLeftPanel/Margin/VBox/ZoneLabel
@onready var interact_prompt: Label = $InteractPrompt
@onready var speed_panel: PanelContainer = $SpeedPanel
@onready var speed_label: Label = $SpeedPanel/Margin/SpeedLabel
@onready var toast_label: Label = $ToastLabel
@onready var pause_panel: PanelContainer = $PauseOverlay
@onready var tod_slider: HSlider = $PauseOverlay/Margin/VBox/TodRow/TodSlider
@onready var tod_value: Label = $PauseOverlay/Margin/VBox/TodRow/TodValue
@onready var master_vol_slider: HSlider = get_node_or_null("PauseOverlay/Margin/VBox/MasterVolRow/MasterVolSlider")
@onready var master_vol_value: Label = get_node_or_null("PauseOverlay/Margin/VBox/MasterVolRow/MasterVolValue")
@onready var veh_vol_slider: HSlider = get_node_or_null("PauseOverlay/Margin/VBox/VehVolRow/VehVolSlider")
@onready var veh_vol_value: Label = get_node_or_null("PauseOverlay/Margin/VBox/VehVolRow/VehVolValue")
@onready var teleport_select: OptionButton = $PauseOverlay/Margin/VBox/TeleportRow/TeleportOption
@onready var vsync_check: CheckButton = $PauseOverlay/Margin/VBox/VsyncCheck
@onready var btn_ultra: Button = $PauseOverlay/Margin/VBox/PresetsRow/UltraBtn
@onready var btn_high: Button = $PauseOverlay/Margin/VBox/PresetsRow/HighBtn
@onready var btn_perf: Button = $PauseOverlay/Margin/VBox/PresetsRow/PerfBtn
@onready var btn_teleport: Button = $PauseOverlay/Margin/VBox/TeleportRow/TeleportBtn
@onready var btn_resume: Button = $PauseOverlay/Margin/VBox/ActionsRow/ResumeBtn
@onready var btn_quit: Button = $PauseOverlay/Margin/VBox/ActionsRow/QuitBtn

@onready var btn_w_morning: Button = $PauseOverlay/Margin/VBox/WeatherRow/MorningBtn
@onready var btn_w_sunny: Button = $PauseOverlay/Margin/VBox/WeatherRow/SunnyBtn
@onready var btn_w_golden: Button = $PauseOverlay/Margin/VBox/WeatherRow/GoldenBtn
@onready var btn_w_rain: Button = $PauseOverlay/Margin/VBox/WeatherRow/RainBtn
@onready var btn_w_night: Button = $PauseOverlay/Margin/VBox/WeatherRow/NightBtn
@onready var btn_w_cycle: Button = $PauseOverlay/Margin/VBox/WeatherRow/CycleBtn

var campus_builder: CampusBuilder
var weather_controller: WeatherController
var interior_manager: InteriorManager
var player: PlayerController
var npc_population: Node = null
var vehicle_spawner: Node = null
var minimap: Control = null
var garage_menu: Control = null
var underwater_tint_rect: ColorRect = null
var _toast_timer: float = 0.0
var _landmark_positions: Array[Vector3] = []


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_build_underwater_overlay()
	_build_minimap()
	_build_garage_menu()
	if btn_ultra:
		btn_ultra.pressed.connect(_on_preset_ultra_pressed)
	if btn_high:
		btn_high.pressed.connect(_on_preset_high_pressed)
	if btn_perf:
		btn_perf.pressed.connect(_on_preset_perf_pressed)
	if vsync_check:
		vsync_check.toggled.connect(_on_vsync_toggled)
	if tod_slider:
		tod_slider.value_changed.connect(_on_tod_changed)
	if master_vol_slider:
		master_vol_slider.value_changed.connect(_on_master_vol_changed)
		_on_master_vol_changed(master_vol_slider.value)
	if veh_vol_slider:
		veh_vol_slider.value_changed.connect(_on_veh_vol_changed)
		_on_veh_vol_changed(veh_vol_slider.value)
	if btn_teleport:
		btn_teleport.pressed.connect(_on_teleport_pressed)
	if btn_resume:
		btn_resume.pressed.connect(_on_resume_pressed)
	if btn_quit:
		btn_quit.pressed.connect(_on_quit_pressed)

	if btn_w_morning:
		btn_w_morning.pressed.connect(func(): _pick_weather("Morning"))
	if btn_w_sunny:
		btn_w_sunny.pressed.connect(func(): _pick_weather("Sunny"))
	if btn_w_golden:
		btn_w_golden.pressed.connect(func(): _pick_weather("Golden"))
	if btn_w_rain:
		btn_w_rain.pressed.connect(func(): _pick_weather("Rain"))
	if btn_w_night:
		btn_w_night.pressed.connect(func(): _pick_weather("Night"))
	if btn_w_cycle:
		btn_w_cycle.pressed.connect(func(): _pick_weather("Cycle"))


func _build_underwater_overlay() -> void:
	underwater_tint_rect = ColorRect.new()
	underwater_tint_rect.name = "UnderwaterScreenTint"
	underwater_tint_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	underwater_tint_rect.color = Color(0.04, 0.34, 0.50, 0.34)
	underwater_tint_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	underwater_tint_rect.visible = false
	add_child(underwater_tint_rect)
	move_child(underwater_tint_rect, 0)


func _build_minimap() -> void:
	if minimap != null:
		return
	minimap = MINIMAP_SCRIPT.new() as Control
	if minimap:
		minimap.name = "GTAMinimap"
		add_child(minimap)


func set_underwater_overlay(active: bool) -> void:
	if underwater_tint_rect:
		underwater_tint_rect.visible = active


func set_map_open(open: bool) -> void:
	if minimap and minimap.has_method("set_full_map_open"):
		minimap.call("set_full_map_open", open)


func _build_garage_menu() -> void:
	if garage_menu != null:
		return
	garage_menu = GARAGE_MENU_SCRIPT.new() as Control
	if garage_menu:
		garage_menu.name = "GarageMenu"
		add_child(garage_menu)


func set_garage_open(open: bool) -> void:
	if garage_menu and garage_menu.has_method("set_open"):
		garage_menu.call("set_open", open)


func setup(
	builder: CampusBuilder,
	player_ref: PlayerController,
	weather_ref: WeatherController = null,
	interior_ref: InteriorManager = null,
	npc_ref: Node = null,
	vspawn_ref: Node = null
) -> void:
	campus_builder = builder
	player = player_ref
	weather_controller = weather_ref
	interior_manager = interior_ref
	npc_population = npc_ref
	vehicle_spawner = vspawn_ref
	pause_panel.visible = false
	speed_panel.visible = false
	interact_prompt.visible = false
	toast_label.visible = false

	_populate_teleports()
	if vsync_check and campus_builder:
		vsync_check.button_pressed = campus_builder.vsync_enabled
	if minimap and minimap.has_method("setup"):
		minimap.call("setup", campus_builder, player, interior_manager, npc_population, vehicle_spawner, self)
	if garage_menu and garage_menu.has_method("setup"):
		garage_menu.call("setup", vehicle_spawner, campus_builder, player, self)


func _populate_teleports() -> void:
	if teleport_select == null or campus_builder == null:
		return
	teleport_select.clear()
	_landmark_positions.clear()
	teleport_select.add_item("LaFerrari Aperta (Main Gate)")
	_landmark_positions.append(Vector3(0.0, 1.2, 42.0))
	teleport_select.add_item("Helipad (Helicopter)")
	_landmark_positions.append(Vector3(562.0, 1.4, -574.0))
	for lm in campus_builder.landmarks:
		var lm_name := str(lm.get("name", "Campus"))
		var p: Array = lm.get("position", [0.0, 1.5, 0.0])
		teleport_select.add_item(lm_name)
		_landmark_positions.append(Vector3(float(p[0]), float(p[1]), float(p[2])))


func _process(delta: float) -> void:
	var fps := Engine.get_frames_per_second()
	var frame_ms := (1000.0 / maxf(1.0, float(fps)))
	var vram_mb := Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1048576.0
	if telemetry_label:
		var quality_tag := campus_builder.current_quality if campus_builder else "4K Ultra"
		var w_tag := weather_controller.current_mode if weather_controller else "Sunny"
		telemetry_label.text = "%d FPS  |  %.1f ms  |  VRAM %.0f MB  |  %s  |  %s" % [fps, frame_ms, vram_mb, quality_tag, w_tag]

	var ref_pos := Vector3.ZERO
	if player:
		ref_pos = player.active_car.global_position if (player.is_driving and player.active_car) else player.global_position

	if zone_label:
		if interior_manager and not interior_manager.active_interior_id.is_empty():
			zone_label.text = "Inside: %s" % interior_manager.active_interior_name
		elif player and player.is_swimming:
			var depth_m := maxf(0.0, CampusBuilder.VIT_LAKE_SURFACE_Y - player.global_position.y)
			var o2_pct := int(round(float(player.get("oxygen")))) if player.get("oxygen") != null else 100
			if depth_m >= 0.45:
				zone_label.text = "Diving in %s  (Depth %.1fm  |  O2 %d%%)" % [player.water_zone_name, depth_m, o2_pct]
			else:
				zone_label.text = "Swimming in %s  (O2 %d%%)" % [player.water_zone_name, o2_pct]
		elif campus_builder:
			zone_label.text = campus_builder.get_nearest_landmark_name(ref_pos)

	if player:
		if player.is_driving and player.active_car:
			speed_panel.visible = true
			interact_prompt.visible = false
			if player.active_car.get("is_helicopter"):
				var alt_m := int(round(player.active_car.get_altitude_m()))
				speed_label.text = "%d KM/H  |  ALT %d m  |  [Space] Ascend  [Shift] Descend  [WASD] Fly  [H] Horn  [F] Exit" % [
					int(round(player.active_car.get_speed_kmh())),
					alt_m,
				]
			elif player.active_car.get("is_boat"):
				speed_label.text = "%d KM/H  |  %s  |  [WASD] Pilot  [Shift] Boost  [L] Lights  [F] Exit" % [
					int(round(player.active_car.get_speed_kmh())),
					player.active_car.vehicle_name,
				]
			else:
				var spd_i := int(round(player.active_car.get_speed_kmh()))
				var gear_i := int(player.active_car.get_current_gear()) if player.active_car.has_method("get_current_gear") else 1
				var rpm_pct := int(round(player.active_car.get_rpm_normalized() * 100.0)) if player.active_car.has_method("get_rpm_normalized") else 0
				var drift_tag := "  [DRIFT]" if bool(player.active_car.get("is_drifting")) else ""
				var horn_hint := "[H] Siren" if str(player.active_car.get("vehicle_id")) == "ambulance" else ("[H] Bell" if str(player.active_car.get("vehicle_id")) == "bicycle" else "[H] Horn")
				speed_label.text = "%d KM/H  |  G%d  RPM %d%%%s  |  %s  |  [Space] Drift  [Shift] Boost  %s  [L] Lights  [F] Exit" % [
					spd_i,
					gear_i,
					rpm_pct,
					drift_tag,
					player.active_car.vehicle_name,
					horn_hint,
				]
		else:
			speed_panel.visible = false
			var lines: Array[String] = []
			if player.nearest_vehicle != null:
				if player.nearest_vehicle.get("is_helicopter"):
					lines.append("Press [F] to Fly VIT Helicopter")
				else:
					var verb := "Board" if player.nearest_vehicle.get("is_boat") else "Enter"
					lines.append("Press [F] to %s %s" % [verb, player.nearest_vehicle.vehicle_name])
			if not player.nearest_door.is_empty():
				lines.append("Press [E] %s" % str(player.nearest_door.get("label", "Interact")))
			elif player.is_swimming:
				lines.append("Swimming  |  WASD Swim  |  Space Ascend  |  C/Ctrl Dive")
			interact_prompt.visible = not lines.is_empty()
			interact_prompt.text = "   |   ".join(lines)

	if _toast_timer > 0.0:
		_toast_timer -= delta
		if _toast_timer <= 0.0:
			toast_label.visible = false


func show_toast(msg: String, duration: float = 3.2) -> void:
	if toast_label == null:
		return
	toast_label.text = msg
	toast_label.visible = true
	_toast_timer = duration


func set_pause_menu_open(open: bool) -> void:
	if pause_panel:
		pause_panel.visible = open


func _pick_weather(mode_name: String) -> void:
	if weather_controller:
		weather_controller.set_mode(mode_name)
		show_toast("Weather / Time: %s" % mode_name)


func _on_preset_ultra_pressed() -> void:
	if campus_builder:
		campus_builder.apply_quality_preset("4K Ultra")
		show_toast("Graphics Preset: 4K Ultra")


func _on_preset_high_pressed() -> void:
	if campus_builder:
		campus_builder.apply_quality_preset("High")
		show_toast("Graphics Preset: High")


func _on_preset_perf_pressed() -> void:
	if campus_builder:
		campus_builder.apply_quality_preset("Performance")
		show_toast("Graphics Preset: Performance")


func _on_vsync_toggled(toggled: bool) -> void:
	if campus_builder:
		campus_builder.set_vsync_enabled(toggled)


func _on_tod_changed(val: float) -> void:
	if weather_controller:
		weather_controller.set_hour_manual(val)
	_update_tod_text(val)


func _update_tod_text(val: float) -> void:
	if tod_value:
		var hr := int(floor(val))
		var mn := int(round((val - float(hr)) * 60.0)) % 60
		tod_value.text = "%02d:%02d" % [hr, mn]


func _apply_bus_volume(bus_name: StringName, linear_val: float) -> void:
	var idx := AudioServer.get_bus_index(bus_name)
	if idx < 0:
		return
	var clamped := clampf(linear_val, 0.0, 1.0)
	AudioServer.set_bus_mute(idx, clamped <= 0.005)
	AudioServer.set_bus_volume_db(idx, linear_to_db(maxf(clamped, 0.001)))


func _on_master_vol_changed(val: float) -> void:
	_apply_bus_volume(&"Master", val)
	if master_vol_value:
		master_vol_value.text = "%d%%" % int(round(val * 100.0))


func _on_veh_vol_changed(val: float) -> void:
	_apply_bus_volume(&"Vehicles", val)
	_apply_bus_volume(&"SFX", val)
	if veh_vol_value:
		veh_vol_value.text = "%d%%" % int(round(val * 100.0))


func _on_teleport_pressed() -> void:
	if player == null or teleport_select == null:
		return
	var idx := teleport_select.selected
	if idx >= 0 and idx < _landmark_positions.size():
		player.teleport_to(_landmark_positions[idx])
		show_toast("Teleported to %s" % teleport_select.get_item_text(idx))


func _on_resume_pressed() -> void:
	if player and player.menu_open:
		player._toggle_menu()


func _on_quit_pressed() -> void:
	get_tree().quit()
