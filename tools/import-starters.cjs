// Native colour cells from game/scripts/skill_icon_sheets.gd, one column per witch.
const fs=require('node:fs'),path=require('node:path');
const {PNG}=require('pngjs');
const src=path.resolve(process.argv[2]||'../witch/game','assets/ui/skill_icons_v1');
const columns=[['drive',1,8,10],['lens',0,4,2],['cutting',10,6,7],['distill',0,5,7]];
const size=64,atlas=new PNG({width:4*size,height:3*size});
for(const [i,[tree,...cells]] of columns.entries()){
 const sheet=PNG.sync.read(fs.readFileSync(path.join(src,tree+'.png')));
 for(const [j,cell] of cells.entries()){
   PNG.bitblt(sheet,atlas,cell%4*size,Math.floor(cell/4)*size,size,size,i*size,j*size);
 }
}
fs.writeFileSync(path.resolve(__dirname,'../web/starters.png'),PNG.sync.write(atlas));
