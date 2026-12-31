// Exercise the real downstroke clock and the mobile practice controls.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=new URL(process.argv[2]||pathToFileURL('night-shift.html'));
   url.searchParams.set('lab','needle');
   await page.goto(url.href,{timeout:60000});
   await page.waitForSelector('#labCurrent b');
   await page.evaluate(()=>{
     const check=(ok,name)=>{if(!ok)throw Error(name)};
     check(game.weapons.join()==='needle','open the requested weapon');
     const trial=i=>{$('labForms-'+i).click();game.mobs=[];return game};
     const foe=(x,y,max=1000)=>Object.assign(spawn(0,50),{x,y,r:14,hp:max,max,speed:0});
     const advance=n=>{for(let i=0;i<n;i++){game.t+=1/60;witchSkills(1/60)}};
     let g=trial(0);
     advance(12);
     check(!g.machine&&!g.intervals.needle,'wait for a target');
     const pack=[foe(-130,-50),foe(-30,-95),foe(80,-70),foe(107,56),foe(-32,64)];
     g.clocks.needle=0;advance(4);
     const base=g.machine;
     check(!base.marks.length&&!g.damageBySkill.size,'no midair hit');
     advance(4);
     check(base.marks.length===1&&g.damageBySkill.get('needle')===4,'one downstroke');
     advance(80);draw();
     check(base.marks.length===11&&pack.filter(m=>m.stitches).length>=3,'sweep the screen');
     check(!g.shots.length&&base.marks.some(m=>distance(m,base.marks[0])>100),'roaming needle');
     const damage=g.damageBySkill.get('needle');
     advance(70);
     check(!g.machine&&g.damageBySkill.get('needle')===damage,'thread only fades');
     g.team=[{id:'thread',lv:4,link:true,cool:0,volleys:2}];support(1/60);
     check(g.shots.length===7&&g.shots.every(b=>b.source==='ally:thread'),'Minji throws her own needles');
     support(.57);
     check(g.damageBySkill.get('link:thread')>0&&pack.every(m=>!m.stitches),'thread pull');

     g=trial(1);
     const alone=foe(-32,0),crowd=[foe(100,0),foe(116,0),foe(90,14),foe(114,18)];
     advance(6);
     const gold=g.machine;
     check(crowd.includes(gold.center)&&gold.period<base.period&&crowd.filter(m=>m.stitches).length===2,'dense cluster');
     for(let i=0;i<75;i++){
       for(const m of crowd)m.y-=1;
       advance(1);
     }
     draw();
     const details=weaponDetails('needle');
     check(gold.steps===18&&details[1][1]==='0.075초'&&details[2][1]==='없음','continuous embroidery');
     check(!alone.stitches&&gold.marks.at(-1).y<-40&&g.damageBySkill.get('needle:pierce')>damage,'follow moving pack');

     // Follow the same needle past multiple former burst limits and cooldowns.
     g=trial(1);
     const dummy=foe(80,0,10000);
     advance(1);
     const loop=g.machine;
     for(let frame=2;frame<=900;frame++){
       advance(1);
       check(g.machine===loop&&loop.steps===Math.floor(frame/4.5),'no gap at frame '+frame);
     }
     check(dummy.hp===9200&&!g.clocks.needle&&!g.intervals.needle,'200 hits in 15 seconds');
     check(loop.marks.length<=17&&loop.visited.size<=1,'bounded trail and target history');
     g.upgrade.haste=3;g.mods.needle.count=2;
     advance(60);check(loop.steps>214,'continuous attack speed bonuses');
     g.mobs=[];advance(2);
     const next=foe(-90,0);
     advance(5);check(next.stitches===1,'immediate restart on reacquisition');
     g.mobs=[];advance(80);check(!g.machine,'fade when no enemies remain');

     g=trial(0);
     const wounded=foe(44,0),fresh=foe(92,0);
     wounded.hp=8;
     advance(16);
     check(wounded.hp===0&&fresh.hp===fresh.max,'finish a nearby two-stitch target');
     advance(16);check(fresh.stitches>0,'resume roaming after a finish');

     g=trial(2);
     const near=foe(50,0),tough=foe(74,0,5000);
     advance(29);draw();
     const heart=g.machine,marks=heart.marks;
     check(heart.target===tough&&marks[1].x>tough.x&&marks[3].x<tough.x,'cross the strongest enemy');
     check(!near.stitches&&Math.abs(g.damageBySkill.get('needle:crit')-4*4*2.6)<1e-6,'locked priority and damage');
     tough.hp=0;advance(9);
     check(heart.target===near&&near.stitches,'pick another living target');
     g=trial(2);
     foe(50,0,5000);g.elite=foe(80,0);g.boss=foe(110,0);
     advance(8);check(g.machine.target===g.boss,'boss priority');
     check(Math.abs(g.boss.max-g.boss.hp-4*3.6)<1e-6,'heart damage against boss');
     g.boss.hp=0;advance(8);check(g.machine.target===g.elite,'elite priority');
     check(Math.abs(g.elite.max-g.elite.hp-4*3.6)<1e-6,'heart damage against elite');
     const old=g.elite,before=old.hp;
     g.mobs=g.mobs.filter(m=>m!==old);g.elite=null;advance(8);
     check(g.machine.target!==old&&old.hp===before,'ignore despawned targets');

     g=trial(0);
     g.mods.needle.count=3;g.upgrade.haste=7;g.tempo=.65;g.upgrade.pierce=2;
     const a=foe(48,0),b=foe(49,0);
     advance(67);
     check(g.machine.marks.length===14&&a.stitches===8&&b.stitches===8,'haste, extra count, pierce and cap');
     $('labRetry').click();
     check(!game.machine&&game.damageBySkill.size===0,'restart clears the trail');
   });
   for(const [i,path] of [[1,'pierce'],[2,'crit'],[0,'']]){
     await page.tap('#labQuick-'+i);
     await page.waitForFunction(path=>game.machine?.marks.length>0&&(game.machine.path||'')===path,path);
   }
   assert.deepEqual(errors,[]);
   console.log('Mobile switch, automatic sweep, impact timing, moving cluster, strong enemy, Minji and modifiers OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
