// Run against the self-contained build, with Chrome and Playwright as in test.cjs.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  fs.mkdirSync('check',{recursive:true});
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  await page.goto(process.argv[2]||pathToFileURL('night-shift.html').href);
  await page.waitForSelector('#start:enabled');
  const snap=name=>page.screenshot({path:'check/skills-'+name+'.png',animations:'disabled'});
  await page.evaluate(()=>{sound=false;start();game.need=1000});
  await snap('start');
  assert.equal(await page.locator('#slots .slot').count(),7);
  assert.equal(await page.locator('#slots .slot:empty').count(),6);
  assert.equal(await page.locator('#slots .slot:visible').count(),1);
  assert.equal(await page.evaluate(()=>game.rerolls),2);
  await page.evaluate(()=>{game.hp=58;showOffers(['power','heal'])});
  assert.equal(await page.textContent('[data-skill=heal] small'),'체력 58 → 93');
  assert.ok(await page.locator('[data-skill=heal] > canvas').evaluate(icon=>
   icon.toDataURL()===skillTile(img.repair,0,1).toDataURL()&&icon.toDataURL()!==icon.cloneNode().toDataURL()));
  await page.tap('[data-skill=heal]');
  assert.equal(await page.evaluate(()=>game.hp),93);
  await page.evaluate(()=>{
   bankCoins(60);home();shop();$('desk').querySelector('[data-key=banish]').click();
   $('desk').querySelector('[data-key=reroll]').click();
  });
  await page.reload();await page.waitForSelector('#start:enabled');
  await page.evaluate(()=>{
   sound=false;start();game.need=10000;
   game.team=[{id:'glass',lv:1,link:true,cool:1},{id:'thread',lv:1,link:true,cool:1,volleys:0}];
   showTeam();
   for(const id of ['gear','gear','turret','haste','haste','power'])upgradeSkill(id);
   game.level=9;showOffers(['gear','storm','crit']);
  });
  await snap('draft');
  assert.equal(await page.locator('#summary .slot:visible').count(),7);
  assert.equal(await page.locator('[data-skill=gear] small').innerText(),'발사 수 +1 · 피해 +1');
  await page.getByText('진화 도감',{exact:true}).filter({visible:true}).tap();
  await snap('guide');
  assert.equal(await page.locator('#guide details[open]').count(),0);
  assert.equal(await page.locator('#weaponGuide section:visible').count(),12);
  const passives=await page.evaluate(()=>{
   const ids=['haste','pierce','area','duration','crit','power','speed','pull'];
   const seen=new Set([describeCard('heal')[3].toDataURL()]);
   return ids.filter((id,tile)=>{
    const guide=$('passiveGuide').querySelector('[data-skill-id="'+id+'"] h3 canvas');
    const card=describeCard(id)[3].toDataURL();
    if(seen.has(card)||card===guide.cloneNode().toDataURL()||card!==guide.toDataURL()||
       card!==skillTile(img.passives,tile).toDataURL())return true;
    seen.add(card);
    return false;
   });
  });
  assert.deepEqual(passives,[],'Missing, repeated or mismatched passive icons: '+passives);
  await page.keyboard.press('1');
  assert.ok(await page.evaluate(()=>$('guide').open&&game.upgrade.gear===3));
  await page.tap('#closeGuide');
  assert.ok(await page.evaluate(()=>!$('guide').open&&state==='level'));
  assert.deepEqual(await page.evaluate(()=>[game.rerolls,game.banishes]),[3,1]);
  await page.tap('#actions button:last-child');
  assert.equal(await page.isDisabled('[data-skill=gear]'),true);
  await page.tap('[data-skill=crit]');
  assert.ok(await page.evaluate(()=>game.excluded.has('crit')&&!availableSkills().includes('crit')&&game.banishes===0));
  const before=await page.locator('#options button').evaluateAll(a=>a.map(b=>b.dataset.skill));
  await page.tap('#actions button:first-child');
  const after=await page.locator('#options button').evaluateAll(a=>a.map(b=>b.dataset.skill));
  assert.ok(after.length===3&&new Set(after).size===3&&after.every(id=>!before.includes(id)));
  assert.deepEqual(await page.evaluate(()=>[game.rerolls,game.level]),[2,9]);
  await page.tap('#options button:first-child');
  assert.ok(await page.evaluate(()=>state==='play'));
  const check=await page.evaluate(()=>{
   start();const g=game;g.t=138;g.level=20;
   g.team=[{id:'spore',lv:1,link:true,cool:1},{id:'thread',lv:1,link:true,cool:1,volleys:0}];
   showTeam();
   for(const [id,n] of Object.entries({gear:6,storm:3,turret:1,lens:2,haste:2,pierce:1,area:1})){
     for(let i=0;i<n;i++)upgradeSkill(id);
   }
   upgradeSkill('flask');upgradeSkill('crit');
   const ok=availableSkills().every(id=>g.upgrade[id]||id.startsWith('ally-'));
   const paths=readyPaths('gear');
   upgradeSkill('pierce');
   g.banner=0;g.nextLevel=1000;g.nextBreach=300;g.spawn=500;g.need=5000;
   g.mobs=[];g.immune=100;
   for(let j=0;j<21;j++){
     const m=spawn(j*2.4,85+(j%5)*32);m.hp=m.max=500;
   }
   for(let j=0;j<17;j++)tick(1/60);
   draw();state='capture';
   return [ok,paths,g.weapons,g.passives];
  });
  assert.deepEqual(check,[true,['haste'],['gear','storm','turret','lens'],['haste','pierce','area']]);
  await snap('hud');
  assert.equal(await page.locator('#slots .ready').count(),1);
  await page.evaluate(()=>{
   state='play';game.xp=game.need;game.nextLevel=0;
   game.drops=[{x:game.x,y:game.y,type:'elite'}];tick(1/60);
  });
  assert.equal(await page.locator('#options [data-evolve]').count(),2);
  await snap('evolve');
  await page.tap('[data-evolve=gear-haste]');
  await page.waitForFunction(()=>$('heading').textContent==='강화 선택');
  assert.deepEqual(await page.evaluate(()=>[game.evolved.gear,game.weapons.length,Object.values(game.upgrade).reduce((a,b)=>a+b),game.upgrade.survival,readyPaths('gear').length,game.level,game.boxes]),['haste',4,20,1,0,21,1]);
  await page.setViewportSize({width:320,height:568});
  await page.evaluate(()=>showOffers(['pierce','artillery','flask']));
  assert.ok(await page.evaluate(()=>{
   const popup=document.querySelector('.popup');
   return popup.scrollWidth<=popup.clientWidth+1&&$('actions').getBoundingClientRect().bottom<=innerHeight;
  }));
  await page.evaluate(()=>showOffers(['ally-thread','storm','lens']));
  await snap('small');
  assert.ok(await page.evaluate(()=>{
   const popup=document.querySelector('.popup');
   return popup.scrollHeight<=popup.clientHeight+1&&popup.scrollWidth<=popup.clientWidth+1;
  }));
  await page.tap('[data-skill=storm]');await page.tap('#pause');await snap('pause');
  assert.ok(await page.evaluate(()=>$('options').firstChild.getBoundingClientRect().bottom<=innerHeight));
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{
   start();const g=game;
   const check=(v,s)=>{if(!v)throw Error(s)};
   check(!g.excluded.size&&g.banishes===1&&g.rerolls===3&&!g.evolved.gear,'run reset');
   for(const id of ['gear','storm','turret','needle'])while(g.upgrade[id]<7)upgradeSkill(id);
   for(const p of ['haste','pierce','area']){upgradeSkill(p);upgradeSkill(p)}
   check(evolutionOptions().length===5,'shared and double paths');
   g.drops=[{x:0,y:0,type:'royal'},{x:0,y:0,type:'elite'}];tick(1/60);
   check(g.evolutionBoxes===2,'both chests');
   $('actions').firstChild.click();$('options').lastChild.click();$('options').firstChild.click();
   check(g.boxes===2&&Object.keys(g.evolved).length===2&&state==='play','two separate choices');
  });
  const paths=await page.evaluate(()=>{
   let count=0;
   const sprites=new Set();
   for(const [id,book] of Object.entries(weaponBook)){
     for(const passive of Object.keys(book[4])){
       home();selectWitch(weaponOwner[id]||'gear');
       profile.campaign.starters[selected]=weaponOwner[id]?id:selected;start();
       const g=game;g.immune=100;g.mobs=[];g.need=1e8;g.spawn=100;g.fire=100;
       for(let i=g.upgrade[id];i<7;i++)upgradeSkill(id);
       const route=book[0]+' → '+book[4][passive][0];
       const hint=()=>upgradeHint(passive)?.routes.find(r=>r.weapon===id&&r.passive===passive);
       if(!hint()||hint().ready)throw Error('new passive '+route);
       upgradeSkill(passive);
       if(!hint()?.ready)throw Error('unlock preview '+route);
       upgradeSkill(passive);
       if(!hint()||hint().ready)throw Error('already unlocked '+route);
       const m=spawn(0,40);m.hp=m.max=100000;m.speed=0;
       g.drops=[{x:0,y:0,type:'elite'}];tick(1/60);
       const button=document.querySelector('[data-evolve="'+id+'-'+passive+'"]');
       if(!button)throw Error('missing recipe '+id+'-'+passive);
       const icon=button.querySelector(':scope > .evolutionIcon');
       const pixels=icon.toDataURL(),blank=icon.cloneNode().toDataURL();
       if(pixels===blank||sprites.has(pixels))throw Error('missing or duplicate icon '+route);
       sprites.add(pixels);
       button.click();
       const slot=document.querySelector('#slots [data-id="'+id+'"] canvas');
       if(slot.toDataURL()!==pixels||damageLabel(id+':'+passive,g)[1][0].toDataURL()!==pixels||
          damageLabel(id,g)[1][0].toDataURL()!==skillIcon(id,null).toDataURL())throw Error('wrong icon '+route);
       if(weaponOwner[id])g.fire=0;
       g.clocks[id]=0;
       const initial=m.hp;
       for(let i=0;i<180;i++){
         tick(1/60);
         if(i===2||i===80)draw();
       }
       if(!(m.hp<initial&&Number.isFinite(m.hp)&&g.evolved[id]===passive&&state==='play'))throw Error('combat '+id+'-'+passive);
       if(!(g.damageBySkill.get(id+':'+passive)>0))throw Error('missing damage '+id+'-'+passive);
       if(hint())throw Error('already evolved '+route);
       count++;
     }
   }
   return count;
  });
  assert.equal(paths,38);
  assert.deepEqual(errors,[]);
  console.log('7 slots, 8 passive icons, 38 evolution paths, chests, XP, reroll, exclusion, touch, persistence, reset and small layout OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
