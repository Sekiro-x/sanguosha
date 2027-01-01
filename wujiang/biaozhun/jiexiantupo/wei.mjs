import { randomInt } from 'node:crypto';
import { cardInfo, damage, isRed, judge, playable, useCard } from '../../../src/game/cards/index.mjs';
import { 曹操 } from '../xianjunmingzhu/variants.mjs';
import { 司马懿, 郭嘉, 华佗 } from '../lingxinhuixing/variants.mjs';
import { 夏侯惇, 张辽, 许褚, 吕布, 华雄 } from '../yongguansanjun/variants.mjs';
import { 甄姬, 貂蝉 } from '../guosetianxiang/variants.mjs';

// 魏、群共用此规则模块，保持两组既有的技能结算顺序。
export const variants = { 曹操, 司马懿, 夏侯惇, 张辽, 许褚, 郭嘉, 甄姬, 华佗, 吕布, 貂蝉, 华雄 };

const pass = {value:'pass',label:'放弃'};
const yes = {value:'yes',label:'发动'};
const done = {value:'done',label:'完成选择'};
const held = p => [...p.hand,...p.equip];
const others = (ctx, seat) => ctx.alive().filter(i=>i!==seat);
const seatChoice = (ctx,i) => ({value:String(i),label:ctx.name(i),target:i});
const cardChoice = (ctx,c) => ({value:c.id,label:ctx.label(c),card:c.id});

function* offer(ctx,seat,prompt) {
  return (yield* ctx.choose(seat,prompt,[yes,pass]))==='yes';
}

function* pickSeat(ctx,seat,seats,prompt) {
  if(seats.length===1) return seats[0];
  return Number(yield* ctx.choose(seat,prompt,seats.map(i=>seatChoice(ctx,i))));
}

function give(ctx,seat,cards,source) {
  const incoming=cards.filter(card=>!ctx.p(seat).hand.some(c=>c.id===card.id));
  for(const card of incoming) ctx.remove(card,source);
  if(incoming.length) ctx.gain(seat,...incoming);
}

// Hand cards are hidden from a different chooser; equipment and judgments are public.
function* chooseFromZone(ctx,seat,target,prompt,{includeJudges=false,optional=true,discard=false}={}) {
  const p=ctx.p(target);
  const equipment=discard ? p.equip.filter(c=>ctx.canDiscard(seat,target,c)) : p.equip;
  const publicCards=includeJudges ? [...equipment,...p.judges] : equipment;
  const options=publicCards.map(c=>cardChoice(ctx,c));
  if(p.hand.length) {
    if(seat===target) options.push(...p.hand.map(c=>cardChoice(ctx,c)));
    else options.unshift({value:'hidden',label:'随机一张手牌'});
  }
  if(!options.length) return null;
  if(optional) options.push(pass);
  const value=options.length===1 ? options[0].value : yield* ctx.choose(seat,prompt,options);
  if(value==='hidden') return p.hand[randomInt(p.hand.length)];
  return [...p.hand,...publicCards].find(c=>c.id===value) || null;
}

function* jianxiong(ctx,seat,data) {
  if(!(yield* offer(ctx,seat,'奸雄 · 获得伤害牌并摸一张？'))) return;
  ctx.voice?.(seat,'奸雄');
  const parts=data.card?.subcards || (data.card?.id ? [data.card] : []);
  give(ctx,seat,parts.filter(card=>!ctx.isPlaced(card.id) || ctx.g.discard.some(c=>c.id===card.id)));
  ctx.draw(seat,1);
  yield* ctx.flush();
}

function* fankui(ctx,seat,data) {
  const target=data.source;
  if(target==null) return;
  for(let i=0;i<data.amount && ctx.p(seat).alive && ctx.p(target).alive;i++) {
    const card=yield* chooseFromZone(ctx,seat,target,'反馈 · 可获得伤害来源的一张牌');
    if(card) {ctx.voice?.(seat,'反馈');give(ctx,seat,[card],seat);yield* ctx.flush();}
  }
}

function* guicai(ctx,seat,data) {
  const pool=held(ctx.p(seat));
  if(!pool.length) return;
  const pick=yield* ctx.choose(seat,'鬼才 · 可出一张牌替换判定牌'+ctx.label(data.card),[...pool.map(c=>cardChoice(ctx,c)),pass]);
  const card=pool.find(c=>c.id===pick);
  if(!card) return;
  ctx.voice?.(seat,'鬼才');
  ctx.remove(card);
  ctx.discard(data.card);
  data.card=card;
  ctx.log(ctx.name(seat)+'以鬼才改判为'+ctx.label(card)+'。');
  yield* ctx.flush();
}

function* ganglie(ctx,seat,data) {
  const target=data.source;
  for(let i=0;i<data.amount && ctx.p(seat).alive;i++) {
    if(!(yield* offer(ctx,seat,'刚烈 · 为本点伤害判定？'))) continue;
    ctx.voice?.(seat,'刚烈');
    const result=yield* judge(ctx,seat,'刚烈');
    if(!result || target==null || !ctx.p(target).alive) continue;
    if(isRed(result)) yield* damage(ctx,seat,target,1);
    else {
      const card=yield* chooseFromZone(ctx,seat,target,'刚烈 · 弃置来源的一张牌',{optional:false,discard:true});
      if(!card) continue;
      ctx.discard(card,seat);
      yield* ctx.flush();
    }
  }
}

function* qingjian(ctx,seat,data) {
  const p=ctx.p(seat);
  const turn=ctx.g.turn, stamp=ctx.g.turnSerial ?? (ctx.g.round+'/'+turn);
  if(data.drawPhase || !data.cards?.length || !ctx.g.round || turn==null || p.qingjianStamp===stamp) return;
  const targets=others(ctx,seat),pool=held(p);
  if(!targets.length || !pool.length) return;
  const selected=yield* ctx.chooseCards(seat,'清俭 · 选择要展示并交出的牌',pool,{min:0});
  if(!selected.length) return;
  const target=yield* pickSeat(ctx,seat,targets,'清俭 · 将展示的牌交给谁？');
  ctx.voice?.(seat,'清俭');
  p.qingjianStamp=stamp;
  const types=new Set(selected.map(c=>{
    const type=cardInfo(ctx.cardFace(seat,c,p.hand.includes(c)?'hand':'equip').kind)?.type;
    return type==='delay'?'trick':type;
  }));
  const labels=selected.map(c=>ctx.label(ctx.cardFace(seat,c,p.hand.includes(c)?'hand':'equip')));
  give(ctx,target,selected);
  const marks=ctx.p(turn).turnMarks;
  marks.qingjianLimit=(marks.qingjianLimit||0)+types.size;
  ctx.log(ctx.name(seat)+'以清俭展示'+labels.join('、')+'并交给'+ctx.name(target)+'。');
  yield* ctx.flush();
}

function* tuxi(ctx,seat,data) {
  const eligible=others(ctx,seat).filter(i=>ctx.p(i).hand.length);
  const selected=[];
  while(selected.length<data.count && selected.length<eligible.length) {
    const options=eligible.filter(i=>!selected.includes(i)).map(i=>seatChoice(ctx,i));
    const id=yield* ctx.choose(seat,'突袭 · 每选一名角色少摸一张牌',[...options,selected.length?done:pass]);
    if(id==='pass'||id==='done') break;
    selected.push(Number(id));
  }
  if (selected.length) ctx.voice?.(seat,'突袭');
  data.count-=selected.length;
  data.jieTuxi=selected;
}

function* luoyi(ctx,seat,data) {
  const cards=[ctx.takeTop(),ctx.takeTop(),ctx.takeTop()];
  ctx.log(ctx.name(seat)+'的裸衣亮出'+cards.map(c=>ctx.label(c)).join('、')+'。');
  const take=yield* offer(ctx,seat,'裸衣 · 放弃摸牌，获得亮出的基本牌、武器和决斗？');
  const gains=[];
  for(const c of cards) {
    const info=cardInfo(c.kind);
    if(take && (info.type==='basic'||info.slot==='weapon'||c.kind==='juedou')) gains.push(c);
    else ctx.discard(c);
  }
  give(ctx,seat,gains);
  if(take) {ctx.voice?.(seat,'裸衣');data.skip=true;ctx.p(seat).jieLuoyiBuff=true;}
  yield* ctx.flush();
}

function* yiji(ctx,seat,amount) {
  for(let i=0;i<amount && ctx.p(seat).alive;i++) {
    if(!(yield* offer(ctx,seat,'遗计 · 摸两张牌，再分配至多两张手牌？'))) continue;
    ctx.voice?.(seat,'遗计');
    ctx.draw(seat,2);
    yield* ctx.flush();
    const targets=others(ctx,seat);
    if(!targets.length || !ctx.p(seat).alive) continue;
    const selected=yield* ctx.chooseCards(seat,'遗计 · 选择要分配的手牌',ctx.p(seat).hand,{min:0,max:2});
    const assignments=new Map();
    for(const card of selected) {
      const target=yield* pickSeat(ctx,seat,targets,'遗计 · 将'+ctx.label(card)+'交给谁？');
      if(!assignments.has(target)) assignments.set(target,[]);
      assignments.get(target).push(card);
    }
    for(const [target,cards] of assignments) give(ctx,target,cards);
    yield* ctx.flush();
  }
}

function* luoshen(ctx,seat) {
  const p=ctx.p(seat);
  while(p.alive && (yield* offer(ctx,seat,'洛神 · 进行判定？'))) {
    ctx.voice?.(seat,'洛神');
    const c=yield* judge(ctx,seat,'洛神');
    if(!c || isRed(c)) break;
    if(ctx.g.discard.some(other=>other.id===c.id)) {
      give(ctx,seat,[c]);
      (p.turnMarks.jieLuoshen ||= []).push(c.id);
      yield* ctx.flush();
    }
  }
}

function* liyu(ctx,seat,data) {
  const target=data.target;
  if(data.card?.kind!=='sha' || target===seat || !ctx.p(target)?.alive) return;
  const card=yield* chooseFromZone(ctx,seat,target,'利驭 · 可获得受伤角色区域内的一张牌',{includeJudges:true});
  if(!card) return;
  ctx.voice?.(seat,'利驭');
  const type=cardInfo(ctx.printed(card).kind).type;
  give(ctx,seat,[card],seat);
  yield* ctx.flush();
  if(!ctx.p(target).alive) return;
  if(type!=='equip') {ctx.draw(target,1);return;}
  const duel={kind:'juedou',virtual:true};
  const targets=others(ctx,seat).filter(i=>i!==target && playable(ctx,seat,duel,{target:i}));
  if(!targets.length || !ctx.p(seat).alive) return;
  const chosen=yield* pickSeat(ctx,target,targets,'利驭 · 指定一名角色作为决斗目标');
  yield* useCard(ctx,seat,duel,{target:chosen,virtual:true});
}

function* yaowu(ctx,seat,{card,source}) {
  const upgraded=ctx.has(seat,'jieYaowu');
  if(!upgraded && (card.kind!=='sha' || !ctx.has(seat,'yaowu'))) return;
  const red=isRed(card) || (card.subcards?.length && card.subcards.every(isRed));
  if(!upgraded && !red) return;
  const recipient=red ? source : seat;
  if(recipient==null || !ctx.p(recipient)?.alive) return;
  ctx.voice?.(seat,'耀武');
  const p=ctx.p(recipient);
  const heal=!upgraded && p.hp<p.maxHp && (yield* ctx.choose(recipient,'耀武 · 选择一项',[
    {value:'draw',label:'摸一张牌'}, {value:'recover',label:'回复一点体力'},
  ]))==='recover';
  if(heal) yield* ctx.recover(recipient,1);
  else ctx.draw(recipient,1);
  yield* ctx.flush();
}

function shizhanUsers(ctx,seat) {
  return others(ctx,seat).filter(i=>playable(ctx,i,{kind:'juedou',virtual:true},{target:seat}));
}
function healTargets(ctx,p) {
  return ctx.alive().filter(i=>ctx.p(i).hp<ctx.p(i).maxHp && !p.turnMarks.jieQingnang?.includes(i));
}
export function activeSkills(ctx,seat) {
  const p=ctx.p(seat), actions=[];
  if(!ctx.g.inPlay || ctx.g.turn!==seat || !p.alive) return actions;
  if(ctx.has(seat,'jieQingnang') && p.hand.length && !p.turnMarks.jieQingnangSpent && healTargets(ctx,p).length)
    actions.push({value:'skill:jieQingnang',label:'青囊'});
  if(ctx.has(seat,'shizhan') && (p.turnMarks.shizhan || 0)<2) {
    const duelUsers=shizhanUsers(ctx,seat);
    if(duelUsers.length) actions.push({value:'skill:shizhan',label:'势斩',duelUsers});
  }
  return actions;
}
export function* useSkill(ctx,seat,id) {
  const option=activeSkills(ctx,seat).find(action=>action.value==='skill:'+id);
  if(!option) return;
  const p=ctx.p(seat);
  if(id==='shizhan') {
    const user=yield* pickSeat(ctx,seat,option.duelUsers,'势斩 · 选择一名角色对你使用决斗');
    ctx.voice?.(seat,'势斩');
    p.turnMarks.shizhan=(p.turnMarks.shizhan || 0)+1;
    return yield* useCard(ctx,user,{kind:'juedou',virtual:true},{target:seat});
  }
  const targets=healTargets(ctx,p);
  const target=yield* pickSeat(ctx,seat,targets,'青囊 · 选择本阶段尚未治疗的角色');
  const idCard=yield* ctx.choose(seat,'青囊 · 弃置一张手牌',p.hand.map(c=>cardChoice(ctx,c)));
  const card=p.hand.find(c=>c.id===idCard);
  ctx.voice?.(seat,'青囊');
  (p.turnMarks.jieQingnang ||= []).push(target);
  if(!isRed(ctx.cardFace(seat,card))) p.turnMarks.jieQingnangSpent=true;
  ctx.discard(card);
  yield* ctx.flush();
  if(ctx.p(target).alive) yield* ctx.recover(target,1);
}
export function* heroHook(ctx,event,seat,data={}) {
  const p=ctx.p(seat),has=id=>ctx.has(seat,id);
  if(!p?.alive) return;
  switch(event) {
    case 'turnStart':
      delete p.jieLuoyiBuff;
      break;
    case 'preparePhase':
      if(has('jieLuoshen')) yield* luoshen(ctx,seat);
      break;
    case 'playPhase':
      delete p.turnMarks.shizhan;
      delete p.turnMarks.jieQingnang;
      delete p.turnMarks.jieQingnangSpent;
      break;
    case 'drawPhase':
      if(!data.skip && has('jieLuoyi')) yield* luoyi(ctx,seat,data);
      if(!data.skip && has('jieTuxi')) yield* tuxi(ctx,seat,data);
      break;
    case 'afterDrawPhase': {
      const gains=[];
      for(const target of data.jieTuxi || []) {
        const hand=ctx.p(target).hand;
        if(p.alive && ctx.p(target).alive && hand.length) {
          gains.push(hand[randomInt(hand.length)]);
        }
      }
      if(gains.length) {
        give(ctx,seat,gains,seat);
        yield* ctx.flush();
      }
      break;
    }
    case 'discardPhase':
      data.limit+=p.turnMarks.qingjianLimit||0;
      if(p.turnMarks.jieLuoshen?.length) {
        for(const card of p.hand) if(p.turnMarks.jieLuoshen.includes(card.id)) data.exemptHandIds.add(card.id);
      }
      break;
    case 'endPhase':
      if(has('jieBiyue') && (yield* offer(ctx,seat,'闭月 · 摸'+(p.hand.length?'一':'两')+'张牌？'))) {
        ctx.voice?.(seat,'闭月');
        ctx.draw(seat,p.hand.length?1:2);
      }
      break;
    case 'afterGainCards':
      if(has('jieQingjian')) yield* qingjian(ctx,seat,data);
      break;
    case 'beforeJudgeResult':
      if(has('jieGuicai')) yield* guicai(ctx,seat,data);
      break;
    case 'beforeDealDamage':
      if(p.jieLuoyiBuff && !data.chain && ['sha','juedou'].includes(data.card?.kind)) data.amount++;
      break;
    case 'afterDealDamage':
      if(has('jieLiyu')) yield* liyu(ctx,seat,data);
      break;
    case 'damageLanded':
      if(data.card) yield* yaowu(ctx,seat,data);
      break;
    case 'afterDamage':
      if(has('jieJianxiong')) yield* jianxiong(ctx,seat,data);
      if(has('jieFankui')) yield* fankui(ctx,seat,data);
      if(has('jieGanglie')) yield* ganglie(ctx,seat,data);
      if(has('jieYiji')) yield* yiji(ctx,seat,data.amount);
      break;
  }
}
