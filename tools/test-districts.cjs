// Run against the standalone build. Leave paired screenshots for visual checks.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    fs.mkdirSync('check/districts',{recursive:true});
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.addInitScript(()=>{
      let seed=47;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    });
    await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
    await p.waitForSelector('#start:enabled');
    for(const i of [0,1,4,5,9,0]){
      const result=await p.evaluate(async i=>{
        sound=false;profile.dispatched=true;profile.campaign.clears.fill(1);profile.campaign.route=i;
        home();selectWitch('gear');start();state='capture';
        const g=game,d=g.district;
        const ok=(v,label)=>{if(!v)throw Error(d.name+' '+label)};
        ok(g.route===i&&g.mobs.length===10,'opening');
        const locals=g.mobs.filter(m=>m.foe);
        ok(locals.length===(i?4:0)&&locals.every(m=>m.foe===localFoes[d.local]),'resident species');
        const common=g.mobs.filter(m=>!m.foe);
        g.t=31.9;warmEncounterArt(g);
        await Promise.all(Object.values(g.foeImages).map(im=>im.decode()));
        patrolWave(g);ok(g.mobs.length===10,'early patrol');
        g.t=32;patrolWave(g);
        const patrol=g.mobs.slice(10);
        ok(patrol.length===(i?d.art+1:0),'patrol count');
        if(i){
          ok(patrol[0].foe&&$('wave').textContent.includes(patrol[0].foe.name),'arrival');
          ok(patrol.every((m,j)=>m.kind===d.squad[j]),'patrol slots');
        }
        g.t=34;g.banner=0;$('wave').hidden=true;
        // Freeze the same camera and formation for both renderers.
        const actors=i?[patrol[0],locals[0],common[0],locals[1],common[1],common[2]]:common.slice(0,6);
        g.mobs=actors;g.specialists=g.specialists.filter(m=>actors.includes(m));
        [[78,-127],[-89,78],[-51,-69],[95,19],[-32,214],[-108,298]].forEach(([x,y],j)=>{
          Object.assign(actors[j],{x,y,phase:j});
        });
        refresh();draw();
        return d.name;
      },i);
      for(const mode of ['3d','2d']){
        const ready=await p.evaluate(async active=>{
          if(market.active!==active)market.set3D(active);
          draw();
          if(!active&&game.route){await game.scenery.decode();draw()}
          return market.active===active&&(active||street.route===game.district.art);
        },mode==='3d');
        assert.ok(ready,result+' '+mode);
        await p.locator('#frame').screenshot({path:'check/districts/'+mode+'-'+i+'.png'});
      }
      const enemies=await p.evaluate(()=>{
        const g=game;
        const tests={cart:['rush',0,0],caller:['lamps',3,0],gull:['rush',0,0],buoy:['buoy',6,0],
          slag:['cinder',0,1],welder:['torch',1,1],warper:['dial',4,0]};
        const names=[];
        for(const m of g.mobs.slice(0,2)){
          if(!m.foe)continue;
          const {name,sheet}=m.foe,image=g.foeImages[sheet];
          const ok=(v,label)=>{if(!v)throw Error(name+' '+label)};
          names.push(name);
          ok(image.naturalWidth===960&&image.naturalHeight===768,'sheet');
          g.shops=[];g.bombs=[];g.cans=[];g.shellReady=0;
          Object.assign(m,{x:95,y:0,cool:0});
          if(m.foe===localFoes.winder){
            m.x=0;g.immune=0;enemyStep(m,.01);
            ok(g.slowUntil===g.t+1,'contact slow');
            continue;
          }
          const [attack,shots,mines]=tests[m.kind==='mob'?g.district.local:m.kind];
          const castWarp=()=>{
            enemyStep(m,.01);
            ok(m.attack==='warp'&&m.wind===1&&!m.rays.length&&!m.targets.length,'time warp warning');
            const count=g.warps.length;
            enemyStep(m,m.wind+.001);
            ok(g.warps.length===count+1,'time warp field');
            m.cool=m.recover=0;
          };
          if(attack==='dial')castWarp();
          enemyStep(m,.01);
          ok(m.attack===attack&&m.wind>0&&m.rays.length===shots&&m.targets.length===mines,'telegraph');
          const rays=m.rays.slice(),targets=m.targets.slice(),length=m.length;
          draw();
          enemyStep(m,m.wind+.001);
          draw();
          ok(g.cans.length===shots&&g.cans.every((p,j)=>p.a===rays[j]&&p.chill===(attack==='dial')),'projectiles');
          ok(g.bombs.length===mines&&g.bombs.every((b,j)=>b.x===targets[j].x&&b.y===targets[j].y),'mines');
          if(attack==='rush')ok(m.dash>0&&m.remaining===length&&m.lock===PI,'dash');
          if(attack==='dial'){
            m.cool=m.recover=0;castWarp();enemyStep(m,.01);
            ok(Math.abs(m.rays[0]-rays[0]-PI/4)<1e-6,'rotated volley');
          }
        }
        market.set3D(true);draw();
        return names;
      });
      console.log(result,...enemies);
    }
    // Exercise the actual wave scheduler and movement through the first patrol.
    // Keep the witch alive and defer the upgrade modal during the simulation.
    for(let i=1;i<=9;i++){
      const seen=await p.evaluate(i=>{
        profile.campaign.route=i;home();start();
        const g=game,visitors=new Set();
        g.maxHP=g.hp=1e6;g.nextLevel=60;
        for(let f=0;f<45*30;f++){
          tick(1/30);
          if(f%60===0)draw();
          for(const m of g.mobs){
            if(m.foe)visitors.add(m.foe.name);
            if(!Number.isFinite(m.x+m.y+m.hp))throw Error('Invalid actor '+m.kind);
          }
        }
        state='capture';draw();
        return [g.patrolSeen,!g.district.local||visitors.has(localFoes[g.district.local].name),
          ...g.district.squad.filter(k=>localFoes[k]).map(k=>visitors.has(localFoes[k].name))];
      },i);
      assert.ok(seen.every(Boolean),'live patrol '+i);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
