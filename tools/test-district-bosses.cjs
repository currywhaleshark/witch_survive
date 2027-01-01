// Build with tools/share.py first. Exercise the same encounter schedule as live play.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href);
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{
   sound=false;profile.dispatched=true;
   profile.campaign.clears.fill(1);
   window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
   const all=districtBosses.flat();
   check(districtBosses.length===districts.length&&all.length===40,'district count');
   for(const key of ['name','sheet'])check(new Set(all.map(s=>s[key])).size===40,key);
   check(new Set(districtBosses.slice(1).flat().map(s=>s.attacks[0])).size===36,'signature attacks');
   return document.fonts.ready;
  });
  for(const route of [1,4,5,9,0]){
   await p.evaluate(async route=>{
    home();profile.campaign.route=route;selectWitch('gear');start();state='capture';
    const g=game;
    check(g.bosses===districtBosses[route],'wrong lineup');
    g.spawn=1e5;g.shops=[];g.mobs=[];g.guard=0;
    g.team=['glass','thread'].map(id=>({id,lv:1,cool:1,volleys:0}));
    showTeam();market.set3D(route%2===0);market.reduceMotion=route===3;
    check(!g.bossArt,'boss fetched at dispatch');
   },route);
   for(let i=0;i<4;i++){
    await p.evaluate(async i=>{
     const g=game,s=g.bosses[i];
     g.drops=[];
     check(s.at===bosses[i].at&&s.hp===bosses[i].hp,'schedule');
     g.t=s.at-5;waves(1/60);refresh();
     check(g.bossWarning===s&&$('bossAlert').textContent.includes('최종')===(i===3),'warning');
     check(g.bossArt.spec===s,'wrong boss sheet');
     await g.bossArt.image.decode();
     g.t=s.at;waves(1/60);refresh();draw();
     const b=g.boss;
     const expected=i===3?Math.round(12200*g.district.hp*g.district.finalBossScale):Math.round(s.hp*g.district.hp);
     check(b?.spec===s&&b.hp===expected&&b.max===expected,'spawn '+s.name);
     check($('bossName').textContent===s.name&&$('bossPortrait').contains(g.bossArt.portrait),'vitals');
     check(g.deadline===s.at+(i===3?60:90),'deadline');
     g.t+=2;g.x=g.y=0;g.immune=0;
     Object.assign(b,{cool:0,x:0,y:-145});
     enemyStep(b,1/60);
     check(b.attack===s.attacks[0]&&b.wind>0,'windup '+s.name);
     g.t+=.63;enemyStep(b,.63);hazards(.63);
     check(g.hp===g.maxHP,'early damage');
     $('wave').hidden=true;refresh();draw();
    },i);
    if(route)await p.screenshot({path:'check/boss-zone-'+route+'-'+i+'.png'});
    await p.evaluate(i=>{
     const g=game,b=g.boss,s=b.spec;
     if(g.route){
       const marks=b.strikes;
       check(marks.length&&marks.every(p=>p.at>g.t),'missing warnings '+s.name);
       const first=marks.find(p=>p.at===Math.min(...marks.map(p=>p.at)));
       // Advance the caster first to isolate the strike from contact damage.
       g.t=first.at;enemyStep(b,b.wind);
       // Move onto a marked point. A line uses its midpoint, a ring its band.
       g.x=first.end?(first.x+first.end.x)/2:first.x+(first.r+first.inner)/2;
       g.y=first.end?(first.y+first.end.y)/2:first.y;
       hazards(1/60);
       check(Math.abs(g.maxHP-g.hp-ENEMY_DAMAGE.boss.ranged*g.district.damage)<.001,'impact '+s.name+' damage '+(g.maxHP-g.hp));
       const hp=g.hp;g.immune=0;hazards(1/60);
       check(hp===g.hp,'repeated impact');
       if(b.attack==='crosswalk'){
         // The top lane has already hit. The middle and lower lanes are still hazardous.
         g.t=first.at+.55;hazards(1/60);
         check(g.hp===hp,'standing in the same line hits twice');
         g.y=0;hazards(1/60);
         check(g.hp<hp,'late entry missed');
         g.immune=0;g.hp=hp;g.y=102;g.t=first.at+.9;hazards(1/60);
         check(g.hp===hp&&!marks.length,'line remained harmful after expiry');
       }
       if(b.attack==='saw'){
         g.x=b.x;g.y=b.y;g.t=first.at+.54;hazards(1/60);
         g.x+=170;g.t+=.1;hazards(1/60);
         check(g.hp===hp,'shock wave lingered');
       }
       g.x=570;g.y=420;
       for(let n=0;n<135;n++){g.t+=1/60;hazards(1/60)}
       check(g.hp===hp&&!marks.length,'out of range or expired '+s.name);
       g.hp=g.maxHP;g.x=g.y=0;
       // Force each remaining move, including the enraged version of the first.
       for(let cycle=1;cycle<=s.attacks.length;cycle++){
         Object.assign(b,{cycle,wind:0,dash:0,recover:0,cool:0,x:0,y:-150,hp:b.max*.4});
         g.cans=[];g.bombs=[];b.strikes=[];b.follow=null;
         enemyStep(b,1/60);
         check(b.strikes.length||b.rays.length||b.targets.length||b.attack==='rush','empty '+b.attack);
         g.t+=b.wind;enemyStep(b,b.wind);draw();
         check(b.dash>0||b.strikes.length||g.cans.length||g.bombs.length,'no effect '+b.attack);
       }
       if(s.attacks[0]==='saw'){
         g.x=b.x;g.y=b.y;hazards(1/60);
         check(g.hp===g.maxHP,'safe center');
       }
       if(b.attack==='pendulum'){
         const last=b.strikes.at(-1);
         g.x=500;g.y=500;g.t=last.at;hazards(1/60);
         b.attack='orbit';preparePattern(b);
         check(b.strikes.includes(last),'next attack erased the final sweep');
         g.x=(last.x+last.end.x)/2;g.y=(last.y+last.end.y)/2;
         g.t=last.at+.85;hazards(1/60);
         check(g.hp<g.maxHP,'final sweep expired early');
         g.hp=g.maxHP;
       }
     }
     b.hp=0;beatBoss();refresh();draw();
     check(!g.bossArt&&!$('bossPortrait').querySelector('canvas'),'old boss art');
     const box=g.drops.at(-1);
     check(!g.boss&&!g.bombs.length&&!g.cans.length&&box.type==='royal'&&box.final===(i===3),'reward');
     g.t+=2.1;g.immune=0;hazards(1/60);
     check(g.hp===g.maxHP&&!!g.victory===(i===3),'lingering strike or early victory');
    },i);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('40 boss specs, 36 unique regional signatures, original district strikes, lingering lines, safe zones, enrage, rewards and cleanup OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
