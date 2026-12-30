extends SceneTree
## Sample the same character displays, weapons and poses as the original game.
const ACTORS := {
	"hero": "tekali_combat", "jieun": "jieun_display",
	"minji": "minji_display", "sujin": "sujin_display"
}
const OUT := "res://../player-frames/"
var view: SubViewport
var camera: Camera3D

# Tekali follows the action clock of the original player's visual component.
class Clock:
	const CLIP_FADE_SECONDS := 0.0
	var _clip := "idle"
	var _motion_kind := ""
	var _focus_tool := ""
	var _focus_cycle := 0
	var _gun_pose := {"raised":0.0}
	var clip_time := 0.0
	var clip_length := 1.0
	var _idle_time := 0.0
	var _run_time := 0.0
	var _run_weight := 0.0
	var staff_visual: Node3D
	func _length(_name): return clip_length

func _initialize():
	export_all.call_deferred()

func export_all():
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(OUT))
	view = SubViewport.new()
	view.size = Vector2i(448,448)
	view.transparent_bg = true
	view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(view)
	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	view.add_child(camera)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, -25, 0)
	sun.light_energy = 1.8
	view.add_child(sun)
	var env := Environment.new()
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.86,0.89,1)
	env.ambient_light_energy = 1.1
	camera.environment = env
	await render_sheets()

func render_sheets():
	for id in ACTORS:
		if not await bake(id):
			quit(1)
			return
	var turret = load("res://assets/actors/summons_v3/turret_parts.glb").instantiate()
	view.add_child(turret)
	camera.size = 1.62
	for d in 8:
		if not await capture("turret",d,0,0.37):
			quit(1)
			return
	print("Rendered turret")
	quit()

func capture(sheet: String, d: int, frame: int, height: float) -> bool:
	var a := (d-2)*PI/4.0
	var focus := Vector3(0,height,0)
	camera.position = focus + Vector3(sin(a),tan(deg_to_rad(28)),cos(a))*6.0
	camera.look_at(focus)
	await RenderingServer.frame_post_draw
	var image := view.get_texture().get_image()
	var file := OUT+"%s-%d-%d.png" % [sheet,d,frame]
	if image.is_empty() or image.get_used_rect().size.x == 0 or image.save_png(file) != OK:
		push_error("No image: "+file)
		return false
	return true

func bake(id: String) -> bool:
	var actor = load("res://scripts/"+ACTORS[id]+".gd").new()
	var clock := Clock.new()
	var group := Node3D.new()
	view.add_child(group)
	group.add_child(actor)
	if not actor.setup(): return false
	actor.show()
	if id == "hero":
		var staff = load("res://scripts/staff_visual.gd").new()
		group.add_child(staff)
		if not staff.initialize(): return false
		clock.staff_visual = staff
	elif id == "jieun":
		clock.staff_visual = load("res://assets/weapons/staff_pair_v1/crystal.glb").instantiate()
		group.add_child(clock.staff_visual)
		actor.activate(null,"combat")
	else:
		actor.activate(null,null,"combat")
		print(id, " ", actor.guides[1].clips.keys())

	for sheet in (["minji","minjicut"] if id == "minji" else [id]):
		var dual: bool = sheet == "minjicut"
		camera.size = 3.8 if dual else 2.38 if id == "hero" else 2.65
		var moves := [["dual_idle" if dual else "idle_ready" if id == "jieun" else "idle",0.0]]
		for i in 8: moves.append(["dual_run" if dual else "run",i/8.0])
		if dual:
			for t in [.1,.29,.41,.48,.56,.71,.88]: moves.append(["attack",t])
			for clip in ["dual_attack_01","dual_attack_02"]:
				for t in [.15,.33,.46,.57,.73,.89]: moves.append([clip,t])
		for frame in moves.size():
			var clip: String = moves[frame][0]
			var t: float = moves[frame][1]
			if id in ["hero","jieun"]:
				# Warm up the hair and cloth before sampling a seamless run cycle.
				var steps := 25 if frame <= 1 else 3
				for sub in range(1-steps,1):
					var phase := fposmod(t+sub/24.0,1.0) if clip == "run" else t
					if id == "hero":
						clock._clip = clip
						clock.clip_time = phase
						clock._run_time = phase
						clock._run_weight = 1.0 if clip == "run" else 0.0
						actor.sync(clock,1.0/48)
					else:
						actor.sample(clip,phase,0.5)
						actor.step_secondary(1.0/48,false,true)
						clock.staff_visual.transform = actor.grip
			else:
				if not actor.guides[1].clips.has(clip):
					push_error("Missing animation: "+clip)
					return false
				actor.sample(clip,t)
			for d in 8:
				if not await capture(sheet,d,frame,0.76): return false
		print("Rendered ",sheet)
	group.free()
	return true
