import {cardInfo,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,face,give,others,own,pick,seat,virtual} from '../../qunyinghuicui/expansion-shared.mjs';

// The god-Dian Wei weapon pool explicitly borrows these classic editions.
export const extraSkillTexts={
 swClassicWusheng:'武圣：你可以将一张红色牌当【杀】使用或打出。',
 swClassicLuoyi:'裸衣：摸牌阶段，你可以少摸一张牌，然后本回合你为伤害来源的【杀】或【决斗】造成的伤害+1。',
 swClassicYaowu:'耀武：锁定技，当你受到红色【杀】造成的伤害时，伤害来源回复1点体力或摸一张牌。',
 swClassicMingce:'明策：出牌阶段限一次，你可以交给一名其他角色一张装备牌或【杀】，并选择其攻击范围内的另一名角色（若无则不选择），令其选择一项：1.视为对你选择的角色使用一张【杀】；2.摸一张牌。',
 swClassicJinjiu:'禁酒：锁定技，你的【酒】均视为【杀】。',
 swClassicShizhi:'矢志：锁定技，若你的体力值为1，你的【闪】视为【杀】。',
};
export const skillState={swClassicWusheng:[],swClassicLuoyi:['marks.swClassicLuoyiSerial'],swClassicYaowu:[],swClassicMingce:[],swClassicJinjiu:[],swClassicShizhi:[]};
const redCards=(c,s)=>own(c.p(s)).filter(k=>isRed(face(c,s,k))&&!(c.handBlocked(s)&&c.p(s).hand.includes(k)));
const mingceCards=(c,s)=>own(c.p(s)).filter(k=>face(c,s,k).kind==='sha'||cardInfo[face(c,s,k).kind]?.type==='equip');
function converted(c,s,material){return virtual('sha',[face(c,s,material)]);}
function canConvert(c,s,material,opts={}){
 const p=c.p(s),equipment=p.equip;p.equip=equipment.filter(k=>k.id!==material.id);
 try{return playable(c,s,converted(c,s,material),opts);}finally{p.equip=equipment;}
}
export function activeSkills(c,s){
 const out=[];
 if(c.has(s,'swClassicWusheng')&&redCards(c,s).some(k=>canConvert(c,s,k)))out.push(active('swClassicWusheng','武圣'));
 if(c.has(s,'swClassicMingce')&&!c.p(s).turnMarks.swClassicMingce&&mingceCards(c,s).length&&others(c,s).length)out.push(active('swClassicMingce','明策'));
 return out;
}
export function* useSkill(c,s,id){
 if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;
 if(id==='swClassicWusheng'){
  const material=yield* pick(c,s,redCards(c,s).filter(k=>canConvert(c,s,k)),'武圣 · 选择红色牌当杀');
  if(material)yield* useCard(c,s,converted(c,s,material),{cancellable:true,conversionSkill:id,targetFilter:t=>canConvert(c,s,material,{target:t}),confirmUse:function*(){c.remove(material);return true;}});
 }else{
  const card=yield* pick(c,s,mingceCards(c,s),'明策 · 选择装备牌或杀'),recipient=yield* seat(c,s,others(c,s),'明策 · 选择获得牌的角色');
  const target=yield* seat(c,s,others(c,recipient).filter(t=>c.inAttackRange(recipient,t)),'明策 · 选择其攻击范围内的目标');
  c.p(s).turnMarks.swClassicMingce=true;c.voice(s,id);give(c,s,recipient,[card]);yield* c.flush();
  if(c.p(recipient).alive){
   const sha=virtual('sha'),can=target!=null&&playable(c,recipient,sha,{target,noLimit:true});
   const choice=yield* c.choose(recipient,'明策 · 选择效果',[...(can?[{value:'sha',label:'视为对所选目标使用杀'}]:[]),{value:'draw',label:'摸一张牌'}]);
   if(choice==='sha')yield* useCard(c,recipient,sha,{target,noLimit:true,singleTarget:true});else{c.draw(recipient,1);yield* c.flush();}
  }
 }
 return true;
}
export function respondOptions(c,s,kind,opts={}){return kind==='sha'&&c.has(s,'swClassicWusheng')&&redCards(c,s).some(k=>c.cardAllowed(s,converted(c,s,k),opts.forUse?'use':'respond'))?[active('swClassicWusheng','武圣 · 红色牌当杀')]:[];}
export function* respondSkill(c,s,kind,value,opts={}){
 if(value!=='skill:swClassicWusheng'||!respondOptions(c,s,kind,opts).length)return null;
 const material=yield* pick(c,s,redCards(c,s).filter(k=>c.cardAllowed(s,converted(c,s,k),opts.forUse?'use':'respond')),'武圣 · 选择红色牌当杀');
 if(!material)return null;const result=converted(c,s,material);c.voice(s,'swClassicWusheng');c.remove(material);yield* c.flush();return result;
}
export function effectiveCard(c,s,k,area){
 if(area!=='hand')return k;
 if((k.kind==='jiu'&&c.has(s,'swClassicJinjiu'))||(k.kind==='shan'&&c.p(s).hp===1&&c.has(s,'swClassicShizhi'))){
  return {...k,kind:'sha',nature:undefined,originalKind:k.originalKind||k.kind,originalNature:k.nature};
 }
 return k;
}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s);if(!p)return;
 if(event==='enterPlayPhase')delete p.turnMarks.swClassicMingce;
 if(event==='drawPhase'&&c.has(s,'swClassicLuoyi')&&(yield* ask(c,s,'裸衣 · 少摸一张牌，本回合杀与决斗伤害+1？'))){c.voice(s,'swClassicLuoyi');d.count=Math.max(0,d.count-1);p.marks.swClassicLuoyiSerial=c.g.turnSerial;}
 if(event==='beforeDealDamage'&&p.marks.swClassicLuoyiSerial!=null&&p.marks.swClassicLuoyiSerial===c.g.turnSerial&&!d.chain&&['sha','juedou'].includes(d.card?.kind))d.amount++;
 if(event==='beforeDamage'&&c.has(s,'swClassicYaowu')&&d.card?.kind==='sha'&&isRed(d.card)&&d.source!=null&&c.p(d.source)?.alive){
  c.voice(s,'swClassicYaowu');const source=c.p(d.source),choice=yield* c.choose(d.source,'耀武 · 选择回复体力或摸牌',[...(source.hp<source.maxHp?[{value:'recover',label:'回复1点体力'}]:[]),{value:'draw',label:'摸一张牌'}]);
  if(choice==='recover')yield* c.recover(d.source);else{c.draw(d.source,1);yield* c.flush();}
 }
}
