import {damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,color,discard,face,many,manySeats,others,own,owners,virtual} from '../../qunyinghuicui/expansion-shared.mjs';

const phaseKey=c=>String(c.g.turnSerial||0)+':'+String(c.g.phaseId??c.g.phase??'initial');
const phase=(c,s)=>{const p=c.p(s),key=phaseKey(c);if(p.marks.mingPhase?.key!==key)p.marks.mingPhase={key,anji:0,gains:{}};return p.marks.mingPhase;};
const turn=(c,s)=>{const p=c.p(s),serial=c.g.turnSerial||0;if(p.marks.mingTurn?.serial!==serial)p.marks.mingTurn={serial,harmedBy:[]};return p.marks.mingTurn;};
const blackCosts=(c,s)=>own(c.p(s)).filter(k=>color(face(c,s,k))==='black'&&c.canDiscard(s,s,k));
const costCount=(c,s)=>phase(c,s).anji+1;
const allowed=(c,s,kind,opts={})=>c.has(s,'mingAnji')&&['sha','shan'].includes(kind)&&blackCosts(c,s).length>=costCount(c,s)&&c.cardAllowed(s,virtual(kind),opts.forUse||opts.useDodge?'use':'respond');

export const skillState={
 mingChengpo:['marks.mingDomain','marks.mingChengpoCounts','marks.mingPhase.gains','marks.mingTurn.harmedBy'],
 mingMingxi:['marks.mingMingxiUsed','marks.mingMingxiBonus'],mingAnji:['marks.mingPhase.anji'],
};
export function initializeDomain(c,s){
 // BWIKI 领域：开局按身位距离确定，不受坐骑与阵亡改变。
 const order=c.tableOrder(),index=order.indexOf(s),n=order.length;
 c.p(s).marks.mingDomain=order.filter(t=>t!==s&&Math.min(Math.abs(index-order.indexOf(t)),n-Math.abs(index-order.indexOf(t)))<=3);
}
function* chengpoGain(c,target){
 for(const s of owners(c,'mingChengpo')){
  const p=c.p(s);if(!p.marks.mingDomain)initializeDomain(c,s);
  if(!p.marks.mingDomain.includes(target))continue;
  const gains=phase(c,s).gains;gains[target]=(gains[target]||0)+1;
  if(gains[target]%2||turn(c,s).harmedBy.includes(target))continue;
  const pool=own(c.p(target)).filter(k=>c.canDiscard(target,target,k));if(!pool.length)continue;
  c.voice(s,'mingChengpo');const k=pool[c.random(pool.length)];c.discard(k,target);
  if(!own(c.p(target)).some(x=>x.id===k.id)){const counts=p.marks.mingChengpoCounts??={};counts[target]=(counts[target]||0)+1;}
  yield* c.flush();
 }
}
function* chengpoEnd(c,s){
 const counts=c.p(s).marks.mingChengpoCounts||{};
 for(const target of c.order(c.g.turn??s)){
  const n=counts[target]||0;if(target===s||!n||n<c.p(target).hp)continue;
  if(yield* ask(c,s,'惩魄 · 对'+c.name(target)+'造成'+n+'点伤害并重置累计？')){
   c.voice(s,'mingChengpo');counts[target]=0;yield* damage(c,s,target,n);
  }
 }
}
function* mingxi(c,s){
 const p=c.p(s),used=p.marks.mingMingxiUsed||0,limit=1+(p.marks.mingMingxiBonus||0);
 if(used>=limit||p.hp>=p.maxHp||!(yield* ask(c,s,'冥袭 · 摸当前体力值张牌并执行额外出牌回合？')))return;
 p.marks.mingMingxiUsed=used+1;c.voice(s,'mingMingxi');c.draw(s,Math.max(0,p.hp));yield* c.flush();
 if(p.alive)c.extraTurn(s,{playOnly:true,mingMingxiOwner:s});
}
function* anji(c,s,kind,opts={}){
 const n=costCount(c,s),cards=yield* many(c,s,blackCosts(c,s),'黯击 · 弃置'+n+'张黑色牌',n,n);
 const result={...virtual(kind),mingAnjiOwner:s,mingAnjiCount:n};
 function* pay(){phase(c,s).anji++;c.voice(s,'mingAnji');discard(c,cards,s);yield* c.flush();return true;}
 if(opts.play){yield* useCard(c,s,result,{noLimit:true,cancellable:true,confirmUse:pay});return result;}
 yield* pay();return result;
}
export function activeSkills(c,s){return allowed(c,s,'sha',{forUse:true})&&playable(c,s,{...virtual('sha'),mingAnjiOwner:s},{noLimit:true})?[active('mingAnji','黯击 · 弃黑牌视为杀')]:[];}
export function* useSkill(c,s,id){if(id!=='mingAnji'||!activeSkills(c,s).length)return false;yield* anji(c,s,'sha',{play:true});return true;}
export const respondOptions=(c,s,kind,opts={})=>allowed(c,s,kind,opts)?[active('mingAnji','黯击 · 弃黑牌视为'+(kind==='sha'?'杀':'闪'))]:[];
export function* respondSkill(c,s,kind,value,opts={}){if(value!=='skill:mingAnji'||!allowed(c,s,kind,opts))return null;return yield* anji(c,s,kind,opts);}
export const freeSlash=(c,s,k)=>k?.mingAnjiOwner===s;
export const ignoresCardLimit=(c,s,t,k)=>freeSlash(c,s,k);
export const ignoresCardDistance=(c,s)=>c.g.turn===s&&c.g.turnOptions?.mingMingxiOwner===s;
export const ignoreSlashRange=ignoresCardDistance;
export function publicState(g,p){const marks=[];if(p.marks.mingDomain)marks.push('领域 '+p.marks.mingDomain.map(s=>s+1).join('、'));for(const [s,n]of Object.entries(p.marks.mingChengpoCounts||{}))if(n)marks.push('惩魄 '+(Number(s)+1)+'号位 · '+n);if(p.marks.mingMingxiUsed)marks.push('冥袭剩余 '+Math.max(0,1+(p.marks.mingMingxiBonus||0)-p.marks.mingMingxiUsed));return {marks};}
export function* heroHook(c,event,s,d={}){
 if(event==='gameStart')for(const owner of owners(c,'mingChengpo'))initializeDomain(c,owner);
 if(event==='afterGainCards'&&d.cards?.length)yield* chengpoGain(c,s);
 if(event==='damageLanded'&&d.source!=null&&c.has(s,'mingChengpo')){const harmed=turn(c,s).harmedBy;if(!harmed.includes(d.source))harmed.push(d.source);}
 if(event==='afterDealDamage'&&d.card?.mingAnjiOwner===s&&c.has(s,'mingAnji')){
  const targets=yield* manySeats(c,s,c.alive(),'黯击 · 可令至多'+d.card.mingAnjiCount+'名角色摸一张牌',Math.min(d.card.mingAnjiCount,c.alive().length));for(const target of targets)c.draw(target,1);yield* c.flush();
 }
 if(event==='turnEnd'){
  for(const owner of owners(c,'mingChengpo'))yield* chengpoEnd(c,owner);
  for(const owner of owners(c,'mingMingxi'))yield* mingxi(c,owner);
 }
 if(event==='beforeDeathCleanup'&&d.source!=null&&c.g.turnOptions?.mingMingxiOwner===d.source&&c.has(d.source,'mingMingxi'))c.p(d.source).marks.mingMingxiBonus=(c.p(d.source).marks.mingMingxiBonus||0)+1;
}
