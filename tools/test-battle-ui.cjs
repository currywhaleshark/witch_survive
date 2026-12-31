// Run in a fresh Chrome context, locally or against the published game.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled',{timeout:30000});
  await p.evaluate(()=>document.fonts.ready);
  const tap=s=>p.locator(s).tap();
  const snap=key=>p.screenshot({path:'check/battle-'+key+'.png',animations:'disabled'});
  async function layouts(key){
   const sizes=[[390,844,''],[320,568,'-small'],[430,932,'-large'],[844,390,'-wide'],[1280,900,'-desktop']];
   const offers=await p.locator('#overlay.offers').isVisible();
   if(offers)sizes.push([568,320,'-short'],[1366,768,'-laptop']);
   for(const [width,height,suffix] of sizes){
    await p.setViewportSize({width,height});
    await snap(key+suffix);
    const overflow=await p.evaluate(()=>{
     const popup=document.querySelector('.popup');
     const clipped=[...popup.querySelectorAll('button,.lootInfo,.pathHint,.recipe,.card small,.offerKind,.offerRank,.partnerBonus,.chestRewards')].filter(e=>e.scrollWidth>e.clientWidth+1);
     return [popup.scrollWidth-popup.clientWidth,popup.scrollHeight-popup.clientHeight,clipped.map(e=>e.textContent)];
    });
    assert.equal(overflow[0],0,key+suffix+' horizontal overflow');
    if(offers||height>=568||key.startsWith('partner'))assert.equal(overflow[1],0,key+suffix+' vertical overflow');
    assert.deepEqual(overflow[2],[],key+suffix+' clipped labels');
   }
   await p.setViewportSize({width:390,height:844});
  }
  await p.evaluate(()=>{
   sound=false;home();selectWitch('gear');start();
   const g=game;
   g.t=519;g.level=21;g.cleared=1;g.banishes=1;profile.banish=1;
   g.team=[{id:'glass',lv:4,link:true,cool:1},{id:'thread',lv:3,link:true,cool:1,volleys:0}];
   showTeam();
   for(const [id,n] of Object.entries({gear:6,turret:3,storm:3,pierce:3,haste:1})){
    for(let k=0;k<n;k++)upgradeSkill(id);
   }
   refresh();draw();showOffers(['haste','ally-thread','needle']);
  });
  const haste='[data-skill=haste]';
  assert.match(await p.textContent(haste),/−5% → −10%.*개틀링 캐논/);
  assert.deepEqual(await p.locator('.offerKind').allTextContents(),['패시브','민지','무기']);
  assert.deepEqual(await p.locator('.offerRank').allTextContents(),['2/7','4/4','신규']);
  assert.equal(await p.locator(haste+' .rankMarks .owned').count(),1);
  assert.equal(await p.locator(haste+' .rankMarks .next').count(),1);
  assert.equal(await p.textContent(haste+' small strong'),'→ −10%');
  assert.ok(await p.isVisible('[data-skill=ally-thread] .pathHint .comboIcon'));
  const routes=s=>p.locator('[data-skill='+s+'] .recipe');
  assert.deepEqual(await routes('haste').allTextContents(),['산탄포 → 개틀링 캐논','자동포탑 → 군집 드론','유리 폭풍 → 광속 유리날']);
  assert.equal(await routes('haste').locator('canvas:visible').count(),6);
  assert.equal(await routes('haste').locator('.evolutionIcon').count(),3);
  assert.equal(await routes('haste').locator('.unlockStar').count(),1);
  assert.deepEqual(await routes('needle').allTextContents(),['관통 → 금실 자수']);
  assert.match(await p.textContent('[data-skill=ally-thread]'),/반사 시침.*해금/);
  assert.equal(await p.evaluate(()=>game.upgrade.haste),1);
  await layouts('draft');
  await tap('#actions button:nth-child(2)');
  assert.match(await p.textContent('#catalog'),/무기 Lv.7 \+ 패시브 Lv.2/);
  const selectedTab=()=>p.locator('#guideTabs [aria-selected=true]').getAttribute('id');
  assert.equal(await selectedTab(),'weaponsTab');
  assert.equal(await p.locator('#guide details[open]').count(),0);
  assert.equal(await p.locator('#weaponGuide .guideCard').count(),12);
  assert.equal(await p.locator('#passiveGuide .guideCard').count(),8);
  assert.equal(await p.locator('#weaponGuide .guideRoute').count(),24);
  assert.equal(await p.locator('#passiveGuide .guideRoute').count(),24);
  assert.equal(await p.locator('#guide .guideRoute strong .evolutionIcon').count(),48);
  assert.equal(await p.locator('#weaponGuide [data-recipe=gear-pierce] .unlockStar').count(),1);
  for(const page of ['weaponGuide','passiveGuide']){
   assert.equal(await p.textContent('#'+page+' [data-recipe=gear-pierce] strong small'),'진화 가능');
   assert.equal(await p.textContent('#'+page+' [data-recipe=gear-haste] strong small'),'선택 시 해금');
   assert.equal(await p.locator('#'+page+' .next .unlockStar').count(),0);
  }
  assert.equal(await p.textContent('#passiveGuide [data-skill-id=haste] .guideRank'),'Lv.1 → 2');
  assert.equal(await p.locator('#passiveGuide [data-skill-id=haste] .rankMarks .next').count(),1);
  await snap('guide');
  await tap('#weaponGuide [data-recipe=gear-haste] summary');
  assert.ok(await p.isVisible('#weaponGuide [data-recipe=gear-haste] p'));
  assert.equal(await p.textContent('#weaponGuide [data-recipe=gear-haste] .guideNeed'),'속사 Lv.2 필요');
  await snap('guide-open');
  await tap('#passivesTab');
  assert.equal(await p.locator('#passiveGuide .guideCard:first-child').getAttribute('data-skill-id'),'haste');
  await snap('guide-passives');
  await p.focus('#passivesTab');await p.keyboard.press('ArrowRight');
  assert.equal(await selectedTab(),'pairsTab');
  assert.equal(await p.locator('.pairGuide article.unavailable').count(),2);
  assert.match(await p.textContent('.pairGuide article:first-child'),/반사 시침/);
  assert.equal(await p.textContent('.pairGuide article:first-child h3 small'),'1단계 남음');
  assert.equal(await p.locator('.pairGuide article:first-child .rankMarks .owned').count(),7);
  await snap('guide-pairs');
  await p.keyboard.press('Home');
  assert.ok(await p.isVisible('#weaponGuide [data-recipe=gear-haste] p'));
  await p.keyboard.press('Escape');
  assert.ok(!(await p.isVisible('#guide')));
  assert.deepEqual(await p.evaluate(()=>[state,game.t,game.upgrade.haste,game.banishes]),['level',519,1,1]);
  await tap('#actions button:nth-child(2)');
  assert.equal(await p.locator('#guide details[open]').count(),0);
  await tap('#closeGuide');
  await tap('#actions button:nth-child(3)');
  assert.ok(await p.isDisabled(haste));
  await tap('#actions button');
  assert.ok(!(await p.isVisible('#guide')));
  await p.focus(haste);await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>game.upgrade.haste),2);
  assert.equal(await p.evaluate(()=>upgradeHint('haste').ready),false);
  await p.evaluate(()=>{
   home();selectWitch('glass');profile.campaign.starters.glass='focus';start();game.level=27;
   for(const id of ['focus','lens','flask','shear','area','duration','power']){
    const target=weaponBook[id]?WEAPON_MAX:1;
    for(let n=game.upgrade[id];n<target;n++)upgradeSkill(id);
   }
   showOffers(['area','duration','power']);
  });
  assert.equal(await p.locator('.evolutionRoutes .unlockStar').count(),7);
  assert.deepEqual(await routes('duration').allTextContents(),['극약 플라스크 → 맹독 안개']);
  assert.equal(await routes('area').first().textContent(),'집광탄 → 프리즘 확산광선');
  await layouts('full-draft');
  await p.setViewportSize({width:320,height:568});
  await p.evaluate(()=>{
   start();
   for(const id of ['artillery','shear','boomerang','area'])upgradeSkill(id);
   showOffers(['area','crit','duration']);
   profile.campaign.starters.glass='glass';
  });
  assert.equal(await routes('area').count(),4);
  assert.ok(await routes('area').evaluateAll(list=>list.every(row=>row.clientHeight<=row.querySelector('canvas').clientHeight+3)),'four aligned single-line routes');
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{
   home();selectWitch('spore');start();
   const g=game;g.level=29;
   for(const [id,n] of Object.entries({spore:5,shear:7,flask:6,snare:5,duration:1})){
    for(let k=0;k<n;k++)upgradeSkill(id);
   }
   showOffers(['haste','area','duration']);
  });
  assert.match(await routes('haste').first().textContent(),/큰가위 베기 → 마름질/);
  assert.match(await routes('area').first().textContent(),/큰가위 베기 → 원형 재단/);
  assert.doesNotMatch(await p.textContent('#options'),/Lv\.|필요|단계 남음|진화 조건|무기 \d\/7/);
  assert.equal(await routes('area').locator('.unlockStar').count(),0);
  await layouts('passive');
  await tap('#actions button:nth-child(2)');
  assert.equal(await selectedTab(),'passivesTab');
  assert.match(await p.textContent('#passiveGuide [data-recipe=shear-haste]'),/큰가위 베기.*마름질/);
  assert.equal(await p.locator('[data-recipe=shear-duration]').count(),0);
  for(const [width,height,kind] of [[320,568,'small'],[568,320,'short'],[844,390,'wide'],[1280,900,'desktop']]){
   await p.setViewportSize({width,height});
   for(const tab of ['passives','pairs','weapons']){
    await tap('#'+tab+'Tab');await snap('guide-'+tab+'-'+kind);
    assert.ok(await p.evaluate(()=>{
     const d=$('guide').getBoundingClientRect(),list=document.querySelector('#guide [role=tabpanel]:not([hidden]) .guideList');
     return d.top>=0&&d.bottom<=innerHeight+1&&list.clientHeight>=146
      &&[list,...list.querySelectorAll('h3,summary,.guideTeam,.guideSource,.guideRoute strong')].every(el=>el.scrollWidth<=el.clientWidth+1)
      &&[...list.children].every(card=>card.scrollHeight<=card.clientHeight+1);
    }),tab+' '+kind+' fit');
   }
  }
  await p.setViewportSize({width:390,height:844});
  await tap('#weaponGuide .guideCard:last-child details:last-child summary');
  assert.ok(await p.evaluate(()=>$('weaponGuide').querySelector('.guideList').scrollTop>0));
  await tap('#closeGuide');
  await p.evaluate(()=>{
   game.evolved.shear='area';
   upgradeSkill('flask');upgradeSkill('snare');upgradeSkill('snare');
   showOffers(['duration','area','power']);
  });
  assert.equal(await routes('duration').count(),2);
  assert.equal(await routes('duration').locator('.unlockStar').count(),2);
  assert.doesNotMatch(await p.textContent('#options'),/큰가위 베기|마름질/);
  await tap('#actions button:nth-child(2)');
  assert.equal(await p.locator('#passiveGuide [data-recipe=shear-area] .guideCheck').count(),1);
  assert.equal(await p.locator('#passiveGuide [data-recipe=shear-haste].unavailable').count(),1);
  await tap('#closeGuide');
  await p.evaluate(()=>{
   start();
   for(let i=0;i<6;i++)upgradeSkill('shear');
   showOffers(['shear']);
  });
  assert.deepEqual(await routes('shear').allTextContents(),['범위 → 원형 재단','속사 → 마름질']);
  await p.evaluate(()=>{
   upgradeSkill('haste');upgradeSkill('haste');
   showOffers(['shear']);
  });
  assert.equal(await routes('shear').locator('.unlockStar').count(),1);
  await tap('[data-skill=shear] .recipe .evolutionIcon');
  assert.deepEqual(await p.evaluate(()=>[state,game.upgrade.shear]),['play',7]);
  await p.evaluate(()=>{
   home();selectWitch('gear');start();game.level=2;partners();
  });
  assert.deepEqual(await p.locator('.partners .card b').allTextContents(),['지은','민지','수진']);
  assert.match(await p.textContent('[data-partner=glass]'),/깨진 유리밭.*쨍그랑/);
  await layouts('partner1');
  await tap('#actions button');
  assert.equal(await selectedTab(),'pairsTab');
  assert.equal(await p.locator('#partnerGuide article:visible').count(),3);
  await p.keyboard.press('2');
  await tap('#closeGuide');
  assert.deepEqual(await p.evaluate(()=>[state,game.team.length]),['level',0]);
  await tap('[data-partner=glass] .partnerFace');
  await p.evaluate(()=>{
   game.t=180;game.level=9;upgradeSkill('ally-glass');waves(1/60);
  });
  assert.match(await p.textContent('.partnerRule'),/지은 Lv.2.*Lv.4/);
  assert.deepEqual(await p.locator('.partnerBonus').allTextContents(),['반사 시침','돋보기 덩굴 화형']);
  await layouts('partner2');
  await p.keyboard.press('1');
  assert.deepEqual(await p.evaluate(()=>[state,pairSkill(game.team).name]),['play','반사 시침']);

  await p.evaluate(()=>{
   start();game.level=15;game.t=240;
   for(let i=0;i<4;i++)upgradeSkill('needle');
   for(let i=0;i<6;i++)upgradeSkill('gear');
   upgradeSkill('area');openBox({type:'royal',x:0,y:0});refresh();draw();
  });
  assert.equal(await p.evaluate(()=>state),'play');
  assert.match(await p.textContent('#treasure'),/재봉틀 박음질 4 → 5/);
  assert.match(await p.textContent('#treasure'),/범위 1 → 2/);
  assert.match(await p.getAttribute('#treasure','aria-label'),/재봉틀 박음질 4레벨에서 5레벨/);
  await p.evaluate(()=>{state='capture'});
  await snap('royal');
  await p.evaluate(()=>{
   start();game.level=22;
   for(const [id,n] of Object.entries({gear:6,turret:3,pierce:7,haste:6})){
    for(let k=0;k<n;k++)upgradeSkill(id);
   }
   openBox({type:'royal',x:0,y:0});tick(1/60);
  });
  assert.match(await p.textContent('.chestGain'),/보스 상자/);
  assert.equal(await p.locator('.chestGain .chestRewards canvas').count(),2);
  assert.equal(await p.locator('[data-evolve=gear-haste] .recipe canvas').count(),2);
  await layouts('chest');
  await tap('[data-evolve=gear-pierce] .recipe canvas:last-child');
  assert.deepEqual(await p.evaluate(()=>[game.evolved.gear,state,game.upgrade.turret,game.upgrade.haste]),['pierce','play',4,7]);
  await p.evaluate(()=>{
   home();selectWitch('gear');start();
   for(let k=0;k<6;k++)upgradeSkill('gear');
   upgradeSkill('haste');
   openBox({type:'elite',x:0,y:0});openBox({type:'elite',x:0,y:0});tick(1/60);
  });
  assert.match(await p.textContent('.chestGain'),/정예 상자.*속사 1 → 2/);
  assert.match(await p.locator('.chestGain').last().textContent(),/정예 상자.*속사 2 → 3/);
  assert.equal(await p.locator('.chestGain .chestSource canvas:visible').count(),2);
  await snap('elite');
  assert.equal(await p.locator('.chestGain').count(),2);
  await tap('[data-evolve=gear-haste]');
  assert.deepEqual(await p.evaluate(()=>[game.evolved.gear,state,game.evolutionBoxes]),['haste','play',0]);
  await p.evaluate(()=>{
   start();
   for(const [id,n] of Object.entries({gear:4,turret:7,haste:7})){
    for(let k=0;k<n;k++)upgradeSkill(id);
   }
   openBox({type:'elite',x:0,y:0});openBox({type:'elite',x:0,y:0});tick(1/60);
  });
  assert.match(await p.textContent('.chestGain'),/산탄포 5 → 6/);
  await tap('[data-evolve=gear-haste]');
  assert.match(await p.textContent('.chestGain'),/산탄포 6 → 7/);
  await tap('[data-evolve=turret-haste]');
  assert.deepEqual(await p.evaluate(()=>[state,game.evolutionBoxes,game.evolved]),['play',0,{gear:'haste',turret:'haste'}]);
  await p.evaluate(()=>{
   start();const g=game;g.mobs=[];g.power=1;g.gear.ring=100;
   const m=spawn(0,45);m.hp=m.max=15;
   hit(m,3,'glass','lens');
   if(g.damageBySkill.get('lens')!==6)throw Error('critical damage');
   witchFire(m);g.evolved.gear='haste';
   for(let i=0;i<20;i++)moveShots(1/60);
   hit(m,100);hit(m,100);
   const total=[...g.damageBySkill.values()].reduce((a,b)=>a+b,0);
   if(!g.damageBySkill.has('gear')||total!==15)throw Error('in-flight weapon or overkill '+total);
   start();if(game.damageBySkill.size)throw Error('damage leaked across runs');
   for(const party of [['gear','glass'],['thread','spore']]){
    home();selectWitch(party.includes('gear')?'thread':'gear');start();
    const run=game;
    run.mobs=[];run.shops=[];run.team=party.map(id=>({id,lv:4,cool:0,link:true,volleys:0}));
    const foe=spawn(0,60);foe.hp=foe.max=100000;foe.speed=0;
    for(let i=0;i<360;i++){
     run.t+=1/60;support(1/60);machinery(1/60);moveShots(1/60);enemyStep(foe,1/60);
    }
    for(const id of party)for(const role of ['ally','link']){
     if(!run.damageBySkill.get(role+':'+id))throw Error('missing partner damage '+role+':'+id);
    }
    const sum=[...run.damageBySkill.values()].reduce((a,b)=>a+b,0);
    if(run.damageBySkill.size!==4||Math.abs(sum-(foe.max-foe.hp))>1e-5)throw Error('partner damage mismatch');
   }
  });

  async function win(hero,route,rank,base){
   await p.evaluate(({hero,route,rank,base})=>{
    home();selectWitch(hero);
    const c=profile.campaign;
    c.route=route;c.clears.fill(1);c.bag=[];
    if(rank!==null)c.bag.push({uid:c.next++,base,rank,lv:2,who:hero});
    start();
    const g=game;
    Object.assign(g,{t:1163.4,kills:6791,coins:404,boxes:10,cleared:4,level:42});
    profile.coins=2227;
    g.team=['glass','thread','spore'].filter(id=>id!==hero).slice(0,2).map(id=>({id,lv:4,link:true,cool:1}));
    showTeam();
    for(const [id,n] of Object.entries({[hero]:6,storm:7,turret:6,coil:5,haste:5,pierce:3,power:4})){
     for(let k=0;k<n;k++)upgradeSkill(id);
    }
    g.evolved[hero]=hero==='gear'?'haste':Object.keys(weaponBook[hero][4]).find(id=>g.upgrade[id]>=2);
    g.damageBySkill=new Map([[hero,39208],['storm',81360],['turret',45716],['coil',27043],
     [weaponSource(hero),123210],['combo',59860],['ally:'+g.team[0].id,19340],
     ['link:'+g.team[1].id,5824],['ally:'+g.team[1].id,16410]]);
    clearDistrict(g);Object.assign(g.prize,{base,rank:Math.max(route<3?1:2,rank||0),lv:1});
    saveProfile();refresh();draw();finish(true);
   },{hero,route,rank,base});
  }
  // The fixture jumps past the briefing and a full 19-minute shift.
  // All artwork must already be requested before opening the first report.
  await p.evaluate(()=>Promise.all([img.seal.decode(),img.districts.decode(),img.overtime.decode()]));
  const panels=new Set();
  for(const hero of ['gear','glass','thread','spore']){
   const timeout=hero==='glass'||hero==='spore';
   await p.evaluate(({hero,timeout})=>{
    home();selectWitch(hero);start();
    const g=game;
    Object.assign(g,{level:28,t:541,kills:2672,boxes:4,coins:152,cleared:1});
    profile.coins=2202;
    g.team=['glass','thread','spore'].filter(id=>id!==hero).slice(0,2).map(id=>({id,lv:4,link:true,cool:1}));
    showTeam();
    for(const [id,n] of Object.entries({[hero]:6,turret:3,storm:3,coil:1,pierce:3,haste:2,crit:2})){
     for(let i=0;i<n;i++)upgradeSkill(id);
    }
    g.damageBySkill=new Map([[hero,62480],['storm',47356],['turret',29018],['combo',20376]]);
    if(timeout){startBoss(bosses[1]);g.t=g.deadline}else g.hp=0;
    refresh();draw();tick(1/60);
   },{hero,timeout});
   assert.equal(await p.textContent('.overtime .reason'),timeout?'시간 초과':'체력 소진');
   assert.equal(await p.getAttribute('.overtimeScene','data-hero'),hero);
   assert.equal(await p.locator('.overtime').locator('.seal,.wonItem,.clearScene').count(),0);
   const panel=await p.evaluate(()=>{
    const style=getComputedStyle(document.querySelector('.overtimeScene'),'::before');
    if(!style.backgroundImage.includes(img.overtime.src))throw Error('missing defeat background');
    return style.backgroundPosition;
   });
   panels.add(panel);
   if(hero==='gear')await layouts('loss-gear');else await snap('loss-'+hero);
   await tap('.damageStats summary');
   assert.equal(await p.locator('.damageStats li').count(),4);
   await tap('.damageStats summary');
   // Read the reset after the retry handler, before the first combat frame
   // can score an instant hit (e.g. Jieun's focus beam).
   await p.locator('#options .primary').evaluate(b=>{
    window.retryDamage=null;
    b.addEventListener('click',()=>{window.retryDamage=game.damageBySkill.size},{once:true});
   });
   await tap('#options .primary');
   assert.deepEqual(await p.evaluate(()=>[state,game.hero,window.retryDamage,$('overlay').classList.contains('report')]),['play',hero,0,false]);
  }
  assert.equal(panels.size,4);
  await win('gear',0,0,'rubber_boots');
  assert.ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.cleared .seal')).backgroundImage.includes(img.seal.src)
     &&getComputedStyle(document.querySelector('.cleared .clearScene')).backgroundImage.includes(img.districts.src)));
  assert.match(await p.textContent('.wonItem'),/이동 속도 \+4% → \+8%/);
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.cleared .seal')).animationName),'none');
  await layouts('clear');
  assert.match(await p.textContent('.damagePeek'),/개틀링 캐논.*123,210/);
  await tap('.damageStats summary');
  const rows=p.locator('.damageStats li');
  assert.equal(await rows.count(),9);
  assert.equal(await rows.first().getAttribute('data-source'),'gear:haste');
  assert.match(await rows.nth(2).textContent(),/반사 시침/);
  await snap('stats');
  await p.setViewportSize({width:320,height:568});
  await p.locator('.damageStats').scrollIntoViewIfNeeded();await snap('stats-small');
  assert.ok(await p.evaluate(()=>document.querySelector('.damageStats').scrollWidth<=document.querySelector('.popup').clientWidth));
  await tap('.damageStats summary');await p.setViewportSize({width:390,height:844});
  const equipped=()=>p.evaluate(()=>profile.campaign.bag.map(x=>x.who));
  await p.focus('.equipPrize');await p.keyboard.press('Enter');
  assert.deepEqual(await equipped(),['','gear']);
  assert.equal(await p.textContent('.equipPrize'),'되돌리기');
  await tap('.equipPrize');assert.deepEqual(await equipped(),['gear','']);
  await tap('.equipPrize');await tap('#options .primary');
  assert.equal(await p.getAttribute('[data-route="1"]','aria-pressed'),'true');
  await p.reload();await p.waitForSelector('#start:enabled',{timeout:30000});
  assert.deepEqual(await equipped(),['','gear']);
  await p.evaluate(()=>{sound=false});
  await win('glass',1,1,'rubber_boots');
  assert.equal(await p.textContent('.wonItem .lower'),'+8%');
  await snap('lower');await tap('.equipPrize');await tap('.equipPrize');
  assert.deepEqual(await equipped(),['glass','']);
  await win('thread',2,null,'cotton_coat');
  await snap('empty');await tap('.equipPrize');assert.deepEqual(await equipped(),['thread']);
  await tap('.equipPrize');assert.deepEqual(await equipped(),['']);
  await win('spore',3,1,'cotton_coat');await snap('coat');
  assert.doesNotMatch(await p.textContent('.lootInfo small'),/%/);
  await win('gear',4,null,'rubber_boots');
  assert.equal(await p.textContent('#options .primary'),'한 판 더');
  await tap('#options .primary');assert.equal(await p.evaluate(()=>state),'play');
  assert.deepEqual(errors,[]);
  console.log('Draft, evolution, partners, damage ranks, four overtime panels, retry, clear, gear swap/undo, persistence and next district OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
