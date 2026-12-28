import { randomInt } from 'node:crypto';
import { cardInfo, damage, isRed, playable, respond, useCard, useProvidedSlash } from '../../../cards.mjs';
import {
  own,
  others,
  owners,
  pass,
  rank,
  active,
  ask,
  seat,
  manySeats,
  pick,
  many,
  give,
  discard,
  slash,
  inRange,
  perTurn,
  category,
  largest,
  show
} from '../shared.mjs';

const si = (p) => (p.piles.司 ??= []);
const typical = (c) => ['sha'].includes(c.kind) || cardInfo(c.kind)?.type === 'trick';
const gear = (p) => p.equip.length;
const hand = (p) => p.hand.length;
const hp = (p) => p.hp;
const legalTypes = (ctx, s) =>
  own(ctx.p(s)).filter((c) => !(perTurn(ctx, s).pindiTypes || []).includes(category(c)));
const pindiTargets = (ctx, s) =>
  ctx.alive().filter((t) => !(ctx.p(s).turnMarks.pindiTargets || []).includes(t));
export function activeSkills(ctx, s) {
  const p = ctx.p(s),
    res = [];
  if (ctx.has(s, '品第') && legalTypes(ctx, s).length && pindiTargets(ctx, s).length)
    res.push(active('品第'));
  if (ctx.has(s, '慎行') && own(p).length >= Math.min(2, p.turnMarks.shenxing || 0)) res.push(active('慎行'));
  if (ctx.has(s, '献州') && !p.marks.xianzhouUsed && p.equip.length) res.push(active('献州'));
  return res;
}
export function* useSkill(ctx, s, id) {
  const p = ctx.p(s);
  if (id === '品第') {
    const t = yield* seat(ctx, s, pindiTargets(ctx, s), '品第 · 选择角色'),
      cost = yield* pick(ctx, s, legalTypes(ctx, s), '品第 · 弃置本回合未选类别的牌');
    const flags = perTurn(ctx, s);
    (flags.pindiTypes ??= []).push(category(cost));
    (p.turnMarks.pindiTargets ??= []).push(t);
    const n = flags.pindiTypes.length;
    ctx.voice(s, id);
    ctx.discard(cost, s);
    const victim = ctx.p(t);
    const choice = own(victim).length
      ? yield* ctx.choose(s, '品第 · 令' + ctx.name(t) + '摸或弃' + n + '张牌', [
          { value: 'draw', label: '摸牌' },
          { value: 'discard', label: '弃牌' }
        ])
      : 'draw';
    if (choice === 'draw') ctx.draw(t, n);
    else discard(ctx, yield* many(ctx, t, own(victim), '品第 · 选择弃置的牌', n, n), t);
    if (victim.hp < victim.maxHp) ctx.setLinked(s, !p.linked);
    return true;
  }
  if (id === '慎行') {
    const total = p.turnMarks.shenxing || 0,
      n = Math.min(2, total);
    const cards = yield* many(ctx, s, own(p), '慎行 · 弃' + n + '张牌', n, n);
    p.turnMarks.shenxing = total + 1;
    ctx.voice(s, id);
    discard(ctx, cards, s);
    ctx.draw(s, 1);
    return true;
  }
  if (id === '献州') {
    const to = yield* seat(ctx, s, others(ctx, s), '献州 · 将所有装备交给一名其他角色');
    const all = [...p.equip];
    p.marks.xianzhouUsed = true;
    ctx.voice(s, id);
    give(ctx, s, to, all);
    yield* ctx.flush();
    if (p.alive) yield* ctx.recover(s, all.length);
    if (ctx.p(to).alive) {
      const hits = yield* manySeats(
        ctx,
        to,
        others(ctx, to).filter((i) => inRange(ctx, to, i)),
        '献州 · 可对攻击范围内角色各造成1点伤害',
        all.length
      );
      for (const i of ctx.order(s)) if (hits.includes(i) && ctx.p(i).alive) yield* damage(ctx, to, i);
    }
    return true;
  }
  return false;
}
export function distanceBonus(ctx, s) {
  return ctx.has(s, '奔袭') && ctx.g.turn === s ? -(ctx.p(s).turnMarks.benxi || 0) : 0;
}
export function ignoresCardDistance(ctx, s, t, c) {
  return !!c?.annualShenduan;
}
export function armorIgnored(ctx, s, t, c) {
  return !!c?.benxiArmor;
}
export function cardAllowed(ctx, s, c) {
  const bans = ctx.p(s).turnMarks.sidiColors;
  if (!bans?.length || !c) return true;
  if (c.color !== 'red' && c.color !== 'black' && !c.suit) return true;
  return !bans.includes(isRed(c) ? 'red' : 'black');
}
function* incite(ctx, s, d) {
  const card = d.card;
  if (!typical(card) || d.targets.length !== 1) return;
  const available = ctx.alive().filter((i) => ctx.canAddTarget(s, i, card, d.targets));
  const first = d.targets[0];
  const valid = available.filter((i) => i !== s && i !== first);
  if (ctx.has(s, '谮毁') && !perTurn(ctx, s).zenhuiUsed && valid.length) {
    const extra = yield* seat(ctx, s, valid, '谮毁 · 可选择另一名合法目标', true);
    if (extra != null) {
      ctx.voice(s, '谮毁');
      const fee = yield* pick(ctx, extra, own(ctx.p(extra)), '谮毁 · 可交给使用者一张牌并代替其使用', true);
      if (fee) {
        give(ctx, extra, s, [fee]);
        d.source = extra;
      } else {
        d.targets.push(extra);
        perTurn(ctx, s).zenhuiUsed = true;
      }
    }
  }
  if (
    !ctx.has(s, '奔袭') ||
    ctx.g.turn !== s ||
    d.targets.length !== 1 ||
    !others(ctx, s).every((i) => ctx.distance(s, i) === 1)
  )
    return;
  const choices = new Map([
    ['armor', '此牌无视防具'],
    ['unanswered', '此牌不能被抵消'],
    ['draw', '此牌造成伤害时摸牌']
  ]);
  if (available.length) choices.set('target', '增加一个目标');
  for (let i = 0; i < 2; i++) {
    const v = yield* ctx.choose(s, '奔袭 · 可选至多两项', [
      ...Array.from(choices, ([value, label]) => ({ value, label })),
      pass
    ]);
    if (v === 'pass') break;
    if (i === 0) ctx.voice(s, '奔袭');
    choices.delete(v);
    if (v === 'armor') card.benxiArmor = true;
    if (v === 'unanswered') d.noResponse = true;
    if (v === 'draw') card.benxiDraw = s;
    if (v === 'target') {
      const t = yield* seat(ctx, s, available, '奔袭 · 增加目标');
      if (t != null) d.targets.push(t);
    }
  }
}
function* takeJin(ctx, i, s, d) {
  if (i === s || !ctx.has(i, '骄矜') || !typical(d.card) || perTurn(ctx, i).jiaojinDisabled) return;
  const c = yield* pick(
    ctx,
    i,
    own(ctx.p(i)).filter((c) => category(c) === 'equip'),
    '骄矜 · 可弃置装备牌令此牌无效并获得它',
    true
  );
  if (!c) return;
  ctx.voice(i, '骄矜');
  ctx.discard(c, i);
  d.ineffectiveTargets.push(i);
  (d.card.jiaojin ??= []).push(i);
  if (ctx.gender(s) === 'female') perTurn(ctx, i).jiaojinDisabled = true;
}
function* placeSupplies(ctx, s, data) {
  const eligible = data.cards.filter((c) => !isRed(c) && category(c) !== 'trick');
  for (const c of eligible) {
    if (!ctx.g.discard.some((x) => x.id === c.id) || !ctx.p(s).alive) continue;
    const delayed = {
      ...c,
      kind: 'bingliang',
      originalKind: c.kind,
      originalNature: c.nature,
      annualShenduan: true
    };
    const valid = others(ctx, s).filter((t) => playable(ctx, s, delayed, { target: t }));
    const t = yield* seat(ctx, s, valid, '慎断 · 可将' + ctx.label(c) + '当兵粮寸断使用', true);
    if (t != null) {
      ctx.voice(s, '慎断');
      yield* useCard(ctx, s, delayed, { target: t, fromPile: ctx.g.discard });
    }
  }
}
function* loyal(ctx, s, d) {
  const recipients = others(ctx, s).filter((t) => !d.targets.includes(t));
  const pool = [
    ...new Map(
      [...(d.discardedMaterials || []), ...(d.card.zhongyongDodges || [])]
        .filter((c) => ctx.g.discard.some((x) => x.id === c.id))
        .map((c) => [c.id, c])
    ).values()
  ];
  if (!pool.length) return;
  const to = yield* seat(ctx, s, recipients, '忠勇 · 可交给另一名角色此杀和对方使用的闪', true);
  if (to == null) return;
  ctx.voice(s, '忠勇');
  give(ctx, s, to, pool);
  if (pool.some((c) => !isRed(c))) ctx.draw(to, 1);
  yield* ctx.flush();
  if (!pool.some(isRed) || !ctx.p(to).alive) return;
  const targets = others(ctx, to).filter(
    (i) => inRange(ctx, s, i) && ctx.cardTargetAllowed(to, i, { kind: 'sha' })
  );
  const victim = yield* seat(ctx, to, targets, '忠勇 · 可对其攻击范围内的角色使用杀', true);
  if (victim != null) {
    const reply = yield* respond(ctx, to, 'sha', '忠勇 · 使用一张杀', {
      source: s,
      target: victim,
      forUse: true,
      ignoreRange: true
    });
    if (reply) yield* useProvidedSlash(ctx, to, victim, reply, { ignoreRange: true, noLimit: true });
  }
}
function* startPlay(ctx, s) {
  const p = ctx.p(s);
  for (const i of owners(ctx, '司敌'))
    if (i !== s) {
      const c = yield* pick(ctx, i, si(ctx.p(i)), '司敌 · 可移去一张司限制当前角色', true);
      if (c) {
        ctx.voice(i, '司敌');
        ctx.discard(c);
        (p.turnMarks.sidiOwners ??= []).push(i);
        (p.turnMarks.sidiColors ??= []).push(isRed(c) ? 'red' : 'black');
      }
    }
  if (ctx.has(s, '强识')) {
    const to = yield* seat(
      ctx,
      s,
      others(ctx, s).filter((i) => ctx.p(i).hand.length),
      '强识 · 可展示一名其他角色的手牌',
      true
    );
    if (to != null) {
      const cards = ctx.p(to).hand,
        c = cards[randomInt(cards.length)];
      ctx.voice(s, '强识');
      show(ctx, to, [c]);
      p.turnMarks.qiangshi = category(c);
    }
  }
  for (const i of owners(ctx, '献图'))
    if (i !== s && (yield* ask(ctx, i, '献图 · 摸两张牌并交给当前角色两张牌？'))) {
      ctx.voice(i, '献图');
      ctx.draw(i, 2);
      yield* ctx.flush();
      give(ctx, i, s, yield* many(ctx, i, own(ctx.p(i)), '献图 · 选择交给当前角色的两张牌', 2, 2));
      (p.turnMarks.xiantuOwners ??= []).push(i);
    }
}
function* afterPlay(ctx, s) {
  const p = ctx.p(s),
    m = p.turnMarks;
  delete m.sidiColors;
  for (const i of m.sidiOwners || [])
    if (ctx.p(i).alive) {
      if (!m.annualSlash && p.alive) yield* slash(ctx, i, s);
      if (!m.annualTrick && ctx.p(i).alive) ctx.draw(i, 2);
    }
  for (const i of m.xiantuOwners || []) if (ctx.p(i).alive && !m.annualDamage) yield* ctx.loseHp(i);
  delete m.xiantuOwners;
  delete m.sidiOwners;
  delete m.qiangshi;
}
function* investigate(ctx, s) {
  const p = ctx.p(s),
    count = p.turnMarks.pingkouSkip || 0;
  if (ctx.has(s, '平寇') && count) {
    const group = yield* manySeats(ctx, s, others(ctx, s), '平寇 · 可选择至多' + count + '名其他角色', count);
    if (group.length) {
      ctx.voice(s, '平寇');
      for (const i of ctx.order(s)) if (group.includes(i) && ctx.p(i).alive) yield* damage(ctx, s, i);
      if (p.alive && group.length < count) {
        const i = yield* seat(
          ctx,
          s,
          group.filter((i) => ctx.p(i).alive && ctx.p(i).equip.length),
          '平寇 · 令一人随机弃置装备'
        );
        if (i != null) {
          const eq = ctx.p(i).equip;
          ctx.discard(eq[randomInt(eq.length)], i);
        }
      }
    }
  }
  const m = perTurn(ctx, s);
  for (const i of owners(ctx, '窃听'))
    if (i !== s) {
      let voiced = false;
      if (!m.damageDealt) {
        const c = yield* pick(
          ctx,
          i,
          p.equip.filter((c) => ctx.canEquip(i, c)),
          '窃听 · 可将其一件装备置入你的装备区',
          true
        );
        if (c) {
          ctx.voice(i, '窃听');
          voiced = true;
          const old = ctx.p(i).equip.find((e) => cardInfo(e.kind).slot === cardInfo(c.kind).slot);
          if (old) {
            ctx.remove(old);
            ctx.discard(old);
          }
          ctx.remove(c, i);
          ctx.placeFieldCard(i,'equip',c);
          yield* ctx.flush();
        }
      }
      if (!m.targetedOthers && ctx.p(i).alive) {
        if (!voiced) ctx.voice(i, '窃听');
        ctx.draw(i, 1);
      }
    }
}
export function* heroHook(ctx, e, s, d = {}) {
  const p = ctx.p(s),
    m = p.turnMarks,
    has = (id) => ctx.has(s, id);
  if (e === 'beforePhase') {
    if (
      d.phase === 'judge' &&
      has('奋励') &&
      largest(ctx, s, hand) &&
      (yield* ask(ctx, s, '奋励 · 跳过判定阶段和摸牌阶段？'))
    ) {
      ctx.voice(s, '奋励');
      d.skip = true;
      d.skipDraw = true;
      m.fenliDraw = true;
    }
    if (d.phase === 'draw' && m.fenliDraw) {
      d.skip = true;
      delete m.fenliDraw;
    }
    if (
      d.phase === 'play' &&
      has('奋励') &&
      largest(ctx, s, hp) &&
      (yield* ask(ctx, s, '奋励 · 跳过出牌阶段？'))
    ) {
      ctx.voice(s, '奋励');
      d.skip = true;
    }
    if (
      d.phase === 'discard' &&
      has('奋励') &&
      p.equip.length &&
      largest(ctx, s, gear) &&
      (yield* ask(ctx, s, '奋励 · 跳过弃牌阶段？'))
    ) {
      ctx.voice(s, '奋励');
      d.skip = true;
    }
  }
  if (e === 'judgePhaseStart') {
    for (const i of owners(ctx, '勇略'))
      if (i !== s && p.judges.length) {
        const c = yield* pick(ctx, i, p.judges, '勇略 · 可弃置判定区一张牌', true);
        if (c) {
          ctx.voice(i, '勇略');
          ctx.discard(ctx.printed(c), i);
          if (inRange(ctx, i, s)) ctx.draw(i, 1);
          else yield* slash(ctx, i, s);
        }
      }
  }
  if (e === 'phaseSkipped') m.pingkouSkip = (m.pingkouSkip || 0) + 1;
  if (e === 'turnedFaceUp' || (e === 'linkedChanged' && d.linked))
    for (const i of owners(ctx, '法恩'))
      if (p.alive && (yield* ask(ctx, i, '法恩 · 可令' + ctx.name(s) + '摸牌'))) {
        ctx.voice(i, '法恩');
        ctx.draw(s, 1);
      }
  if (e === 'enterPlayPhase') {
    for (const k of ['shenxing', 'pindiTargets', 'annualSlash', 'annualTrick', 'annualDamage']) delete m[k];
  }
  if (e === 'playPhase') yield* startPlay(ctx, s);
  if (e === 'afterPlayPhase') yield* afterPlay(ctx, s);
  if (e === 'useCard') {
    if (ctx.g.turn === s && has('奔袭')) m.benxi = (m.benxi || 0) + 1;
    if (
      has('渐营') &&
      p.marks.jianyingPrev &&
      ((d.card.suit && p.marks.jianyingPrev.suit === d.card.suit) ||
        (rank(d.card) > 0 && p.marks.jianyingPrev.rank === rank(d.card))) &&
      (yield* ask(ctx, s, '渐营 · 可摸一张牌？'))
    ) {
      ctx.voice(s, '渐营');
      ctx.draw(s, 1);
    }
    p.marks.jianyingPrev = { suit: d.card.suit, rank: rank(d.card) };
    if (ctx.g.inPlay && ctx.g.turn === s) {
      if (d.card.kind === 'sha') m.annualSlash = true;
      if (category(d.card) === 'trick') m.annualTrick = true;
      if (has('强识') && m.qiangshi === category(d.card) && (yield* ask(ctx, s, '强识 · 可摸一张牌？'))) {
        ctx.voice(s, '强识');
        ctx.draw(s, 1);
      }
    }
  }
  if (e === 'targetsSpecified') {
    yield* incite(ctx, s, d);
    if (d.targets.some((t) => t !== s)) perTurn(ctx, s).targetedOthers = true;
    for (const i of d.targets) if (i !== s) yield* takeJin(ctx, i, d.source ?? s, d);
  }
  if (e === 'cardsDiscarded' && has('慎断')) yield* placeSupplies(ctx, s, d);
  if (e === 'beforeDealDamage' && d.card?.benxiDraw != null && ctx.p(d.card.benxiDraw).alive) {
    ctx.draw(d.card.benxiDraw, 1);
  }
  if (e === 'damageLanded' && d.source != null) {
    perTurn(ctx, d.source).damageDealt = true;
    if (ctx.g.inPlay && ctx.g.turn === d.source) ctx.p(d.source).turnMarks.annualDamage = true;
  }
  if (e === 'afterDamage' && has('矢北')) {
    const f = perTurn(ctx, s);
    f.shibei = (f.shibei || 0) + 1;
    if (f.shibei <= 2) {
      ctx.voice(s, '矢北');
      if (f.shibei === 1) yield* ctx.recover(s);
      else yield* ctx.loseHp(s);
    }
  }
  if (e === 'cardFinished') {
    if (d.card.kind === 'shan' && d.againstCard)
      (d.againstCard.zhongyongDodges ??= []).push(...(d.discardedMaterials || []));
    if (d.card.kind === 'sha' && has('忠勇') && d.targets.some((t) => t !== s)) yield* loyal(ctx, s, d);
    for (const i of d.card.jiaojin || [])
      if (ctx.p(i).alive) {
        const cards = (d.discardedMaterials || []).filter((c) => ctx.g.discard.some((x) => x.id === c.id));
        give(ctx, i, i, cards);
      }
    delete d.card.jiaojin;
    delete d.card.zhongyongDodges;
    delete d.card.benxiArmor;
    delete d.card.benxiDraw;
  }
  if (e === 'endPhase') {
    if (has('司敌')) {
      const c = yield* pick(
        ctx,
        s,
        own(p).filter((c) => category(c) !== 'basic'),
        '司敌 · 可置一张非基本牌为司',
        true
      );
      if (c) {
        ctx.voice(s, '司敌');
        ctx.toPile(s, '司', [c], s);
      }
    }
    if (has('秉壹') && p.hand.length && (yield* ask(ctx, s, '秉壹 · 可展示所有手牌？'))) {
      ctx.voice(s, '秉壹');
      const original = [...p.hand];
      show(ctx, s, original);
      if (original.every((c) => isRed(c) === isRed(original[0]))) {
        const list = yield* manySeats(ctx, s, ctx.alive(), '秉壹 · 令至多手牌数名角色摸牌', original.length);
        for (const i of ctx.order(s)) if (list.includes(i)) ctx.draw(i, 1);
        if (original.every((c) => rank(c) === rank(original[0]))) ctx.draw(s, 1);
      }
    }
  }
  if (e === 'turnEnd') yield* investigate(ctx, s);
}
export function publicState(g, p) {
  const cards = p.piles?.司 || [];
  return { marks: [], piles: cards.length ? [{ label: '司', cards }] : [] };
}
