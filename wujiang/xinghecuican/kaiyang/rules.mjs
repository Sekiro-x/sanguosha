import {cardInfo,damage} from '../../../src/game/cards/index.mjs';
import {active,ask,damageCard,discard,face,loseSkill,many,moveField,noResponse,others,own,owners,pick,seat,serial,turn} from '../shared.mjs';
export {heroes} from './roster.mjs';
export const skillState={xhJuefa:['marks.xhJuefaUsed','marks.xhJuefa'],xhChongwei:['marks.xhChongwei','marks.xhChongweiGone'],xhChongzu:['marks.xhChongweiGone','marks.xhChongzuNext','marks.qyExpansionTurn.xhChongzuDraw'],xhRuijun:['turnMarks.xhRuijun','turnMarks.xhRuijunSeen']};
const selfDefault=k=>cardInfo(k.kind)?.type==='equip'||['tao','jiu','wuzhong','taoyuan','wugu','shandian'].includes(k.kind);
const costs=(c,s)=>own(c.p(s)).filter(k=>selfDefault(face(c,s,k))&&c.canDiscard(s,s,k));
function* weigu(c,o,d){const p=c.p(o),cost=yield* pick(c,o,costs(c,o),'维谷 · 可弃置默认目标包含自己的牌',true);if(!cost)return;c.voice(o,'xhWeigu');c.discard(cost,o);yield* c.flush();const m=p.marks.xhJuefa,opts=[{value:'action',label:m?'对一名角色造成2点伤害':'移动场上一张牌'},{value:'targets',label:'令攻击范围内其他角色也成为此牌目标'}],a=yield* c.choose(o,'维谷 · 选择效果',opts);if(a==='action'){if(m){const t=yield* seat(c,o,c.alive(),'维谷 · 选择承受2点伤害的角色'),old=c.g.xhWeiguDamage;c.g.xhWeiguDamage=o;try{yield* damage(c,o,t,2);}finally{c.g.xhWeiguDamage=old;}}else yield* moveField(c,o,'维谷');}else{for(const t of others(c,o))if(t!==d.source&&!d.targets.includes(t)&&c.inAttackRange(o,t)&&c.cardTargetAllowed(d.source,t,d.card)!==false)d.targets.push(t);}const list=d.card.xhWeigu??=[];list.push({owner:o,hit:false});}
function* chongzu(c,s){const p=c.p(s),m=turn(c,s),opts=[{value:'free',label:'下一张牌无距离次数限制且不可响应'},...(!m.xhChongzuDraw?[{value:'draw',label:'摸三张牌（本回合限一次）'}]:[]),...(p.marks.xhChongweiGone?[{value:'hit',label:'下一张牌指定目标后对一名其他目标造成1点伤害'}]:[])];const a=yield* c.choose(s,'冲阻 · 可选择一项',[...opts,{value:'pass',label:'不发动'}]);if(a==='pass')return;c.voice(s,'xhChongzu');if(a==='draw'){m.xhChongzuDraw=true;c.draw(s,3);yield* c.flush();}else(p.marks.xhChongzuNext??={})[a]=true;}
export function activeSkills(c,s){return c.has(s,'xhJuefa')&&!c.p(s).marks.xhJuefaUsed?[active('xhJuefa','绝伐')]:[];}
export function* useSkill(c,s,id){if(id!=='xhJuefa'||!activeSkills(c,s).length)return false;c.p(s).marks.xhJuefaUsed=true;c.p(s).marks.xhJuefa={next:null,killed:false};c.voice(s,'xhJuefa');return true;}
export const distanceBonus=(c,s,t)=>s!==t&&c.has(s,'xhChongwei')?Math.max(0,3-(c.p(s).marks.xhChongwei||0)):0;
export const attackRangeExcludes=(c,s,t)=>!!c.p(s).turnMarks.xhRuijun&&s!==t&&c.p(s).turnMarks.xhRuijun.target!==t;
export const ignoresCardDistance=(c,s,t,k)=>c.p(s).turnMarks.xhRuijun?.target===t||!!c.p(s).marks.xhChongzuNext?.free||!!k?.xhChongzuFree;
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=(c,s,t,k)=>!!c.p(s).marks.xhChongzuNext?.free||!!k?.xhChongzuFree;
export function cardAllowed(c,s,k,mode){return !(mode==='use'&&c.has(s,'xhGangyi')&&c.g.turn===s&&!turn(c,s).xhGangyiDamage&&k.kind==='tao');}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='turnBeginning'&&p.marks.xhJuefa&&p.marks.xhJuefa.next==null)p.marks.xhJuefa.next=serial(c);
 if(e==='enterPlayPhase'){delete p.turnMarks.xhRuijun;delete p.turnMarks.xhRuijunSeen;}
 if(e==='useCard'&&p.marks.xhChongzuNext){const m=p.marks.xhChongzuNext;delete p.marks.xhChongzuNext;if(m.free){d.card.xhChongzuFree=true;noResponse(d.card,c.alive());}if(m.hit)d.card.xhChongzuHit=true;}
 if(e==='targetsSpecified'){
  if(damageCard(d.card)&&d.targets.length===1){const candidates=[...new Set([s,d.targets[0]])];for(const o of candidates)if(c.has(o,'xhWeigu')&&costs(c,o).length)yield* weigu(c,o,{...d,source:s});}
  if(d.card?.xhChongzuHit){const t=yield* seat(c,s,d.targets.filter(t=>t!==s&&c.p(t).alive),'冲阻 · 可对一名其他目标造成1点伤害',true);if(t!=null)yield* damage(c,s,t,1);}
  if(c.has(s,'xhRuijun')&&c.g.inPlay&&c.g.turn===s&&!p.turnMarks.xhRuijunSeen&&d.targets.some(t=>t!==s)){p.turnMarks.xhRuijunSeen=true;const t=yield* seat(c,s,d.targets.filter(t=>t!==s),'锐军 · 可指定本阶段集中攻击目标',true);if(t!=null){p.turnMarks.xhRuijun={target:t,last:0};c.voice(s,'xhRuijun');c.draw(s,p.maxHp-p.hp+1);yield* c.flush();}}
 }
 if(e==='beforeDealDamage'&&p.turnMarks.xhRuijun?.target===d.target){c.voice(s,'xhRuijun');d.amount=Math.min(5,p.turnMarks.xhRuijun.last+1);}
 if(e==='damageFinished'){
  for(const m of d.card?.xhWeigu||[])m.hit=true;
  if(d.source!=null){turn(c,d.source).xhGangyiDamage=true;const q=c.p(d.source);if(q.turnMarks.xhRuijun?.target===s)q.turnMarks.xhRuijun.last=d.amount;
   if(c.has(d.source,'xhChongwei')){q.marks.xhChongwei=(q.marks.xhChongwei||0)+1;if(q.marks.xhChongwei>=3){c.voice(d.source,'xhChongwei');q.marks.xhChongweiGone=true;loseSkill(c,d.source,'xhChongwei');yield* c.recover(d.source,1);c.draw(d.source,q.hp);yield* c.flush();}}
  }
 }
 if(e==='beforeRecover'&&c.has(s,'xhGangyi')&&p.hp<=0&&['tao','jiu'].includes(d.card?.kind)){c.voice(s,'xhGangyi');d.amount++;}
 if(e==='cardFinished'){
  const list=d.card?.xhWeigu||[];delete d.card?.xhWeigu;for(const m of list)if(!m.hit&&c.p(m.owner).alive){yield* c.loseHp(m.owner,1);if(c.p(m.owner).alive){c.draw(m.owner,2);yield* c.flush();}}
  if(c.has(s,'xhChongzu')&&d.targets?.includes(s))yield* chongzu(c,s);
 }
 if(e==='death'&&d.source!=null){const q=c.p(d.source);if(q.marks.xhJuefa){q.marks.xhJuefa.killed=true;if(c.g.xhWeiguDamage===d.source&&q.alive){yield* c.recover(d.source,q.maxHp-q.hp);if(q.hand.length<q.maxHp)c.draw(d.source,q.maxHp-q.hand.length);else if(q.hand.length>q.maxHp){const n=q.hand.length-q.maxHp;discard(c,yield* many(c,d.source,q.hand,'绝伐 · 将手牌调整至体力上限',n,n),d.source);}yield* c.flush();}}}
 if(e==='afterPlayPhase')delete p.turnMarks.xhRuijun;
 if(e==='turnEnd'&&p.marks.xhJuefa?.next===serial(c)){const hit=p.marks.xhJuefa.killed;delete p.marks.xhJuefa;if(!hit&&p.alive)yield* c.loseHp(s,Math.max(0,p.hp));}
}

for(const id of ["xhWeigu", "xhJuefa", "xhChongwei", "xhChongzu", "xhRuijun", "xhGangyi"])skillState[id]??=[];
