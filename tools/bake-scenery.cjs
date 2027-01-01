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
    const urls=await p.evaluate(regional=>{
      const canvas=document.createElement('canvas'),out=document.createElement('canvas');
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
      const scene=street.createStreet(canvas,gl);
      out.width=4*2*200;out.height=4*2*(220+150);
      const c=out.getContext('2d');
      const images={};
      if(regional)out.height=740;
      for(const route of regional?[5,6,7,9]:[1,2,3,4]){
        const top=regional?0:(route-1)*740;
        if(regional)c.clearRect(0,0,out.width,out.height);
        for(let id=0;id<=4;id++){
          const wire=id===4;
          scene.renderFixture(route,id,wire?364:200,wire?150:220);
          const x=wire?0:id*400,y=wire?top+440:top;
          c.drawImage(canvas,x,y);
          const pixels=c.getImageData(x,y,canvas.width,canvas.height).data;
          if(!pixels.some((v,i)=>i%4===3&&v>128))throw Error('Empty fixture '+route+'/'+id);
        }
        if(regional){
          const name={5:'park',6:'canal',7:'yard',9:'town'}[route];
          images['web/'+name+'props.webp']=out.toDataURL('image/webp',.93);
        }
      }
      scene.dispose();
      if(!regional)images['design/scenery.webp']=out.toDataURL('image/webp',.93);
      return images;
    },process.argv.includes('--regional'));
    for(const [name,url] of Object.entries(urls))fs.writeFileSync(name,Buffer.from(url.split(',')[1],'base64'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
