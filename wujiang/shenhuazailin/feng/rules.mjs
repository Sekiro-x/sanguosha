import { cardInfo, cardNames, damage, judge, playable, useCard } from '../../../cards.mjs';
import {heroes, extraSkillTexts} from './roster.mjs';

export {heroes, extraSkillTexts};

const pass = {value:'pass', label:'放弃'};
const yes = {value:'yes', label:'发动'};
const seatChoice = (ctx, seat) => ({value:String(seat), label:ctx.name(seat), target:seat});
const faceChoice = (ctx, card) => ({value:card.id, label:ctx.label(card), card:card.id});
const otherSeats = (ctx, seat) => ctx.alive().filter(i=>i!==seat);
const personalCards = p => [...p.hand, ...p.equip];
const bright = c => c.suit==='heart' || c.suit==='diamond';
const skillOption = id => ({value:'skill:'+id,label:{guhuo:'蛊惑',qimou:'奇谋',gongxin:'攻心',huangtian:'黄天 · 献牌',jiewei:'解围'}[id]});
const face = (ctx, seat, c) => effectiveCard(ctx,seat,c,ctx.p(seat).hand.some(x=>x.id===c.id)?'hand':'equip');
const enabled = (ctx,seat,id) => ctx.p(seat).alive && ctx.has(seat,id);
const roomStamp = ctx => ctx.g.turnSerial ?? (String(ctx.g.round)+'/'+ctx.g.turn);

function* pickCard(ctx,seat,cards,prompt,optional=false) {
  if(!cards.length) return null;
  if(cards.length===1 && !optional) return cards[0];
  const choices=cards.map(c=>faceChoice(ctx,c));
  if(optional) choices.push(pass);
  const id=yield* ctx.choose(seat,prompt,choices);
  return cards.find(c=>c.id===id) || null;
}
function* pickSeat(ctx,seat,seats,prompt,optional=false) {
  if(!seats.length) return null;
  if(seats.length===1 && !optional) return seats[0];
  const choices=seats.map(i=>seatChoice(ctx,i));
  if(optional) choices.push(pass);
  const selected=yield* ctx.choose(seat,prompt,choices);
  return selected==='pass'?null:Number(selected);
}
function* offer(ctx,seat,prompt) {
  return (yield* ctx.choose(seat,prompt,[yes,pass]))==='yes';
}
function putInHand(ctx,seat,c) {
  ctx.remove(c);
  ctx.gain(seat,c);
}
export function effectiveCard(ctx,seat,c,zone) {
  if(!c) return c;
  const suit=c.suit==='spade' && enabled(ctx,seat,'hongyan')?'heart':c.suit;
  if(zone==='hand' && suit==='heart' && enabled(ctx,seat,'wushen') &&
    (c.kind!=='sha' || (c.nature && c.nature!=='normal'))) {
    return {...c,kind:'sha',suit,nature:undefined,originalKind:c.originalKind||c.kind,originalNature:c.originalNature||c.nature};
  }
  return suit===c.suit?c:{...c,suit,originalSuit:c.originalSuit||c.suit};
}
export function freeSlash(ctx,seat,c) {
  return c?.kind==='sha' && c.suit==='heart' && enabled(ctx,seat,'wushen');
}
export function ignoreSlashRange(ctx,seat,target,c) {
  return freeSlash(ctx,seat,c) || (c?.kind==='sha' && enabled(ctx,seat,'liegong') && c.rank>=ctx.distance(seat,target));
}
const declarations = [
  ['sha','杀'],['fireSha','火杀'],['thunderSha','雷杀'],['tao','桃'],['jiu','酒'],
  ['juedou','决斗'],['nanman','南蛮入侵'],['wanjian','万箭齐发'],['wugu','五谷丰登'],['taoyuan','桃园结义'],
  ['wuzhong','无中生有'],['guohe','过河拆桥'],['shunshou','顺手牵羊'],['jiedao','借刀杀人'],['huogong','火攻'],['tiesuo','铁索连环']
];
function declareCard(name,material={}) {
  const kind=['sha','fireSha','thunderSha'].includes(name)?'sha':name;
  const nature={fireSha:'fire',thunderSha:'thunder'}[name];
  return {...material,kind,nature,originalKind:material.originalKind||material.kind,originalNature:material.originalNature||material.nature};
}
function canBluff(ctx,seat) {
  const p=ctx.p(seat);
  return enabled(ctx,seat,'guhuo') && !ctx.handBlocked?.(seat) && p.hand.length>0 && p.marks.guhuoTurn!==roomStamp(ctx);
}
// Only the claimant sees the card before another player challenges.
function* challenge(ctx,seat,material,declared,targets=[]) {
  const p=ctx.p(seat);
  ctx.voice?.(seat,'guhuo');
  p.marks.guhuoTurn=roomStamp(ctx);
  const targetText=targets.length?'，目标为'+targets.map(i=>ctx.name(i)).join('、'):'';
  const name=cardNames[declared.kind];
  const title=(declared.nature==='fire'?'火':declared.nature==='thunder'?'雷':'')+name;
  ctx.log(ctx.name(seat)+'发动蛊惑，声明【'+title+'】'+targetText+'。');
  const actual=face(ctx,seat,material);
  for(const i of ctx.order(ctx.g.turn ?? seat)) {
    if(i===seat || ctx.p(i).marks.chanyuan) continue;
    const vote=yield* ctx.choose(i,'蛊惑 · '+ctx.name(seat)+'声明【'+title+'】'+targetText+'。是否质疑？',[
      {value:'pass',label:'不质疑'},{value:'challenge',label:'质疑'},
    ]);
    if(vote!=='challenge') continue;
    ctx.log(ctx.name(i)+'质疑，底牌为'+ctx.label(actual)+'。');
    if(actual.kind!==declared.kind || (declared.kind==='sha' && (actual.nature||'normal')!==(declared.nature||'normal'))) {
      ctx.discard(material);
      yield* ctx.flush();
      return false;
    }
    ctx.p(i).marks.chanyuan=true;
    const granted=ctx.p(i).extraSkills ??= [];
    if(!granted.includes('chanyuan')) granted.push('chanyuan');
    ctx.log(ctx.name(i)+'获得缠怨。');
    break;
  }
  return true;
}
function* useBluff(ctx,seat) {
  const p=ctx.p(seat);
  const materials=p.hand.filter(c=>declarations.some(([k])=>playable(ctx,seat,declareCard(k,c))));
  const material=yield* pickCard(ctx,seat,materials,'蛊惑 · 选择扣置的手牌');
  if(!material) return;
  const choices=declarations.filter(([k])=>playable(ctx,seat,declareCard(k,material))).map(([value,label])=>({value,label}));
  const name=yield* ctx.choose(seat,'蛊惑 · 声明牌名',choices);
  const card=declareCard(name,material);
  yield* useCard(ctx,seat,card,{noRecast:true,cancellable:true,confirmUse:targets=>challenge(ctx,seat,material,card,targets)});
}
function tributeTargets(ctx,seat) {
  if((ctx.kingdom?.(seat)??heroes[ctx.p(seat).hero]?.kingdom)!=='群' || ctx.p(seat).turnMarks.huangtian) return [];
  return otherSeats(ctx,seat).filter(i=>ctx.p(i).role==='主公' && enabled(ctx,i,'huangtian'));
}
function tributeCards(ctx,seat) {
  return ctx.p(seat).hand.filter(c=>['shan','shandian'].includes(face(ctx,seat,c).kind));
}
export function activeSkills(ctx,seat) {
  if(!ctx.g.inPlay || ctx.g.turn!==seat || !ctx.p(seat).alive) return [];
  const p=ctx.p(seat), ids=[];
  if(enabled(ctx,seat,'gongxin') && !p.turnMarks.gongxin && otherSeats(ctx,seat).some(i=>ctx.p(i).hand.length)) ids.push('gongxin');
  if(enabled(ctx,seat,'qimou') && !p.marks.qimouUsed && p.hp>0) ids.push('qimou');
  if(canBluff(ctx,seat) && declarations.some(([k])=>p.hand.some(c=>playable(ctx,seat,declareCard(k,c))))) ids.push('guhuo');
  if(tributeTargets(ctx,seat).length && tributeCards(ctx,seat).length) ids.push('huangtian');
  return ids.map(skillOption);
}
function* gongxin(ctx,seat) {
  const target=yield* pickSeat(ctx,seat,otherSeats(ctx,seat).filter(i=>ctx.p(i).hand.length),'攻心 · 观看谁的手牌？');
  ctx.voice?.(seat,'gongxin');
  ctx.p(seat).turnMarks.gongxin=true;
  const hand=ctx.p(target).hand, cards=hand.map(c=>face(ctx,target,c));
  const choices=cards.filter(c=>c.suit==='heart').map(c=>faceChoice(ctx,c));
  choices.push({value:'pass',label:'查看完毕'});
  const id=yield* ctx.choose(seat,'攻心 · '+ctx.name(target)+'的手牌：'+cards.map(c=>ctx.label(c)).join('、'),choices);
  if(id==='pass') return;
  const actual=hand.find(c=>c.id===id);
  const option=yield* ctx.choose(seat,'攻心 · 展示'+ctx.label(face(ctx,target,actual))+'并选择去向',[
    {value:'discard',label:'弃置'},{value:'top',label:'放在牌堆顶'},
  ]);
  ctx.log('攻心展示了'+ctx.label(face(ctx,target,actual))+'。');
  if(option==='discard') ctx.discard(actual,seat);
  else {ctx.remove(actual);ctx.g.deck.push(ctx.printed(actual));}
  yield* ctx.flush();
}
export function* useSkill(ctx,seat,id) {
  id=id.replace(/^skill:/,'');
  if(!activeSkills(ctx,seat).some(option=>option.value==='skill:'+id)) throw new Error('当前不能发动风包技能。');
  const p=ctx.p(seat);
  if(id==='guhuo') return yield* useBluff(ctx,seat);
  if(id==='gongxin') return yield* gongxin(ctx,seat);
  if(id==='huangtian') {
    const target=yield* pickSeat(ctx,seat,tributeTargets(ctx,seat),'黄天 · 选择主公');
    const card=yield* pickCard(ctx,seat,tributeCards(ctx,seat),'黄天 · 选择交给主公的手牌');
    ctx.voice?.(target,'huangtian');
    p.turnMarks.huangtian=true;
    ctx.log(ctx.name(seat)+'发动黄天，交给'+ctx.name(target)+ctx.label(card)+'。');
    putInHand(ctx,target,card);
    yield* ctx.flush();
    return;
  }
  const amount=Number(yield* ctx.choose(seat,'奇谋 · 选择失去的体力值',
    Array.from({length:p.hp},(_,index)=>({value:String(index+1),label:String(index+1)+' 点'}))));
  ctx.voice?.(seat,'qimou');
  p.marks.qimouUsed=true;
  yield* ctx.loseHp(seat,amount);
  if(p.alive) p.turnMarks.qimou=amount;
}
export function respondOptions(ctx,seat,kind,opts={}) {
  const names=[];
  if(canBluff(ctx,seat) && ['sha','shan','jiu','tao','wuxie'].includes(kind)) names.push(skillOption('guhuo'));
  if(kind==='wuxie' && enabled(ctx,seat,'jiewei') && ctx.p(seat).equip.length) names.push(skillOption('jiewei'));
  return names;
}
export function* respondSkill(ctx,seat,kind,value,opts={}) {
  if(value==='skill:jiewei') {
    const c=yield* pickCard(ctx,seat,ctx.p(seat).equip,'解围 · 选择装备区里的一张牌当无懈可击');
    ctx.voice?.(seat,'jiewei');
    ctx.remove(c);
    return {kind:'wuxie',suit:c.suit,rank:c.rank,virtual:true,subcards:[c]};
  }
  if(value!=='skill:guhuo' || !canBluff(ctx,seat)) return null;
  const material=yield* pickCard(ctx,seat,ctx.p(seat).hand,'蛊惑 · 选择扣置的手牌');
  let name=kind;
  if(kind==='sha') name=yield* ctx.choose(seat,'蛊惑 · 声明杀的属性',declarations.slice(0,3).map(([value,label])=>({value,label})));
  if(kind==='tao' && opts.selfWine) name=yield* ctx.choose(seat,'蛊惑 · 声明自救用牌',[{value:'tao',label:'桃'},{value:'jiu',label:'酒'}]);
  const card=declareCard(name,material);
  if(!(yield* challenge(ctx,seat,material,card))) return null;
  ctx.remove(material);
  return {kind:card.kind,nature:card.nature,suit:material.suit,rank:material.rank,virtual:true,subcards:[material]};
}

function* shensu(ctx,seat,data) {
  const phase=data.phase;
  if(!['judge','play','discard'].includes(phase) || data.skip) return;
  const p=ctx.p(seat);
  const equipment=personalCards(p).filter(c=>cardInfo(face(ctx,seat,c).kind)?.type==='equip');
  if(phase==='play' && !equipment.length) return;
  const slash={kind:'sha',virtual:true};
  const targets=otherSeats(ctx,seat).filter(target=>playable(ctx,seat,slash,{target,ignoreRange:true,noLimit:true}));
  const prompts={judge:'跳过判定和摸牌阶段',play:'弃一张装备牌并跳过出牌阶段',discard:'翻面并跳过弃牌阶段'};
  const target=yield* pickSeat(ctx,seat,targets,'神速 · '+prompts[phase]+'，对谁使用杀？',true);
  if(target==null) return;
  data.skip=true;
  ctx.voice?.(seat,'shensu');
  if(phase==='judge') data.skipDraw=true;
  if(phase==='play') {
    const c=yield* pickCard(ctx,seat,equipment,'神速 · 弃置装备牌');
    ctx.discard(c);
    yield* ctx.flush();
  }
  if(phase==='discard') yield* ctx.turnOver(seat);
  if(p.alive && ctx.p(target).alive) yield* useCard(ctx,seat,slash,{target,ignoreRange:true,noLimit:true,singleTarget:true});
}
function fieldMoves(ctx,excluded=null) {
  const moves=[];
  for(const from of ctx.alive()) {
    const p=ctx.p(from);
    for(const zone of ['equip','judges']) {
      for(const c of p[zone]) {
        if(c.id===excluded?.id) continue;
        const targets=otherSeats(ctx,from).filter(i=>{
          if(zone==='equip') return (ctx.canEquip?.(i,c) ?? true) && !ctx.p(i).equip.some(o=>o.id!==excluded?.id && cardInfo(o.kind)?.slot===cardInfo(c.kind)?.slot);
          if(ctx.canReceiveDelay?.(i,c) === false) return false;
          if(ctx.p(i).judges.some(o=>o.kind===c.kind)) return false;
          if(ctx.has(i,'qianxun') && c.kind==='lebu') return false;
          return !(ctx.has(i,'weimu') && !bright(c));
        });
        if(targets.length) moves.push({c,from,zone,targets});
      }
    }
  }
  return moves;
}
function* moveAfterFlipping(ctx,seat) {
  const costs=personalCards(ctx.p(seat)).filter(c=>fieldMoves(ctx,c).length);
  const cost=yield* pickCard(ctx,seat,costs,'解围 · 可弃一张牌，移动场上的一张牌',true);
  if(!cost) return;
  ctx.voice?.(seat,'jiewei');
  ctx.discard(cost);
  yield* ctx.flush();
  const moves=fieldMoves(ctx);
  if(!moves.length) return;
  const pick=yield* ctx.choose(seat,'解围 · 选择要移动的场上牌',moves.map(({c,from})=>({
    value:c.id,card:c.id,label:ctx.name(from)+'的'+ctx.label(c),
  })));
  const {c,zone,targets}=moves.find(move=>move.c.id===pick);
  const to=yield* pickSeat(ctx,seat,targets,'解围 · 移动给谁？');
  ctx.remove(c);
  ctx.p(to)[zone].push(c);
  ctx.log('解围将'+ctx.label(c)+'移给'+ctx.name(to)+'。');
  yield* ctx.flush();
}
function* jushou(ctx,seat) {
  if(!(yield* offer(ctx,seat,'据守 · 摸四张牌并翻面？'))) return;
  ctx.voice?.(seat,'jushou');
  ctx.draw(seat,4);
  yield* ctx.turnOver(seat);
  const selected=yield* pickCard(ctx,seat,ctx.p(seat).hand,'据守 · 选择一张手牌，装备牌使用，其他牌弃置');
  if(!selected) return;
  if(cardInfo(face(ctx,seat,selected).kind)?.type==='equip') yield* useCard(ctx,seat,selected);
  else {ctx.discard(selected);yield* ctx.flush();}
}
function* liegong(ctx,seat,data) {
  const p=ctx.p(seat), other=ctx.p(data.target);
  const noDodge=p.hand.length>=other.hand.length, stronger=p.hp<=other.hp;
  if(!(noDodge||stronger)) return;
  const effect=[noDodge?'此杀不能被闪响应':'',stronger?'伤害加一':''].filter(Boolean).join('，');
  if(!(yield* offer(ctx,seat,'烈弓 · 对'+ctx.name(data.target)+'发动（'+effect+'）？'))) return;
  ctx.voice?.(seat,'liegong');
  if(noDodge) data.unavoidable=true;
  if(stronger) data.bonusDamage=(data.bonusDamage||0)+1;
}
function* tianxiang(ctx,seat,data) {
  if(data.cancelled || data.amount<=0) return;
  const hand=ctx.p(seat).hand;
  const options=hand.filter(c=>face(ctx,seat,c).suit==='heart');
  const material=yield* pickCard(ctx,seat,options,'天香 · 可弃一张红桃手牌防止伤害',true);
  if(!material) return;
  const target=yield* pickSeat(ctx,seat,otherSeats(ctx,seat),'天香 · 选择另一名角色');
  const effect=yield* ctx.choose(seat,'天香 · 选择效果',[
    {value:'damage',label:'受到一点伤害，然后按已损失体力摸牌（至多五张）'},
    {value:'lose',label:'失去一点体力，获得天香的牌'},
  ]);
  ctx.voice?.(seat,'tianxiang');
  data.cancelled=true;
  ctx.discard(material);
  yield* ctx.flush();
  if(!ctx.p(target).alive) return;
  if(effect==='damage') {
    yield* damage(ctx,data.source,target,1);
    const p=ctx.p(target);
    if(p.alive) ctx.draw(target,Math.min(5,Math.max(0,p.maxHp-p.hp)));
  } else {
    yield* ctx.loseHp(target,1);
    if(ctx.p(target).alive && ctx.g.discard.some(c=>c.id===material.id)) {
      putInHand(ctx,target,material);
      yield* ctx.flush();
    }
  }
}
function* buqu(ctx,seat) {
  const p=ctx.p(seat);
  if(p.hp>0) return;
  const wounds=p.marks.buquCards ??= [];
  const c=ctx.takeTop();
  ctx.voice?.(seat,'buqu');
  ctx.log(ctx.name(seat)+'发动不屈，亮出'+ctx.label(c)+'。');
  const repeated=wounds.some(other=>other.rank===c.rank);
  if(ctx.toPile) ctx.toPile(seat,wounds,[c]);
  else if(!repeated) wounds.push(c);
  if(repeated) {ctx.discard(c);return;}
  yield* ctx.recover(seat,1-p.hp);
}
function* fenji(ctx,data) {
  if(data.source==null || data.source===data.target || !data.cards?.length || !ctx.p(data.target).alive) return;
  for(const i of ctx.order(ctx.g.turn)) {
    if(!enabled(ctx,i,'fenji') || !ctx.p(data.target).alive) continue;
    if(yield* offer(ctx,i,'奋激 · 失去一点体力，令'+ctx.name(data.target)+'摸两张牌？')) {
      ctx.voice?.(i,'fenji');
      yield* ctx.loseHp(i,1);
      if(ctx.p(data.target).alive) ctx.draw(data.target,2);
    }
  }
}
function* leiji(ctx,seat) {
  const target=yield* pickSeat(ctx,seat,otherSeats(ctx,seat),'雷击 · 可选择一名其他角色判定',true);
  if(target==null) return;
  ctx.voice?.(seat,'leiji');
  const c=yield* judge(ctx,target,'雷击');
  if(c?.suit==='spade') yield* damage(ctx,seat,target,2,'thunder');
  if(c?.suit==='club') {
    yield* ctx.recover(seat,1);
    yield* damage(ctx,seat,target,1,'thunder');
  }
}
function* guidao(ctx,seat,data) {
  const pool=personalCards(ctx.p(seat)).filter(c=>!bright(face(ctx,seat,c)));
  const c=yield* pickCard(ctx,seat,pool,'鬼道 · 可用黑色牌换取当前判定牌'+ctx.label(data.card),true);
  if(!c) return;
  ctx.remove(c);
  ctx.voice?.(seat,'guidao');
  putInHand(ctx,seat,data.card);
  data.card=c;
  ctx.log(ctx.name(seat)+'发动鬼道，改判为'+ctx.label(c)+'。');
  yield* ctx.flush();
}
function* shelie(ctx,seat,data) {
  if(data.skip || !(yield* offer(ctx,seat,'涉猎 · 亮出五张牌，每种花色各取一张？'))) return;
  data.skip=true;
  ctx.voice?.(seat,'shelie');
  const drawn=Array.from({length:5},()=>ctx.takeTop());
  ctx.log('涉猎亮出'+drawn.map(c=>ctx.label(c)).join('、')+'。');
  const selected=[];
  for(const suit of new Set(drawn.map(c=>c.suit))) {
    const group=drawn.filter(c=>c.suit===suit);
    const kept=yield* pickCard(ctx,seat,group,'涉猎 · 选择此花色要获得的牌');
    selected.push(kept);
  }
  for(const c of drawn) if(!selected.includes(c)) ctx.discard(c);
  ctx.gain(seat,...selected);
}
function* nightmare(ctx,seat) {
  const candidates=otherSeats(ctx,seat).filter(i=>(ctx.p(i).marks.nightmare||0)>0);
  if(!candidates.length) return;
  const max=Math.max(...candidates.map(i=>ctx.p(i).marks.nightmare));
  const target=yield* pickSeat(ctx,seat,candidates.filter(i=>ctx.p(i).marks.nightmare===max),'武魂 · 选择梦魇标记最多的角色判定');
  ctx.voice?.(seat,'wuhun');
  const card=yield* judge(ctx,target,'武魂');
  if(card && !['tao','taoyuan'].includes(card.kind)) yield* ctx.kill(target,null);
}
function addNightmare(ctx,owner,seat,n) {
  if(seat==null || !ctx.p(seat)?.alive) return;
  ctx.voice?.(owner,'wuhun');
  const m=ctx.p(seat).marks;
  m.nightmare=(m.nightmare||0)+n;
}
export function* heroHook(ctx,event,seat,data={}) {
  const p=ctx.p(seat);
  if(event==='death') {
    const hasNightmare=(p.hero==='神关羽' || p.extraSkills?.includes('wuhun')) && !p.disabledSkills?.includes('wuhun');
    if(hasNightmare && !(p.marks.chanyuan && p.hp===1)) yield* nightmare(ctx,seat);
    return;
  }
  if(event==='handDisrupted') return yield* fenji(ctx,data);
  if(!p.alive) return;
  const has=id=>ctx.has(seat,id);
  switch(event) {
    case 'turnStart':
      // An extra turn may have the same round and active player as the previous one.
      for(const player of ctx.g.players) delete player.marks.guhuoTurn;
      break;
    case 'beforePhase':
      if(has('shensu')) yield* shensu(ctx,seat,data);
      break;
    case 'endPhase':
      if(has('jushou')) yield* jushou(ctx,seat);
      break;
    case 'turnedFaceUp':
      if(has('jiewei')) yield* moveAfterFlipping(ctx,seat);
      break;
    case 'drawPhase':
      if(has('shelie')) yield* shelie(ctx,seat,data);
      break;
    case 'playPhase':
      delete p.turnMarks.huangtian;
      delete p.turnMarks.gongxin;
      break;
    case 'discardPhase':
      if(has('buqu') && p.marks.buquCards?.length) data.limit=p.marks.buquCards.length;
      break;
    case 'slashTarget':
      if(has('liegong')) yield* liegong(ctx,seat,data);
      break;
    case 'useCard':
    case 'respondCard':
      if(has('wushen') && data.card?.kind==='sha' && data.card.suit==='heart') ctx.voice?.(seat,'wushen');
      if(has('hongyan') && data.card?.originalSuit==='spade' && data.card.suit==='heart') ctx.voice?.(seat,'hongyan');
      if(has('leiji') && data.card?.kind==='shan') yield* leiji(ctx,seat);
      break;
    case 'beforeJudgeResult':
      if(has('guidao')) yield* guidao(ctx,seat,data);
      break;
    case 'beforeDamage':
      if(has('tianxiang')) yield* tianxiang(ctx,seat,data);
      break;
    case 'damageLanded':
      if(has('wuhun')) addNightmare(ctx,seat,data.source,data.amount);
      if(data.source!=null && enabled(ctx,data.source,'wuhun')) addNightmare(ctx,data.source,data.target,data.amount);
      break;
    case 'beforeDealDamage':
      if(has('kuanggu')) data.kuangguNear=ctx.distance(seat,data.target)<=1;
      break;
    case 'afterDealDamage':
      if(has('wushen') && data.card?.kind==='sha' && data.card.suit==='heart') ctx.draw(seat,1);
      if(has('kuanggu') && data.kuangguNear) {
        for(let i=0;i<data.amount && p.alive;i++) {
          const options=[{value:'draw',label:'摸一张牌'}];
          if(p.hp<p.maxHp) options.push({value:'recover',label:'回复一点体力'});
          const pick=yield* ctx.choose(seat,'狂骨 · 选择本点伤害的效果',[...options,pass]);
          if(pick!=='pass') ctx.voice?.(seat,'kuanggu');
          if(pick==='draw') ctx.draw(seat,1);
          if(pick==='recover') yield* ctx.recover(seat,1);
        }
      }
      break;
    case 'dying':
      if(has('buqu')) yield* buqu(ctx,seat);
      break;
  }
}
