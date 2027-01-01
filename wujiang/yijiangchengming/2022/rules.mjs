import { cardInfo, damage, isRed, playable, useCard } from '../../../src/game/cards/index.mjs';
import { active, ask, discard, field, give, many, others, own, owners, perTurn, pick, seat, show, slash, virtual, zone } from '../shared.mjs';

const suits=['spade','heart','club','diamond'];
const suitNames={spade:'♠ 黑桃',heart:'♥ 红桃',club:'♣ 梅花',diamond:'♦ 方块'};
const recordNames={sha:'杀',juedou:'决斗',nanman:'南蛮入侵',wanjian:'万箭齐发',huogong:'火攻',wuzhong:'无中生有',guohe:'过河拆桥',shunshou:'顺手牵羊',tiesuo:'铁索连环',taoyuan:'桃园结义',wugu:'五谷丰登'};
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const bushi=(c,s)=>c.p(s).marks.lukaiSuits||suits;
const markedSha=(c,s,k)=>!!c.p(s).marks.hanlongFree?.includes(k.id);
const pile=(c,s)=>c.p(s).piles?.ci||[];
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];

function* shujian(c,s){
 const p=c.p(s),x=3-(p.turnMarks.sufeiUses||0);p.turnMarks.sufeiUses=(p.turnMarks.sufeiUses||0)+1;c.voice(s,'sufeiShujian');
 const t=yield* seat(c,s,others(c,s),'数荐 · 选择一名其他角色');const k=yield* pick(c,s,own(p),'数荐 · 交给其一张牌');give(c,s,t,[k]);yield* c.flush();
 const choice=yield* c.choose(t,'数荐 · 请选择',[{value:'draw',label:'令对方摸'+x+'张牌并弃置'+(x-1)+'张牌'},{value:'dismantle',label:'视为使用'+x+'张过河拆桥，令其本回合不能再发动数荐'}]);
 if(choice==='draw'){c.draw(s,x);yield* c.flush();if(x>1){const ks=yield* many(c,s,own(p),'数荐 · 弃置牌',Math.min(x-1,own(p).length),Math.min(x-1,own(p).length));discard(c,ks,s);yield* c.flush();}}
 else {p.turnMarks.sufeiStopped=true;for(let i=0;i<x&&c.p(t).alive;i++){const card=virtual('guohe');if(!playable(c,t,card))break;yield* useCard(c,t,card);}}
}
function* sangu(c,s){
 const records=[];while(records.length<3){const opts=Object.keys(recordNames).filter(k=>!records.includes(k)).map(value=>({value,label:recordNames[value]}));opts.push({value:'done',label:records.length?'完成记录':'不发动'});const v=yield* c.choose(s,'三顾 · 依次记录牌名（已选'+records.length+'）',opts);if(v==='done')break;records.push(v);}
 if(!records.length)return;const t=yield* seat(c,s,others(c,s),'三顾 · 选择下个出牌阶段获得转化的角色');if(t==null)return;
 c.voice(s,'zhugeshangSangu');c.p(t).marks.sangu={source:s,records,protected:records.every(k=>perTurn(c,s).annualUsedNames?.includes(k)),pending:true};
}
function* shiming(c,owner,s,d){
 const p=c.p(owner);if(p.marks.shimingRound===c.g.round||!(yield* ask(c,owner,'识命 · 观看牌堆顶三张牌？')))return;
 c.voice(owner,'qiaozhouShiming');p.marks.shimingRound=c.g.round;
 const top=[];for(let n=0;n<3;n++){const k=c.takeTop();if(k)top.push(k);}
 const k=yield* pick(c,owner,top,'识命 · 可将其中一张牌置于牌堆底',true);
 for(const card of [...top].reverse())if(card!==k)c.g.deck.push(card);if(k)c.g.deck.unshift(k);
 if(k&&(yield* ask(c,s,'识命 · 放弃摸牌，对自己造成1点伤害，然后从牌堆底摸三张牌？'))){d.skip=true;yield* damage(c,s,s);if(c.p(s).alive)c.draw(s,3,{fromBottom:true});yield* c.flush();}
}
function* assignSuits(c,s){
 if(!(yield* ask(c,s,'卜筮 · 重新分配四种花色？')))return;
 c.voice(s,'lukaiBushi');const result=[];for(const text of ['使用牌无次数限制','使用或打出后摸一张牌','成为目标后可弃手牌令牌无效','结束阶段获得一张此花色牌']){
  const left=suits.filter(k=>!result.includes(k));const next=left.length===1?left[0]:yield* c.choose(s,'卜筮 · '+text,left.map(value=>({value,label:suitNames[value]})));result.push(next);
 }c.p(s).marks.lukaiSuits=result;
}
function* cibei(c,s,d){
 const materials=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(x=>x.id===k.id));
 if(d.card?.kind!=='sha'||!d.card.cibeiHurt||!materials.length)return;
 for(const owner of owners(c,'hanlongCibei')){
  const needles=pile(c,owner).filter(k=>k.kind!=='sha');if(!needles.length||!materials.some(k=>c.g.discard.some(v=>v.id===k.id)))continue;
  const needle=yield* pick(c,owner,needles,'刺北 · 可用一张非杀的刺交换此杀',true);if(!needle)continue;
  c.voice(owner,'hanlongCibei');const available=materials.filter(k=>c.g.discard.some(v=>v.id===k.id));c.remove(needle);c.discard(needle);c.toPile(owner,'ci',available);yield* c.flush();
  const t=yield* seat(c,owner,c.alive().filter(t=>field(c,owner,t,{judge:true}).length),'刺北 · 弃置一名角色区域内的一张牌');if(t!=null){const k=yield* zone(c,owner,t,'刺北 · 选择弃置的牌',{judge:true});if(k)c.discard(k,owner);yield* c.flush();}
 }
}
function* diezhang(c,s,d,side){
 if(!c.has(s,'wuanguoDiezhang'))return;
 const p=c.p(s),fixed=p.marks.diezhangFixed,state=fixed??(p.marks.diezhangState||'yang');
 if(state!==side||(fixed&&perTurn(c,s).diezhangUsed))return;
 const other=side==='yang'?d.counterer:d.source;if(other==null||other===s||!c.p(other).alive)return;
 if(side==='yang'&&!own(p).length)return;
 if(!(yield* ask(c,s,'叠嶂 · '+(side==='yang'?'弃置一张牌':'摸'+(fixed?2:1)+'张牌')+'，视为对抵消关系中的另一名角色使用杀？')))return;
 c.voice(s,'wuanguoDiezhang');if(fixed)perTurn(c,s).diezhangUsed=true;else p.marks.diezhangState=side==='yang'?'yin':'yang';
 if(side==='yang'){const k=yield* pick(c,s,own(p),'叠嶂 · 弃置一张牌');c.discard(k,s);}else c.draw(s,fixed?2:1);yield* c.flush();
 for(let n=0;n<(fixed&&side==='yang'?2:1);n++)yield* slash(c,s,other);
}

export function activeSkills(c,s){
 const p=c.p(s),out=[];
 if(c.has(s,'sufeiShujian')&&!p.turnMarks.sufeiStopped&&(p.turnMarks.sufeiUses||0)<3&&own(p).length&&others(c,s).length)out.push(active('sufeiShujian','数荐'));
 if(p.hand.length)for(const owner of owners(c,'liwanBiejun'))if(owner!==s&&!p.turnMarks.biejunGiven?.includes(owner))out.push(active('liwanBiejun/'+owner,'别君 · 交给'+c.name(owner)+'一张手牌'));
 return out;
}
export function* useSkill(c,s,id){
 if(id==='sufeiShujian'){yield* shujian(c,s);return true;}
 if(id.startsWith('liwanBiejun/')){const owner=Number(id.split('/')[1]);const k=yield* pick(c,s,c.p(s).hand,'别君 · 交出一张手牌');if(k){c.voice(owner,'liwanBiejun');(c.p(s).turnMarks.biejunGiven??=[]).push(owner);(perTurn(c,owner).biejunReceived??=[]).push(k.id);give(c,s,owner,[k]);yield* c.flush();}return true;}
 return false;
}
export function effectiveCard(c,s,k,area){
 if(area!=='hand')return k;
 const sang=c.p(s).marks.sangu;
 if(c.g.turn===s&&c.g.inPlay&&sang?.active&&sang.records.length)return {...k,kind:sang.records[0],name:recordNames[sang.records[0]],nature:undefined,originalKind:k.originalKind||k.kind,originalNature:k.nature,sanguSource:sang.source,sanguProtected:sang.protected};
 if(c.g.turn===s&&c.p(s).turnMarks.koujingCards?.includes(k.id))return {...k,kind:'sha',name:'杀',nature:undefined,originalKind:k.originalKind||k.kind,originalNature:k.nature,koujingOwner:s};
 return k;
}
export function freeSlash(c,s,k){return k.kind==='sha'&&(k.koujingOwner===s||markedSha(c,s,k)||(c.has(s,'lukaiBushi')&&k.suit===bushi(c,s)[0]));}
export function ignoreSlashRange(c,s,t,k){return markedSha(c,s,k);}
export function ignoresCardLimit(c,s,t,k){return c.has(s,'lukaiBushi')&&k.suit===bushi(c,s)[0];}
export function shaLimitBonus(c,s){return c.has(s,'wuanguoDiezhang')?1:0;}
export function distanceBonus(c,s,t){return (c.has(s,'hanlongDuwang')&&pile(c,s).length?1:0)+(c.has(t,'hanlongDuwang')&&pile(c,t).length?1:0);}
export function canDiscard(c,source,owner,k){return !markedSha(c,owner,k);}
export function publicState(game,p){return {marks:[...(p.marks.diezhangFixed?['叠嶂 · '+p.marks.diezhangFixed]:[]),...(p.marks.shimingRound===game.round?['识命本轮已用']:[]),...(p.marks.lukaiSuits?['卜筮 '+p.marks.lukaiSuits.map(k=>suitNames[k][0]).join(' ')]:[])],piles:[...(p.piles?.ci?.length?[{name:'刺',cards:p.piles.ci}]:[])]};}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s),card=d.card;
 if(event==='gameStart'&&c.has(s,'hanlongDuwang')){c.voice(s,'hanlongDuwang');const ks=[...c.g.deck].reverse().filter(k=>k.kind!=='sha').slice(0,5);c.toPile(s,'ci',ks);yield* c.flush();}
 if(event==='turnBeginning')c.g.annual2022Damage={serial:c.g.turnSerial,damaged:[],dying:[]};
 if(event==='enterPlayPhase'){
  delete p.turnMarks.sufeiUses;delete p.turnMarks.biejunGiven;
  if(p.marks.sangu?.pending){p.marks.sangu.pending=false;p.marks.sangu.active=true;}
  if(c.has(s,'kebinengKoujing')&&p.hand.length){const ks=yield* many(c,s,p.hand,'寇旌 · 可选择任意张手牌作为不限次数的杀',0);if(ks.length){c.voice(s,'kebinengKoujing');p.turnMarks.koujingCards=ks.map(k=>k.id);}}
 }
 if(event==='afterPlayPhase'&&p.marks.sangu?.active)delete p.marks.sangu;
 if(event==='useCard'&&card){
  if(card.kind==='sha')card.cibeiHurt=false;
  const previous=c.g.liwanPreviousUser;c.g.liwanPreviousUser=s;
  if(c.has(s,'liwanLiandui')&&previous!=null&&previous!==s&&c.p(previous).alive&&(yield* ask(c,s,'联对 · 令上一张牌的使用者摸两张牌？'))){c.voice(s,'liwanLiandui');c.draw(previous,2);yield* c.flush();}
  else if(previous!=null&&previous!==s&&c.has(previous,'liwanLiandui')&&(yield* ask(c,s,'联对 · 令'+c.name(previous)+'摸两张牌？'))){c.voice(previous,'liwanLiandui');c.draw(previous,2);yield* c.flush();}
  (perTurn(c,s).annualUsedNames??=[]).push(card.kind);
  if(c.g.turn===s&&c.g.inPlay&&p.marks.sangu?.active)p.marks.sangu.records.shift();
 }
 if(event==='beforeDamage'){
  if(card?.sanguProtected&&card.sanguSource===s){d.cancelled=true;return;}
  if(c.has(s,'liwanBiejun')&&!perTurn(c,s).biejunPrevented&&!p.hand.some(k=>perTurn(c,s).biejunReceived?.includes(k.id))&&(yield* ask(c,s,'别君 · 翻面并防止此伤害？'))){perTurn(c,s).biejunPrevented=true;c.voice(s,'liwanBiejun');yield* c.turnOver(s);d.cancelled=true;}
 }
 if(event==='targetsSpecified'&&card){
  for(const t of [...d.targets]){
   if(['sha','juedou'].includes(card.kind)&&c.has(t,'zhugeshangYizu')&&!perTurn(c,t).yizu&&c.p(t).hp<=p.hp){perTurn(c,t).yizu=true;c.voice(t,'zhugeshangYizu');yield* c.recover(t);}
   if(c.has(t,'lukaiBushi')&&card.suit===bushi(c,t)[2]&&c.p(t).hand.length){const k=yield* pick(c,t,c.p(t).hand,'卜筮 · 可弃置一张手牌，令此牌对你无效',true);if(k){c.voice(t,'lukaiBushi');c.discard(k,t);(d.ineffectiveTargets??=[]).push(t);yield* c.flush();}}
  }
 }
 if(event==='beforeDealDamage'&&card?.kind==='sha'&&c.has(s,'lukaiZhongzhuang')){const range=c.range(s);if(range!==3){c.voice(s,'lukaiZhongzhuang');if(range>3)d.amount++;else d.amount=1;}}
 if(event==='damageLanded'){
  const tracker=c.g.annual2022Damage??={serial:c.g.turnSerial,damaged:[],dying:[]};if(!tracker.damaged.includes(s))tracker.damaged.push(s);
  if(card?.kind==='sha')card.cibeiHurt=true;
 }
 if(event==='dying'){
  const tracker=c.g.annual2022Damage??={serial:c.g.turnSerial,damaged:[],dying:[]};if(!tracker.dying.includes(s))tracker.dying.push(s);
  if(c.has(s,'wuanguoDuanwan')&&!p.marks.duanwanUsed&&(yield* ask(c,s,'断腕 · 回复至2点体力，并永久修改叠嶂？'))){c.voice(s,'wuanguoDuanwan');p.marks.duanwanUsed=true;p.marks.diezhangFixed=(p.marks.diezhangState||'yang')==='yang'?'yin':'yang';yield* c.recover(s,2-p.hp);}
 }
 if(event==='afterDamage'&&card?.koujingOwner!=null){
  const owner=card.koujingOwner;if(owner!==s&&c.p(owner).alive){const ks=c.p(owner).hand.filter(k=>c.p(owner).turnMarks.koujingCards?.includes(k.id));show(c,owner,ks);if(ks.length&&p.hand.length&&(yield* ask(c,s,'寇旌 · 用所有手牌交换展示的寇旌牌？'))){const hand=[...p.hand];for(const k of [...hand,...ks])c.remove(k);c.gain(owner,...hand);c.gain(s,...ks);yield* c.flush();}}
 }
 if(event==='beforePhase'&&d.phase==='draw')for(const owner of owners(c,'qiaozhouShiming'))if(!d.skip)yield* shiming(c,owner,s,d);
 if(event==='preparePhase'&&c.has(s,'lukaiBushi'))yield* assignSuits(c,s);
 if((['cardFinished','respondFinished'].includes(event))&&card&&c.has(s,'lukaiBushi')&&card.suit===bushi(c,s)[1]){c.voice(s,'lukaiBushi');c.draw(s,1);yield* c.flush();}
 if(event==='cardFinished'){yield* cibei(c,s,d);if(card)delete card.cibeiHurt;}
 if(event==='cardCountered'){
  if(d.source!=null)yield* diezhang(c,d.source,d,'yang');
  if(d.counterer!=null)yield* diezhang(c,d.counterer,d,'yin');
 }
 if(event==='endPhase'){
  if(c.has(s,'zhugeshangSangu')&&others(c,s).length)yield* sangu(c,s);
  if(c.has(s,'lukaiBushi')){const k=[...c.g.deck].reverse().find(k=>k.suit===bushi(c,s)[3]);if(k){c.voice(s,'lukaiBushi');c.remove(k);c.gain(s,k);yield* c.flush();}}
 }
 if(event==='discardPhase')for(const k of p.hand)if(markedSha(c,s,k))d.exemptHandIds.add(k.id);
 if(event==='turnEnd'){
  const tracker=c.g.annual2022Damage||{damaged:[],dying:[]};
  for(const owner of owners(c,'qiaozhouJiangxi')){
   if(tracker.dying.includes(c.g.first)||!tracker.damaged.includes(c.g.first)){c.voice(owner,'qiaozhouJiangxi');delete c.p(owner).marks.shimingRound;c.draw(owner,1);yield* c.flush();}
   if(!tracker.damaged.length&&(yield* ask(c,owner,'将息 · 与当前回合角色各摸一张牌？'))){c.voice(owner,'qiaozhouJiangxi');c.draw(owner,1);if(p.alive)c.draw(s,1);yield* c.flush();}
  }
  for(const owner of owners(c,'hanlongCibei')){const ks=[...pile(c,owner)];if(ks.length&&ks.every(k=>k.kind==='sha')){c.voice(owner,'hanlongCibei');for(const k of ks)c.remove(k);c.gain(owner,...ks);(c.p(owner).marks.hanlongFree??=[]).push(...ks.map(k=>k.id));yield* c.flush();}}
 }
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "liwanLiandui": [],
  "liwanBiejun": [
    "marks.annualTurn.biejunPrevented",
    "marks.annualTurn.biejunReceived"
  ],
  "wuanguoDiezhang": [
    "marks.diezhangState",
    "marks.diezhangFixed",
    "marks.annualTurn.diezhangUsed"
  ],
  "wuanguoDuanwan": [
    "marks.duanwanUsed"
  ],
  "sufeiShujian": [
    "turnMarks.sufeiUses",
    "turnMarks.sufeiStopped"
  ],
  "zhugeshangSangu": [],
  "zhugeshangYizu": [
    "marks.annualTurn.yizu"
  ],
  "qiaozhouShiming": [
    "marks.shimingRound"
  ],
  "qiaozhouJiangxi": [],
  "kebinengKoujing": [
    "turnMarks.koujingCards"
  ],
  "lukaiBushi": [
    "marks.lukaiSuits"
  ],
  "lukaiZhongzhuang": [],
  "hanlongDuwang": [
    "marks.hanlongFree"
  ],
  "hanlongCibei": []
};
