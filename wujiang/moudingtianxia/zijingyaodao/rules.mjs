import {cardInfo,isRed,playable,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,many,manySeats,others,own,owners,perTurn,pick,seat,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const color=k=>isRed(k)?'red':['spade','club'].includes(k.suit)||k.color==='black'?'black':null;
const damageCard=k=>['sha','juedou','nanman','wanjian','huogong','shandian'].includes(k.kind);
const suitable=k=>k.kind==='sha'||cardInfo(k.kind)?.type==='trick';
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const amount=(c,s)=>c.has(s,'mzHengye')?c.p(s).marks.mzHengye||0:0;
const allKinds=()=>['sha',...Object.keys(cardInfo).filter(k=>cardInfo(k).type==='trick'&&k!=='wuxie')];
const targetPool=(c,s,k)=>others(c,s).filter(t=>c.inAttackRange(s,t)&&playable(c,s,k,{target:t,singleTarget:true,noLimit:true,ignoreDistance:true,noRecast:true}));
function round(c){if(c.g.mzRound?.round!==(c.g.round||1))c.g.mzRound={round:c.g.round||1,names:[],slashes:{}};return c.g.mzRound;}
export const extraSkillTexts={mzZijin:'自矜：锁定技，当你使用牌后，若此牌未造成过伤害，你弃置一张牌或失去1点体力。'};
export function activeSkills(c,s){const p=c.p(s),out=[];
 if(c.has(s,'mzWuwei')&&(p.turnMarks.mzWuwei||0)<1+(p.turnMarks.mzWuweiBonus||0))for(const col of ['red','black']){const cards=p.hand.filter(k=>color(face(c,s,k))===col);if(cards.length&&playable(c,s,virtual('sha',cards),{noLimit:true,ignoreRange:true}))out.push(active('mzWuwei/'+col,'武威 · 转化全部'+(col==='red'?'红色':'黑色')+'手牌'));}
 if(ready(c,s,'mzJuao')&&costs(c,s).length&&allKinds().some(k=>targetPool(c,s,virtual(k)).length))out.push(active('mzJuao','倨傲'));
 if(c.has(s,'mzTaozhou')&&(!p.marks.mzTaozhouUntil||(c.g.round||1)>=p.marks.mzTaozhouUntil)&&others(c,s).some(t=>c.p(t).hand.length))out.push(active('mzTaozhou','讨州'));
 return out;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;const[key,arg]=id.split('/'),p=c.p(s);
 if(key==='mzWuwei'){const cards=p.hand.filter(k=>color(face(c,s,k))===arg),card={...virtual('sha',cards),mzWuwei:{count:new Set(cards.map(k=>category(face(c,s,k)))).size}},opts={noLimit:true,ignoreRange:true,cancellable:true,confirmUse:function*(){p.turnMarks.mzWuwei=(p.turnMarks.mzWuwei||0)+1;c.voice(s,'mzWuwei');for(const k of cards)c.remove(k,s);return true;}};yield* useCard(c,s,card,opts);}
 if(key==='mzJuao'){const kind=yield* c.choose(s,'倨傲 · 选择视为使用的牌',allKinds().filter(k=>targetPool(c,s,virtual(k)).length).map(k=>({value:k,label:cardInfo(k).name}))),card=virtual(kind),targets=yield* manySeats(c,s,targetPool(c,s,card),'倨傲 · 选择攻击范围内任意名其他角色',others(c,s).length,1),cost=yield* pick(c,s,costs(c,s),'倨傲 · 弃置一张牌');p.turnMarks.mzJuao=true;c.voice(s,'mzJuao');c.discard(cost,s);yield* c.flush();card.mzTargets=targets;card.mzJuaoOwner=s;yield* useCard(c,s,card,{target:targets[0],singleTarget:true,noLimit:true,ignoreDistance:true,noRecast:true});}
 if(key==='mzTaozhou'){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'讨州 · 选择一名有手牌的其他角色'),n=Number(yield* c.choose(s,'讨州 · 秘密选择一个数字',[1,2,3].map(i=>({value:String(i),label:String(i)}))));p.marks.mzTaozhouUntil=(c.g.round||1)+n;c.voice(s,'mzTaozhou');const ks=yield* many(c,t,c.p(t).hand,'讨州 · 可交给其至多三张手牌',0,Math.min(3,c.p(t).hand.length));give(c,t,s,ks);yield* c.flush();if(ks.length>=n){c.draw(s,1);c.draw(t,1);yield* c.flush();}else{const x=n-ks.length;c.p(t).marks.mzTaozhouDamage=(c.p(t).marks.mzTaozhouDamage||0)+x;if(x>=2&&!(c.p(t).extraSkills??=[]).includes('mzZijin'))c.p(t).extraSkills.push('mzZijin');}}
 yield* c.flush();return true;
}
function* wuwei(c,s,d){const options=[{value:'draw',label:'摸一张牌'},{value:'ban',label:'令所有目标本回合非锁定技失效'},{value:'limit',label:'本阶段武威发动次数上限加一'},{value:'done',label:'完成选择'}],used=[];
 for(let i=0;i<d.card.mzWuwei.count;i++){const a=yield* c.choose(s,'武威 · 选择第'+(i+1)+'项效果',options);if(a==='done')break;used.push(a);if(a==='draw'){c.draw(s,1);yield* c.flush();}if(a==='ban')for(const t of d.targets)c.p(t).marks.jieNonLockedBan=(c.p(t).marks.jieNonLockedBan||0)+1;if(a==='limit')c.p(s).turnMarks.mzWuweiBonus=(c.p(s).turnMarks.mzWuweiBonus||0)+1;}
 d.card.mzWuwei.bonus=new Set(used).size===3;
}
function* guanwu(c,s){const candidates=[...c.g.players.flatMap(p=>[...p.equip,...p.judges]),...c.g.discard,...c.g.deck],k=candidates.find(k=>k.kind==='qinglong');c.voice(s,'mzGuanwu');if(k){c.remove(k,s);c.gain(s,k);yield* c.flush();}}
function* actualSlash(c,s,t){if(!c.p(t).alive||!playable(c,s,virtual('sha'),{target:t,noLimit:true}))return;const k=yield* respond(c,s,'sha','威势 · 可对'+c.name(t)+'使用一张杀',{forUse:true,target:t,source:s});if(k)yield* useProvidedSlash(c,s,t,k,{noLimit:true});}
export const shaLimitBonus=(c,s)=>amount(c,s);
export const rangeBonus=(c,s)=>amount(c,s);
export const handLimitBonus=(c,s)=>amount(c,s);
export const ignoresCardDistance=(c,s,t,k)=>suitable(k)&&!!c.p(s).marks.mzJuaoDebts?.length;
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=ignoresCardDistance;
export function* heroHook(c,event,s,d={}){const p=c.p(s),turn=perTurn(c,s),r=round(c);
 if(event==='enterPlayPhase'){c.g.mzPlayEpoch=(c.g.mzPlayEpoch||0)+1;for(const key of ['mzWuwei','mzWuweiBonus','mzJuao'])delete p.turnMarks[key];}
 if(event==='turnBeginning'){if(c.has(s,'mzGuanwu'))yield* guanwu(c,s);if(c.has(s,'mzHengye')&&amount(c,s)>=3){c.voice(s,'mzHengye');yield* c.recover(s);}}
 if(event==='drawPhase')d.count+=amount(c,s);
 if(event==='beforeDealDamage')d.mzHengyeKillVersion=p.marks.mzHengyeKillVersion||0;
 if(event==='afterDealDamage'&&c.has(s,'mzHengye')&&d.mzHengyeKillVersion===(p.marks.mzHengyeKillVersion||0)){c.voice(s,'mzHengye');p.marks.mzHengye=Math.min(3,(p.marks.mzHengye||0)+1);}
 if(event==='death'&&d.source!=null&&c.has(d.source,'mzHengye')){c.p(d.source).marks.mzHengye=0;c.p(d.source).marks.mzHengyeKillVersion=(c.p(d.source).marks.mzHengyeKillVersion||0)+1;}
 if(event==='useCard'){
  if(d.card.mzTargets)d.targets.splice(0,d.targets.length,...d.card.mzTargets.filter(t=>c.p(t).alive&&c.cardTargetAllowed(s,t,d.card)));
  if(d.card.kind==='sha'){r.slashes[s]=(r.slashes[s]||0)+1;if(c.has(s,'mzGuanwu')&&r.slashes[s]%2===0)c.voice(s,'mzGuanwu');}
  if(d.card.mzWuwei)yield* wuwei(c,s,d);
  if(suitable(d.card)&&p.marks.mzJuaoDebts?.length){const owners=[...new Set(p.marks.mzJuaoDebts)];delete p.marks.mzJuaoDebts;d.noShaCount=true;for(const t of owners)if(c.p(t).alive&&!d.targets.includes(t)&&c.canAddTarget(s,t,{...d.card,ignoreDistance:true},d.targets))d.targets.push(t);}
  delete d.card.mzYingbo;
  if(c.has(s,'mzYingbo')&&damageCard(d.card)){c.voice(s,'mzYingbo');d.card.mzYingbo={owner:s,repeated:r.names.includes(cardInfo(d.card.kind).name)};if(!d.card.mzYingbo.repeated)d.noResponse=true;}
  if(c.has(s,'mzZijin'))d.card.mzZijin={owner:s,hurt:false};
  const name=cardInfo(d.card.kind)?.name;if(name&&!r.names.includes(name))r.names.push(name);
 }
 if(event==='targetsSpecified'){
  if(d.card.mzJuaoOwner!=null)for(const t of d.targets)(c.p(t).marks.mzJuaoDebts??=[]).push(d.card.mzJuaoOwner);
  for(const t of d.targets){if(t===s)continue;const target=c.p(t),tm=perTurn(c,t);
   if(c.has(t,'mzWeishi')&&!damageCard(d.card)&&!tm.mzWeishiDefend){const n=Math.ceil(target.hand.length/2),pool=target.hand.filter(k=>c.canDiscard(t,t,k));if(pool.length>=n&&(yield* ask(c,t,'威势 · 弃置半数手牌令此牌对你无效？'))){tm.mzWeishiDefend=true;c.voice(t,'mzWeishi');discard(c,yield* many(c,t,pool,'威势 · 弃置半数手牌',n,n),t);(d.ineffectiveTargets??=[]).push(t);yield* c.flush();}}
   if(c.has(t,'mzHoude')&&c.g.inPlay&&c.g.turn===s){const type=d.card.kind==='sha'&&isRed(d.card)?'redsha':cardInfo(d.card.kind)?.type==='trick'&&color(d.card)==='black'?'blacktrick':null;if(!type)continue;if(!target.marks.mzHoude||target.marks.mzHoude.epoch!==(c.g.mzPlayEpoch||0))target.marks.mzHoude={epoch:c.g.mzPlayEpoch||0,used:[]};const state=target.marks.mzHoude;if(state.used.includes(type))continue;state.used.push(type);const who=type==='redsha'?t:s,pool=field(c,t,who);if(pool.length&&(yield* ask(c,t,'厚德 · 弃置'+(who===t?'你':'使用者')+'的一张牌令此牌对你无效？'))){c.voice(t,'mzHoude');const k=yield* zone(c,t,who,'厚德 · 弃置一张牌');c.discard(k,t);(d.ineffectiveTargets??=[]).push(t);yield* c.flush();}}
  }
 }
 if(event==='beforeDealDamage'&&d.card?.kind==='sha'){
  if(c.has(s,'mzGuanwu'))d.amount+=Math.floor((r.slashes[s]||0)/2);
  if(d.card.mzWuwei?.bonus)d.amount++;
 }
 if(event==='beforeDamage'){
  if(d.card?.mzYingbo?.repeated){d.nature='fire';d.amount++;}
  if(p.marks.mzTaozhouDamage>0){p.marks.mzTaozhouDamage--;d.amount++;}
 }
 if(event==='damageLanded'&&d.card?.mzZijin)d.card.mzZijin.hurt=true;
 if(event==='cardFinished'){
  for(const t of d.targets||[])if(t!==s&&c.p(t).alive&&c.has(t,'mzWeishi')&&damageCard(d.card)&&!perTurn(c,t).mzWeishiAttack&&(yield* ask(c,t,'威势 · 摸两张牌，然后可对使用者使用杀？'))){perTurn(c,t).mzWeishiAttack=true;c.voice(t,'mzWeishi');c.draw(t,2);yield* c.flush();yield* actualSlash(c,t,s);}
  if(d.card.mzYingbo&&!d.card.mzYingbo.repeated){const owner=d.card.mzYingbo.owner,ks=mats(d.card).filter(k=>c.g.discard.some(v=>v.id===k.id));if(c.p(owner).alive&&ks.length){const t=yield* seat(c,owner,others(c,owner),'英博 · 可将结算后的此牌交给其他角色',true);if(t!=null){give(c,owner,t,ks);yield* c.flush();}}}
  if(d.card.mzZijin&&!d.card.mzZijin.hurt&&c.p(s).alive){c.voice(s,'mzZijin');const k=yield* pick(c,s,costs(c,s),'自矜 · 弃置一张牌，否则失去1点体力',true);if(k){c.discard(k,s);yield* c.flush();}else yield* c.loseHp(s);}delete d.card.mzZijin;
 }
}
export const skillState={mzWuwei:['turnMarks.mzWuweiBonus'],mzWeishi:['marks.annualTurn.mzWeishiDefend','marks.annualTurn.mzWeishiAttack'],mzHengye:['marks.mzHengye'],mzHoude:['marks.mzHoude'],mzTaozhou:['marks.mzTaozhouUntil']};
