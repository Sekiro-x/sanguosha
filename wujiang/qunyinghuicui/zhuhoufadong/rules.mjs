import { cardInfo, damage, isRed, judge, playable } from '../../../src/game/cards/index.mjs';
import { active, ask, discard, give, others, own, owners, pick, rank, seat } from '../../yijiangchengming/shared.mjs';
export { heroes } from './roster.mjs';

export const extraSkillTexts = {
  qyPanshi: '叛弑：锁定技，准备阶段，你交给拥有技能“慈孝”的角色一张手牌；当你于出牌阶段内使用杀时，对拥有技能“慈孝”的目标角色造成的伤害+1，然后若你因此杀对该目标角色造成了伤害，你结束出牌阶段。'
};
const ordinary = card => card?.kind === 'sha' || cardInfo(card?.kind)?.type === 'trick';
const serial = c => c.g.turnSerial || 0;
const face = (c,s,k) => c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const black = k => k?.suit === 'spade' || k?.suit === 'club' || k?.color === 'black';
const had=(c,s,id)=>c.has(s,id,{allowDead:true});
const marked = (c,s) => c.p(s).marks.qyYizi === true;
const uniqueHandMost = (c,s) => others(c,s).every(t=>c.p(s).hand.length>c.p(t).hand.length);
const aided = (c,s) => c.p(s).marks.qyHanfuJieying?.active === true;
const minsiMark = (c,s) => c.p(s).marks.qyMinsi?.serial === serial(c) ? c.p(s).marks.qyMinsi : null;
function addSkill(p,id) { if(!p.extraSkills?.includes(id))(p.extraSkills??=[]).push(id); }
function removeSkill(p,id) { if(p.extraSkills)p.extraSkills=p.extraSkills.filter(k=>k!==id); }
function yizi(c,s,value) {
  if(value){c.p(s).marks.qyYizi=true;addSkill(c.p(s),'qyPanshi');}
  else {delete c.p(s).marks.qyYizi;removeSkill(c.p(s),'qyPanshi');}
}
export const grantsSkill = (c,s,id) => id === 'qyPanshi' && marked(c,s);
export function canSum(cards,total,value=rank) {
  if(total<0)return false;
  const possible=new Set([0]);
  for(const k of cards)for(const sum of [...possible])if(sum+value(k)<=total)possible.add(sum+value(k));
  return possible.has(total);
}
function* sumCards(c,s,cards,total,label,optional=false) {
  const value=k=>rank(face(c,s,k));
  if(!canSum(cards,total,value))return [];
  const selected=[];let left=total;
  while(left>0) {
    const pool=cards.filter(k=>!selected.includes(k));
    const legal=pool.filter(k=>value(k)>0&&value(k)<=left&&canSum(pool.filter(x=>x!==k),left-value(k),value));
    const options=legal.map(k=>({value:k.id,card:k.id,label:c.label(k)}));
    if(optional&&selected.length===0)options.push({value:'pass',label:'不弃置'});
    const answer=yield* c.choose(s,label+' · 还需点数 '+left,options);
    if(answer==='pass')return [];
    const k=legal.find(k=>k.id===answer);
    selected.push(k);left-=value(k);
  }
  return selected;
}
function* cixiao(c,s) {
  const current=others(c,s).filter(t=>marked(c,t));
  const destinations=others(c,s).filter(t=>!marked(c,t));
  if(!destinations.length||current.length&&!own(c.p(s)).length)return;
  const target=yield* seat(c,s,destinations,current.length?'慈孝 · 可转移义子标记':'慈孝 · 可指定一名义子',true);
  if(target==null)return;
  const from=current.length?yield* seat(c,s,current,'慈孝 · 选择移走标记的角色'):null;
  if(from!=null) {
    const cost=yield* pick(c,s,own(c.p(s)),'慈孝 · 弃置一张牌以转移标记');
    if(!cost)return;
    c.discard(cost,s);yield* c.flush();
    if(!c.p(s).alive||!c.p(target).alive)return;
    yizi(c,from,false);
  }
  c.voice(s,'qyCixiao');yizi(c,target,true);
}
function* panshi(c,s) {
  for(const owner of owners(c,'qyCixiao').filter(t=>t!==s)) {
    if(!c.p(s).hand.length||!c.p(s).alive)break;
    const k=yield* pick(c,s,c.p(s).hand,'叛弑 · 交给'+c.name(owner)+'一张手牌');
    c.voice(s,'qyPanshi');give(c,s,owner,[k]);yield* c.flush();
  }
}
function* firstDamage(c,d) {
  if(!d?.qyXianshuaiFirst || d.qyXianshuaiDone)return;
  d.qyXianshuaiDone=true;
  for(const owner of owners(c,'qyXianshuai')) {
    c.voice(owner,'qyXianshuai');c.draw(owner,1);yield* c.flush();
    if(owner===d.source && c.p(owner).alive && c.p(d.target)?.alive)yield* damage(c,owner,d.target,1);
  }
}
function* minsi(c,s) {
  const ks=yield* sumCards(c,s,own(c.p(s)),13,'敏思');
  if(!ks.length)return;
  c.p(s).turnMarks.qyMinsi=true;c.voice(s,'qyMinsi');
  discard(c,ks,s);yield* c.flush();if(!c.p(s).alive)return;
  const drawn=c.draw(s,ks.length*2)||[];
  c.p(s).marks.qyMinsi={serial:serial(c),ids:drawn.map(k=>k.id)};
  yield* c.flush();
}
function* jijing(c,s) {
  if(!(yield* ask(c,s,'吉境 · 是否判定并尝试弃牌回复体力？')))return;
  c.voice(s,'qyJijing');const result=yield* judge(c,s,'吉境');
  if(!result||!c.p(s).alive)return;
  const ks=yield* sumCards(c,s,own(c.p(s)),rank(result),'吉境',true);
  if(!ks.length)return;
  discard(c,ks,s);yield* c.flush();if(c.p(s).alive)yield* c.recover(s,1);
}
function* zhuide(c,s) {
  const t=yield* seat(c,s,others(c,s),'追德 · 可令一名其他角色获得四种基本牌',true);
  if(t==null)return;c.voice(s,'qyZhuide');
  const available=[...new Set(c.g.deck.filter(k=>cardInfo(k.kind)?.type==='basic').map(k=>k.kind))];
  // Different elemental 杀 share the same card name and count only once.
  const chosen=[];
  for(let n=0;n<4&&available.length;n++) {
    const index=c.random?c.random(available.length):0,kind=available.splice(index,1)[0];
    const cards=c.g.deck.filter(k=>k.kind===kind);
    if(cards.length)chosen.push(cards[c.random?c.random(cards.length):0]);
  }
  for(const k of chosen)c.remove(k);
  if(chosen.length)c.gain(t,...chosen);
  yield* c.flush();
}
function* jieying(c,s) {
  const t=yield* seat(c,s,others(c,s),'节应 · 可援助一名其他角色的下个回合',true);
  if(t==null)return;c.voice(s,'qyHanfuJieying');
  c.p(t).marks.qyHanfuJieying={owner:s,active:false,stopped:false};
}
function* addJieyingTarget(c,s,d) {
  if(!aided(c,s)||!ordinary(d.card)||d.targets?.length!==1)return;
  const choices=c.alive().filter(t=>!d.targets.includes(t)&&c.canAddTarget(s,t,d.card,d.targets));
  const t=yield* seat(c,s,choices,'节应 · 可额外指定一个目标',true);
  if(t!=null)d.targets.push(t);
}
function* weipo(c,owner,source,card) {
  const p=c.p(owner);
  if(source===owner||!c.has(owner,'qyHanfuWeipo')||p.marks.qyHanfuWeipoDisabled||!ordinary(card))return;
  const tracked=card.qyHanfuWeipo??=[];
  if(tracked.some(entry=>entry.owner===owner))return;
  tracked.push({owner,source});c.voice(owner,'qyHanfuWeipo');
  if(p.hand.length<p.maxHp)c.draw(owner,p.maxHp-p.hand.length);
  yield* c.flush();
}
function* finishWeipo(c,card) {
  const entries=card?.qyHanfuWeipo || [];
  delete card?.qyHanfuWeipo;
  for(const {owner,source} of entries) {
    const p=c.p(owner);
    if(!p?.alive||p.hand.length>=p.maxHp)continue;
    p.marks.qyHanfuWeipoDisabled=true;
    if(p.hand.length&&c.p(source)?.alive) {
      const k=yield* pick(c,owner,p.hand,'危迫 · 交给用牌者一张手牌');
      give(c,owner,source,[k]);yield* c.flush();
    }
  }
}
export function activeSkills(c,s) {
  const p=c.p(s);
  if(c.has(s,'qyMinsi')&&!p.turnMarks.qyMinsi&&canSum(own(p),13,k=>rank(face(c,s,k))))
    return [active('qyMinsi','敏思')];
  return [];
}
export function* useSkill(c,s,id) {
  if(id!=='qyMinsi')return false;
  if(!activeSkills(c,s).length)return false;
  yield* minsi(c,s);return true;
}
export function ignoresCardDistance(c,s,t,card) {
  if(aided(c,s)&&!c.p(s).marks.qyHanfuJieying.checking&&ordinary(card))return true;
  const mark=minsiMark(c,s),materials=card?.subcards || (card?.id?[card]:[]);
  return !!mark&&black(card)&&materials.length>0&&materials.every(k=>mark.ids.includes(k.id));
}
export const ignoreSlashRange = ignoresCardDistance;
export function cardAllowed(c,s,card,mode) {
  if(mode==='use'&&aided(c,s)&&c.p(s).marks.qyHanfuJieying.stopped)return false;
  return true;
}
export function* heroHook(c,event,s,d={}) {
  const p=c.p(s);if(!p)return;
  if(event==='turnBeginning') {
    delete p.marks.qyHanfuWeipoDisabled;
    if(p.marks.qyHanfuJieying)p.marks.qyHanfuJieying.active=true;
  }
  if(event==='enterPlayPhase')delete p.turnMarks.qyMinsi;
  if(event==='preparePhase') {
    if(c.has(s,'qyCixiao'))yield* cixiao(c,s);
    if(c.has(s,'qyPanshi'))yield* panshi(c,s);
  }
  if(event==='beforeUseCommit'&&aided(c,s)&&ordinary(d.card)&&d.targets?.length>1) {
    const mark=p.marks.qyHanfuJieying;mark.checking=true;
    try {if(d.targets.some(t=>!playable(c,s,d.card,{...d.opts,target:t}))) {d.cancelled=true;c.log('节应仅对原始单目标牌提供距离加成，请重新选择合法目标。');}}
    finally {delete mark.checking;}
  }
  if(event==='targetsSpecified') {
    yield* addJieyingTarget(c,s,d);
    if(c.has(s,'qyPanshi')&&c.g.inPlay&&c.g.turn===s&&d.card?.kind==='sha')d.card.qyPanshiOwner=s;
    if(c.has(s,'qyFuqi')&&ordinary(d.card)) {
      c.voice(s,'qyFuqi');
      d.card.cannotRespondSeats=[...new Set([...(d.card.cannotRespondSeats||[]),...others(c,s).filter(t=>c.distance(s,t)===1)])];
    }
    for(const t of [...(d.targets||[])])if(c.p(t)?.alive)yield* weipo(c,t,s,d.card);
  }
  if(event==='afterSlashTarget')yield* weipo(c,s,d.source,d.card);
  if(event==='beforeTrickTarget')yield* weipo(c,s,d.source,d.card);
  if(event==='beforeDealDamage') {
    if(c.has(s,'qyJiaozi')&&uniqueHandMost(c,s)){c.voice(s,'qyJiaozi');d.amount++;}
    if(d.card?.qyPanshiOwner===s&&c.has(d.target,'qyCixiao')){c.voice(s,'qyPanshi');d.amount++;}
  }
  if(event==='beforeDamage'&&c.has(s,'qyJiaozi')&&uniqueHandMost(c,s)){c.voice(s,'qyJiaozi');d.amount++;}
  if(event==='damageLanded') {
    if(c.g.qyXianshuaiRound!==c.g.round){c.g.qyXianshuaiRound=c.g.round;d.qyXianshuaiFirst=true;}
    if(d.card?.qyPanshiOwner===d.source&&c.has(d.target,'qyCixiao')&&c.p(d.source)?.alive)c.p(d.source).turnMarks.annualEndPlay=true;
    if(d.source!=null&&aided(c,d.source))c.p(d.source).marks.qyHanfuJieying.stopped=true;
  }
  if(event==='damageFinished')yield* firstDamage(c,d);
  if(event==='afterDamage'&&c.has(s,'qyJijing'))yield* jijing(c,s);
  if(event==='endPhase'&&c.has(s,'qyHanfuJieying'))yield* jieying(c,s);
  if(event==='cardFinished')yield* finishWeipo(c,d.card);
  if(event==='discardPhase') {
    const mark=minsiMark(c,s);
    if(mark)for(const k of p.hand)if(mark.ids.includes(k.id)&&isRed(face(c,s,k)))d.exemptHandIds.add(k.id);
  }
  if(event==='turnFinished') {
    if(p.marks.qyHanfuJieying?.active)delete p.marks.qyHanfuJieying;
    for(const q of c.g.players)delete q.marks.qyMinsi;
  }
  if(event==='beforeDeathCleanup'&&had(c,s,'qyZhuide'))yield* zhuide(c,s);
}
export function publicState(g,p) {
  const marks=[];
  if(p.marks.qyYizi)marks.push('义子');
  if(p.marks.qyHanfuJieying)marks.push(p.marks.qyHanfuJieying.active?'节应 · 本回合':'节应 · 下回合');
  if(p.marks.qyHanfuJieying?.stopped)marks.push('节应 · 不能使用牌');
  if(p.marks.qyHanfuWeipoDisabled)marks.push('危迫失效');
  return {marks};
}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyCixiao": [],
  "qyXianshuai": [],
  "qyMinsi": [
    "marks.qyMinsi"
  ],
  "qyJijing": [],
  "qyZhuide": [],
  "qyHanfuJieying": [],
  "qyHanfuWeipo": [
    "marks.qyHanfuWeipoDisabled"
  ],
  "qyFuqi": [],
  "qyJiaozi": [],
  "qyPanshi": [
    "marks.qyYizi"
  ]
};
