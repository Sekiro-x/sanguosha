import { cardInfo, isRed, playable, useCard } from '../../../src/game/cards/index.mjs';
import { active, ask, category, discard, field, give, inRange, many, others, own, owners, perTurn, pick, seat, show, slash, virtual, zone } from '../shared.mjs';

const slots = {weapon:'武器栏',armor:'防具栏',offhorse:'进攻坐骑栏',defhorse:'防御坐骑栏',treasure:'宝物栏'};
const names = {sha:'杀',firesha:'火杀',thundersha:'雷杀',shan:'闪',tao:'桃',jiu:'酒',juedou:'决斗',nanman:'南蛮入侵',wanjian:'万箭齐发',huogong:'火攻',wuzhong:'无中生有',guohe:'过河拆桥',shunshou:'顺手牵羊',jiedao:'借刀杀人',tiesuo:'铁索连环',taoyuan:'桃园结义',wugu:'五谷丰登',wuxie:'无懈可击'};
const peaceful = ['sha','firesha','thundersha','shan','tao','jiu','wuzhong','guohe','shunshou','jiedao','tiesuo','taoyuan','wugu','wuxie'];
const damaging = ['sha','firesha','thundersha','juedou','nanman','wanjian','huogong'];
const choices = values => values.map(value=>({value,label:names[value]||value}));
const face = (c,s,k) => c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const kindOf = name => ['firesha','thundersha'].includes(name)?'sha':name;
const make = (name,cards=[]) => virtual(kindOf(name),cards,name==='firesha'?'fire':name==='thundersha'?'thunder':undefined);
const isBlack = k => k?.suit==='spade'||k?.suit==='club'||k?.color==='black';
const emptySlots = (c,s) => Object.keys(slots).filter(slot=>c.slotAvailable(s,slot)&&!c.p(s).equip.some(k=>(c.equipmentSlot?.(k)??k.slotOverride??cardInfo(k.kind)?.slot)===slot));
const jqCards = (c,s,kind) => c.p(s).equip.filter(k=>kind==='sha'?isBlack(face(c,s,k)):isRed(face(c,s,k)));
const boqiaCards = (c,s) => own(c.p(s)).filter(k=>!c.handBlocked(s)||!c.p(s).hand.includes(k));
const boqiaReady = (c,s,name) => c.has(s,'xunxuBoqia')&&!perTurn(c,s).boqiaStopped&&!perTurn(c,s).boqiaNames?.includes(kindOf(name))&&boqiaCards(c,s).length>=3;
const handMaterials = k => k.subcards || (k.id?[k]:[]);

function* adjustHand(c,s) {
  const p=c.p(s),diff=p.maxHp-p.hand.length;
  if(diff>0)c.draw(s,diff);
  else if(diff<0)discard(c,yield* many(c,s,p.hand,'将手牌调整至体力上限',-diff,-diff),s);
  yield* c.flush();
}
function* payBoqia(c,s,name,materials) {
  const faces=materials.map(k=>face(c,s,k));
  const good=new Set(faces.map(k=>k.suit)).size===3||new Set(faces.map(category)).size===3;
  (perTurn(c,s).boqiaNames??=[]).push(kindOf(name));
  if(!good)perTurn(c,s).boqiaStopped=true;
  const k=make(name,materials);k.boqiaOwner=s;k.boqiaAdjust=good;
  c.voice(s,'xunxuBoqia');for(const m of materials)c.remove(m);yield* c.flush();return k;
}
function* boqia(c,s,name,respond=false) {
  const materials=yield* many(c,s,boqiaCards(c,s),'博洽 · 选择三张牌',3,3);if(materials.length!==3)return null;
  if(respond)return yield* payBoqia(c,s,name,materials);
  const k=make(name,materials);
  return yield* useCard(c,s,k,{cancellable:true,confirmUse:function*(){Object.assign(k,yield* payBoqia(c,s,name,materials));return true;}});
}
function* jianlei(c,s,kind,respond=false) {
  const material=yield* pick(c,s,jqCards(c,s,kind),'坚垒 · 选择装备区中的牌');if(!material)return null;
  const k=virtual(kind,[material]);
  // Targets are selected before the material leaves the equipment area.
  if(respond){c.voice(s,'yuduJianlei');c.remove(material);yield* c.flush();return k;}
  yield* useCard(c,s,k,{cancellable:true,confirmUse:function*(){c.voice(s,'yuduJianlei');c.remove(material);return true;}});
}
function* juzhi(c,s) {
  const material=yield* pick(c,s,own(c.p(s)),'踞峙 · 选择放入装备栏的牌');if(!material)return;
  const vacant=emptySlots(c,s);if(!vacant.length)return;
  const slot=yield* c.choose(s,'踞峙 · 选择空置装备栏',vacant.map(value=>({value,label:slots[value]})));
  c.voice(s,'yuduJuzhi');c.remove(material);const placed={...c.printed(material),slotOverride:slot};
  c.placeFieldCard(s,'equip',placed);yield* c.flush();
  const k=virtual('sha');k.juzhiOwner=s;
  if(playable(c,s,k,{noLimit:true}))yield* useCard(c,s,k,{noLimit:true});
}
function* zhonge(c,s) {
  c.p(s).turnMarks.wufuZhonge=true;c.voice(s,'wufuZhonge');yield* adjustHand(c,s);
  const t=yield* seat(c,s,others(c,s),'忠锷 · 选择一名其他角色');if(t==null)return;
  const opts=[{value:'draw',label:'双方各摸一张牌'},{value:'slash',label:'双方依次视为对对方使用杀'}];
  // Neither choice is announced before both players have committed.
  const a=yield* c.choose(s,'忠锷 · 选择执行项',opts),b=yield* c.choose(t,'忠锷 · 选择执行项',opts);
  for(const action of [...new Set([a,b])]) {
    if(!c.p(s).alive||!c.p(t).alive)break;
    for(let n=0;n<(a===b?1:2)&&c.p(s).alive;n++) {
      if(action==='draw'){c.draw(s,1);yield* c.flush();}else yield* slash(c,s,t);
    }
    if(c.p(t).alive){if(action==='draw'){c.draw(t,1);yield* c.flush();}else if(c.p(s).alive)yield* slash(c,t,s);}
  }
}
function* shuguo(c,s) {
  const entries=(c.g.annual2025Discards?.serial===c.g.turnSerial?c.g.annual2025Discards.entries:[]).filter(e=>c.g.discard.some(k=>k.id===e.id));
  if(!entries.length||!(yield* ask(c,s,'戍国 · 使用本回合弃置的牌，然后按剩余张数摸牌？')))return;
  c.voice(s,'zhanghuanShuguo');let used=0;const spent=new Set();
  while(c.p(s).alive) {
    const pool=entries.filter(e=>!spent.has(e.id)).map(e=>c.g.discard.find(k=>k.id===e.id)).filter(k=>k&&playable(c,s,k));
    const k=yield* pick(c,s,pool,'戍国 · 可使用一张弃置的牌',true);if(!k)break;
    let committed=false;
    yield* useCard(c,s,k,{fromPile:[k],cancellable:true,confirmUse:function*(){committed=true;return true;}});
    if(!committed)continue;spent.add(k.id);used++;
    if(entries.find(e=>e.id===k.id).owner!==s)break;
  }
  if(c.p(s).alive&&!others(c,s).every(t=>c.p(s).hand.length>c.p(t).hand.length)){
    c.draw(s,Math.min(5,entries.length-used));yield* c.flush();
  }
}
function* hanjie(c,s,t) {
  const materials=c.p(s).hand.filter(k=>isBlack(face(c,s,k)));if(!materials.length||c.handBlocked(s))return;
  const list=damaging.filter(name=>playable(c,s,make(name,[materials[0]]),{target:t}));
  if(!list.length)return;
  const name=yield* c.choose(s,'悍捷 · 可将一张黑色手牌当伤害牌对'+c.name(t)+'使用',[...choices(list),{value:'pass',label:'不发动'}]);if(name==='pass')return;
  const material=yield* pick(c,s,materials,'悍捷 · 选择黑色手牌');const k=make(name,[material]);k.hanjieTarget=t;
  yield* useCard(c,s,k,{target:t,singleTarget:true,confirmUse:function*(){c.voice(s,'zhangyanHanjie');c.remove(material);return true;}});
}

export function activeSkills(c,s) {
  const p=c.p(s),out=[];
  if(c.has(s,'xunxuBoqia'))for(const name of peaceful)if(boqiaReady(c,s,name)&&playable(c,s,make(name)))out.push(active('xunxuBoqia/'+name,'博洽 · '+names[name]));
  if(c.has(s,'yuduJianlei')&&jqCards(c,s,'sha').length&&playable(c,s,virtual('sha')))out.push(active('yuduJianlei','坚垒 · 装备区黑色牌当杀'));
  if(c.has(s,'yuduJuzhi')&&own(p).length&&emptySlots(c,s).length)out.push(active('yuduJuzhi','踞峙'));
  if(c.has(s,'wufuZhonge')&&!p.turnMarks.wufuZhonge&&others(c,s).length)out.push(active('wufuZhonge','忠锷'));
  if(c.has(s,'wufuJuekai')&&!p.marks.wufuJuekai)out.push(active('wufuJuekai','绝忾'));
  return out;
}
export function* useSkill(c,s,id) {
  if(id.startsWith('xunxuBoqia/')){yield* boqia(c,s,id.split('/')[1]);return true;}
  if(id==='yuduJianlei'){yield* jianlei(c,s,'sha');return true;}
  if(id==='yuduJuzhi'){yield* juzhi(c,s);return true;}
  if(id==='wufuZhonge'){yield* zhonge(c,s);return true;}
  if(id==='wufuJuekai') {
    c.voice(s,id);c.p(s).marks.wufuJuekai=true;delete c.p(s).turnMarks.wufuZhonge;
    c.g.wufuJuekaiPhase=true;return true;
  }
  return false;
}
export function respondOptions(c,s,kind,opts={}) {
  const out=[];
  if(c.has(s,'yuduJianlei')&&['sha','shan'].includes(kind)&&jqCards(c,s,kind).length&&c.cardAllowed(s,virtual(kind),opts.forUse||opts.useDodge?'use':'respond'))out.push(active('yuduJianlei','坚垒'));
  if((opts.forUse&&!opts.provider)||opts.useDodge) {
    const list=kind==='sha'?['sha','firesha','thundersha']:kind==='tao'&&opts.selfWine?['tao','jiu']:[kind];
    for(const name of list)if(peaceful.includes(name)&&boqiaReady(c,s,name)&&c.cardAllowed(s,make(name),'use'))out.push(active('xunxuBoqia/'+name,'博洽 · '+names[name]));
  }
  return out;
}
export function* respondSkill(c,s,kind,value) {
  if(value==='skill:yuduJianlei')return yield* jianlei(c,s,kind,true);
  if(value.startsWith('skill:xunxuBoqia/'))return yield* boqia(c,s,value.split('/')[1],true);
  return null;
}
export function rangeBonus(c,s) {return c.has(s,'yuduJianlei')?new Set(c.p(s).equip.map(k=>face(c,s,k).suit).filter(Boolean)).size:0;}
export function distanceBonus(c,from,to) {return c.has(to,'yuduJianlei')&&new Set(c.p(to).equip.map(k=>face(c,to,k).suit).filter(Boolean)).size===4?1:0;}
export function cardAllowed(c,s,k,mode) {
  if(mode==='use'&&c.g.inPlay&&c.g.wufuJuekaiPhase&&c.g.wufuGainedPhase?.includes(s)&&handMaterials(k).some(m=>c.p(s).hand.some(h=>h.id===m.id)||c.removedFromHand?.(s,m.id)))return false;
  return true;
}
export function publicState(game,p) {return {marks:[...(p.marks.diyinCount?['笛音 '+p.marks.diyinCount+'/7']:[]),...(p.marks.diyinWaiting?['笛音 · 待取弃牌']:[]),...(p.marks.wufuJuekai?['绝忾已用']:[])]};}
export function* heroHook(c,event,s,d={}) {
  const p=c.p(s),card=d.card;
  if(event==='turnBeginning')c.g.annual2025Discards={serial:c.g.turnSerial,entries:[]};
  if(event==='enterPlayPhase') {c.g.wufuGainedPhase=[];c.g.wufuJuekaiPhase=false;delete p.turnMarks.wufuZhonge;}
  if(event==='afterPlayPhase'){delete c.g.wufuJuekaiPhase;delete c.g.wufuGainedPhase;}
  if(event==='afterGainCards'&&c.g.inPlay){c.g.wufuGainedPhase??=[];if(!c.g.wufuGainedPhase.includes(s))c.g.wufuGainedPhase.push(s);}
  if(event==='loseCards'&&c.has(s,'xunxuDiyin')){
    p.marks.diyinCount=(p.marks.diyinCount||0)+1;
    if(p.marks.diyinCount>=7){p.marks.diyinCount-=7;p.marks.diyinWaiting=(p.marks.diyinWaiting||0)+1;(p.marks.diyinThresholds??=[]).push(c.g.discardSerial||0);}
  }
  if(event==='cardsEnteredDiscard')for(const owner of owners(c,'xunxuDiyin')) {
    const q=c.p(owner);if(!q.marks.diyinWaiting||(d.serial??0)<=(q.marks.diyinThresholds?.[0]??0))continue;
    const available=d.cards.filter(k=>c.g.discard.some(v=>v.id===k.id));if(!available.length)continue;
    q.marks.diyinWaiting--;q.marks.diyinThresholds?.shift();c.voice(owner,'xunxuDiyin');for(const k of available)c.remove(k);c.gain(owner,...available);yield* c.flush();
  }
  if(event==='afterDamage'&&c.has(s,'xunxuDiyin')) {
    c.voice(s,'xunxuDiyin');const hp=p.hp;for(const t of c.order(c.g.turn).filter(t=>c.p(t).hp===hp))c.draw(t,1);yield* c.flush();
  }
  if(event==='cardFinished'&&card?.boqiaOwner===s&&card.boqiaAdjust&&p.alive) {
    const t=yield* seat(c,s,c.alive(),'博洽 · 令一名角色将手牌调整至体力上限');yield* adjustHand(c,t);
  }
  if(event==='cardsDiscarded') {
    if(!c.g.annual2025Discards||c.g.annual2025Discards.serial!==c.g.turnSerial)c.g.annual2025Discards={serial:c.g.turnSerial,entries:[]};
    for(const k of d.cards){const rows=c.g.annual2025Discards.entries;const old=rows.findIndex(e=>e.id===k.id);if(old>=0)rows.splice(old,1);rows.push({id:k.id,owner:s});}
  }
  if(event==='targetsSpecified'&&card) {
    if(card.hanjieTarget!=null)d.targets=d.targets.filter(t=>t===card.hanjieTarget);
    if(card.juzhiOwner===s)for(const t of d.targets){p.turnMarks.juzhiTargets??=[];if(!p.turnMarks.juzhiTargets.includes(t))p.turnMarks.juzhiTargets.push(t);}
    if(d.targets.length===1){const t=d.targets[0];if(t!==s&&c.has(t,'zhanghuanYiju')&&own(c.p(t)).length){c.voice(t,'zhanghuanYiju');const k=yield* pick(c,t,own(c.p(t)),'义拒 · 弃置一张牌');c.discard(k,t);yield* c.flush();}}
    const first=d.targets.filter(t=>!c.p(t).marks.zhangyanTargetNames?.includes(card.kind));
    for(const t of d.targets){const list=c.p(t).marks.zhangyanTargetNames??=[];if(!list.includes(card.kind))list.push(card.kind);}
    const targets=first.filter(t=>t!==s&&field(c,s,t,{gain:true}).length);
    if(c.has(s,'zhangyanQiaolue')&&targets.length&&(yield* ask(c,s,'趫掠 · 获得首次成为此牌名目标的角色各一张牌？'))) {
      c.voice(s,'zhangyanQiaolue');for(const t of c.order(s).filter(t=>targets.includes(t))){const k=yield* zone(c,s,t,'趫掠 · 获得一张牌',{gain:true});if(k)give(c,t,s,[k],s);yield* c.flush();}
    }
  }
  if(event==='turnStart')for(const owner of owners(c,'zhangyanHanjie'))if(owner!==s&&p.hp>=c.p(owner).hp)yield* hanjie(c,owner,s);
  if(event==='turnEnd') {
    for(const t of p.turnMarks.juzhiTargets||[])if(c.p(t).alive&&p.alive&&inRange(c,t,s)&&own(c.p(t)).length&&(yield* ask(c,t,'踞峙 · 弃置一张牌，视为对'+c.name(s)+'使用杀？'))){const k=yield* pick(c,t,own(c.p(t)),'踞峙 · 弃置一张牌');c.discard(k,t);yield* c.flush();yield* slash(c,t,s);}
    for(const owner of owners(c,'zhanghuanShuguo'))yield* shuguo(c,owner);
  }
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "yuduJianlei": [],
  "yuduJuzhi": [
    "turnMarks.juzhiTargets"
  ],
  "wufuZhonge": [],
  "wufuJuekai": [
    "marks.wufuJuekai"
  ],
  "zhanghuanYiju": [],
  "zhanghuanShuguo": [],
  "zhangyanQiaolue": [],
  "zhangyanHanjie": [],
  "xunxuDiyin": [
    "marks.diyinCount",
    "marks.diyinWaiting",
    "marks.diyinThresholds"
  ],
  "xunxuBoqia": [
    "marks.annualTurn.boqiaNames",
    "marks.annualTurn.boqiaStopped"
  ]
};
