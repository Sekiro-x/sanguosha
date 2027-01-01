import {cardInfo,damage,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,gainRandom,many,manySeats,materials,noResponse,nonlocked,others,own,owners,pick,rank,seat,serial,turn,virtual,zone} from '../shared.mjs';
import {printedCardText} from './card-texts.mjs';
export const skillState={swShouli:[],swHengwu:[],swZhengqing:[],swZhuangpo:[],swLieqiong:['marks.qyExpansionTurn.swLieqiong'],swZhanjue:['turnMarks.swZhanjue'],swShencai:[],swXunshi:['turnMarks.swShencaiCap']};
const multiTricks=new Set(['nanman','wanjian','taoyuan','wugu','tiesuo']);
export function effectiveCard(c,s,k,z){if(c.has(s,'swXunshi')&&multiTricks.has(k?.kind))return {...k,kind:'sha',color:null,suit:null,nature:null,originalKind:k.originalKind??k.kind,originalSuit:k.originalSuit??k.suit,swXunshi:true};return k;}
export function skillDisabled(c,s,id){return c.p(s).marks.swShouliSeal===serial(c)&&nonlocked(c,id);}
export function cardAllowed(c,s,k,mode){return !(c.p(s).marks.swQihai&&k?.suit==='heart');}
export const handLimitBonus=(c,s)=>-(c.p(s).marks.swDeath||0);
export const ignoresCardDistance=(c,s,t,k)=>c.has(s,'swXunshi')&&!color(k)||k?.kind==='sha'&&!!c.p(s).turnMarks.swZhanjue?.slash;
export const ignoresCardLimit=(c,s,t,k)=>c.has(s,'swXunshi')&&!color(k)||!!k?.swShouli;
export const ignoreSlashRange=ignoresCardDistance;
const horses=(c,kind)=>c.alive().flatMap(s=>c.p(s).equip.filter(k=>cardInfo(k.kind)?.slot===(kind==='sha'?'offhorse':'defhorse')).map(card=>({seat:s,card})));
const zhuangpoCards=(c,s)=>own(c.p(s)).filter(k=>printedCardText[k.kind]?.includes('【杀】'));
export function activeSkills(c,s){const p=c.p(s),a=[];
 if(c.has(s,'swShouli')&&horses(c,'sha').length&&playable(c,s,{...virtual('sha'),swShouli:true},{noLimit:true}))a.push(active('swShouli','狩骊'));
 if(c.has(s,'swZhuangpo')&&zhuangpoCards(c,s).length&&playable(c,s,virtual('juedou')))a.push(active('swZhuangpo','壮魄'));
 if(c.has(s,'swShencai')&&(p.turnMarks.swShencai||0)<(p.turnMarks.swShencaiCap||1)&&others(c,s).length)a.push(active('swShencai','神裁'));return a;
}
function* shouli(c,s,kind,opts){const pool=horses(c,kind),k=yield* pick(c,s,pool.map(x=>x.card),'狩骊 · 选择一张'+(kind==='sha'?'进攻':'防御')+'坐骑'),t=pool.find(x=>x.card.id===k.id).seat,card={...virtual(kind,[k]),swShouli:true};
 function* pay(){c.voice(s,'swShouli');c.p(t).marks.swShouliSeal=serial(c);for(const o of new Set([s,t]))c.p(o).marks.swShouliVulnerable=serial(c);c.remove(k,s);c.gain(s,k);yield* c.flush();c.remove(k,s,opts?.forUse||opts?.useDodge?'use':'respond');yield* c.flush();return true;}
 if(opts){yield* pay();return card;}yield* useCard(c,s,card,{noLimit:true,cancellable:true,confirmUse:pay});return card;
}
export function respondOptions(c,s,kind,opts={}){return c.has(s,'swShouli')&&['sha','shan'].includes(kind)&&horses(c,kind).length&&c.cardAllowed(s,{...virtual(kind),swShouli:true},opts.forUse||opts.useDodge?'use':'respond')?[active('swShouli','狩骊')]:[];}
export function* respondSkill(c,s,kind,value,opts){return value==='skill:swShouli'?yield* shouli(c,s,kind,opts):null;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;const p=c.p(s);
 if(id==='swShouli'){yield* shouli(c,s,'sha');return true;}
 if(id==='swZhuangpo'){const k=yield* pick(c,s,zhuangpoCards(c,s),'壮魄 · 选择牌面提到杀的牌'),v={...virtual('juedou',[k]),swZhuangpo:true};yield* useCard(c,s,v,{cancellable:true,confirmUse:function*(){c.voice(s,id);c.remove(k,s);return true;}});return true;}
 if(id==='swShencai'){p.turnMarks.swShencai=(p.turnMarks.swShencai||0)+1;c.voice(s,id);const t=yield* seat(c,s,others(c,s),'神裁 · 选择判定角色'),r=yield* judge(c,t,'神裁'),k=c.g.discard.find(k=>k.id===r?.id);if(k){c.remove(k);c.gain(s,k);yield* c.flush();}const text=printedCardText[r?.kind]||'',effects=[['体力','chi'],['武器','zhang'],['打出','tu'],['距离','liu']].filter(([word])=>text.includes(word)).map(([,id])=>id);if(effects.length){c.p(t).marks.swShencai=[...effects];}else{c.p(t).marks.swDeath=(c.p(t).marks.swDeath||0)+1;const q=yield* zone(c,s,t,'神裁 · 获得目标区域内一张牌',{judge:true,gain:true});if(q){c.remove(q,s);c.gain(s,q);yield* c.flush();}}}
 return true;
}
function* lieqiong(c,s,t){const p=c.p(s),q=c.p(t),hit=turn(c,s).swLieqiong??=[],opts=[...(hit.includes(t)?[{value:'head',label:'天冲 · 失去当前体力'}]:[]),{value:'hand',label:'力烽 · 随机弃一半手牌'},{value:'damage',label:'地机 · 下次伤害+1'},{value:'cancel',label:'中枢 · 下张牌无效'},{value:'heart',label:'气海 · 禁止使用打出红桃牌'},{value:'pass',label:'不发动'}],a=yield* c.choose(s,'裂穹 · 可击伤一个部位',opts);if(a==='pass')return;hit.push(t);c.voice(s,'swLieqiong');if(a==='head'){yield* c.loseHp(t,Math.max(0,q.hp));if(!q.alive)p.maxHp++;}if(a==='hand'){const ks=[...q.hand],n=Math.ceil(ks.length/2);for(let i=0;i<n;i++){const valid=ks.filter(k=>c.canDiscard(t,t,k));if(!valid.length)break;const k=valid[c.random(valid.length)];ks.splice(ks.indexOf(k),1);c.discard(k,t);}yield* c.flush();}if(a==='damage')q.marks.swDiji=true;if(a==='cancel')q.marks.swZhongshu=true;if(a==='heart')q.marks.swQihai=true;}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='gameStart'&&c.has(s,'swShouli')){c.voice(s,'swShouli');for(const t of [...c.order(c.nextSeat(s))]){const pool=c.g.deck.filter(k=>['offhorse','defhorse'].includes(cardInfo(k.kind)?.slot)&&c.canEquip(t,k));if(pool.length)yield* useCard(c,t,pool[c.random(pool.length)],{fromPile:c.g.deck,noLimit:true});}}
 if(e==='beforeDamage'){
  if(p.marks.swShouliVulnerable===serial(c)){d.amount++;d.nature='thunder';}
  if(p.marks.swDiji){delete p.marks.swDiji;d.amount++;}
 }
 if(e==='damageFinished'){
  if(d.source!=null){const a=c.g.swZhengqing??={round:c.g.round,turns:{},best:{}};if(a.round!==c.g.round){a.round=c.g.round;a.turns={};a.best={};}const key=d.source+':'+serial(c);a.turns[key]=(a.turns[key]||0)+d.amount;a.best[d.source]=Math.max(a.best[d.source]||0,a.turns[key]);if(c.has(d.source,'swLieqiong')&&d.source!==s&&p.alive)yield* lieqiong(c,d.source,s);const q=c.p(d.source);if(q.turnMarks.swZhanjue?.heal&&c.g.inPlay&&c.g.turn===d.source){q.turnMarks.swZhanjue.heal=false;yield* c.recover(d.source,d.amount);}}
  if(p.alive&&p.marks.swShencai?.includes('chi'))yield* c.loseHp(s,d.amount);
 }
 if(e==='roundEnd')for(const o of owners(c,'swZhengqing')){const a=c.g.swZhengqing,best=a?.round===c.g.round?a.best:{},max=Math.max(0,...Object.values(best)),ts=c.alive().filter(t=>(best[t]||0)===max);for(const q of c.g.players)q.marks.swQing=0;if(!ts.length)continue;const t=ts.includes(o)?o:ts[c.random(ts.length)];c.p(t).marks.swQing=max;c.voice(o,'swZhengqing');if(t===o)c.draw(o,Math.min(5,max));else{c.draw(o,1);c.draw(t,1);}yield* c.flush();}
 if(e==='targetsSpecified'){
  if(d.card?.swZhuangpo)for(const t of d.targets){if((p.marks.swQing||0)>0){const n=Number(yield* c.choose(s,'壮魄 · 可消耗擎令目标弃置等量牌',Array.from({length:p.marks.swQing+1},(_,i)=>({value:String(i),label:String(i)}))));p.marks.swQing-=n;const ks=own(c.p(t)).filter(k=>c.canDiscard(t,t,k)),count=Math.min(n,ks.length);if(count)discard(c,yield* many(c,t,ks,'壮魄 · 弃置牌',count,count),t);yield* c.flush();}if((c.p(t).marks.swQing||0)>0){c.draw(s,1);d.card.swZhuangpoBonus=(d.card.swZhuangpoBonus||0)+1;yield* c.flush();}}
  if(c.has(s,'swXunshi')&&!color(d.card)){c.voice(s,'swXunshi');if(c.g.turn===s&&c.g.inPlay)p.turnMarks.swShencaiCap=Math.min(5,(p.turnMarks.swShencaiCap||1)+1);const ts=c.alive().filter(t=>c.canAddTarget(s,t,d.card,d.targets));d.targets.push(...yield* manySeats(c,s,ts,'巡使 · 可增加任意目标',ts.length));}
  if(d.card?.kind==='sha')for(const t of d.targets)if(c.p(t).marks.swShencai?.includes('zhang'))noResponse(d.card,[t]);
  if(p.marks.swZhongshu){delete p.marks.swZhongshu;d.ineffectiveTargets??=[];d.ineffectiveTargets.push(...d.targets);}
  if(d.card?.kind==='sha'&&p.turnMarks.swZhanjue?.slash){p.turnMarks.swZhanjue.slash=false;d.card.ignoreDistance=true;noResponse(d.card,c.alive());}
 }
 if(e==='beforeDealDamage'&&d.card?.swZhuangpoBonus)d.amount+=d.card.swZhuangpoBonus;
 if((e==='useCard'||e==='respondCard'&&!d.forUse)&&c.has(s,'swHengwu')&&!p.hand.some(k=>face(c,s,k).suit===d.card?.suit)){const n=c.g.players.reduce((n,q)=>n+q.equip.filter(k=>c.cardFace(q.seat,k,'equip').suit===d.card?.suit).length,0);if(n&&(yield* ask(c,s,'横骛 · 是否摸场上同花色装备数张牌？'))){c.voice(s,'swHengwu');c.draw(s,n);yield* c.flush();}}
 if(e==='loseCards'&&d.zones?.includes('hand')&&p.marks.swShencai?.includes('tu')&&!p.marks.swShencaiDiscarding&&p.hand.length){p.marks.swShencaiDiscarding=true;try{const ks=p.hand.filter(k=>c.canDiscard(s,s,k));if(ks.length)c.discard(ks[c.random(ks.length)],s);yield* c.flush();}finally{delete p.marks.swShencaiDiscarding;}}
 if(e==='enterPlayPhase'){
  delete p.turnMarks.swShencai;delete p.turnMarks.swShencaiCap;
  if(c.has(s,'swZhanjue')){const a=yield* c.choose(s,'斩决 · 可选择本阶段强化',[{value:'slash',label:'摸体力数张牌，下一杀无距离不可响应'},{value:'heal',label:'摸已损失体力数张牌，下一伤害回复体力'},{value:'pass',label:'不发动'}]);if(a!=='pass'){c.voice(s,'swZhanjue');p.turnMarks.swZhanjue={[a]:true};c.draw(s,a==='slash'?Math.max(0,p.hp):p.maxHp-p.hp);yield* c.flush();}}
 }
 if(e==='afterPlayPhase')delete p.turnMarks.swZhanjue;
 if(e==='endPhase'&&p.marks.swShencai?.includes('liu'))yield* c.turnOver(s);
 if(e==='turnEnd'){delete p.marks.swDiji;delete p.marks.swZhongshu;delete p.marks.swQihai;if((p.marks.swDeath||0)>c.alive().length)yield* c.kill(s,null);}
}
