"""Bake the district reinforcements from the main game's local GLBs."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
from PIL import Image

root = Path(__file__).resolve().parents[1]
stage = root / 'check/district-foes'
parser = argparse.ArgumentParser()
parser.add_argument('--actors', type=Path, default=root.parent/'witch/game/assets/actors')
parser.add_argument('--godot', default=os.environ.get('GODOT','godot'))
parser.add_argument('--pack-only', action='store_true')
args = parser.parse_args()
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
                    '--fixed-fps','60','--script','res://foes.gd','--',str(args.actors.resolve())],
                   startupinfo=info,check=True,timeout=240)
    log = (stage/'render.log').read_text(encoding='utf8')
    if log.count('Rendered ')!=8 or 'SCRIPT ERROR:' in log:
        raise RuntimeError(log)

preview = Image.new('RGB',(8*142,8*142),'#1b263b')
sheets = {}
bad = []
for i,key in enumerate(['cart','caller','gull','buoy','slag','welder','winder','warper']):
    size = 96
    sheet = sheets[key] = Image.new('RGBA',(10*size,8*size))
    for d in range(8):
        for f in range(10):
            name = f'{key}-{d}-{f}.png'
            with Image.open(stage/name) as src:
                x,y,r,b = src.getchannel('A').getbbox()
                if min(x,y,src.width-r,src.height-b) < 3:
                    bad.append(name)
                sheet.paste(src.resize((size,size),Image.Resampling.LANCZOS),(f*size,d*size))
                if f==0 and d<6 or d==1 and f>=8:
                    frame=src.resize((142,142),Image.Resampling.LANCZOS)
                    preview.paste(frame,((d if f==0 else f-2)*142,i*142),frame)
preview.save(stage/'preview.png')
if bad:
    raise ValueError('Frame border: '+', '.join(bad[:60]))
for key,sheet in sheets.items():
    sheet.save(root/'web'/(key+'.webp'),quality=90,method=5)
