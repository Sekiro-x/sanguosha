import {cardInfo, isRed, judge, playable, useCard} from '../../../cards.mjs';
import { 刘备 } from '../xianjunmingzhu/variants.mjs';
import { 诸葛亮 } from '../lingxinhuixing/variants.mjs';
import { 黄月英 } from '../guosetianxiang/variants.mjs';
import { 关羽, 张飞, 赵云, 马超 } from '../shuhanhujiang/variants.mjs';

export const variants = { 刘备, 关羽, 张飞, 诸葛亮, 赵云, 马超, 黄月英 };

const pass = {value:'pass',label:'放弃'};
const done = {value:'done',label:'确认'};
const yes = {value:'yes',label:'发动'};
const otherSeats = (ctx,seat) => ctx.alive().filter(i=>i!==seat);
const owned = p => [...p.hand,...p.equip];
const cardChoice = (ctx,c) => ({value:c.id,card:c.id,label:ctx.label(c)});
const seatChoice = (ctx,i) => ({value:String(i),target:i,label:ctx.name(i)});
const skillChoice = (id,text) => ({value:'skill:'+id,label:text});
const basic = [
  ['sha','杀',{kind:'sha'}], ['fire','火杀',{kind:'sha',nature:'fire'}],
  ['thunder','雷杀',{kind:'sha',nature:'thunder'}], ['tao','桃',{kind:'tao'}], ['jiu','酒',{kind:'jiu'}],
];

function* offer(ctx,seat,prompt) {
  return (yield* ctx.choose(seat,prompt,[yes,pass]))==='yes';
}
function* chooseSeat(ctx,seat,candidates,prompt) {
  if(candidates.length===1) return candidates[0];
  return Number(yield* ctx.choose(seat,prompt,candidates.map(i=>seatChoice(ctx,i))));
}
function* chooseCard(ctx,seat,cards,prompt,optional=false) {
  if(!cards.length) return null;
  if(cards.length===1 && !optional) return cards[0];
  const choices=cards.map(c=>cardChoice(ctx,c));
  if(optional) choices.push(pass);
  const id=yield* ctx.choose(seat,prompt,choices);
  return cards.find(c=>c.id===id);
}
function category(card) {
  const type=cardInfo(card?.kind)?.type;
  return type==='delay'?'trick':type;
}
function face(ctx,seat,c) {
  return ctx.cardFace(seat,c,ctx.p(seat).hand.some(card=>card.id===c.id)?'hand':'equip');
}
function rendeTargets(ctx,seat) {
  return otherSeats(ctx,seat).filter(i=>!ctx.p(seat).turnMarks.rendeSeats?.includes(i));
}
export function ignoreSlashRange(ctx,seat,target,card) {
  return card?.kind==='sha' && card.suit==='diamond' && ctx.has(seat,'wusheng');
}
export function activeSkills(ctx,seat) {
  const p=ctx.p(seat), actions=[];
  if(!ctx.g.inPlay || ctx.g.turn!==seat || !p.alive) return actions;
  if(ctx.has(seat,'jieRende') && p.hand.length && rendeTargets(ctx,seat).length)
    actions.push(skillChoice('jieRende','仁德'));
  if(ctx.has(seat,'yijue') && !p.turnMarks.yijue && owned(p).length && otherSeats(ctx,seat).some(i=>ctx.p(i).hand.length))
    actions.push(skillChoice('yijue','义绝'));
  return actions;
}
function* rende(ctx,seat) {
  const p=ctx.p(seat),target=yield* chooseSeat(ctx,seat,rendeTargets(ctx,seat),'仁德 · 交给谁？');
  const remaining=[...p.hand],gifts=[];
  while(remaining.length) {
    const options=remaining.map(c=>cardChoice(ctx,c));
    if(gifts.length) options.push(done);
    const id=yield* ctx.choose(seat,'仁德 · 选择交出的手牌（已选'+gifts.length+'张）',options);
    if(id==='done') break;
    gifts.push(remaining.splice(remaining.findIndex(c=>c.id===id),1)[0]);
  }
  const before=p.turnMarks.rendeCount||0;
  p.turnMarks.rendeCount=before+gifts.length;
  (p.turnMarks.rendeSeats??=[]).push(target);
  ctx.voice?.(seat,'仁德');
  for(const c of gifts) ctx.remove(c);
  ctx.gain(target,...gifts);
  ctx.log(ctx.name(seat)+'发动仁德，交给'+ctx.name(target)+gifts.length+'张手牌。');
  yield* ctx.flush();
  if(!p.alive || before>=2 || before+gifts.length<2) return;
  const options=basic.filter(([, ,card])=>playable(ctx,seat,{...card,virtual:true}));
  if(!options.length) return;
  const chosen=yield* ctx.choose(seat,'仁德 · 可视为使用一张基本牌',[...options.map(([value,label])=>({value,label})),pass]);
  const skillCard=options.find(([name])=>name===chosen);
  if(skillCard) yield* useCard(ctx,seat,{...skillCard[2],virtual:true});
}
function* yijue(ctx,seat) {
  const p=ctx.p(seat),target=yield* chooseSeat(ctx,seat,otherSeats(ctx,seat).filter(i=>ctx.p(i).hand.length),'义绝 · 选择一名有手牌的其他角色');
  const cost=yield* chooseCard(ctx,seat,owned(p),'义绝 · 弃置一张牌');
  ctx.voice?.(seat,'义绝');
  p.turnMarks.yijue=true;
  ctx.discard(cost);
  yield* ctx.flush();
  const victim=ctx.p(target);
  if(!p.alive || !victim.alive || !victim.hand.length) return;
  const c=yield* chooseCard(ctx,target,victim.hand,'义绝 · 展示一张手牌');
  const shown=face(ctx,target,c);
  ctx.log(ctx.name(target)+'因义绝展示了'+ctx.label(shown)+'。');
  if(isRed(shown)) {
    ctx.remove(c,seat);
    ctx.gain(seat,c);
    yield* ctx.flush();
    if(victim.alive && victim.hp<victim.maxHp && (yield* offer(ctx,seat,'义绝 · 令'+ctx.name(target)+'回复一点体力？')))
      yield* ctx.recover(target);
  } else {
    victim.marks.jieNonLockedBan=true;
    victim.marks.jieHandBan=true;
    (victim.marks.yijueSources??=[]).push(seat);
  }
}
export function* useSkill(ctx,seat,id) {
  id=id.replace(/^skill:/,'');
  if(!activeSkills(ctx,seat).some(option=>option.value==='skill:'+id)) throw new Error('当前不能发动这项界限突破技能。');
  if(id==='jieRende') return yield* rende(ctx,seat);
  yield* yijue(ctx,seat);
}
function* tieji(ctx,seat,data) {
  const target=data.target, victim=ctx.p(target);
  if(!(yield* offer(ctx,seat,'铁骑 · 令'+ctx.name(target)+'本回合非锁定技失效并进行判定？'))) return;
  ctx.voice?.(seat,'铁骑');
  victim.marks.jieNonLockedBan=true;
  const result=yield* judge(ctx,seat,'铁骑');
  if(!result || !victim.alive) return;
  const cards=owned(victim).filter(c=>face(ctx,target,c).suit===result.suit);
  const cost=yield* chooseCard(ctx,target,cards,'铁骑 · 弃置与判定同花色的牌，否则不能出闪',true);
  if(cost){ctx.discard(cost);yield* ctx.flush();}
  else data.unavoidable=true;
}
function* yajiao(ctx,seat,data) {
  if(ctx.g.turn===seat || !data.fromHand || !(yield* offer(ctx,seat,'涯角 · 亮出牌堆顶一张牌并交给一名角色？'))) return;
  ctx.voice?.(seat,'涯角');
  const top=ctx.takeTop();
  ctx.log('涯角亮出了'+ctx.label(top)+'。');
  const target=yield* chooseSeat(ctx,seat,ctx.alive(),'涯角 · 将'+ctx.label(top)+'交给谁？');
  ctx.gain(target,top);
  yield* ctx.flush();
  const p=ctx.p(seat);
  if(p.alive && category(data.card)!==category(top)){
    const cost=yield* chooseCard(ctx,seat,owned(p),'涯角 · 两牌类别不同，弃置一张牌');
    if(cost){ctx.discard(cost);yield* ctx.flush();}
  }
}
function* jizhi(ctx,seat,card) {
  if(category(card)!=='trick' || card.virtual || card.originalKind || !(yield* offer(ctx,seat,'集智 · 摸一张牌？'))) return;
  ctx.voice?.(seat,'集智');
  const [drawn]=ctx.draw(seat,1);
  yield* ctx.flush();
  const p=ctx.p(seat);
  if(!p.alive || !p.hand.some(c=>c.id===drawn.id) || category(face(ctx,seat,drawn))!=='basic') return;
  if(yield* offer(ctx,seat,'集智 · 弃置'+ctx.label(drawn)+'，本回合手牌上限加一？')){
    ctx.discard(drawn);
    p.marks.jieJizhiLimit=(p.marks.jieJizhiLimit||0)+1;
    yield* ctx.flush();
  }
}
export function* heroHook(ctx,event,seat,data={}) {
  const p=ctx.p(seat),has=id=>ctx.has(seat,id);
  if(event==='turnEnd' || event==='turnBeginning') {
    for(const actor of ctx.g.players) {
      delete actor.marks.jieNonLockedBan;
      delete actor.marks.jieHandBan;
      delete actor.marks.yijueSources;
      delete actor.marks.jiePaoxiaoNext;
      delete actor.marks.jieJizhiLimit;
    }
  }
  if(!p.alive) return;
  if(event==='playPhase'){
    delete p.turnMarks.rendeCount;
    delete p.turnMarks.rendeSeats;
    delete p.turnMarks.yijue;
  }
  if(event==='preparePhase' && has('tishen') && !p.marks.tishen && p.hp<p.maxHp && (yield* offer(ctx,seat,'替身 · 回复所有已损失的体力并摸等量的牌？'))){
    const count=p.maxHp-p.hp;
    ctx.voice?.(seat,'替身');
    p.marks.tishen=true;
    yield* ctx.recover(seat,count);
    if(p.alive) ctx.draw(seat,count);
  }
  if(event==='useCard' && has('jieJizhi')) yield* jizhi(ctx,seat,data.card);
  if((event==='respondCard'||event==='useCard') && has('yajiao')) yield* yajiao(ctx,seat,data);
  if(event==='slashDodged' && has('jiePaoxiao')) {
    ctx.voice?.(seat,'咆哮');
    p.marks.jiePaoxiaoNext=(p.marks.jiePaoxiaoNext||0)+1;
  }
  if(event==='slashTarget'){
    if(has('jieTieji')) yield* tieji(ctx,seat,data);
    if(data.card?.suit==='heart' && ctx.p(data.target).marks.yijueSources?.includes(seat))
      data.bonusDamage=(data.bonusDamage||0)+1;
  }
  if(event==='beforeDealDamage' && data.card?.kind==='sha' && p.marks.jiePaoxiaoNext){
    data.amount+=p.marks.jiePaoxiaoNext;
    delete p.marks.jiePaoxiaoNext;
  }
  if(event==='discardPhase') data.limit+=p.marks.jieJizhiLimit||0;
}
