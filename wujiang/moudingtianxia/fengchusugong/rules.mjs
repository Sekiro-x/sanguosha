import {cardInfo,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,field,give,many,others,own,owners,perTurn,pick,seat,virtual} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const suitable=k=>k.kind==='sha'||cardInfo(k.kind)?.type==='trick';
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const black=k=>!isRed(k)&&['spade','club'].includes(k.suit);
const tricks=()=>Object.keys(cardInfo).filter(k=>cardInfo(k).type==='trick');
const neighbours=(c,s)=>{const order=c.order(s);return order.length>1?[order[1],order.at(-1)]:[];};
const sameName=(a,b)=>cardInfo(a.kind)?.name===cardInfo(b.kind)?.name;
function* renshan(c,s,d){const p=c.p(s),turn=perTurn(c,s),skip=p.marks.mfRenshanDraw||[];if(d.cards.every(k=>skip.includes(k.id))){p.marks.mfRenshanDraw=skip.filter(id=>!d.cards.some(k=>k.id===id));return;}
 if((turn.mfRenshan||0)>=p.hp||!others(c,s).length||!(yield* ask(c,s,'仁善 · 摸一张牌并交给手牌不多于你的一名其他角色一张牌？')))return;turn.mfRenshan=(turn.mfRenshan||0)+1;c.voice(s,'mfRenshan');const before=new Set(p.hand.map(k=>k.id));c.draw(s,1);p.marks.mfRenshanDraw=[...skip,...p.hand.filter(k=>!before.has(k.id)).map(k=>k.id)];yield* c.flush();const targets=others(c,s).filter(t=>c.p(t).hand.length<=p.hand.length);if(!targets.length||!own(p).length)return;const t=yield* seat(c,s,targets,'仁善 · 选择接收牌的角色'),k=yield* pick(c,s,own(p),'仁善 · 交给其一张牌');give(c,s,t,[k]);yield* c.flush();
}
export function activeSkills(c,s){const p=c.p(s);return[
 ...(ready(c,s,'mfYizhi')&&(p.role==='主公'||p.role==='lord')&&c.alive().some(t=>['群','qun'].includes(c.kingdom(t)))?[active('mfYizhi','益治')]:[]),
 ...(c.has(s,'mfZhengong')&&!p.marks.mfZhengong&&costs(c,s).length&&others(c,s).length?[active('mfZhengong','震弓')]:[]),
 ...(ready(c,s,'mfXixing')&&others(c,s).some(t=>c.p(t).hand.length)?[active('mfXixing','悉性')]:[])
];}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;c.voice(s,id);if(id==='mfZhengong'){c.p(s).marks.mfZhengong=true;yield* zhengong(c,s);}else{c.p(s).turnMarks[id]=true;if(id==='mfYizhi'){const targets=c.alive().filter(t=>['群','qun'].includes(c.kingdom(t))),k={...virtual('wugu'),mfTargets:targets};yield* useCard(c,s,k,{target:targets[0],singleTarget:true,noLimit:true});}if(id==='mfXixing'){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'悉性 · 观看一名其他角色手牌'),k=yield* pick(c,s,c.p(t).hand,'悉性 · 观看并获得其中一张牌');give(c,t,s,[k],s);c.p(s).turnMarks.mfXixingNext=t;yield* c.flush();}}yield* c.flush();return true;}
function* zhengong(c,s){const first=yield* pick(c,s,costs(c,s),'震弓 · 选择要弃置的同名牌'),rest=costs(c,s).filter(k=>k!==first&&sameName(face(c,s,k),face(c,s,first))),extra=rest.length?yield* many(c,s,rest,'震弓 · 可继续弃置同名牌',0,rest.length):[];discard(c,[first,...extra],s);yield* c.flush();const distribution={};for(let n=0;n<extra.length+1;n++){const t=yield* seat(c,s,others(c,s),'震弓 · 分配第'+(n+1)+'点伤害');distribution[t]=(distribution[t]||0)+1;}for(const [target,amount] of Object.entries(distribution))if(c.p(Number(target)).alive){c.g.mfZhengongFrame={source:s,target:Number(target)};yield* damage(c,s,Number(target),amount);delete c.g.mfZhengongFrame;}}
function* shedao(c,s,cards){const red=cards.filter(isRed),slashes=cards.filter(k=>k.kind==='sha'),options=[];if(red.length)options.push({value:'red',label:'获得红色牌并弃一张黑色牌，获得牌本回合不计上限'});if(slashes.length)options.push({value:'sha',label:'获得杀，这些杀对你永久视为雷杀'});if(!options.length)return;const choice=yield* c.choose(s,'慑道 · 可选择一项',[...options,{value:'pass',label:'不发动'}]);if(choice==='pass')return;c.voice(s,'mfShedao');const got=choice==='red'?red:slashes;give(c,s,s,got);if(choice==='red')(perTurn(c,s).mfShedaoExempt??=[]).push(...got.map(k=>k.id));else(c.p(s).marks.mfThunderCards??=[]).push(...got.map(k=>k.id));yield* c.flush();if(choice==='red'){const k=yield* pick(c,s,costs(c,s).filter(k=>black(face(c,s,k))),'慑道 · 弃置一张黑色牌');if(k)c.discard(k,s);yield* c.flush();}}
const rangeResolving=new WeakMap();
export function attackRangeIncludes(c,s,t){const mark=c.p(s).marks.mfShibian;if(!c.has(s,'mfShibian')||!mark||mark.round!==(c.g.round||1)||mark.target===t||!c.p(mark.target).alive)return false;const visiting=rangeResolving.get(c)||new Set();if(visiting.has(s))return false;rangeResolving.set(c,visiting);visiting.add(s);try{return c.inAttackRange(mark.target,t);}finally{visiting.delete(s);}}
export const effectiveCard=(c,s,k)=>c.p(s).marks.mfThunderCards?.includes(k.id)?{...k,nature:'thunder'}:k;
export const ignoresCardLimit=(c,s,t,k)=>c.has(s,'mfXunshi')&&k.kind==='sha'&&k.nature==='thunder';
export const ignoreSlashRange=ignoresCardLimit;
function* zhenjian(c,owner,s,d){const m=c.p(owner).marks.mfZhenjian,turn=perTurn(c,owner);if(!m||m.round!==(c.g.round||1)||m.target!==s||turn.mfZhenjian)return;if(d.card.kind===m.kind){turn.mfZhenjian=true;c.voice(owner,'mfZhenjian');c.draw(owner,1);yield* c.flush();return;}const adds=c.alive().filter(t=>!d.targets.includes(t)&&c.canAddTarget(s,t,d.card,d.targets)),removes=d.targets.length>1?d.targets:[],options=[...adds.map(t=>({value:'add:'+t,label:'增加目标 '+c.name(t)})),...removes.map(t=>({value:'remove:'+t,label:'减少目标 '+c.name(t)}))];if(!options.length)return;const answer=yield* c.choose(owner,'缜鉴 · 可调整一个目标',[...options,{value:'pass',label:'不发动'}]);if(answer==='pass')return;c.voice(owner,'mfZhenjian');const [type,id]=answer.split(':'),t=Number(id);if(type==='add')d.targets.push(t);else d.targets.splice(d.targets.indexOf(t),1);}
export function* heroHook(c,event,s,d={}){const p=c.p(s),turn=perTurn(c,s);
 if(event==='enterPlayPhase'){delete p.turnMarks.mfYizhi;delete p.turnMarks.mfXixing;delete p.turnMarks.mfXixingNext;}
 if(event==='afterGainCards'){
  for(const k of d.cards)(c.g.mfCardOwners??={})[k.id]=s;
  if(c.has(s,'mfRenshan'))yield* renshan(c,s,d);
 }
 if(event==='loseCards')for(const k of d.cards)(c.g.mfCardOwners??={})[k.id]=s;
 if(event==='cardsEnteredDiscard'&&c.has(c.g.turn,'mfShedao')){const owner=c.g.turn,ks=d.cards.filter(k=>c.g.mfCardOwners?.[k.id]!=null&&c.g.mfCardOwners[k.id]!==owner&&c.g.discard.some(v=>v.id===k.id));if(ks.length)yield* shedao(c,owner,ks);}
 if(event==='beforeDamage'&&!d.cancelled&&c.has(s,'mfJutu')&&p.hand.length>p.hp){const red=costs(c,s).filter(k=>isRed(face(c,s,k))),k=yield* pick(c,s,red,'据土 · 可弃置一张红色牌防止伤害',true);if(k){c.voice(s,'mfJutu');c.discard(k,s);d.cancelled=true;yield* c.flush();}}
 if(event==='damageLanded'){
  turn.mfHurt=true;
  if(d.mfZhengong)p.marks.jieNonLockedBan=(p.marks.jieNonLockedBan||0)+1;
  if(d.card?.mfXixing?.target===s)c.p(d.card.mfXixing.owner).turnMarks.mfXixing=false;
 }
 if(event==='beforeDealDamage'&&c.g.mfZhengongFrame?.source===s&&c.g.mfZhengongFrame.target===d.target){d.mfZhengong=true;delete c.g.mfZhengongFrame;}
 if(event==='turnEnd')for(const owner of owners(c,'mfJutu'))if(!perTurn(c,owner).mfHurt&&c.p(owner).hand.length<=c.p(owner).hp&&(yield* ask(c,owner,'据土 · 本回合未受伤且手牌不多于体力，摸两张牌？'))){c.voice(owner,'mfJutu');c.draw(owner,2);yield* c.flush();}
 if(event==='roundStart'){
  for(const owner of owners(c,'mfShibian')){delete c.p(owner).marks.mfShibian;const t=yield* seat(c,owner,others(c,owner),'识变 · 可借用一名其他角色攻击范围',true);if(t!=null){c.voice(owner,'mfShibian');c.p(owner).marks.mfShibian={target:t,round:c.g.round||1};}}
  for(const owner of owners(c,'mfZhenjian')){const t=yield* seat(c,owner,others(c,owner),'缜鉴 · 选择一名其他角色');if(t==null)continue;const kind=yield* c.choose(owner,'缜鉴 · 秘密选择普通锦囊牌名',tricks().map(k=>({value:k,label:cardInfo(k).name})));c.voice(owner,'mfZhenjian');c.p(owner).marks.mfZhenjian={target:t,kind,round:c.g.round||1};}
 }
 if(event==='useCard'){
  if(d.card.mfTargets)d.targets.splice(0,d.targets.length,...d.card.mfTargets.filter(t=>c.p(t).alive&&c.cardTargetAllowed(s,t,d.card)));
  if(p.turnMarks.mfXixingNext!=null){d.card.mfXixing={owner:s,target:p.turnMarks.mfXixingNext};delete p.turnMarks.mfXixingNext;}
  if(c.has(s,'mfShibian')&&suitable(d.card)){const m=p.marks.mfShibian;if(m&&m.round===(c.g.round||1)&&c.p(m.target).alive){const ts=others(c,m.target).filter(t=>!d.targets.includes(t)&&c.inAttackRange(m.target,t)&&c.canAddTarget(s,t,{...d.card,ignoreDistance:true},d.targets)),t=yield* seat(c,s,ts,'识变 · 可额外指定借用范围内一名角色为目标',true);if(t!=null){c.voice(s,'mfShibian');d.targets.push(t);}}}
  if(cardInfo(d.card.kind)?.type==='trick')for(const owner of owners(c,'mfZhenjian'))yield* zhenjian(c,owner,s,d);
 }
 if(event==='targetsSpecified'&&suitable(d.card)&&d.targets.length===1){const target=d.targets[0];for(const owner of owners(c,'mfBibu'))if(owner!==s&&neighbours(c,owner).includes(target)){const m=perTurn(c,owner);if((m.mfBibuTargets??=[]).includes(target))continue;m.mfBibuTargets.push(target);if(c.cardTargetAllowed(s,owner,d.card)&&(yield* ask(c,owner,'庇部 · 摸一张牌并将此牌唯一目标改为你？'))){c.voice(owner,'mfBibu');c.draw(owner,1);yield* c.flush();d.targets.splice(0,d.targets.length,owner);break;}}}
 if(event==='cardFinished'&&suitable(d.card))for(const owner of owners(c,'mfBibu'))if(neighbours(c,owner).includes(s)){const m=perTurn(c,owner);if((m.mfBibuUsers??=[]).includes(s))continue;m.mfBibuUsers.push(s);if(yield* ask(c,owner,'庇部 · 摸一张牌，然后可视为使用同名牌？')){c.voice(owner,'mfBibu');c.draw(owner,1);yield* c.flush();const k=virtual(d.card.kind,[],d.card.nature);if(playable(c,owner,k,{noLimit:true}))yield* useCard(c,owner,k,{noLimit:true,cancellable:true});}}
 if(event==='afterDealDamage'&&c.has(s,'mfXunshi')&&d.card?.kind==='sha'&&d.nature==='thunder'){c.voice(s,'mfXunshi');const ks=field(c,d.target,d.target);if(ks.length)c.discard(ks[c.random(ks.length)],d.target);c.draw(s,2);yield* c.flush();}
 if(event==='cardFinished')delete d.card.mfXixing;
 if(event==='discardPhase')for(const id of turn.mfShedaoExempt||[])d.exemptHandIds.add(id);
}
export const skillState={mfRenshan:['marks.annualTurn.mfRenshan'],mfShibian:['marks.mfShibian'],mfBibu:['marks.annualTurn.mfBibuTargets','marks.annualTurn.mfBibuUsers'],mfZhengong:['marks.mfZhengong'],mfZhenjian:['marks.mfZhenjian','marks.annualTurn.mfZhenjian']};
