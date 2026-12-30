"""Render the original game's combat displays without importing into its project."""
from pathlib import Path
import argparse
import os
import re
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
stage = root / 'check/players-godot'
parser = argparse.ArgumentParser()
parser.add_argument('--game', type=Path, default=root.parent/'witch/game')
parser.add_argument('--godot', default=os.environ.get('GODOT', 'godot'))
parser.add_argument('--melee', action='store_true', help='Render equipped tools, attack poses and independent running legs')
args = parser.parse_args()
stage.mkdir(parents=True, exist_ok=True)
(stage/'project.godot').write_text('''config_version=5
[application]
config/name="Witch sprite export"
[rendering]
renderer/rendering_method="mobile"
shader_compiler/shader_cache/enabled=false
''', encoding='utf8')

copied = set()
def stage_file(name):
    if name in copied:
        return
    copied.add(name)
    src, dst = args.game/name, stage/name
    dst.parent.mkdir(parents=True, exist_ok=True)
    if not dst.exists() or dst.stat().st_size != src.stat().st_size or dst.stat().st_mtime_ns != src.stat().st_mtime_ns:
        shutil.copy2(src, dst)
    if src.suffix in ['.gd', '.gdshader', '.gdshaderinc']:
        for ref in re.findall(r'"res://([^"]+)"', src.read_text(encoding='utf8')):
            if (args.game/ref).is_file():
                stage_file(ref)

for script in ['tekali_combat', 'staff_visual', 'jieun_display', 'minji_display', 'sujin_display']:
    stage_file('scripts/'+script+'.gd')
for actor in ['tekali_v37', 'jieun', 'minji', 'sujin']:
    for res in (args.game/'assets/characters/player'/actor).glob('*.res'):
        stage_file(res.relative_to(args.game).as_posix())
for staff in ['staff_material_v3','staff_pair_v1']:
    for asset in (args.game/'assets/weapons'/staff).iterdir():
        if asset.suffix in ['.json', '.glb', '.png']:
            stage_file(asset.relative_to(args.game).as_posix())
stage_file('assets/actors/summons_v3/turret_parts.glb')
shutil.copy2(root/'tools/players.gd',stage/'players.gd')
if args.melee:
    shutil.copy2(root/'tools/melee.gd',stage/'melee.gd')

def run(*options):
    info = None
    if os.name == 'nt':
        info = subprocess.STARTUPINFO()
        info.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        info.wShowWindow = subprocess.SW_HIDE
    cmd = [args.godot, '--path', str(stage), '--log-file', str(stage/'render.log'), *options]
    subprocess.run(cmd, startupinfo=info, check=True, timeout=240)

run('--headless','--import')
run('--audio-driver','Dummy','--resolution','64x64','--disable-vsync','--fixed-fps','60',
    '--script','res://melee.gd' if args.melee else 'res://players.gd')
log = (stage/'render.log').read_text(encoding='utf8')
if ('Rendered melee' if args.melee else 'Rendered turret') not in log or 'SCRIPT ERROR:' in log or 'SHADER ERROR:' in log:
    raise RuntimeError(log)
