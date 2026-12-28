"""Blender 5.1 background export of existing rigs into orthographic frames."""
import bpy, sys, math, pathlib, json
from mathutils import Vector, Matrix, Quaternion
base=pathlib.Path('../witch-compact/game/assets').resolve()
if not base.is_dir():
    base=pathlib.Path('../witch/game/assets').resolve()
out=pathlib.Path('check/bake8').resolve()
out.mkdir(exist_ok=True,parents=True)
scene=bpy.context.scene
def clear():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    bpy.ops.outliner.orphans_purge(do_recursive=True)
def glb(name):
    bpy.ops.import_scene.gltf(filepath=str(base/(name+'.glb')),import_pack_images=False,bone_heuristic='BLENDER')
    objects=list(bpy.context.selected_objects)
    arms=[o for o in objects if o.type=='ARMATURE']
    print('GLB',name,[o.name for o in objects if o.type=='MESH'][:10],[(o.name,len(o.data.bones),[t.name for t in o.animation_data.nla_tracks] if o.animation_data else []) for o in arms],flush=True)
    return objects,arms
def camera(z,size,ang,tilt=28):
    a=math.radians(ang)
    p=math.radians(tilt)
    delta=Vector((-math.sin(a)*math.cos(p),-math.cos(a)*math.cos(p),math.sin(p)))
    bpy.ops.object.camera_add(location=Vector((0,0,z))+delta*9)
    cam=scene.camera=bpy.context.object
    cam.rotation_euler=(-delta).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=size
    for direction,power,color in [((-3,-5,7),2.4,(1,.91,.79)),((1,4,3),3.4,(.65,.85,1))]:
        bpy.ops.object.light_add(type='SUN')
        sun=bpy.context.object
        sun.rotation_euler=(-Vector(direction)).to_track_quat('-Z','Y').to_euler()
        sun.data.energy=power
        sun.data.color=color
        sun.data.angle=.25
def render(name):
    scene.render.filepath=str(out/(name+'.png'))
    if 'resume' in args and pathlib.Path(scene.render.filepath).exists(): return
    bpy.ops.render.render(write_still=True)
def pose(arms,act,t,actions=None):
    action=next(a for a in (actions or bpy.data.actions) if a.name.split('.')[0]==act)
    for arm in arms:
        ad=arm.animation_data_create()
        ad.use_nla=False
        ad.action=action
        ad.action_slot=action.slots[0]
    f=action.frame_range
    frame=round(f.x+(f.y-f.x)*t)
    scene.frame_set(frame)
    return (frame-f.x)/(f.y-f.x)
def load_staff():
    parts,_=glb('weapons/staff_material_v3/staff_parts')
    trim,_=glb('weapons/staff_pair_v1/clockwork')
    bpy.ops.object.empty_add()
    carrier=bpy.context.object
    binding=next(o for o in trim if o.name=='Binding')
    for o in parts+trim:
        if o.type!='MESH': continue
        active=(o in parts and o.parent and o.parent.name=='common') or (o in trim and o.name in ('Mantle','Governor'))
        if not active:
            o.hide_render=True
            continue
        if o.name=='grip_sleeve': o.data=binding.data
        world=o.matrix_world.copy()
        o.parent=carrier
        o.matrix_world=world
    print('STAFF',[o.name for o in carrier.children],flush=True)
    return carrier
def place_staff(arm,act,t):
    rows=motion['staff_tracks'][act]
    row=rows[round(t*(len(rows)-1))]
    track=Matrix.Translation(Vector(row[:3]))@Quaternion((row[6],*row[3:6])).to_matrix().to_4x4()
    hand=arm.matrix_world@arm.pose.bones['Hand.R'].matrix
    frame=hand@Matrix(motion['grip']['hand_local'])@track
    # Undo the glTF Y-up conversion on the staff only. Widen its shaft at phone scale.
    carrier.matrix_world=frame@Matrix.Diagonal((1.45,1,1.45,1))@Matrix.Rotation(-math.pi/2,4,'X')
    if 'left_hold_tracks' not in motion:return
    lhs=arm.matrix_world@arm.pose.bones['Hand.L'].matrix
    left=motion['left_hold_tracks'][act]
    target=left[round(t*(len(left)-1))]
    print('HOLD',act,t,round(1000*(frame@Vector(target[1:4])-lhs.translation).length,1),'mm',flush=True)
def bounds():
    dg=bpy.context.evaluated_depsgraph_get()
    pts=[o.matrix_world@Vector(v) for obj in scene.objects if obj.type=='MESH' and not obj.hide_render for o in [obj.evaluated_get(dg)] for v in o.bound_box]
    print('BOUND',[(min(x),max(x)) for x in zip(*pts)],flush=True)
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.cycles.max_bounces=2
scene.cycles.use_denoising=True
scene.render.use_persistent_data=True
scene.render.resolution_x=scene.render.resolution_y=192
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Very High Contrast'
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.82,.87,1,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=1.05
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
sewing='minji-combat' in args
if sewing:
    # Keep the same body, lens and lighting as the walking sheet. Sample both
    # actions around the cut, with extra space for the outstretched blades.
    moves=[('dual_idle',0)]+[('dual_run',i/8) for i in range(8)]
    moves.extend(('attack',p) for p in (.1,.29,.41,.48,.56,.71,.88))
    for attack in ['dual_attack_01','dual_attack_02']:
        moves.extend((attack,p) for p in (.15,.33,.46,.57,.73,.89))
    if 'gpu' in args:
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type='CUDA'
        prefs.refresh_devices()
        for dev in prefs.devices: dev.use=dev.type=='CUDA'
        if any(d.use for d in prefs.devices): scene.cycles.device='GPU'
if 'compact' in args:
    scene.render.threads_mode='FIXED'
    scene.render.threads=4
    scene.cycles.use_denoising=False
    scene.render.resolution_percentage=75
enemies={
    'sluice':('manhole_v2/sluice_keeper/sluice_keeper_v2',.54,2.59),
    'boiler':('act1_bathhouse_v1/boiler_keeper/boiler_keeper_v1',.55,1.83),
    'vault':('vending_v2/central_vault/central_vault_v2',1.20,3.48),
    'hatch':('manhole_v2/dock_hatch/dock_hatch_v2',.33,2.26),
    'grate':('manhole_v2/sewer_grate_shell/sewer_grate_shell_v2',.38,2.29),
    'plaster':('wraith_v2/plaster_wraith/plaster_wraith_v2',.65,2.04),
    'roster':('wraith_v2/roster_wraith/roster_wraith_v2',.65,2.06),
    'iron':('act2_avenue_v1/a2_hound/a2_hound',.48,2.24),
    'brass':('vending_v2/brass_coin_box/brass_coin_box_v2',1.14,3.26),
    'counter':('vending_v2/exchange_counter/exchange_counter_v2',1.14,3.26),
    'hound':('automation_batch2/hound_v2/hound_v2',.36,1.91),
    'chalk':('wraith_v2/chalk_wraith/chalk_wraith_v2',.65,2.04),
    'vendor':('vending_v2/vending/vending_v2',.98,2.72),
    'fuse':('vending_v2/fuse_cabinet/fuse_cabinet_v2',1.12,3.64),
    'boss':('vending_v2/industrial_vending/industrial_vending_v2',1.12,3.10),
}
players={'hero':'machinery','jieun':'glass','minji':'sewing','sujin':'herb'}
looks=json.loads((base.parent/'data/scg_looks.json').read_text(encoding='utf8'))['classes']
for what in [*players,'mob','turret',*enemies]:
    if sewing:
        if what!='minji': continue
    elif args and what not in args and 'full' not in args: continue
    clear()
    scene.view_settings.exposure=-.95 if what=='jieun' else 0
    if what in players:
        root='characters/witch_whr55/'
        job=players[what]
        look=looks[job]
        hidden=json.loads((base/root/'outfits/outfit_manifest.json').read_text())['outfits']['outfit_'+job]['hide_body_regions']
        arms=[]
        for part in ['witch_body_common','heads/head_'+look['eye_shape'],'hairs/hair_'+look['hair_style'],'outfits/outfit_'+job]:
            objs,rigs=glb(root+part)
            arms.extend(rigs)
            if part=='witch_body_common':
                for o in objs:
                    if o.type=='MESH' and o.name.split('_')[-1].lower() in hidden:
                        o.hide_render=True
        stem='characters/standard/motions/combat_'+job+'_v2'
        glb(stem)
        body_actions=list(bpy.data.actions)
        print('ACTIONS',[a.name for a in bpy.data.actions],flush=True)
        motion=json.loads((base/(stem+'.json')).read_text())
        if what=='hero':
            carrier=load_staff()
        elif what=='jieun':
            parts,_=glb('weapons/staff_pair_v1/crystal')
            bpy.ops.object.empty_add()
            carrier=bpy.context.object
            for o in parts:
                if not o.parent:o.parent=carrier
        else:
            parts,prop_arms=glb(motion['prop']['path'].split('assets/')[1][:-4])
            prop_actions=[a for a in bpy.data.actions if a not in body_actions]
            bpy.ops.object.empty_add()
            wrapper=bpy.context.object
            wrapper.scale=(motion['source_scale'],)*3
            for o in parts:
                if not o.parent:o.parent=wrapper
                if what=='sujin' and o.type=='MESH':
                    shader=o.active_material.node_tree.nodes.get('Principled BSDF')
                    if shader:
                        shader.inputs['Emission Color'].default_value=(1,.47,.045,1)
                        shader.inputs['Emission Strength'].default_value=.65
        scene.render.resolution_x=scene.render.resolution_y=224
        camera(.76,3.8 if sewing else 2.38 if what=='hero' else 2.65,0)
    elif what=='mob':
        objs,arms=glb('actors/manhole_v2/manhole/manhole_v2')
        print('ACTIONS',[a.name for a in bpy.data.actions],flush=True)
        pose(arms,'move',0)
        bounds()
        camera(.33,2.26,0)
    elif what in enemies:
        model,z,size=enemies[what]
        objs,arms=glb('actors/'+model)
        camera(z,size,0)
    else:
        glb('actors/turret_assembly_v1/turret_parts')
        camera(.37,1.62,0)
    if what not in players:
        scene.render.resolution_x=scene.render.resolution_y=192
    bpy.context.view_layer.update()
    views=[(o,o.matrix_world.copy()) for o in scene.objects if o.type in ('CAMERA','LIGHT')]
    if sewing:
        meshes=[o for o in scene.objects if o.type=='MESH' and not o.hide_render]
        print('MINJI',len(meshes),'meshes',sum(len(o.data.loop_triangles) for o in meshes),
              'triangles',len(set(o.active_material for o in meshes)),'materials',flush=True)
        for i,(act,phase) in enumerate(moves):
            pose(arms,act,phase,body_actions)
            pose(prop_arms,act,phase,prop_actions)
            print('MOTION',i,act,phase,flush=True)
            bounds()
            for d in range(8):
                if 'preview' in args and (d!=0 or 0<i<9): continue
                for obj,mat in views:
                    obj.matrix_world=Matrix.Rotation(math.radians(d*45-90),4,'Z')@mat
                render(f'minjicut-{d}-{i}')
        continue
    for i in range(9 if what in players else {'mob':8,'hatch':8,'grate':8,'turret':1}.get(what,10)):
        if what in players:
            act=('idle_ready' if what=='jieun' else 'idle') if i==0 else 'run'
            phase=pose(arms,act,max(0,i-1)/8,body_actions)
            if what in ('hero','jieun'):
                place_staff(arms[0],act,phase)
            else:
                pose(prop_arms,act,phase,prop_actions)
        if what=='mob': pose(arms,'move',i/8)
        if what in enemies:
            if what=='hound':
                pose(arms,'run' if i<8 else 'bite',i/8 if i<8 else .24 if i==8 else .5)
            elif i<8: pose(arms,'move',i/8)
            else: pose(arms,'attack' if what in ('chalk','plaster','roster','iron','sluice','boiler') else 'mines',.27 if i==8 else .52)
        for d in range(8):
            if 'trial' in args and (i>1 or d not in (0,1,2,5)): continue
            for obj,mat in views:
                obj.matrix_world=Matrix.Rotation(math.radians(d*45-90),4,'Z')@mat
            render(f'{what}-{d}-{i}')
