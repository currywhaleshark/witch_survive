// Exercise the standalone file or Pages with an isolated save.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(async()=>{sound=false;await document.fonts.ready});
  await p.tap('#inscribe');
  assert.match(await p.textContent('#speech'),/작은 마녀님/);
  await p.tap('.emptyBag button');
  assert.ok(await p.isVisible('[data-kind=piece][aria-pressed=true]'));
  await p.evaluate(()=>{
   profile.coins=123456;
   for(const id in namePieces)profile.campaign.stock[id]=1;
   profile.campaign.stock.pi=2;
   saveProfile();drawDesk('piece',['pi']);
  });
  await p.tap('.drawStage button');
  assert.ok(await p.isVisible('.fromDraw [data-crystal=pi]'));
  const saved=()=>p.evaluate(()=>localStorage.getItem(SAVE_KEY));
  const before=await saved();
  for(const id of ['glass','spore','gear','thread']){
   await p.tap('#desk .crew [data-witch='+id+']');
   assert.equal(await p.locator('.skillRail button').count(),13);
   assert.equal(await p.locator('#pieceSkill option').count(),13);
   assert.equal(await p.inputValue('#pieceSkill'),id);
   assert.equal(await p.getAttribute('.skillRail [aria-pressed=true]','data-skill'),id);
  }
  await p.tap('[data-skill=rend]');
  assert.equal(await p.inputValue('#pieceSkill'),'rend');
  assert.equal(await p.textContent('.tuneSkill b'),'천 가르기');
  await p.selectOption('#pieceSkill','thread');
  assert.equal(await p.getAttribute('.skillRail [aria-pressed=true]','data-skill'),'thread');
  assert.equal(await saved(),before);
  const picker='[data-crystal=pi] + .matchingSkill';
  assert.ok(await p.isDisabled('[data-crystal=pi]'));
  assert.equal(await p.locator(picker+' option:enabled').count(),8);
  await p.selectOption(picker,'glass');
  assert.equal(await p.inputValue('#pieceSkill'),'glass');
  assert.equal(await p.getAttribute('#desk .crew [aria-pressed=true]','data-witch'),'glass');
  assert.equal(await saved(),before);
  await p.tap('[data-crystal=pi]');
  assert.match(await p.textContent('.tunedPiece'),/탄수 \+3/);
  assert.ok(await p.isDisabled('[data-crystal=pi]'));
  assert.equal(await p.getAttribute('[data-skill=glass]','data-piece'),'2');
  await p.tap('[data-crystal=sol]');
  assert.match(await p.textContent('#speech'),/가방/);
  assert.deepEqual(await p.evaluate(()=>[profile.campaign.sockets.glass,profile.campaign.stock.pi]),['sol',2]);
  await p.tap('#unsocket');
  assert.equal(await p.getAttribute('[data-skill=glass]','data-piece'),null);
  assert.equal(await p.evaluate(()=>profile.campaign.stock.sol),1);
  await p.selectOption('#pieceSkill','mine');
  assert.ok(await p.isDisabled('[data-crystal=ka]'));
  assert.equal(await p.locator('[data-crystal=ka] + select option:enabled').count(),5);
  await p.selectOption('[data-crystal=ka] + select','needle');
  assert.equal(await p.getAttribute('.skillRail [aria-pressed=true]','data-skill'),'needle');
  await p.tap('[data-crystal=ka]');
  await p.tap('#desk .crew [data-witch=spore]');
  await p.focus('[data-skill=needle]');await p.keyboard.press('Enter');
  assert.match(await p.textContent('.tunedPiece'),/관통 \+3/);
  await p.tap('[data-crystal=a]');
  await p.reload();await p.waitForSelector('#start:enabled');await p.tap('#inscribe');
  await p.tap('[data-skill=needle]');
  assert.deepEqual(await p.evaluate(()=>[profile.coins,profile.campaign.sockets,profile.campaign.stock.a,profile.campaign.stock.ka]),
   [123456,{needle:'a'},0,1]);
  assert.equal(await p.textContent('.tunedPiece small'),'재사용 시간 −21%');

  const sizes=[[320,568],[345,600],[360,640],[375,667],[390,844],[430,932],
   [550,320],[568,320],[667,375],[844,390],[1366,768],[1280,900]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const missed=await p.evaluate(()=>{
    const bad=[],rect=k=>document.querySelector(k).getBoundingClientRect();
    for(const key of ['needle','mine','empty']){
     for(const id of Object.keys(namePieces))profile.campaign.stock[id]=key==='empty'?0:1;
     resonance(key==='empty'?selected:key,key==='mine'?'pi':null);
     const list=document.querySelector('.pieceBag .lootList');
     const bounds=rect('#officeScroll');
     if($('officeScroll').scrollWidth!==$('officeScroll').clientWidth)bad.push(key+' horizontal scroll');
     for(const el of document.querySelectorAll('.skillRail button,#pieceSkill')){
      const cell=el.getBoundingClientRect();
      if(cell.left<bounds.left+8||cell.right>bounds.right-8)bad.push(key+' edge '+el.dataset.skill);
     }
     for(const box of [$('officeScroll'),...document.querySelectorAll('.tunedPiece,.tuneSkill,.slot[data-skill]')]){
      if(box.scrollHeight>box.clientHeight+1||box.scrollWidth>box.clientWidth+1)bad.push(key+' '+box.className);
     }
     if(list.clientHeight<44||list.scrollWidth>list.clientWidth+1||rect('#speech').bottom>rect('#staff').bottom||
        rect('#officeTitle').right>rect('#balance').left)bad.push(key+' bounds');
     for(const b of document.querySelectorAll('#desk button:not(.lootRow),#pieceSkill,.fromDraw select')){
      if(!b.getClientRects().length)continue;
      const {x,y,width,height}=b.getBoundingClientRect();
      if(width<43.9||height<43.9||!b.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push(key+' '+(b.id||b.className));
     }
    }
    return bad;
   });
   assert.deepEqual(missed,[],width+' x '+height+' '+missed.join(', '));
  }
  assert.deepEqual(errors,[]);
  console.log('Resonance: witches, skill grid, named picker, compatibility, draw link, swap, removal, shared sockets, save and '+sizes.length+' sizes OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
