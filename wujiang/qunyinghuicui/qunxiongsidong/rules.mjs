import {cardInfo,isRed,playable,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,give,many,others,own,owners,pick,seat,virtual,zone} from '../../yijiangchengming/shared.mjs';
export {heroes} from './roster.mjs';
const serial=c=>c.g.turnSerial||0;
const color=k=>isRed(k)?'red':['spade','club'].includes(k?.suit)||k?.color==='black'?'black':null;
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const unique=(c,s)=>others(c,s).every(t=>c.p(t).hand.length!==c.p(s).hand.length);
const damageOptions=[['sha','杀'],['juedou','决斗'],['nanman','南蛮入侵'],['wanjian','万箭齐发'],['huogong','火攻'],['shandian','闪电']];
const roundMark=(c,s)=>{const p=c.p(s);if(!p.marks.qyYuzheng||p.marks.qyYuzheng.round!==c.g.round)p.marks.qyYuzheng={round:c.g.round,draw:0,caps:[],limit:0};return p.marks.qyYuzheng;};
function age(c,s,k){
 const map=c.g.qyHandAge??={};
 // A card with no physical identity (including a multi-card conversion) has no residence in a hand.
 if(k.virtual||!k.id)return 0;
 const m=map[k.id];return m?.seat===s?Math.max(1,c.g.round-m.round+1):c.p(s).hand.some(x=>x.id===k.id)||c.removedFromHand(s,k.id)?1:0;
}
function* zhidao(c,s,d){
 const p=c.p(s);if(p.turnMarks.qyZhidao||!c.g.inPlay||c.g.turn!==s||d.target===s)return;
 p.turnMarks.qyZhidao=true;c.voice(s,'qyZhidao');
 for(const z of ['hand','equip','judges']){
  if(!c.p(d.target).alive||!p.alive)break;
  const k=yield* zone(c,s,d.target,'雉盗 · 获得'+{hand:'手牌',equip:'装备区牌',judges:'判定区牌'}[z],{gain:true,hand:z==='hand',equip:z==='equip',judge:z==='judges'});
  if(k){c.remove(k,s);c.gain(s,k);yield* c.flush();}
 }
}
function* yuzheng(c,s){
 const p=c.p(s),used=p.turnMarks.qyYuzheng??=[];
 const t=yield* seat(c,s,c.alive(),'谕诤 · 选择一名角色',true);if(t==null)return;
 const opts=[{value:'trim',label:'弃至最少手牌数；之后用牌摸牌'},{value:'draw',label:'摸牌并增加上限；限制本轮用牌张数'}].filter(o=>!used.includes(o.value));
 const v=yield* c.choose(t,'谕诤 · 选择一项',opts);used.push(v);c.voice(s,'qyYuzheng');const q=c.p(t),m=roundMark(c,t);
 if(v==='trim'){
  const min=Math.min(...c.alive().map(i=>c.p(i).hand.length)),n=Math.max(0,q.hand.length-min);
  if(n){const ks=yield* many(c,t,q.hand,'谕诤 · 将手牌调整至最少',n,n);discard(c,ks,t);m.draw+=ks.length;yield* c.flush();}
 }else{const n=Math.min(5,q.maxHp);m.limit+=n;m.caps.push(n);c.draw(t,n);yield* c.flush();}
}
function* suishi(c,o,t){
 const p=c.p(t);if(!p.hand.length||p.hand.length<p.hp)return;
 const kinds=damageOptions.filter(([kind])=>own(p).some(k=>playable(c,t,virtual(kind,[k]),{noLimit:true})));
 if(!kinds.length)return;
 const name=yield* c.choose(o,'邃识 · 可声明一种伤害牌',[...kinds.map(([value,label])=>({value,label})),{value:'pass',label:'不发动'}]);if(name==='pass')return;
 c.voice(o,'qySuishi');const ks=own(p).filter(k=>playable(c,t,virtual(name,[k]),{noLimit:true}));
 const k=yield* pick(c,t,ks,'邃识 · 可将一张牌当'+cardInfo(name).name+'使用',true);if(!k)return;
 const v=name==='shandian'?{...face(c,t,k),kind:name,originalKind:k.originalKind||k.kind,qySuishi:true}:{...virtual(name,[k]),suit:face(c,t,k).suit,rank:face(c,t,k).rank,qySuishi:true};
 yield* useCard(c,t,v,{noLimit:true,virtual:name!=='shandian',cancellable:true,confirmUse:function*(){if(name!=='shandian')c.remove(k);return true;}});
}
function* shuaiyan(c,s){
 if(c.has(s,'qyShuaiyan')){
  const n=others(c,s).filter(t=>c.p(t).hand.length===c.p(s).hand.length).length;
  if(n&&(yield* ask(c,s,'率言 · 是否摸'+n+'张牌？'))){c.voice(s,'qyShuaiyan');c.draw(s,n);yield* c.flush();}
 }
 for(const o of owners(c,'qyShuaiyan').filter(o=>o!==s)){
  if(c.p(o).hand.length!==c.p(s).hand.length)continue;
  const options=[{value:'draw',label:'摸一张牌'},{value:'pass',label:'不发动'}];
  if(own(c.p(s)).some(k=>c.canDiscard(o,s,k)))options.splice(1,0,{value:'discard',label:'弃置其一张牌'});
  const answer=yield* c.choose(o,'率言 · 可摸牌或弃置其一张牌',options);if(answer==='pass')continue;c.voice(o,'qyShuaiyan');
  if(answer==='draw')c.draw(o,1);else{const k=yield* zone(c,o,s,'率言 · 弃置牌');if(k)c.discard(k,o);}yield* c.flush();
 }
}
function* quxian(c,s){
 if(!(yield* ask(c,s,'驱险 · 是否获得杀并号令攻击一名角色？')))return;c.voice(s,'qyQuxian');
 const ks=c.g.deck.filter(k=>k.kind==='sha');if(ks.length){const k=ks[c.random(ks.length)];c.remove(k);c.gain(s,k);yield* c.flush();}
 if(!c.p(s).alive)return;
 const t=yield* seat(c,s,others(c,s),'驱险 · 选择目标');if(t==null)return;
 const participants=c.order(s).filter(i=>i!==t&&c.inAttackRange(i,t)),used=[],hit={value:false};
 for(const i of participants){
  if(!c.p(i).alive||!c.p(t).alive)continue;
  const probe=virtual('sha');if(!playable(c,i,probe,{target:t,noLimit:true,singleTarget:true}))continue;
  const k=yield* respond(c,i,'sha','驱险 · 可对'+c.name(t)+'使用一张杀',{forUse:true,target:t});
  if(!k)continue;k.qyQuxian=hit;if(!k.subcards)k.subcards=[{...k}];
  used.push(i);yield* useProvidedSlash(c,i,t,k,{noLimit:true,singleTarget:true});
 }
 if(c.p(s).alive){c.draw(s,used.length);yield* c.flush();}
 if(!hit.value&&used.length)for(const i of participants)if(!used.includes(i)&&c.p(i).alive)yield* c.loseHp(i,used.length);
}
let computingLimit=false;
export function handLimitBonus(c,s){
 const base=roundMark(c,s).limit;
 if(computingLimit||!c.has(s,'qyYinbi'))return base;
 computingLimit=true;
 try{const current=c.handLimit(s),max=Math.max(...c.alive().map(t=>c.handLimit(t)));return base+max-current;}finally{computingLimit=false;}
}
export const ignoresCardDistance=(c,s,t,k)=>c.has(s,'qyYinbi')&&unique(c,s);
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=ignoresCardDistance;
export const fixedDistance=(c,s,t)=>c.p(s).marks.qyZhuiji?.serial===serial(c)&&c.p(s).marks.qyZhuiji.targets.includes(t)?1:undefined;
export function cardTargetAllowed(c,s,t,k){return !(s!==t&&c.p(s).turnMarks.qyZhidao);}
export function cardAllowed(c,s,k,mode){if(mode!=='use')return true;const m=roundMark(c,s);return !m.caps.some(n=>n<=0)&&!c.p(s).marks.qySuishiBan?.includes(color(k));}
export function activeSkills(c,s){return c.has(s,'qyYuzheng')&&(c.p(s).turnMarks.qyYuzheng?.length||0)<2?[active('qyYuzheng','谕诤')]:[];}
export function* useSkill(c,s,id){if(id!=='qyYuzheng'||!activeSkills(c,s).length)return false;yield* yuzheng(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='gameStart'||e==='afterGainCards'){
  const map=c.g.qyHandAge??={};for(const k of e==='gameStart'?p.hand:d.cards||[])if(p.hand.some(x=>x.id===k.id))map[k.id]={seat:s,round:Math.max(1,c.g.round)};
 }
 if(e==='beforeUseTargets')d.card.qyHandRounds=age(c,s,d.card);
 if(e==='enterPlayPhase')delete p.turnMarks.qyYuzheng;
 if(e==='targetsSpecified'){
  if(isRed(d.card)&&['basic','trick'].includes(cardInfo(d.card.kind)?.type))for(const o of owners(c,'qyJili')){
   if(!d.targets.includes(o)&&d.targets.some(t=>t!==s&&c.distance(o,t)===1)){c.voice(o,'qyJili');d.targets.push(o);}
  }
 }
 if(e==='useCard'){
  const m=roundMark(c,s);m.caps=m.caps.map(n=>n-1);
  if(m.draw>0){m.draw--;d.card.qyYuzhengDraw=(d.card.qyYuzhengDraw||0)+2;}
 }
 if(e==='cardFinished'){
  if(d.card?.qyYuzhengDraw){c.draw(s,d.card.qyYuzhengDraw);delete d.card.qyYuzhengDraw;yield* c.flush();}
  if(c.has(s,'qyZhuiji')){const ts=(d.targets||[]).filter(t=>t!==s);if(ts.length){c.voice(s,'qyZhuiji');const old=p.marks.qyZhuiji?.serial===serial(c)?p.marks.qyZhuiji.targets:[];p.marks.qyZhuiji={serial:serial(c),targets:[...new Set([...old,...ts])]};}}
 }
 if(e==='beforeDealDamage'){
  if(c.has(s,'qyShefu')&&d.card){c.voice(s,'qyShefu');d.amount=d.card.qyHandRounds??age(c,s,d.card);}
  if(c.has(s,'qyPigua')&&d.target!==s&&d.amount>1&&c.p(d.target).hand.length){
   if(yield* ask(c,s,'披挂 · 是否获得目标至多'+c.g.round+'张手牌？')){
    c.voice(s,'qyPigua');const count=yield* c.choose(s,'披挂 · 选择获得的手牌数',Array.from({length:Math.min(c.g.round,c.p(d.target).hand.length)},(_,i)=>({value:String(i+1),label:String(i+1)})));
    const got=[];for(let n=0;n<Number(count);n++){const hand=c.p(d.target).hand;if(!hand.length)break;const k=hand[c.random(hand.length)];c.remove(k,s);c.gain(s,k);got.push(k.id);}
    const mark=p.marks.qyPigua?.serial===serial(c)?p.marks.qyPigua:{serial:serial(c),ids:[]};mark.ids.push(...got);p.marks.qyPigua=mark;yield* c.flush();
   }
  }
 }
 if(e==='beforeDamage'&&c.has(s,'qyShefu')&&d.source!==s&&d.source!=null&&d.card){c.voice(s,'qyShefu');d.amount=d.card.qyHandRounds??age(c,d.source,d.card);}
 if(e==='damageLanded'&&d.card?.qyQuxian)d.card.qyQuxian.value=true;
 if(e==='afterDealDamage'&&c.has(s,'qyZhidao'))yield* zhidao(c,s,d);
 if(e==='afterDamage'&&d.card?.qySuishi){const col=color(d.card);if(col)(p.marks.qySuishiBan??=[]).push(col);}
 if(e==='discardPhase'&&p.marks.qyPigua?.serial===serial(c))for(const k of p.hand)if(p.marks.qyPigua.ids.includes(k.id))d.exemptHandIds.add(k.id);
 if(e==='afterDrawPhase'||e==='afterDiscardPhase')yield* shuaiyan(c,s);
 if(e==='turnStart'||e==='endPhase')if(c.has(s,'qyQuxian'))yield* quxian(c,s);
 if(e==='endPhase')for(const o of owners(c,'qySuishi'))if(p.alive&&p.hand.length>=p.hp)yield* suishi(c,o,s);
 if(e==='turnFinished'){delete p.marks.qySuishiBan;for(const q of c.g.players)delete q.marks.qyPigua;}
}
export function publicState(g,p){return {marks:[...(p.turnMarks.qyZhidao?['雉盗 · 仅能对自己用牌']:[]),...(p.marks.qySuishiBan?.length?['邃识 · 禁用'+[...new Set(p.marks.qySuishiBan)].join('/')]:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyZhidao": [],
  "qyJili": [],
  "qyShefu": [],
  "qyPigua": [
    "marks.qyPigua"
  ],
  "qyYuzheng": [],
  "qySuishi": [],
  "qyYinbi": [],
  "qyShuaiyan": [],
  "qyZhuiji": [
    "marks.qyZhuiji"
  ],
  "qyQuxian": []
};
