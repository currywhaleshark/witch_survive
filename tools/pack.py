"""Pack frames in screen order: right, down-right, down, ..."""
from pathlib import Path
import sys
from PIL import Image

root = Path(__file__).resolve().parents[1]
players_only = 'players' in sys.argv
cut_only = 'minji-combat' in sys.argv
folder = root / 'check' / ('player-frames' if players_only else 'bake8')
extra = ['chalk','vendor','fuse','boss','hound','sluice','boiler','vault']
variants = ['hatch','grate','iron','plaster','roster','brass','counter']
players = ['jieun','minji','sujin']
witches = [('hero',9,192), *((k,9,168) for k in players)]
dual = ('minjicut',28,144)
turret = ('turret',1,128)
if players_only:
    sheets = [*witches, dual, turret]
elif cut_only:
    sheets = [dual]
else:
    # Legacy Blender batch. Keep its references and preview order separate.
    sheets = [witches[0], ('mob',8,112), turret,
              *((k,10,160 if k=='boss' else 128 if k in ('sluice','boiler','vault') else 112) for k in extra),
              *witches[1:],
              *((k,8 if k in ('hatch','grate') else 10,96) for k in variants)]
rows = [(name,0) for name,_,_ in sheets]
if not cut_only: rows.insert(1,('hero',3))
preview = Image.new('RGB', (8*152, len(rows)*152), '#203347')
for name, count, cell in sheets:
    sheet = Image.new('RGBA', (count*cell, 8*cell))
    for d in range(8):
        # The hero and enemy GLBs have opposite forward axes.
        row = d if name in ('hero','minjicut') or name in players else (d+4)%8
        for f in range(count):
            file = folder / f'{name}-{row}-{f}.png'
            frame = Image.open(file).convert('RGBA')
            if players_only and frame.size != (448,448):
                raise ValueError(f'Not a Godot render: {file.name}')
            x,y,r,b = frame.getchannel('A').getbbox()
            if min(x,y,frame.width-r,frame.height-b) < 2:
                if players_only or cut_only:
                    raise ValueError(f'Border on {file.name}')
                print('Check border',file.name,(x,y,r,b))
            frame = frame.resize((cell,cell), Image.Resampling.LANCZOS)
            sheet.paste(frame, (f*cell,d*cell))
            if (name,f) in rows:
                i = rows.index((name,f))
                sample = frame.resize((152,152),Image.Resampling.LANCZOS)
                preview.paste(sample, (152*d,152*i),sample)
    path = root / 'web' / (name+'.webp')
    sheet.save(path, quality=92, method=5)
    print(name, sheet.size, path.stat().st_size)
if players_only or cut_only:
    if players_only: preview.save(root/'check/player-directions.png')
    sys.exit()
preview.save(root / 'check' / 'directions.png')
# Subset the original skill atlas to the cells used by the playable witches.
icons=Image.new('RGBA',(256,320))
source=root.parent/'witch-compact/game/assets/ui/skill_icons_v1'
if not source.is_dir(): source=root.parent/'witch/game/assets/ui/skill_icons_v1'
for i,(tree,cell) in enumerate([
        ('shard',0),('shard',10),('lens',7),('lens',12),('shard',12),('shard',2),
        ('cutting',4),('cutting',3),('thread',8),('cutting',14),('cutting',12),('cutting',5),
        ('basic',3),('thorn',1),('distill',2),('spore',12),('spore',13),('thorn',0)]):
    with Image.open(source/(tree+'.png')) as sheet:
        x,y=(cell%4)*64,(cell//4)*64
        icons.paste(sheet.crop((x,y,x+64,y+64)),(i%4*64,i//4*64))
icons.save(root/'web/abilities.webp',quality=94)
