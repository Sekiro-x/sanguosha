import {cardInfo,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {ask,category,discard,give,many,others,own,owners,pick,seat,show} from '../../yijiangchengming/shared.mjs';
export {heroes} from './roster.mjs';
export const extraSkillTexts={qyZhangu:'战孤：锁定技，准备阶段，若你的手牌区或装备区里没有牌，且你的体力上限大于1，你减1点体力上限，从牌堆中随机获得三张类别不同的牌。'};
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const damageCard=k=>['sha','juedou','nanman','wanjian','huogong','shandian'].includes(k?.kind);
const black=k=>['spade','club'].includes(k?.suit)||k?.color==='black';
const had=(c,s,id)=>c.has(s,id,{allowDead:true});
function* randomGain(c,s,predicate,n=1){
 const found=[];for(let i=0;i<n;i++){const ks=c.g.deck.filter(predicate);if(!ks.length)break;const k=ks[c.random(ks.length)];c.remove(k);found.push(k);}
 if(found.length)c.gain(s,...found);yield* c.flush();return found;
}
function* koulue(c,s,d){
 const t=d.target,p=c.p(s);if(!c.g.inPlay||c.g.turn!==s||t===s||!c.p(t).alive)return;
 const n=Math.min(c.p(t).hand.length,c.p(t).maxHp-c.p(t).hp);if(!n||!(yield* ask(c,s,'寇略 · 是否展示目标'+n+'张手牌？')))return;
 c.voice(s,'qyKoulue');const pool=[...c.p(t).hand],shown=[];while(shown.length<n)shown.push(pool.splice(c.random(pool.length),1)[0]);show(c,t,shown);
 const red=shown.some(k=>isRed(face(c,t,k))),got=shown.filter(k=>damageCard(face(c,t,k)));
 if(got.length){give(c,t,s,got,s);yield* c.flush();}
 if(red&&p.alive){if(p.hp>=p.maxHp)yield* c.loseHp(s,1);else yield* c.loseMaxHp(s,1);if(p.alive)c.draw(s,2);yield* c.flush();}
}
function* mouni(c,s){
 const p=c.p(s),ks=p.hand.filter(k=>face(c,s,k).kind==='sha');if(!ks.length)return;
 const targets=others(c,s).filter(t=>ks.some(k=>playable(c,s,k,{target:t,noLimit:true})));
 const t=yield* seat(c,s,targets,'谋逆 · 可对一名角色连续使用手牌中的杀',true);if(t==null)return;c.voice(s,'qyMouni');
 const state={owner:s,target:t,dying:false};c.g.qyMouniRunning=state;
 try{
  for(const k of ks){
   if(!p.alive||!c.p(t).alive||state.dying)break;
   if(!p.hand.includes(k)||!playable(c,s,k,{target:t,noLimit:true,singleTarget:true}))continue;
   const used={...face(c,s,k),qyMouni:{hit:false}};p.turnMarks.qyMouniUsed=true;
   yield* useCard(c,s,used,{target:t,noLimit:true,singleTarget:true});
   if(!used.qyMouni.hit){p.turnMarks.qyMouniFailed=true;p.turnMarks.qyMouniSkipPlay=true;p.turnMarks.qyMouniSkipDiscard=true;}
  }
 }finally{delete c.g.qyMouniRunning;}
}
function* zongfan(c,s){
 const p=c.p(s);if(p.marks.qyZongfan||!p.turnMarks.qyMouniUsed||p.turnMarks.qyMouniFailed)return;
 p.marks.qyZongfan=true;c.voice(s,'qyZongfan');
 const t=yield* seat(c,s,others(c,s),'纵反 · 选择交牌角色');
 const ks=t==null?[]:yield* many(c,s,own(p),'纵反 · 可交给任意张牌',0,own(p).length);
 if(ks.length)give(c,s,t,ks);const n=Math.min(5,ks.length);p.maxHp+=n;if(n)yield* c.recover(s,n);
 if(!p.disabledSkills.includes('qyMouni'))p.disabledSkills.push('qyMouni');if(!p.extraSkills.includes('qyZhangu'))p.extraSkills.push('qyZhangu');yield* c.flush();
}
function* zhangu(c,s){
 const p=c.p(s);if(p.maxHp<=1||p.hand.length&&p.equip.length)return;
 c.voice(s,'qyZhangu');yield* c.loseMaxHp(s,1);if(!p.alive)return;
 for(const type of ['basic','trick','equip'])yield* randomGain(c,s,k=>category(k)===type);
}
function* lilu(c,s,d){
 if(!(yield* ask(c,s,'礼赂 · 是否改为摸至体力上限并交出手牌？')))return;
 const p=c.p(s);d.skip=true;c.voice(s,'qyLilu');c.draw(s,Math.max(0,Math.min(5,p.maxHp)-p.hand.length));yield* c.flush();
 if(!p.alive||!p.hand.length)return;
 const t=yield* seat(c,s,others(c,s),'礼赂 · 选择获得手牌的角色');if(t==null)return;
 const ks=yield* many(c,s,p.hand,'礼赂 · 交给至少一张手牌',1,p.hand.length),old=p.marks.qyLilu||0;p.marks.qyLilu=ks.length;give(c,s,t,ks);yield* c.flush();
 if(p.alive&&ks.length>old){p.maxHp++;yield* c.recover(s,1);yield* c.flush();}
}
function* yizheng(c,s,d){
 for(const o of owners(c,'qyYizheng')){
  const p=c.p(o);if(p.marks.qyYizheng!==s||p.maxHp<=c.p(s).maxHp)continue;
  c.voice(o,'qyYizheng');yield* c.loseMaxHp(o,1);d.amount++;yield* c.flush();
 }
}
function* poyin(c,s){
 const p=c.p(s);c.voice(s,'qyPoyin');const drawn=c.draw(s,p.maxHp);yield* c.flush();if(!p.alive)return;
 const available=drawn.filter(k=>p.hand.some(h=>h.id===k.id));
 const counts=[...new Set([Math.max(0,p.maxHp-p.hp),Math.max(0,p.hp)])].filter(n=>n<=available.length);
 if(!counts.length)return;const value=counts.length===1?String(counts[0]):yield* c.choose(s,'迫饮 · 选择将多少张新摸牌视为酒',counts.map(n=>({value:String(n),label:String(n)+'张'})));
 const n=Number(value),ks=n?yield* many(c,s,available,'迫饮 · 选择视为酒的牌',n,n):[];
 p.marks.qyPoyin=[...new Set([...(p.marks.qyPoyin||[]),...ks.map(k=>k.id)])];
}
function* question(c,s){
 const p=c.p(s),max=Math.max(...c.alive().map(t=>c.p(t).hand.length)),ts=c.order(s).filter(t=>c.p(t).hand.length===max);
 for(const t of ts){
  if(!p.alive||!c.p(t).alive)continue;
  if(!(yield* ask(c,t,'迫饮 · 是否质疑其酒多于其他手牌？')))continue;
  const wines=p.hand.filter(k=>face(c,s,k).kind==='jiu').length;
  if(wines>p.hand.length-wines){c.log(c.name(t)+'迫饮质疑成功。');yield* randomGain(c,t,k=>k.kind==='sha');}
  else{
   c.log(c.name(t)+'迫饮质疑失败。');const ks=yield* many(c,s,own(p),'迫饮 · 可重铸任意张牌',0,own(p).length);
   for(const k of ks)c.remove(k);for(const k of ks)c.discard(k);if(ks.length)c.draw(s,ks.length);yield* c.flush();
  }
 }
}
function* yanjiu(c,s){
 const p=c.p(s),m=p.marks.qyYanjiu,n=m?.round===c.g.round?m.count:0;c.voice(s,'qyYanjiu');
 if(n){yield* c.loseHp(s,n);if(p.alive){const t=yield* seat(c,s,others(c,s),'厌酒 · 选择下次杀伤害增加的角色');if(t!=null)c.p(t).marks.qyYanjiuVulnerable=(c.p(t).marks.qyYanjiuVulnerable||0)+1;}}
 else yield* c.recover(s,1);
}
function* yirang(c,s){
 const p=c.p(s),ks=own(p).filter(k=>category(face(c,s,k))!=='basic');if(!ks.length)return;
 const t=yield* seat(c,s,others(c,s),'揖让 · 可交出所有非基本牌',true);if(t==null)return;
 c.voice(s,'qyYirang');give(c,s,t,ks);yield* c.flush();if(p.alive&&c.p(t).maxHp>p.maxHp){p.maxHp=c.p(t).maxHp;yield* c.recover(s,ks.length);yield* c.flush();}
}
export const grantsSkill=(c,s,id)=>id==='qyZhangu'&&!!c.p(s).marks.qyZongfan;
export function effectiveCard(c,s,k,area){if(area==='hand'&&c.p(s).marks.qyPoyin?.includes(k?.id))return {...k,kind:'jiu',originalKind:k.originalKind||k.kind,originalNature:k.originalNature||k.nature,nature:undefined};return k;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='turnBeginning'){delete p.marks.qyYizheng;delete p.turnMarks.qyMouniUsed;delete p.turnMarks.qyMouniFailed;delete p.turnMarks.qyMouniSkipPlay;delete p.turnMarks.qyMouniSkipDiscard;}
 if(e==='turnStart'&&c.has(s,'qyPoyin'))yield* poyin(c,s);
 if(e==='preparePhase'){if(c.has(s,'qyMouni'))yield* mouni(c,s);if(c.has(s,'qyZhangu'))yield* zhangu(c,s);}
 if(e==='beforePhase'){
  if(d.phase==='play'&&p.turnMarks.qyMouniSkipPlay){d.skip=true;delete p.turnMarks.qyMouniSkipPlay;}
  if(d.phase==='discard'&&p.turnMarks.qyMouniSkipDiscard){d.skip=true;delete p.turnMarks.qyMouniSkipDiscard;}
 }
 if(e==='drawPhase'&&c.has(s,'qyLilu'))yield* lilu(c,s,d);
 if(e==='enterPlayPhase'){p.turnMarks.qyYixiangCount=0;if(c.has(s,'qyYirang'))yield* yirang(c,s);}
 if(e==='useCard'){
  if(c.g.inPlay&&c.g.turn===s)d.card.qyYixiangOrdinal=p.turnMarks.qyYixiangCount=(p.turnMarks.qyYixiangCount||0)+1;
  if(c.has(s,'qyYanjiu')&&d.card?.kind==='jiu'){if(p.marks.qyYanjiu?.round!==c.g.round)p.marks.qyYanjiu={round:c.g.round,count:0};p.marks.qyYanjiu.count++;}
 }
 if(e==='targetsSpecified'&&d.card?.qyYixiangOrdinal===2&&black(d.card))for(const t of d.targets||[])if(t!==s&&c.has(t,'qyYixiang'))(d.ineffectiveTargets??=[]).push(t);
 if(e==='beforeDealDamage')yield* yizheng(c,s,d);
 if(e==='beforeRecover')yield* yizheng(c,s,d);
 if(e==='beforeDamage'){
  if(c.has(s,'qyYixiang')&&d.source!==s&&c.g.inPlay&&c.g.turn===d.source&&d.card?.qyYixiangOrdinal===1){c.voice(s,'qyYixiang');d.amount--;}
  if(p.marks.qyYanjiuVulnerable&&d.card?.kind==='sha'){d.amount+=p.marks.qyYanjiuVulnerable;delete p.marks.qyYanjiuVulnerable;}
 }
 if(e==='damageLanded'&&d.card?.qyMouni)d.card.qyMouni.hit=true;
 if(e==='afterDealDamage'&&c.has(s,'qyKoulue'))yield* koulue(c,s,d);
 if(e==='dying'){
  if(c.g.qyMouniRunning?.target===s)c.g.qyMouniRunning.dying=true;
  for(const o of owners(c,'qyZhaohuo').filter(o=>o!==s))if(c.p(o).maxHp>1){c.voice(o,'qyZhaohuo');const n=c.p(o).maxHp-1;yield* c.loseMaxHp(o,n);if(c.p(o).alive)c.draw(o,n);yield* c.flush();}
 }
 if(e==='endPhase'&&c.has(s,'qyYizheng')){const t=yield* seat(c,s,others(c,s),'翊正 · 可选择一名其他角色',true);if(t!=null){c.voice(s,'qyYizheng');p.marks.qyYizheng=t;}}
 if(e==='turnEnd'){
  if(c.has(s,'qyZongfan'))yield* zongfan(c,s);
  if(c.has(s,'qyPoyin'))yield* question(c,s);
 }
 if(e==='roundEnd')for(const o of owners(c,'qyYanjiu'))yield* yanjiu(c,o);
 if(e==='loseCards'&&p.marks.qyPoyin){const handLost=new Set((d.cards||[]).filter((k,i)=>d.zones[i]==='hand').map(k=>k.id));p.marks.qyPoyin=p.marks.qyPoyin.filter(id=>!handLost.has(id));}
 if(e==='beforeDeathCleanup'&&had(c,s,'qySuiren')){
  const ks=p.hand.filter(k=>damageCard(face(c,s,k)));if(ks.length){const t=yield* seat(c,s,others(c,s),'随认 · 可交出所有杀和伤害锦囊',true);if(t!=null){c.voice(s,'qySuiren');give(c,s,t,ks);yield* c.flush();}}
 }
}
export function publicState(g,p){return {marks:[...(p.marks.qyZongfan?['纵反已觉醒']:[]),...(p.marks.qyYizheng!=null?['翊正 · '+(p.marks.qyYizheng+1)+'号位']:[]),...(p.marks.qyYanjiuVulnerable?['厌酒 · 下次杀伤害+'+p.marks.qyYanjiuVulnerable]:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyKoulue": [],
  "qySuiren": [],
  "qyMouni": [
    "turnMarks.qyMouniUsed",
    "turnMarks.qyMouniFailed",
    "turnMarks.qyMouniSkipPlay",
    "turnMarks.qyMouniSkipDiscard"
  ],
  "qyZongfan": [
    "marks.qyZongfan"
  ],
  "qyLilu": [
    "marks.qyLilu"
  ],
  "qyYizheng": [
    "marks.qyYizheng"
  ],
  "qyYanjiu": [
    "marks.qyYanjiu"
  ],
  "qyPoyin": [],
  "qyZhaohuo": [],
  "qyYixiang": [
    "turnMarks.qyYixiangCount"
  ],
  "qyYirang": [],
  "qyZhangu": [
    "marks.qyZongfan"
  ]
};
