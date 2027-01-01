import {cardInfo,damage,equipmentSlot,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,field,give,many,manySeats,others,own,owners,perTurn,pick,seat,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const damageCard=k=>['sha','juedou','nanman','wanjian','huogong','shandian'].includes(k.kind);
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const equipSlots={weapon:'武器栏',armor:'防具栏',offhorse:'进攻坐骑栏',defhorse:'防御坐骑栏',treasure:'宝物栏'};
function history(c){if(c.g.mwHistory?.serial!==(c.g.turnSerial||0))c.g.mwHistory={serial:c.g.turnSerial||0,cards:[]};return c.g.mwHistory;}
const douweiTargets=(c,s,k)=>others(c,s).filter(t=>c.inAttackRange(t,s)&&playable(c,s,k,{target:t,singleTarget:true,noLimit:true,ignoreDistance:true}));
export function activeSkills(c,s){return[
 ...(ready(c,s,'mwZhanban')?[active('mwZhanban','斩绊')]:[]),
 ...(ready(c,s,'mwXianju')&&others(c,s).some(t=>c.inAttackRange(s,t)&&field(c,s,t,{gain:true}).length)?[active('mwXianju','险拒')]:[]),
 ...(ready(c,s,'mwDouwei')&&costs(c,s).some(k=>damageCard(face(c,s,k))&&douweiTargets(c,s,virtual(face(c,s,k).kind)).length)?[active('mwDouwei','斗围')]:[])
];}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;c.voice(s,id);if(id==='mwZhanban'){c.p(s).turnMarks[id]=true;yield* zhanban(c,s);}if(id==='mwXianju'){c.p(s).turnMarks[id]=true;for(const t of others(c,s).filter(t=>c.inAttackRange(s,t))){const k=yield* zone(c,s,t,'险拒 · 获得攻击范围内角色一张牌',{gain:true});if(k)give(c,t,s,[k],s);yield* c.flush();}c.p(s).turnMarks.mwXianjuDebt=true;}if(id==='mwDouwei')yield* douwei(c,s);yield* c.flush();return true;}
function* zhanban(c,s){const p=c.p(s),options=[{value:'none',label:'不摸牌或弃牌'},...[1,2,3].map(n=>({value:'draw:'+n,label:'摸'+n+'张牌'}))];for(let n=1;n<=Math.min(3,costs(c,s).length);n++)options.push({value:'discard:'+n,label:'弃置'+n+'张牌'});const selected=yield* c.choose(s,'斩绊 · 先调整自己的牌',options),[type,num]=selected.split(':'),n=Number(num);if(type==='draw')c.draw(s,n);if(type==='discard')discard(c,yield* many(c,s,costs(c,s),'斩绊 · 选择弃置的牌',n,n),s);yield* c.flush();let exclude=[];if(c.has(s,'mwTiancheng')&&['主公','lord'].includes(p.role)){exclude=yield* manySeats(c,s,others(c,s).filter(t=>['群','qun'].includes(c.kingdom(t))),'天承 · 可排除任意群势力角色',others(c,s).length);if(exclude.length)c.voice(s,'mwTiancheng');}const count=p.hand.length;
 for(const t of others(c,s).filter(t=>!exclude.includes(t))){const target=c.p(t),delta=target.hand.length-count;if(delta>0){const ks=target.hand.filter(k=>c.canDiscard(t,t,k)),n=Math.min(delta,ks.length);discard(c,yield* many(c,t,ks,'斩绊 · 将手牌弃至'+count+'张',n,n),t);yield* c.flush();if(n)c.draw(t,3);yield* c.flush();}else if(delta<0){c.draw(t,-delta);yield* c.flush();const ks=costs(c,t),n=Math.min(3,ks.length);discard(c,yield* many(c,t,ks,'斩绊 · 因此摸牌后弃置三张牌',n,n),t);yield* c.flush();}else yield* damage(c,s,t);}
}
function* yingjia(c,s,d){const mark=perTurn(c,s),targets=(d.targets||[]).filter(t=>t!==s&&c.p(t).alive);if(!targets.length)return;(mark.mwYingjiaTargets??=[]).push(...targets);c.voice(s,'mwYingjia');if(!others(c,s).every(t=>c.distance(s,t)===1))return;const options=others(c,s).filter(t=>!mark.mwYingjiaExchanged?.includes(t)&&c.p(t).hand.length),t=yield* seat(c,s,options,'迎驾 · 可获得一名其他角色所有手牌后交还等量牌',true);if(t==null)return;(mark.mwYingjiaExchanged??=[]).push(t);const cards=[...c.p(t).hand],n=cards.length;give(c,t,s,cards,s);yield* c.flush();const ks=own(c.p(s)),count=Math.min(n,ks.length);give(c,s,t,yield* many(c,s,ks,'迎驾 · 交给其'+n+'张牌',count,count));yield* c.flush();}
function* zhubo(c,s,actor,d,mode){const mark=perTurn(c,s);if(mark.mwZhubo)return;const p=c.p(s),ownMode=p.marks.mwZhuboMode==='self',received=p.marks.mwZhuboMode==='received';if(ownMode){if(actor!==s||c.g.turn===s)return;}else{if(mode!==(received?'received':'dealt')||(c.g.turn===actor&&c.g.inPlay))return;}if(!(yield* ask(c,s,'逐波 · '+(ownMode?'':'失去1点体力，')+'选择摸牌或令伤害增加？')))return;mark.mwZhubo=true;c.voice(s,'mwZhubo');if(!ownMode)yield* c.loseHp(s);if(!p.alive)return;const v=yield* c.choose(s,'逐波 · 选择一项',[{value:'draw',label:'你与触发角色各摸两张牌'},{value:'damage',label:'此伤害加一'}]);if(v==='damage')d.amount++;else{c.draw(s,2);c.draw(actor,2);yield* c.flush();}}
function* xieshi(c,s){const mark=perTurn(c,s);if(mark.mwStartHand==null||mark.mwStartHand===c.p(s).hand.length)return;const kinds=[...new Set(history(c).cards.filter(k=>['basic','trick'].includes(cardInfo(k.kind)?.type)).map(k=>k.kind))].filter(k=>playable(c,s,virtual(k),{noLimit:true}));if(!kinds.length)return;const kind=yield* c.choose(s,'挟势 · 可视为使用本回合进入弃牌堆的牌',[...kinds.map(k=>({value:k,label:cardInfo(k).name})),{value:'pass',label:'不发动'}]);if(kind==='pass')return;yield* useCard(c,s,virtual(kind),{noLimit:true,cancellable:true,confirmUse:function*(){c.voice(s,'mwXieshi');return true;}});}
function* baojia(c,owner,target,d){const p=c.p(owner),mark=perTurn(c,owner);if((mark.mwBaojiaSeen??=[]).includes(target))return;mark.mwBaojiaSeen.push(target);const slots=Object.keys(equipSlots).filter(k=>!p.disabledSlots?.includes(k));if(!slots.length)return;const slot=yield* c.choose(owner,'保驾 · 可废除一个装备栏防止本次伤害',[...slots.map(k=>({value:k,label:equipSlots[k]})),{value:'pass',label:'不发动'}]);if(slot==='pass')return;c.voice(owner,'mwBaojia');(p.disabledSlots??=[]).push(slot);discard(c,p.equip.filter(k=>equipmentSlot(k)===slot),owner);(p.marks.mwBaojiaCollect??=[]).push(...mats(d.card).map(k=>k.id));d.cancelled=true;yield* c.flush();}
function* douwei(c,s){const cost=yield* pick(c,s,costs(c,s).filter(k=>damageCard(face(c,s,k))&&douweiTargets(c,s,virtual(face(c,s,k).kind)).length),'斗围 · 弃置一张伤害牌'),f=face(c,s,cost),card={...virtual(f.kind,[],f.nature),mwDouwei:s},targets=yield* manySeats(c,s,douweiTargets(c,s,card),'斗围 · 选择攻击范围包含你的任意名其他角色',others(c,s).length,1);c.discard(cost,s);yield* c.flush();card.mwTargets=targets;yield* useCard(c,s,card,{target:targets[0],singleTarget:true,noLimit:true,ignoreDistance:true});}
export function fixedDistance(c,from,to){if(perTurn(c,from).mwYingjiaTargets?.includes(to)||perTurn(c,to).mwYingjiaTargets?.includes(from))return 1;}
export function* heroHook(c,event,s,d={}){const p=c.p(s),turn=perTurn(c,s),h=history(c);
 if(event==='gameStart'&&c.has(s,'mwBaojia')){const t=yield* seat(c,s,others(c,s),'保驾 · 选择保护的另一名角色');if(t!=null){p.marks.mwBaojiaTarget=t;c.voice(s,'mwBaojia');}}
 if(event==='turnBeginning')for(const t of c.alive())perTurn(c,t).mwStartHand=c.p(t).hand.length;
 if(event==='enterPlayPhase'){delete p.turnMarks.mwZhanban;delete p.turnMarks.mwXianju;delete p.turnMarks.mwXianjuDebt;}
 if(event==='afterPlayPhase'&&p.turnMarks.mwXianjuDebt){delete p.turnMarks.mwXianjuDebt;const n=Math.min(others(c,s).filter(t=>!c.inAttackRange(s,t)).length,costs(c,s).length);if(n)discard(c,yield* many(c,s,costs(c,s),'险拒 · 弃置攻击范围外角色数的牌',n,n),s);yield* c.flush();}
 if(event==='useCard'&&d.card.mwTargets)d.targets.splice(0,d.targets.length,...d.card.mwTargets.filter(t=>c.p(t).alive&&c.cardTargetAllowed(s,t,d.card)));
 if(event==='cardFinished'&&c.alive().some(t=>c.p(t).marks.mwBaojiaCollect?.length))yield* c.flush();
 if(event==='cardFinished'&&c.has(s,'mwYingjia'))yield* yingjia(c,s,d);
 if(event==='turnEnd')for(const owner of owners(c,'mwChensheng'))if(owner!==s){const unique=t=>others(c,t).every(v=>c.p(t).hand.length>c.p(v).hand.length);if(!unique(owner)&&!unique(s)&&(yield* ask(c,owner,'沉声 · 你与回合角色均非手牌唯一最多，摸两张牌？'))){c.voice(owner,'mwChensheng');c.draw(owner,2);yield* c.flush();}}
 if(event==='beforeDealDamage')for(const owner of owners(c,'mwZhubo'))yield* zhubo(c,owner,s,d,'dealt');
 if(event==='beforeDamage'){
  for(const owner of owners(c,'mwZhubo'))yield* zhubo(c,owner,s,d,'received');
  if(d.card&&!d.cancelled)for(const owner of owners(c,'mwBaojia'))if((s===owner||c.p(owner).marks.mwBaojiaTarget===s)&&!d.cancelled)yield* baojia(c,owner,s,d);
 }
 if(event==='cardsEnteredDiscard'){
  h.cards.push(...d.cards);
  for(const owner of c.alive()){const ids=c.p(owner).marks.mwBaojiaCollect||[],ks=d.cards.filter(k=>ids.includes(k.id)&&c.g.discard.some(v=>v.id===k.id));if(ks.length){c.p(owner).marks.mwBaojiaCollect=ids.filter(id=>!ks.some(k=>k.id===id));give(c,owner,owner,ks);yield* c.flush();}}
 }
 if(event==='endPhase')for(const owner of owners(c,'mwXieshi'))if(owner!==s)yield* xieshi(c,owner);
 if(event==='dying'){
  for(const owner of owners(c,'mwQijue'))if(!c.p(owner).marks.mwQijue&&p.hp<=0&&(yield* ask(c,owner,'歧抉 · 令其回复两点体力并摸两张牌，改写逐波？'))){c.p(owner).marks.mwQijue=true;c.p(owner).marks.mwZhuboMode=s===owner?'self':'received';c.voice(owner,'mwQijue');yield* c.recover(s,2);c.draw(s,2);yield* c.flush();}
  const owner=d.card?.mwDouwei;if(owner!=null&&c.p(owner).alive){c.p(owner).turnMarks.mwDouwei=true;yield* c.recover(owner);const disabled=c.p(owner).disabledSlots||[];if(disabled.length){const slot=yield* c.choose(owner,'斗围 · 恢复一个装备栏',disabled.map(k=>({value:k,label:equipSlots[k]})));c.p(owner).disabledSlots=disabled.filter(k=>k!==slot);}}
 }
}
export const skillState={mwYingjia:['marks.annualTurn.mwYingjiaTargets','marks.annualTurn.mwYingjiaExchanged'],mwZhubo:['marks.annualTurn.mwZhubo','marks.mwZhuboMode'],mwQijue:['marks.mwQijue'],mwBaojia:['marks.mwBaojiaTarget','marks.annualTurn.mwBaojiaSeen']};
