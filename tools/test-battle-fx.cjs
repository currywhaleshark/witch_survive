// Exercise real pickup, skill, partner and impact paths in an isolated profile.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(async()=>{sound=false;profile.dispatched=true;await document.fonts.ready});
  await p.evaluate(()=>{
   const check=(ok,name)=>{if(!ok)throw Error(name)};
   selectWitch('gear');start();
   const g=game;
   let label,frame;
   const text=ctx.fillText,render=market.render;
   ctx.fillText=function(s,...args){
    if(String(s).startsWith('+')&&this.fillStyle==='#80ff94')label={s,y:this.getTransform().f/scale};
    return text.call(this,s,...args);
   };
   market.render=function(...args){
    frame=[args[3]+g.x-W/2,args[4]+g.y-H*HERO_Y];
    return render(...args);
   };
   const shot=()=>{label=null;draw();return label?.s};
   const still=()=>{draw();return frame.every(v=>Math.abs(v)<.001)};
   g.t=1;g.mobs=[];g.drops=[{type:'heart',x:g.x,y:g.y}];
   pickups();check(g.drops.length===1&&!shot(),'reserve at full HP');
   hurt(12.5);check(still(),'no shake on damage');
   pickups();refresh();check(g.hp===g.maxHP&&shot()==='+12.5'&&$('tip').hidden,'capped pickup');
   const y=label.y;
   g.t+=.3;check(shot()==='+12.5'&&label.y<y&&y<H*HERO_Y-70,'rise above head');
   g.t+=.6;check(!shot(),'fade out');
   g.hp=g.maxHP-60;upgradeSkill('heal');check(shot()==='+35','repair');
   g.t+=1;g.team=[{id:'thread',lv:3,cool:2,link:true,pull:.01,volleys:0}];
   for(const a of [0,2])Object.assign(spawn(a,110),{hp:1e5,stitches:2});
   support(.02);check(shot()==='+2','thread pull');
   g.drops=[{type:'heart',x:g.x,y:g.y}];pickups();
   check(shot()==='+25'&&g.hp===g.maxHP,'coalesced, capped healing');
   g.t+=1;
   explode(g,50,1,'detonate');check(still(),'doll');
   for(const path of [null,'area','crit']){
    g.t+=2;artillery(6,1,path);
    let impulses=0;
    for(let i=0;i<120;i++){
     const last=g.shakeAt;
     g.t+=1/60;machinery(1/60);
     if(g.shakeAt!==last){impulses++;check(!still(),'moving camera '+path)}
    }
    check(impulses===(path?1:0)&&still(),'one impact per heavy volley '+path);
   }
   g.t+=1;castCoil(3,1,null);check(still(),'normal coil');
   castCoil(3,1,'crit');check(!still(),'thunder');
   g.t+=.3;heavyImpact(g);check(still(),'no repeated shake');
   g.t+=2;heavyImpact({x:g.x+W,y:g.y});check(still(),'offscreen');
   for(const skill of pairSkills){
    g.t+=2;g.comboSkill=skill;g.comboCasts=[];
    // The barrel combo can knock its target offscreen before the next trial.
    Object.assign(g.mobs[0],{x:g.x+90,y:g.y,hp:1e5});
    beginCombo(g,g.mobs[0]);
    const c=g.comboCasts[0];
    g.t+=c.last+.01;advanceCombo(g,c);
    check(still()===!['lens','dust','kegs'].includes(skill.key),'combo '+skill.key);
   }
   ctx.fillText=text;market.render=render;
   home();selectWitch('glass');start();
   game.hp=game.maxHP-45;game.drops=[{type:'heart',x:0,y:0}];pickups();
   game.t=.25;refresh();draw();state='capture';
  });
  for(const [width,height] of [[390,844],[320,568],[568,320],[1280,900]]){
   await p.setViewportSize({width,height});await p.evaluate(()=>draw());
   await p.screenshot({path:'check/heal-'+width+'.png'});
  }
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{state='play';pause()});
  await p.tap('#settings');
  await p.screenshot({path:'check/combat-settings.png'});
  for(const id of ['healingNumbers','heavyShake']){
   assert.equal(await p.getAttribute('#'+id,'aria-checked'),'true');
   await p.tap('#'+id);
  }
  await p.tap('#settingsPanel .primary');
  assert.ok(await p.evaluate(()=>state==='pause'&&game.t===.25&&!game.healing));
  await p.reload();await p.waitForSelector('#start:enabled');
  assert.ok(await p.evaluate(()=>{
   sound=false;start();game.hp-=50;healPlayer(30);heavyImpact(game);state='capture';
   return !battleFX.healing&&!battleFX.shake&&game.hp===game.maxHP-20&&!game.healing&&game.shakeAt<0;
  }));
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.evaluate(()=>localStorage.removeItem('nightMarketBattleFX'));
  await p.reload();await p.waitForSelector('#start:enabled');
  assert.ok(await p.evaluate(()=>{
   sound=false;start();game.hp-=5;upgradeSkill('heal');heavyImpact(game);draw();state='capture';
   return $('heavyShake').disabled&&game.shakeAt<0&&game.healing.amount===5;
  }));
  // Minji's 120 HP and 10% guard put the warning boundary at 36 HP.
  await p.evaluate(()=>{
   home();selectWitch('thread');start();
   const g=game;
   const check=(visible,name)=>{
    refresh();
    const edge=getComputedStyle($('hud'),'::after');
    if(+edge.opacity!==Number(visible)||edge.pointerEvents!=='none'||edge.animationName!=='none')
      throw Error('Low HP warning: '+name);
   };
   hurt(70); // Spend the self-heal before testing the low-HP threshold.
   if(g.hp!==81)throw Error('Expected Minji to heal after guard mitigation');
   g.hp=45;g.t=12;g.immune=0;hurt(10);
   if(g.hp!==36)throw Error('Expected exactly 30% HP');
   check(true,'at threshold');
   g.t+=2;check(true,'after the hit flash');
   healPlayer(.01);check(false,'just above threshold');
   g.bleedUntil=g.t+2;g.bleedTick=g.t;hazards(.01);check(true,'bleeding');
   pause();check(false,'paused');resume();check(true,'resumed');
   g.hp=0;check(false,'defeated');
   g.hp=1;g.victory={time:g.t,end:g.t+5};check(false,'cleared');
   home();selectWitch('glass');start();check(false,'next battle');
   const next=game;
   Object.assign(next,{t:95.25,level:11,kills:315,coins:14,hp:next.maxHP*.3,xp:4,need:10});
   for(const id of ['lens','flask','pierce','area'])upgradeSkill(id);
   next.breach={x:62,y:87,life:.51};
   refresh();draw();state='capture';
  });
  for(const [width,height] of [[390,844],[568,320],[1280,900]]){
   await p.setViewportSize({width,height});
   assert.ok(await p.evaluate(()=>{
    draw();
    const edge=getComputedStyle($('hud'),'::after');
    return edge.opacity==='1'&&Math.abs(parseFloat(edge.top)+parseFloat(edge.height)-field.clientHeight)<1;
   }));
   await p.screenshot({path:'check/low-health-'+width+'.png'});
  }
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.evaluate(()=>{healPlayer(5);refresh()});
  await p.waitForFunction(()=>getComputedStyle($('hud'),'::after').opacity==='0');
  assert.deepEqual(errors,[]);
  console.log('Healing, shake, settings, reduced motion, 30% HP threshold, recovery, bleed, pause, victory and restart OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
