import {cardInfo,damage,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,color,discard,face,gainRandom,gainSkill,give,loseSkill,many,manySeats,materials,others,own,owners,pick,rank,seat,serial,turn,virtual,zone} from '../shared.mjs';
export {heroes} from './roster.mjs';
export const extraSkillTexts={ysShoutan:'手谈：转换技，出牌阶段限一次，阳：你可以弃置一张非黑色手牌；阴：你可以弃置一张黑色手牌。',ysYuyun:'玉殒：锁定技，出牌阶段开始时，你失去1点体力或减1点体力上限（体力上限至多减至1），然后选择至多X项（X为你已损失的体力值+1）：1.摸两张牌；2.对一名其他角色造成1点伤害，且本回合对其使用【杀】无距离和次数限制；3.本回合手牌上限无限；4.获得其他角色区域内的一张牌；5.令一名其他角色将手牌摸至体力上限（至多摸至五）。'};
export const skillState={ysXunxiang:['marks.ysXunxiang','marks.qyExpansionTurn.ysXunxiang'],ysZhiyao:[],ysFuxue:['marks.ysFuxue'],ysYaoyi:[],ysShoutan:['marks.ysShoutanYin'],ysLingle:[],ysXidi:['turnMarks.ysXidi'],ysYitong:['marks.ysYitong','marks.qyExpansionTurn.ysYitong'],ysPeiniang:[],ysMiyi:['turnMarks.ysMiyi'],ysYinjun:['marks.qyExpansionTurn.ysYinjun'],ysKanyu:['marks.ysKanyu'],ysZhee:[],ysZhukou:['marks.qyExpansionTurn.ysZhukou'],ysMangqing:['marks.ysMangqing'],ysYuyun:['turnMarks.ysYuyunTargets','turnMarks.ysYuyunUnlimited']};
const states={shenshi:'shenshiYin',juzhan:'juzhanYin',chenglue:'chenglueYin',zhenliang:'zhenliangYin',qyDouzhen:'qyDouzhen',bsKaiji:'bsKaijiYin',bsQuanshi:'bsQuanshiYin',qyPiaoping:'qyPiaopingYin',ysShoutan:'ysShoutanYin',swFengliao:'swFengliaoYin'};
for(const id of ['mmJuemou','mmFumou','mmXianmou','mmYinmou','mmMengmou','mmQuanmo','mmYingmou','mmShimou','mmJingmou','mmJunmou'])states[id]=id+'Yin';
const stringStates={longnu:'longnuNext',wuanguoDiezhang:'diezhangState',caohuaCaiyi:'caiyiState',fanyufengBazhan:'bazhanState',panghongPingzhi:'pingzhiState'};
export function conversionStates(c,s){const p=c.p(s),a=[];for(const [id,key]of Object.entries(states))if(c.has(s,id))a.push(!!p.marks[key]);for(const[id,key]of Object.entries(stringStates))if(c.has(s,id)&&!(id==='wuanguoDiezhang'&&p.marks.diezhangFixed))a.push(p.marks[key]==='yin');return a;}
export function cardTargetAllowed(c,s,t){if(s===t||!owners(c,'ysYaoyi').length)return true;const a=conversionStates(c,s),b=conversionStates(c,t);return !a.some(x=>b.includes(x));}
export function cardPlayAs(c,s){const t=c.p(s).turnMarks.ysXidi;return c.has(s,'ysXidi')&&c.g.turn===s&&c.g.inPlay&&t!=null&&c.p(t)?.alive?t:null;}
export const lightningEffective=(c,s,r)=>c.has(s,'ysKanyu')&&!!c.p(s).marks.ysKanyu?.includes(r?.suit+':'+rank(r));
export const handLimitBonus=(c,s)=>c.p(s).turnMarks.ysYuyunUnlimited?999:0;
export const ignoresCardDistance=(c,s,t,k)=>k?.kind==='sha'&&!!c.p(s).turnMarks.ysYuyunTargets?.includes(t);
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=ignoresCardDistance;
const shoutanCards=(c,s)=>c.p(s).hand.filter(k=>(color(face(c,s,k))==='black')===!!c.p(s).marks.ysShoutanYin&&c.canDiscard(s,s,k));
const wineCards=(c,s)=>own(c.p(s)).filter(k=>face(c,s,k).suit===c.p(s).marks.ysYitong);
export function activeSkills(c,s){const p=c.p(s),a=[];
 if(c.has(s,'ysZhiyao')&&!p.turnMarks.ysZhiyao&&own(p).some(k=>c.canDiscard(s,s,k)))a.push(active('ysZhiyao','制肴'));
 if(c.has(s,'ysShoutan')&&(c.has(s,'ysYaoyi')||!p.turnMarks.ysShoutan&&shoutanCards(c,s).length))a.push(active('ysShoutan','手谈 · '+(p.marks.ysShoutanYin?'阴':'阳')));
 if(c.has(s,'ysXidi')&&others(c,s).some(t=>!turn(c,t).ysCaused))a.push(active('ysXidi','盻睇'));
 if(c.has(s,'ysPeiniang')&&wineCards(c,s).length&&playable(c,s,virtual('jiu'),{noLimit:true}))a.push(active('ysPeiniang','醅酿'));
 return a;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;const p=c.p(s);
 if(id==='ysShoutan'){if(!c.has(s,'ysYaoyi')){const k=yield* pick(c,s,shoutanCards(c,s),'手谈 · 弃置手牌');c.discard(k,s);}p.turnMarks.ysShoutan=true;p.marks.ysShoutanYin=!p.marks.ysShoutanYin;c.voice(s,id);yield* c.flush();}
 if(id==='ysXidi'){p.turnMarks.ysXidi=yield* seat(c,s,others(c,s).filter(t=>!turn(c,t).ysCaused),'盻睇 · 选择下一张牌的使用者');c.voice(s,id);}
 if(id==='ysPeiniang'){const k=yield* pick(c,s,wineCards(c,s),'醅酿 · 将选定花色牌当酒');yield* useCard(c,s,virtual('jiu',[k]),{noLimit:true,cancellable:true,confirmUse:function*(){c.voice(s,id);c.remove(k,s);return true;}});}
 if(id==='ysZhiyao'){const ks=yield* many(c,s,own(p).filter(k=>c.canDiscard(s,s,k)),'制肴 · 弃置一至五张牌',1,Math.min(5,own(p).length)),n=ks.length+ks.filter(k=>['tao','jiu','shunshou','wugu'].includes(face(c,s,k).kind)||['offhorse','defhorse'].includes(cardInfo(face(c,s,k).kind)?.slot)).length;p.turnMarks[id]=true;c.voice(s,id);discard(c,ks,s);yield* c.flush();for(let i=0;i<n&&p.alive&&!c.g.over;i++){const r=yield* judge(c,s,'制肴');if(!r)continue;const t=yield* seat(c,s,c.alive(),'制肴 · 选择判定效果目标');if(t==null)continue;if(r.suit==='diamond')yield* damage(c,s,t,1,'fire');if(r.suit==='spade'){for(let j=0;j<2;j++){const pool=own(c.p(t)).filter(k=>c.canDiscard(t,t,k));if(pool.length)c.discard(pool[c.random(pool.length)],t);}yield* c.flush();}if(r.suit==='club'){const k=c.g.discard.find(k=>k.id===r.id);if(k){c.remove(k);c.gain(t,k);}c.draw(t,1);yield* c.flush();}if(r.suit==='heart')yield* c.recover(t,1,{source:s});}}
 return true;
}
function* xunxiang(c,s,k){if(!k?.suit)return;const p=c.p(s),m=turn(c,s).ysXunxiang??={seen:[],used:[]};if(!m.seen.includes(k.suit)){m.seen.push(k.suit);if(m.seen.length===2)p.marks.ysXunxiang=Math.min(3,(p.marks.ysXunxiang||0)+1);}if(m.used.includes(k.suit))return;m.used.push(k.suit);if(!(yield* ask(c,s,'寻香 · 是否观看牌堆顶并获得同花色牌？')))return;c.voice(s,'ysXunxiang');const ks=[];for(let i=0;i<4+(p.marks.ysXunxiang||0);i++){const q=c.takeTop();if(q)ks.push(q);}const got=ks.filter(q=>q.suit===k.suit);c.log(c.name(s)+'发动寻香，观看了'+ks.length+'张牌。');if(ks.length)yield* c.choose(s,'寻香 · 观看牌堆顶：'+ks.map(q=>c.label(q)).join('、'),[{value:'ok',label:'确认'}]);for(const q of ks.filter(q=>!got.includes(q)).reverse())c.g.deck.push(q);if(got.length)c.gain(s,...got);yield* c.flush();}
function* kanyu(c,s){if(!(yield* ask(c,s,'堪舆 · 是否观看牌堆顶和牌堆底？')))return;c.voice(s,'ysKanyu');const ks=[c.takeTop(),c.takeTop(true)].filter(Boolean);if(!ks.length)return;const got=yield* many(c,s,ks,'堪舆 · 可获得任意张所见牌',0,ks.length);for(const k of got){(c.p(s).marks.ysKanyu??=[]).push(k.suit+':'+rank(k));}if(got.length)c.gain(s,...got);let rest=ks.filter(k=>!got.includes(k)),ordered=[];while(rest.length){const k=yield* pick(c,s,rest,'堪舆 · 选择最先从牌堆顶摸到的牌');ordered.push(k);rest=rest.filter(x=>x!==k);}for(const k of ordered.reverse())c.g.deck.push(k);yield* c.flush();}
function* zhee(c,s,pool){const p=c.p(s);if(p.judges.some(k=>k.kind==='shandian')||!c.canReceiveDelay(s,{kind:'shandian'}))return;const k=pool.find(x=>x.kind==='shandian');if(k){c.voice(s,'ysZhee');c.remove(k);c.placeFieldCard(s,'judges',k);yield* c.flush();}}
function* yuyun(c,s){const p=c.p(s),a=yield* c.choose(s,'玉殒 · 选择代价',[{value:'hp',label:'失去1点体力'},{value:'max',label:'减1点体力上限（至多减至1）'}]);c.voice(s,'ysYuyun');if(a==='hp')yield* c.loseHp(s,1);else if(p.maxHp>1)yield* c.loseMaxHp(s,1);if(!p.alive)return;const used=[],n=p.maxHp-p.hp+1;for(let i=0;i<n&&used.length<5&&p.alive;i++){const opts=[['draw','摸两张牌'],['hit','对其他角色造成1点伤害并解锁杀'],['limit','本回合手牌上限无限'],['take','获得其他角色区域内一张牌'],['fill','令其他角色摸至体力上限（至多五）']].filter(([k])=>!used.includes(k)&&(k!=='take'||others(c,s).some(t=>own(c.p(t)).length+c.p(t).judges.length)));const a=yield* c.choose(s,'玉殒 · 可选择尚未执行的效果',[...opts.map(([value,label])=>({value,label})),{value:'pass',label:'结束选择'}]);if(a==='pass')break;used.push(a);if(a==='draw')c.draw(s,2);if(a==='limit')p.turnMarks.ysYuyunUnlimited=true;if(['hit','take','fill'].includes(a)){const t=yield* seat(c,s,others(c,s).filter(t=>a!=='take'||own(c.p(t)).length+c.p(t).judges.length),'玉殒 · 选择其他角色');if(t==null)continue;if(a==='hit'){(p.turnMarks.ysYuyunTargets??=[]).push(t);yield* damage(c,s,t,1);}if(a==='take'){const k=yield* zone(c,s,t,'玉殒 · 获得一张牌',{judge:true,gain:true});if(k){c.remove(k,s);c.gain(s,k);}}if(a==='fill')c.draw(t,Math.max(0,Math.min(5,c.p(t).maxHp)-c.p(t).hand.length));}yield* c.flush();}}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='gameStart'){
  if(c.has(s,'ysYaoyi')){c.voice(s,'ysYaoyi');for(const t of c.alive())if(!conversionStates(c,t).length)gainSkill(c,t,'ysShoutan');}
  if(c.has(s,'ysYitong')){c.voice(s,'ysYitong');p.marks.ysYitong=yield* c.choose(s,'异瞳 · 选择花色',['spade','heart','club','diamond'].map(value=>({value,label:{spade:'黑桃',heart:'红桃',club:'梅花',diamond:'方块'}[value]})));}
  if(c.has(s,'ysZhee'))yield* zhee(c,s,c.g.deck);
 }
 if(e==='cardsEnteredDiscard'){
  const m=c.g.ysDiscardReasons??={};for(let i=0;i<(d.cards||[]).length;i++)m[d.cards[i].id]=d.reasons?.[i]||'other';
  for(const o of owners(c,'ysYitong'))if(!turn(c,o).ysYitong&&(d.cards||[]).some((k,i)=>k.suit===c.p(o).marks.ysYitong&&d.reasons?.[i]==='use')){turn(c,o).ysYitong=true;c.voice(o,'ysYitong');for(const suit of ['spade','heart','club','diamond'].filter(x=>x!==c.p(o).marks.ysYitong))yield* gainRandom(c,o,k=>k.suit===suit);}
 }
 if(e==='useCard'){turn(c,s).ysUsed=(turn(c,s).ysUsed||0)+1;if(c.has(s,'ysYinjun')&&d.fromHand&&d.targets?.length===1&&d.targets[0]!==s)d.card.ysYinjun=true;if(c.has(s,'ysXunxiang'))yield* xunxiang(c,s,d.card);}
 if(e==='respondCard'&&!d.forUse&&c.has(s,'ysXunxiang'))yield* xunxiang(c,s,d.card);
 if(e==='beforeUseCommit'&&p.turnMarks.ysXidi!=null)delete p.turnMarks.ysXidi;
 if(e==='afterPlayPhase')delete p.turnMarks.ysXidi;
 if(e==='damageFinished'){
  if(d.source!=null){const t=turn(c,d.source);t.ysCaused=(t.ysCaused||0)+d.amount;c.g.ysDamageSerial===serial(c)?c.g.ysDamageTotal+=d.amount:(c.g.ysDamageSerial=serial(c),c.g.ysDamageTotal=d.amount);const q=c.p(d.source);if(q.marks.ysLingleRound!==c.g.round){q.marks.ysLingleRound=c.g.round;for(const o of owners(c,'ysLingle')){c.voice(o,'ysLingle');c.draw(o,d.source===c.g.turn?1:c.g.ysDamageTotal);yield* c.flush();}}
   if(c.has(d.source,'ysZhukou')&&c.g.inPlay&&!t.ysZhukou){t.ysZhukou=true;if(t.ysUsed&&(yield* ask(c,d.source,'逐寇 · 是否摸本回合用牌数张牌？'))){c.voice(d.source,'ysZhukou');c.draw(d.source,t.ysUsed);yield* c.flush();}}
  }else{c.g.ysDamageSerial===serial(c)?c.g.ysDamageTotal+=d.amount:(c.g.ysDamageSerial=serial(c),c.g.ysDamageTotal=d.amount);}
 }
 if(e==='enterPlayPhase'){for(const q of c.g.players)delete turn(c,q.seat).ysZhukou;if(c.has(s,'ysYuyun'))yield* yuyun(c,s);}
 if(e==='preparePhase'){
  if(c.has(s,'ysFuxue')){const ks=yield* many(c,s,c.g.discard.filter(k=>c.g.ysDiscardReasons?.[k.id]!=='use'),'复学 · 可获得至多体力值张非使用置入弃牌堆的牌',0,Math.max(0,p.hp));if(ks.length){c.voice(s,'ysFuxue');p.marks.ysFuxue=[...new Set([...(p.marks.ysFuxue||[]),...ks.map(k=>k.id)])];for(const k of ks)c.remove(k);c.gain(s,...ks);yield* c.flush();}}
  if(c.has(s,'ysMiyi')){const ts=yield* manySeats(c,s,c.alive(),'蜜饴 · 可选择任意名角色',c.alive().length);if(ts.length){const a=yield* c.choose(s,'蜜饴 · 选择先执行的效果',[{value:'heal',label:'各回复1点体力'},{value:'damage',label:'各受到1点伤害'}]);p.turnMarks.ysMiyi={ts,a};c.voice(s,'ysMiyi');for(const t of ts)if(c.p(t).alive){if(a==='heal')yield* c.recover(t,1,{source:s});else yield* damage(c,s,t,1);}}}
  if(c.has(s,'ysMangqing')&&!p.marks.ysMangqing&&c.alive().filter(t=>c.p(t).hp<c.p(t).maxHp).length>p.hp){p.marks.ysMangqing=true;c.voice(s,'ysMangqing');p.maxHp+=3;yield* c.recover(s,3);loseSkill(c,s,'ysZhukou');gainSkill(c,s,'ysYuyun');}
 }
 if(e==='endPhase'){
  if(c.has(s,'ysFuxue')&&!p.hand.some(k=>p.marks.ysFuxue?.includes(k.id))){c.voice(s,'ysFuxue');c.draw(s,Math.max(0,p.hp));yield* c.flush();}
  const m=p.turnMarks.ysMiyi;if(m){delete p.turnMarks.ysMiyi;for(const t of m.ts)if(c.p(t).alive){if(m.a==='heal')yield* damage(c,s,t,1);else yield* c.recover(t,1,{source:s});}}
  if(c.has(s,'ysZhukou')&&!turn(c,s).ysCaused&&others(c,s).length>=2&&(yield* ask(c,s,'逐寇 · 是否对两名其他角色造成伤害？'))){const ts=yield* manySeats(c,s,others(c,s),'逐寇 · 必须选择两名角色',2,2);c.voice(s,'ysZhukou');for(const t of ts)if(c.p(t).alive)yield* damage(c,s,t,1);}
 }
 if(e==='initialJudgeCard')for(const o of owners(c,'ysKanyu'))yield* kanyu(c,o);
 if(e==='beforeDamage'&&c.has(s,'ysKanyu'))yield* kanyu(c,s);
 if(e==='beforeDealDamage'&&d.card?.ysYinjunNoSource)d.source=null;
 if(e==='cardFinished'&&d.card?.ysYinjun&&c.has(s,'ysYinjun')&&(turn(c,s).ysYinjun||0)<=p.hp&&d.targets?.length===1&&c.p(d.targets[0])?.alive&&(yield* ask(c,s,'寅君 · 是否对唯一其他目标使用无来源的杀？'))){turn(c,s).ysYinjun=(turn(c,s).ysYinjun||0)+1;c.voice(s,'ysYinjun');const k={...virtual('sha'),ysYinjunNoSource:true};if(playable(c,s,k,{target:d.targets[0],noLimit:true}))yield* useCard(c,s,k,{target:d.targets[0],noLimit:true,singleTarget:true});}
 if(e==='turnEnd')for(const o of owners(c,'ysZhee'))yield* zhee(c,o,c.g.discard);
 if(e==='dying')for(const o of owners(c,'ysPeiniang')){while(p.alive&&p.hp<=0){const ks=own(c.p(o)).filter(k=>face(c,o,k).kind==='jiu'||wineCards(c,o).includes(k));if(!ks.length)break;const k=yield* pick(c,o,ks,'醅酿 · 可对濒死角色使用酒',true);if(!k)break;const v=face(c,o,k).kind==='jiu'?face(c,o,k):virtual('jiu',[k]);c.voice(o,'ysPeiniang');const fromHand=c.p(o).hand.includes(k);c.remove(k,o,'use');const dec={card:v,targets:[s],fromHand,effectCount:1,extraTargetEffects:{},ineffectiveTargets:[]};yield* c.flush();yield* c.hook('useCard',o,dec);yield* c.hook('targetsSpecified',o,dec);if(!dec.ineffectiveTargets.includes(s))yield* c.recover(s,1,{source:o,card:v});c.discard(k,o,'use');yield* c.flush();yield* c.hook('cardFinished',o,{card:v,targets:dec.targets});}}
}
