import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,give,many,others,own,owners,perTurn,pick,seat,show,virtual} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const damageCard=k=>['sha','juedou','nanman','wanjian','huogong','shandian'].includes(k.kind);
const suitable=k=>k.kind==='sha'||cardInfo(k.kind)?.type==='trick';
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const rankN=n=>({A:1,J:11,Q:12,K:13}[n]||Number(n)||0);
export function activeSkills(c,s){return ['mpGaojian','mpQuzhou'].filter(k=>ready(c,s,k)).map(k=>active(k,k==='mpGaojian'?'告谏':'趋舟'));}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;c.p(s).turnMarks[id]=true;c.voice(s,id);if(id==='mpGaojian')yield* gaojian(c,s);if(id==='mpQuzhou')yield* quzhou(c,s);yield* c.flush();return true;}
function* shizha(c,s){const m=perTurn(c,s);if(m.mpShizha||!(yield* ask(c,s,'识诈 · 观看牌堆顶三张牌并获得一张，秘密记录牌名？')))return;m.mpShizha=true;c.voice(s,'mpShizha');const top=Array.from({length:Math.min(3,c.g.deck.length+c.g.discard.length)},()=>c.takeTop());if(!top.length)return;const k=yield* pick(c,s,top,'识诈 · 观看并获得一张牌');give(c,s,s,[k]);c.g.deck.push(...top.filter(v=>v!==k).reverse());const name=cardInfo(k.kind).name;if(!(c.p(s).marks.mpShizhaNames??=[]).includes(name))c.p(s).marks.mpShizhaNames.push(name);yield* c.flush();}
function* gaojian(c,s){const t=yield* seat(c,s,c.alive(),'告谏 · 令一名角色亮牌');for(let n=1;n<=c.alive().length&&c.p(t).alive;n++){const k=c.takeTop();show(c,t,[k]);if(damageCard(k)){yield* damage(c,s,t,n,'fire');c.discard(k);yield* c.flush();break;}const choice=yield* c.choose(t,'告谏 · 第'+n+'张非伤害牌，选择一项',[{value:'gain',label:'获得此牌'+(n<c.alive().length?'并继续亮牌':'，已达次数上限')},{value:'range',label:'至你回合结束攻击范围减'+n}]);if(choice==='gain'){give(c,s,t,[k]);yield* c.flush();}else{c.p(t).marks.mpGaojianRange=(c.p(t).marks.mpGaojianRange||0)+n;c.discard(k);yield* c.flush();break;}}}
function* quzhou(c,s){const cards=[];while(cards.length<c.alive().length){const k=c.takeTop();cards.push(k);show(c,s,[k]);if(k.kind==='sha')break;}const last=cards.at(-1);if(last?.kind==='sha'){if(playable(c,s,last,{noLimit:true}))yield* useCard(c,s,last,{noLimit:true,fromPile:cards});for(const k of cards)if(!c.isPlaced(k.id))c.discard(k);}else give(c,s,s,cards);yield* c.flush();}
function* mingfangShow(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'明访 · 可令其他角色展示一张手牌',true);if(t==null)return;const k=yield* pick(c,t,c.p(t).hand,'明访 · 展示一张手牌');c.voice(s,'mpMingfang');show(c,t,[face(c,t,k)]);(c.p(t).marks.mpMingfangCards??=[]).push({owner:s,id:k.id});}
function* mingfangPindian(c,s,fixed=null){if(!c.p(s).hand.length)return;const pool=others(c,s).filter(t=>c.p(t).hand.length&&(fixed==null||t===fixed)),t=yield* seat(c,s,pool,'明访 · 可拼点',true);if(t==null)return;c.voice(s,'mpMingfang');const r=yield* c.pindian(s,t,'明访');if(r.won){if(fixed==null)c.p(s).turnMarks.mpMingfangAgain=t;yield* damage(c,s,t);}else{c.draw(s,1);c.setLinked(s,true);c.setLinked(t,true);yield* c.flush();}}
function* juzhanReply(c,s,source,k){const m=perTurn(c,s);if(m.mpJuzhan||c.p(s).hand.length>c.p(s).hp)return;const opts={target:source,singleTarget:true,noLimit:true},pool=c.p(s).hand.filter(material=>playable(c,s,virtual(k.kind,[face(c,s,material)],k.nature),opts)),cost=yield* pick(c,s,pool,'举战 · 可将一张手牌当结算后的牌对其使用',true);if(!cost)return;yield* useCard(c,s,virtual(k.kind,[face(c,s,cost)],k.nature),{...opts,confirmUse:function*(){m.mpJuzhan=true;c.voice(s,'mpJuzhan');c.remove(cost,s);return true;}});}
export const rangeBonus=(c,s)=>c.p(s).marks.mpGaojianRange?-c.p(s).marks.mpGaojianRange:0;
export function* heroHook(c,event,s,d={}){const p=c.p(s),m=perTurn(c,s);
 const hp=c.g.mpHpSnapshot??=c.g.players.map(p=>p.hp),changed=c.g.players.some((p,i)=>p.hp!==hp[i]);if(changed){c.g.mpHpSnapshot=c.g.players.map(p=>p.hp);for(const owner of owners(c,'mpShizha'))yield* shizha(c,owner);}
 if(event==='gameStart'&&c.has(s,'mpJianwei')){c.voice(s,'mpJianwei');c.draw(s,4);yield* c.flush();}
 if(event==='drawPhase'&&c.has(s,'mpJianwei')&&p.hand.length<2){c.voice(s,'mpJianwei');d.count+=4;}
 if(event==='enterPlayPhase'){delete p.turnMarks.mpGaojian;delete p.turnMarks.mpQuzhou;delete p.turnMarks.mpMingfangAgain;if(c.has(s,'mpMingfang'))yield* mingfangPindian(c,s);}
 if(event==='turnBeginning'&&c.has(s,'mpMingfang'))yield* mingfangShow(c,s);
 if(event==='endPhase'&&p.turnMarks.mpMingfangAgain!=null){const t=p.turnMarks.mpMingfangAgain;delete p.turnMarks.mpMingfangAgain;if(c.has(s,'mpMingfang'))yield* mingfangPindian(c,s,t);}
 if(event==='pindianCard'){
  if(s===d.from)(c.g.mpPindianStack??=[]).push({from:d.from,to:d.to,counts:{}});
  if(c.has(s,'mpJibian')){const n=Number(yield* c.choose(s,'急辩 · 可摸至多三张牌，此次拼点点数相应减少',[{value:'0',label:'不发动'},...[1,2,3].map(n=>({value:String(n),label:'摸'+n+'张，点数减实际摸牌数'}))]));if(n){c.voice(s,'mpJibian');const cards=c.draw(s,n);c.g.mpPindianStack.at(-1).counts[s]=cards.length;yield* c.flush();}}
 }
 if(event==='pindianRevealed'){const frame=d.multiPindian?c.g.mpPindianStack?.at(-1):c.g.mpPindianStack?.pop();if(d.multiPindian&&d.index===d.total-1)c.g.mpPindianStack?.pop();if(frame){d.fromRank=Math.max(1,rankN(d.fromRank)-(frame.counts[d.from]||0));d.toRank=Math.max(1,rankN(d.toRank)-(frame.counts[d.to]||0));}}
 if(event==='useCard')for(const owner of owners(c,'mpShizha')){const names=c.p(owner).marks.mpShizhaNames||[],name=cardInfo(d.card.kind).name;if(names.includes(name)){c.p(owner).marks.mpShizhaNames=names.filter(v=>v!==name);if(yield* ask(c,owner,'识诈 · 记录的'+name+'被使用，可令此牌无效？')){c.voice(owner,'mpShizha');d.card.mpShizhaNull=true;}}}
 if(event==='targetsSpecified'){
  if(d.card.mpShizhaNull)for(const t of d.targets)(d.ineffectiveTargets??=[]).push(t);
  if(c.has(s,'mpJuzhan')&&!m.mpJuzhan&&suitable(d.card)&&p.hand.length>=p.hp){const k=yield* pick(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'举战 · 可弃一张手牌令此牌额外结算一次',true);if(k){m.mpJuzhan=true;c.voice(s,'mpJuzhan');c.discard(k,s);d.effectCount=(d.effectCount||1)+1;yield* c.flush();}}
 }
 if(event==='beforeCardEffect'&&d.card.mpShizhaNull)d.cancelled=true;
 if(event==='beforeDamage'){
  d.amount+=(p.marks.mpMingfangCards||[]).filter(v=>p.hand.some(k=>k.id===v.id)).length;
  if(d.card){const ids=mats(d.card).map(k=>k.id),bonuses=ids.map(id=>(c.g.mpLiejiCards||{})[id]).filter(v=>v?.turn===(c.g.turnSerial||0));if(bonuses.length)d.amount+=Math.max(...bonuses.map(v=>v.count));}
 }
 if(event==='loseCards')p.marks.mpMingfangCards=(p.marks.mpMingfangCards||[]).filter(v=>!d.cards.some(k=>k.id===v.id));
 if(event==='cardFinished'){
  if(c.has(s,'mpLieji')&&category(d.card)==='trick'&&(yield* ask(c,s,'烈计 · 令当前手牌中的伤害牌本回合伤害加一？'))){c.voice(s,'mpLieji');for(const k of p.hand.filter(k=>damageCard(face(c,s,k)))){const store=c.g.mpLiejiCards??={},old=store[k.id];store[k.id]={turn:c.g.turnSerial||0,count:old?.turn===(c.g.turnSerial||0)?old.count+1:1};}}
  if(suitable(d.card))for(const owner of owners(c,'mpJuzhan'))if(owner!==s&&d.targets?.includes(owner)&&c.p(s).alive)yield* juzhanReply(c,owner,s,d.card);
  delete d.card.mpShizhaNull;
 }
 if(event==='turnFinished')delete p.marks.mpGaojianRange;
 if(event==='roundEnd')for(const t of c.alive())delete c.p(t).marks.mpShizhaNames;
}
export const skillState={mpShizha:['marks.annualTurn.mpShizha','marks.mpShizhaNames'],mpJuzhan:['marks.annualTurn.mpJuzhan']};
