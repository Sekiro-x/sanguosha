import { cardInfo, damage, isRed, playable, useCard } from './cards.mjs';
import {
  own,
  others,
  owners,
  rank,
  active,
  available,
  flag,
  show,
  virtual,
  normalSha,
  ask,
  seat,
  manySeats,
  pick,
  many,
  give,
  top,
  discard,
  zone,
  slash,
  inRange,
  perTurn,
  adjustTargets,
  category,
  drawOne
} from './annual-late-tools.mjs';

const pile = (p) => (p.piles.逆 ??= []);
const fighters = (ctx, s) => others(ctx, s).filter((i) => ctx.canPindian(s, i) && ctx.p(i).hand.length);
const blackTrick = (c) => category(c) === 'trick' && !isRed(c);
const extort = (p) => own(p).filter((c) => blackTrick(c) || cardInfo(c.kind)?.slot === 'weapon');
const sameTurn = (ctx, s) => perTurn(ctx, s);
export function activeSkills(ctx, s) {
  const p = ctx.p(s),
    a = [];
  if (available(ctx, s, '峻刑') && p.hand.length) a.push(active('峻刑'));
  if (ctx.has(s, '巧说') && p.hand.length && fighters(ctx, s).length) a.push(active('巧说'));
  if (available(ctx, s, '灭计') && extort(p).length && others(ctx, s).some((i) => ctx.p(i).hand.length))
    a.push(active('灭计'));
  if (ctx.has(s, '焚城') && !p.marks.annualFencheng) a.push(active('焚城'));
  const usable = normalSha();
  if (ctx.has(s, '陷嗣') && pile(p).length > p.hp && playable(ctx, s, usable))
    a.push(active('陷嗣', '陷嗣 · 移去一张逆用杀'));
  for (const i of others(ctx, s))
    if (ctx.has(i, '陷嗣') && pile(ctx.p(i)).length >= 2 && playable(ctx, s, usable, { target: i }))
      a.push(active('陷嗣对敌' + i, '陷嗣 · 对' + ctx.name(i) + '使用杀'));
  return a;
}
function* removeCounters(ctx, s, to, n) {
  const chosen = yield* many(ctx, s, pile(ctx.p(to)), '陷嗣 · 移去逆', n, n);
  discard(ctx, chosen);
  return normalSha();
}
export function respondOptions(ctx, s, kind, opts = {}) {
  if (kind !== 'sha' || !opts.forUse) return [];
  const o = [],
    p = ctx.p(s);
  if (ctx.has(s, '陷嗣') && pile(p).length > p.hp) o.push(active('陷嗣'));
  const t = opts.target;
  if (t != null && s !== t && ctx.has(t, '陷嗣') && pile(ctx.p(t)).length >= 2)
    o.push(active('陷嗣对敌' + t));
  return o;
}
export function* respondSkill(ctx, s, kind, value) {
  if (!value.startsWith('skill:陷嗣')) return null;
  const ownUse = value === 'skill:陷嗣',
    to = ownUse ? s : Number(value.slice('skill:陷嗣对敌'.length));
  ctx.voice(to, '陷嗣');
  return yield* removeCounters(ctx, s, to, ownUse ? 1 : 2);
}
export function* useSkill(ctx, s, id) {
  const p = ctx.p(s);
  if (id.startsWith('陷嗣')) {
    const ownUse = id === '陷嗣',
      to = ownUse ? s : Number(id.slice('陷嗣对敌'.length));
    ctx.voice(to, '陷嗣');
    const card = yield* removeCounters(ctx, s, to, ownUse ? 1 : 2);
    yield* useCard(ctx, s, card, { virtual: true, ...(ownUse ? {} : { target: to }) });
    return true;
  }
  if (id === '峻刑') {
    const cards = yield* many(ctx, s, p.hand, id + ' · 弃置任意张手牌');
    const to = yield* seat(ctx, s, others(ctx, s), id + ' · 选择其他角色');
    flag(ctx, s, id);
    discard(ctx, cards, s);
    yield* ctx.flush();
    const target = ctx.p(to);
    if (!target.alive) return true;
    const n = cards.length;
    let cost = 'flip';
    if (own(target).length >= n)
      cost = yield* ctx.choose(to, id + ' · 选择一项', [
        { value: 'lose', label: '弃置' + n + '张牌并失去1点体力' },
        { value: 'flip', label: '翻面并摸' + n + '张牌' }
      ]);
    if (cost === 'lose') {
      discard(ctx, yield* many(ctx, to, own(target), id + ' · 弃牌', n, n), to);
      yield* ctx.loseHp(to);
    } else {
      yield* ctx.turnOver(to);
      ctx.draw(to, n);
    }
    return true;
  }
  if (id === '巧说') {
    const to = yield* seat(ctx, s, fighters(ctx, s), id + ' · 选择拼点角色');
    ctx.voice(s, id);
    const a = yield* ctx.pindian(s, to, id);
    if (a.won) p.turnMarks.qiaoshui = true;
    else {
      p.turnMarks.annualEndPlay = true;
      p.turnMarks.qiaoshuiFail = true;
    }
    return true;
  }
  if (id === '灭计') {
    const c = yield* pick(ctx, s, extort(p), id + ' · 置于牌堆顶');
    const to = yield* seat(
      ctx,
      s,
      others(ctx, s).filter((i) => ctx.p(i).hand.length),
      id + ' · 选择角色'
    );
    flag(ctx, s, id);
    top(ctx, [c]);
    const victim = ctx.p(to);
    const d = yield* pick(ctx, to, own(victim), id + ' · 弃一张牌');
    if (d) {
      ctx.discard(d, to);
      if (category(d) !== 'trick') {
        const extra = yield* pick(
          ctx,
          to,
          own(victim).filter((c) => category(c) !== 'trick'),
          id + ' · 弃一张非锦囊'
        );
        if (extra) ctx.discard(extra, to);
      }
    }
    return true;
  }
  if (id === '焚城') {
    const first = yield* seat(ctx, s, ctx.alive(), id + ' · 选择起点');
    p.marks.annualFencheng = true;
    ctx.voice(s, id);
    let n = 1;
    for (const i of ctx.order(first))
      if (i !== s && ctx.p(i).alive) {
        let cards = [];
        const pool = own(ctx.p(i));
        if (pool.length >= n && (yield* ask(ctx, i, id + ' · 弃置至少' + n + '张牌？')))
          cards = yield* many(ctx, i, pool, id + ' · 弃置牌', n, pool.length);
        if (cards.length) {
          discard(ctx, cards, i);
          n = cards.length + 1;
          yield* ctx.flush();
        } else {
          n = 1;
          yield* damage(ctx, s, i, 2, 'fire');
        }
      }
    return true;
  }
  return false;
}
function* prepareCounters(ctx, s) {
  const targets = yield* manySeats(
    ctx,
    s,
    ctx.alive().filter((i) => own(ctx.p(i)).length),
    '陷嗣 · 选择至多两名有牌角色',
    2
  );
  if (!targets.length) return;
  ctx.voice(s, '陷嗣');
  for (const t of targets) {
    const c = yield* zone(ctx, s, t, '陷嗣 · 选择一张牌', { gain: true });
    if (c) ctx.toPile(s, '逆', [c], s);
  }
}
function* takeSum(ctx, s) {
  if (!(yield* ask(ctx, s, '称象 · 亮出牌堆顶四张牌？'))) return;
  ctx.voice(s, '称象');
  const cards = Array.from({ length: 4 }, () => ctx.takeTop());
  show(ctx, s, cards);
  const picks = [];
  let total = 0;
  while (true) {
    const options = cards.filter((c) => !picks.includes(c) && total + rank(c) <= 13);
    if (!options.length) break;
    const c = yield* pick(ctx, s, options, '称象 · 选牌（当前点数和' + total + '）', true);
    if (!c) break;
    picks.push(c);
    total += rank(c);
  }
  if (picks.length) ctx.gain(s, ...picks);
  discard(
    ctx,
    cards.filter((c) => !picks.includes(c))
  );
  if (total === 13) {
    if (ctx.p(s).flipped) yield* ctx.turnOver(s);
    ctx.setLinked(s, false);
  }
}
function* defense(ctx, s, d) {
  const p = ctx.p(s);
  if (!p.hand.length) return;
  const shown = yield* pick(ctx, s, p.hand, '御策 · 可展示一张手牌', true);
  if (!shown) return;
  ctx.voice(s, '御策');
  show(ctx, s, [shown]);
  const payer = d.source;
  const c =
    payer != null && ctx.p(payer).alive
      ? yield* pick(
          ctx,
          payer,
          ctx.p(payer).hand.filter((c) => category(c) !== category(shown)),
          '御策 · 可弃置不同类别手牌',
          true
        )
      : null;
  if (c) ctx.discard(c, payer);
  else yield* ctx.recover(s);
}
function* drawPhaseOrPlay(ctx, s) {
  const p = ctx.p(s),
    t = sameTurn(ctx, s);
  if ((t.jingceUse || 0) < p.hp || !(yield* ask(ctx, s, '精策 · 执行额外阶段？'))) return;
  ctx.voice(s, '精策');
  if ((t.jingceSuits || []).length >= p.hp) p.turnMarks.jingceExtra = ['draw', 'play'];
  else
    p.turnMarks.jingceExtra = [
      yield* ctx.choose(s, '精策 · 选择阶段', [
        { value: 'draw', label: '摸牌阶段' },
        { value: 'play', label: '出牌阶段' }
      ])
    ];
}
function* fromDiscards(ctx, s, data) {
  const all = data.cards.filter((c) => ctx.g.discard.some((d) => d.id === c.id));
  if (!all.length) return;
  let spoke = false;
  const gift = yield* pick(
    ctx,
    s,
    all.filter((c) => category(c) === 'trick'),
    '纵玄 · 可赠出一张刚弃置的锦囊',
    true
  );
  if (gift) {
    const to = yield* seat(ctx, s, others(ctx, s), '纵玄 · 交给一名其他角色');
    if (to != null) {
      ctx.voice(s, '纵玄');
      spoke = true;
      give(ctx, s, to, [gift]);
    }
  }
  const remaining = all.filter((c) => ctx.g.discard.some((d) => d.id === c.id));
  const stack = yield* many(ctx, s, remaining, '纵玄 · 选择置顶的牌（先选在上）', 0);
  if (stack.length) {
    if (!spoke) ctx.voice(s, '纵玄');
    top(ctx, stack.reverse());
  }
}
export function cardTargetAllowed(ctx, s, t) {
  return !ctx.p(s).turnMarks.zhuikong || s === t;
}
export function ignoresCardDistance(ctx, s, t, c) {
  return !!c?.annualQiaoshuiExtra;
}
export function armorIgnored(ctx, s, t, c) {
  return !!c?.anjian?.includes(t);
}
export function* heroHook(ctx, e, s, d = {}) {
  const p = ctx.p(s),
    has = (id) => ctx.has(s, id);
  if (e === 'enterPlayPhase') {
    for (const key of ['峻刑', '灭计', 'qiaoshui', 'annualEndPlay']) delete p.turnMarks[key];
  }
  if (e === 'preparePhase' && has('陷嗣')) yield* prepareCounters(ctx, s);
  if (
    e === 'playPhase' &&
    has('竭忠') &&
    !p.marks.jiezhongUsed &&
    p.hand.length < p.maxHp &&
    (yield* ask(ctx, s, '竭忠 · 手牌补到体力上限？'))
  ) {
    p.marks.jiezhongUsed = true;
    ctx.voice(s, '竭忠');
    ctx.draw(s, p.maxHp - p.hand.length);
  }
  if (e === 'beforeDamage' && !d.cancelled && p.hp === 1)
    for (const i of owners(ctx, '仁心'))
      if (i !== s) {
        const c = yield* pick(
          ctx,
          i,
          own(ctx.p(i)).filter((c) => category(c) === 'equip'),
          '仁心 · 可翻面并弃装备防止伤害',
          true
        );
        if (c) {
          ctx.voice(i, '仁心');
          yield* ctx.turnOver(i);
          ctx.discard(c, i);
          d.cancelled = true;
          break;
        }
      }
  if (e === 'afterDamage') {
    if (has('称象')) yield* takeSum(ctx, s);
    if (p.alive && has('御策')) yield* defense(ctx, s, d);
  }
  if (e === 'useCard') {
    if (
      p.turnMarks.qiaoshui &&
      ctx.g.inPlay &&
      ctx.g.turn === s &&
      ['basic', 'trick'].includes(cardInfo(d.card.kind)?.type)
    ) {
      delete p.turnMarks.qiaoshui;
      d.annualQiaoshui = d.card.kind !== 'wuxie' && d.targets?.length > 0;
    }
    const t = sameTurn(ctx, s);
    t.jingceUse = (t.jingceUse || 0) + 1;
    if (d.card.suit && !(t.jingceSuits ??= []).includes(d.card.suit)) t.jingceSuits.push(d.card.suit);
    if (d.card.kind === 'sha' && ctx.g.inPlay && ctx.g.turn === s)
      for (const i of owners(ctx, '龙吟')) {
        const c = yield* pick(ctx, i, own(ctx.p(i)), '龙吟 · 可弃牌令此杀不计次数', true);
        if (!c) continue;
        ctx.voice(i, '龙吟');
        ctx.discard(c, i);
        d.noShaCount = true;
        if (isRed(d.card)) ctx.draw(i, 1);
        if (rank(c) === rank(d.card)) delete ctx.p(i).marks.jiezhongUsed;
      }
  }
  if (e === 'targetsSpecified') {
    if (d.annualQiaoshui) yield* adjustTargets(ctx, s, d, '巧说');
    if (d.card.kind === 'sha')
      for (const to of [...d.targets]) {
        const v = ctx.p(to);
        if (to !== s && ctx.has(to, '求援')) {
          const allies = others(ctx, to).filter((i) => i !== s && !d.targets.includes(i));
          const ally = yield* seat(ctx, to, allies, '求援 · 可选择另一名其他角色', true);
          if (ally != null) {
            ctx.voice(to, '求援');
            const c = yield* pick(
              ctx,
              ally,
              ctx.p(ally).hand.filter((c) => category(c) === 'basic' && c.kind !== 'sha'),
              '求援 · 可交给其除杀以外的基本牌',
              true
            );
            if (c) give(ctx, ally, to, [c]);
            else {
              d.targets.push(ally);
              (d.card.annualNoResponse ??= []).push(ally);
            }
          }
        }
      }
    for (const to of d.targets)
      if (ctx.p(to)?.alive) {
        const t = sameTurn(ctx, to);
        if (category(d.card) !== 'equip') {
          t.danshouCount = (t.danshouCount || 0) + 1;
          if (
            ctx.has(to, '胆守') &&
            !t.danshouUsed &&
            (yield* ask(ctx, to, '胆守 · 摸' + t.danshouCount + '张牌？'))
          ) {
            t.danshouUsed = true;
            ctx.voice(to, '胆守');
            ctx.draw(to, t.danshouCount);
          }
        }
        if (d.card.kind === 'sha' && to !== s) {
          if (has('暗箭') && !inRange(ctx, to, s)) {
            (d.card.anjian ??= []).push(to);
            ctx.voice(s, '暗箭');
          }
          if (ctx.has(to, '夺刀')) {
            const w = p.equip.find((c) => cardInfo(c.kind)?.slot === 'weapon');
            if (w) {
              const c = yield* pick(ctx, to, own(ctx.p(to)), '夺刀 · 弃牌获得对方武器', true);
              if (c) {
                ctx.voice(to, '夺刀');
                ctx.discard(c, to);
                give(ctx, s, to, [w], to);
              }
            }
          }
        }
      }
  }
  if (e === 'beforeDealDamage' && !d.chain && d.card?.anjian?.includes(d.target)) d.amount++;
  if (e === 'damageLanded' && p.hp <= 0 && d.card?.anjian?.includes(s)) p.marks.anjianDying = true;
  if (e === 'dying' && p.marks.anjianDying) d.blockSelfPeach = true;
  if (e === 'quitDying' || e === 'death') delete p.marks.anjianDying;
  if (e === 'afterPindian')
    for (const i of [d.from, d.to])
      if (ctx.has(i, '纵适')) {
        const c = i === d.from ? d.fromCard : d.toCard,
          other = i === d.from ? d.toCard : d.fromCard;
        const winner = i === d.from ? d.won : (d.toRank ?? rank(d.toCard)) > (d.fromRank ?? rank(d.fromCard));
        const wanted = winner ? other : c;
        if (
          ctx.g.discard.some((x) => x.id === wanted.id) &&
          (yield* ask(ctx, i, '纵适 · 获得' + ctx.label(wanted) + '？'))
        ) {
          ctx.voice(i, '纵适');
          give(ctx, i, i, [wanted]);
        }
      }
  if (e === 'cardsDiscarded' && has('纵玄')) yield* fromDiscards(ctx, s, d);
  if (e === 'turnStart')
    for (const i of owners(ctx, '惴恐'))
      if (
        i !== s &&
        p.hand.length &&
        ctx.p(i).hand.length &&
        ctx.p(i).hp < ctx.p(i).maxHp &&
        ctx.canPindian(i, s) &&
        (yield* ask(ctx, i, '惴恐 · 与' + ctx.name(s) + '拼点？'))
      ) {
        ctx.voice(i, '惴恐');
        const r = yield* ctx.pindian(i, s, '惴恐');
        if (r.won) p.turnMarks.zhuikong = true;
        else {
          if (ctx.g.discard.some((c) => c.id === r.toCard.id)) give(ctx, i, i, [r.toCard]);
          yield* slash(ctx, s, i);
        }
      }
  if (e === 'discardPhase' && p.turnMarks.qiaoshuiFail)
    for (const c of p.hand) if (category(c) === 'trick') d.exemptHandIds.add(c.id);
  if (e === 'endPhase') {
    if (has('绝策')) {
      const to = yield* seat(
        ctx,
        s,
        others(ctx, s).filter((i) => !ctx.p(i).hand.length),
        '绝策 · 可伤害一名无手牌角色',
        true
      );
      if (to != null) {
        ctx.voice(s, '绝策');
        yield* damage(ctx, s, to);
      }
    }
    if (p.alive && has('直言')) {
      const to = yield* seat(ctx, s, ctx.alive(), '直言 · 可令一名角色摸牌并展示', true);
      if (to != null) {
        ctx.voice(s, '直言');
        const c = drawOne(ctx, to);
        if (c) {
          show(ctx, to, [c]);
          if (category(c) === 'basic') ctx.draw(s, 1);
          else if (category(c) === 'equip') {
            if (playable(ctx, to, c)) yield* useCard(ctx, to, c);
            yield* ctx.recover(to);
          }
        }
      }
    }
    for (const i of owners(ctx, '胆守'))
      if (
        !sameTurn(ctx, i).danshouUsed &&
        own(ctx.p(i)).length >= p.hand.length &&
        p.alive &&
        (yield* ask(ctx, i, '胆守 · 弃' + p.hand.length + '张牌对' + ctx.name(s) + '造成伤害？'))
      ) {
        ctx.voice(i, '胆守');
        const n = p.hand.length;
        discard(ctx, yield* many(ctx, i, own(ctx.p(i)), '胆守 · 弃牌', n, n), i);
        yield* damage(ctx, i, s);
      }
    if (p.alive && has('精策')) yield* drawPhaseOrPlay(ctx, s);
  }
  if (e === 'afterEndPhase' && p.turnMarks.jingceExtra) {
    const extra = p.turnMarks.jingceExtra;
    delete p.turnMarks.jingceExtra;
    for (const phase of extra)
      if (p.alive && !ctx.g.over) {
        if (phase === 'draw') yield* ctx.drawPhase(s, { reason: '精策' });
        else yield* ctx.playPhase(s, { reason: '精策' });
      }
  }
  if (e === 'cardFinished') {
    delete d.card.anjian;
    delete d.card.annualNoResponse;
  }
}
export function publicState(g, p) {
  const cards = p.piles?.逆 || [];
  return { marks: [], piles: cards.length ? [{ label: '逆', cards }] : [] };
}
