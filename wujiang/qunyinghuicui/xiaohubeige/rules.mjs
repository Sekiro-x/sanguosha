import {cardInfo,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,give,many,others,own,owners,pick,seat,virtual,zone} from '../../yijiangchengming/shared.mjs';
export {heroes} from './roster.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const boosted=(c,s,type)=>c.p(s).marks.qyZhanyi?.includes(type);
const noResponse=(k,ss)=>k.cannotRespondSeats=[...new Set([...(k.cannotRespondSeats||[]),...ss])];
function* channi(c,s){
 const p=c.p(s),t=yield* seat(c,s,others(c,s),'谗逆 · 交给一名其他角色手牌',true);if(t==null)return;
 const ks=yield* many(c,s,p.hand,'谗逆 · 选择交给的手牌',1,p.hand.length);if(!ks.length)return;
 p.turnMarks.qyChanni=true;c.voice(s,'qyChanni');give(c,s,t,ks);yield* c.flush();
 if(!c.p(t).alive)return;
 const options=c.p(t).hand.filter(k=>playable(c,t,virtual('juedou',[face(c,t,k)]),{noLimit:true}));
 if(!options.length||!(yield* ask(c,t,'谗逆 · 是否将手牌当决斗使用？')))return;
 const selected=yield* many(c,t,options,'谗逆 · 选择决斗材料',1,Math.min(ks.length,options.length));
 const card=virtual('juedou',selected);card.qyChanni={owner:s,user:t,count:selected.length};
 if(playable(c,t,card,{noLimit:true}))yield* useCard(c,t,card,{noLimit:true,virtual:true,cancellable:true,confirmUse:function*(){for(const k of selected)c.remove(k);return true;}});
}
function* zhanyi(c,s){
 const types=['basic','trick','equip'].filter(t=>own(c.p(s)).some(k=>category(face(c,s,k))===t));
 if(!types.length)return;
 const v=yield* c.choose(s,'战意 · 可弃置一种类别的所有牌',[...types.map(value=>({value,label:{basic:'基本牌',trick:'锦囊牌',equip:'装备牌'}[value]})),{value:'pass',label:'不发动'}]);
 if(v==='pass')return;
 const ks=own(c.p(s)).filter(k=>category(face(c,s,k))===v);
 c.voice(s,'qyZhanyi');discard(c,ks,s);c.p(s).marks.qyZhanyi=['basic','trick','equip'].filter(t=>t!==v);yield* c.flush();
}
function* xiongmang(c,s){
 const p=c.p(s),ks=yield* c.chooseCards(s,'雄莽 · 选择花色各不相同的手牌',p.hand,{min:1,max:Math.min(4,p.hand.length),compatible:(a,b)=>face(c,s,a).suit!==face(c,s,b).suit,cancelLabel:'取消'});
 if(!ks.length)return;
 const card=virtual('sha',ks);card.qyXiongmang={owner:s,hit:false};
 if(!playable(c,s,card))return;
 yield* useCard(c,s,card,{virtual:true,cancellable:true,confirmUse:function*(){c.voice(s,'qyXiongmang');for(const k of ks)c.remove(k);return true;}});
}
function* choutao(c,s,source,card,targets,d){
 if(!c.p(source)?.alive||!own(c.p(source)).length)return;
 if(!(yield* ask(c,s,'仇讨 · 是否弃置杀使用者一张牌，令目标不能响应？')))return;
 const k=yield* zone(c,s,source,'仇讨 · 弃置一张牌');if(!k)return;
 c.voice(s,'qyChoutao');c.discard(k,s);noResponse(card,targets);
 if(source===s)d.noShaCount=true;
 yield* c.flush();
}
export function activeSkills(c,s){
 const p=c.p(s),out=[];
 if(c.has(s,'qyChanni')&&!p.turnMarks.qyChanni&&p.hand.length&&others(c,s).length)out.push(active('qyChanni','谗逆'));
 if(c.has(s,'qyXiongmang')&&p.hand.length&&p.hand.some(k=>playable(c,s,{...virtual('sha',[k]),qyXiongmang:{owner:s}})))out.push(active('qyXiongmang','雄莽'));
 return out;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(a=>a.value==='skill:'+id))return false;if(id==='qyChanni')yield* channi(c,s);else if(id==='qyXiongmang')yield* xiongmang(c,s);else return false;return true;}
export const extraSlashTargets=(c,s,k)=>k?.qyXiongmang?Math.max(0,k.subcards.length-1):0;
export const shaLimitBonus=(c,s)=>c.p(s).turnMarks.qyXiongmangBonus||0;
export const ignoresCardDistance=(c,s,t,k)=>boosted(c,s,'basic')&&category(k)==='basic';
export const ignoreSlashRange=ignoresCardDistance;
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='turnBeginning'){delete p.marks.qyZhanyi;delete p.turnMarks.qyXiangshuDamage;}
 if(e==='enterPlayPhase'){delete p.turnMarks.qyChanni;delete p.turnMarks.qyXiongmangBonus;if(c.has(s,'qyZhanyi'))yield* zhanyi(c,s);}
 if(e==='useCard'&&boosted(c,s,'trick')&&category(d.card)==='trick'){c.voice(s,'qyZhanyi');c.draw(s,1);yield* c.flush();}
 if(e==='beforeUseTargets'&&boosted(c,s,'basic')&&category(d.card)==='basic')d.card={...d.card,qyZhanyiBasic:true};
 if(e==='useCard'&&boosted(c,s,'basic')&&category(d.card)==='basic')d.card.qyZhanyiBasic=true;
 if(e==='beforeDealDamage'&&d.card?.qyZhanyiBasic)d.amount++;
 if(e==='beforeRecover'&&d.source!=null&&boosted(c,d.source,'basic')&&category(d.card||{})==='basic')d.amount++;
 if(e==='equipmentPlaced'&&boosted(c,s,'equip')){
  const ts=others(c,s).filter(t=>own(c.p(t)).some(k=>c.canDiscard(s,t,k)));
  const t=yield* seat(c,s,ts,'战意 · 可令一名其他角色弃置一张牌',true);
  if(t!=null){const k=yield* zone(c,s,t,'战意 · 选择弃置牌');if(k){c.voice(s,'qyZhanyi');c.discard(k,t);yield* c.flush();}}
 }
 if(e==='discardPhase'&&boosted(c,s,'trick'))for(const k of p.hand)if(category(face(c,s,k))==='trick')d.exemptHandIds.add(k.id);
 if(e==='targetsSpecified'&&d.card?.kind==='sha'&&c.has(s,'qyChoutao'))yield* choutao(c,s,s,d.card,d.targets,d);
 if(e==='afterSlashTarget'&&d.source!==s&&c.has(s,'qyChoutao'))yield* choutao(c,s,d.source,d.card,[s],d);
 if(e==='damageLanded'){
  if(d.card?.qyXiongmang)d.card.qyXiongmang.hit=true;
  if(d.source!=null)c.p(d.source).turnMarks.qyXiangshuDamage=(c.p(d.source).turnMarks.qyXiangshuDamage||0)+d.amount;
 }
 if(e==='damageFinished'&&d.card?.qyChanni){
  const a=d.card.qyChanni;
  if(d.source===a.user&&c.p(a.user).alive){c.draw(a.user,a.count);yield* c.flush();}
  if(d.target===a.user&&c.p(a.owner).alive){discard(c,[...c.p(a.owner).hand],a.owner);yield* c.flush();}
 }
 if(e==='cardFinished'&&d.card?.qyXiongmang){
  const a=d.card.qyXiongmang;delete d.card.qyXiongmang;
  if(c.p(a.owner).alive){if(a.hit)c.p(a.owner).turnMarks.qyXiongmangBonus=(c.p(a.owner).turnMarks.qyXiongmangBonus||0)+1;else if(c.p(a.owner).maxHp>1)yield* c.loseMaxHp(a.owner,1);}
 }
 if(e==='endPhase'){
  if(c.has(s,'qyXiangshu')&&!p.marks.qyXiangshuUsed&&p.turnMarks.qyXiangshuDamage){
   const t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hp<c.p(t).maxHp),'襄戍 · 可令一名受伤角色回复并摸牌',true);
   if(t!=null){p.marks.qyXiangshuUsed=true;c.voice(s,'qyXiangshu');const n=Math.min(5,p.turnMarks.qyXiangshuDamage);yield* c.recover(t,n);if(c.p(t).alive)c.draw(t,n);yield* c.flush();}
  }
  for(const o of owners(c,'qyNifu')){
   c.voice(o,'qyNifu');const q=c.p(o);
   if(q.hand.length<3)c.draw(o,3-q.hand.length);
   else if(q.hand.length>3){const ks=yield* many(c,o,q.hand,'匿伏 · 将手牌弃至三张',q.hand.length-3,q.hand.length-3);discard(c,ks,o);}
   yield* c.flush();
  }
 }
}
export function publicState(g,p){return {marks:[...(p.marks.qyZhanyi?['战意 · '+p.marks.qyZhanyi.join('/')]:[]),...(p.marks.qyXiangshuUsed?['襄戍已用']:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyChanni": [],
  "qyNifu": [],
  "qyZhanyi": [
    "marks.qyZhanyi"
  ],
  "qyXiongmang": [
    "turnMarks.qyXiongmangBonus"
  ],
  "qyChoutao": [],
  "qyXiangshu": [
    "marks.qyXiangshuUsed",
    "turnMarks.qyXiangshuDamage"
  ]
};
