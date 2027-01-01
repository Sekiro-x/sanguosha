import {cardInfo,damage,judge,playable,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {active,ask,category,damageCard,discard,face,give,many,manySeats,ordinary,others,own,owners,pick,rank,requestSlash,seat,serial,show,turn,virtual} from '../shared.mjs';
export {heroes} from './roster.mjs';
export const skillState={xhDangchen:['turnMarks.xhDangchen'],xhSaying:['marks.xhSaying'],xhJizhan:['marks.qyExpansionTurn.xhFirstDamage','marks.qyExpansionTurn.xhNonDamage']};
function round(c){if(c.g.xhYaoguangRound?.round!==c.g.round)c.g.xhYaoguangRound={round:c.g.round,hits:{}};return c.g.xhYaoguangRound;}
function sayingState(c,s){const p=c.p(s);if(p.marks.xhSaying?.round!==c.g.round)p.marks.xhSaying={round:c.g.round,used:[]};return p.marks.xhSaying;}
const equips=c=>c.alive().flatMap(t=>c.p(t).equip.map(k=>({seat:t,card:k})));
const usableEquips=(c,s)=>c.p(s).hand.filter(k=>category(face(c,s,k))==='equip'&&playable(c,s,k));
const sayingReady=(c,s,kind)=>c.has(s,'xhSaying')&&!sayingState(c,s).used.includes(kind)&&(['sha','shan'].includes(kind)?usableEquips(c,s).length:equips(c).length);
function* saying(c,s,kind,opts){sayingState(c,s).used.push(kind);c.voice(s,'xhSaying');if(['sha','shan'].includes(kind)){const k=yield* pick(c,s,usableEquips(c,s),'飒影 · 使用一张装备牌');yield* useCard(c,s,k);}else{const all=equips(c),k=yield* pick(c,s,all.map(x=>x.card),'飒影 · 获得一张装备区里的牌');c.remove(k,s);c.gain(s,k);yield* c.flush();}if(!c.p(s).alive)return null;const k=virtual(kind);if(opts)return k;if(playable(c,s,k))yield* useCard(c,s,k,{cancellable:true});}
function* jiaohao(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).equip.length<=p.equip.length&&c.canPindian(s,t)&&c.p(t).hand.length),'骄豪 · 选择拼点角色');p.turnMarks.xhJiaohao=true;c.voice(s,'xhJiaohao');const r=yield* c.pindian(s,t,'骄豪');if(r.fromRank===r.toRank)return;const winner=r.won?s:t;if(!c.p(winner).alive)return;const ks=[r.fromCard,r.toCard].filter(k=>c.g.discard.some(x=>x.id===k.id)),a=yield* c.choose(s,'骄豪 · 可令胜者获得拼点牌或使用杀',[...(ks.length?[{value:'gain',label:'获得拼点牌'}]:[]),{value:'sha',label:'令其使用一张杀'},{value:'pass',label:'不发动'}]);if(a==='gain'){for(const k of ks)c.remove(k);c.gain(winner,...ks);yield* c.flush();}if(a==='sha'){const valid=others(c,winner).filter(t=>playable(c,winner,virtual('sha'),{target:t,noLimit:true})),target=yield* seat(c,winner,valid,'骄豪 · 可选择杀的目标',true);if(target!=null)yield* requestSlash(c,winner,target,'骄豪 · 可使用一张杀');}}
function* dangchen(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s),'荡尘 · 可令另一名角色交给任意牌',true);if(t==null)return;const ks=yield* many(c,t,own(c.p(t)),'荡尘 · 可交给任意张牌',0);if(!ks.length)return;c.voice(s,'xhDangchen');give(c,t,s,ks);yield* c.flush();if(p.alive&&own(p).length>=ks.length&&(yield* ask(c,s,'荡尘 · 是否弃置等量牌并获得判定加次效果？'))){const cost=yield* many(c,s,own(p),'荡尘 · 弃置等量牌',ks.length,ks.length);discard(c,cost,s);p.turnMarks.xhDangchen={target:t,count:ks.length};yield* c.flush();}}
export function activeSkills(c,s){const p=c.p(s),a=[];for(const kind of ['sha','tao','jiu'])if(sayingReady(c,s,kind)&&playable(c,s,virtual(kind)))a.push(active('xhSaying:'+kind,'飒影 · '+cardInfo(kind).name));if(c.has(s,'xhJiaohao')&&!p.turnMarks.xhJiaohao&&p.hand.length&&others(c,s).some(t=>c.p(t).equip.length<=p.equip.length&&c.canPindian(s,t)&&c.p(t).hand.length))a.push(active('xhJiaohao','骄豪'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;if(id==='xhJiaohao')yield* jiaohao(c,s);else yield* saying(c,s,id.split(':')[1]);return true;}
export function respondOptions(c,s,kind,opts={}){return ['sha','shan','tao','jiu'].includes(kind)&&(opts.forUse||opts.useDodge||opts.rescue||['tao','jiu'].includes(kind))&&sayingReady(c,s,kind)?[active('xhSaying','飒影')]:[];}
export function* respondSkill(c,s,kind,value,opts={}){if(value==='skill:xhSaying')return yield* saying(c,s,kind,opts);return null;}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='enterPlayPhase'){delete p.turnMarks.xhJiaohao;delete p.turnMarks.xhDangchen;if(c.has(s,'xhDangchen'))yield* dangchen(c,s);}
 if(e==='afterPlayPhase')delete p.turnMarks.xhDangchen;
 if(e==='loseCards'&&d.zones?.includes('equip'))for(const o of owners(c,'xhJianyu'))if(o!==s&&c.g.turn===o){c.voice(o,'xhJianyu');c.draw(o,1);yield* c.flush();}
 if(e==='useCard'&&c.g.turn===s){if(!damageCard(d.card))turn(c,s).xhNonDamage=(turn(c,s).xhNonDamage||0)+1;else if(!turn(c,s).xhFirstDamage){turn(c,s).xhFirstDamage=true;d.card.xhFirstDamage=true;}}
 if(e==='targetsSpecified'){
  const m=p.turnMarks.xhDangchen;if(m&&d.targets.includes(m.target)&&ordinary(d.card)&&(yield* ask(c,s,'荡尘 · 是否判定额外结算？'))){const k=yield* judge(c,s,'荡尘');if(rank(k)%m.count===0)(d.extraTargetEffects??={})[m.target]=((d.extraTargetEffects||{})[m.target]||0)+1;}
  if(c.has(s,'xhLianzhan')&&damageCard(d.card)&&d.targets.length===1){const possible=c.alive().filter(t=>c.canAddTarget(s,t,d.card,d.targets)),a=yield* c.choose(s,'连战 · 可增加目标或额外结算',[...(possible.length?[{value:'add',label:'增加一个目标'}]:[]),{value:'repeat',label:'额外结算一次'},{value:'pass',label:'不发动'}]);if(a!=='pass'){c.voice(s,'xhLianzhan');if(a==='add')d.targets.push(yield* seat(c,s,possible,'连战 · 选择额外目标'));else d.effectCount=(d.effectCount||1)+1;d.card.xhLianzhan={owner:s,targets:[...d.targets],hits:0};}}
  if(c.has(s,'xhJizhan')&&d.card?.xhFirstDamage&&c.g.turn===s){const t=yield* seat(c,s,d.targets,'急战 · 可令其中一个目标承受额外伤害',true);if(t!=null){c.voice(s,'xhJizhan');d.card.xhJizhan={owner:s,target:t,bonus:Math.max(0,2-(turn(c,s).xhNonDamage||0)),hit:false};}}
  for(const t of d.targets||[])if(t!==s&&p.alive){for(const id of ['xhWeiming','xhCuxia'])if(c.has(t,id)){const hp=id==='xhWeiming'?p.hp<c.p(t).hp:p.hp>c.p(t).hp,prior=id==='xhWeiming'?round(c).hits[t]?.includes(s):round(c).hits[s]?.includes(t);if(hp||prior){c.voice(t,id);if(p.hand.length)c.discard(p.hand[c.random(p.hand.length)],t);if(hp&&prior)c.draw(t,1);yield* c.flush();}}}
 }
 if(e==='beforeDealDamage'&&d.card?.xhJizhan?.owner===s&&d.card.xhJizhan.target===d.target)d.amount+=d.card.xhJizhan.bonus;
 if(e==='damageFinished'){
  if(d.source!=null){const hits=round(c).hits[d.source]??=[];if(!hits.includes(s))hits.push(s);}
  if(d.card?.xhLianzhan&&d.card.xhLianzhan.targets.includes(s))d.card.xhLianzhan.hits++;
  if(d.card?.xhJizhan)d.card.xhJizhan.hit=true;
 }
 if(e==='cardFinished'){
  const l=d.card?.xhLianzhan;if(l&&l.owner===s){delete d.card.xhLianzhan;if(l.hits===2&&p.alive&&(yield* ask(c,s,'连战 · 是否回复体力（未受伤改摸两张）？'))){if(p.hp<p.maxHp)yield* c.recover(s,1);else c.draw(s,2);yield* c.flush();}if(l.hits===0)for(const t of l.targets)if(c.p(t).alive&&p.alive){const k=virtual(d.card.kind,[],d.card.nature),opts={target:s,noLimit:true,singleTarget:true};if(playable(c,t,k,opts))yield* useCard(c,t,k,opts);}}
  const j=d.card?.xhJizhan;if(j&&j.owner===s&&!j.hit&&p.alive&&c.p(j.target).alive)yield* damage(c,j.target,s,1);
 }
}

for(const id of ["xhDangchen", "xhJianyu", "xhSaying", "xhJiaohao", "xhLianzhan", "xhWeiming", "xhJizhan", "xhCuxia"])skillState[id]??=[];
