import {cardInfo, damage, isRed, playable, useCard} from '../../../src/game/cards/index.mjs';
import {active, ask, discard, give, many, others, own, owners, perTurn, pick, seat, show, virtual, zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const color=k=>isRed(k)?'red':k?.suit==='spade'||k?.suit==='club'||k?.color==='black'?'black':'none';
const longdanCards=(c,s,kind)=>c.p(s).hand.filter(k=>face(c,s,k).kind===(kind==='sha'?'shan':'sha'));
const dance=(c,s)=>c.p(s).piles?.wu||[];
const shichouCards=(c,s)=>own(c.p(s)).filter(k=>!perTurn(c,s).shichouColors?.includes(color(face(c,s,k))));
function* liantao(c,s){
 const possible=others(c,s).filter(t=>playable(c,s,virtual('juedou'),{target:t}));if(!c.p(s).hand.length||!possible.length)return;const t=yield* seat(c,s,possible,'连讨 · 可选择一名其他角色',true);if(t==null)return;
 c.voice(s,'spsunceLiantao');const chosen=yield* c.choose(t,'连讨 · 选择将被当作决斗的手牌颜色',[{value:'red',label:'红色'},{value:'black',label:'黑色'}]);show(c,s,c.p(s).hand);
 const cards=c.p(s).hand.filter(k=>color(face(c,s,k))===chosen),state={target:t,dying:false,damage:0};c.p(s).turnMarks.liantaoFight=state;
 for(const material of cards){if(state.dying||!c.p(s).alive||!c.p(t).alive)break;if(!c.p(s).hand.some(k=>k.id===material.id))continue;const k=virtual('juedou',[material]);k.liantaoOwner=s;if(playable(c,s,k,{target:t}))yield* useCard(c,s,k,{target:t,confirmUse:function*(){c.remove(material);return true;}});}
 delete c.p(s).turnMarks.liantaoFight;if(c.p(s).alive){if(state.damage)c.draw(s,state.damage);else{c.draw(s,1);c.p(s).turnMarks.liantaoFailed=true;}yield* c.flush();}
}
function* huiji(c,s){
 c.p(s).turnMarks.spzhenjiHuiji=true;c.voice(s,'spzhenjiHuiji');const t=yield* seat(c,s,c.alive(),'惠济 · 选择一名角色');
 const available=c.g.deck.filter(k=>cardInfo(k.kind)?.type==='equip'&&c.canEquip(t,k)&&playable(c,t,k));const opts=[{value:'draw',label:'摸两张牌'}];if(available.length)opts.push({value:'equip',label:'使用牌堆中的一张装备牌'});
 const value=yield* c.choose(s,'惠济 · 选择效果',opts);if(value==='draw'){c.draw(t,2);yield* c.flush();}else{const k=yield* pick(c,s,available,'惠济 · 选择令其使用的装备牌');yield* useCard(c,t,k,{fromPile:[k]});}
 if(c.p(t).alive&&c.p(t).hand.length>=c.alive().length){const k=virtual('wugu');yield* useCard(c,t,k,{revealedPool:[...c.p(t).hand],remainderSeat:t});}
}
function* longdan(c,s,kind,opts){
 const material=yield* pick(c,s,longdanCards(c,s,kind),'龙胆 · 选择转化的手牌');if(!material)return null;
 const k=virtual(kind,[material]);k.spLongdanOwner=s;k.spLongdanAgainst=opts?.source??opts?.againstSeat;
 if(opts){c.voice(s,'spzhaoyunLongdan');c.remove(material);yield* c.flush();return k;}
 yield* useCard(c,s,k,{cancellable:true,confirmUse:function*(){c.voice(s,'spzhaoyunLongdan');c.remove(material);return true;}});
}
function* chongzhen(c,s,t){
 if(t==null||t===s||!c.p(t).alive)return;const opts=[{value:'damage',label:'对其造成1点伤害'}];if(c.p(t).hand.length)opts.unshift({value:'gain',label:'获得其一张手牌'});opts.push({value:'pass',label:'不发动'});
 const value=yield* c.choose(s,'冲阵 · 对'+c.name(t)+'选择效果',opts);if(value==='pass')return;c.voice(s,'spzhaoyunChongzhen');let bonus=false;
 if(value==='gain'){const k=yield* zone(c,s,t,'冲阵 · 获得一张手牌',{gain:true,equip:false});if(k){bonus=c.p(t).hand.length===1;give(c,t,s,[k],s);yield* c.flush();}}
 else {const state={target:t,dying:false},old=c.p(s).marks.chongzhenTrack;c.p(s).marks.chongzhenTrack=state;try{yield* damage(c,s,t);bonus=state.dying;}finally{c.p(s).marks.chongzhenTrack=old;}}
 if(bonus&&c.p(s).alive){c.draw(s,2);yield* c.flush();}
}
function* shichou(c,s){
 const material=yield* pick(c,s,shichouCards(c,s),'誓仇 · 选择当杀使用的牌');if(!material)return;const k=virtual('sha',[material]);k.shichouColor=color(face(c,s,material));k.shichouOwner=s;
 const chosen=perTurn(c,s).shichouTarget;yield* useCard(c,s,k,{cancellable:true,noLimit:true,singleTarget:true,targetFilter:t=>chosen==null||t===chosen,confirmUse:function*(targets){c.voice(s,'spmachaoShichou');perTurn(c,s).shichouTarget=targets[0];(perTurn(c,s).shichouColors??=[]).push(k.shichouColor);c.remove(material);return true;}});
}
function* xingwu(c,s){
 const hand=c.p(s).hand;if(hand.length){const k=yield* pick(c,s,hand,'星舞 · 可将一张手牌置为舞',true);if(k){c.voice(s,'daqiaoxiaoqiaoXingwu');c.toPile(s,'wu',[k]);yield* c.flush();}}
 if(dance(c,s).length<3||!others(c,s).length||!(yield* ask(c,s,'星舞 · 移去三张舞，弃置一名角色所有装备并造成伤害？')))return;
 c.voice(s,'daqiaoxiaoqiaoXingwu');const ks=yield* many(c,s,dance(c,s),'星舞 · 选择移去的三张舞',3,3),t=yield* seat(c,s,others(c,s),'星舞 · 选择目标');
 for(const k of ks){c.remove(k);c.discard(k);}for(const k of [...c.p(t).equip])if(c.canDiscard(s,t,k))c.discard(k,s);yield* c.flush();const amount=c.gender(t)==='female'?1:new Set(ks.map(k=>k.suit)).size;yield* damage(c,s,t,amount);
}
export function activeSkills(c,s){const p=c.p(s),out=[];if(c.has(s,'spzhenjiHuiji')&&!p.turnMarks.spzhenjiHuiji)out.push(active('spzhenjiHuiji','惠济'));if(c.has(s,'spzhaoyunLongdan')&&longdanCards(c,s,'sha').length&&playable(c,s,virtual('sha')))out.push(active('spzhaoyunLongdan','龙胆 · 闪当杀'));
 if(c.has(s,'spmachaoShichou')&&shichouCards(c,s).length&&playable(c,s,virtual('sha'),{noLimit:true,target:perTurn(c,s).shichouTarget}))out.push(active('spmachaoShichou','誓仇'));return out;}
export function* useSkill(c,s,id){if(id==='spzhenjiHuiji'){yield* huiji(c,s);return true;}if(id==='spzhaoyunLongdan'){yield* longdan(c,s,'sha');return true;}if(id==='spmachaoShichou'){yield* shichou(c,s);return true;}return false;}
export function respondOptions(c,s,kind,opts={}){return c.has(s,'spzhaoyunLongdan')&&['sha','shan'].includes(kind)&&longdanCards(c,s,kind).length&&c.cardAllowed(s,virtual(kind),opts.forUse||opts.useDodge?'use':'respond')?[active('spzhaoyunLongdan','龙胆')]:[];}
export function* respondSkill(c,s,kind,value,opts={}){if(value==='skill:spzhaoyunLongdan')return yield* longdan(c,s,kind,opts);return null;}
export function grantsSkill(c,s,id){return ['tianxiang','liuli'].includes(id)&&c.has(s,'daqiaoxiaoqiaoLuoyan')&&dance(c,s).length>0;}
export function cardAllowed(c,s,k,mode){return !(mode==='use'&&k.kind==='sha'&&c.p(s).turnMarks.liantaoFailed);}
export function handLimitBonus(c,s){return c.p(s).turnMarks.liantaoFailed?1:0;}
export function fixedDistance(c,s,t){return perTurn(c,s).zhuijiTargets?.includes(t)?1:undefined;}
export function publicState(game,p){return {marks:[...(p.turnMarks.liantaoFailed?['连讨 · 不能使用杀，手牌上限+1']:[])],piles:p.piles?.wu?.length?[{name:'舞',cards:p.piles.wu}]:[]};}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s),card=d.card;
 if(event==='enterPlayPhase'){delete p.turnMarks.spzhenjiHuiji;if(c.has(s,'spsunceLiantao'))yield* liantao(c,s);}
 if(event==='dying')for(const owner of c.alive()){
  const state=c.p(owner).turnMarks.liantaoFight;if(state&&(s===owner||s===state.target))state.dying=true;
  if(c.p(owner).marks.chongzhenTrack?.target===s)c.p(owner).marks.chongzhenTrack.dying=true;
 }
 if(event==='damageLanded'&&card?.liantaoOwner!=null){const owner=card.liantaoOwner,state=c.p(owner).turnMarks.liantaoFight;if(state&&d.source===owner&&s===state.target)state.damage+=d.amount;}
 if(event==='afterGainCards'||event==='recovered')for(const owner of owners(c,'spzhenjiJijie'))if(owner!==s&&c.g.turn!==s){const key=event==='afterGainCards'?'spjijieGain':'spjijieRecover';if(perTurn(c,owner)[key])continue;perTurn(c,owner)[key]=true;c.voice(owner,'spzhenjiJijie');if(event==='afterGainCards'){c.draw(owner,d.cards.length);yield* c.flush();}else yield* c.recover(owner,d.amount);}
 if(['useCard','respondCard'].includes(event)&&card?.spLongdanOwner===s&&c.has(s,'spzhaoyunChongzhen')){
  const targets=d.targets?.length?d.targets:[card.spLongdanAgainst];for(const t of targets)yield* chongzhen(c,s,t);
 }
 if(event==='targetsSpecified'&&card?.shichouOwner===s){
  for(const t of d.targets){const choices=card.shichouColor==='red'?own(c.p(t)).filter(k=>cardInfo(face(c,t,k).kind)?.type==='equip'):c.p(t).hand.filter(k=>color(face(c,t,k))==='black');const k=yield* pick(c,t,choices,'誓仇 · 可弃置'+(card.shichouColor==='red'?'一张装备牌':'一张黑色手牌')+'以允许响应此杀',true);if(k){c.discard(k,t);yield* c.flush();}else(card.cannotRespondSeats??=[]).push(t);}
 }
 if(event==='cardFinished'&&c.has(s,'spmachaoZhuiji')){const targets=perTurn(c,s).zhuijiTargets??=[];for(const t of d.targets)if(t!==s&&!targets.includes(t))targets.push(t);}
 if(event==='discardPhase'&&c.has(s,'daqiaoxiaoqiaoXingwu'))yield* xingwu(c,s);
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "spsunceLiantao": [
    "turnMarks.liantaoFailed"
  ],
  "spzhenjiJijie": [],
  "spzhenjiHuiji": [],
  "spzhaoyunLongdan": [],
  "spzhaoyunChongzhen": [
    "marks.chongzhenTrack"
  ],
  "spmachaoZhuiji": [
    "marks.annualTurn.zhuijiTargets"
  ],
  "spmachaoShichou": [
    "marks.annualTurn.shichouColors",
    "marks.annualTurn.shichouTarget"
  ],
  "daqiaoxiaoqiaoXingwu": [],
  "daqiaoxiaoqiaoLuoyan": []
};
