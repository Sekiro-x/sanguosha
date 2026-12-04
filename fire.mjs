// Fire expansion, using the classic identity-mode entries of 一将成名 BWIKI.
// Source articles live at https://wiki.biligame.com/sgs/ followed by each displayed hero name.
import { randomInt } from 'node:crypto';
import { cardInfo, damage, isRed, judge, playable, useCard } from './cards.mjs';

const hero = (hp, kingdom, skills) => ({ hp, kingdom, gender:'male', skills });
export const heroes = {
  典韦: hero(4,'魏',{qiangxi:'强袭：出牌阶段限一次，失去一点体力或弃一张武器牌，对攻击范围内的一名其他角色造成一点伤害。'}),
  荀彧: hero(3,'魏',{quhu:'驱虎：出牌阶段限一次，与体力高于你的一名角色拼点。若你赢，令其对其攻击范围内你选择的一名角色造成一点伤害，否则其对你造成一点伤害。',jieming:'节命：每受到一点伤害，你可以令一名角色将手牌摸至其体力上限，至多摸至五张。'}),
  庞统: hero(3,'蜀',{lianhuan:'连环：出牌阶段，你可以将一张梅花手牌当铁索连环使用或重铸。',niepan:'涅槃：限定技。濒死时，可弃置区域里的全部牌，复原武将牌，摸三张牌并将体力回复至三点。'}),
  卧龙诸葛: hero(3,'蜀',{bazhen:'八阵：锁定技。未装备防具时，视为装备着八卦阵。',huoji:'火计：出牌阶段，你可以将一张红色手牌当火攻使用。',kanpo:'看破：你可以将一张黑色手牌当无懈可击使用。'}),
  太史慈: hero(4,'吴',{tianyi:'天义：出牌阶段限一次，与一名其他角色拼点。赢则本阶段可多用一张杀，杀无距离限制且可多选一个目标。未赢则本阶段不能使用杀。'}),
  袁绍: hero(4,'群',{luanji:'乱击：你可以将两张相同花色的手牌当万箭齐发使用。',xueyi:'血裔：主公技，锁定技。每有一名其他存活的群势力角色，你的手牌上限加二。'}),
  颜良文丑: hero(4,'群',{shuangxiong:'双雄：摸牌阶段可改为判定并获得判定牌。本回合可以将与判定结果颜色不同的一张手牌当决斗使用。'}),
  庞德: hero(4,'群',{mashu:'马术：锁定技。你计算与其他角色的距离减一。',jianchu:'鞬出：使用杀指定目标后，你可弃置其一张牌。若弃置装备牌，目标不能以闪响应，否则其获得此杀。'}),
  神周瑜: hero(4,'神',{qinyin:'琴音：弃牌阶段结束时，若本阶段弃置过至少两张手牌，可以令所有角色各回复一点体力或各失去一点体力。',yeyan:'业炎：限定技。出牌阶段，将至多三点火焰伤害分配给至多三名角色。对一人分配两点或以上时，须先弃置四张花色各异的手牌并失去三点体力。'}),
  神诸葛亮: hero(3,'神',{qixing:'七星：游戏开始时，将牌堆顶七张牌扣为星。此时及摸牌阶段结束时，可用任意张手牌交换等量的星。',kuangfeng:'狂风：结束阶段，可移去一张星并选择一名角色。至你的下个回合开始，该角色受到的火焰伤害加一。',dawu:'大雾：结束阶段，可移去任意张星并选择等量角色。至你的下个回合开始，防止这些角色受到的非雷电伤害。'}),
};

const pass = {value:'pass',label:'放弃'};
const done = {value:'done',label:'完成选择'};
const text = Object.assign({}, ...Object.values(heroes).map(h => h.skills));
const label = id => text[id].split('：')[0];
const opCard = (ctx,card) => ({value:card.id,card:card.id,label:ctx.label(card)});
const opSeat = (ctx,seat) => ({value:String(seat),target:seat,label:ctx.name(seat)});
const otherSeats = (ctx,seat) => ctx.alive().filter(i=>i!==seat);
const color = card => isRed(card) ? 'red' : 'black';
const weapon = card => cardInfo(card.kind)?.slot === 'weapon';
const cardsOf = p => [...p.hand,...p.equip];

function* offer(ctx,seat,prompt) {
  return (yield* ctx.choose(seat,prompt,[{value:'yes',label:'发动'},pass])) === 'yes';
}

function* pickCard(ctx,seat,cards,prompt) {
  if (cards.length===1) return cards[0];
  const value=yield* ctx.choose(seat,prompt,cards.map(c=>opCard(ctx,c)));
  return cards.find(c=>c.id===value);
}

function* pickSeat(ctx,seat,candidates,prompt) {
  if (candidates.length===1) return candidates[0];
  return Number(yield* ctx.choose(seat,prompt,candidates.map(i=>opSeat(ctx,i))));
}

function asCard(material,kind) {
  return {...material,kind,nature:undefined,originalKind:material.kind,originalNature:material.nature};
}

const viewAs = {
  lianhuan: {kind:'tiesuo', match:c=>c.suit==='club'},
  huoji: {kind:'huogong', match:c=>isRed(c)},
  shuangxiong: {kind:'juedou', match:(c,p)=>p.turnMarks.shuangxiong && color(c)!==p.turnMarks.shuangxiong},
};

function conversions(ctx,seat,id) {
  const p=ctx.p(seat), rule=viewAs[id];
  if (ctx.handBlocked?.(seat)) return [];
  return p.hand.filter(c=>rule.match(c,p) && playable(ctx,seat,asCard(c,rule.kind)));
}

function inRange(ctx,seat,paidWeapon) {
  const equipped=paidWeapon && ctx.p(seat).equip.some(c=>c.id===paidWeapon.id);
  const range=equipped ? 1 : ctx.range(seat);
  return otherSeats(ctx,seat).filter(i=>ctx.distance(seat,i)<=range);
}

function duellists(ctx,seat,quhu) {
  const p=ctx.p(seat);
  if (!p.hand.length) return [];
  return otherSeats(ctx,seat).filter(i=>ctx.p(i).hand.length && (ctx.canPindian?.(seat,i) ?? true) && (!quhu || ctx.p(i).hp>p.hp));
}

function volley(a,b) {
  return {kind:'wanjian',virtual:true,subcards:[a,b],suit:null,rank:null,color:color(a)};
}

function volleyPartners(ctx,seat,first) {
  return ctx.p(seat).hand.filter(c=>c!==first && c.suit===first.suit && playable(ctx,seat,volley(first,c)));
}

function volleyCards(ctx,seat) {
  if (ctx.handBlocked?.(seat)) return [];
  return ctx.p(seat).hand.filter(c=>c.suit && volleyPartners(ctx,seat,c).length);
}

function canUse(ctx,seat,id) {
  const p=ctx.p(seat);
  if (!p.alive || !ctx.g.inPlay || seat!==ctx.g.turn || !ctx.has(seat,id)) return false;
  if (viewAs[id]) return conversions(ctx,seat,id).length>0;
  switch(id) {
    case 'tianyi': case 'quhu': return !p.turnMarks[id] && duellists(ctx,seat,id==='quhu').length>0;
    case 'qiangxi': return !p.turnMarks.qiangxi && inRange(ctx,seat).length>0;
    case 'luanji': return volleyCards(ctx,seat).length>0;
    case 'yeyan': return !p.marks.yeyan;
    default: return false;
  }
}

export function activeSkills(ctx,seat) {
  return ['qiangxi','quhu','lianhuan','huoji','tianyi','luanji','shuangxiong','yeyan']
    .filter(id=>canUse(ctx,seat,id)).map(id=>({value:'skill:'+id,label:label(id)}));
}

function* qiangxi(ctx,seat) {
  const p=ctx.p(seat);
  const payments=cardsOf(p).filter(c=>weapon(c) && inRange(ctx,seat,c).length);
  const choice=yield* ctx.choose(seat,'强袭 · 选择代价',[
    {value:'hp',label:'失去一点体力'},...payments.map(c=>opCard(ctx,c))]);
  const cost=payments.find(c=>c.id===choice);
  const target=yield* pickSeat(ctx,seat,inRange(ctx,seat,cost),'强袭 · 选择伤害目标');
  ctx.voice?.(seat,'qiangxi');
  p.turnMarks.qiangxi=true;
  if (cost) {ctx.discard(cost);yield* ctx.flush();}
  else yield* ctx.loseHp(seat,1);
  if (ctx.p(target).alive) yield* damage(ctx,seat,target,1);
}

function* luanji(ctx,seat) {
  const a=yield* pickCard(ctx,seat,volleyCards(ctx,seat),'乱击 · 选择第一张手牌');
  const b=yield* pickCard(ctx,seat,volleyPartners(ctx,seat,a),'乱击 · 选择同花色手牌');
  ctx.voice?.(seat,'luanji');
  const materials=[a,b];
  const card=volley(a,b);
  for (const c of materials) ctx.remove(c);
  try {
    yield* useCard(ctx,seat,card,{virtual:true});
  } finally {
    for (const c of materials) if (!ctx.isPlaced(c.id)) ctx.discard(c);
  }
}

function* resolveYeyan(ctx,seat) {
  const owner=ctx.p(seat);
  const concentrate=new Set(owner.hand.map(c=>c.suit)).size===4;
  const points=new Map();
  for (let count=0;count<3;count++) {
    const targets=ctx.alive().filter(i=>concentrate || !points.has(i));
    if (!targets.length) break;
    const choices=targets.map(i=>({...opSeat(ctx,i),label:ctx.name(i)+' · 分配后 '+((points.get(i)||0)+1)+' 点'}));
    if (count) choices.push(done);
    const value=yield* ctx.choose(seat,'业炎 · 分配第 '+(count+1)+' 点火焰伤害',choices);
    if (value==='done') break;
    const target=Number(value);
    points.set(target,(points.get(target)||0)+1);
  }
  owner.marks.yeyan=true;
  ctx.voice?.(seat,'yeyan');
  if ([...points.values()].some(n=>n>=2)) {
    const materials=[];
    while (materials.length<4) {
      const available=owner.hand.filter(c=>!materials.some(other=>other.suit===c.suit));
      materials.push(yield* pickCard(ctx,seat,available,'业炎 · 选择不同花色的手牌'));
    }
    for (const card of materials) ctx.discard(card);
    yield* ctx.flush();
    yield* ctx.loseHp(seat,3);
  }
  for (const i of ctx.order(ctx.g.turn)) {
    if (points.has(i) && ctx.p(i).alive) yield* damage(ctx,seat,i,points.get(i),'fire');
  }
}

export function* useSkill(ctx,seat,id) {
  if (!canUse(ctx,seat,id)) throw new Error('当前不能发动此火包技能。');
  const p=ctx.p(seat);
  ctx.log(ctx.name(seat)+'发动【'+label(id)+'】。');
  if (viewAs[id]) {
    const c=yield* pickCard(ctx,seat,conversions(ctx,seat,id),label(id)+' · 选择手牌');
    ctx.voice?.(seat,id);
    yield* useCard(ctx,seat,asCard(c,viewAs[id].kind));
    return;
  }
  switch(id) {
    case 'qiangxi': yield* qiangxi(ctx,seat); break;
    case 'luanji': yield* luanji(ctx,seat); break;
    case 'yeyan': yield* resolveYeyan(ctx,seat); break;
    case 'tianyi': case 'quhu': {
      const tiger=id==='quhu';
      const rival=yield* pickSeat(ctx,seat,duellists(ctx,seat,tiger),label(id)+' · 选择拼点对手');
      ctx.voice?.(seat,id);
      p.turnMarks[id]=true;
      const {won}=yield* ctx.pindian(seat,rival,label(id));
      if (!tiger) {
        p.turnMarks.tianyi=won?'win':'lose';
        ctx.log(ctx.name(seat)+(won?'拼点获胜，本阶段强化【杀】。':'拼点未赢，本阶段不能使用【杀】。'));
      } else if (ctx.p(rival).alive) {
        if (!won) { if (p.alive) yield* damage(ctx,rival,seat,1); break; }
        const eligible=inRange(ctx,rival);
        if (eligible.length) {
          const target=yield* pickSeat(ctx,seat,eligible,'驱虎 · 选择由'+ctx.name(rival)+'造成伤害的目标');
          yield* damage(ctx,rival,target,1);
        }
      }
      break;
    }
  }
}

function* jianchu(ctx,seat,data) {
  const enemy=ctx.p(data.target);
  const choices=enemy.equip.filter(c=>ctx.canDiscard?.(seat,data.target,c) ?? true).map(c=>opCard(ctx,c));
  if (enemy.hand.length) choices.unshift({value:'hidden',label:'弃置一张随机手牌'});
  if (!choices.length) return;
  const value=yield* ctx.choose(seat,'鞬出 · 可弃置'+ctx.name(data.target)+'的一张牌',[...choices,pass]);
  if (value==='pass') return;
  ctx.voice?.(seat,'jianchu');
  const cost=value==='hidden'?enemy.hand[randomInt(enemy.hand.length)]:enemy.equip.find(c=>c.id===value);
  ctx.discard(cost,seat);
  ctx.log(ctx.name(seat)+'发动鞬出，弃置'+ctx.label(cost)+'。');
  yield* ctx.flush();
  if (cardInfo(cost.kind)?.type==='equip') {
    data.unavoidable=true;
  } else if (enemy.alive) {
    const materials=data.card.subcards || (data.card.id?[data.card]:[]);
    const available=materials.filter(c=>!ctx.isPlaced(c.id));
    if(available.length) {
      ctx.gain(data.target,...available);
      yield* ctx.flush();
    }
  }
}

function* replenish(ctx,seat,amount) {
  for (let i=0;i<amount && ctx.p(seat).alive;i++) {
    const target=yield* ctx.choose(seat,'节命 · 可为一人补充手牌',[
      ...ctx.alive().map(t=>opSeat(ctx,t)),pass]);
    if (target==='pass') continue;
    ctx.voice?.(seat,'jieming');
    const recipient=ctx.p(Number(target));
    const n=Math.max(0,Math.min(5,recipient.maxHp)-recipient.hand.length);
    if (n) ctx.draw(Number(target),n);
  }
}

function* niepan(ctx,seat) {
  const p=ctx.p(seat);
  if (p.marks.niepan || p.hp>0 || !(yield* offer(ctx,seat,'涅槃 · 弃置区域里的牌并重整？'))) return;
  p.marks.niepan=true;
  ctx.voice?.(seat,'niepan');
  for (const c of [...p.hand,...p.equip,...p.judges]) ctx.discard(c);
  yield* ctx.flush();
  if (ctx.setLinked) ctx.setLinked(seat,false);
  else p.linked=false;
  p.flipped=false;
  ctx.draw(seat,3);
  const desired=Math.min(3,p.maxHp);
  if (p.hp<desired) yield* ctx.recover(seat,desired-p.hp);
  ctx.log(ctx.name(seat)+'发动涅槃。');
}

function* exchangeStars(ctx,seat,initial=false) {
  const p=ctx.p(seat), stars=p.stars;
  if (!stars.length || !p.hand.length) return;
  const taken=[],given=[];
  const count=Math.min(stars.length,p.hand.length);
  while (taken.length<count) {
    const choices=stars.filter(c=>!taken.includes(c)).map(c=>opCard(ctx,c));
    const value=yield* ctx.choose(seat,'七星 · 选择要换入手牌的星（已选 '+taken.length+' 张）',[...choices,taken.length?done:pass]);
    if (value==='pass') return;
    if (value==='done') break;
    taken.push(stars.find(c=>c.id===value));
  }
  while (given.length<taken.length) {
    given.push(yield* pickCard(ctx,seat,p.hand.filter(c=>!given.includes(c)),'七星 · 选择换回的手牌（还需 '+(taken.length-given.length)+' 张）'));
  }
  if (!initial) ctx.voice?.(seat,'qixing');
  for (const card of taken) ctx.remove(card);
  if (ctx.toPile) ctx.toPile(seat,stars,given);
  else {
    for (const card of given) ctx.remove(card);
    stars.push(...given);
  }
  ctx.gain(seat,...taken);
  yield* ctx.flush();
  ctx.log(ctx.name(seat)+'交换了 '+taken.length+' 张星。');
}

function* weather(ctx,seat,id) {
  const owner=ctx.p(seat);
  if (!owner.stars?.length) return;
  const chosen=[];
  const maximum=id==='kuangfeng'?1:Math.min(owner.stars.length,ctx.alive().length);
  while (chosen.length<maximum) {
    const candidates=ctx.alive().filter(i=>!chosen.includes(i));
    const choice=yield* ctx.choose(seat,label(id)+' · 选择角色（已选 '+chosen.length+' 人）',[
      ...candidates.map(i=>opSeat(ctx,i)),chosen.length?done:pass]);
    if (choice==='pass') return;
    if (choice==='done') break;
    chosen.push(Number(choice));
  }
  for (let i=0;i<chosen.length;i++) {
    const payment=yield* pickCard(ctx,seat,owner.stars,label(id)+' · 选择移去的星');
    owner.stars.splice(owner.stars.indexOf(payment),1);
    ctx.discard(payment);
  }
  ctx.voice?.(seat,id);
  owner.marks[id]=[...new Set([...(owner.marks[id]||[]),...chosen])];
  ctx.log(ctx.name(seat)+'发动'+label(id)+'，目标为'+chosen.map(i=>ctx.name(i)).join('、')+'。');
}

export function* heroHook(ctx,event,seat,data={}) {
  const p=ctx.p(seat);
  const has=id=>ctx.has(seat,id);
  if (event==='turnBeginning' || event==='death') {
    delete p.marks.kuangfeng;
    delete p.marks.dawu;
    return;
  }
  if (!p.alive) return;
  switch(event) {
    case 'gameStart':
      if (has('qixing')) {
        ctx.voice?.(seat,'qixing');
        p.stars??=[];
        const initial=Array.from({length:7},()=>ctx.takeTop());
        if (ctx.toPile) ctx.toPile(seat,p.stars,initial);
        else p.stars.push(...initial);
        yield* exchangeStars(ctx,seat,true);
      }
      break;
    case 'afterDrawPhase':
      if (has('qixing') && p.stars?.length) yield* exchangeStars(ctx,seat);
      break;
    case 'endPhase':
      if (has('kuangfeng')) yield* weather(ctx,seat,'kuangfeng');
      if (has('dawu')) yield* weather(ctx,seat,'dawu');
      break;
    case 'playPhase':
      for (const id of ['quhu','qiangxi','tianyi']) delete p.turnMarks[id];
      break;
    case 'drawPhase':
      if (!data.skip && has('shuangxiong') && (yield* offer(ctx,seat,'双雄 · 放弃通常摸牌，改为判定？'))) {
        ctx.voice?.(seat,'shuangxiong');
        data.skip=true;
        const result=yield* judge(ctx,seat,'双雄');
        if (result) {
          p.turnMarks.shuangxiong=color(result);
          const physical=ctx.g.discard.find(c=>c.id===result.id);
          if (physical) {ctx.remove(physical);ctx.gain(seat,physical);}
        }
      }
      break;
    case 'slashTarget':
      if (has('jianchu')) yield* jianchu(ctx,seat,data);
      break;
    case 'afterDamage':
      if (has('jieming')) yield* replenish(ctx,seat,data.amount);
      break;
    case 'dying':
      if (has('niepan')) yield* niepan(ctx,seat);
      break;
    case 'beforeDamage': {
      const marks=ctx.alive().map(i=>ctx.p(i).marks);
      if (data.nature!=='thunder' && marks.some(m=>m.dawu?.includes(seat))) {
        data.cancelled=true;
        ctx.log('大雾防止了'+ctx.name(seat)+'受到的伤害。');
      } else if (data.nature==='fire') {
        data.amount+=marks.filter(m=>m.kuangfeng?.includes(seat)).length;
      }
      break;
    }
    case 'discardPhase':
      if (has('xueyi') && p.role==='主公') {
        const bonus=2*otherSeats(ctx,seat).filter(i=>ctx.kingdom(i)==='群').length;
        if (bonus && !data.skip && p.hand.filter(c=>!data.exemptHandIds?.has(c.id)).length>data.limit) ctx.voice?.(seat,'xueyi');
        data.limit+=bonus;
      }
      break;
    case 'afterDiscardPhase':
      if (has('qinyin') && data.discarded>=2) {
        const choice=yield* ctx.choose(seat,'琴音 · 选择全场效果',[
          {value:'heal',label:'所有角色回复一点体力'},{value:'loss',label:'所有角色失去一点体力'},pass]);
        if (choice==='pass') break;
        ctx.voice?.(seat,'qinyin');
        ctx.log(ctx.name(seat)+'发动琴音。');
        for (const i of ctx.order(ctx.g.turn)) {
          if (!ctx.p(i).alive) continue;
          if (choice==='heal') yield* ctx.recover(i,1);
          else yield* ctx.loseHp(i,1);
        }
      }
      break;
  }
}
