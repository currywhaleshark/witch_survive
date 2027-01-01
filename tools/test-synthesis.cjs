// Exercise Ella's dialog with an isolated save on the web or standalone build.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
  p.on('requestfailed',r=>errors.push(r.url().slice(0,100)));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(async()=>{
   sound=false;await document.fonts.ready;
   const c=profile.campaign;
   Object.assign(c.stock,{ro:2,bel:2,kr:5,pi:10});
   c.sockets.gear='ro';
   c.draws.kind='piece';c.draws.piece=['bel'];
   saveProfile();
  });
  const tap=s=>p.tap(s),value=s=>p.textContent(s),disabled=s=>p.isDisabled(s);
  const snapshot=()=>p.evaluate(()=>localStorage.getItem(SAVE_KEY));
  const plus=id=>'[data-material='+id+'] button:last-child';
  const before=await snapshot();
  await tap('#inscribe');await tap('#openSynthesis');
  assert.equal(await p.getAttribute('#synthesisRanks [aria-pressed=true]','data-rank'),'1');
  await tap('#synthesisRanks [data-rank="0"]');
  assert.ok(await disabled('#synthesisFill')&&await disabled('#combinePieces'));
  assert.match(await value('#combinePieces'),/1개 부족/);
  await tap(plus('ro'));await tap(plus('ro'));
  assert.ok(await disabled(plus('ro')),'socketed piece must stay out of the recipe');
  await p.keyboard.press('Escape');
  assert.ok(await p.isVisible('#openSynthesis')&&!await p.isVisible('#synthesis'));
  assert.equal(await snapshot(),before);

  await p.evaluate(()=>{
   const c=profile.campaign;
   Object.assign(c.stock,{ro:3,in:0,bel:2,rok:2,sha:1});
   saveProfile();resonance('mine');
   const old=JSON.stringify(profile);
   for(const [rank,pick] of [[0,{ro:3}],[0,{ro:4,bel:1}],[0,{ro:3,kr:2}],[0,{ro:3,bel:2,sha:1}],
     [0,{ro:2.5,bel:1.5,sha:1}],[0,{ro:3,bel:2,sha:-1,rok:1}],[0,{other:5}],[2,{pi:5}]]){
     if(synthesizePieces(rank,pick)!==null||JSON.stringify(profile)!==old)throw Error('invalid synthesis changed the save');
   }
  });
  const initial=await snapshot();
  fs.mkdirSync('check/synthesis',{recursive:true});
  await p.screenshot({path:'check/synthesis/ella.png'});
  await tap('#openSynthesis');await tap('#synthesisFill');
  assert.equal(await value('#synthesisCount'),'선택 5 / 5');
  assert.equal(await value('[data-material=sha]>b'),'0','auto preserves a single spare');
  await tap('#synthesisFill');
  assert.ok(await disabled('#combinePieces'));
  await tap(plus('ro'));await tap('[data-material=ro] button:first-of-type');
  assert.equal(await value('#synthesisCount'),'선택 0 / 5');
  for(const id of ['ro','ro','ro','bel','bel'])await tap(plus(id));
  assert.equal(await p.locator('.possiblePiece').count(),5);
  assert.equal(await p.locator('#synthesisList button:last-child:enabled').count(),0);
  assert.equal(await snapshot(),initial);
  for(const [width,height] of [[390,844],[320,568],[360,640],[550,320],[568,320],[844,390],[1280,800]]){
   await p.setViewportSize({width,height});
   const issues=await p.evaluate(()=>{
    const d=$('synthesis'),bad=[];
    for(const el of [d,$('synthesisResult'),...d.querySelectorAll('.synthesisRow,button')]){
     if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push([el.id||el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
    }
    for(const el of d.querySelectorAll('button')){
     const {x,y,width,height}=el.getBoundingClientRect();
     if(width<43.9||height<43.9||!el.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push(el.outerHTML.slice(0,100));
    }
    return bad;
   });
   await p.screenshot({path:'check/synthesis/'+width+'.png'});
   assert.deepEqual(issues,[],width+'x'+height+': '+JSON.stringify(issues));
  }
  await p.setViewportSize({width:390,height:844});
  await tap('#combinePieces');
  assert.ok(await disabled('#combinePieces'));
  assert.match(await value('#synthesisResult'),/불씨 .* 획득/);
  await p.screenshot({path:'check/synthesis/result.png'});
  const stock=async()=>JSON.parse(await snapshot()).campaign.stock;
  const after=await stock();
  const gained=Object.keys(after).find(k=>after[k]>JSON.parse(initial).campaign.stock[k]);
  assert.equal(after.ro,0);assert.equal(after.bel,0);
  assert.ok(['kr','ra','na','te','kal'].includes(gained));
  await tap('#closeSynthesis');
  assert.equal(await p.inputValue('#pieceSkill'),'mine');
  assert.equal(await p.getAttribute('.pieceEntry:first-child [data-crystal]','data-crystal'),gained);
  await tap('#openSynthesis');
  assert.equal(await p.getAttribute('#synthesisRanks [aria-pressed=true]','data-rank'),'1');
  await tap('#synthesisFill');
  await p.screenshot({path:'check/synthesis/blue.png'});
  await tap('#combinePieces');
  assert.match(await value('#synthesisResult'),/청염 .* 획득/);
  await tap('#closeSynthesis');
  const final=JSON.parse(await snapshot());
  assert.equal(final.coins,0);
  assert.deepEqual(final.campaign.sockets,{gear:'ro'});
  assert.deepEqual(final.campaign.draws.piece,['bel']);
  assert.equal(final.campaign.stock.kr,after.kr-5);
  const total=bag=>Object.values(bag).reduce((sum,n)=>sum+n,0);
  assert.equal(total(final.campaign.stock),total(JSON.parse(initial).campaign.stock)-8);
  await p.reload();await p.waitForSelector('#start:enabled');await tap('#inscribe');
  assert.deepEqual(await p.evaluate(()=>profile.campaign.stock),final.campaign.stock);
  assert.equal(await p.evaluate(()=>profile.campaign.sockets.gear),'ro');
  await tap('#counters [data-staff=porta]');
  assert.match(await value('.drawStage'),/합성에 사용/);
  assert.deepEqual(errors,[]);
  console.log('Ella synthesis: two ranks, mixed pieces, draft, socket protection, validation, persistence, previous draw and seven layouts OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
