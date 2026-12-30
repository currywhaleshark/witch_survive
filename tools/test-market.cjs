// Run after python tools/share.py, using the same Chrome setup as test.cjs.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL('night-shift.html').href;

(async()=>{
  fs.mkdirSync('check',{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const errors=[];
  async function checkBattleUI(page){
    const result=await page.evaluate(()=>{
      sound=false;start();
      const g=game;
      g.mobs=[];g.hp=60;g.maxHP=120;g.power=1.25;g.upgrade.power=2;
      const m=spawn(0,107);m.hp=m.max=100;
      hit(m,2);hit(m,3);
      g.gear.ring=100;hit(m,4);
      refresh();draw();state='capture';
      const bar=$('playerHealth'),bounds=bar.getBoundingClientRect();
      const fieldBounds=field.getBoundingClientRect();
      const [normal,crit]=g.damageNumbers;
      const checks={
        amounts:Math.abs(normal.amount-7)<.001&&Math.abs(crit.amount-11.2)<.001&&
          Math.abs(100-m.hp-normal.amount-crit.amount)<.001,
        separate:!normal.crit&&crit.crit&&(Math.abs(normal.x-crit.x)>=40||Math.abs(normal.textY-crit.textY)>=25),
        health:$('hp').style.width==='50%'&&bar.getAttribute('aria-valuenow')==='60'&&bar.getAttribute('aria-valuemax')==='120',
        below:Math.abs(bounds.left+bounds.width/2-fieldBounds.left-fieldBounds.width/2)<1&&
          Math.abs(bounds.top-fieldBounds.top-fieldBounds.height*(.46+31/H))<1
      };
      for(let i=0;i<200;i++)market.showDamage(g,spawn(i*2.4,150),3,false);
      checks.normalLimit=g.damageNumbers.length===4;
      for(let i=0;i<30;i++)market.showDamage(g,spawn(i*2.4,150),9,true);
      checks.bounded=g.damageNumbers.length===6&&g.damageNumbers.every(p=>p.crit);
      g.t+=1;draw();checks.expired=g.damageNumbers.length===0;
      return checks;
    });
    for(const [name,ok] of Object.entries(result))assert.ok(ok,name);
  }
  async function checkMechanics(page){
    const sheet=await page.evaluate(()=>{
      const ok=(r,m)=>{if(!r)throw Error(m)};
      const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
      canvas.width=4*216;canvas.height=5*194;
      function frame(i,row){
        draw();
        const x=(W/2-108)*scale,y=(H*HERO_Y-116)*scale;
        if(market.active){
          const bg=$('market'),k=bg.width/field.width;
          c.drawImage(bg,x*k,y*k,216*scale*k,194*scale*k,i*216,row*194,216,194);
        }
        c.drawImage(field,x,y,216*scale,194*scale,i*216,row*194,216,194);
      }
      sound=false;home();selectWitch('gear');start();
      const g=game;
      for(const [k,path] of [null,'haste','pierce'].entries()){
        g.evolved.gear=path;g.upgrade.gear=path?7:1;
        for(let i=0;i<8;i++)for(const range of [1,17,42,142,214]){
          g.mobs=[];g.shots=[];g.parts=[];g.damageNumbers=[];g.cues=[];
          const m=spawn(i*PI/4,range);m.hp=m.max=1000;
          witchFire(m);
          const gun=g.firearm,b=g.shots[(g.shots.length-1)/2];
          ok(g.shots.length===[3,5,9][k],'pellet count');
          ok(distance(b,gun)<.001&&distance(b,g)>20&&b.lift===gun.lift,'muzzle origin');
          ok(Math.abs((m.x-b.x)*b.dy-(m.y-b.y)*b.dx)<.001,'aim');
          for(const s of g.shots){
            const end={x:s.x+s.dx*480*s.life,y:s.y+s.dy*480*s.life};
            ok(Math.abs(distance(end,g)-240.4)<.01,'player-centered range');
          }
          if(range===142&&k<2){
            g.shot=0;g.shots=[];frame(i%4,k*2+Math.floor(i/4));
            witchFire(m);
          }
          for(let j=0;j<32&&m.hp===1000;j++)moveShots(1/60);
          ok(m.hp<1000,'hit at '+range);
          if(path==='pierce')ok(g.shots.some(o=>o.fragment),'shards');
        }
      }
      g.evolved.gear='haste';trackFirearm(g,g.mobs[0],1/60);
      ok(g.firearm.spin>0,'rotor spinning');
      home();selectWitch('glass');start();partners();
      const card=[...$('options').children].find(o=>o.textContent.includes('유진'));
      ok([...$('options').children].every(b=>b.querySelector('img')?.getBoundingClientRect().width>0),'visible partner portraits');
      ok(card.textContent.includes('자폭인형')&&!card.textContent.includes('자동포탑'),'ally card');
      card.click();
      const a=game;
      ok(!a.firearm,'no player gun when allied');
      a.mobs=[];support(.15);ok(!a.doll,'wait for target');
      const near=spawn(0,165),second=spawn(.2,160),far=spawn(PI,170);
      for(const m of a.mobs)m.hp=m.max=100;
      support(.2);
      ok(a.doll?.target===near&&!a.guns.length,'cluster, no free turret');
      machinery(.17);near.hp=0;machinery(.1);
      ok(a.doll?.target===second,'retarget');
      for(const [i,path] of [null,'speed','pull'].entries()){
        a.evolved.mine=path;a.face=i%2?PI:0;castSkill('mine',1);
        Object.assign(a.mines.at(-1),{x:-65+i*62,y:-69,life:4-i*1.9});
      }
      for(let i=0;i<4;i++){machinery(.046);frame(i,4)}
      for(let j=0;j<100;j++)machinery(1/60);
      ok(!a.doll&&second.hp===87&&far.hp===100&&a.hp===a.maxHP,'one blast, enemies only');
      for(let i=1;i<4;i++)upgradeSkill('ally-gear');
      a.team[0].cool=0;a.mobs=[far];a.shops=[{x:-88,y:0,c:1,s:0,angle:0}];
      support(.1);
      for(let i=0;i<180&&a.doll;i++){
        machinery(1/60);
        if(a.doll)ok(!market.resolve(a.shops,{...a.doll}),'clear counter');
      }
      ok(far.hp===72&&!a.doll,'level 4 doll went around counter');
      a.t=90;waves(1/60);upgradeSkill('turret');castSkill('turret',1);
      a.team[0].cool=0;support(.1);machinery(.01);
      ok(a.doll&&a.guns.length===1&&a.marks.length===6,'independent turret, ally and barrage');
      start();ok(!game.doll&&!game.guns.length&&!game.marks.length,'reset');
      state='capture';return canvas.toDataURL();
    });
    const name=await page.evaluate(()=>market.active?'3d':'flat');
    fs.writeFileSync('check/mechanics-'+name+'.png',Buffer.from(sheet.split(',')[1],'base64'));
  }
  async function open(width,height,webgl=true){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external asset '+r.url())});
    await page.addInitScript(enabled=>{
      let seed=1234;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      if(enabled)return;
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(id,...args){
        return id==='webgl2'?null:original.call(this,id,...args);
      };
    },webgl);
    await page.goto(url);
    await page.waitForSelector('#start:enabled',{timeout:12000});
    assert.equal(await page.evaluate(()=>market.active),webgl);
    assert.equal(await page.locator('#views,#opening').count(),0);
    assert.equal(await page.locator('#roster button').count(),4);
    return page;
  }
  try{
    const page=await open(390,844);
    // Check every facing and animation cell, including the non-WebGL models.
    const badFrames=await page.evaluate(()=>{
      const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true}),bad=[];
      for(const [name,cols,rows,size] of [['hero',9,8,192],['jieun',9,8,168],['minji',9,8,168],
        ['sujin',9,8,168],['minjicut',28,8,144],['turret',1,8,128],['mechanics',16,4,96]]){
        const sheet=img[name];
        if(sheet.width!==cols*size||sheet.height!==rows*size){bad.push(name+' dimensions');continue}
        canvas.width=canvas.height=size;
        for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
          c.clearRect(0,0,size,size);
          c.drawImage(sheet,-x*size,-y*size);
          const pixels=c.getImageData(0,0,size,size).data;
          let solid=0,edge=false;
          for(let i=0;i<size*size;i++)if(pixels[4*i+3]>=128){
            solid++;
            if(i<size||i>=size*(size-1)||i%size===0||i%size===size-1)edge=true;
          }
          if(edge||solid<40)bad.push([name,x,y,solid,edge]);
        }
      }
      return bad;
    });
    assert.deepEqual(badFrames,[],'empty or clipped sprites');
    const snap=name=>page.screenshot({path:'check/market-'+name+'.png'});
    const scenes=['gear','glass','thread','spore'];
    for(const id of scenes){
      const result=await page.evaluate(id=>{
        sound=false;home();selectWitch(id);start();
        const g=game;
        const initial=[g.hero,g.upgrade[id],g.weapons.length,g.passives.length];
        // Showcase loadouts live only in this screenshot fixture.
        const extra={gear:['turret','artillery'],glass:['storm','lens'],thread:['shear','needle'],spore:['snare','flask']};
        for(const skill of [id,...extra[id]])upgradeSkill(skill);
        g.need=1000;g.level=8;g.t=1.5;
        for(let i=0;i<(id==='gear'?43:id==='thread'?10:8);i++)tick(1/60);
        draw();state='capture';
        return initial;
      },id);
      assert.deepEqual(result,[id,1,1,0]);
      await page.screenshot({path:'check/fx-'+id+'.png',clip:{x:0,y:188,width:390,height:402}});
    }
    await page.evaluate(()=>home());
    await page.tap('#pick-glass');
    await page.tap('#start');await page.tap('#dispatch');
    await page.evaluate(()=>{game.need=1000});
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    await touch('touchStart',145,550);await touch('touchMove',210,550);
    await page.waitForFunction(()=>game.x>10,null,{timeout:10000});
    await touch('touchEnd');
    assert.equal(await page.evaluate(()=>market.active&&state==='play'),true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>state),'pause');
    await page.setViewportSize({width:320,height:568});
    await page.tap('#options button:first-child');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>game.y< -5);
    await page.keyboard.up('w');
    await snap('short');
    await page.evaluate(()=>{
      game.xp=game.need;tick(1/60);draw();
    });
    assert.equal(await page.locator('.card').count(),3);
    await page.tap('#options button:first-child');
    assert.equal(await page.evaluate(()=>game.team.length),1);
    await page.evaluate(()=>{
      game.t=180;waves(.01);
    });
    await page.tap('#options button:first-child');
    assert.equal(await page.evaluate(()=>game.team.length),2);
    await page.evaluate(()=>{
      game.x=-1200;game.y=930;game.t=bosses[0].at;
      startBoss(bosses[0]);refresh();draw();
    });
    await snap('boss');
    assert.equal(await page.evaluate(()=>state==='play'&&$('overlay').hidden&&!$('bossBar').hidden),true);
    const clear=await page.evaluate(()=>{
      const boss=$('bossBar').getBoundingClientRect();
      return boss.bottom<=innerHeight&&boss.top>innerHeight*.6;
    });
    assert.equal(clear,true);
    await page.evaluate(()=>{bankCoins(5)});
    assert.equal(await page.evaluate(()=>localStorage.getItem('nightShift.engraving.v1')),null);
    assert.ok(await page.evaluate(()=>localStorage.getItem('nightMarket.engraving.v1')));
    const collisions=await page.evaluate(()=>{
      start();
      const g=game,s=g.shops.find(o=>o.x>0&&o.x<200&&o.y>0&&o.y<300);
      g.mobs=[];g.spawn=g.fire=100;
      const place=(o,x,y)=>Object.assign(o,{x:s.x+x*s.c+y*s.s,y:s.y+y*s.c-x*s.s});
      const depth=o=>(o.x-s.x)*s.s+(o.y-s.y)*s.c;
      place(g,0,-90);
      stick={dx:s.s*32,dy:s.c*32,x:0,y:0};state='play';
      const step=n=>{for(let i=0;i<n;i++)tick(1/60)};
      step(40);
      const front=depth(g);
      stick=null;
      const shot=place({dx:s.s,dy:s.c,life:.48,hits:[]},0,-85);
      g.shots.push(shot);step(20);
      const projectile=depth(shot);
      const hound=place(spawn(0,0,'hound'),0,135);
      Object.assign(hound,{lock:-Math.PI/2-s.angle,attack:'rush',length:300,aimX:g.x,aimY:g.y});
      market.limitRush(g.shops,hound);hound.dash=hound.length/HOUND_SPEED;
      step(15);
      state='capture';draw();
      return [front,projectile,depth(hound),hound.length];
    });
    assert.deepEqual(collisions.map(Math.round),[-46,75,52,83]);
    await snap('behind');
    await page.evaluate(()=>{
      game.cues=[];
      hurt(10,game.mobs[0]);
      for(const type of ['heart','magnet','coin','elite'])game.drops.push({type,value:1,x:game.x,y:game.y});
      game.stars.push({x:game.x,y:game.y,age:0,value:1});
      pickups();state='play';tick(1/60);draw();state='capture';
    });
    assert.deepEqual(await page.evaluate(()=>game.cues.map(p=>p.kind).sort()),['coin','elite','heart','hurt','magnet','xp']);
    assert.ok(await page.evaluate(()=>{
      for(let j=0;j<200;j++)market.cue(game,'hit');
      const n=game.cues.length;game.t+=2;draw();
      return n<=48&&game.cues.length===0;
    }));
    const stored=await page.evaluate(()=>profile.coins);
    await page.reload();await page.waitForSelector('#start:enabled');
    assert.equal(await page.evaluate(()=>profile.coins),stored);
    await checkBattleUI(page);
    await checkMechanics(page);
    await page.close();
    const fallback=await open(360,640,false);
    await fallback.keyboard.press('Enter');await fallback.keyboard.press('Enter');
    await fallback.waitForFunction(()=>state==='play'&&game.t>0);
    assert.ok(await fallback.evaluate(()=>game.shops.length>0&&$('market').hidden));
    await checkBattleUI(fallback);
    await checkMechanics(fallback);
    await fallback.close();
    assert.deepEqual(errors,[]);
    const board=await browser.newPage({viewport:{width:804,height:900}});
    const names=['유진 · 기계장치','지은 · 유리','민지 · 재봉','수진 · 약초'];
    await board.setContent('<body style="display:grid;grid-template-columns:390px 390px;gap:8px;margin:8px;background:#071425;color:#ffe7af;font:bold 16px/36px Malgun Gothic,sans-serif;text-align:center">'+
      scenes.map((id,i)=>'<div>'+names[i]+'<img style="display:block" src="data:image/png;base64,'+
        fs.readFileSync('check/fx-'+id+'.png','base64')+'"></div>').join(''));
    await board.screenshot({path:'check/market-effects.png'});
    console.log('Firearms, range, doll, turret, barrage, barrels, four loadouts, damage, FX, HP bar, offline assets, drag, keyboard, pause, resize, collisions, level, boss HUD, saves, WebGL fallback OK');
  }catch(e){console.error(errors);throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
