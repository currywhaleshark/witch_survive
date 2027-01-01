extends SceneTree
## The alley uses -Z-forward actors and a clockwise, eight-row sprite sheet.
const ACTORS := {
	"cart": ["street_v2/cart/cart_v2", .54, 4.2, "charge_prepare", "charge"],
	"caller": ["street_v2/lamp_caller/lamp_caller_v2", 1.36, 3.58, "attack", "attack"],
	"gull": ["act2_avenue_v1/a2_gull/a2_gull", 2.22, 3.1, "dive_prepare", "dive"],
	"buoy": ["act2_avenue_v1/a2_buoy/a2_buoy", .72, 2.92, "attack", "burst"],
	"slag": ["foundry_v2/a2_slag/a2_slag_v2", .52, 2.85, "attack", "attack"],
	"welder": ["foundry_v2/a2_welder/a2_welder_v2", .78, 2.4, "attack", "attack"],
	"winder": ["act4_wave2_v1/a4_winder", .4, 1.98, "attack", "attack"],
	"warper": ["act4_mid_v1/a4_warper", 1.06, 3.2, "a4_slow", "a4_slow"]
}
const REGIONAL := {
	"rim": ["street_v2/rim_thrower/rim_thrower_v2", 1.1, 4.5, "attack", "attack"],
	"drum": ["act2_avenue_v1/a2_drum/a2_drum", 1.1, 4.5, "attack", "attack"],
	"chain": ["act2_avenue_v1/a2_anchor/a2_anchor", 1.1, 5.3, "throw", "throw"],
	"impeller": ["act3_waterworks_v1/a3_impeller/a3_impeller_v1", .8, 4.0, "suction", "suction"],
	"banner": ["act4_wave2_v1/a4_banner", .95, 4.2, "a4_shelter", "a4_shelter"]
}
const EXTRAS := {
	"brute": ["brute_v2/brute_v2", .87, 3.65, "attack", "attack"],
	"rag": ["rag_v2/rag_v2", .79, 2.85, "attack", "attack"],
	"wraith": ["act3_junction_v1/a3_piper/a3_piper_v1", .9, 2.48, "attack", "attack"],
	"mimic": ["act2_avenue_v1/a2_mimic/a2_mimic", .96, 4.4, "lob", "attack"]
}
# Bosses use the same eight bearings and two action columns as street enemies.
const BOSSES := {
	"crossing": ["signal_v2/crossing_keeper/crossing_keeper_v2", "signal", "attack"],
	"turnstile": ["station_legs_v3/q3_turnstile/q3_turnstile_v3", "charge_prepare", "charge"],
	"shutter": ["shutter_v2/electric_shutter_v2", "charge_prepare", "attack"],
	"threshold": ["boss_v2/q4_threshold/q4_threshold_v2", "maze", "refraction"],
	"angler": ["act3_waterworks_v1/a3_angler/a3_angler_v1", "charge_prepare", "charge"],
	"anchor": ["foundry_v2/sunken_anchor/sunken_anchor_v2", "hook_throw", "hook_throw"],
	"gantry": ["act2_avenue_v1/a2_gantry/a2_gantry", "signal", "throw"],
	"harpoon": ["act2_avenue_v1/a2_keeper/a2_keeper", "fog", "harpoon"],
	"forklift": ["avenue_v2/a2_forklift/a2_forklift_v2", "charge_prepare", "charge"],
	"saw": ["shipyard_v2/power_saw/power_saw_v2", "melee", "attack"],
	"furnace": ["foundry_v2/a2_furnace/a2_furnace_v2", "overheat", "ladle"],
	"anvil": ["act2_avenue_v1/a2_anvil_boss/a2_anvil_boss", "forge_barrage", "anvil_slam"],
	"dialguard": ["act4_mid_v1/a4_dial_guard", "guard", "a4_bash"],
	"orrery": ["act4_mid_v1/a4_orrery", "a4_spiral", "a4_spiral"],
	"executor": ["act4_wave2_v1/a4_executor", "wind", "sweep_r"],
	"pendulum": ["act4_mid_v1/a4_pendulum_boss", "lock_0447", "sweep"]
}
const REGIONAL_BOSSES := {
	"bench": ["street_v2/bench_dog/bench_dog_v2", "attack", "attack_b"],
	"chart": ["chart_v2/chart_spider/chart_spider_v2", "charge_prepare", "charge"],
	"fan": ["fan_v2/fan_ghost/fan_ghost_v2", "attack", "attack_b"],
	"chorus": ["boss_v2/q2_chorus/q2_chorus_v2", "chorus_line", "chorus_wave"],
	"drowned": ["act3_waterworks_v1/a3_drowned/a3_drowned_v1", "attack", "attack"],
	"pipejet": ["act3_junction_v1/a3_pipe_golem/a3_pipe_golem_v1", "attack", "pressure_jet"],
	"backflow": ["act3_basin_dungeons_v1/a3_backflow_pump_named", "surge", "surge"],
	"warden": ["act3_plaza_v1/a3_stitched_warden", "lash", "sweep"],
	"fogcrow": ["crow_v2/fog_crow_v2", "attack", "attack_b"],
	"sniper": ["act2_avenue_v1/a2_sniper/a2_sniper", "aim", "attack"],
	"radio": ["act2_avenue_v1/a2_radio/a2_radio", "beam", "lightning"],
	"radar": ["act2_avenue_v1/a2_radar/a2_radar", "scan", "beam"],
	"bulkhead": ["shutter_v2/bulkhead_maw_v2", "charge_prepare", "charge"],
	"gas": ["act2_avenue_v1/a2_gas/a2_gas", "charge_prepare", "roll"],
	"press": ["act2_avenue_v1/a2_press/a2_press", "attack", "attack"],
	"engine": ["act4_boiler_v1/a4_main_engine", "stoke", "shell"],
	"clockcrow": ["act4_wave2_v1/a4_crow", "a4_feathers", "a4_stoop"],
	"gargoyle": ["act4_mid_v1/a4_gargoyle", "a4_pounce", "pounce"],
	"lamp": ["act4_wave2_v1/a4_lamp", "a4_beam", "a4_beam"],
	"gate": ["act4_wave2_v1/a4_gate_warden", "a4_thrust", "a4_drop"],
	"seam": ["act3_plaza_v1/a3_stitched_shard", "attack", "attack"]
}
# These rigs face +Z in the source GLBs. The original game adds a half-turn
# in market_school_visual.gd and stitched_warden_visual.gd before animating.
const PLUS_Z := ["backflow", "warden", "seam", "radio", "radar", "anvil"]
var view: SubViewport
var camera: Camera3D

func _initialize():
	bake.call_deferred()

func bake():
	var folder := OS.get_cmdline_user_args()[0]
	var regional_bosses := OS.get_cmdline_user_args().has("--regional-bosses")
	var bosses := regional_bosses or OS.get_cmdline_user_args().has("--bosses")
	view = SubViewport.new()
	view.size = Vector2i(512,512) if bosses else Vector2i(320,320)
	view.transparent_bg = true
	view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(view)
	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	view.add_child(camera)
	var env := Environment.new()
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(.9,.93,1)
	env.ambient_light_energy = 1.2
	camera.environment = env
	for side in [-1,1]:
		var sun := DirectionalLight3D.new()
		camera.add_child(sun)
		sun.rotation_degrees = Vector3(-23,-36 if side < 0 else 146,0)
		sun.light_color = Color(1,.91,.8) if side < 0 else Color(.55,.83,1)
		sun.light_energy = 2.0 if side < 0 else 2.8
	var actors := EXTRAS if OS.get_cmdline_user_args().has("--extras") else BOSSES if bosses else ACTORS
	if OS.get_cmdline_user_args().has("--regional"):
		actors = REGIONAL
	if regional_bosses:
		actors = REGIONAL_BOSSES
	for key in actors:
		var spec: Array = actors[key]
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		var path := folder.path_join(spec[0]+".glb")
		if doc.append_from_file(path,state) != OK:
			push_error(path)
			quit(1)
			return
		var actor := doc.generate_scene(state)
		view.add_child(actor)
		var player := actor.find_children("*","AnimationPlayer",true,false)[0] as AnimationPlayer
		player.playback_auto_capture = false
		var yaw := PI if key in PLUS_Z else 0.0
		var walk := "idle" if key=="chorus" else "move"
		var focus := Vector3(0,1.5 if bosses else spec[1],0)
		camera.size = 11.0 if bosses else spec[2]
		if bosses:
			# Measure a front pose first so differently scaled rigs retain detail.
			player.play(walk)
			player.pause()
			player.seek(0,true)
			camera.position = focus + Vector3(0,tan(deg_to_rad(28)),-cos(yaw))*18.0
			camera.look_at(focus)
			await RenderingServer.frame_post_draw
			var bounds := view.get_texture().get_image().get_used_rect()
			focus.y += (.5 - float(bounds.get_center().y)/view.size.y)*camera.size/cos(deg_to_rad(28))
			var margin := 2.7 if key=="saw" else 2.55 if regional_bosses else 2.15
			camera.size *= margin*maxf(bounds.size.x,bounds.size.y)/view.size.x
		for frame in 10:
			if key=="gull" and frame==9: focus.y=1.3
			var clip: String = walk if frame<8 else spec[frame-7 if bosses else frame-5]
			var progress := frame/8.0 if frame<8 else .27 if frame==8 else .52
			# This clip spins the dish. In battle the sweep already turns the sprite.
			if clip == "scan": progress = 0.0
			# The container never walks. Use columns 0..7 for its lid instead.
			if key=="mimic" and frame<8:
				clip = "closed" if frame==0 else "idle" if frame==7 else "open"
				progress = frame/7.0
			if not player.has_animation(clip):
				push_error(path+" missing "+clip)
				quit(1)
				return
			player.play(clip)
			player.pause()
			player.seek(player.current_animation_length*progress,true)
			for d in 8:
				var a := (d+2)*PI/4.0 + yaw
				camera.position = focus + Vector3(sin(a),tan(deg_to_rad(28)),cos(a))*(18.0 if bosses else 7.0)
				camera.look_at(focus)
				await RenderingServer.frame_post_draw
				var image := view.get_texture().get_image()
				var file := "res://%s-%d-%d.png" % [key,d,frame]
				if image.get_used_rect().size.x == 0 or image.save_png(file) != OK:
					push_error(file)
					quit(1)
					return
		print("Rendered ",key)
		actor.free()
	quit()
