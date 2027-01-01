// Offline 2D scenery for devices where a WebGL context is unavailable.
const {chromium}=require('playwright');
const fs=require('node:fs');
const script=require('esbuild').buildSync({
  entryPoints:['web/market/street.js'],globalName:'street',bundle:true,write:false
}).outputFiles[0].text;
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage();
    await p.addScriptTag({content:script});
    const url=await p.evaluate(()=>{
      const canvas=document.createElement('canvas'),out=document.createElement('canvas');
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
      const scene=street.createStreet(canvas,gl);
      out.width=4*2*200;out.height=4*2*(220+150);
      const c=out.getContext('2d');
      for(let route=1;route<=4;route++){
        const top=(route-1)*740;
        for(let id=0;id<=4;id++){
          const wire=id===4;
          scene.renderFixture(route,id,wire?364:200,wire?150:220);
          const x=wire?0:id*400,y=wire?top+440:top;
          c.drawImage(canvas,x,y);
          const pixels=c.getImageData(x,y,canvas.width,canvas.height).data;
          if(!pixels.some((v,i)=>i%4===3&&v>128))throw Error('Empty fixture '+route+'/'+id);
        }
      }
      scene.dispose();
      return out.toDataURL('image/webp',.93);
    });
    fs.writeFileSync('design/scenery.webp',Buffer.from(url.split(',')[1],'base64'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
