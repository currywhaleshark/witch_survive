// Exercise the new districts in a clean browser. Pass a URL or build with tools/share.py.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{
   sound=false;profile.dispatched=true;profile.campaign.clears.fill(1);
   window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
   window.encounter=async(route,i,cycle=0)=>{
     home();profile.campaign.route=route;selectWitch('gear');start();state='capture';
     const g=game,s=g.bosses[i];
     Object.assign(g,{cleared:i,t:s.at-5,spawn:1e5,x:0,y:72,mobs:[],guard:0,immune:0});
     check(!g.bossArt,'eager boss sheet');
     market.updateLayout(g,W,H);
     waves(0);refresh();
     check(g.bossWarning===s&&g.bossArt.spec===s,'warning '+s.name);
     await g.bossArt.image.decode();
     check(g.bossArt.image.naturalWidth===1440,'sheet dimensions');
     if(s.sheet==='warden.webp')await g.bossArt.seam.decode();
     g.t=s.at;waves(0);refresh();
     const b=g.boss;
     check(b.spec===s&&g.bossArt.portrait&&$('bossName').textContent===s.name,'HUD '+s.name);
     check(g.deadline===s.at+(i===3?60:90),'deadline');
     check(distance(g,b)>=119,'unsafe entry '+s.name);
     Object.assign(b,{x:0,y:-89,cycle,cool:0});
     g.t+=2;enemyStep(b,1/60);
     check(b.attack===s.attacks[cycle]&&b.wind>0,'missing windup '+s.name);
     $('wave').hidden=true;
   };
   window.steps=n=>{
     const g=game;
     for(let i=0;i<n;i++){
       g.t+=1/60;g.immune-=1/60;
       for(const m of g.mobs)if(m.hp>0)enemyStep(m,1/60);
       hazards(1/60);
     }
   };
  });
  for(const route of [2,3,6,7,8])for(let i=0;i<4;i++){
    await p.evaluate(async({route,i})=>{
      await encounter(route,i);
      const g=game,b=g.boss;
      check(b.strikes.length||b.cast,'no pattern '+b.attack);
      steps(32);check(g.hp===g.maxHP,'hit during windup '+b.attack);
      if(b.attack==='scan')steps(44);
      if(b.attack==='seamLash'){b.hp=b.max*.49;steps(1)}
      refresh();draw();
    },{route,i});
    await p.screenshot({path:'check/boss-zone-'+route+'-'+i+'.png'});
    await p.evaluate(()=>{
      const g=game,b=g.boss;
      steps(120);
      check(g.mobs.every(m=>Number.isFinite(m.x+m.y)),'movement '+b.attack);
      b.hp=0;beatBoss();refresh();draw();
      const hp=g.hp;
      steps(90);
      check(!g.bossArt&&!g.boss&&!g.cans.length&&!g.mobs.some(m=>m.summoned)&&g.hp===hp,'cleanup '+b.attack);
      check(g.drops.at(-1)?.type==='royal','missing reward');
    });
  }
  await p.evaluate(async()=>{
    await encounter(2,0);
    check(game.boss.cast.legs.length===2,'side step');
    await encounter(2,1);
    const [one,two]=game.boss.cast.legs;
    check(Math.abs(Math.cos(one.dir-two.dir))<.001&&game.boss.strikes.every(s=>s.web),'crossed webs');
    await encounter(2,2);steps(84);
    check(game.y>72&&game.hp<game.maxHP,'gust push');
    await encounter(3,0);steps(60);
    check(game.slowUntil>game.t,'ambush chill');
    await encounter(3,2);steps(60);
    check(game.y>72&&game.y<=226,'backflow displacement');
    await encounter(3,3);
    let b=game.boss;b.hp=b.max*.5;steps(2);
    const shards=game.mobs.filter(m=>m.bank);
    check(shards.length===2&&shards[0].y*shards[1].y<0,'one shard per bank');
    const measure=()=>{const hp=b.hp;hit(b,1);return hp-b.hp};
    const before=measure();
    for(const m of shards)hit(m,m.max*2);
    check(b.loose===2&&Math.abs(measure()/before-1.4)<1e-6,'seam vulnerability');
    steps(2);check(game.mobs.filter(m=>m.bank).length===2,'split repeated');
    const hull={x:0,y:0,c:1,s:0,id:0,angle:0};
    await encounter(6,1);game.shops=[hull];steps(46);
    const aimed=game.boss.sight.end;
    check(aimed.y<=-36,'shot crosses hull');
    game.x=90;steps(46);
    check(game.hp===game.maxHP&&game.boss.sight.end===aimed,'aim moved after lock');
    await encounter(6,3);game.shops=[hull];steps(152);
    check(!game.boss.cast.found&&!game.boss.strikes.length,'radar saw through hull');
    await encounter(6,3);game.shops=[];steps(94);
    check(game.boss.cast.found&&game.boss.strikes.length===1&&game.hp===game.maxHP,'radar failed to mark');
    game.x=110;steps(63);
    check(game.hp===game.maxHP,'shell tracked after lock');
    await encounter(7,1);b=game.boss;
    const [out,back]=b.cast.legs;
    check(Math.abs(out.end.y)===260-b.r&&Math.sign(Math.sin(out.dir))!==Math.sign(Math.sin(back.dir)),'rail rebound');
    steps(170);
    check(distance(b,back.end)<.1,'rebound endpoint');
    await encounter(7,3,1);b=game.boss;steps(58);
    const valve=b.cast.valve;
    game.x=valve.x;game.y=valve.y;steps(1);
    check(b.openUntil>game.t&&!b.cast,'valve');
    const open=measure();steps(200);
    check(Math.abs(open/measure()-1.6)<1e-6,'open damage');
    await encounter(7,3,1);b=game.boss;steps(540);
    check(b.strikes.length===1&&game.hp===game.maxHP,'missing pressure warning');
    steps(70);check(game.hp<game.maxHP,'no burst');
    await encounter(8,3);
    check(game.boss.strikes.length===2,'extra early swing');
    game.boss.hp*=.4;game.boss.strikes=[];preparePattern(game.boss);
    check(game.boss.strikes.length===9,'missing enraged gate sweep');
  });
  assert.deepEqual(errors,[]);
  console.log('20 regional fights, sprites, warnings, cover, rebounds, split, pressure, enrage and cleanup OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
