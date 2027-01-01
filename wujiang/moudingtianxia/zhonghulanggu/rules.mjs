import {cardInfo,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,field,give,many,others,own,owners,perTurn,pick,rank,seat,virtual} from '../../yijiangchengming/shared.mjs';
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const name=k=>cardInfo(k.kind)?.name;
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const options=p=>[0,1,2,3].filter(i=>!p.marks.mtJianzhuanDeleted?.includes(i));
const optionNames=['令一名角色弃牌','摸牌','重铸牌','弃置牌'];
const allCards=c=>[...c.g.deck,...c.g.discard,...c.g.players.flatMap(p=>[...p.hand,...p.equip,...p.judges])];
const grant=(p,id)=>{if(!(p.extraSkills??=[]).includes(id))p.extraSkills.push(id);};
export const extraSkillTexts={mtFudou:'覆斗：当你使用黑色/红色牌指定其他角色为唯一目标后，若其已对你/未对你造成过伤害，你可以与其各失去1点体力/摸一张牌。',mtZifu:'自缚：锁定技，出牌阶段开始时，你将手牌摸至体力上限（至多摸至五），选择手牌中每种牌名的牌各一张，然后弃置其余的手牌。'};
export function activeSkills(c,s){const out=[],p=c.p(s);if(c.has(s,'mtShenlue')&&!p.marks.mtShenlue)out.push(active('mtShenlue','沉略'));if(own(p).length)for(const owner of owners(c,'mtShiju'))if(!p.turnMarks.mtShijuUsed)out.push(active('mtShiju/'+owner,'势举 · 交给'+c.name(owner)+'一张牌'));return out;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;const[key,arg]=id.split('/');
 if(key==='mtShenlue'){const p=c.p(s),ids=p.marks.mtSanshiCards||[],ks=allCards(c).filter(k=>ids.includes(k.id)&&!p.hand.includes(k));p.marks.mtShenlue=true;c.voice(s,key);p.turnMarks.mtShenlueCards=ks.map(k=>k.id);give(c,s,s,ks,s);yield* c.flush();}
 if(key==='mtShiju'){c.p(s).turnMarks.mtShijuUsed=true;yield* shiju(c,s,Number(arg));}return true;
}
function* shiju(c,s,owner){const k=yield* pick(c,s,own(c.p(s)),'势举 · 交给'+c.name(owner)+'一张牌');c.voice(owner,'mtShiju');give(c,s,owner,[k]);yield* c.flush();const frame={hurt:false};k.mtShiju=frame;try{if(c.p(owner).hand.some(v=>v.id===k.id)&&playable(c,owner,face(c,owner,k),{noLimit:true})&&(yield* ask(c,owner,'势举 · 可使用收到的牌？')))yield* useCard(c,owner,face(c,owner,k),{noLimit:true,cancellable:true});}finally{delete k.mtShiju;}
 perTurn(c,s).mtShijuRange=(perTurn(c,s).mtShijuRange||0)+c.p(owner).equip.length;if(cardInfo(k.kind)?.type==='equip'||frame.hurt){c.draw(s,2);c.draw(owner,2);yield* c.flush();}
}
function* sanshi(c,s){const ids=[];for(let point=1;point<=13;point++){const pool=c.g.deck.filter(k=>rank(k)===point);if(pool.length)ids.push(pool[c.random(pool.length)].id);}c.p(s).marks.mtSanshiCards=ids;c.voice(s,'mtSanshi');}
function* zhenrao(c,owner,targets){const mark=perTurn(c,owner),choices=[...new Set(targets)].filter(t=>t!==owner&&c.p(t).alive&&c.p(t).hand.length>c.p(owner).hand.length&&!mark.mtZhenrao?.includes(t)),t=yield* seat(c,owner,choices,'震扰 · 可对手牌比你多的目标或使用者造成一点伤害',true);if(t==null)return;(mark.mtZhenrao??=[]).push(t);c.voice(owner,'mtZhenrao');yield* damage(c,owner,t);}
function* executeOption(c,s,option,n){if(option===0){const t=yield* seat(c,s,c.alive(),'渐专 · 令一名角色弃置'+n+'张牌'),ks=costs(c,t),count=Math.min(n,ks.length);discard(c,yield* many(c,t,ks,'渐专 · 弃置'+n+'张牌',count,count),t);}if(option===1)c.draw(s,n);if(option===2){const ks=own(c.p(s)),count=Math.min(n,ks.length),chosen=yield* many(c,s,ks,'渐专 · 重铸'+n+'张牌',count,count);for(const k of chosen){c.remove(k,s);c.discard(k);}c.draw(s,chosen.length);}if(option===3){const ks=costs(c,s),count=Math.min(n,ks.length);discard(c,yield* many(c,s,ks,'渐专 · 弃置'+n+'张牌',count,count),s);}yield* c.flush();}
function* jianzhuan(c,s){const p=c.p(s),used=p.turnMarks.mtJianzhuanUsed??=[],pool=options(p).filter(i=>!used.includes(i));if(!pool.length)return;const n=used.length+1,value=Number(yield* c.choose(s,'渐专 · 必须选择一项，X='+n,pool.map(i=>({value:String(i),label:optionNames[i]+' '+n+'张'}))));used.push(value);c.voice(s,'mtJianzhuan');yield* executeOption(c,s,value,n);}
function* fanshi(c,s){const p=c.p(s);if(p.marks.mtFanshi||options(p).length>=2)return;p.marks.mtFanshi=true;c.voice(s,'mtFanshi');for(let i=0;i<3&&p.alive;i++)for(const option of options(p))yield* executeOption(c,s,option,1);if(!p.alive)return;p.maxHp+=2;yield* c.recover(s,2);(p.disabledSkills??=[]).push('mtJianzhuan');p.extraSkills=(p.extraSkills||[]).filter(k=>k!=='mtJianzhuan');grant(p,'mtFudou');yield* c.flush();}
function* jichou(c,s){const p=c.p(s),records=perTurn(c,s).mtUsed||[];if(!records.length||new Set(records.map(v=>v.name)).size!==records.length)return;let cards=c.g.discard.filter(k=>records.some(v=>v.ids.includes(k.id)));if(!cards.length)return;const recipients=[],fresh=[];while(cards.length&&recipients.length<c.alive().length){const t=yield* seat(c,s,c.alive().filter(t=>!recipients.includes(t)),'集筹 · 可将结算后的牌交给每名角色各一张',true);if(t==null)break;if(!recipients.length)c.voice(s,'mtJichou');recipients.push(t);const k=yield* pick(c,s,cards,'集筹 · 选择交给其的牌'),id=name(k);if(!(p.marks.mtJichouNames??=[]).includes(id)){p.marks.mtJichouNames.push(id);fresh.push(id);}give(c,s,t,[k]);yield* c.flush();cards=cards.filter(v=>v!==k&&c.g.discard.some(w=>w.id===v.id));}if(fresh.length){c.draw(s,fresh.length);yield* c.flush();}}
function* zifu(c,s){const p=c.p(s);c.voice(s,'mtZifu');c.draw(s,Math.max(0,Math.min(5,p.maxHp)-p.hand.length));yield* c.flush();const groups=new Map();for(const k of p.hand){const id=name(face(c,s,k));groups.set(id,[...groups.get(id)||[],k]);}const keep=[];for(const cards of groups.values())keep.push(yield* pick(c,s,cards,'自缚 · 每个牌名保留一张手牌'));discard(c,p.hand.filter(k=>!keep.includes(k)&&c.canDiscard(s,s,k)),s);yield* c.flush();}
function* yingshi(c,s,d){const mark=perTurn(c,s);if(mark.mtYingshi)return;const t=yield* seat(c,s,d.targets.filter(t=>c.p(t).alive),'应时 · 可令一名目标选择额外结算或弃牌',true);if(t==null)return;c.voice(s,'mtYingshi');const n=c.p(s).equip.length+1,ks=costs(c,t),pool=[{value:'repeat',label:'此牌对你额外结算一次'}];if(ks.length>=n)pool.push({value:'discard',label:'弃置'+n+'张牌，令应时本回合失效'});const choice=yield* c.choose(t,'应时 · 选择一项',pool);if(choice==='discard'){mark.mtYingshi=true;discard(c,yield* many(c,t,ks,'应时 · 弃置'+n+'张牌',n,n),t);yield* c.flush();}else{d.extraTargetEffects??={};d.extraTargetEffects[t]=(d.extraTargetEffects[t]||0)+1;}}
export const rangeBonus=(c,s)=>perTurn(c,s).mtShijuRange||0;
export function* heroHook(c,event,s,d={}){const p=c.p(s),turn=perTurn(c,s);
 if(event==='gameStart'&&c.has(s,'mtSanshi'))yield* sanshi(c,s);
 if(event==='enterPlayPhase'){delete p.turnMarks.mtShijuUsed;delete p.turnMarks.mtJianzhuanUsed;if(c.has(s,'mtZifu'))yield* zifu(c,s);}
 if(event==='useCard'||event==='respondCard'){
  for(const k of mats(d.card))(c.g.mtDiscardUseOwner??={})[k.id]=s;
  if(event==='useCard'){
   (turn.mtUsed??=[]).push({name:name(d.card),ids:mats(d.card).map(k=>k.id)});
   if(c.has(s,'mtSanshi')&&mats(d.card).some(k=>p.marks.mtSanshiCards?.includes(k.id))){c.voice(s,'mtSanshi');d.noResponse=true;}
   if(c.has(s,'mtJianzhuan')&&c.g.inPlay&&c.g.turn===s)yield* jianzhuan(c,s);
  }
 }
 if(event==='afterGainCards')for(const k of d.cards)delete(c.g.mtDiscardUseOwner||{})[k.id];
 if(event==='cardsEnteredDiscard'){
  for(const owner of owners(c,'mtSanshi'))for(const k of d.cards)if(c.p(owner).marks.mtSanshiCards?.includes(k.id)&&c.g.mtDiscardUseOwner?.[k.id]!==owner)(perTurn(c,owner).mtSanshiEligible??=[]).push(k.id);
  for(const k of d.cards)delete(c.g.mtDiscardUseOwner||{})[k.id];
 }
 if(event==='targetsSpecified'){
  for(const owner of owners(c,'mtZhenrao'))if(owner===s)yield* zhenrao(c,owner,d.targets);else if(d.targets.includes(owner))yield* zhenrao(c,owner,[s]);
  if(c.has(s,'mtYingshi')&&cardInfo(d.card.kind)?.type==='trick')yield* yingshi(c,s,d);
  if(c.has(s,'mtFudou')&&d.targets.length===1&&d.targets[0]!==s){const t=d.targets[0],red=isRed(d.card),black=['spade','club'].includes(d.card.suit),hurt=(p.marks.mtPastAttackers||[]).includes(t);if((red&&!hurt||black&&hurt)&&(yield* ask(c,s,'覆斗 · 与目标各'+(red?'摸一张牌':'失去1点体力')+'？'))){c.voice(s,'mtFudou');if(red){c.draw(s,1);c.draw(t,1);yield* c.flush();}else{yield* c.loseHp(s);if(c.p(t).alive)yield* c.loseHp(t);}}}
 }
 if(event==='damageLanded'){if(d.source!=null&&!(p.marks.mtPastAttackers??=[]).includes(d.source))p.marks.mtPastAttackers.push(d.source);if(d.card?.mtShiju)d.card.mtShiju.hurt=true;}
 if(event==='afterPlayPhase'){
  const used=p.turnMarks.mtJianzhuanUsed||[],current=options(p);if(c.has(s,'mtJianzhuan')&&current.length&&current.every(i=>used.includes(i)))(p.marks.mtJianzhuanDeleted??=[]).push(current[c.random(current.length)]);
  if(p.turnMarks.mtShenlueCards){const ids=p.turnMarks.mtShenlueCards;delete p.turnMarks.mtShenlueCards;c.toPile(s,'mtRemoved',allCards(c).filter(k=>ids.includes(k.id)),s);yield* c.flush();}
 }
 if(event==='endPhase'){if(c.has(s,'mtFanshi'))yield* fanshi(c,s);if(c.has(s,'mtJichou'))yield* jichou(c,s);}
 if(event==='turnEnd'){
  for(const owner of owners(c,'mtSanshi')){const ids=perTurn(c,owner).mtSanshiEligible||[],ks=c.g.discard.filter(k=>ids.includes(k.id));if(ks.length){c.voice(owner,'mtSanshi');give(c,owner,owner,ks);yield* c.flush();}}
  if(c.has(s,'mtMouli')&&!p.marks.mtMouli&&(p.marks.mtJichouNames?.length||0)>5){p.marks.mtMouli=true;c.voice(s,'mtMouli');p.maxHp++;yield* c.recover(s);grant(p,'mtZifu');yield* c.flush();}
 }
}
export function publicState(g,p){return {marks:[...(p.marks.mtJianzhuanDeleted?.length?['渐专 · 已删除'+p.marks.mtJianzhuanDeleted.map(i=>optionNames[i]).join('、')]:[])],piles:p.piles?.mtRemoved?.length?[{label:'沉略 · 移出游戏直至死亡',cards:p.piles.mtRemoved}]:[]};}
export const skillState={mtZhenrao:['marks.annualTurn.mtZhenrao'],mtShenlue:['marks.mtShenlue'],mtJianzhuan:['marks.mtJianzhuanDeleted','turnMarks.mtJianzhuanUsed'],mtFanshi:['marks.mtFanshi'],mtJichou:['marks.mtJichouNames'],mtMouli:['marks.mtMouli'],mtShiju:['turnMarks.mtShijuUsed'],mtYingshi:['marks.annualTurn.mtYingshi']};
