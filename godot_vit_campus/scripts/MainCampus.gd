extends Node3D

@onready var campus_builder: CampusBuilder = $CampusBuilder
@onready var weather_controller: WeatherController = $WeatherController
@onready var interior_manager: InteriorManager = $InteriorManager
@onready var player: PlayerController = $Player
@onready var vehicle_spawner: VehicleSpawner = $VehicleSpawner
@onready var npc_population: CampusNPCPopulation = $CampusNPCPopulation
@onready var hud: CampusHUD = $HUD


func _ready() -> void:
	if campus_builder and weather_controller:
		campus_builder.bind_weather(weather_controller)
		weather_controller.setup(
			campus_builder.world_env,
			campus_builder.sun_light,
			campus_builder.fill_light,
			campus_builder.moon_light
		)

	var vehicles: Array[Node] = []
	if vehicle_spawner:
		vehicles = vehicle_spawner.spawn_campus_fleet(campus_builder)

	if npc_population:
		npc_population.set_vehicles_ref(vehicles)

	if interior_manager:
		interior_manager.set_exterior_refs(campus_builder, vehicle_spawner, npc_population)
		if weather_controller and not interior_manager.interior_mode_changed.is_connected(weather_controller.set_indoors_mode):
			interior_manager.interior_mode_changed.connect(weather_controller.set_indoors_mode)

	if player:
		player.setup(campus_builder, hud, vehicles, weather_controller, interior_manager)
	if weather_controller:
		weather_controller.set_world_refs(campus_builder, hud)
	if hud:
		hud.setup(campus_builder, player, weather_controller, interior_manager, npc_population, vehicle_spawner)
