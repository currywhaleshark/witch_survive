'use strict';
// A district is a complete 20-minute shift. g.stage is still the minute within it.
const districts=[
 {name:'분소 앞 야시장',music:'night',view:'district1.webp',reinforcements:['brute'],hp:1,finalBossScale:1,damage:1,rate:1,min:0,coins:0,tint:'#ffce88',
  brief:'{이름} 학생, 빨간 원부터 피하세요. 정예가 떨어뜨린 상자는 어디 안 갑니다.'},
 {name:'굴다리 시장',music:'underpass',view:'district2.webp',reinforcements:['brute','wraith'],scenery:'scenery2.webp',hp:1.22,finalBossScale:1,damage:1.12,rate:1.10,min:1,coins:35,tint:'#88e7b8',local:'cart',squad:['caller','chalk'],
  event:'train',brief:'선로가 빛나면 선로 밖으로 피하세요. 나중엔 열차가 두 방향에서 옵니다.'},
 {name:'방파제 어시장',music:'harbor',view:'district3.webp',reinforcements:['wraith','mimic'],scenery:'scenery3.webp',hp:1.50,finalBossScale:1.27,damage:1.26,rate:1.20,min:1,coins:65,tint:'#7ec9ff',local:'gull',squad:['buoy','caller','vendor'],
  event:'tide',brief:'소용돌이에 적을 모아 보세요. 물이 빠지면 별과 각인전이 따라올 거예요.'},
 {name:'공단 밤거리',music:'foundry',view:'district4.webp',reinforcements:['brute','mimic'],scenery:'scenery4.webp',hp:1.86,finalBossScale:1.40,damage:1.42,rate:1.30,min:2,coins:100,tint:'#ff9558',local:'slag',squad:['welder','fuse','buoy','chalk'],
  event:'furnace',brief:'용광로가 달아오르면 파란 밸브를 밟으세요. 늦겠다 싶으면 붉은 원 밖으로요!'},
 {name:'시계탑 광장',music:'clocktower',view:'district5.webp',reinforcements:['brute','wraith','mimic'],scenery:'scenery5.webp',hp:2.32,finalBossScale:1.48,damage:1.62,rate:1.40,min:2,coins:150,tint:'#c69aff',local:'winder',squad:['warper','welder','caller','buoy','fuse'],
  event:'dial',brief:'종이 울리면 시계판 안의 적과 탄환이 멈춰요. {이름} 학생, 그때 반격하세요.'}
];
const gearLimit=5,gearCost=60,pieceCost=40;
const gearOdds=[60,28,10,2],pieceOdds=[65,27,8];
const challengeModes={hard:'하드',endless:'무한',fast:'배속'};
const modeCoinPercent=20,hardLevelMax=5;
function validHardLevel(level){
 // Saves from before the level selector used today's level 1.
 return Number.isInteger(level)&&level>=1&&level<=hardLevelMax?level:1;
}
function hardBoost(level){
 if(!level)return {hp:0,damage:0,rate:0};
 return {hp:40+20*(level-1),damage:25+10*(level-1),rate:20+5*(level-1)};
}
// Only district clears use these weights. A district's guaranteed rank
// absorbs the probability of every lower tier, just as in a normal run.
const clearWeights=[
 gearOdds,[45,32,17,6],[30,36,24,10],[15,40,31,14],
 [10,35,37,18],[6,30,42,22],[3,25,46,26],[1,19,50,30]
];
function clearOdds(route,count){
 const odds=clearWeights[count].slice(),min=districts[route].min;
 for(let i=0;i<min;i++){odds[min]+=odds[i];odds[i]=0}
 return odds;
}
function validModes(c,route,list=c.modes?.[route]){
 if(!c.clears[route]||!Array.isArray(list))return [];
 return Object.keys(challengeModes).filter(id=>list.includes(id));
}
function combatDistrict(route,modes,laps=0,level=1){
 const d=districts[route],hardLevel=modes.includes('hard')?validHardLevel(level):0;
 const boost=hardBoost(hardLevel);
 // Each hard level counts once, as does each other enabled mode.
 const steps=modes.length+Math.max(0,hardLevel-1);
 return {...d,hardLevel,coinBonus:steps*modeCoinPercent,prizeOdds:clearOdds(route,steps),
   hp:d.hp*(1+boost.hp/100)*(1+.5*laps),
   damage:d.damage*(1+boost.damage/100)*(1+.2*laps),rate:d.rate*(1+boost.rate/100)};
}
const pieceRanks=['그을음','불씨','청염'];
const synthesisCount=5;
function piecesAtRank(rank){return Object.keys(namePieces).filter(id=>namePieces[id].rank===rank)}
function pieceSupply(rank){
 return piecesAtRank(rank).reduce((sum,id)=>sum+profile.campaign.stock[id],0);
}
function synthesizePieces(rank,chosen){
 // Only loose copies are in stock. Validate the entire selection before spending any.
 if(!Number.isInteger(rank)||rank<0||rank>=pieceRanks.length-1||!chosen)return null;
 const {stock}=profile.campaign,materials=Object.entries(chosen);
 let total=0;
 for(const [id,n] of materials){
   if(namePieces[id]?.rank!==rank||!Number.isSafeInteger(n)||n<=0||n>stock[id])return null;
   total+=n;
 }
 if(total!==synthesisCount)return null;
 const result=randomFrom(piecesAtRank(rank+1));
 for(const [id,n] of materials)stock[id]-=n;
 stock[result]++;
 saveProfile();
 return result;
}
const gearStats={
 medium:['공격 피해',6,2],head:['수집 반경',10,3],outfit:['최대 체력',12,4],
 gloves:['공격 속도',3,1],shoes:['이동 속도',3,1],brooch:['피해 감소',3,1],ring:['치명타 확률',3,1]
};
// One syllable per effect at each of the original three ranks.
const inscriptions={
 haste:['재사용 시간',['bel','te','a'],[8,14,21]],
 power:['피해',['rok','kal','sol'],[15,28,45]],
 area:['범위',['sha','ra','u'],[15,27,42]],
 count:['탄수',['in','na','pi'],[1,2,3],['gear','glass','boomerang','spore','turret','artillery','needle','coil']],
 pierce:['관통',['ro','kr','ka'],[1,2,3],['gear','glass','spore','turret','needle']]
};
function pieceEffect(id){
 const key=Object.keys(inscriptions).find(k=>inscriptions[k][1].includes(id));
 const [name,,steps,allowed]=inscriptions[key],value=steps[namePieces[id].rank];
 const label=name+' '+(key==='haste'?'−':'+')+value+(allowed?'':'%');
 return {key,value,label,allowed};
}
function fitsSkill(skill,id){
 if(!Object.hasOwn(weaponBook,skill)||!Object.hasOwn(namePieces,id))return false;
 const {allowed}=pieceEffect(id);
 return !allowed||allowed.includes(skill);
}
function skillMods(sockets){
 const result={};
 for(const id of Object.keys(weaponBook)){
   const m=result[id]={power:1,haste:1,area:1,count:0,pierce:0};
   if(!sockets[id])continue;
   const {key,value}=pieceEffect(sockets[id]);
   if(key==='power'||key==='area')m[key]+=value/100;
   else if(key==='haste')m.haste-=value/100;
   else m[key]=value;
 }
 return result;
}
function slotPiece(skill,id){
 const c=profile.campaign,old=c.sockets[skill];
 if(!Object.hasOwn(weaponBook,skill)||id===old)return false;
 if(id){
   if(!fitsSkill(skill,id)||!c.stock[id])return false;
   c.stock[id]--;
 }
 if(old)c.stock[old]++;
 if(id)c.sockets[skill]=id;else delete c.sockets[skill];
 saveProfile();return true;
}
function unlocked(){
 const first=profile.campaign.clears.findIndex(n=>!n);
 return first<0?districts.length-1:Math.min(first,districts.length-1);
}
function readCampaign(raw){
 const safe=n=>Number.isSafeInteger(n)&&n>0?n:0;
 const c=profile.campaign={clears:districts.map((_,i)=>safe(raw?.clears?.[i])),route:0,
   stock:{},sockets:{},starters:{},bag:[],next:1,weaponVersion:2};
 for(const hero of Object.keys(witches)){
   const choice=raw?.starters?.[hero];
   c.starters[hero]=starterPair(hero).includes(choice)?choice:hero;
 }
 c.route=Math.min(safe(raw?.route),unlocked());
 c.modes=districts.map((_,i)=>validModes(c,i,raw?.modes?.[i]));
 c.hardLevels=districts.map((_,i)=>c.clears[i]?validHardLevel(raw?.hardLevels?.[i]):1);
 for(const id of Object.keys(namePieces))c.stock[id]=safe(raw?.stock?.[id]);
 // Older saves used "thread" for the returning scissors. Move the socket
 // with the weapon so a projectile-count fragment cannot be lost on load.
 const slots={...raw?.sockets};
 if(!raw?.weaponVersion&&slots.thread&&!slots.boomerang){
   slots.boomerang=slots.thread;delete slots.thread;
 }
 for(const id of Object.keys(weaponBook)){
   const piece=slots[id];
   if(typeof piece==='string'&&fitsSkill(id,piece))c.sockets[id]=piece;
 }
 const occupied=new Set(),byOldId=new Map();
 for(const item of Array.isArray(raw?.bag)?raw.bag:[]){
   if(!item||typeof item.base!=='string'||!Object.hasOwn(equipBases,item.base))continue;
   const b=equipBases[item.base],key=item.who+'-'+b.slot;
   const who=Object.hasOwn(witches,item.who)&&(!b.owner||b.owner===item.who)&&!occupied.has(key)?item.who:'';
   if(who)occupied.add(key);
   const gear={uid:c.next++,base:item.base,rank:Math.min(3,safe(item.rank)),lv:Math.max(1,Math.min(gearLimit,safe(item.lv))),who};
   c.bag.push(gear);
   if(safe(item.uid))byOldId.set(item.uid,gear);
 }
 c.draws=readDraws(raw?.draws,byOldId);
}
function readDraws(raw,byOldId){
 const batch=items=>Array.isArray(items)&&[1,5].includes(items.length);
 const draws={kind:'gear',hero:'gear',gear:[],piece:[]};
 if(batch(raw?.piece)&&raw.piece.every(id=>typeof id==='string'&&Object.hasOwn(namePieces,id)))
   draws.piece=raw.piece.slice();
 if(batch(raw?.gear)&&typeof raw.hero==='string'&&Object.hasOwn(witches,raw.hero)&&
    raw.gear.every(x=>typeof x?.base==='string'&&Object.hasOwn(equipBases,x.base)&&
      Number.isInteger(x.rank)&&x.rank>=0&&x.rank<equipRanks.length)){
   draws.hero=raw.hero;
   // Loading compacts bag IDs. A consumed item must never point to its neighbour.
   draws.gear=raw.gear.map(({uid,base,rank})=>{
     const live=byOldId.get(uid);
     return {uid:live?.base===base?live.uid:0,base,rank,lv:1};
   });
 }
 if(draws.piece.length&&(raw?.kind==='piece'||!draws.gear.length))draws.kind='piece';
 return draws;
}
function gearValue(item){
 const b=equipBases[item.base],[,base,step]=gearStats[b.slot];
 return Math.round((base+(item.rank*gearLimit+item.lv-1)*step)*b.scale);
}
function gearAmount(item){
 const slot=equipBases[item.base].slot;
 return '+'+gearValue(item)+(['head','outfit'].includes(slot)?'':'%');
}
function gearLabel(item){
 return gearStats[equipBases[item.base].slot][0]+' '+gearAmount(item);
}
function equipment(hero){
 const stats=Object.fromEntries(Object.keys(equipSlots).map(k=>[k,0]));
 for(const item of profile.campaign.bag)if(item.who===hero)stats[equipBases[item.base].slot]=gearValue(item);
 return stats;
}
function availableGear(item,hero){
 const owner=equipBases[item.base].owner;
 return !item.who&&(!owner||owner===hero);
}
function putOn(item,hero){
 const slot=equipBases[item.base].slot;
 const old=profile.campaign.bag.find(o=>o.who===hero&&equipBases[o.base].slot===slot);
 if(old)old.who='';
 item.who=hero;
}
function wear(item,hero){
 if(!profile.campaign.bag.includes(item)||!Object.hasOwn(witches,hero))return false;
 if(item.who===hero)item.who='';
 else if(availableGear(item,hero))putOn(item,hero);
 else return false;
 saveProfile();return true;
}
function gearUpgrades(hero){
 if(!Object.hasOwn(witches,hero))return [];
 // Compare the actual combat bonuses. A tie keeps the currently worn item.
 const best=equipment(hero),changes={};
 for(const item of profile.campaign.bag){
   if(!availableGear(item,hero))continue;
   const slot=equipBases[item.base].slot,value=gearValue(item);
   if(value<=best[slot])continue;
   best[slot]=value;changes[slot]=item;
 }
 return Object.values(changes);
}
function equipBest(hero){
 const changes=gearUpgrades(hero);
 for(const item of changes)putOn(item,hero);
 if(changes.length)saveProfile();
 return changes;
}
function canFeed(item,mat){
 return item!==mat&&!mat.who&&mat.rank===item.rank&&item.lv<gearLimit;
}
function improve(item,mat){
 const bag=profile.campaign.bag;
 if(!bag.includes(item))return false;
 if(item.lv===gearLimit){
   if(mat||item.rank>=equipRanks.length-1)return false;
   item.rank++;item.lv=1;
 }else{
   if(!mat||!bag.includes(mat)||!canFeed(item,mat))return false;
   bag.splice(bag.indexOf(mat),1);item.lv++;
 }
 saveProfile();return true;
}
function randomFrom(list){return list[Math.floor(rand()*list.length)]}
function rollRank(odds){
 let r=rand()*100;
 for(let i=0;i<odds.length;i++)if((r-=odds[i])<0)return i;
 return odds.length-1;
}
function giveGear(rank,hero){
 const c=profile.campaign;
 const slot=randomFrom(Object.keys(equipSlots).filter(k=>rank||!['head','brooch','ring'].includes(k)));
 const pool=Object.keys(equipBases).filter(id=>{
   const b=equipBases[id];
   return b.slot===slot&&(!b.owner||b.owner===hero);
 });
 const item={uid:c.next++,base:randomFrom(pool),rank,lv:1,who:''};
 c.bag.push(item);
 return item;
}
function recruit(kind,n){
 const gear=kind==='gear',price=n*(gear?gearCost:pieceCost);
 if(!['gear','piece'].includes(kind)||![1,5].includes(n)||profile.coins<price)return [];
 profile.coins-=price;
 const results=[];
 for(let i=0;i<n;i++){
   if(gear)results.push(giveGear(rollRank(gearOdds),selected));
   else{
     const rank=rollRank(pieceOdds);
     const id=randomFrom(piecesAtRank(rank));
     profile.campaign.stock[id]++;results.push(id);
   }
 }
 // Save the original rolls with the purchase. Forging changes only the live gear.
 const draws=profile.campaign.draws;
 draws.kind=kind;
 if(gear){
   draws.hero=selected;
   draws.gear=results.map(({uid,base,rank,lv})=>({uid,base,rank,lv}));
 }else draws.piece=results.slice();
 saveProfile();return results;
}
function clearDistrict(g){
 if(g.paidRound===g.laps||g.endless&&g.cleared!==g.bosses.length)return;
 g.paidRound=g.laps;
 const c=profile.campaign,i=g.route,d=districts[i];
 c.clears[i]++;
 g.prize=giveGear(rollRank(g.district.prizeOdds),g.hero);
 bankCoins(d.coins);
}
function patrolWave(g){
 const d=g.district;
 if(!d.squad||g.t<g.reinforce||g.boss||g.encirclement||g.t<g.restUntil)return;
 g.reinforce=g.t+Math.max(18,36-3*g.route);
 const turn=rand()*TAU;
 const limit=streetLimit(g);
 if(!g.patrolSeen&&g.mobs.length<limit){
   g.patrolSeen=true;
   const kind=d.squad[0];
   announce(localFoes[kind].name+' · '+patrolSkills[kind].name);
 }
 for(const [i,kind] of d.squad.entries()){
   if(g.mobs.length>=limit)break;
   edgeSpawn(kind,turn+TAU*i/d.squad.length);
 }
}
