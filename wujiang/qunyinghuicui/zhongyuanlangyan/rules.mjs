import {cardInfo,damage,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,face,give,manySeats,others,own,owners,pick,rawHas,seat,serial,slots,turn,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
function* xianwei(c,s){
 const p=c.p(s),available=Object.keys(slots).filter(slot=>c.slotAvailable(s,slot));if(!available.length)return;
 c.voice(s,'qyXianwei');const slot=yield* c.choose(s,'险卫 · 废除一个装备栏',available.map(value=>({value,label:slots[value]})));(p.disabledSlots??=[]).push(slot);
 for(const k of [...p.equip])if((c.equipmentSlot?.(k)||cardInfo(k.kind)?.slot)===slot)c.discard(k,s);
 if(available.length===1&&!p.marks.qyXianwei){p.marks.qyXianwei=true;p.maxHp+=2;}
 c.draw(s,available.length-1);yield* c.flush();if(!p.alive)return;
 const t=yield* seat(c,s,others(c,s),'险卫 · 选择使用对应装备的角色');if(t==null)return;
 const ks=c.g.deck.filter(k=>cardInfo(k.kind)?.type==='equip'&&cardInfo(k.kind).slot===slot);
 if(!ks.length){c.draw(t,1);yield* c.flush();return;}
 const usable=ks.filter(k=>c.canEquip(t,k));if(!usable.length)return;
 const k=usable[c.random(usable.length)];yield* useCard(c,t,k,{fromPile:c.g.deck,noLimit:true});
}
function* xuezhao(c,s){
 const p=c.p(s),k=yield* pick(c,s,p.hand,'血诏 · 弃置一张手牌',true);if(!k)return;
 const ts=yield* manySeats(c,s,others(c,s),'血诏 · 依次选择角色',Math.min(p.maxHp,others(c,s).length),1);if(!ts.length)return;
 p.turnMarks.qyXuezhao=true;c.voice(s,'qyXuezhao');c.discard(k,s);yield* c.flush();let any=false;
 for(const t of ts)if(p.alive&&c.p(t).alive){
  const gift=yield* pick(c,t,own(c.p(t)),'血诏 · 可交给一张牌',true);
  if(gift){any=true;give(c,t,s,[gift]);c.draw(t,1);p.turnMarks.qyXuezhaoSha=(p.turnMarks.qyXuezhaoSha||0)+1;yield* c.flush();}
  else(p.turnMarks.qyXuezhaoBan??=[]).push(t);
 }
 if(p.alive&&!any&&p.hand.length<p.maxHp){c.draw(s,p.maxHp-p.hand.length);yield* c.flush();}
}
function* huoshui(c,s){
 const p=c.p(s),ts=yield* manySeats(c,s,c.alive(),'祸水 · 依次选择至多三名角色',Math.min(3,Math.max(1,p.maxHp-p.hp)),0);if(!ts.length)return;c.voice(s,'qyHuoshui');
 for(let i=0;i<ts.length;i++){const t=ts[i];if(!c.p(t).alive)continue;
  if(i===0)c.p(t).marks.qyHuoshui=serial(c);
  if(i===1&&c.p(t).hand.length){const k=yield* pick(c,t,c.p(t).hand,'祸水 · 交给一张手牌');give(c,t,s,[k]);yield* c.flush();}
  if(i===2){discard(c,[...c.p(t).equip],t);yield* c.flush();}
 }
}
function* qingcheng(c,s){
 const p=c.p(s),ts=others(c,s).filter(t=>c.gender(t)==='male'&&c.p(t).hand.length<=p.hand.length),t=yield* seat(c,s,ts,'倾城 · 可与一名男性角色交换手牌',true);if(t==null)return;
 p.turnMarks.qyQingcheng=true;c.voice(s,'qyQingcheng');const a=[...p.hand],b=[...c.p(t).hand];for(const k of [...a,...b])c.remove(k);c.gain(s,...b);c.gain(t,...a);yield* c.flush();
}
export const skillDisabled=(c,s,id)=>c.p(s).marks.qyHuoshui===serial(c)&&!/：(主公技[。，、]\s*)?(锁定技|觉醒技)/.test(c.skillTexts[id]||'');
export const attackRangeIncludes=(c,s,t)=>c.p(s).marks.qyXianwei||c.p(t).marks.qyXianwei;
export const distanceBonus=(c,s)=>c.has(s,'qyFuzhong')&&(c.p(s).marks.qyFuzhong||0)>=2?-2:0;
export const handLimitBonus=(c,s)=>c.has(s,'qyFuzhong')&&(c.p(s).marks.qyFuzhong||0)>=3?3:0;
export const shaLimitBonus=(c,s)=>c.p(s).turnMarks.qyXuezhaoSha||0;
export function cardAllowed(c,s,k,mode){return !(c.p(s).marks.qyDaojiBan===serial(c)&&k?.kind==='sha');}
export function activeSkills(c,s){const p=c.p(s),out=[];if(c.has(s,'qyXuezhao')&&!p.turnMarks.qyXuezhao&&p.hand.length&&others(c,s).length)out.push(active('qyXuezhao','血诏'));if(c.has(s,'qyQingcheng')&&!p.turnMarks.qyQingcheng&&others(c,s).some(t=>c.gender(t)==='male'&&c.p(t).hand.length<=p.hand.length))out.push(active('qyQingcheng','倾城'));return out;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;if(id==='qyXuezhao')yield* xuezhao(c,s);else yield* qingcheng(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='preparePhase'){if(c.has(s,'qyXianwei'))yield* xianwei(c,s);if(c.has(s,'qyHuoshui'))yield* huoshui(c,s);}
 if(e==='enterPlayPhase')for(const k of ['qyXuezhao','qyXuezhaoSha','qyXuezhaoBan','qyQingcheng'])delete p.turnMarks[k];
 if(e==='useCard'&&cardInfo(d.card?.kind)?.slot==='weapon'){
  if(!p.marks.qyDaojiSeen){p.marks.qyDaojiSeen=true;
   for(const o of owners(c,'qyDaoji').filter(o=>o!==s)){
    const answer=yield* c.choose(o,'盗戟 · 可夺取武器或封锁杀',[{value:'gain',label:'获得此武器牌'},{value:'ban',label:'令其本回合不能使用或打出杀'},{value:'pass',label:'不发动'}]);
    if(answer==='pass')continue;c.voice(o,'qyDaoji');if(answer==='ban')p.marks.qyDaojiBan=serial(c);else{d.card.qyDaojiOwner=o;break;}
   }
  }
 }
 if(e==='beforeCardPlacement'&&d.destination==='equip'&&d.card?.qyDaojiOwner!=null){const t=d.card.qyDaojiOwner;if(c.p(t).alive){d.cancelled=true;for(const k of d.materials||[])c.remove(k);c.gain(t,...(d.materials||[]));yield* c.flush();}}
 if(e==='afterGainCards'&&c.has(s,'qyFuzhong')&&c.g.turn!==s&&(d.cards||[]).length){c.voice(s,'qyFuzhong');p.marks.qyFuzhong=(p.marks.qyFuzhong||0)+1;}
 if(e==='drawPhase'&&c.has(s,'qyFuzhong')&&(p.marks.qyFuzhong||0)>=1)d.count++;
 if(e==='endPhase'&&c.has(s,'qyFuzhong')&&(p.marks.qyFuzhong||0)>=4){const t=yield* seat(c,s,others(c,s),'负重 · 对一名其他角色造成伤害');if(t!=null){c.voice(s,'qyFuzhong');yield* damage(c,s,t,1);p.marks.qyFuzhong-=4;}}
 if(e==='targetsSpecified'&&c.g.inPlay&&c.g.turn===s&&p.turnMarks.qyXuezhaoBan)noResponse(d.card,p.turnMarks.qyXuezhaoBan);
 if(e==='turnFinished')for(const q of c.g.players){delete q.marks.qyHuoshui;delete q.marks.qyDaojiBan;}
}
function noResponse(k,ss){k.cannotRespondSeats=[...new Set([...(k.cannotRespondSeats||[]),...ss])];}
export function publicState(g,p){return {marks:[...(p.marks.qyXianwei?['险卫 · 互在攻击范围']:[]),...(p.marks.qyFuzhong?['重×'+p.marks.qyFuzhong]:[]),...(p.marks.qyHuoshui!=null?['祸水 · 非锁定技失效']:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyXianwei": [
    "marks.qyXianwei"
  ],
  "qyDaoji": [
    "marks.qyDaojiBan",
    "marks.qyDaojiSeen"
  ],
  "qyFuzhong": [
    "marks.qyFuzhong"
  ],
  "qyXuezhao": [
    "turnMarks.qyXuezhaoSha"
  ],
  "qyHuoshui": [],
  "qyQingcheng": []
};
