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
var view: SubViewport
var camera: Camera3D

func _initialize():
	bake.call_deferred()

func bake():
	var folder := OS.get_cmdline_user_args()[0]
	view = SubViewport.new()
	view.size = Vector2i(320,320)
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
	for key in ACTORS:
		var spec: Array = ACTORS[key]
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
		var focus := Vector3(0,spec[1],0)
		camera.size = spec[2]
		for frame in 10:
			if key=="gull" and frame==9: focus.y=1.3
			var clip: String = "move" if frame<8 else spec[frame-5]
			if not player.has_animation(clip):
				push_error(path+" missing "+clip)
				quit(1)
				return
			player.play(clip)
			player.pause()
			player.seek(player.current_animation_length*(frame/8.0 if frame<8 else .27 if frame==8 else .52),true)
			for d in 8:
				var a := (d+2)*PI/4.0
				camera.position = focus + Vector3(sin(a),tan(deg_to_rad(28)),cos(a))*7.0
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
