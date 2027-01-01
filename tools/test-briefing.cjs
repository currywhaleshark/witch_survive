// Run after tools/share.py or pass the deployed URL. All saves use an isolated profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(async()=>{
   sound=false;await document.fonts.ready;
   profile.coins=123456;profile.campaign.clears.splice(0,2,3,1);saveProfile();
  });
  await p.tap('#start');
  await p.focus('[data-route="1"]');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.route),'1');
  assert.match(await p.textContent('.route small'),/클리어 1회/);
  await p.tap('[data-route="3"]');
  assert.ok(await p.isDisabled('#dispatch'));
  assert.equal(await p.textContent('#dispatch'),'둔치공원 클리어 필요');
  await p.tap('.crew [data-witch=thread]');
  assert.ok(await p.isDisabled('#dispatch'));
  await p.tap('[data-route="0"]');
  assert.match(await p.textContent('#speech'),/민지 학생/);
  assert.ok(await p.isHidden('.reward .money'));
  await p.tap('[data-route="9"]');
  await p.tap('.crew [data-witch=glass]');
  assert.match(await p.textContent('#speech'),/지은 학생/);
  assert.equal(await p.textContent('.reward .money'),'+250');

  const sizes=[[320,568],[360,640],[390,844],[430,932],[568,320],[640,360],[667,375],[844,390],
   [1280,720],[1366,768],[1280,900],[1920,1080]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const missed=await p.evaluate(()=>{
    const rect=key=>document.querySelector(key).getBoundingClientRect(),bad=[];
    for(const b of document.querySelectorAll('.stageRail button')){
     b.click();
     const i=Number(b.dataset.route),d=districts[i],sheet=document.querySelector('.briefSheet');
     if($('dispatch').disabled!==(i>unlocked())||b.getAttribute('aria-pressed')!=='true'||
        document.querySelector('.route h3').textContent!==d.name||$('speech').textContent!==d.brief.replace('{이름}','지은'))bad.push('preview '+i);
     const nums=[...sheet.querySelectorAll('.threat b')].map(el=>el.textContent);
     if(nums.join()!==[d.hp,d.damage,d.rate].map(x=>Math.round(x*100)+'%').join()||
        !sheet.querySelector('.reward b').textContent.startsWith(equipRanks[d.min]))bad.push('stats '+i);
     for(const box of [$('officeScroll'),sheet]){
      if(box.scrollHeight>box.clientHeight+1||box.scrollWidth>box.clientWidth+1)bad.push('overflow '+i);
     }
     if(rect('#speech').bottom>rect('#staff').bottom||rect('#staffName').top<rect('#staff').top||
        rect('.briefSheet').bottom>rect('.starterPicker').top||
        rect('#dispatch').bottom>rect('#counters').top+1||rect('#officeTitle').right>rect('#balance').left)bad.push('bounds '+i);
    }
    for(const witch of document.querySelectorAll('.crew [data-witch]')){
     witch.click();
     for(const tab of document.querySelectorAll('[data-starter]')){
      tab.click();
      const id=tab.dataset.starter,paths=document.querySelector('.starterPaths');
      const entries=Object.entries(weaponBook[id][4]);
      if(tab.getAttribute('aria-pressed')!=='true'||!paths.offsetHeight||entries.some(([passive,[name]])=>
         !paths.textContent.includes(passiveBook[passive][0]+'→'+name)))bad.push('recipes '+id);
      for(const el of [tab,paths,$('officeScroll')]){
       if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push('loadout overflow '+id);
      }
     }
    }
    document.querySelector('.crew [data-witch=glass]').click();
    for(const el of document.querySelectorAll('#office button')){
     if(el.matches('[data-route]'))el.scrollIntoView({block:'nearest',inline:'center'});
     const {x,y,width,height}=el.getBoundingClientRect();
     if(width<43.9||height<43.9||!el.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push(el.id||el.textContent);
    }
    return bad;
   });
   assert.deepEqual(missed,[],width+' x '+height);
  }
  assert.equal(await p.evaluate(()=>profile.campaign.route),0);
  await p.setViewportSize({width:568,height:320});
  await p.tap('[data-route="2"]');await p.tap('.crew [data-witch=spore]');
  assert.equal(await p.textContent('#dispatch'),'수진 출동');
  await p.tap('#dispatch');
  assert.deepEqual(await p.evaluate(()=>[state,game.route,game.hero,field.clientWidth]),['play',2,'spore',380]);
  await p.reload();await p.waitForSelector('#start:enabled');
  await p.tap('#start');
  assert.equal(await p.getAttribute('.stageRail [aria-pressed=true]','data-route'),'2');
  assert.deepEqual(errors,[]);
  console.log('Briefing: 10 districts, 8 weapons, '+sizes.length+' sizes, recipes, dialogue, focus, locks, rewards, landscape dispatch and saved route OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
