// Run against the standalone build. All saves are in an isolated browser context.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  fs.mkdirSync('check',{recursive:true});
  const snap=key=>p.screenshot({path:'check/campaign-'+key+'.png',animations:'disabled'});
  const tap=selector=>p.locator(selector).first().tap();
  async function reload(){
   await p.reload();await p.waitForSelector('#start:enabled');await p.evaluate(()=>{sound=false});
  }
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href);
  await p.evaluate(()=>localStorage.setItem(SAVE_KEY,JSON.stringify({coins:500,power:3,life:1})));
  await reload();
  assert.deepEqual(await p.evaluate(()=>[profile.coins,profile.power,profile.life,unlocked(),profile.campaign.bag.length]),[500,3,1,0,0]);
  await tap('#start');await snap('small');
  assert.ok(await p.evaluate(()=>$('dispatch').getBoundingClientRect().bottom<=$('counters').getBoundingClientRect().top));
  await tap('[data-route="1"]');assert.ok(await p.isDisabled('#dispatch'));
  await tap('[data-staff=porta]');await tap('[data-roll="5"]');
  assert.deepEqual(await p.evaluate(()=>[profile.coins,profile.campaign.bag.length]),[200,5]);
  await tap('[data-kind=piece]');await tap('[data-roll="5"]');
  assert.ok(await p.isDisabled('[data-roll="1"]'));
  await reload();
  assert.deepEqual(await p.evaluate(()=>[profile.coins,profile.campaign.bag.length,Object.values(profile.campaign.stock).reduce((x,y)=>x+y)]),[0,5,5]);
  await p.evaluate(()=>{
   readCampaign();const c=profile.campaign;
   for(const [base,rank] of [['glass_orb',0],['rubber_boots',0],['cotton_coat',1],['bp_shotgun',0],
     ['rubber_boots',0],['cotton_gloves',0],['cotton_coat',0],['amber_bead',0]]){
     c.bag.push({uid:c.next++,base,rank,lv:1,who:''});
   }
   for(const k in namePieces)c.stock[k]=1;
   saveProfile();
  });
  await tap('#workshop');await tap('[data-item="1"]');await tap('#wear');
  await tap('#desk .crew button:nth-child(2)');await tap('[data-item="2"]');await tap('#wear');
  await tap('[data-item="4"]');assert.ok(await p.isDisabled('#wear'));
  await tap('#desk .crew button:first-child');await tap('[data-slot=medium]');await tap('#temper');
  assert.equal(await p.locator('[data-item="1"],[data-item="2"],[data-item="3"]').count(),0);
  await tap('[data-item="5"]');await snap('feed');await tap('#feed');
  for(const uid of [6,7,8]){await tap('#temper');await tap('[data-item="'+uid+'"]');await tap('#feed')}
  assert.equal(await p.textContent('#temper'),'무료 승급');await tap('#temper');
  await reload();
  assert.deepEqual(await p.evaluate(()=>[profile.campaign.bag.length,profile.campaign.bag[0].lv,profile.campaign.bag[0].rank,
    equipment('gear').medium,equipment('glass').medium,equipment('glass').shoes]),[4,1,1,16,0,3]);
  await tap('#inscribe');await tap('[data-crystal=pi]');await tap('[data-crystal=sol]');
  assert.deepEqual(await p.evaluate(()=>[profile.campaign.sockets.gear,profile.campaign.stock.pi,profile.campaign.stock.sol]),['sol',1,0]);
  await tap('#unsocket');await tap('[data-crystal=pi]');
  await p.selectOption('#pieceSkill','mine');
  assert.ok(await p.isDisabled('[data-crystal=ka]'));await tap('[data-crystal=u]');
  await reload();await tap('#start');await tap('#dispatch');
  await p.evaluate(()=>{
   const ok=(v,m)=>{if(!v)throw Error(m)};
   const g=game;g.shots=[];witchFire({x:140,y:0});
   ok(g.shots.length===6&&g.maxHP===112&&Math.abs(g.power-1.46)<1e-8,'gear and fragment in combat');
   castSkill('mine',1);ok(Math.abs(g.mines.at(-1).r-69*1.42)<.01,'only mine area');
   ok(g.mods.gear.area===1&&g.mods.glass.count===0,'isolation');
   g.evolved.gear='haste';g.shots=[];witchFire({x:140,y:0});ok(g.shots.length===8,'keep on evolution');
   finish(false);ok(!unlocked()&&profile.campaign.bag.length===4,'no rewards for defeat');
   for(const id of Object.keys(namePieces))ok(pieceEffect(id).value>0,'definition '+id);
   const c=profile.campaign;
   ok(!recruit('gear',1).length&&profile.coins===0,'no overdraft');
   ok(!improve(c.bag[0],c.bag[1])&&!improve(c.bag[0],c.bag[0]),'invalid materials');
   ok(!wear(c.bag[0],'glass'),'no theft');
   const item={uid:c.next++,base:'cotton_coat',rank:3,lv:5,who:''};c.bag.push(item);
   ok(!improve(item)&&!improve(item,c.bag[2]),'cap');
   state='end';
  });
  await p.setViewportSize({width:390,height:844});
  for(let i=0;i<10;i++){
   if(!i)await p.evaluate(()=>briefing());
   await tap('[data-route="'+i+'"]');
   if(i===9)await snap('tower');
   await tap('#dispatch');
   await p.evaluate(i=>{
     const ok=(v,m)=>{if(!v)throw Error(m)};
     const g=game,d=districts[i],c=profile.campaign;
     ok(g.route===i&&unlocked()===i,'unlocked');
     g.t=34;g.mobs=[];patrolWave(g);ok(g.mobs.length===(d.squad?.length||0),'wave '+i);
     g.immune=0;g.hp=100;hurt(10);ok(Math.abs(g.hp-100+10*d.damage)<.001,'damage '+i);
     const n=c.bag.length;
     for(const spec of g.bosses){
       g.t=spec.at;startBoss(spec);
       const scale=spec===g.bosses.at(-1)?d.finalBossScale:1;
       ok(g.boss.hp===Math.round(spec.hp*d.hp*scale),'boss hp');
       g.boss.hp=0;beatBoss();
     }
     ok(state==='play'&&c.bag.length===n+1&&g.prize.rank>=d.min,'prize saved on defeat');
     for(let f=0;f<299;f++)tick(1/60);
     ok(state==='play'&&!g.victory.collected,'five seconds to reach the final chest');
     tick(1/60);
     ok(g.won&&state==='end'&&!g.boxes&&g.coins===d.coins,'unopened chests stay unclaimed');
     clearDistrict(g);ok(c.clears[i]===1&&c.bag.length===n+1,'no duplicate');
   },i);
   if(i===0)await snap('clear');
   if(i<9)await tap('#options button:first-child');
  }
  await reload();assert.deepEqual(await p.evaluate(()=>[unlocked(),profile.campaign.route,profile.campaign.bag.length]),[9,9,15]);
  assert.deepEqual(errors,[]);
  console.log('Legacy save, both draws, locks, independent gear, feeding, promotion, sockets, evolution, ten districts, repeat guard and persistence OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
