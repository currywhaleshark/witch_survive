// Run after tools/share.py. The optional URL also supports checking the web build.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check/district-events',{recursive:true});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let seed=43;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  });
  await page.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await page.waitForSelector('#start:enabled');
  await page.evaluate(async()=>{
   sound=false;profile.dispatched=true;profile.campaign.clears.fill(1);
   await document.fonts.ready;
   window.check=(v,msg)=>{if(!v)throw Error(msg)};
   window.sortie=(route,hero='gear')=>{
     profile.campaign.route=districts.findIndex(d=>d.art===route);home();selectWitch(hero);start();
     const g=game;
     check(!g.districtEvent&&$('districtNotice').hidden,'clean start');
     g.mobs=[];g.spawn=g.fire=1e5;g.guard=0;
     g.t=14.99;tick(1/60);
     check(!!g.breach===(route===0),'manhole on wrong route');
     check(!route||g.districtEvent.kind===['','train','tide','furnace','dial'][route],'wrong event');
     check($('districtNotice').hidden===(route===0),'notice visibility');
     return g;
   };
   window.advanceEvent=at=>{game.t=at;stepDistrictEvent(game,1/60)};
   const baseline=sortie(0);
   check(!baseline.districtEvent&&baseline.breach.life>0,'original stage');
   for(let i=1;i<=4;i++){
     const g=sortie(i),p=g.districtEvent;
     advanceEvent(p.trigger-.1);
     check(!p.active,'early trigger');
     if(i===2||i===4)check(Math.abs(p.trigger-p.start-(i===2?1:1.5))<1e-6,'opening warning');
     advanceEvent(p.trigger);
     check(p.active||i===3,'missing activation');
     if(g.districtEvent)advanceEvent(p.end);
     check(!g.districtEvent,'expiry');
     g.t=g.nextBreach;waves(1/60);
     check(g.breach&&!g.districtEvent,'interleaved manhole');
     g.breach=null;g.t=g.nextBreach;waves(1/60);
     check(g.districtEvent&&!g.breach,'next event');
     if(i===1)check(p.dir===-g.districtEvent.dir,'train direction');
     startBoss(g.bosses[0]);refresh();
     check(!g.districtEvent&&$('districtNotice').hidden,'boss cancellation');
   }
   {
     const g=sortie(1),p=g.districtEvent;
     const target=spawn(PI,72),safe=spawn(PI/2,78);
     const hp=g.hp;
     advanceEvent(p.trigger+.4);
     check(g.hp<hp&&target.hp===0&&safe.hp>0,'train collision');
     check(g.kills===1&&g.stars.length===1&&!g.damageBySkill.size,'kill accounting');
     const after=g.hp;g.immune=0;
     advanceEvent(p.trigger+.5);
     check(g.hp===after&&g.kills===1,'repeat train hit');
     const h=sortie(1);h.y=50;advanceEvent(h.districtEvent.trigger+.4);
     check(h.hp===h.maxHP,'train dodge');
   }
   {
     const g=sortie(2),p=g.districtEvent;
     const m=spawn(0,170),d=distance(m,p),start=distance(g,p);
     const point={x:p.x+80,y:p.y};
     const star={...point,value:1,age:0},coin={...point,type:'coin'},box={...point,type:'elite'};
     const far={x:p.x+200,y:p.y,value:1,age:0};
     g.stars.push(star,far);g.drops.push(coin,box);
     advanceEvent(p.trigger);
     check(distance(g,p)<start&&distance(m,p)<d,'whirlpool pull');
     check(star.x<point.x&&coin.x<point.x&&box.x===point.x,'loot filter');
     advanceEvent(p.end);
     check(star.pull&&coin.pull&&!box.pull&&!far.pull,'whirlpool delivery');
   }
   {
     const g=sortie(3),p=g.districtEvent;
     for(let i=0;i<8;i++){
       const shop=g.shops[0],a=i*PI/4;
       const pos={shops:g.shops,x:shop.x+Math.cos(a)*71,y:shop.y+Math.sin(a)*71};
       const v=streetTarget(pos,a+PI),d=distance(pos,v);
       check(d>80&&market.clearLength(pos.shops,pos,angle(pos,v),d,market.PLAYER_R)>=d-.001,'blocked valve');
     }
     const m=spawn(0,100),far=spawn(PI,181);
     Object.assign(g,p.valve);advanceEvent(p.start+1);
     check(p.active&&m.slow>0&&!far.slow&&g.hp===g.maxHP,'valve');
     advanceEvent(p.end);check(!g.districtEvent,'cooling expiry');
     const dodge=sortie(3);dodge.x=155;advanceEvent(dodge.districtEvent.trigger);
     check(!dodge.districtEvent&&dodge.hp===dodge.maxHP,'blast dodge');
     const fail=sortie(3);advanceEvent(fail.districtEvent.trigger);
     check(!fail.districtEvent&&fail.hp<fail.maxHP,'blast damage');
     const mirror=sortie(3,'glass');mirror.hp=1;advanceEvent(mirror.districtEvent.trigger);
     check(mirror.hp===1&&mirror.survival.activeUntil>mirror.t,'mirror survival');
   }
   {
     const g=sortie(4),p=g.districtEvent;
     const m=spawn(0,72),far=spawn(0,180);
     const can={x:80,y:0,life:2,speed:80,a:0,damage:10},outside={...can,x:165};
     g.cans.push(can,outside);advanceEvent(p.trigger);
     const before=m.x;
     m.recover=.3;displace(m,0,16);
     combatStep(g,1/60);
     check(m.x===before&&m.recover===.3&&far.x<180&&can.x===80&&can.life===2&&outside.x>165,'clock bounds');
     m.x=3;can.x=1;combatStep(g,1/60);
     check(g.hp===g.maxHP&&can.life===2,'frozen contact');
     m.x=72;m.recover=0;can.x=80;hit(m,.1);
     check(m.hp<m.max,'counterattack');
     advanceEvent(p.end);combatStep(g,1/60);
     check(m.x<72&&can.x>80&&can.life<2,'clock resume');
   }
   // Begin an event through the normal scheduler at any point in a round.
   window.phaseEvent=(route,elapsed,roundStart=0)=>{
     const g=sortie(route);
     g.t=roundStart+elapsed;g.roundStart=roundStart;g.endless=!!roundStart;
     g.cleared=g.bosses.filter(s=>s.at<elapsed).length;
     g.districtEvent=null;g.districtTurns=0;g.nextBreach=g.t;
     g.face=-PI/2;g.velocity=154;
     waves(1/60);
     g.mobs=[];g.banner=0;
     return g;
   };
   const close=(a,b)=>Math.abs(a-b)<1e-6;
   for(const elapsed of [299.99,300,599.99,600,899.99,900]){
     const tier=Math.floor(elapsed/300);
     const p=phaseEvent(1,elapsed).districtEvent;
     check(p?.tier===tier&&!!p.second===(tier>=2),'phase at '+elapsed);
   }
   check(phaseEvent(4,15,1341).districtEvent.tier===0,'endless phase reset');
   check(phaseEvent(3,601,1341).districtEvent.altValve,'endless second valve');
   check(!phaseEvent(1,681).districtEvent,'reserve both trains before the horde');
   {
     const g=phaseEvent(1,305),p=g.districtEvent;
     check(p.vertical&&!p.second,'vertical track');
     const target=spawn(-PI/2,100),safe=spawn(0,85);
     g.x=74;
     advanceEvent(p.trigger);
     const arrival=p.trigger+Math.abs(p.entry)/p.speed;
     advanceEvent(arrival+.02);
     check(target.hp===0&&safe.hp>0&&g.hp===g.maxHP,'vertical train geometry');
     const h=phaseEvent(1,612),a=h.districtEvent,b=a.second;
     check(a.vertical!==b.vertical&&close(b.trigger-a.trigger,1.6),'staggered tracks');
     advanceEvent(a.trigger+.75);
     const hp=h.hp;h.immune=0;
     check(hp<h.maxHP&&!b.active,'first train only');
     const secondTarget=spawn(PI,90);
     advanceEvent(b.trigger+.5);
     check(a.finished&&b.active&&h.hp===hp&&secondTarget.hp===0,'second lane and one damage cap');
     check(districtHint(a).includes('가로 열차'),'last train orientation after the first clears');
     advanceEvent(b.end);
     check(!h.districtEvent,'crossing cleanup');
     const later=phaseEvent(1,904);
     check(later.districtEvent.vertical,'first train is vertical in a new phase');
     later.districtEvent=null;
     later.t=960;later.nextBreach=960;later.districtTurns=2;
     waves(1/60);
     check(!later.districtEvent,'skip before ring');
     later.t=980;later.nextBreach=980;later.districtTurns=4;
     waves(1/60);
     const final=later.districtEvent;
     check(!final.vertical&&final.second.vertical&&close(final.second.trigger-final.trigger,.95),'faster reverse crossing');
   }
   {
     const single=phaseEvent(2,310).districtEvent;
     check(close(single.trigger-single.start,1)&&single.y<0,'current ahead');
     const g=phaseEvent(2,611),p=g.districtEvent,b=p.second;
     check(p.r<154&&b.r===p.r&&distance(p,b)>150,'smaller twin whirlpools');
     const m=spawn(PI/2,143),d=distance(m,b);
     const s={x:b.x+21,y:b.y},coin={x:p.x+10,y:p.y,type:'coin'};
     g.stars.push(s);g.drops.push(coin);
     advanceEvent(p.trigger);
     check(close(hypot(g.x,g.y),42/60)&&distance(m,b)<d,'one current per actor');
     advanceEvent(p.end);
     check(s.pull&&coin.pull&&!g.districtEvent,'collect from both whirlpools');
     const swell=phaseEvent(2,904).districtEvent;
     advanceEvent(swell.trigger+2);
     const r=swell.r;advanceEvent(swell.trigger+4);
     check(swell.r>r&&swell.r===swell.second.r,'high tide');
   }
   {
     const g=phaseEvent(3,611),p=g.districtEvent;
     for(const v of [p.valve,p.altValve]){
       const d=distance(g,v);
       check(d>96&&market.clearLength(g.shops,g,angle(g,v),d,market.PLAYER_R)>=d-.001,'walk to valve');
     }
     check(distance(p.valve,p.altValve)>150,'distinct valves');
     Object.assign(g,p.altValve);advanceEvent(p.start+1);
     check(p.active&&g.hp===g.maxHP,'either valve cools');
     const h=phaseEvent(3,910),q=h.districtEvent,m=spawn(PI,183);
     Object.assign(h,q.valve);advanceEvent(q.start+.5);
     check(m.slow===0,'outside initial cooling');
     advanceEvent(q.trigger+2);
     check(m.slow>0&&h.hp===h.maxHP,'expanded cooling');
     const dodge=phaseEvent(3,910);
     dodge.y=155;advanceEvent(dodge.districtEvent.trigger);
     check(dodge.hp===dodge.maxHP&&!dodge.districtEvent,'late escape without valve');
   }
   {
     const lead=phaseEvent(4,305).districtEvent;
     check(lead.y<0&&close(lead.trigger-lead.start,1.5),'clock ahead');
     const g=phaseEvent(4,602),p=g.districtEvent;
     advanceEvent(p.trigger);
     check(stoppedByClock(g,p)&&stoppedByClock(g,p.second),'paired clocks');
     const h=phaseEvent(4,910),a=h.districtEvent,b=a.second;
     advanceEvent(a.trigger);
     check(stoppedByClock(h,a)&&!stoppedByClock(h,b),'second clock pending');
     advanceEvent(b.trigger);check(stoppedByClock(h,b),'second bell');
     const shared={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
     Object.assign(h,shared);
     const shot={...shared,speed:15,life:2,a:0,damage:14};
     h.cans=[shot];
     advanceEvent(a.end);hazards(1/60);
     check(!stoppedByClock(h,a)&&stoppedByClock(h,b)&&shot.life===2&&!shot.clockGraceUntil,'overlap stays frozen');
     advanceEvent(b.end);hazards(1/60);
     check(!h.districtEvent&&shot.life<2&&h.hp===h.maxHP&&close(shot.clockGraceUntil-h.t,.3),'grace on last release');
     h.t+=.29;hazards(1/60);check(h.hp===h.maxHP,'grace period');
     h.t+=.02;hazards(1/60);check(h.hp<h.maxHP,'grace expires');
     const normal=sortie(4),clock=normal.districtEvent;
     advanceEvent(clock.trigger);
     normal.cans=[{x:16,y:0,a:PI,speed:150,damage:14,life:3}];
     advanceEvent(clock.end);hazards(1/60);
     check(normal.hp<normal.maxHP,'no global clock immunity');
   }
   // Run through both phases with the fixed step, including a paused frame.
   for(let i=1;i<=4;i++){
     const g=sortie(i),p=g.districtEvent;
     const startTime=g.t;
     pause();
     const schedule=window.requestAnimationFrame;
     try{window.requestAnimationFrame=()=>0;loop(last+1000)}
     finally{window.requestAnimationFrame=schedule}
     check(g.t===startTime&&g.districtEvent===p,'timer advanced during pause');
     resume();
     keys.add('arrowup');
     for(let frame=0;frame<450;frame++){
       if(frame===70)keys.clear();
       tick(1/60);
     }
     check(state==='play'&&!g.districtEvent&&$('districtNotice').hidden,'step expiry');
     check(g.hp===g.maxHP,'failed to escape on foot');
   }
   for(const at of [94,121,game.bosses[0].at-6]){
     const g=sortie(1);g.districtEvent=null;g.districtTurns=0;
     g.nextBreach=g.t=at;waves(1/60);
     check(!g.districtEvent,'overlap at '+at);
   }
   state='capture';
  });
  for(const route of [1,2,3,4]){
   for(const active of [false,true]){
    await page.evaluate(({route,active})=>{
     const g=sortie(route,['','gear','spore','thread','glass'][route]),p=g.districtEvent;
     for(let i=0;i<9;i++)spawn((i+.3)*TAU/9,90+85*(i%3)/2);
     if(route===1)g.y=72;
     if(route===2)for(let i=0;i<7;i++)g.stars.push({x:p.x+i*12-60,y:p.y+33+i%3*15,age:1,value:1});
     if(route===4)for(let i=0;i<5;i++)g.cans.push({x:-65,y:i*26-60,speed:60,life:3,attack:'dial',a:PI/4,damage:10});
     if(active&&p.valve)Object.assign(g,p.valve);
     advanceEvent(active?p.trigger+.4:p.start+.8);
     if(active&&p.valve)advanceEvent(g.t+.5);
     state='capture';refresh();draw();
     const box=$('districtNotice');
     check(!box.hidden&&box.scrollWidth<=box.clientWidth+1,'HUD width');
    },{route,active});
    await page.locator('#frame').screenshot({path:'check/district-events/'+route+(active?'-active':'-warning')+'.png'});
   }
  }
  for(const route of [1,2,3,4]){
    await page.evaluate(route=>{
      const g=phaseEvent(route,916),p=g.districtEvent;
      for(let i=0;i<10;i++)spawn(i*TAU/10,80+45*(i%3));
      if(route===1){g.x=75;g.y=78;advanceEvent(p.trigger+.39)}
      if(route===2){
        for(const c of [p,p.second])for(let i=0;i<6;i++)g.stars.push({x:c.x+42*Math.cos(i),y:c.y+42*Math.sin(i),age:1,value:1});
        advanceEvent(p.trigger+3.35);
      }
      if(route===3)advanceEvent(p.start+1);
      if(route===4)advanceEvent(p.trigger+.45);
      state='capture';refresh();draw();
      const box=$('districtNotice');
      check(!box.hidden&&box.scrollWidth<=box.clientWidth+1,'late HUD width');
    },route);
    await page.locator('#frame').screenshot({path:'check/district-events/'+route+'-late.png'});
  }
  await page.setViewportSize({width:320,height:568});
  await page.evaluate(()=>{
    for(let i=1;i<=4;i++)for(const t of [15,315,615,915]){
      phaseEvent(i,t);state='capture';refresh();draw();
      const el=$('districtNotice');
      check(el.scrollWidth<=el.clientWidth+1,'small HUD '+i);
    }
  });
  assert.deepEqual(errors,[]);
  console.log('Four event tiers, round reset, timed crossings, twin currents, cooling, clock grace, boss exclusion and mobile HUD OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
