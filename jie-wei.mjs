// The 界限突破 tab on each hero's 一将成名 BWIKI page retains the original standard subpack.
import { randomInt } from 'node:crypto';
import { cardInfo, damage, isRed, judge, playable, useCard } from './cards.mjs';

const variant = (hp, skills) => ({hp, skills});

export const variants = {
  曹操:variant(4,{
    jieJianxiong:'奸雄：受到伤害后，可获得造成此伤害的牌并摸一张牌。',
    hujia:'护驾：主公技。需要闪时，可请其他魏将依次打出闪。',
  }),
  司马懿:variant(3,{
    jieFankui:'反馈：每受到一点伤害，可获得来源的一张手牌或装备。',
    jieGuicai:'鬼才：一名角色的判定牌生效前，可打出一张牌替换之。',
  }),
  夏侯惇:variant(4,{
    jieGanglie:'刚烈：每受到一点伤害，可进行判定。若为红色，对伤害来源造成一点伤害；若为黑色，弃置来源的一张牌。',
    jieQingjian:'清俭：每回合限一次，在自己的摸牌阶段以外获得牌后，可展示任意张牌并交给一名其他角色。本回合角色的手牌上限增加交出牌的类别数。',
  }),
  张辽:{...variant(4,{
    jieTuxi:'突袭：摸牌阶段，可少摸任意张牌，然后从等量名其他角色手中各获得一张手牌。',
  }),wikiPage:'张辽'},
  许褚:variant(4,{
    jieLuoyi:'裸衣：摸牌阶段开始时，亮出牌堆顶三张牌。可获得其中全部基本牌、武器和决斗，放弃摸牌。如此做，直到你的下个回合开始，你作为伤害来源的杀和决斗伤害加一。',
  }),
  郭嘉:variant(3,{
    tiandu:'天妒：你的判定生效后，可获得判定牌。',
    jieYiji:'遗计：每受到一点伤害，可摸两张牌，再将至多两张手牌分配给其他角色。',
  }),
  甄姬:variant(3,{
    jieLuoshen:'洛神：准备阶段可进行判定，若为黑色则获得判定牌，并可重复。以此法获得的牌不计入本回合的手牌上限。',
    qingguo:'倾国：可将一张黑色手牌当闪使用或打出。',
  }),
  华佗:variant(3,{
    jijiu:'急救：回合外可将红色手牌或装备当桃使用。',
    jieQingnang:'青囊：出牌阶段限一次，弃一张手牌，令一名角色回复一点体力。弃的是红色牌则本阶段可再次发动，每名角色每阶段限一次。',
  }),
  吕布:variant(5,{
    wushuang:'无双：锁定技。你的杀需两张闪抵消。与你决斗的角色每次须连续打出两张杀。',
    jieLiyu:'利驭：使用杀对其他角色造成伤害后，可获得其区域内的一张牌。若不是装备牌，其摸一张牌；若是装备牌，则视为你对其指定的另一名其他角色使用决斗。',
  }),
  貂蝉:variant(3,{
    lijian:'离间：出牌阶段限一次，弃一张牌，依次选择两名其他男性角色。后者视为对前者使用决斗。',
    jieBiyue:'闭月：结束阶段可摸一张牌。若你没有手牌，改为摸两张。',
  }),
};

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

function* selectCards(ctx,seat,cards,limit,prompt) {
  const selected=[];
  while(selected.length<limit && selected.length<cards.length) {
    const options=cards.filter(c=>!selected.includes(c)).map(c=>cardChoice(ctx,c));
    options.push(selected.length ? done : pass);
    const choice=yield* ctx.choose(seat,prompt,options);
    if(choice==='done' || choice==='pass') break;
    selected.push(cards.find(c=>c.id===choice));
  }
  return selected;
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
  const pool=[...held(ctx.p(seat)),...(ctx.p(seat).stored||[])];
  if(!pool.length) return;
  const [card]=yield* selectCards(ctx,seat,pool,1,'鬼才 · 可出一张牌替换判定牌'+ctx.label(data.card));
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
  const selected=yield* selectCards(ctx,seat,pool,pool.length,'清俭 · 选择要展示并交出的牌');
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
    const selected=yield* selectCards(ctx,seat,ctx.p(seat).hand,2,'遗计 · 选择要分配的手牌');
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

function healTargets(ctx,p) {
  return ctx.alive().filter(i=>ctx.p(i).hp<ctx.p(i).maxHp && !p.turnMarks.jieQingnang?.includes(i));
}
export function activeSkills(ctx,seat) {
  const p=ctx.p(seat);
  return (ctx.has(seat,'jieQingnang') && ctx.g.inPlay && ctx.g.turn===seat && p.hand.length &&
    !p.turnMarks.jieQingnangSpent && healTargets(ctx,p).length) ? [{value:'skill:jieQingnang',label:'青囊'}] : [];
}
export function* useSkill(ctx,seat,id) {
  if(id!=='jieQingnang' || !activeSkills(ctx,seat).length) return;
  const p=ctx.p(seat),targets=healTargets(ctx,p);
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
    case 'afterDamage':
      if(has('jieJianxiong')) yield* jianxiong(ctx,seat,data);
      if(has('jieFankui')) yield* fankui(ctx,seat,data);
      if(has('jieGanglie')) yield* ganglie(ctx,seat,data);
      if(has('jieYiji')) yield* yiji(ctx,seat,data.amount);
      break;
  }
}
