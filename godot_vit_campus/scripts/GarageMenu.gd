extends Control
class_name GarageMenu

const ROSTER := [
	{
		"category": "Supercars & Cars",
		"accent": Color(0.92, 0.22, 0.24),
		"items": [
			{"id": "laferrari_aperta", "name": "LaFerrari Aperta (Rosso Corsa)", "badge": "Hypercar", "speed": 235},
			{"id": "supercar", "name": "Apex GT3 Supercar", "badge": "Supercar", "speed": 215},
			{"id": "sedan", "name": "Campus Sedan", "badge": "Sports Sedan", "speed": 165},
			{"id": "ambulance", "name": "Emergency 24x7 Ambulance", "badge": "Emergency", "speed": 145},
		],
	},
	{
		"category": "Campus Transit",
		"accent": Color(0.96, 0.70, 0.08),
		"items": [
			{"id": "campus_bus", "name": "VIT-01 Yellow Express Bus", "badge": "Campus Bus", "speed": 95},
			{"id": "shuttle_bus", "name": "Campus Electric Shuttle", "badge": "Shuttle", "speed": 75},
		],
	},
	{
		"category": "Two-Wheelers",
		"accent": Color(0.16, 0.78, 0.62),
		"items": [
			{"id": "motorbike", "name": "Sport Motorbike", "badge": "Motorcycle", "speed": 175},
			{"id": "scooter", "name": "Campus Scooter", "badge": "Scooter", "speed": 88},
			{"id": "bicycle", "name": "Campus Bicycle", "badge": "Bicycle", "speed": 42},
		],
	},
	{
		"category": "Air & Water",
		"accent": Color(0.28, 0.68, 0.98),
		"items": [
			{"id": "helicopter", "name": "VIT Helicopter", "badge": "Aircraft", "speed": 130},
			{"id": "boat", "name": "VIT Lake Boat", "badge": "Watercraft", "speed": 60},
		],
	},
]

var vehicle_spawner: VehicleSpawner = null
var campus_builder: CampusBuilder = null
var player: PlayerController = null
var hud_owner: Node = null

var is_open: bool = false
var _backdrop: ColorRect = null
var _modal: PanelContainer = null
var _count_label: Label = null
var _boat_banner_btn: Button = null
var _boat_teleport_target: Vector3 = Vector3(301.0, 1.5, -56.0)
var _boat_banner_timer: float = 0.0
var _spawn_buttons: Array[Button] = []


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_build_ui()
	_sync_viewport_bounds()
	if get_viewport() and not get_viewport().size_changed.is_connected(_sync_viewport_bounds):
		get_viewport().size_changed.connect(_sync_viewport_bounds)


func _sync_viewport_bounds() -> void:
	var vp := get_viewport()
	var vp_size := vp.get_visible_rect().size if vp else Vector2(1920.0, 1080.0)
	if vp_size.x <= 0.0 or vp_size.y <= 0.0:
		return
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if _modal:
		var mw := clampf(vp_size.x * 0.66, 620.0, 960.0)
		var mh := clampf(vp_size.y * 0.78, 420.0, 690.0)
		_modal.position = Vector2((vp_size.x - mw) * 0.5, (vp_size.y - mh) * 0.5)
		_modal.size = Vector2(mw, mh)
	if _boat_banner_btn:
		_boat_banner_btn.position = Vector2((vp_size.x - 460.0) * 0.5, 92.0)
		_boat_banner_btn.size = Vector2(460.0, 42.0)


func setup(vspawn_ref: VehicleSpawner, builder_ref: CampusBuilder, player_ref: PlayerController, hud_ref: Node = null) -> void:
	vehicle_spawner = vspawn_ref
	campus_builder = builder_ref
	player = player_ref
	hud_owner = hud_ref
	_refresh_spawn_count()


func set_open(open: bool) -> void:
	is_open = open
	if _backdrop:
		_backdrop.visible = open
	if _modal:
		_modal.visible = open
	mouse_filter = Control.MOUSE_FILTER_STOP if open else Control.MOUSE_FILTER_IGNORE
	if open:
		_sync_viewport_bounds()
		_refresh_spawn_count()


func _process(delta: float) -> void:
	if _boat_banner_timer > 0.0:
		_boat_banner_timer -= delta
		if _boat_banner_timer <= 0.0 and _boat_banner_btn:
			_boat_banner_btn.visible = false


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if is_open and (event.keycode == KEY_G or event.keycode == KEY_ESCAPE):
			get_viewport().set_input_as_handled()
			if player and player.has_method("set_garage_open"):
				player.call("set_garage_open", false)
			else:
				set_open(false)
			return
		if not is_open and _boat_banner_btn and _boat_banner_btn.visible and event.keycode == KEY_B:
			get_viewport().set_input_as_handled()
			_on_boat_teleport_pressed()


func _build_ui() -> void:
	# Soft dark dim backdrop
	_backdrop = ColorRect.new()
	_backdrop.name = "GarageBackdrop"
	_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	_backdrop.color = Color(0.02, 0.035, 0.06, 0.64)
	_backdrop.visible = false
	_backdrop.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_backdrop)

	_modal = PanelContainer.new()
	_modal.name = "GaragePanel"
	_modal.visible = false
	var panel_sb := StyleBoxFlat.new()
	panel_sb.bg_color = Color(0.055, 0.075, 0.115, 0.94)
	panel_sb.border_width_left = 2
	panel_sb.border_width_top = 2
	panel_sb.border_width_right = 2
	panel_sb.border_width_bottom = 2
	panel_sb.border_color = Color(0.24, 0.64, 0.96, 0.72)
	panel_sb.corner_radius_top_left = 10
	panel_sb.corner_radius_top_right = 10
	panel_sb.corner_radius_bottom_left = 10
	panel_sb.corner_radius_bottom_right = 10
	_modal.add_theme_stylebox_override("panel", panel_sb)
	add_child(_modal)

	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 20)
	margin.add_theme_constant_override("margin_top", 16)
	margin.add_theme_constant_override("margin_right", 20)
	margin.add_theme_constant_override("margin_bottom", 16)
	_modal.add_child(margin)

	var root_vb := VBoxContainer.new()
	root_vb.add_theme_constant_override("separation", 10)
	margin.add_child(root_vb)

	# Header
	var header := HBoxContainer.new()
	header.add_theme_constant_override("separation", 10)
	root_vb.add_child(header)

	var title := Label.new()
	title.text = "VIT CAMPUS GARAGE  —  QUICK VEHICLE SPAWNER"
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", Color(0.95, 0.97, 1.0))
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(title)

	_count_label = Label.new()
	_count_label.text = "Active Spawns: 0 / 3"
	_count_label.add_theme_font_size_override("font_size", 14)
	_count_label.add_theme_color_override("font_color", Color(0.62, 0.86, 1.0))
	header.add_child(_count_label)

	var close_btn := Button.new()
	close_btn.text = "Close [G]"
	close_btn.pressed.connect(func():
		if player and player.has_method("set_garage_open"):
			player.call("set_garage_open", false)
		else:
			set_open(false)
	)
	header.add_child(close_btn)

	# Scrollable Categories Container
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_vb.add_child(scroll)

	var cat_list := VBoxContainer.new()
	cat_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cat_list.add_theme_constant_override("separation", 12)
	scroll.add_child(cat_list)

	_spawn_buttons.clear()
	for group_spec in ROSTER:
		var cat_lbl := Label.new()
		cat_lbl.text = str(group_spec["category"]).to_upper()
		cat_lbl.add_theme_font_size_override("font_size", 13)
		cat_lbl.add_theme_color_override("font_color", group_spec["accent"])
		cat_list.add_child(cat_lbl)

		var grid := GridContainer.new()
		grid.columns = 2
		grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		grid.add_theme_constant_override("h_separation", 10)
		grid.add_theme_constant_override("v_separation", 8)
		cat_list.add_child(grid)

		for item in group_spec["items"]:
			grid.add_child(_make_vehicle_card(item, group_spec["accent"]))

	# Footer Actions
	var footer := HBoxContainer.new()
	footer.add_theme_constant_override("separation", 12)
	root_vb.add_child(footer)

	var hint_lbl := Label.new()
	hint_lbl.text = "Max 3 garage spawns active (oldest unoccupied auto-despawns). Press [F] to drive, [V] for 3rd/1st/2nd cams, [H] for Horn/Siren."
	hint_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hint_lbl.add_theme_font_size_override("font_size", 12)
	hint_lbl.add_theme_color_override("font_color", Color(0.74, 0.84, 0.94))
	footer.add_child(hint_lbl)

	var clear_btn := Button.new()
	clear_btn.text = "Clear Spawned Vehicles"
	clear_btn.pressed.connect(_on_clear_spawned_pressed)
	footer.add_child(clear_btn)

	# Clickable / Hotkey Boat Teleport Prompt Banner
	_boat_banner_btn = Button.new()
	_boat_banner_btn.name = "BoatDockTeleportBanner"
	_boat_banner_btn.visible = false
	_boat_banner_btn.text = "Boat spawned at VIT Lake Dock — [Click or Press B to Teleport]"
	var b_sb := StyleBoxFlat.new()
	b_sb.bg_color = Color(0.06, 0.24, 0.36, 0.95)
	b_sb.border_width_left = 2
	b_sb.border_width_top = 2
	b_sb.border_width_right = 2
	b_sb.border_width_bottom = 2
	b_sb.border_color = Color(0.24, 0.86, 1.0, 0.92)
	b_sb.corner_radius_top_left = 8
	b_sb.corner_radius_top_right = 8
	b_sb.corner_radius_bottom_left = 8
	b_sb.corner_radius_bottom_right = 8
	_boat_banner_btn.add_theme_stylebox_override("normal", b_sb)
	_boat_banner_btn.add_theme_color_override("font_color", Color(0.95, 0.99, 1.0))
	_boat_banner_btn.pressed.connect(_on_boat_teleport_pressed)
	add_child(_boat_banner_btn)


func _make_vehicle_card(item: Dictionary, accent_col: Color) -> PanelContainer:
	var card := PanelContainer.new()
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var csb := StyleBoxFlat.new()
	csb.bg_color = Color(0.085, 0.11, 0.16, 0.92)
	csb.border_width_left = 2
	csb.border_width_top = 1
	csb.border_width_right = 1
	csb.border_width_bottom = 1
	csb.border_color = Color(accent_col.r, accent_col.g, accent_col.b, 0.55)
	csb.corner_radius_top_left = 6
	csb.corner_radius_top_right = 6
	csb.corner_radius_bottom_left = 6
	csb.corner_radius_bottom_right = 6
	card.add_theme_stylebox_override("panel", csb)

	var mg := MarginContainer.new()
	mg.add_theme_constant_override("margin_left", 12)
	mg.add_theme_constant_override("margin_top", 8)
	mg.add_theme_constant_override("margin_right", 10)
	mg.add_theme_constant_override("margin_bottom", 8)
	card.add_child(mg)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	mg.add_child(row)

	var info_vb := VBoxContainer.new()
	info_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	info_vb.add_theme_constant_override("separation", 2)
	row.add_child(info_vb)

	var name_lbl := Label.new()
	name_lbl.text = str(item["name"])
	name_lbl.add_theme_font_size_override("font_size", 15)
	name_lbl.add_theme_color_override("font_color", Color(0.96, 0.98, 1.0))
	info_vb.add_child(name_lbl)

	var meta_lbl := Label.new()
	meta_lbl.text = "%s  •  Top Speed %d KM/H" % [str(item["badge"]), int(item["speed"])]
	meta_lbl.add_theme_font_size_override("font_size", 12)
	meta_lbl.add_theme_color_override("font_color", Color(0.68, 0.80, 0.92))
	info_vb.add_child(meta_lbl)

	var spawn_btn := Button.new()
	spawn_btn.text = "Spawn"
	spawn_btn.custom_minimum_size = Vector2(78, 34)
	var v_id := str(item["id"])
	var v_name := str(item["name"])
	spawn_btn.pressed.connect(func(): _on_spawn_clicked(v_id, v_name))
	row.add_child(spawn_btn)
	_spawn_buttons.append(spawn_btn)
	return card


func get_roster_ids() -> Array[String]:
	var ids: Array[String] = []
	for g in ROSTER:
		for item in g["items"]:
			ids.append(str(item["id"]))
	return ids


func _refresh_spawn_count() -> void:
	if _count_label == null:
		return
	var cnt := 0
	if vehicle_spawner:
		cnt = vehicle_spawner.get_garage_spawn_count()
	_count_label.text = "Active Spawns: %d / 3" % cnt


func _on_spawn_clicked(vehicle_id: String, display_name: String) -> void:
	if vehicle_spawner == null or player == null:
		return
	var res := vehicle_spawner.spawn_vehicle_near_player(vehicle_id, player, campus_builder)
	_refresh_spawn_count()

	if player.has_method("set_garage_open"):
		player.call("set_garage_open", false)
	else:
		set_open(false)

	if bool(res.get("ok", false)):
		if bool(res.get("boat_dock_teleport", false)) and _boat_banner_btn:
			_boat_teleport_target = res.get("teleport_pos", Vector3(301.0, 1.5, -56.0))
			_boat_banner_btn.visible = true
			_boat_banner_timer = 9.5
		if hud_owner and hud_owner.has_method("show_toast"):
			hud_owner.call("show_toast", str(res.get("toast", "Spawned %s nearby — Press [F] to drive" % display_name)), 3.2)


func _on_clear_spawned_pressed() -> void:
	if vehicle_spawner == null:
		return
	var occ: Node = player.active_car if (player and player.is_driving) else null
	var removed := vehicle_spawner.clear_garage_spawns(occ)
	_refresh_spawn_count()
	if hud_owner and hud_owner.has_method("show_toast"):
		hud_owner.call("show_toast", "Cleared %d spawned vehicle(s)" % removed)


func _on_boat_teleport_pressed() -> void:
	if _boat_banner_btn:
		_boat_banner_btn.visible = false
	_boat_banner_timer = 0.0
	if player:
		player.teleport_to(_boat_teleport_target)
		if hud_owner and hud_owner.has_method("show_toast"):
			hud_owner.call("show_toast", "Teleported to VIT Lake Dock — Board Boat with [F]")
