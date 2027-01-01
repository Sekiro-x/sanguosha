import {cardInfo,damage,isRed,playable,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,many,others,own,owners,perTurn,pick,seat,show,virtual} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const damageCard=k=>['sha','juedou','nanman','wanjian','huogong','shandian'].includes(k.kind);
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const nonbasic=(c,s)=>own(c.p(s)).filter(k=>category(face(c,s,k))!=='basic');
const lingshuReady=(c,s)=>c.has(s,'mqLingshu')&&!perTurn(c,s).mqDamage&&nonbasic(c,s).length;
function history(c){if(c.g.mqHistory?.serial!==(c.g.turnSerial||0))c.g.mqHistory={serial:c.g.turnSerial||0,cards:[]};return c.g.mqHistory;}
export function activeSkills(c,s){const out=[];for(const key of ['mqZuojun','mqYaozuo'])if(ready(c,s,key))out.push(active(key,key==='mqZuojun'?'佐军':'邀作'));if(lingshuReady(c,s))for(const kind of ['sha','tao','jiu'])if(playable(c,s,virtual(kind,[nonbasic(c,s)[0]])))out.push(active('mqLingshu/'+kind,'领戍 · 非基本牌当'+cardInfo(kind).name));return out;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;const[key,arg]=id.split('/');if(key==='mqLingshu'){const k=yield* pick(c,s,nonbasic(c,s),'领戍 · 选择转换的非基本牌');yield* useCard(c,s,virtual(arg,[face(c,s,k)]),{cancellable:true,confirmUse:function*(){c.voice(s,key);c.remove(k,s);return true;}});}else{c.p(s).turnMarks[key]=true;c.voice(s,key);if(key==='mqZuojun')yield* zuojun(c,s);if(key==='mqYaozuo')yield* yaozuo(c,s);}yield* c.flush();return true;}
function* zuojun(c,s){const t=yield* seat(c,s,c.alive(),'佐军 · 令一名角色摸三张牌'),initial=c.draw(t,3);yield* c.flush();const choice=yield* c.choose(t,'佐军 · 选择一项',[{value:'hold',label:'这些牌至下回合结束不能使用且不计上限'},{value:'play',label:'失去1点体力并再摸一张，使用所摸任意牌后弃余牌'}]);if(choice==='hold'){(c.p(t).marks.mqZuojunBan??=[]).push({ids:initial.map(k=>k.id),active:false});return;}yield* c.loseHp(t);if(!c.p(t).alive)return;const cards=[...initial,...c.draw(t,1)];yield* c.flush();while(c.p(t).alive){const pool=cards.filter(k=>c.p(t).hand.some(v=>v.id===k.id)&&playable(c,t,face(c,t,k),{noLimit:true})),k=yield* pick(c,t,pool,'佐军 · 可使用刚摸到的牌',true);if(!k)break;yield* useCard(c,t,face(c,t,k),{noLimit:true});}discard(c,cards.filter(k=>c.p(t).hand.some(v=>v.id===k.id)&&c.canDiscard(t,t,k)),t);yield* c.flush();}
function* wankangEnd(c,s){const p=c.p(s),m=perTurn(c,s);if(!m.mqWankang)return;delete m.mqWankang;const attackers=[...new Set(m.mqAttackers||[])];if(attackers.some(t=>!c.p(t).alive))p.marks.mqKang=0;while(p.alive){const ts=attackers.filter(t=>c.p(t).alive&&playable(c,s,virtual('sha'),{target:t,noLimit:true})),t=yield* seat(c,s,ts,'顽抗 · 可对本回合伤害来源使用杀，剩余抗'+(p.marks.mqKang||0),true);if(t==null)break;const k=yield* respond(c,s,'sha','顽抗 · 使用杀抵消一个抗',{forUse:true,target:t,source:s});if(!k)break;p.marks.mqKang=Math.max(0,(p.marks.mqKang||0)-1);yield* useProvidedSlash(c,s,t,k,{noLimit:true});if(attackers.some(t=>!c.p(t).alive))p.marks.mqKang=0;}if(p.alive&&p.marks.mqKang>0)yield* c.kill(s,null);}
function* moyou(c,s){if(!(yield* ask(c,s,'谟猷 · 累计两张牌结算，摸三张且本回合无距离限制，然后弃一种花色手牌？')))return;const p=c.p(s),m=perTurn(c,s);c.voice(s,'mqMoyou');m.mqMoyouRange=true;c.draw(s,3);yield* c.flush();const suits=[...new Set(p.hand.map(k=>face(c,s,k).suit).filter(Boolean))];if(suits.length){const suit=yield* c.choose(s,'谟猷 · 弃置一种花色的所有手牌',suits.map(v=>({value:v,label:{spade:'黑桃',heart:'红桃',club:'梅花',diamond:'方块'}[v]})));discard(c,p.hand.filter(k=>face(c,s,k).suit===suit&&c.canDiscard(s,s,k)),s);yield* c.flush();}if(new Set(p.hand.map(k=>category(face(c,s,k)))).size<3){m.mqMoyouBasic=true;m.mqMoyouTrick=true;}}
function* yaozuo(c,s){const offers=new Map(others(c,s).map(t=>[t,[...own(c.p(t)).map(k=>({value:k.id,card:k.id,label:'交出 '+c.label(k)})),{value:'pass',label:'不给牌'}]])),answers=yield* c.chooseSimultaneous('邀作 · 同时秘密决定是否交出一张牌',offers,{timeoutValue:'pass'});let first=null;
 for(const answer of answers){const t=answer.seat,k=own(c.p(t)).find(k=>k.id===answer.value);if(k){if(first==null)first=t;(c.p(s).marks.mqYaozuoExempt??=[]).push(k.id);give(c,t,s,[k]);}else(perTurn(c,s).mqYaozuoDamage??=[]).push(t);}yield* c.flush();if(first!=null&&c.p(first).alive){const t=yield* seat(c,first,c.alive().filter(t=>t!==s&&t!==first),'邀作 · 首位给牌者选择另一名其他角色发动撰文');if(t!=null)yield* zhuanwen(c,s,t);}}
function* zhuanwen(c,s,fixed=null){const n=Math.min(5,c.p(s).hand.length);if(!n)return;const cards=Array.from({length:Math.min(n,c.g.deck.length+c.g.discard.length)},()=>c.takeTop());show(c,s,cards);const t=fixed??(yield* seat(c,s,c.alive(),'撰文 · 选择一名角色')),opts={target:t,singleTarget:true,noLimit:true},damaging=cards.filter(k=>damageCard(k)&&playable(c,s,k,opts)),peaceful=cards.filter(k=>!damageCard(k)),choices=[];if(damaging.length)choices.push({value:'damage',label:'对其使用展示牌中的伤害牌'});if(peaceful.length)choices.push({value:'give',label:'令其获得展示牌中的非伤害牌'});if(choices.length){const choice=yield* c.choose(s,'撰文 · 选择一项',choices);c.voice(s,'mqZhuanwen');if(choice==='give')give(c,s,t,peaceful);else for(const k of damaging)if(c.p(s).alive&&c.p(t).alive&&playable(c,s,k,opts))yield* useCard(c,s,k,{...opts,fromPile:cards});}for(const k of cards)if(!c.isPlaced(k.id))c.discard(k);yield* c.flush();}
export function respondOptions(c,s,kind){return lingshuReady(c,s)&&['sha','shan','tao','jiu'].includes(kind)?[{value:'skill:mqLingshu',label:'领戍 · 非基本牌当'+cardInfo(kind).name}]:[];}
export function* respondSkill(c,s,kind,id){if(id!=='skill:mqLingshu'||!respondOptions(c,s,kind).length)return null;const k=yield* pick(c,s,nonbasic(c,s),'领戍 · 选择转换的非基本牌');c.voice(s,'mqLingshu');c.remove(k,s);yield* c.flush();return virtual(kind,[face(c,s,k)]);}
export const cardAllowed=(c,s,k,mode)=>mode!=='use'||!(c.p(s).marks.mqZuojunBan||[]).some(v=>mats(k).some(k=>v.ids.includes(k.id)));
export const ignoresCardDistance=(c,s)=>!!perTurn(c,s).mqMoyouRange;
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=(c,s,t,k)=>cardInfo(k.kind)?.type==='basic'&&!!perTurn(c,s).mqMoyouBasic;
export const drawCountBonus=(c,s)=>c.has(s,'mqShiao')?perTurn(c,s).mqShiao||0:0;
export function* heroHook(c,event,s,d={}){const p=c.p(s),m=perTurn(c,s),h=history(c);
 if(event==='enterPlayPhase'){delete p.turnMarks.mqZuojun;delete p.turnMarks.mqYaozuo;}
 if(event==='turnBeginning')for(const mark of p.marks.mqZuojunBan||[])mark.active=true;
 if(event==='turnFinished')p.marks.mqZuojunBan=(p.marks.mqZuojunBan||[]).filter(v=>!v.active);
 if(event==='useCard'){
  for(const k of mats(d.card)){(c.g.mqUsedCards??={})[k.id]={owner:s,hurt:false};(c.g.mqCardOwners??={})[k.id]=s;}
  if(cardInfo(d.card.kind)?.type==='basic'&&m.mqMoyouBasic){delete m.mqMoyouBasic;d.noShaCount=true;d.noJiuCount=true;}
  if(['trick','delay'].includes(cardInfo(d.card.kind)?.type)&&m.mqMoyouTrick){delete m.mqMoyouTrick;d.noResponse=true;}
 }
 if(event==='damageLanded'){
  for(const k of mats(d.card))if(c.g.mqUsedCards?.[k.id])c.g.mqUsedCards[k.id].hurt=true;
  if(d.source!=null&&!m.mqAttackers?.includes(d.source))(m.mqAttackers??=[]).push(d.source);
  for(const t of [...new Set([s,d.source].filter(t=>t!=null))])if(!perTurn(c,t).mqDamage){perTurn(c,t).mqDamage=true;if(c.has(t,'mqLingshu')){const pool=h.cards.filter(k=>c.g.discard.some(v=>v.id===k.id));if(pool.length&&(yield* ask(c,t,'领戍 · 首次造成或受到伤害，获得一张本回合弃牌堆中的随机牌？'))){c.voice(t,'mqLingshu');give(c,t,t,[pool[c.random(pool.length)]]);yield* c.flush();}}}
 }
 if(event==='beforeDealDamage'&&m.mqYaozuoDamage?.includes(d.target)){m.mqYaozuoDamage=m.mqYaozuoDamage.filter(t=>t!==d.target);d.amount++;}
 if(event==='loseCards'){
  for(const k of d.cards)(c.g.mqCardOwners??={})[k.id]=s;
  if(d.cards.some(k=>k.id===m.mqMuwangDebt)){delete m.mqMuwangDebt;const k=yield* pick(c,s,costs(c,s),'暮往 · 失去收回的牌后弃一张牌');if(k)c.discard(k,s);yield* c.flush();}
  p.marks.mqYaozuoExempt=(p.marks.mqYaozuoExempt||[]).filter(id=>!d.cards.some(k=>k.id===id));
 }
 if(event==='afterGainCards')for(const k of d.cards){(c.g.mqCardOwners??={})[k.id]=s;delete(c.g.mqUsedCards||{})[k.id];}
 if(event==='cardsDiscarded'&&c.has(s,'mqShiao')){const n=d.cards.filter(k=>cardInfo(k.kind)?.type!=='equip').length;if(n){c.voice(s,'mqShiao');m.mqShiao=(m.mqShiao||0)-n;}}
 if(event==='cardsEnteredDiscard'){
  h.cards.push(...d.cards);
  for(const owner of c.alive()){
   const ownCards=d.cards.filter(k=>c.g.mqCardOwners?.[k.id]===owner),mark=perTurn(c,owner);
   if(c.has(owner,'mqShiao')){const n=ownCards.filter(k=>cardInfo(k.kind)?.type!=='equip'&&c.g.mqUsedCards?.[k.id]?.hurt).length;if(n){c.voice(owner,'mqShiao');mark.mqShiao=(mark.mqShiao||0)+n;}}
   if(c.has(owner,'mqMuwang')&&!mark.mqMuwang){const ks=ownCards.filter(k=>['basic','trick'].includes(cardInfo(k.kind)?.type));if(ks.length){mark.mqMuwang=true;const pool=ks.filter(k=>c.g.discard.some(v=>v.id===k.id));if(pool.length){const k=pool[c.random(pool.length)];mark.mqMuwangDebt=k.id;c.voice(owner,'mqMuwang');give(c,owner,owner,[k]);yield* c.flush();}}}
  }
  for(const k of d.cards){delete(c.g.mqCardOwners||{})[k.id];delete(c.g.mqUsedCards||{})[k.id];}
 }
 if(event==='dying'&&c.has(s,'mqWankang')&&(yield* ask(c,s,'顽抗 · 回复一点体力，获得抗并摸两张牌；回合末须使用杀抵消抗？'))){c.voice(s,'mqWankang');yield* c.recover(s);p.marks.mqKang=(p.marks.mqKang||0)+1;m.mqWankang=true;c.draw(s,2);yield* c.flush();}
 if(event==='death')for(const owner of c.alive())if(perTurn(c,owner).mqAttackers?.includes(s))c.p(owner).marks.mqKang=0;
 if(event==='turnEnd')for(const owner of c.alive())yield* wankangEnd(c,owner);
 if(event==='cardFinished'){m.mqFinished=(m.mqFinished||0)+1;if(c.has(s,'mqMoyou')&&m.mqFinished===2)yield* moyou(c,s);}
 if(event==='endPhase'&&c.has(s,'mqZhuanwen')&&p.hand.length&&(yield* ask(c,s,'撰文 · 展示牌堆顶至多五张牌并使用伤害牌或分配非伤害牌？')))yield* zhuanwen(c,s);
 if(event==='discardPhase')for(const id of [...(p.marks.mqZuojunBan||[]).flatMap(v=>v.ids),...p.marks.mqYaozuoExempt||[]])d.exemptHandIds.add(id);
}
export const skillState={mqMuwang:['marks.annualTurn.mqMuwang'],mqMoyou:['marks.annualTurn.mqMoyouRange','marks.annualTurn.mqMoyouBasic','marks.annualTurn.mqMoyouTrick']};
