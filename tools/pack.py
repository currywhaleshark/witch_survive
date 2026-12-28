"""Pack Blender frames in screen order: right, down-right, down, ..."""
from pathlib import Path
import sys
from PIL import Image

root = Path(__file__).resolve().parents[1]
folder = root / 'check' / 'bake8'
if 'minji-combat' in sys.argv:
    # Use the same eight facings and frame order as tools/bake.py.
    cell=144
    sheet=Image.new('RGBA',(28*cell,8*cell))
    for d in range(8):
        for f in range(28):
            with Image.open(folder/f'minjicut-{d}-{f}.png') as src:
                x,y,r,b=src.getchannel('A').getbbox()
                if min(x,y,src.width-r,src.height-b)<2:
                    raise ValueError(f'Border on direction {d}, frame {f}')
                sheet.paste(src.resize((cell,cell),Image.Resampling.LANCZOS),(f*cell,d*cell))
    path=root/'web/minjicut.webp'
    sheet.save(path,quality=92,method=5)
    print(path,sheet.size,path.stat().st_size)
    sys.exit()
extra = ['chalk','vendor','fuse','boss','hound','sluice','boiler','vault']
variants = ['hatch','grate','iron','plaster','roster','brass','counter']
players = ['jieun','minji','sujin']
preview = Image.new('RGB', (8*152, (7+len(extra)+len(variants))*152), '#203347')
for name, count, cell in [('hero', 9, 192), ('mob', 8, 112), ('turret', 1, 128),
                         *((k,9,168) for k in players),
                         *((k,8 if k in ('hatch','grate') else 10,96) for k in variants),
                         *((k, 10, 160 if k=='boss' else 128 if k in ('sluice','boiler','vault') else 112) for k in extra)]:
    sheet = Image.new('RGBA', (count*cell, 8*cell))
    for d in range(8):
        # The hero and enemy GLBs have opposite forward axes.
        row = d if name == 'hero' or name in players else (d+4)%8
        for f in range(count):
            file = folder / f'{name}-{row}-{f}.png'
            frame = Image.open(file).convert('RGBA')
            x,y,r,b = frame.getchannel('A').getbbox()
            if min(x,y,frame.width-r,frame.height-b) < 2:
                print('Check border',file.name,(x,y,r,b))
            frame = frame.resize((cell,cell), Image.Resampling.LANCZOS)
            sheet.paste(frame, (f*cell,d*cell))
            if f == 0 or (name == 'hero' and f == 3):
                i = (variants.index(name)+7+len(extra) if name in variants else
                     extra.index(name)+4 if name in extra else players.index(name)+4+len(extra) if name in players
                     else {'hero': 0 if f==0 else 1, 'mob': 2, 'turret': 3}[name])
                sample = frame.resize((152,152),Image.Resampling.LANCZOS)
                preview.paste(sample, (152*d,152*i),sample)
    path = root / 'web' / (name+'.webp')
    sheet.save(path, quality=92, method=5)
    print(name, sheet.size, path.stat().st_size)
preview.save(root / 'check' / 'directions.png')
# Subset the original skill atlas to the cells used by the playable witches.
icons=Image.new('RGBA',(256,320))
source=root.parent/'witch-compact/game/assets/ui/skill_icons_v1'
for i,(tree,cell) in enumerate([
        ('shard',0),('shard',10),('lens',7),('lens',12),('shard',12),('shard',2),
        ('cutting',4),('cutting',3),('thread',8),('cutting',14),('cutting',12),('cutting',5),
        ('basic',3),('thorn',1),('distill',2),('spore',12),('spore',13),('thorn',0)]):
    with Image.open(source/(tree+'.png')) as sheet:
        x,y=(cell%4)*64,(cell//4)*64
        icons.paste(sheet.crop((x,y,x+64,y+64)),(i%4*64,i//4*64))
icons.save(root/'web/abilities.webp',quality=94)
