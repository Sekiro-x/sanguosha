import {cardInfo,cardNames,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const suits=['spade','heart','club','diamond'];
const slots=['weapon','armor','defhorse','offhorse','treasure'];
const nonEquipment=Object.keys(cardNames).filter(k=>cardInfo(k)?.type!=='equip');
const usableNames=nonEquipment.filter(k=>['basic','trick'].includes(cardInfo(k)?.type));
const black=k=>k?.color==='black'||['spade','club'].includes(k?.suit);
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const nameLength=k=>(cardNames[k.kind]||'').length;
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
const tags={yuezhoufeiLingkong:'konghou',yuedaqiaoQiqin:'qin',yuexiaoqiaoQiqin:'qin',yuecaozhiFule:'fu',yuemihengJigu:'jigu',yuecaiwenjiShuangjia:'hujia',yuecaiyongJiaowei:'xian',yuezhugeguoXidi:'di',yuediaochanTanban:'tanban',yuezoushiYunzheng:'zheng'};
const tagLabels={konghou:'箜篌',qin:'琴',fu:'赋',jigu:'激鼓',hujia:'胡笳',xian:'弦',di:'笛',tanban:'檀板',zheng:'筝'};
function tagged(c,k,tag){return !!k?.id&&!!c.g.artTags?.[tag]?.includes(k.id);}
function taggedHand(c,s,tag){return c.p(s).hand.filter(k=>tagged(c,k,tag));}
function mark(c,cards,tag){const list=(c.g.artTags??={})[tag]??=[];for(const k of cards)if(k?.id&&!list.includes(k.id))list.push(k.id);}
function fuleNames(c,k){return [k.kind,c.g.artFuNames?.[k.id]].filter(Boolean);}
function markFu(c,cards,replace=false){mark(c,cards,'fu');for(const k of cards){const names=nonEquipment.filter(name=>name!==k.kind&&(!replace||name!==c.g.artFuNames?.[k.id]));if(names.length)(c.g.artFuNames??={})[k.id]=names[c.random(names.length)];}}
function unlimitedBeifen(c,s){return c.has(s,'yuecaiwenjiBeifen')&&taggedHand(c,s,'hujia').length<c.p(s).hand.length-taggedHand(c,s,'hujia').length;}
function* xianshu(c,s){const k=yield* pick(c,s,taggedHand(c,s,'konghou'),'贤淑 · 展示并交出一张箜篌牌'),t=yield* seat(c,s,others(c,s),'贤淑 · 选择获得牌的角色'),red=isRed(face(c,s,k)),dark=black(face(c,s,k));c.voice(s,'yuezhoufeiXianshu');show(c,s,[k]);give(c,s,t,[k]);yield* c.flush();const diff=Math.min(5,Math.abs(c.p(s).hp-c.p(t).hp));c.draw(s,diff);yield* c.flush();if(red&&c.p(t).hp<=c.p(s).hp)yield* c.recover(t);else if(dark&&c.p(t).hp>=c.p(s).hp)yield* c.loseHp(t);}
function* pinglu(c,s){c.voice(s,'yuezhouyuPinglu');const targets=c.order(s).filter(t=>t!==s&&inRange(c,s,t)&&c.p(t).hand.length);for(const t of targets){const k=yield* zone(c,s,t,'平虏 · 获得攻击范围内角色的一张手牌',{equip:false,gain:true});if(k){(c.p(s).turnMarks.pingluCards??=[]).push(k.id);give(c,t,s,[k],s);yield* c.flush();}}}
function* zixiPlace(c,s){const pool=own(c.p(s)).filter(k=>tagged(c,k,'qin'));if(!pool.length)return;const targets=c.alive().filter(t=>c.canJudge(t)),t=yield* seat(c,s,targets,'姊希 · 可将至多两张琴置入一名角色判定区',true);if(t==null)return;const eligible=pool.filter(k=>cardInfo(k.kind)?.type!=='delay'||c.canReceiveDelay(t,k)&&!c.p(t).judges.some(j=>j.kind===k.kind));if(!eligible.length)return;const cards=yield* many(c,s,eligible,'姊希 · 选择置入判定区的琴',1,Math.min(2,eligible.length));if(!cards.length)return;c.voice(s,'yuedaqiaoZixi');for(const k of cards){if(cardInfo(k.kind)?.type==='delay'&&c.p(t).judges.some(j=>j.kind===k.kind))continue;c.remove(k,s);c.placeFieldCard(t,'judges',k);}yield* c.flush();}
function* zixiEffect(c,s,d){const t=d.targets[0],n=c.p(t).judges.length;if(n<1||n>3||!(yield* ask(c,s,'姊希 · 根据目标判定区'+n+'张牌获得对应效果？')))return;c.voice(s,'yuedaqiaoZixi');if(n===1){d.extraTargetEffects??={};d.extraTargetEffects[t]=(d.extraTargetEffects[t]||0)+1;}else if(n===2){c.draw(s,2);yield* c.flush();}else{const cards=[...c.p(t).equip,...c.p(t).judges];give(c,t,s,cards,s);yield* c.flush();yield* damage(c,s,t,3);}}
function* weiwan(c,s){const p=c.p(s),k=yield* pick(c,s,own(p).filter(k=>tagged(c,k,'qin')&&c.canDiscard(s,s,k)),'媦婉 · 弃置一张琴'),suit=face(c,s,k).suit,t=yield* seat(c,s,others(c,s),'媦婉 · 选择获得牌的其他角色');p.turnMarks.yuexiaoqiaoWeiwan=true;c.voice(s,'yuexiaoqiaoWeiwan');c.discard(k,s);yield* c.flush();const cards=[];for(const otherSuit of suits.filter(v=>v!==suit)){const pool=[...own(c.p(t)),...c.p(t).judges].filter(k=>face(c,t,k).suit===otherSuit);if(pool.length)cards.push(pool[c.random(pool.length)]);}give(c,t,s,cards,s);yield* c.flush();if(cards.length===1)yield* c.loseHp(t);else if(cards.length===2)(p.turnMarks.weiwanFree??=[]).push(t);else if(cards.length===3)(p.turnMarks.weiwanBan??=[]).push(t);}
function* fuUse(c,s,id,response=false){const material=c.p(s).hand.find(k=>k.id===id),kind=c.g.artFuNames?.[id];if(!material||!kind)return null;const k=virtual(kind,[material]);const confirm=function*(){c.voice(s,'yuecaozhiFule');c.remove(material);return true;};if(response){yield* confirm();return k;}yield* useCard(c,s,k,{cancellable:true,confirmUse:confirm});}
function* wenlan(c,s,card){if(cardInfo(card.kind)?.type==='delay')return;const p=c.p(s),record=p.marks.wenlanPair??=[],materials=mats(card),isFu=materials.length===1&&tagged(c,materials[0],'fu'),names=isFu?fuleNames(c,materials[0]):[];record.push({isFu,names});if(record.length<2)return;p.marks.wenlanPair=[];const [a,b]=record;c.voice(s,'yuecaozhiWenlan');if(a.isFu&&b.isFu&&a.names.some(n=>b.names.includes(n))){const cards=[];for(const name of [...new Set([...a.names,...b.names])]){const pool=c.g.deck.filter(k=>k.kind===name);if(pool.length){const k=pool[c.random(pool.length)];c.remove(k);cards.push(k);}}markFu(c,cards);c.gain(s,...cards);yield* c.flush();}else{const cards=yield* many(c,s,p.hand,'文澜 · 可选择任意张手牌更换额外牌名或标记为赋',0);markFu(c,cards,true);}}
function* jigu(c,s){const p=c.p(s);if(p.marks.jiguRound?.round!==c.g.round||!p.marks.jiguRound)p.marks.jiguRound={round:c.g.round,count:0,stopped:false};const state=p.marks.jiguRound;if(state.stopped||taggedHand(c,s,'jigu').length!==p.equip.length)return;const n=slots.filter(slot=>c.slotAvailable(s,slot)&&!p.equip.some(k=>c.equipmentSlot(k)===slot)).length;if(!n)return;c.voice(s,'yuemihengJigu');state.count++;c.draw(s,n);if(state.count===(c.g.artExecutedSeats||[]).length)state.stopped=true;yield* c.flush();}
function siruiCards(c,s,kind){return own(c.p(s)).filter(k=>nameLength(face(c,s,k))===nameLength({kind}));}
function* sirui(c,s,kind){const p=c.p(s),material=yield* pick(c,s,siruiCards(c,s,kind),'思锐 · 选择相同牌名字数的牌');yield* useCard(c,s,virtual(kind,[material]),{noLimit:true,ignoreRange:true,cancellable:true,confirmUse:function*(){p.turnMarks.yuemihengSirui=true;c.voice(s,'yuemihengSirui');c.remove(material);return true;}});}
function* beifen(c,s){const excluded=new Set(taggedHand(c,s,'hujia').map(k=>face(c,s,k).suit)),gained=[];c.voice(s,'yuecaiwenjiBeifen');for(const suit of suits.filter(v=>!excluded.has(v))){const pool=c.g.deck.filter(k=>k.suit===suit);if(pool.length){const k=pool[c.random(pool.length)];c.remove(k);gained.push(k);}}c.gain(s,...gained);yield* c.flush();}
function* feibai(c,s,card){const state=perTurn(c,s);if(state.feibaiStopped)return;const n=card.feibaiLength??nameLength(card),pool=c.g.deck.filter(k=>nameLength(k)===n);if(!pool.length){if(yield* ask(c,s,'飞白 · 牌堆无对应字数，摸两张弦牌并令本回合飞白失效？')){state.feibaiStopped=true;c.voice(s,'yuecaiyongFeibai');const cards=c.draw(s,2);mark(c,cards,'xian');yield* c.flush();}return;}if(!(yield* ask(c,s,'飞白 · 观看随机两张'+n+'字牌并获得一张？')))return;c.voice(s,'yuecaiyongFeibai');const choices=[];while(choices.length<2&&pool.length)choices.push(pool.splice(c.random(pool.length),1)[0]);const k=yield* pick(c,s,choices,'飞白 · 选择获得的牌');c.remove(k);c.gain(s,k);yield* c.flush();}
function* xidi(c,s){const n=Math.max(1,taggedHand(c,s,'di').length),cards=Array.from({length:n},()=>c.takeTop()),top=[];c.voice(s,'yuezhugeguoXidi');let pool=[...cards];while(pool.length){const k=yield* pick(c,s,pool,'羲笛 · 选择排列的牌'),where=yield* c.choose(s,'羲笛 · 选择放置位置',[{value:'top',label:'牌堆顶'},{value:'bottom',label:'牌堆底'}]);pool=pool.filter(v=>v.id!==k.id);if(where==='top')top.push(k);else c.g.deck.unshift(k);}c.g.deck.push(...top.reverse());}
function* chengyan(c,s,d){if(!(yield* ask(c,s,'乘烟 · 摸一张并展示，改变这张牌的效果？')))return;c.voice(s,'yuezhugeguoChengyan');const cards=c.draw(s,1);show(c,s,cards);yield* c.flush();const k=cards[0];if(k&&(k.kind==='sha'||cardInfo(k.kind)?.type==='trick'))d.effectCard={kind:k.kind,nature:k.nature};else{const gained=c.draw(s,1);mark(c,gained,'di');yield* c.flush();}}
function* tanban(c,s){if(!(yield* ask(c,s,'檀板 · 交换檀板手牌与其余手牌的标记？')))return;c.voice(s,'yuediaochanTanban');const p=c.p(s),old=c.g.artTags?.tanban||[],next=p.hand.filter(k=>!old.includes(k.id));c.g.artTags.tanban=old.filter(id=>!p.hand.some(k=>k.id===id));mark(c,next,'tanban');}
function* diou(c,s,card){const candidates=c.p(s).hand.filter(k=>!tagged(c,k,'tanban')&&playable(c,s,virtual(face(c,s,k).kind,[],face(c,s,k).nature))),material=yield* pick(c,s,candidates,'低讴 · 可展示非檀板手牌并视为使用',true);if(!material)return;const k=face(c,s,material),state=perTurn(c,s),shown=state.diouShown??=[],draw=k.kind===card.kind||!shown.includes(material.id);show(c,s,[material]);let committed=false;yield* useCard(c,s,virtual(k.kind,[],k.nature),{cancellable:true,confirmUse:function*(){committed=true;c.voice(s,'yuediaochanDiou');if(!shown.includes(material.id))shown.push(material.id);return true;}});if(committed&&draw&&c.p(s).alive){c.draw(s,2);yield* c.flush();}}
function* huoxin(c,s,card){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'惑心 · 可展示一名其他角色的一张手牌',true);if(t==null)return;c.voice(s,'yuezoushiHuoxin');const k=yield* zone(c,s,t,'惑心 · 选择展示的手牌',{equip:false,gain:true}),had=tagged(c,k,'zheng');show(c,t,[k]);yield* c.flush();if(!had)mark(c,[k],'zheng');if((had||face(c,t,k).suit===card.suit)&&(yield* ask(c,s,'惑心 · 获得此筝牌？'))){give(c,t,s,[k],s);yield* c.flush();}}
export function activeSkills(c,s){const p=c.p(s),out=[];if(c.has(s,'yuezhoufeiXianshu')&&taggedHand(c,s,'konghou').length&&others(c,s).length)out.push(active('yuezhoufeiXianshu','贤淑'));if(c.has(s,'yuezhouyuPinglu')&&!p.hand.some(k=>p.turnMarks.pingluCards?.includes(k.id))&&others(c,s).some(t=>inRange(c,s,t)&&c.p(t).hand.length))out.push(active('yuezhouyuPinglu','平虏'));if(ready(c,s,'yuexiaoqiaoWeiwan')&&own(p).some(k=>tagged(c,k,'qin')&&c.canDiscard(s,s,k))&&others(c,s).length)out.push(active('yuexiaoqiaoWeiwan','媦婉'));if(c.has(s,'yuecaozhiFule'))for(const k of p.hand){const kind=c.g.artFuNames?.[k.id];if(tagged(c,k,'fu')&&kind&&playable(c,s,virtual(kind,[k])))out.push(active('yuecaozhiFule/'+k.id,'赋乐 · '+c.label(k)+'→'+cardNames[kind]));}if(ready(c,s,'yuemihengSirui'))for(const kind of usableNames){const pool=siruiCards(c,s,kind);if(pool.length&&playable(c,s,virtual(kind,[pool[0]]),{noLimit:true,ignoreRange:true}))out.push(active('yuemihengSirui/'+kind,'思锐 · '+cardNames[kind]));}return out;}
export function* useSkill(c,s,id){if(id.startsWith('yuecaozhiFule/')){yield* fuUse(c,s,id.split('/')[1]);return true;}if(id.startsWith('yuemihengSirui/')){yield* sirui(c,s,id.split('/')[1]);return true;}const action={yuezhoufeiXianshu:xianshu,yuezhouyuPinglu:pinglu,yuexiaoqiaoWeiwan:weiwan}[id];if(!action)return false;yield* action(c,s);return true;}
export function respondOptions(c,s,kind,opts={}){if(!c.has(s,'yuecaozhiFule'))return [];const names=kind==='tao'&&opts.selfWine?['tao','jiu']:[kind];return taggedHand(c,s,'fu').filter(k=>names.includes(c.g.artFuNames?.[k.id])).map(k=>active('yuecaozhiFule/'+k.id,'赋乐 · '+c.label(k)+'→'+cardNames[c.g.artFuNames[k.id]]));}
export function* respondSkill(c,s,kind,value){if(value.startsWith('skill:yuecaozhiFule/'))return yield* fuUse(c,s,value.split('/')[1],true);return null;}
export function skillDisabled(c,s,id){const text=c.skillTexts[id]||c.heroes[c.p(s)?.hero]?.skills[id]||'';if(id==='yuezoushiYunzheng'||/：(主公技[。，、]\s*)?(锁定技|觉醒技)/.test(text))return false;return taggedHand(c,s,'zheng').length>0&&c.alive().some(t=>t!==s&&c.has(t,'yuezoushiYunzheng'));}
export function distanceBonus(c,from,to){return c.has(to,'yuecaiwenjiShuangjia')?Math.min(5,taggedHand(c,to,'hujia').length):0;}
export function ignoresCardDistance(c,s,t){return unlimitedBeifen(c,s)||c.p(s).turnMarks.weiwanFree?.includes(t);}
export function ignoreSlashRange(c,s,t){return ignoresCardDistance(c,s,t);}
export function ignoresCardLimit(c,s,t){return ignoresCardDistance(c,s,t);}
export function freeSlash(c,s){return unlimitedBeifen(c,s);}
export function cardTargetAllowed(c,s,t){return !c.p(s).turnMarks.weiwanBan?.includes(t);}
export function publicState(g,p){return {marks:Object.entries(tagLabels).flatMap(([tag,label])=>{const n=p.hand.filter(k=>g.artTags?.[tag]?.includes(k.id)).length;return n?[label+' '+n]:[];})};}
export function* heroHook(c,event,s,d={}){const p=c.p(s),card=d.card;
 if(event==='initialDraw'){const held=owners(c,'yuezhouyuGuyin');d.count=held.includes(s)?0:d.count+held.length;}
 if(event==='initialHandsDealt'){c.g.artInitialHands=Object.fromEntries(c.alive().map(t=>[t,c.p(t).hand.map(k=>k.id)]));for(const t of c.alive())for(const [skill,tag]of Object.entries(tags))if(c.has(t,skill)){if(tag==='fu')markFu(c,c.p(t).hand);else mark(c,c.p(t).hand,tag);}c.g.guyinConsumed=[];c.g.guyinPending=[];}
 if(event==='turnStart'){const seats=c.g.artExecutedSeats??=[];if(!seats.includes(s))seats.push(s);}
 if(event==='preparePhase'){for(const skill of ['yuedaqiaoQiqin','yuexiaoqiaoQiqin'])if(c.has(s,skill)){const cards=c.g.discard.filter(k=>tagged(c,k,'qin'));if(cards.length){c.voice(s,skill);for(const k of cards)c.remove(k);c.gain(s,...cards);yield* c.flush();}}if(c.has(s,'yuezhugeguoXidi'))yield* xidi(c,s);}
 if(event==='enterPlayPhase'){for(const key of ['yuexiaoqiaoWeiwan','yuemihengSirui','pingluCards'])delete p.turnMarks[key];if(c.has(s,'yuedaqiaoZixi'))yield* zixiPlace(c,s);}
 if(event==='afterPlayPhase'){delete p.turnMarks.pingluCards;if(c.has(s,'yuedaqiaoZixi'))yield* zixiPlace(c,s);}
 if(event==='afterDrawPhase'&&c.has(s,'yuediaochanTanban'))yield* tanban(c,s);
 if(event==='afterGainCards'&&c.has(s,'yuezhoufeiLingkong')&&!d.drawPhase&&!perTurn(c,s).lingkongFirstGain){perTurn(c,s).lingkongFirstGain=true;mark(c,d.cards,'konghou');}
 if(event==='discardPhase')for(const [skill,tag]of Object.entries(tags))if(c.has(s,skill))for(const k of taggedHand(c,s,tag))d.exemptHandIds.add(k.id);
 if(event==='loseCards'){if(c.has(s,'yuecaiwenjiBeifen')&&d.cards.some(k=>tagged(c,k,'hujia')))yield* beifen(c,s);if(c.has(s,'yuecaiyongJiaowei')&&d.cards.some(k=>tagged(c,k,'xian')))perTurn(c,s).jiaoweiPrevent=true;}
 if(event==='beforeDamage'&&perTurn(c,s).jiaoweiPrevent&&c.has(s,'yuecaiyongJiaowei')){perTurn(c,s).jiaoweiPrevent=false;c.voice(s,'yuecaiyongJiaowei');d.cancelled=true;}
 if((event==='afterDamage'||event==='afterDealDamage')&&c.has(s,'yuemihengJigu'))yield* jigu(c,s);
 if(event==='useCard'&&card){const state=perTurn(c,s),n=nameLength(card);card.feibaiLength=n+(state.artPreviousLength||0);state.artPreviousLength=n;card.usedTanban=mats(card).some(k=>tagged(c,k,'tanban'));if(['basic','trick'].includes(cardInfo(card.kind)?.type)){const ids=c.g.guyinPending??=[];for(const k of mats(card))if(!ids.includes(k.id))ids.push(k.id);}if(c.has(s,'yuezoushiHuoxin')&&cardInfo(card.kind)?.type!=='equip')yield* huoxin(c,s,card);}
 if(event==='cardsDiscarded'){const ids=c.g.guyinPending??=[];for(const k of d.cards)if(!ids.includes(k.id))ids.push(k.id);}
 if(event==='cardsEnteredDiscard'){const consumed=c.g.guyinConsumed??=[],pending=c.g.guyinPending??=[],initial=c.g.artInitialHands||{},fresh=d.cards.filter(k=>pending.includes(k.id)&&!consumed.includes(k.id));for(const owner of owners(c,'yuezhouyuGuyin')){const n=fresh.filter(k=>Object.entries(initial).some(([t,ids])=>Number(t)!==owner&&ids.includes(k.id))).length;if(n){c.voice(owner,'yuezhouyuGuyin');c.draw(owner,n);}}consumed.push(...fresh.map(k=>k.id));c.g.guyinPending=pending.filter(id=>!d.cards.some(k=>k.id===id));if(fresh.length)yield* c.flush();}
 if(event==='targetsSpecified'&&card){if(d.targets.length===1&&['basic','trick'].includes(cardInfo(card.kind)?.type)&&c.has(s,'yuedaqiaoZixi'))yield* zixiEffect(c,s,d);if(c.g.inPlay&&c.g.turn===s&&(card.kind==='sha'||cardInfo(card.kind)?.type==='trick')&&d.targets.some(t=>t!==s)&&c.has(s,'yuezhugeguoChengyan'))yield* chengyan(c,s,d);}
 if((event==='cardFinished'||event==='respondFinished')&&card&&c.has(s,'yuecaozhiWenlan'))yield* wenlan(c,s,card);
 if(event==='cardFinished'&&card){if(c.has(s,'yuecaiyongFeibai'))yield* feibai(c,s,card);if(card.usedTanban&&c.has(s,'yuediaochanDiou'))yield* diou(c,s,card);const ids=mats(card).filter(k=>!(d.discardedMaterials||[]).some(v=>v.id===k.id)).map(k=>k.id);c.g.guyinPending=(c.g.guyinPending||[]).filter(id=>!ids.includes(id));delete card.usedTanban;delete card.feibaiLength;}
 if(event==='endPhase'&&c.has(s,'yuezhugeguoXidi'))yield* xidi(c,s);
}
// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "yuezhoufeiLingkong": [
    "marks.annualTurn.lingkongFirstGain"
  ],
  "yuezhoufeiXianshu": [],
  "yuezhouyuGuyin": [],
  "yuezhouyuPinglu": [
    "turnMarks.pingluCards"
  ],
  "yuedaqiaoQiqin": [],
  "yuedaqiaoZixi": [],
  "yuexiaoqiaoQiqin": [],
  "yuexiaoqiaoWeiwan": [],
  "yuecaozhiFule": [],
  "yuecaozhiWenlan": [
    "marks.wenlanPair"
  ],
  "yuemihengJigu": [
    "marks.jiguRound"
  ],
  "yuemihengSirui": [],
  "yuecaiwenjiShuangjia": [],
  "yuecaiwenjiBeifen": [],
  "yuecaiyongJiaowei": [
    "marks.annualTurn.jiaoweiPrevent"
  ],
  "yuecaiyongFeibai": [
    "marks.annualTurn.feibaiStopped"
  ],
  "yuezhugeguoXidi": [],
  "yuezhugeguoChengyan": [],
  "yuediaochanTanban": [],
  "yuediaochanDiou": [
    "marks.annualTurn.diouShown"
  ],
  "yuezoushiYunzheng": [],
  "yuezoushiHuoxin": []
};
