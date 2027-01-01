import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,many,manySeats,others,own,owners,perTurn,pick,seat,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const allCards=c=>[...c.g.deck,...c.g.discard,...c.g.players.flatMap(p=>[...p.hand,...p.equip,...p.judges,...Object.values(p.piles||{}).flat()])];
const nonTargeting=(c,s)=>c.p(s).hand.filter(k=>{const f=face(c,s,k);return !c.canDiscard(s,s,k)?false:cardInfo(f.kind)?.type==='equip'||['shan','tao','jiu','wuxie','wuzhong','shandian'].includes(f.kind)||!others(c,s).some(t=>playable(c,s,f,{target:t,singleTarget:true,noRecast:true}));});
export const extraSkillTexts={myJinhuo:'矜祸：当你/其他角色获得其他角色/你的牌时，你可以将手牌摸至体力上限，然后若你的手牌数大于其，其本回合非锁定技失效。'};
export function activeSkills(c,s){return [
 ...(ready(c,s,'myZhouxi')&&nonTargeting(c,s).length?[active('myZhouxi','骤袭')]:[]),
 ...(c.has(s,'myShijin')&&!c.p(s).marks.myShijin&&perTurn(c,s).myDealt?[active('myShijin','恃矜')]:[])
];}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;c.voice(s,id);if(id==='myShijin'){c.p(s).marks.myShijin=true;c.p(s).marks.myShijinActive=true;c.draw(s,2);yield* c.flush();}else{c.p(s).turnMarks.myZhouxi=true;yield* zhouxi(c,s);}return true;}
function* chuanyu(c,s){if(!own(c.p(s)).length)return;const t=yield* seat(c,s,c.alive(),'传舆 · 可交给一名角色一张舆牌',true);if(t==null)return;const k=yield* pick(c,s,own(c.p(s)),'传舆 · 选择舆牌');c.voice(s,'myChuanyu');(c.p(s).marks.myYu??=[]).push({id:k.id,recipients:[t],round:c.g.round||1});give(c,s,t,[k]);yield* c.flush();}
function* yuEnd(c,s){const records=c.p(s).marks.myYu||[];if(!records.length)return;delete c.p(s).marks.myYu;const recipients=[...new Set(records.flatMap(v=>v.recipients))],cards=allCards(c).filter(k=>records.some(v=>v.id===k.id));for(const k of cards)c.discard(k,s);yield* c.flush();if(!c.p(s).alive)return;const target=yield* seat(c,s,c.alive(),'传舆 · 可令本轮得到过舆的角色依次对指定角色使用杀',true);if(target==null)return;c.voice(s,'myChuanyu');for(const actor of c.order(c.g.turn).filter(t=>recipients.includes(t))){const k=virtual('sha'),opts={target,noLimit:true,ignoreRange:true};if(c.p(target).alive&&playable(c,actor,k,opts))yield* useCard(c,actor,k,opts);}}
function* zhouxi(c,s){const ks=nonTargeting(c,s),n=Math.min(3,ks.length);discard(c,ks,s);yield* c.flush();const chosen=[];while(chosen.length<n){const options=[{value:'distance',label:'本回合计算与其他角色距离减X'},{value:'steal',label:'对至多X名角色使用顺手牵羊'},{value:'sha',label:'对至多X名角色使用杀'}].filter(v=>!chosen.includes(v.value));chosen.push(yield* c.choose(s,'骤袭 · 排定第'+(chosen.length+1)+'项效果',options));}
 for(let i=0;i<chosen.length&&c.p(s).alive;i++){const x=i+1;if(chosen[i]==='distance'){perTurn(c,s).myZhouxiDistance=(perTurn(c,s).myZhouxiDistance||0)+x;continue;}const k=virtual(chosen[i]==='steal'?'shunshou':'sha'),pool=others(c,s).filter(t=>playable(c,s,k,{target:t,noLimit:true})),targets=yield* manySeats(c,s,pool,'骤袭 · 选择至多'+x+'名目标',x);if(targets.length){k.myTargets=targets;yield* useCard(c,s,k,{target:targets[0],singleTarget:true,noLimit:true});}}
 if(chosen.length===3)c.p(s).turnMarks.myZhouxi=false;
}
function* jinglian(c,s){if((perTurn(c,s).myLost||0)<2||!(yield* ask(c,s,'精练 · 本回合失去至少两张牌，摸三张牌并可弃特殊牌造成伤害？')))return;c.voice(s,'myJinglian');const drawn=c.draw(s,3);yield* c.flush();const pool=drawn.filter(k=>c.p(s).hand.some(v=>v.id===k.id)&&c.canDiscard(s,s,k)&&(cardInfo(k.kind)?.type==='equip'||['nanman','wanjian','wugu','taoyuan','tiesuo','jiedao'].includes(k.kind))),ks=yield* many(c,s,pool,'精练 · 可弃刚摸到的装备牌和多目标锦囊',0,pool.length);discard(c,ks,s);yield* c.flush();const ts=yield* manySeats(c,s,others(c,s),'精练 · 对至多'+ks.length+'名其他角色各造成一点伤害',ks.length);for(const t of ts)if(c.p(t).alive)yield* damage(c,s,t);}
function* zongzi(c,s){const p=c.p(s);if(p.marks.myZongzi||(p.marks.myZongziDamage||0)<3)return;p.marks.myZongzi=true;c.voice(s,'myZongzi');p.maxHp++;yield* c.recover(s);const type=yield* c.choose(s,'纵恣 · 选择觉醒效果',[{value:'jinhuo',label:'再加一点体力上限，失去精练并获得矜祸'},{value:'xieshu',label:'挟术不再有每回合次数限制'}]);if(type==='jinhuo'){p.maxHp++;(p.disabledSkills??=[]).push('myJinglian');p.extraSkills=(p.extraSkills||[]).filter(id=>id!=='myJinglian');if(!p.extraSkills.includes('myJinhuo'))p.extraSkills.push('myJinhuo');}else p.marks.myXieshuUnlimited=true;yield* c.flush();}
export const distanceBonus=(c,from)=>-(perTurn(c,from).myZhouxiDistance||0);
export function* heroHook(c,event,s,d={}){const p=c.p(s),m=perTurn(c,s);
 if(event==='roundStart')for(const owner of owners(c,'myChuanyu'))yield* chuanyu(c,owner);
 if(event==='roundEnd')for(const actor of c.g.players)yield* yuEnd(c,actor.seat);
 if(event==='enterPlayPhase'){
  delete p.turnMarks.myZhouxi;
  for(const owner of owners(c,'myYitou'))if(owner!==s&&c.p(owner).hand.length&&c.alive().every(t=>p.hand.length>=c.p(t).hand.length)&&(yield* ask(c,owner,'倚投 · 将所有手牌交给本阶段角色，其本回合造成伤害时你摸一？'))){c.voice(owner,'myYitou');(m.myYitouOwners??=[]).push(owner);give(c,owner,s,[...c.p(owner).hand]);yield* c.flush();}
 }
 if(event==='useCard'){for(const k of mats(d.card))(c.g.myUsedYu??={})[k.id]=true;if(d.card.myTargets)d.targets.splice(0,d.targets.length,...d.card.myTargets.filter(t=>c.p(t).alive&&c.cardTargetAllowed(s,t,d.card)));}
 if(event==='afterGainCards'){
  for(const k of d.cards)delete(c.g.myUsedYu||{})[k.id];
  for(const owner of owners(c,'myJinhuo')){const othersInvolved=owner===s?[...new Set((d.origins||[]).filter(t=>t!=null&&t!==s))]:(d.origins||[]).includes(owner)?[s]:[];for(const t of othersInvolved)if(c.p(t).alive&&(yield* ask(c,owner,'矜祸 · 摸至体力上限，若手牌多于另一方令其本回合非锁定技失效？'))){c.voice(owner,'myJinhuo');c.draw(owner,Math.max(0,c.p(owner).maxHp-c.p(owner).hand.length));yield* c.flush();if(c.p(owner).hand.length>c.p(t).hand.length)c.p(t).marks.jieNonLockedBan=(c.p(t).marks.jieNonLockedBan||0)+1;}}
 }
 if(event==='cardsEnteredDiscard'){
  for(const owner of owners(c,'myChuanyu'))for(const record of c.p(owner).marks.myYu||[])if(d.cards.some(k=>k.id===record.id)&&c.g.myUsedYu?.[record.id]){const k=c.g.discard.find(k=>k.id===record.id);if(!k)continue;const t=yield* seat(c,owner,c.alive().filter(t=>!record.recipients.includes(t)),'传舆 · 舆因使用入弃牌，可转交未获得过舆的角色',true);if(t!=null){c.voice(owner,'myChuanyu');record.recipients.push(t);give(c,owner,t,[k]);yield* c.flush();}}
  for(const k of d.cards)delete(c.g.myUsedYu||{})[k.id];
 }
 if(event==='loseCards')m.myLost=(m.myLost||0)+d.cards.length;
 if(event==='damageLanded'){
  if(d.source!=null)perTurn(c,d.source).myDealt=true;
  for(const t of [s,d.source].filter(t=>t!=null)){c.p(t).marks.myZongziDamage=(c.p(t).marks.myZongziDamage||0)+d.amount;}
 }
 if((event==='afterDealDamage'||event==='afterDamage')&&c.has(s,'myZongzi'))yield* zongzi(c,s);
 if(event==='afterDealDamage')for(const owner of [...new Set(m.myYitouOwners||[])])if(c.p(owner).alive){c.draw(owner,1);yield* c.flush();}
 if(event==='beforeDamage'&&p.marks.myShijinActive){d.cancelled=true;c.draw(s,1);yield* c.flush();}
 if(event==='turnBeginning'&&p.marks.myShijinActive){delete p.marks.myShijinActive;const ks=own(p).filter(k=>{const f=face(c,s,k);return(f.kind==='sha'||category(f)==='trick')&&c.canDiscard(s,s,k);});discard(c,ks,s);yield* c.flush();if(ks.length)yield* c.loseHp(s,ks.length);else p.marks.myShijin=false;}
 if(event==='targetsSpecified'&&c.has(s,'myXieshu')&&(!m.myXieshu||p.marks.myXieshuUnlimited)){const t=yield* seat(c,s,d.targets.filter(t=>t!==s&&c.p(t).alive),'挟术 · 可令此牌对一名其他目标无效并获得其一张牌',true);if(t!=null){m.myXieshu=true;c.voice(s,'myXieshu');(d.ineffectiveTargets??=[]).push(t);const k=yield* zone(c,s,t,'挟术 · 获得目标一张牌',{gain:true});if(k)give(c,t,s,[k],s);yield* c.flush();}}
 if(event==='turnEnd')for(const owner of owners(c,'myJinglian'))yield* jinglian(c,owner);
}
export function publicState(g,p){return{marks:[...(p.marks.myShijinActive?['恃矜 · 防止伤害']:[]),...(p.marks.myXieshuUnlimited?['挟术 · 次数无限']:[])],piles:[]};}
export const skillState={myShijin:['marks.myShijin'],myXieshu:['marks.annualTurn.myXieshu','marks.myXieshuUnlimited'],myZongzi:['marks.myZongzi']};
