"""Bake the district reinforcements from the main game's local GLBs."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
from PIL import Image

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--actors', type=Path, default=root.parent/'witch/game/assets/actors')
parser.add_argument('--godot', default=os.environ.get('GODOT','godot'))
parser.add_argument('--pack-only', action='store_true')
group = parser.add_mutually_exclusive_group()
group.add_argument('--regional-bosses', action='store_true')
group.add_argument('--bosses', action='store_true')
group.add_argument('--regional', action='store_true')
group.add_argument('--extras', action='store_true')
args = parser.parse_args()
stage = root / ('check/regional-bosses' if args.regional_bosses else 'check/regional-foes' if args.regional else 'check/extra-foes' if args.extras else 'check/district-bosses' if args.bosses else 'check/district-foes')
stage.mkdir(exist_ok=True, parents=True)
if not args.pack_only:
    (stage/'project.godot').write_text('''config_version=5
[application]
config/name="District enemies"
[rendering]
renderer/rendering_method="mobile"
shader_compiler/shader_cache/enabled=false
''',encoding='utf8')
    shutil.copy2(root/'tools/district-foes.gd',stage/'foes.gd')
    info = None
    if os.name == 'nt':
        info = subprocess.STARTUPINFO()
        info.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        info.wShowWindow = subprocess.SW_HIDE
    subprocess.run([args.godot,'--path',str(stage),'--log-file',str(stage/'render.log'),
                    '--audio-driver','Dummy','--resolution','64x64','--disable-vsync',
                    '--fixed-fps','60','--script','res://foes.gd','--',str(args.actors.resolve()),
                    *(['--regional-bosses'] if args.regional_bosses else ['--regional'] if args.regional else ['--extras'] if args.extras else ['--bosses'] if args.bosses else [])],
                   startupinfo=info,check=True,timeout=600 if args.regional_bosses else 240)

log = (stage/'render.log').read_text(encoding='utf8')
keys = [line.split()[1] for line in log.splitlines() if line.startswith('Rendered ')]
if len(keys)!=(21 if args.regional_bosses else 5 if args.regional else 4 if args.extras else 16 if args.bosses else 8) or 'SCRIPT ERROR:' in log:
    raise RuntimeError(log)
preview = Image.new('RGB',(8*142,len(keys)*142),'#1b263b')
sheets = {}
bad = []
for i,key in enumerate(keys):
    size = 144 if args.bosses or (args.regional_bosses and key!='seam') or key=='brute' else 96
    sheet = sheets[key] = Image.new('RGBA',(10*size,8*size))
    frames = {}
    extent = 0
    for d in range(8):
        for f in range(10):
            name = f'{key}-{d}-{f}.png'
            with Image.open(stage/name) as src:
                x,y,r,b = src.getchannel('A').getbbox()
                if min(x,y,src.width-r,src.height-b) < 3:
                    bad.append(name)
                frames[d,f] = src.copy()
                center = src.width // 2
                extent = max(extent,center-x,center-y,r-center,b-center)
    # Keep the same pivot for all movement frames, windup and impact.
    for (d,f),src in frames.items():
        if args.bosses or args.regional_bosses or args.regional:
            lo,hi = center-extent-5,center+extent+5
            src = src.crop((lo,lo,hi,hi))
        sheet.paste(src.resize((size,size),Image.Resampling.LANCZOS),(f*size,d*size))
        if f==0 and d<6 or d==1 and f>=8:
            frame=src.resize((142,142),Image.Resampling.LANCZOS)
            preview.paste(frame,((d if f==0 else f-2)*142,i*142),frame)
preview.save(stage/'preview.png')
if bad:
    raise ValueError('Frame border: '+', '.join(bad[:60]))
for key,sheet in sheets.items():
    sheet.save(root/'web'/(key+'.webp'),quality=90,method=5)
