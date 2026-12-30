extends "res://players.gd"
## Offline export only. Keep the combat model's gloves, weapon and skirt together.
## The eight running poses are sampled separately from the attack tracks.
const TOOLS := ["bolt_cutter","grinder","chainsaw"]
const TOOL_CLIPS := ["attack_thrust","grinder_sweep","saw_loop"]
const TOOL_TIMES := [
	[.18,.32,.43,.48,.5,.55,.64,.73,.82,.94],
	[.12,.24,.3125,.39,.46,.53,.60,.69,.80,.92],
	[.0,.1,.2,.3,.4,.5,.6,.7,.8,.9]
]
const TOOL_SPAN := 4.4
const SCISSOR_SPAN := 3.8
var waist_samples := PackedVector3Array()

func render_sheets():
	if not await export_tools() or not await export_scissors():
		quit(1)
		return
	print("Rendered melee")
	quit()

# The two combat meshes are vertex animated. Use the rest-pose vertex groups
# for the boots and legs, never a screen-space cut that would slice a blade.
func split_materials(mats: Array, minji: bool):
	var test := """int point_id = int(round(UV2.x));
		leg = ((point_id >= 432 && point_id < 1156) || (point_id >= 1321 && point_id < 1829)
			|| (point_id >= 5567 && point_id < 6191)) ? 1.0 : 0.0;"""
	if minji:
		test = """int point_id = int(CUSTOM0.x);
		leg = CUSTOM0.w < 0.5 && ((point_id >= 6904 && point_id < 7678 && VERTEX.y < 0.69)
			|| (point_id >= 11527 && point_id < 12305) || (point_id >= 12333 && point_id < 14149)) ? 1.0 : 0.0;"""
	for mat in mats:
		var original: String = mat.shader.code
		var shader := Shader.new()
		shader.code = original.replace("void vertex() {", "varying float leg; uniform int layer = 0;\nvoid vertex() {\n"+test).replace(
			"void fragment() {", "void fragment() {\n if ((layer == 1 && leg > 0.5) || (layer == 2 && leg <= 0.5)) { discard; }")
		mat.shader = shader

func pose_sheet(sheet: String, frame: int, mats: Array, layer: int, anchor := Vector3.ZERO) -> bool:
	for mat in mats: mat.set_shader_parameter("layer",layer)
	# Project both halves around a common hip centre even if they face different ways.
	for d in 8:
		var a := (d-2)*PI/4.0
		var height := .76+anchor.y-tan(deg_to_rad(28))*(anchor.x*sin(a)+anchor.z*cos(a))
		camera.h_offset = anchor.x*cos(a)-anchor.z*sin(a)
		if not await capture(sheet,d,frame,height): return false
	camera.h_offset = 0
	return true

func export_tools() -> bool:
	var actor = load("res://scripts/tekali_combat.gd").new()
	var staff = load("res://scripts/staff_visual.gd").new()
	view.add_child(actor)
	view.add_child(staff)
	if not actor.setup() or not staff.initialize(): return false
	actor.show()
	if actor.mesh.get_meta("stride") != 17634: return false
	var mats: Array = actor._materials
	split_materials(mats,false)
	var clock := Clock.new()
	clock.staff_visual = staff
	camera.size = TOOL_SPAN
	var waist := Vector3.ZERO
	for i in 8: waist += actor.harness._sample(actor._key("run",i/8.0),0)/8.0
	waist.x = 0
	waist.z = 0
	for i in 8:
		clock._clip = "run"
		clock._run_weight = 1.0
		clock._run_time = i/8.0
		actor.sync(clock,1.0/24)
		staff.hide()
		var delta: Vector3 = actor.harness.current()[0]-waist
		if not await pose_sheet("strides",i,mats,2,delta): return false
	staff.show()
	for tool in TOOLS.size():
		clock._focus_tool = TOOLS[tool]
		staff.set_tool(TOOLS[tool])
		staff.finish_assembly()
		# Enlarge only the working head around the model's own socket at game scale.
		staff.set_tool_scale(TOOLS[tool],[1.32,1.45,1.3][tool])
		staff.advance(1.0,false)
		for frame in 9:
			clock._clip = "idle" if frame == 0 else "run"
			clock._run_weight = 0.0 if frame == 0 else 1.0
			var steps := 25 if frame < 2 else 3
			for sub in range(1-steps,1):
				clock.clip_time = fposmod((frame-1)/8.0+sub/24.0,1.0) if frame else 0.0
				clock._run_time = clock.clip_time
				staff.advance(1.0/48,false)
				actor.sync(clock,1.0/48)
			if not await pose_sheet("toolwalk",tool*9+frame,mats,0): return false
		clock._clip = TOOL_CLIPS[tool]
		var n: int = TOOL_TIMES[tool].size()
		for frame in n:
			clock.clip_time = TOOL_TIMES[tool][frame]
			staff.advance(.035,false,clock.clip_time if tool == 0 else -1.0)
			actor.sync(clock,.035)
			var delta: Vector3 = actor.harness.current()[0]-waist
			if not await pose_sheet("toolhit",tool*n+frame,mats,0): return false
			if not await pose_sheet("toolmove",tool*n+frame,mats,1,delta): return false
		print("Rendered ",TOOLS[tool])
	actor.free()
	staff.free()
	return true

func minji_hips(actor):
	# Track a ring inside the skirt from the original model's deformation map.
	var mesh: ArrayMesh = actor.surfaces[1].mesh
	var arrays := mesh.surface_get_arrays(0)
	var ids: PackedFloat32Array = arrays[Mesh.ARRAY_CUSTOM0]
	var points := {}
	for i in arrays[Mesh.ARRAY_VERTEX].size():
		var id := int(ids[i*4])
		if id >= 6904 and id < 7678 and absf(arrays[Mesh.ARRAY_VERTEX][i].y-.69)<.035:
			points[id] = true
	if points.size() < 4: return false
	var guide: Dictionary = actor.guides[1]
	var motion: Image = mesh.get_meta("motion")
	for frame in guide.frames.size():
		var centre := Vector3.ZERO
		for id in points:
			var k := int(guide.stride*frame+id)*2
			var x := k%4096
			var y := k/4096
			var p := (motion.get_pixel(x,y)*256.0+motion.get_pixel(x+1,y))*(4.0/257.0)
			centre += Vector3(p.r,p.g,p.b)
		waist_samples.append(centre/points.size()-Vector3.ONE*2.0)
	return true

func hip(key: Vector3) -> Vector3:
	return waist_samples[int(key.x)].lerp(waist_samples[int(key.y)],key.z)

func export_scissors() -> bool:
	var actor = load("res://scripts/minji_display.gd").new()
	view.add_child(actor)
	if not actor.setup() or not minji_hips(actor): return false
	actor.show()
	actor.activate(null,null,"combat")
	var mats: Array = actor.materials.slice(2)
	split_materials(mats,true)
	camera.size = SCISSOR_SPAN
	var waist := Vector3.ZERO
	for i in 8: waist += hip(actor._key(1,"run",i/8.0))/8.0
	waist.x = 0
	waist.z = 0
	for i in 8:
		actor.sample("run",i/8.0)
		if not await pose_sheet("strides",8+i,mats,2,hip(actor.current)-waist): return false
	var frame := 0
	for clip in ["attack","dual_attack_01","dual_attack_02"]:
		for t in ([.1,.29,.41,.48,.56,.71,.88] if clip=="attack" else [.15,.33,.46,.57,.73,.89]):
			actor.sample(clip,t)
			if not await pose_sheet("snipmove",frame,mats,1,hip(actor.current)-waist): return false
			frame += 1
	actor.free()
	return true
