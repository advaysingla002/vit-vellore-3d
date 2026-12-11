extends Control
class_name GTAMinimap

const MAP_SHADER := preload("res://shaders/gta_radar_map.gdshader")

# World-space square bounds for the 2048x2048 orthographic campus map texture
const MAP_MIN_XZ := Vector2(-240.0, -960.0)
const MAP_WORLD_SIZE := 1520.0
const RADAR_WIDTH := 260.0
const RADAR_HEIGHT := 175.0
const PLAYER_ANCHOR_UV := Vector2(0.5, 0.72)
const BASE_METERS_PER_PX := 0.88

# Curated key landmark labels always visible cleanly on the Full [M] Map
const KEY_MAP_LABELS := [
	{"name": "Main Gate", "xz": Vector2(0.0, 44.0)},
	{"name": "Dr. M.G.R Block", "xz": Vector2(0.0, -50.0)},
	{"name": "Periyar Library", "xz": Vector2(92.0, -48.0)},
	{"name": "Foodys", "xz": Vector2(234.0, -28.0)},
	{"name": "Domino's", "xz": Vector2(785.0, -204.0)},
	{"name": "SMV", "xz": Vector2(162.0, -53.5)},
	{"name": "Anna Auditorium", "xz": Vector2(-16.0, -126.0)},
	{"name": "Technology Tower", "xz": Vector2(338.0, -168.0)},
	{"name": "SJT", "xz": Vector2(860.0, -172.0)},
	{"name": "VIT Lake", "xz": Vector2(375.0, -85.0)},
	{"name": "KC Ground", "xz": Vector2(36.0, -162.0)},
	{"name": "Health Centre", "xz": Vector2(-114.0, -58.0)},
	{"name": "Men's Hostels / Q-Block", "xz": Vector2(780.0, -358.0)},
	{"name": "Girls Hostels", "xz": Vector2(557.0, -195.0)},
	{"name": "North Sports Helipad", "xz": Vector2(562.0, -584.0)},
	{"name": "Chandra Subway", "xz": Vector2(-63.1, -252.0)},
	{"name": "S1 Subway", "xz": Vector2(950.0, -258.0)},
	{"name": "S2 Subway", "xz": Vector2(480.0, -256.0)},
]

# Campus road graph for authentic road-following GPS paths
const ROAD_NODES: Array[Vector2] = [
	Vector2(0.0, 195.0),     # 0 Vellore Residences
	Vector2(0.0, 64.5),      # 1 Vellore Main Rd
	Vector2(-180.0, 64.5),   # 2 West Main Rd / Cinemas
	Vector2(250.0, 64.5),    # 3 East Main Rd / Gate 3A
	Vector2(0.0, 34.0),      # 4 Main Gate
	Vector2(0.0, -10.5),     # 5 King Rd Center
	Vector2(-63.1, -10.5),   # 6 King Rd / Chandra Ave
	Vector2(64.0, -10.5),    # 7 King Rd / Library West
	Vector2(124.0, -10.5),   # 8 King Rd / Khorana
	Vector2(250.0, -10.5),   # 9 King Rd / Naipaul Ave
	Vector2(-114.0, -86.0),  # 10 Health Centre / Fleming
	Vector2(-63.1, -86.0),   # 11 Chandra / Fleming
	Vector2(64.0, -86.0),    # 12 Fleming / Library
	Vector2(124.0, -86.0),   # 13 Fleming / Khorana
	Vector2(250.0, -86.0),   # 14 Fleming / Naipaul
	Vector2(250.0, -172.0),  # 15 Naipaul / TT South
	Vector2(250.0, -226.0),  # 16 Naipaul / Jimmy Carter
	Vector2(-63.1, -226.0),  # 17 Chandra North / Tunnel S
	Vector2(-63.1, -304.0),  # 18 Chandra / Hostel Loop S
	Vector2(-63.1, -370.0),  # 19 Chandra / Hostel Loop N
	Vector2(130.0, -226.0),  # 20 Sports / Hostel Rd
	Vector2(130.0, -304.0),  # 21 Hostel Plaza S
	Vector2(130.0, -370.0),  # 22 Hostel Plaza N
	Vector2(274.0, -304.0),  # 23 Enzo Loop S
	Vector2(274.0, -370.0),  # 24 Enzo Loop N
	Vector2(338.0, -226.0),  # 25 TT North / Jimmy Carter
	Vector2(480.0, -226.0),  # 26 Mother Teresa / S2 S
	Vector2(633.0, -226.0),  # 27 Jimmy Carter Mid
	Vector2(757.0, -226.0),  # 28 Domino's / SJT West
	Vector2(860.0, -226.0),  # 29 SJT Front Rd
	Vector2(948.0, -226.0),  # 30 S1 Portal / Jimmy Carter
	Vector2(480.0, -292.0),  # 31 MH Breezeway West
	Vector2(633.0, -292.0),  # 32 MH K-L Breezeway
	Vector2(772.0, -292.0),  # 33 MH R-M Breezeway
	Vector2(860.0, -292.0),  # 34 MH P Breezeway
	Vector2(948.0, -292.0),  # 35 S1 / Breezeway
	Vector2(948.0, -362.0),  # 36 Chillout / S Block
	Vector2(948.0, -432.0),  # 37 North Hostel / T Block
	Vector2(780.0, -362.0),  # 38 MH Q-Block / R-Block
	Vector2(548.0, -496.0),  # 39 North Sports Pool Rd
	Vector2(562.0, -584.0),  # 40 Helipad / Stadium
	Vector2(948.0, -135.0),  # 41 S1 South / PRP West
	Vector2(1054.0, -135.0), # 42 PRP Plaza
	Vector2(1206.0, -182.0), # 43 MGB East
	Vector2(292.0, 6.0),     # 44 Lakeside Road S
	Vector2(395.0, -55.0),   # 45 Lakeside Road Mid
	Vector2(496.0, -116.0),  # 46 Lakeside Road NE
	Vector2(298.0, -56.0),   # 47 VIT Lake Boating Dock
	Vector2(201.0, -484.0),  # 48 MH F Block
	Vector2(114.0, -515.0),  # 49 MH B Block
]

const ROAD_EDGES: Array = [
	[0, 1], [1, 2], [1, 3], [1, 4], [4, 5],
	[5, 6], [5, 7], [7, 8], [8, 9], [9, 3],
	[6, 11], [10, 11], [11, 12], [12, 13], [13, 14], [7, 12], [8, 13], [9, 14],
	[11, 17], [17, 18], [18, 19],
	[17, 20], [20, 16], [18, 21], [21, 23], [19, 22], [22, 24],
	[20, 21], [21, 22], [16, 23], [23, 24], [22, 48], [48, 49],
	[9, 15], [15, 16], [16, 25], [25, 26], [26, 27], [27, 28], [28, 29], [29, 30],
	[26, 31], [31, 32], [32, 33], [33, 34], [34, 35],
	[30, 35], [35, 36], [36, 37], [36, 38], [33, 38],
	[31, 39], [39, 40],
	[30, 41], [41, 42], [42, 43],
	[3, 44], [44, 45], [45, 46], [9, 47], [44, 47],
]

var campus_builder: CampusBuilder = null
var player: PlayerController = null
var interior_manager: InteriorManager = null
var npc_population: Node = null
var vehicle_spawner: Node = null
var hud_owner: Node = null

var map_texture: ImageTexture = null
var has_map_texture: bool = false
var _capture_started: bool = false

# Live navigation / status state
var mission_waypoint_active: bool = true
var mission_waypoint_world: Vector3 = Vector3(338.0, 1.5, -168.0)
var mission_waypoint_label: String = "Technology Tower (TT)"

var custom_waypoint_active: bool = false
var custom_waypoint_world: Vector3 = Vector3.ZERO
var _beacon_node: MeshInstance3D = null

var wanted_level: int = 0
var _wanted_timer: float = 0.0
var _pulse_clock: float = 0.0
var _current_meters_per_px: float = BASE_METERS_PER_PX

# HUD Child nodes built cleanly in code
var radar_container: Panel
var bars_row: HBoxContainer
var radar_map_rect: ColorRect
var radar_overlay: Control
var radar_shader_mat: ShaderMaterial
var distance_label: Label
var bar_health: ProgressBar
var bar_stamina: ProgressBar
var bar_oxygen: ProgressBar
var bar_o2_fill_style: StyleBoxFlat
var radar_border_style: StyleBoxFlat

# Full-screen [M] map UI
var full_map_panel: Panel
var full_map_canvas: Control
var full_map_rect: ColorRect
var full_map_shader_mat: ShaderMaterial
var full_map_overlay: Control
var full_map_hover_label: Label
var full_map_info_label: Label

var is_full_map_open: bool = false
var _full_zoom: float = 1.0
var _full_pan_uv: Vector2 = Vector2(0.5, 0.5)
var _is_dragging_map: bool = false
var _drag_moved_px: float = 0.0
var _last_click_msec: int = 0
var _last_click_pos: Vector2 = Vector2.ZERO


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_build_radar_ui()
	_build_full_map_ui()
	_sync_viewport_bounds()
	if get_viewport() and not get_viewport().size_changed.is_connected(_sync_viewport_bounds):
		get_viewport().size_changed.connect(_sync_viewport_bounds)


func _sync_viewport_bounds() -> void:
	var vp := get_viewport()
	var vp_size := vp.get_visible_rect().size if vp else Vector2(1920.0, 1080.0)
	if vp_size.x <= 0.0 or vp_size.y <= 0.0:
		return
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if radar_container:
		radar_container.position = Vector2(18.0, vp_size.y - 34.0 - RADAR_HEIGHT)
		radar_container.size = Vector2(RADAR_WIDTH, RADAR_HEIGHT)
	if bars_row:
		bars_row.position = Vector2(18.0, vp_size.y - 31.0)
		bars_row.size = Vector2(RADAR_WIDTH, 10.0)
	if full_map_panel:
		full_map_panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		if is_full_map_open:
			_layout_full_map_rect()


func setup(
	builder_ref: CampusBuilder,
	player_ref: PlayerController,
	interior_ref: InteriorManager,
	npc_ref: Node = null,
	vspawn_ref: Node = null,
	hud_ref: Node = null
) -> void:
	campus_builder = builder_ref
	player = player_ref
	interior_manager = interior_ref
	npc_population = npc_ref
	vehicle_spawner = vspawn_ref
	hud_owner = hud_ref
	_ensure_world_beacon()
	if not _capture_started:
		_capture_started = true
		call_deferred("_capture_campus_map_texture")


func set_mission_waypoint(world_pos: Vector3, label_text: String = "Mission Objective") -> void:
	mission_waypoint_active = true
	mission_waypoint_world = world_pos
	mission_waypoint_label = label_text


func clear_mission_waypoint() -> void:
	mission_waypoint_active = false


func set_custom_waypoint(world_xz: Vector2) -> void:
	custom_waypoint_active = true
	custom_waypoint_world = Vector3(world_xz.x, 0.5, world_xz.y)
	_update_world_beacon()
	if hud_owner and hud_owner.has_method("show_toast"):
		var tag := campus_builder.get_nearest_landmark_name(custom_waypoint_world) if campus_builder else "Custom Marker"
		hud_owner.call("show_toast", "GPS Waypoint set near %s" % tag)


func clear_custom_waypoint() -> void:
	custom_waypoint_active = false
	_update_world_beacon()
	if hud_owner and hud_owner.has_method("show_toast"):
		hud_owner.call("show_toast", "GPS Waypoint cleared")


func _ensure_world_beacon() -> void:
	if _beacon_node != null and is_instance_valid(_beacon_node):
		return
	var parent_3d: Node3D = campus_builder if campus_builder != null else (get_tree().current_scene as Node3D)
	if parent_3d == null:
		return
	_beacon_node = MeshInstance3D.new()
	_beacon_node.name = "CustomWaypoint3DBeacon"
	var cyl := CylinderMesh.new()
	cyl.top_radius = 1.4
	cyl.bottom_radius = 1.8
	cyl.height = 95.0
	cyl.radial_segments = 16
	_beacon_node.mesh = cyl
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.68, 0.28, 0.98, 0.36)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.emission_enabled = true
	mat.emission = Color(0.74, 0.34, 1.0)
	mat.emission_energy_multiplier = 2.0
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_beacon_node.material_override = mat
	_beacon_node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_beacon_node.visible = false
	parent_3d.add_child(_beacon_node)


func _update_world_beacon() -> void:
	if _beacon_node == null or not is_instance_valid(_beacon_node):
		return
	var indoors := interior_manager != null and not interior_manager.active_interior_id.is_empty()
	_beacon_node.visible = custom_waypoint_active and not indoors
	if custom_waypoint_active:
		_beacon_node.global_position = Vector3(custom_waypoint_world.x, 47.5, custom_waypoint_world.z)


func _build_radar_ui() -> void:
	# Docked bottom-left container: 260x175 radar + 14px bar strip below
	radar_container = Panel.new()
	radar_container.name = "GTARadarFrame"
	radar_container.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	radar_container.offset_left = 18.0
	radar_container.offset_right = 18.0 + RADAR_WIDTH
	radar_container.offset_bottom = -34.0
	radar_container.offset_top = -34.0 - RADAR_HEIGHT
	radar_container.clip_contents = true
	radar_container.mouse_filter = Control.MOUSE_FILTER_IGNORE

	radar_border_style = StyleBoxFlat.new()
	radar_border_style.bg_color = Color(0.05, 0.07, 0.10, 0.88)
	radar_border_style.border_width_left = 2
	radar_border_style.border_width_top = 2
	radar_border_style.border_width_right = 2
	radar_border_style.border_width_bottom = 2
	radar_border_style.border_color = Color(0.18, 0.24, 0.30, 0.94)
	radar_border_style.corner_radius_top_left = 4
	radar_border_style.corner_radius_top_right = 4
	radar_border_style.corner_radius_bottom_left = 2
	radar_border_style.corner_radius_bottom_right = 2
	radar_container.add_theme_stylebox_override("panel", radar_border_style)
	add_child(radar_container)

	radar_shader_mat = ShaderMaterial.new()
	radar_shader_mat.shader = MAP_SHADER
	radar_shader_mat.set_shader_parameter("map_min_xz", MAP_MIN_XZ)
	radar_shader_mat.set_shader_parameter("map_world_size", MAP_WORLD_SIZE)
	radar_shader_mat.set_shader_parameter("radar_size_px", Vector2(RADAR_WIDTH - 4.0, RADAR_HEIGHT - 4.0))
	radar_shader_mat.set_shader_parameter("player_anchor_uv", PLAYER_ANCHOR_UV)
	radar_shader_mat.set_shader_parameter("full_map_mode", false)

	radar_map_rect = ColorRect.new()
	radar_map_rect.name = "RadarShaderSurface"
	radar_map_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	radar_map_rect.offset_left = 2.0
	radar_map_rect.offset_top = 2.0
	radar_map_rect.offset_right = -2.0
	radar_map_rect.offset_bottom = -2.0
	radar_map_rect.material = radar_shader_mat
	radar_map_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	radar_container.add_child(radar_map_rect)

	radar_overlay = Control.new()
	radar_overlay.name = "RadarBlipOverlay"
	radar_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	radar_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	radar_overlay.draw.connect(_on_draw_radar_overlay)
	radar_container.add_child(radar_overlay)

	distance_label = Label.new()
	distance_label.name = "GPSDistanceLabel"
	distance_label.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	distance_label.offset_left = -94.0
	distance_label.offset_top = -24.0
	distance_label.offset_right = -6.0
	distance_label.offset_bottom = -4.0
	distance_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	distance_label.add_theme_font_size_override("font_size", 12)
	distance_label.add_theme_color_override("font_color", Color(0.96, 0.90, 0.42))
	distance_label.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.95))
	distance_label.add_theme_constant_override("shadow_offset_x", 1)
	distance_label.add_theme_constant_override("shadow_offset_y", 1)
	distance_label.text = ""
	radar_container.add_child(distance_label)

	# 3 slim GTA 5 status bars docked directly underneath radar bottom edge
	bars_row = HBoxContainer.new()
	bars_row.name = "GTAStatusBars"
	bars_row.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	bars_row.offset_left = 18.0
	bars_row.offset_right = 18.0 + RADAR_WIDTH
	bars_row.offset_top = -31.0
	bars_row.offset_bottom = -21.0
	bars_row.add_theme_constant_override("separation", 3)
	bars_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bars_row)

	bar_health = _make_status_bar(Color(0.24, 0.78, 0.34), Color(0.08, 0.14, 0.10, 0.90), 1.45)
	bar_stamina = _make_status_bar(Color(0.94, 0.78, 0.22), Color(0.14, 0.12, 0.06, 0.90), 1.0)
	bar_oxygen = _make_status_bar(Color(0.16, 0.84, 0.98), Color(0.06, 0.12, 0.16, 0.90), 1.0)
	bar_o2_fill_style = bar_oxygen.get_theme_stylebox("fill") as StyleBoxFlat
	bars_row.add_child(bar_health)
	bars_row.add_child(bar_stamina)
	bars_row.add_child(bar_oxygen)


func _make_status_bar(fill_col: Color, bg_col: Color, stretch: float) -> ProgressBar:
	var pb := ProgressBar.new()
	pb.min_value = 0.0
	pb.max_value = 100.0
	pb.value = 100.0
	pb.show_percentage = false
	pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pb.size_flags_stretch_ratio = stretch
	pb.mouse_filter = Control.MOUSE_FILTER_IGNORE

	var bg := StyleBoxFlat.new()
	bg.bg_color = bg_col
	bg.border_width_left = 1
	bg.border_width_top = 1
	bg.border_width_right = 1
	bg.border_width_bottom = 1
	bg.border_color = Color(0.04, 0.05, 0.07, 0.95)
	pb.add_theme_stylebox_override("background", bg)

	var fill := StyleBoxFlat.new()
	fill.bg_color = fill_col
	pb.add_theme_stylebox_override("fill", fill)
	return pb


func _build_full_map_ui() -> void:
	full_map_panel = Panel.new()
	full_map_panel.name = "FullCampusMapOverlay"
	full_map_panel.visible = false
	full_map_panel.set_anchors_preset(Control.PRESET_FULL_RECT)
	var pstyle := StyleBoxFlat.new()
	pstyle.bg_color = Color(0.03, 0.045, 0.07, 0.96)
	full_map_panel.add_theme_stylebox_override("panel", pstyle)
	add_child(full_map_panel)

	var vbox := VBoxContainer.new()
	vbox.set_anchors_preset(Control.PRESET_FULL_RECT)
	vbox.offset_left = 20.0
	vbox.offset_top = 14.0
	vbox.offset_right = -20.0
	vbox.offset_bottom = -14.0
	vbox.add_theme_constant_override("separation", 8)
	full_map_panel.add_child(vbox)

	# Header Row
	var header := HBoxContainer.new()
	header.add_theme_constant_override("separation", 12)
	vbox.add_child(header)

	var title := Label.new()
	title.text = "VIT VELLORE CAMPUS — TACTICAL GPS MAP"
	title.add_theme_font_size_override("font_size", 22)
	title.add_theme_color_override("font_color", Color(0.94, 0.97, 1.0))
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(title)

	full_map_info_label = Label.new()
	full_map_info_label.text = "Zoom 1.0x"
	full_map_info_label.add_theme_font_size_override("font_size", 15)
	full_map_info_label.add_theme_color_override("font_color", Color(0.68, 0.86, 1.0))
	header.add_child(full_map_info_label)

	var clear_btn := Button.new()
	clear_btn.text = "Clear GPS Pin"
	clear_btn.pressed.connect(clear_custom_waypoint)
	header.add_child(clear_btn)

	var close_btn := Button.new()
	close_btn.text = "Close [M]"
	close_btn.pressed.connect(func():
		if player and player.has_method("set_map_open"):
			player.call("set_map_open", false)
		else:
			set_full_map_open(false)
	)
	header.add_child(close_btn)

	# Interactive Zoom/Pan Map Canvas
	full_map_canvas = Control.new()
	full_map_canvas.name = "FullMapCanvas"
	full_map_canvas.size_flags_vertical = Control.SIZE_EXPAND_FILL
	full_map_canvas.clip_contents = true
	full_map_canvas.gui_input.connect(_on_full_map_gui_input)
	vbox.add_child(full_map_canvas)

	full_map_shader_mat = ShaderMaterial.new()
	full_map_shader_mat.shader = MAP_SHADER
	full_map_shader_mat.set_shader_parameter("map_min_xz", MAP_MIN_XZ)
	full_map_shader_mat.set_shader_parameter("map_world_size", MAP_WORLD_SIZE)
	full_map_shader_mat.set_shader_parameter("full_map_mode", true)
	full_map_shader_mat.set_shader_parameter("full_zoom", 1.0)

	full_map_rect = ColorRect.new()
	full_map_rect.name = "FullMapShaderRect"
	full_map_rect.material = full_map_shader_mat
	full_map_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	full_map_canvas.add_child(full_map_rect)

	full_map_overlay = Control.new()
	full_map_overlay.name = "FullMapLabelsOverlay"
	full_map_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	full_map_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	full_map_overlay.draw.connect(_on_draw_full_map_overlay)
	full_map_canvas.add_child(full_map_overlay)

	full_map_hover_label = Label.new()
	full_map_hover_label.text = "Scroll: Zoom  |  Left-Drag: Pan  |  Right-Click or Double-Click: Set/Clear Purple GPS Waypoint  |  [M] / [Esc]: Resume"
	full_map_hover_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	full_map_hover_label.add_theme_font_size_override("font_size", 14)
	full_map_hover_label.add_theme_color_override("font_color", Color(0.78, 0.88, 0.96))
	vbox.add_child(full_map_hover_label)


func set_full_map_open(open: bool) -> void:
	is_full_map_open = open
	if full_map_panel:
		full_map_panel.visible = open
	if open:
		_full_zoom = 1.15
		var pos_xz := _get_active_subject_xz()
		_full_pan_uv = clamp_uv(_world_xz_to_map_uv(pos_xz))
		_layout_full_map_rect()


func _unhandled_input(event: InputEvent) -> void:
	if not is_full_map_open:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_M or event.keycode == KEY_ESCAPE:
			get_viewport().set_input_as_handled()
			if player and player.has_method("set_map_open"):
				player.call("set_map_open", false)
			else:
				set_full_map_open(false)


func clamp_uv(uv: Vector2) -> Vector2:
	return Vector2(clampf(uv.x, 0.05, 0.95), clampf(uv.y, 0.05, 0.95))


func _world_xz_to_map_uv(xz: Vector2) -> Vector2:
	return (xz - MAP_MIN_XZ) / MAP_WORLD_SIZE


func _map_uv_to_world_xz(uv: Vector2) -> Vector2:
	return MAP_MIN_XZ + uv * MAP_WORLD_SIZE


func _get_full_map_square_rect() -> Dictionary:
	var csize := full_map_canvas.size if full_map_canvas else Vector2(1200, 720)
	var base_side := minf(csize.x, csize.y) * 0.96
	var side := base_side * _full_zoom
	var tl := (csize * 0.5) - (_full_pan_uv * side)
	return {"tl": tl, "side": side, "csize": csize}


func _layout_full_map_rect() -> void:
	if full_map_rect == null or full_map_canvas == null:
		return
	var r := _get_full_map_square_rect()
	var tl: Vector2 = r["tl"]
	var side: float = float(r["side"])
	full_map_rect.position = tl
	full_map_rect.size = Vector2(side, side)
	if full_map_shader_mat:
		full_map_shader_mat.set_shader_parameter("full_zoom", _full_zoom)
	if full_map_info_label:
		full_map_info_label.text = "Zoom %.2fx  |  %s" % [
			_full_zoom,
			"GPS Active" if custom_waypoint_active else "No Custom Pin",
		]
	if full_map_overlay:
		full_map_overlay.queue_redraw()


func _on_full_map_gui_input(event: InputEvent) -> void:
	if not is_full_map_open:
		return
	var r := _get_full_map_square_rect()
	var tl: Vector2 = r["tl"]
	var side: float = float(r["side"])

	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		var local_pos: Vector2 = mb.position
		var map_uv := (local_pos - tl) / maxf(side, 1.0)
		var world_xz := _map_uv_to_world_xz(map_uv)

		if mb.button_index == MOUSE_BUTTON_WHEEL_UP and mb.pressed:
			var before_uv := map_uv
			_full_zoom = clampf(_full_zoom * 1.18, 0.55, 6.5)
			var new_r := _get_full_map_square_rect()
			var new_side: float = float(new_r["side"])
			_full_pan_uv = clamp_uv(before_uv - (local_pos - new_r["csize"] * 0.5) / maxf(new_side, 1.0))
			_layout_full_map_rect()
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN and mb.pressed:
			var before_uv := map_uv
			_full_zoom = clampf(_full_zoom / 1.18, 0.55, 6.5)
			var new_r := _get_full_map_square_rect()
			var new_side: float = float(new_r["side"])
			_full_pan_uv = clamp_uv(before_uv - (local_pos - new_r["csize"] * 0.5) / maxf(new_side, 1.0))
			_layout_full_map_rect()
		elif mb.button_index == MOUSE_BUTTON_LEFT:
			if mb.pressed:
				_is_dragging_map = true
				_drag_moved_px = 0.0
			else:
				_is_dragging_map = false
				if _drag_moved_px < 6.0:
					var now_ms := Time.get_ticks_msec()
					if now_ms - _last_click_msec < 340 and local_pos.distance_to(_last_click_pos) < 18.0:
						_toggle_custom_waypoint_at(world_xz)
						_last_click_msec = 0
					else:
						_last_click_msec = now_ms
						_last_click_pos = local_pos
		elif mb.button_index == MOUSE_BUTTON_RIGHT and mb.pressed:
			_toggle_custom_waypoint_at(world_xz)
	elif event is InputEventMouseMotion:
		var mm := event as InputEventMouseMotion
		if _is_dragging_map:
			_drag_moved_px += mm.relative.length()
			_full_pan_uv = clamp_uv(_full_pan_uv - (mm.relative / maxf(side, 1.0)))
			_layout_full_map_rect()
		else:
			var map_uv := (mm.position - tl) / maxf(side, 1.0)
			var wxz := _map_uv_to_world_xz(map_uv)
			var nearest := campus_builder.get_nearest_landmark_name(Vector3(wxz.x, 1.5, wxz.y)) if campus_builder else "Campus"
			if full_map_hover_label:
				full_map_hover_label.text = "%s  (%.0f, %.0f)   |   Right-Click / Double-Click: Set/Clear GPS Pin   |   Scroll: Zoom   |   [M]: Close" % [
					nearest, wxz.x, wxz.y
				]


func _toggle_custom_waypoint_at(world_xz: Vector2) -> void:
	if custom_waypoint_active and Vector2(custom_waypoint_world.x, custom_waypoint_world.z).distance_to(world_xz) < (36.0 / maxf(_full_zoom, 0.5)):
		clear_custom_waypoint()
	else:
		set_custom_waypoint(world_xz)
	if full_map_overlay:
		full_map_overlay.queue_redraw()
	if radar_overlay:
		radar_overlay.queue_redraw()


func _capture_campus_map_texture() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame
	await get_tree().process_frame

	if DisplayServer.get_name() == "headless":
		# Headless dummy renderer does not produce GPU pixels; synthesize crisp map texture offline
		map_texture = _build_synthetic_campus_map_texture()
		has_map_texture = true
		_bind_map_textures()
		return

	# Temporarily hide dynamic clutter (grass, NPCs, vehicles, lake fish) so roads & buildings render sharp
	var hidden_nodes: Array[Node3D] = []
	for n in [
		campus_builder.grass_multimesh_node if campus_builder else null,
		campus_builder.get_node_or_null("VITLakeFish") if campus_builder else null,
		npc_population as Node3D,
		vehicle_spawner as Node3D,
	]:
		if n != null and is_instance_valid(n) and n.visible:
			n.visible = false
			hidden_nodes.append(n)

	var sub_vp := SubViewport.new()
	sub_vp.name = "OneShotCampusMapCaptureVP"
	sub_vp.size = Vector2i(2048, 2048)
	sub_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	sub_vp.render_target_clear_mode = SubViewport.CLEAR_MODE_ONCE
	sub_vp.transparent_bg = false
	sub_vp.msaa_3d = Viewport.MSAA_2X

	var cap_env := Environment.new()
	cap_env.background_mode = Environment.BG_COLOR
	cap_env.background_color = Color(0.11, 0.13, 0.14)
	cap_env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	cap_env.ambient_light_color = Color(0.88, 0.90, 0.94)
	cap_env.ambient_light_energy = 1.15
	cap_env.fog_enabled = false
	cap_env.volumetric_fog_enabled = false
	cap_env.sdfgi_enabled = false
	cap_env.ssao_enabled = false
	cap_env.glow_enabled = false
	cap_env.tonemap_mode = Environment.TONE_MAPPER_LINEAR

	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = MAP_WORLD_SIZE
	cam.near = 1.0
	cam.far = 360.0
	cam.environment = cap_env
	var center_xz := MAP_MIN_XZ + Vector2.ONE * (MAP_WORLD_SIZE * 0.5)
	cam.position = Vector3(center_xz.x, 165.0, center_xz.y)
	cam.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
	sub_vp.add_child(cam)
	add_child(sub_vp)
	cam.current = true

	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw

	var vp_tex := sub_vp.get_texture()
	var img := vp_tex.get_image() if vp_tex != null else null
	if img != null and not img.is_empty():
		img.generate_mipmaps()
		map_texture = ImageTexture.create_from_image(img)
		has_map_texture = true
	else:
		map_texture = _build_synthetic_campus_map_texture()
		has_map_texture = true

	sub_vp.queue_free()
	for n in hidden_nodes:
		if is_instance_valid(n):
			n.visible = true
	_bind_map_textures()


func _bind_map_textures() -> void:
	for sm in [radar_shader_mat, full_map_shader_mat]:
		if sm:
			sm.set_shader_parameter("map_tex", map_texture)
			sm.set_shader_parameter("has_map_tex", has_map_texture)


func _build_synthetic_campus_map_texture() -> ImageTexture:
	var sz := 512
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	img.fill(Color(0.24, 0.34, 0.22, 1.0))
	# Paint VIT Lake polygon blue
	var lake_poly := PackedVector2Array(CampusBuilder.VIT_LAKE_POLY.slice(0, CampusBuilder.VIT_LAKE_POLY.size() - 1))
	for py in range(sz):
		var wz := MAP_MIN_XZ.y + (float(py) / float(sz - 1)) * MAP_WORLD_SIZE
		for px in range(sz):
			var wx := MAP_MIN_XZ.x + (float(px) / float(sz - 1)) * MAP_WORLD_SIZE
			if Geometry2D.is_point_in_polygon(Vector2(wx, wz), lake_poly):
				img.set_pixel(px, py, Color(0.10, 0.45, 0.72, 1.0))
	# Paint road network grey
	for edge in ROAD_EDGES:
		var a := _world_xz_to_map_uv(ROAD_NODES[edge[0]]) * float(sz)
		var b := _world_xz_to_map_uv(ROAD_NODES[edge[1]]) * float(sz)
		var steps := int(maxf(8.0, a.distance_to(b) * 1.5))
		for s in range(steps + 1):
			var p := a.lerp(b, float(s) / float(steps))
			for oy in range(-2, 3):
				for ox in range(-2, 3):
					var ix := clampi(int(p.x) + ox, 0, sz - 1)
					var iy := clampi(int(p.y) + oy, 0, sz - 1)
					img.set_pixel(ix, iy, Color(0.22, 0.22, 0.23, 1.0))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _process(delta: float) -> void:
	_pulse_clock += delta
	_update_guard_alert_state(delta)
	_update_player_bars_and_waypoints()
	_update_world_beacon()

	var p_xz := _get_active_subject_xz()
	var fwd := _get_active_cam_fwd_xz()
	var speed_kmh := _get_active_speed_kmh()
	var alt_m := _get_active_altitude_m()

	# Smooth GTA 5 speed-based radar zoom-out (1.0x on foot -> 1.8x at 150 km/h or high helicopter flight)
	var spd_ratio := clampf(speed_kmh / 150.0, 0.0, 1.0)
	var alt_ratio := clampf((alt_m - 12.0) / 80.0, 0.0, 1.0)
	var zoom_factor := lerpf(1.0, 1.8, maxf(spd_ratio, alt_ratio))
	var indoors := interior_manager != null and not interior_manager.active_interior_id.is_empty()
	var target_mpp := (BASE_METERS_PER_PX * 0.42) if indoors else (BASE_METERS_PER_PX * zoom_factor)
	_current_meters_per_px = lerpf(_current_meters_per_px, target_mpp, clampf(delta * 4.0, 0.0, 1.0))

	if radar_shader_mat:
		radar_shader_mat.set_shader_parameter("player_xz", p_xz)
		radar_shader_mat.set_shader_parameter("cam_fwd_xz", fwd)
		radar_shader_mat.set_shader_parameter("meters_per_px", _current_meters_per_px)
		radar_shader_mat.set_shader_parameter("interior_mode", 1.0 if indoors else 0.0)

	# Radar border red/blue pulse during Wanted Level
	if radar_border_style:
		if wanted_level > 0:
			var flash_red := fmod(_pulse_clock, 0.44) < 0.22
			radar_border_style.border_color = Color(0.96, 0.16, 0.22, 0.96) if flash_red else Color(0.18, 0.56, 1.0, 0.96)
		else:
			radar_border_style.border_color = Color(0.18, 0.24, 0.30, 0.94)

	if radar_overlay:
		radar_overlay.queue_redraw()
	if is_full_map_open:
		_layout_full_map_rect()


func _update_player_bars_and_waypoints() -> void:
	if player == null:
		return
	if bar_health:
		bar_health.value = float(player.get("health")) if player.get("health") != null else 100.0
	if bar_stamina:
		bar_stamina.value = float(player.get("stamina")) if player.get("stamina") != null else 100.0
	if bar_oxygen:
		var o2 := float(player.get("oxygen")) if player.get("oxygen") != null else 100.0
		bar_oxygen.value = o2
		var swimming := bool(player.get("is_swimming"))
		if bar_o2_fill_style:
			if o2 < 20.0:
				var warn_flash := fmod(_pulse_clock, 0.36) < 0.18
				bar_o2_fill_style.bg_color = Color(1.0, 0.22, 0.24) if warn_flash else Color(0.18, 0.92, 1.0)
			elif swimming:
				bar_o2_fill_style.bg_color = Color(0.24, 0.94, 1.0)
			else:
				bar_o2_fill_style.bg_color = Color(0.10, 0.62, 0.76, 0.72)

	var p_xz := _get_active_subject_xz()
	if custom_waypoint_active and p_xz.distance_to(Vector2(custom_waypoint_world.x, custom_waypoint_world.z)) < 10.5:
		clear_custom_waypoint()
		if hud_owner and hud_owner.has_method("show_toast"):
			hud_owner.call("show_toast", "GPS Waypoint Reached!")
	if mission_waypoint_active and p_xz.distance_to(Vector2(mission_waypoint_world.x, mission_waypoint_world.z)) < 12.0:
		var m_lbl := mission_waypoint_label
		mission_waypoint_active = false
		if hud_owner and hud_owner.has_method("show_toast"):
			hud_owner.call("show_toast", "Reached %s!" % m_lbl)


func _update_guard_alert_state(delta: float) -> void:
	if wanted_level > 0:
		_wanted_timer -= delta
		if _wanted_timer <= 0.0:
			wanted_level = 0
	if npc_population == null or player == null:
		return
	var npcs_list = npc_population.get("npcs")
	if typeof(npcs_list) != TYPE_ARRAY:
		return
	var subj_pos := _get_active_subject_pos()
	var spd_kmh := _get_active_speed_kmh()
	var close_hit := false
	for rec in npcs_list:
		if str(rec.get("role", "")) != "security":
			continue
		var n3: Node3D = rec.get("node") as Node3D
		if n3 == null or not is_instance_valid(n3):
			continue
		var d := n3.global_position.distance_to(subj_pos)
		if d < 2.1 and (spd_kmh > 14.0 or Input.is_key_pressed(KEY_SHIFT)):
			close_hit = true
			break
	if close_hit:
		wanted_level = 1
		_wanted_timer = 14.0


func _get_active_subject_pos() -> Vector3:
	if player == null:
		return Vector3.ZERO
	if player.is_driving and player.active_car and is_instance_valid(player.active_car):
		return (player.active_car as Node3D).global_position
	return player.global_position


func _get_active_subject_xz() -> Vector2:
	var p := _get_active_subject_pos()
	return Vector2(p.x, p.z)


func _get_active_cam_fwd_xz() -> Vector2:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return Vector2(0.0, -1.0)
	var b := -cam.global_transform.basis.z
	var v2 := Vector2(b.x, b.z)
	if v2.length_squared() < 0.0001:
		return Vector2(0.0, -1.0)
	return v2.normalized()


func _get_active_speed_kmh() -> float:
	if player == null:
		return 0.0
	if player.is_driving and player.active_car and player.active_car.has_method("get_speed_kmh"):
		return float(player.active_car.call("get_speed_kmh"))
	return Vector2(player.velocity.x, player.velocity.z).length() * 3.6


func _get_active_altitude_m() -> float:
	if player != null and player.is_driving and player.active_car and player.active_car.get("is_helicopter"):
		if player.active_car.has_method("get_altitude_m"):
			return float(player.active_car.call("get_altitude_m"))
	return 0.0


func _project_world_to_radar(world_xz: Vector2, player_xz: Vector2, fwd: Vector2) -> Vector2:
	var right := Vector2(-fwd.y, fwd.x)
	var rel := world_xz - player_xz
	var sx_m := rel.dot(right)
	var sy_m := -rel.dot(fwd)
	var px_per_m := 1.0 / maxf(_current_meters_per_px, 0.05)
	var anchor := Vector2(RADAR_WIDTH * PLAYER_ANCHOR_UV.x, RADAR_HEIGHT * PLAYER_ANCHOR_UV.y)
	return anchor + Vector2(sx_m, sy_m) * px_per_m


func _clamp_to_radar_border(pt: Vector2, margin: float = 10.0) -> Vector2:
	var anchor := Vector2(RADAR_WIDTH * PLAYER_ANCHOR_UV.x, RADAR_HEIGHT * PLAYER_ANCHOR_UV.y)
	var min_b := Vector2(margin, margin)
	var max_b := Vector2(RADAR_WIDTH - margin, RADAR_HEIGHT - margin)
	if pt.x >= min_b.x and pt.x <= max_b.x and pt.y >= min_b.y and pt.y <= max_b.y:
		return pt
	var dir := pt - anchor
	var t_min := 1.0
	if absf(dir.x) > 0.001:
		var tx := ((max_b.x - anchor.x) if dir.x > 0.0 else (min_b.x - anchor.x)) / dir.x
		if tx > 0.0:
			t_min = minf(t_min, tx)
	if absf(dir.y) > 0.001:
		var ty := ((max_b.y - anchor.y) if dir.y > 0.0 else (min_b.y - anchor.y)) / dir.y
		if ty > 0.0:
			t_min = minf(t_min, ty)
	return anchor + dir * t_min


func _nearest_road_node(xz: Vector2) -> int:
	var best_i := 0
	var best_d := INF
	for i in range(ROAD_NODES.size()):
		var d := xz.distance_squared_to(ROAD_NODES[i])
		if d < best_d:
			best_d = d
			best_i = i
	return best_i


func _compute_gps_route(start_xz: Vector2, goal_xz: Vector2) -> Array[Vector2]:
	var out: Array[Vector2] = [start_xz]
	# Direct flight / swim / close target uses clean direct line
	var direct_dist := start_xz.distance_to(goal_xz)
	if direct_dist < 65.0 or _get_active_altitude_m() > 10.0:
		out.append(goal_xz)
		return out

	var n_count := ROAD_NODES.size()
	var s_idx := _nearest_road_node(start_xz)
	var g_idx := _nearest_road_node(goal_xz)
	if s_idx == g_idx:
		out.append(goal_xz)
		return out

	var adj := []
	adj.resize(n_count)
	for i in range(n_count):
		adj[i] = []
	for e in ROAD_EDGES:
		var u: int = e[0]
		var v: int = e[1]
		var w := ROAD_NODES[u].distance_to(ROAD_NODES[v])
		adj[u].append([v, w])
		adj[v].append([u, w])

	var dist := PackedFloat32Array()
	var prev := PackedInt32Array()
	var visited := PackedByteArray()
	dist.resize(n_count)
	prev.resize(n_count)
	visited.resize(n_count)
	for i in range(n_count):
		dist[i] = 1e9
		prev[i] = -1
		visited[i] = 0
	dist[s_idx] = 0.0

	for _step in range(n_count):
		var u := -1
		var best := 1e9
		for i in range(n_count):
			if visited[i] == 0 and dist[i] < best:
				best = dist[i]
				u = i
		if u == -1 or u == g_idx:
			break
		visited[u] = 1
		for nb in adj[u]:
			var v: int = nb[0]
			var alt := dist[u] + float(nb[1])
			if alt < dist[v]:
				dist[v] = alt
				prev[v] = u

	var rev: Array[Vector2] = []
	var cur := g_idx
	while cur != -1:
		rev.append(ROAD_NODES[cur])
		cur = prev[cur]
	rev.reverse()
	for pt in rev:
		out.append(pt)
	out.append(goal_xz)
	return out


func _on_draw_radar_overlay() -> void:
	var p_xz := _get_active_subject_xz()
	var fwd := _get_active_cam_fwd_xz()
	var indoors := interior_manager != null and not interior_manager.active_interior_id.is_empty()
	var anchor := Vector2(RADAR_WIDTH * PLAYER_ANCHOR_UV.x, RADAR_HEIGHT * PLAYER_ANCHOR_UV.y)

	if indoors:
		# Draw green [E] Exit door blips relative to active interior floorplan
		if interior_manager and interior_manager.get("_active_exit_triggers") != null:
			var exits: Array = interior_manager.get("_active_exit_triggers")
			for ex in exits:
				var wp: Vector3 = ex.get("world_pos", Vector3.ZERO)
				var sp := _project_world_to_radar(Vector2(wp.x, wp.z), p_xz, fwd)
				sp = _clamp_to_radar_border(sp, 11.0)
				radar_overlay.draw_circle(sp, 6.5, Color(0.06, 0.14, 0.08, 0.95))
				radar_overlay.draw_circle(sp, 4.8, Color(0.18, 0.92, 0.42))
				_draw_badge_text(radar_overlay, sp + Vector2(-3.5, 4.0), "E", Color(0.04, 0.10, 0.05), 10)
		distance_label.text = "INTERIOR"
		_draw_player_arrow(radar_overlay, anchor, 7.5)
		return

	# 1. GPS Route Line (Yellow for Mission, Purple for Custom Waypoint)
	var nav_dist_m := -1.0
	var nav_col := Color(0.98, 0.84, 0.16)
	if custom_waypoint_active:
		var cw2 := Vector2(custom_waypoint_world.x, custom_waypoint_world.z)
		nav_dist_m = p_xz.distance_to(cw2)
		nav_col = Color(0.72, 0.34, 1.0)
		_draw_gps_line_on_radar(p_xz, cw2, fwd, Color(0.70, 0.32, 1.0, 0.92))
	elif mission_waypoint_active:
		var mw2 := Vector2(mission_waypoint_world.x, mission_waypoint_world.z)
		nav_dist_m = p_xz.distance_to(mw2)
		nav_col = Color(1.0, 0.86, 0.16)
		_draw_gps_line_on_radar(p_xz, mw2, fwd, Color(0.98, 0.84, 0.16, 0.90))

	if nav_dist_m >= 0.0:
		distance_label.add_theme_color_override("font_color", nav_col)
		distance_label.text = "%d m" % int(round(nav_dist_m)) if nav_dist_m < 1000.0 else ("%.1f km" % (nav_dist_m / 1000.0))
	else:
		distance_label.text = ""

	# 2. Nearby Parked Vehicles & Boats
	if vehicle_spawner and vehicle_spawner.get("vehicles") != null:
		for v in vehicle_spawner.get("vehicles"):
			if not is_instance_valid(v):
				continue
			if player and player.active_car == v:
				continue
			var vp: Vector3 = (v as Node3D).global_position
			var sp := _project_world_to_radar(Vector2(vp.x, vp.z), p_xz, fwd)
			if sp.x < 4.0 or sp.x > RADAR_WIDTH - 4.0 or sp.y < 4.0 or sp.y > RADAR_HEIGHT - 4.0:
				continue
			if v.get("is_helicopter"):
				_draw_badge_box(radar_overlay, sp, Color(0.12, 0.18, 0.24), Color(0.35, 0.88, 1.0), "H", 7.0)
			else:
				radar_overlay.draw_circle(sp, 3.3, Color(0.06, 0.08, 0.10))
				radar_overlay.draw_circle(sp, 2.2, Color(0.84, 0.90, 0.98))

	# 3. Security Guards (blue dots, flashing red/blue when Wanted Level active)
	if npc_population and npc_population.get("npcs") != null:
		var flash_red := fmod(_pulse_clock, 0.44) < 0.22
		for rec in npc_population.get("npcs"):
			if str(rec.get("role", "")) != "security":
				continue
			var n3: Node3D = rec.get("node") as Node3D
			if n3 == null or not is_instance_valid(n3):
				continue
			var sp := _project_world_to_radar(Vector2(n3.global_position.x, n3.global_position.z), p_xz, fwd)
			if sp.x < 4.0 or sp.x > RADAR_WIDTH - 4.0 or sp.y < 4.0 or sp.y > RADAR_HEIGHT - 4.0:
				continue
			var g_col := Color(0.24, 0.62, 1.0)
			if wanted_level > 0:
				g_col = Color(0.98, 0.18, 0.22) if flash_red else Color(0.18, 0.56, 1.0)
			radar_overlay.draw_circle(sp, 3.8, Color(0.04, 0.06, 0.10))
			radar_overlay.draw_circle(sp, 2.6, g_col)

	# 4. Fixed Key Facility Icons: Helipad (H), Health Centre (+), Hostel (Q)
	for fac in [
		{"xz": Vector2(562.0, -584.0), "bg": Color(0.08, 0.24, 0.34), "fg": Color(0.42, 0.92, 1.0), "txt": "H"},
		{"xz": Vector2(-114.0, -58.0), "bg": Color(0.86, 0.14, 0.18), "fg": Color(1.0, 1.0, 1.0), "txt": "+"},
		{"xz": Vector2(780.0, -358.0), "bg": Color(0.68, 0.44, 0.08), "fg": Color(1.0, 0.94, 0.62), "txt": "Q"},
	]:
		var fsp := _project_world_to_radar(fac["xz"], p_xz, fwd)
		if fsp.x >= -10.0 and fsp.x <= RADAR_WIDTH + 10.0 and fsp.y >= -10.0 and fsp.y <= RADAR_HEIGHT + 10.0:
			fsp = _clamp_to_radar_border(fsp, 10.0)
			_draw_badge_box(radar_overlay, fsp, fac["bg"], fac["fg"], fac["txt"], 7.5)

	# 5. Edge-Clamped Active Mission Waypoint (Yellow Star/Ring)
	if mission_waypoint_active:
		var msp := _clamp_to_radar_border(_project_world_to_radar(Vector2(mission_waypoint_world.x, mission_waypoint_world.z), p_xz, fwd), 11.0)
		radar_overlay.draw_circle(msp, 7.5, Color(0.08, 0.08, 0.04, 0.92))
		radar_overlay.draw_arc(msp, 6.2, 0.0, TAU, 18, Color(1.0, 0.86, 0.14), 2.0)
		radar_overlay.draw_circle(msp, 3.0, Color(1.0, 0.92, 0.28))

	# 6. Edge-Clamped Custom User Waypoint (Purple Pin)
	if custom_waypoint_active:
		var csp := _clamp_to_radar_border(_project_world_to_radar(Vector2(custom_waypoint_world.x, custom_waypoint_world.z), p_xz, fwd), 11.0)
		radar_overlay.draw_circle(csp, 7.2, Color(0.10, 0.04, 0.16, 0.95))
		radar_overlay.draw_circle(csp, 5.2, Color(0.68, 0.28, 0.98))
		radar_overlay.draw_circle(csp, 2.0, Color(0.96, 0.90, 1.0))

	# 7. White-bordered Player Arrow locked to center-bottom
	_draw_player_arrow(radar_overlay, anchor, 7.5)


func _draw_gps_line_on_radar(start_xz: Vector2, goal_xz: Vector2, fwd: Vector2, col: Color) -> void:
	var route := _compute_gps_route(start_xz, goal_xz)
	if route.size() < 2:
		return
	var pts := PackedVector2Array()
	for wpt in route:
		pts.append(_project_world_to_radar(wpt, start_xz, fwd))
	for i in range(pts.size() - 1):
		radar_overlay.draw_line(pts[i], pts[i + 1], Color(0.04, 0.04, 0.06, 0.72), 5.0, true)
		radar_overlay.draw_line(pts[i], pts[i + 1], col, 3.0, true)


func _on_draw_full_map_overlay() -> void:
	if not is_full_map_open:
		return
	var r := _get_full_map_square_rect()
	var tl: Vector2 = r["tl"]
	var side: float = float(r["side"])
	var p_xz := _get_active_subject_xz()

	# 1. GPS Route Paths on Full Map
	if custom_waypoint_active:
		_draw_full_map_route(p_xz, Vector2(custom_waypoint_world.x, custom_waypoint_world.z), tl, side, Color(0.74, 0.34, 1.0, 0.95))
	elif mission_waypoint_active:
		_draw_full_map_route(p_xz, Vector2(mission_waypoint_world.x, mission_waypoint_world.z), tl, side, Color(1.0, 0.86, 0.16, 0.92))

	# 2. Key Labeled Landmarks
	for lm in KEY_MAP_LABELS:
		var px := tl + _world_xz_to_map_uv(lm["xz"]) * side
		full_map_overlay.draw_circle(px, 4.2, Color(0.05, 0.07, 0.10, 0.92))
		full_map_overlay.draw_circle(px, 2.8, Color(0.45, 0.82, 0.98))
		_draw_badge_text(full_map_overlay, px + Vector2(6.0, 4.0), str(lm["name"]), Color(0.95, 0.97, 1.0), 12)

	# 3. Special Badges (Helipad H, Health Centre +, Q-Block)
	for fac in [
		{"xz": Vector2(562.0, -584.0), "bg": Color(0.08, 0.24, 0.34), "fg": Color(0.42, 0.92, 1.0), "txt": "H"},
		{"xz": Vector2(-114.0, -58.0), "bg": Color(0.86, 0.14, 0.18), "fg": Color(1.0, 1.0, 1.0), "txt": "+"},
		{"xz": Vector2(780.0, -358.0), "bg": Color(0.68, 0.44, 0.08), "fg": Color(1.0, 0.94, 0.62), "txt": "Q"},
	]:
		var fpx := tl + _world_xz_to_map_uv(fac["xz"]) * side
		_draw_badge_box(full_map_overlay, fpx, fac["bg"], fac["fg"], fac["txt"], 9.5)

	# 4. Mission Waypoint (Yellow Star/Ring) & Custom Waypoint (Purple Pin)
	if mission_waypoint_active:
		var mpx := tl + _world_xz_to_map_uv(Vector2(mission_waypoint_world.x, mission_waypoint_world.z)) * side
		full_map_overlay.draw_circle(mpx, 10.0, Color(0.08, 0.08, 0.04, 0.92))
		full_map_overlay.draw_arc(mpx, 8.5, 0.0, TAU, 20, Color(1.0, 0.86, 0.14), 2.5)
		full_map_overlay.draw_circle(mpx, 4.0, Color(1.0, 0.92, 0.28))
		_draw_badge_text(full_map_overlay, mpx + Vector2(11.0, 4.0), mission_waypoint_label, Color(1.0, 0.90, 0.25), 13)

	if custom_waypoint_active:
		var cpx := tl + _world_xz_to_map_uv(Vector2(custom_waypoint_world.x, custom_waypoint_world.z)) * side
		full_map_overlay.draw_circle(cpx, 9.5, Color(0.08, 0.03, 0.14, 0.95))
		full_map_overlay.draw_circle(cpx, 7.0, Color(0.70, 0.28, 1.0))
		full_map_overlay.draw_circle(cpx, 2.5, Color(1.0, 1.0, 1.0))
		_draw_badge_text(full_map_overlay, cpx + Vector2(10.0, 4.0), "GPS PIN", Color(0.86, 0.62, 1.0), 12)

	# 5. Live Player Arrow rotated to heading on Full Map
	var ppx := tl + _world_xz_to_map_uv(p_xz) * side
	var fwd := _get_active_cam_fwd_xz()
	var rot := atan2(fwd.x, -fwd.y)
	_draw_rotated_player_arrow(full_map_overlay, ppx, 9.5, rot)


func _draw_full_map_route(start_xz: Vector2, goal_xz: Vector2, tl: Vector2, side: float, col: Color) -> void:
	var route := _compute_gps_route(start_xz, goal_xz)
	if route.size() < 2:
		return
	for i in range(route.size() - 1):
		var p0 := tl + _world_xz_to_map_uv(route[i]) * side
		var p1 := tl + _world_xz_to_map_uv(route[i + 1]) * side
		full_map_overlay.draw_line(p0, p1, Color(0.04, 0.04, 0.06, 0.8), 6.0, true)
		full_map_overlay.draw_line(p0, p1, col, 3.2, true)


func _draw_player_arrow(ctrl: Control, pos: Vector2, sz: float) -> void:
	_draw_rotated_player_arrow(ctrl, pos, sz, 0.0)


func _draw_rotated_player_arrow(ctrl: Control, pos: Vector2, sz: float, ang: float) -> void:
	var raw := [
		Vector2(0.0, -sz),
		Vector2(sz * 0.72, sz * 0.75),
		Vector2(0.0, sz * 0.35),
		Vector2(-sz * 0.72, sz * 0.75),
	]
	var border_pts := PackedVector2Array()
	var inner_pts := PackedVector2Array()
	for p in raw:
		var rp: Vector2 = p.rotated(ang)
		border_pts.append(pos + rp * 1.24)
		inner_pts.append(pos + rp)
	ctrl.draw_colored_polygon(border_pts, Color(0.05, 0.06, 0.08, 0.96))
	ctrl.draw_colored_polygon(inner_pts, Color(0.98, 0.99, 1.0, 1.0))


func _draw_badge_box(ctrl: Control, pos: Vector2, bg: Color, fg: Color, txt: String, r: float) -> void:
	ctrl.draw_circle(pos, r + 1.5, Color(0.04, 0.05, 0.07, 0.95))
	ctrl.draw_circle(pos, r, bg)
	var font := ThemeDB.fallback_font
	if font:
		ctrl.draw_string(font, pos + Vector2(-3.8, 4.2), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, fg)


func _draw_badge_text(ctrl: Control, pos: Vector2, txt: String, col: Color, fsize: int) -> void:
	var font := ThemeDB.fallback_font
	if font:
		ctrl.draw_string(font, pos + Vector2(1.0, 1.0), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, Color(0.03, 0.04, 0.06, 0.95))
		ctrl.draw_string(font, pos, txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, col)
