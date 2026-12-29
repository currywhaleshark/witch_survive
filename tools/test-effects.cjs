// Run after python tools/share.py. Deterministic poses for phone-size visual checks.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
  fs.mkdirSync('check',{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,400))});
    await page.goto(pathToFileURL('night-shift.html').href);
    await page.waitForSelector('#start:enabled');
    const snap=name=>page.screenshot({path:'check/fx-'+name+'.png',clip:{x:0,y:145,width:390,height:485}});
    const result=await page.evaluate(()=>{
      const ok=(v,msg)=>{if(!v)throw Error(msg)};
      sound=false;selectWitch('spore');start();state='capture';
      const g=game;g.mobs=[];g.upgrade.flask=1;
      ok(castSkill('flask',1)===.12&&!g.flasks.length,'no target');
      const a=spawn(0,130);a.hp=100;
      ok(castSkill('flask',1)===3.2,'cooldown');
      const p=g.flasks[0],before={x:p.x,y:p.y};
      const pose=t=>market.flaskPose(p,t*p.flight);
      ok(pose(0).height===27&&pose(.5).height>40&&pose(1).height===0,'ballistic flight');
      ok(pose(1).x===before.x&&pose(1).y===before.y,'lands on mark');
      moveFlasks(p.flight-.001);draw();draw();
      ok(a.hp===100&&a.seeds===0&&p.age<p.flight,'no damage on cast or draw');
      g.x-=200;a.x+=180;
      const b=spawn(0,50);Object.assign(b,before,{hp:100});
      moveFlasks(.002);
      ok(a.hp===100&&b.hp===94&&b.seeds===1,'fixed aim and impact damage');
      moveFlasks(.5);ok(b.hp===94&&b.seeds===1,'no duplicate hits');
      moveFlasks(.2);ok(!g.flasks.length,'cleanup');
      g.x=0;g.mobs=[b];g.evolved.flask='duration';g.duration=1.4;
      Object.assign(g.mods.flask,{area:1.25,power:1.5});
      castSkill('flask',1);ok(!g.zones.length,'no early zone');moveFlasks(.7);
      const z=g.zones[0];
      ok(z.r===75*1.25&&Math.abs(z.life-4.2)<1e-5&&z.type==='poison'&&z.damage===9*.42,'pool and modifiers');
      g.evolved.flask='power';b.hp=100;b.seeds=0;
      castSkill('flask',1);moveFlasks(.7);
      ok(b.hp<91&&b.seeds===0,'triple seed detonation');
      moveFlasks(.7);
      castSkill('snare',1);ok(b.boundUntil>0&&!g.flasks.length,'independent snare');
      start();state='capture';game.mobs=[];game.face=0;
      ok(!game.flasks.length&&!game.zones.length,'fresh run');
      const enemy=spawn(0,119);enemy.hp=100;castSkill('flask',1);
      moveFlasks(game.flasks[0].flight*.5);draw();
      return {webgl:market.active,flight:p.flight};
    });
    await snap('flask');
    await page.evaluate(()=>{moveFlasks(game.flasks[0].flight*.5+.145);draw()});
    await snap('burst');
    await page.evaluate(()=>{
      start();state='capture';
      const g=game;g.mobs=[];
      startBoss(bosses[3]);
      window.poseThreat=(attack,age)=>{
        const m=g.boss;
        g.bombs=[];g.cans=[];
        Object.assign(m,{attack,x:0,y:-143,tx:0,ty:0,lock:Math.PI/2,wind:.23,total:.92,length:247});
        preparePattern(m);
        if(age>0){
          m.wind=0;
          firePattern(m);
          if(!g.cans.concat(g.bombs).every(p=>p.attack===attack))throw Error('lost attack type');
          g.immune=1;hazards(age);
        }
        draw();
      };
      for(const attack of new Set([...bosses.flatMap(b=>b.attacks),'plaster','brass','counter','roster','fuse'])){
        poseThreat(attack,0);poseThreat(attack,.58);poseThreat(attack,1.12);
      }
      poseThreat('vault',0);
    });
    await snap('warning');
    for(const [name,attack,age] of [['coin','vault',.51],['mines','vault',1.04],['rush','rush',0],['ice','tide',.73]]){
      await page.evaluate(([attack,age])=>poseThreat(attack,age),[attack,age]);
      await snap(name);
    }
    await page.evaluate(()=>{
      const g=game;g.immune=0;g.hp=100;
      poseThreat('fuse',0);firePattern(g.boss);
      hazards(.899);
      if(g.hp!==100)throw Error('premature bomb damage');
      hazards(.002);
      if(g.hp!==83)throw Error('boss mine activation');
      hazards(2.7);
      if(g.bombs.length)throw Error('mine cleanup');
      market.active=false;market.reduceMotion=true;g.mobs=[g.boss];
      poseThreat('fire',.7);castSkill('flask',1);moveFlasks(.22);draw();
      poseThreat('steam',1.18);moveFlasks(.44);draw();
    });
    assert.deepEqual(errors,[]);
    console.log('Flask trajectory, moving targets, evolutions, reset, attack previews, bomb timing, reduced motion and fallback OK',result);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
