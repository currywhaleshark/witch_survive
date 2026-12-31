// Pass the practice build or the normal game's ?lab URL. Use an isolated save.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const p=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true});
   const dir='check/skill-lab';
   fs.mkdirSync(dir,{recursive:true});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
   p.on('requestfailed',r=>errors.push(r.url().slice(0,120)));
   p.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url().slice(0,100))});
   await p.addInitScript(()=>{
     localStorage.setItem('nightMarket.engraving.v1',JSON.stringify({coins:8123,power:5,campaign:{route:2,clears:[1,1,1,0,0]}}));
     localStorage.setItem('nightMarketBest','1042');
     window.beforeLab=JSON.stringify(localStorage);
   });
   const snap=async name=>p.screenshot({path:dir+'/'+name+'.png'});
   await p.goto(process.argv[2]||pathToFileURL('skill-lab.html').href,{timeout:60000});
   await p.waitForSelector('#labCurrent b');
   await p.evaluate(()=>document.fonts.ready);
   assert.deepEqual(await p.evaluate(()=>[profile.coins,game.power,game.route]),[0,1,0]);
   await snap('ready');
   await p.keyboard.down('ArrowRight');
   await p.waitForFunction(()=>game.x>14);
   await p.keyboard.up('ArrowRight');
   await p.keyboard.press('2');
   await p.waitForFunction(()=>game.evolved.gear==='pierce'&&game.damageBySkill.size);
   await p.keyboard.press('3');
   await p.waitForFunction(()=>game.evolved.gear==='haste'&&game.damageBySkill.size);
   await p.keyboard.press('Space');
   const stopped=await p.evaluate(()=>game.t);
   await p.waitForTimeout(180);
   assert.equal(await p.evaluate(()=>game.t),stopped);
   await p.click('#labResume');
   await p.keyboard.press('r');
   assert.ok(await p.evaluate(()=>game.x===0&&game.evolved.gear==='haste'));
   await p.click('#labLevels-2');
   assert.ok(await p.evaluate(()=>game.upgrade.gear===2&&!game.evolved.gear));
   await p.click('#labTargets-single');
   await p.selectOption('#labPassive','power');await p.selectOption('#labRank','5');
   assert.ok(await p.evaluate(()=>game.mobs.length===1&&game.upgrade.power===5&&attackDamage(10)===13));
   await p.selectOption('#labPassive','pull');
   await p.waitForFunction(()=>game.stars.length&&game.xp>0&&state==='play');
   await p.click('#labTargets-crowd');await p.click('#labSpeed');
   assert.ok(await p.evaluate(()=>game.speedFactor===2&&game.mobs.length>20));
   await p.click('#labSpeed');await p.click('#labSpeed');
   await p.selectOption('#labPassive','');await p.click('#labTargets-group');await p.click('#labLevels-7');
   // Invoke the same controls for the full roster, advancing the existing fixed
   // step between selections. Never inject a skill, a target or a damage total.
   const counts=await p.evaluate(()=>{
     const check=(ok,msg)=>{if(!ok)throw Error(msg)};
     const click=id=>document.getElementById(id).click();
     const advance=n=>{for(let i=0;i<n;i++)tick(1/60);draw()};
     let weapons=0,forms=0;
     for(const category of ['innate','common','survival','ally','pair']){
       click('labTabs-'+category);
       const entries=Array.from($('labLibrary').children,b=>b.id);
       for(const button of entries){
         click(button);
         const key=button.split('-')[1];
         const weapon=category==='innate'||category==='common';
         if(weapon)weapons++;
         const choices=weapon?[null,...Object.keys(weaponBook[key][4])]:category==='ally'?[null,'link']:[null];
         for(const [i,path] of choices.entries()){
           if(i)click('labForms-'+i);
           const g=game,label=category+' '+key+' '+path;
           check(g.t===0&&g.kills===0&&g.damageBySkill.size===0&&g.stars.length===0,'reset '+label);
           check(g.mobs.length===12,'initial group '+label);
           if(weapon){
             forms++;
             check(g.upgrade[key]===WEAPON_MAX&&g.weapons.join()===key&&(g.evolved[key]||null)===path,label);
             check(!weaponOwner[key]||g.hero===weaponOwner[key],'owner '+label);
           }
           advance(category==='ally'?245:146);
           check(state==='play'&&g.hp>0&&!g.stars.length&&!g.drops.length&&!g.boss,'practice '+label);
           if(category==='survival'){
             check(g.survival.readyAt>g.t&&g.damageBySkill.size===0&&g.upgrade.survival===5,label);
           }else{
             const expected=weapon?weaponSource(key):category==='pair'?'combo':'ally:'+key;
             check(g.damageBySkill.get(expected)>0,'no hits '+label+' '+[...g.damageBySkill.keys()]);
             if(weapon)check(g.damageBySkill.size===1,'leaked weapon '+label);
             if(category==='ally')check(g.team[0].link===!!i,label);
           }
         }
       }
     }
     return [weapons,forms];
   });
   assert.deepEqual(counts,[19,57]);
   await p.setViewportSize({width:390,height:844});
   await p.tap('#labOpen');await p.tap('#labTabs-common');await p.tap('#labLibrary-storm');
   await p.tap('#labForms-2');
   assert.equal(await p.evaluate(()=>game.t),0);
   await snap('picker');await p.tap('#labClose');
   await p.waitForFunction(()=>game.stormBlades.length&&game.damageBySkill.size);
   await snap('playing');
   await p.tap('#labQuick-0');
   await p.waitForFunction(()=>game.stormRadius>0&&game.stormBlades.length===0);
   for(const [width,height] of [[320,568],[568,320],[1024,600],[1280,720]]){
     await p.setViewportSize({width,height});
     if(width<800)await p.tap('#labOpen');
     assert.ok(await p.evaluate(()=>$('labScroll').scrollWidth<=$('labScroll').clientWidth+1),'overflow '+width);
     if(width<800)await p.tap('#labClose');
   }
   await p.click('#labTabs-survival');await p.click('#labLibrary-spore');
   await p.waitForFunction(()=>!!game.survival.censer&&$('labDps').textContent.includes('장판'));
   await snap('censer');
   assert.ok(await p.evaluate(()=>JSON.stringify(localStorage)===window.beforeLab),'storage changed');
   assert.deepEqual(errors,[]);
   console.log('19 weapons, 38 evolutions, survival, allies, combos, targets, input, mobile and isolated save OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
