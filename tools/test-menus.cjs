// Run after tools/share.py, or pass the deployed game URL. Uses an isolated profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled',{timeout:30000});
  await p.evaluate(()=>document.fonts.ready);
  fs.mkdirSync('check',{recursive:true});
  const snap=key=>p.screenshot({path:'check/battle-'+key+'.png',animations:'disabled'});
  const tap=selector=>p.locator(selector).tap();
  async function layouts(key,selector){
   for(const [width,height,suffix] of [[390,844,''],[320,568,'-small'],[844,390,'-wide'],[568,320,'-short'],[1280,900,'-desktop']]){
    await p.setViewportSize({width,height});
    await snap(key+suffix);
    const missed=await p.locator(selector).evaluate(root=>{
     const rect=root.getBoundingClientRect();
     const bad=[];
     if(root.scrollHeight>root.clientHeight+1||root.scrollWidth>root.clientWidth+1||
        rect.top<0||rect.bottom>innerHeight+1)bad.push('bounds');
     if(root.closest('.paused')){
       const close=root.querySelector('#closePause').getBoundingClientRect();
       const settings=root.querySelector('.pauseLinks #settings').getBoundingClientRect();
       const guide=root.querySelector('.pauseLinks button').getBoundingClientRect();
       const leave=root.querySelector('.pauseLinks .secondary').getBoundingClientRect();
       if(close.top-rect.top>26||rect.right-close.right>24||close.left<rect.left+rect.width/2)bad.push('close position');
       const stacked=innerHeight<=510&&innerWidth>=500;
       if(stacked?settings.left!==guide.left||settings.top<guide.bottom||settings.bottom>leave.top:
          settings.top!==guide.top||settings.left<guide.right||settings.right>leave.left)bad.push('settings order');
       for(const label of root.querySelectorAll('.statLine span,.skillHeading,.skillEffect')){
         if(label.scrollWidth>label.clientWidth+1)bad.push(label.textContent);
       }
     }
     for(const el of root.querySelectorAll('button,input')){
       const {left,top,width,height}=el.getBoundingClientRect();
       if(height<43||width<43||!el.contains(document.elementFromPoint(left+width/2,top+height/2)))bad.push(el.id||el.textContent);
     }
     return bad;
    });
    assert.deepEqual(missed,[],key+suffix);
   }
   await p.setViewportSize({width:390,height:844});
  }
  await p.evaluate(()=>{start();pause()});
  assert.equal(await p.textContent('.bossNote'),'환불 불가 · 04:00 후 등장');
  const skill=id=>'.paused .inspectSlot:has([data-id="'+id+'"])';
  const values=cls=>p.locator('.paused .'+cls+' b').allTextContents();
  assert.equal(await p.locator('.paused .inspectSlot').count(),1);
  assert.deepEqual(await values('battleStats'),['+0%','0.63초','0%','0%']);
  await snap('rest');
  const original=await p.locator(skill('gear')).boundingBox();
  await tap(skill('gear'));
  assert.deepEqual(await values('weaponStats'),['2','3발','0.63초']);
  assert.deepEqual(await p.locator(skill('gear')).boundingBox(),original);
  await tap(skill('gear'));
  assert.ok(await p.isHidden('#skillDetails'));
  const leave='.pauseLinks .secondary';
  assert.equal(await p.locator('.pauseLinks #settings span').innerText(),'설정');
  await tap('#closePause');
  assert.ok(await p.evaluate(()=>state==='play'&&!$('settingsPanel').open&&$('overlay').hidden));
  await tap('#pause');
  await p.focus('#closePause');await p.keyboard.press('Enter');
  assert.ok(await p.evaluate(()=>state==='play'&&!$('settingsPanel').open));
  await p.keyboard.press('Escape');
  const pausedAt=await p.evaluate(()=>game.t);
  assert.equal(await p.textContent(leave),'전투 포기');
  await p.focus(leave);await p.keyboard.press('Enter');
  assert.ok(await p.isVisible('#leaveDialog'));
  assert.ok(await p.isHidden('#leaveKept'));
  assert.ok(await p.evaluate(()=>document.activeElement===document.querySelector('#leaveDialog [autofocus]')));
  await snap('leave-start');
  await p.keyboard.press('Enter');
  assert.ok(await p.evaluate(t=>state==='pause'&&!$('leaveDialog').open&&game.t===t,pausedAt));
  await p.evaluate(()=>{
   home();selectWitch('gear');start();
   const g=game;
   Object.assign(g,{level:22,t:541,cleared:1,boxes:4,hp:82});
   bankCoins(152);
   for(const [id,n] of Object.entries({gear:6,turret:5,storm:3,mine:1,pierce:3,haste:2,crit:2})){
    for(let k=0;k<n;k++)upgradeSkill(id);
   }
   g.evolved.gear='haste';
   g.team=['glass','thread'].map(id=>({id,lv:4,link:true,cool:1,volleys:0}));
   startBoss(bosses[1]);showTeam();refresh();draw();pause();
  });
  assert.equal(await p.textContent('.bossNote'),'수문지기 · 01:29 남음');
  assert.equal(await p.textContent('.pauseDistrict b'),'분소 앞 야시장');
  assert.deepEqual(await p.locator('.runStats b').allTextContents(),['82/100','1/4','4','+152']);
  assert.equal(await p.locator('.paused #summary .slot').count(),7);
  assert.match(await p.textContent('.duoStatus'),/반사 시침.*자동 공격/);
  await layouts('pause','.paused .popup');
  assert.deepEqual(await values('battleStats'),['+0%','0.181초','10%','0%']);
  await tap(skill('gear'));
  assert.equal(await p.textContent('.skillHeading b'),'개틀링 캐논');
  assert.deepEqual(await values('weaponStats'),['4','5발','0.181초']);
  assert.equal(await p.getAttribute(skill('gear'),'aria-pressed'),'true');
  await tap(skill('pierce'));
  assert.match(await p.textContent('.passiveEffect'),/\+1회.*50%로 \+1회/);
  await snap('pause-passive');
  await p.focus(skill('haste'));await p.keyboard.press('Enter');
  assert.match(await p.textContent('.passiveEffect'),/−10%/);
  await tap('.backToRecord');
  assert.ok(await p.isVisible('.pauseRecord'));
  assert.equal(await p.locator('.inspectSlot[aria-pressed=true]').count(),0);
  assert.deepEqual(await p.evaluate(()=>[state,game.t,game.hp]),['pause',541,82]);
  await tap(leave);
  assert.match(await p.textContent('#leaveKept'),/152개/);
  await layouts('leave','#leaveDialog');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#leaveDialog',{state:'hidden'});
  assert.deepEqual(await p.evaluate(()=>[state,game.t,game.hp,game.boss.spec.name]),['pause',541,82,'수문지기']);
  await tap(leave);await tap('#leaveDialog [autofocus]');
  assert.ok(await p.evaluate(()=>state==='pause'&&game.t===541&&game.team.length===2));
  await tap('.pauseLinks .action:first-child');
  await tap('#pairsTab');
  assert.match(await p.textContent('#partnerGuide'),/연계 중/);
  await tap('#closeGuide');
  await tap('#settings');
  await layouts('settings','#settingsPanel');
  await tap('#muteAll');
  assert.equal(await p.textContent('#muteLabel'),'소리 켜기');
  await snap('muted');
  await tap('#resetSave');
  assert.ok(await p.isVisible('#resetBattle'));
  assert.ok(await p.evaluate(()=>document.activeElement===document.querySelector('#resetDialog .action')));
  await layouts('reset','#resetDialog');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#resetDialog',{state:'hidden'});
  assert.ok(await p.isVisible('#settingsPanel'));
  await tap('#musicVolume');
  assert.ok(await p.evaluate(()=>sound&&Math.abs(Number($('musicVolume').value)-50)<=1));
  await p.focus('#voiceVolume');
  await p.keyboard.press('End');
  assert.equal(await p.textContent('#voiceValue'),'100%');
  assert.equal(await p.getAttribute('#voiceVolume','aria-valuetext'),'100%');
  await tap('#settingsPanel .primary');
  assert.deepEqual(await p.evaluate(()=>[state,game.t,game.hp,game.team.length]),['pause',541,82,2]);
  await tap('#options .primary');
  assert.equal(await p.evaluate(()=>state),'play');
  await p.keyboard.press('Escape');
  await tap(leave);
  assert.equal(await p.evaluate(()=>state),'pause');
  await tap('#confirmLeave');
  assert.deepEqual(await p.evaluate(()=>[state,game,$('leaveDialog').open,$('wallet').textContent,
   JSON.parse(localStorage.getItem(SAVE_KEY)).coins,profile.campaign.clears[0]]),['title',null,false,'152',152,0]);
  // The clear is already banked while the final chest can still be collected.
  await p.evaluate(()=>{
   start();game.cleared=3;startBoss(bosses[3]);beatBoss();pause();
  });
  assert.equal(await p.textContent(leave),'나가기');
  await tap(leave);await snap('leave-victory');
  assert.match(await p.textContent('#leaveWarning'),/보스 상자/);
  await tap('#leaveDialog [autofocus]');
  await p.evaluate(()=>{
   resume();const box=game.drops.find(p=>p.final);game.x=box.x;game.y=box.y;pickups();pause();
  });
  await tap(leave);
  assert.match(await p.textContent('#leaveWarning'),/정산/);
  assert.equal(await p.textContent('#confirmLeave'),'나가기');
  await tap('#confirmLeave');
  assert.deepEqual(await p.evaluate(()=>[state,profile.campaign.clears[0],profile.campaign.bag.length]),['title',1,1]);
  await tap('#settings');
  assert.equal(await p.textContent('#voiceValue'),'100%');
  await tap('#resetSave');
  assert.ok(!await p.isVisible('#resetBattle'));
  await tap('#resetDialog .action');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#settingsPanel',{state:'hidden'});
  assert.equal(await p.evaluate(()=>state),'title');
  // Exercise engraving, gear, hero, passive, evolution and socket bonuses together.
  await p.evaluate(()=>{
   Object.assign(profile,{power:3,guard:2,speed:2,pull:2});
   const c=profile.campaign;
   c.bag=['medium','gloves','ring','brooch','shoes','head'].map(slot=>({
    base:Object.keys(equipBases).find(id=>equipBases[id].slot===slot&&!equipBases[id].owner&&equipBases[id].scale===1),
    rank:0,lv:1,who:'thread',uid:c.next++
   }));
   c.sockets={thread:'sol',needle:'a',storm:'u'};
   selectWitch('thread');start();
   for(const [id,n] of Object.entries({thread:6,needle:7,storm:3,mine:1,power:7,haste:3,crit:5})){
    for(let k=0;k<n;k++)upgradeSkill(id);
   }
   const g=game;
   Object.assign(g,{level:34,t:783,cleared:2,boxes:5,hp:91});
   g.evolved.thread='haste';g.sewing.stacks=6;g.sewing.lastHit=g.t;g.evolved.needle='crit';
   g.team=['gear','glass'].map(id=>({id,lv:4,link:true,cool:1,volleys:0}));
   witchFire({x:30,y:0});showTeam();refresh();draw();pause();
  });
  const period=Math.round(1000*.32*.7*.85*.92/1.03)/1000+'초';
  assert.deepEqual(await values('battleStats'),['+93.12%',period,'28%','23%']);
  await snap('pause-build');
  await tap(skill('thread'));
  assert.deepEqual(await values('extraStats'),['+3%','+0%','+0%','+34']);
  assert.deepEqual(await values('weaponStats'),['41.86','89',period]);
  assert.match(await p.textContent('.skillEffect'),/6\/8.*솔.*45%/);
  assert.ok(await p.evaluate(()=>Math.abs(game.fire-.32*.7*.85*.92/1.03)<1e-9));
  await layouts('pause-weapon','.paused .popup');
  await tap(skill('needle'));
  assert.deepEqual(await values('weaponStats'),['20.08','11회','1.793초']);
  await tap(skill('storm'));
  assert.equal((await values('weaponStats'))[1],'103.66');
  await tap('#settings');await p.keyboard.press('Escape');
  assert.ok(await p.isVisible('#skillDetails'));
  await tap('#closePause');
  assert.equal(await p.evaluate(()=>state),'play');
  await p.keyboard.press('Escape');
  assert.ok(await p.isHidden('#skillDetails'));
  assert.deepEqual(errors,[]);
  console.log('Pause, combat stats, skill details, exit, saved rewards, victory, guide, audio, reset and 5 viewport sizes OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
