// Run against the single-file build from tools/share.py.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  fs.mkdirSync('check',{recursive:true});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  await page.goto(process.argv[2]||pathToFileURL('night-shift.html').href);
  await page.waitForSelector('#start:enabled');
  const capture=async key=>page.screenshot({path:'check/minji-'+key+'.png',clip:{x:0,y:165,width:390,height:440}});
  await page.evaluate(()=>{
    sound=false;
    window.ok=(v,name)=>{if(!v)throw Error(name)};
    window.minji=()=>{
      home();selectWitch('thread');start();
      const g=game;
      g.mobs=[];g.spawn=g.need=1e5;
      return g;
    };
    window.dummy=(a,d)=>Object.assign(spawn(a,d),{hp:5000,max:5000,speed:0});
    readCampaign({stock:{sol:1},sockets:{thread:'pi'}});
    ok(profile.campaign.sockets.boomerang==='pi'&&!profile.campaign.sockets.thread,'migrate');
    ok(!fitsSkill('thread','pi')&&fitsSkill('boomerang','pi'),'count belongs to boomerang');
    ok(slotPiece('thread','sol'),'melee shard');
    readCampaign(JSON.parse(localStorage.getItem(SAVE_KEY)).campaign);
    ok(profile.campaign.sockets.thread==='sol'&&profile.campaign.sockets.boomerang==='pi','keep both sockets');
    readCampaign();
    const g=minji();
    ok(g.hp===120&&g.maxHP===120&&g.guard===.1&&g.weapons.join()==='thread','start');
    hurt(10);ok(g.hp===111,'base defense');
    const far=dummy(0,152);
    for(let i=0;i<40;i++)tick(1/60);
    ok(!g.sewing.swing&&!g.specialShots.length&&far.hp===5000,'hold at range');
    const front=dummy(0,54),side=dummy(.94,67),rear=dummy(PI,62);
    tick(1/60);ok(g.fire===.55&&front.hp===5000,'windup');
    for(let i=0;i<13;i++)tick(1/60);
    ok(front.hp===4995&&side.hp===4995&&rear.hp===5000&&far.hp===5000,'front only');
    ok(!g.specialShots.length,'no automatic thrown scissors');
    draw();state='capture';
  });
  await capture('basic');
  await page.evaluate(()=>{
    const g=minji();
    for(let i=1;i<7;i++)upgradeSkill('thread');
    g.evolved.thread='power';
    const left=dummy(-.8,110),right=dummy(.8,110),back=dummy(PI,55);
    witchFire({x:80,y:0});
    const blade=g.sewing.swing;
    g.t=blade.contact-.001;advanceCut(g);
    ok(left.hp===5000&&right.hp===5000,'both sides wind up');
    g.t=blade.contact;advanceCut(g);
    g.t+=.06;advanceCut(g);
    ok(left.hp===4954&&right.hp===4954&&back.hp===5000,'one heavy impact per enemy');
    g.mobs=[];
    for(let i=0;i<7;i++)upgradeSkill('shear');
    const middle=dummy(0,42),side=dummy(1.68,68),rear=dummy(PI,65);
    castSkill('shear',7);
    const cut=g.shear;
    g.t=cut.start+cut.contact-.001;advanceShear(g);
    ok(middle.hp===5000&&side.hp===5000&&middle.x===42,'no early damage or push');
    g.t+=.002;advanceShear(g);g.t+=.05;advanceShear(g);
    ok(middle.hp===4986.5&&side.hp===4986.5&&rear.hp===5000&&middle.x===64,'big shears close and push once');
    g.evolved.shear='area';castSkill('shear',7);
    ok(rear.hp===4986.5&&rear.x===-112,'circular cut still reaches behind');
  });
  await page.evaluate(()=>{
    const g=minji();
    for(let i=0;i<7;i++)upgradeSkill('shear');
    upgradeSkill('duration');upgradeSkill('duration');
    upgradeSkill('haste');
    ok(!readyPaths('shear').length,'duration does not unlock tailoring');
    upgradeSkill('haste');
    ok(readyPaths('shear').join()==='haste','tailoring recipe');
    g.evolved.shear='haste';
    ok(weaponDetails('shear')[2].join()==='왕복 간격,1.044초','haste in tailoring stats');
    dummy(0,W);
    ok(castSkill('shear',7)===targetRetry.shear&&!g.tailor,'wait for visible target');
    const far=dummy(-PI/2,180);
    castSkill('shear',7);
    const p=g.tailor,other=dummy(0,40);
    const step=()=>{g.t+=1/60;moveTailor(g,1/60)};
    ok(skillName('shear')==='마름질'&&p&&!g.shear&&far.hp===5000,'launch at range');
    while(p.age<p.duration*.48)step();
    ok(far.hp===4986.5&&!far.boundUntil&&distance(p,p.to)<.01,'outbound once, no bind');
    while(g.tailor&&g.t<2)step();
    ok(!g.tailor&&distance(p,p.from)<.01&&far.hp===4973&&other.hp===5000,'return once, no collateral hits outside the line');
    ok(g.damageBySkill.get('shear:haste')===27,'record both passes');
    upgradeSkill('haste');
    castSkill('shear',7);
    ok(g.tailor.duration<p.duration&&g.tailor.width===p.width,'haste accelerates each trip');
    ok(g.tailor.aim!==p.aim&&g.tailor.hits.size===0,'fresh route each trip');
  });
  await page.evaluate(()=>{
    const g=minji();
    for(let j=1;j<7;j++)upgradeSkill('thread');
    upgradeSkill('haste');ok(!readyPaths('thread').length,'needs passive 2');
    upgradeSkill('haste');ok(readyPaths('thread').join()==='haste','recipe');
    const ring=Array.from({length:6},(_,i)=>dummy(TAU*i/6,76));
    g.drops.push({type:'elite',x:0,y:0});
    tick(1/60);
    const b=document.querySelector('[data-evolve="thread-haste"]');
    ok(b&&b.textContent.includes('쌍날 베기'),'evolve choice');b.click();
    ok(g.weapons.length===1&&skillName('thread')==='쌍날 베기','same slot');
    for(let i=0;i<11;i++)tick(1/60);
    ok(ring.every(m=>m.hp<5000)&&g.sewing.stacks===1,'all directions, one stack');
    draw();state='capture';
  });
  await capture('dual');
  await page.screenshot({path:'check/minji-hud.png',clip:{x:0,y:0,width:390,height:121}});
  const result=await page.evaluate(()=>{
    state='play';const g=game,ring=g.mobs;
    const swings=[],periods=[];
    for(let i=0;i<150;i++){
      const prev=g.sewing.swing;tick(1/60);
      if(g.sewing.swing&&g.sewing.swing!==prev){
        swings.push(g.sewing.swing.side);periods.push(g.fire);
      }
    }
    ok(swings.length>=10&&swings.every((v,i)=>i===0||v!==swings[i-1]),'alternate blades');
    ok(periods.at(-1)<periods[0]&&g.sewing.stacks===8,'accelerate and cap');
    refresh();
    ok($('slots').querySelector('.dual')&&$('slots').style.getPropertyValue('--flurry')==='100%','stack meter');
    const hits=1+swings.length-(g.sewing.swing&&!g.sewing.swing.struck?1:0);
    ok(ring.every(m=>Math.abs(5000-m.hp-hits*23*.65)<1e-6),'one hit per connected swing');
    g.mobs=[];
    for(let i=0;i<170;i++)tick(1/60);
    ok(!g.sewing.stacks,'stacks expire out of contact');
    dummy(0,70);tick(1/60);
    ok(g.sewing.stacks===0&&Math.abs(g.fire-.272*g.cooldown)<.0001,'reset attack speed '+[g.fire,g.cooldown,g.sewing.stacks]);
    for(const id of Object.keys(witches)){
      home();selectWitch(id);start();
      const gameState=game;
      ok(availableSkills().includes('boomerang')&&availableSkills().includes('shear'),'shared pool');
      if(id!=='thread')ok(gameState.hp==={gear:100,glass:90,spore:110}[id]&&!gameState.guard&&!availableSkills().includes('thread'),'other heroes');
      gameState.mobs=[];gameState.fire=gameState.spawn=100;
      const m=dummy(0,114);
      upgradeSkill('boomerang');
      ok(gameState.weapons.length===2&&gameState.weapons[1]==='boomerang','uses slot');
      castSkill('boomerang',1);
      for(let i=0;i<57;i++)moveSpecials(1/60);
      ok(m.hp===4994&&!gameState.specialShots.length,'hits twice for '+id);
    }
    const h=minji();h.mobs=[];h.mods.boomerang.count=3;h.mods.boomerang.area=1.42;
    h.evolved.boomerang='area';h.evolved.thread='haste';
    dummy(0,170);castSkill('boomerang',1);
    ok(h.specialShots.length===7,'separate upgrades');
    for(let i=0;i<30;i++)moveSpecials(1/60);
    ok(h.specialShots.every(b=>!b.returning),'separate throw range');
    market.active=false;market.reduceMotion=true;
    dummy(0,48);for(let i=0;i<9;i++)tick(1/60);
    draw();state='capture';
    return {swings:swings.length,fastest:periods.at(-1),sheet:[img.minjicut.width,img.minjicut.height]};
  });
  await capture('both');
  assert.deepEqual(errors,[]);
  console.log('Minji melee, shears, tailoring, HP/guard, dual hits, stack cap, cooldown, four boomerang users, sockets and fallback OK',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
