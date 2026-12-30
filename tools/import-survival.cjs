// Copy the four full-colour cells listed in game/scripts/skill_icon_sheets.gd.
const fs=require('node:fs'),path=require('node:path');
const {PNG}=require('pngjs');
const src=path.resolve(process.argv[2]||'../witch/game','assets/ui/skill_icons_v1');
const cells=[['drive',2],['mirror',1],['thread',4],['distill',1]];
const size=64,atlas=new PNG({width:cells.length*size,height:size});
for(const [i,[tree,cell]] of cells.entries()){
 const sheet=PNG.sync.read(fs.readFileSync(path.join(src,tree+'.png')));
 PNG.bitblt(sheet,atlas,cell%4*size,Math.floor(cell/4)*size,size,size,i*size,0);
}
fs.writeFileSync(path.resolve(__dirname,'../web/survival.png'),PNG.sync.write(atlas));
