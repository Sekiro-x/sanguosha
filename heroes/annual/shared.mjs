import { randomInt } from 'node:crypto';
import { cardInfo, playable, useCard } from '../../cards.mjs';

export const own = (p) => [...p.hand, ...p.equip];
export const others = (ctx, s) => ctx.alive().filter((i) => i !== s);
export const yes = { value: 'yes', label: '发动' };
export const pass = { value: 'pass', label: '不发动' };
export const done = { value: 'done', label: '完成选择' };
export const used = (ctx, s, id) => ctx.p(s).turnMarks[id];
export const owners = (ctx, id) => ctx.order(ctx.g.turn ?? 0).filter((i) => ctx.has(i, id));
export const category = (c) =>
  ({ delay: 'trick', trick: 'trick', equip: 'equip', basic: 'basic' })[cardInfo(c.kind)?.type];
export const rank = (c) => ({ A: 1, J: 11, Q: 12, K: 13 })[c?.rank] || Number(c?.rank) || 0;
export const option = (ctx, c) => ({ value: c.id, card: c.id, label: ctx.label(c) });
export const active = (id, label = id) => ({ value: 'skill:' + id, label });
export const available = (ctx, s, id) => ctx.has(s, id) && !used(ctx, s, id);
export const flag = (ctx, s, id) => {
  ctx.p(s).turnMarks[id] = true;
  ctx.voice(s, id);
};
export const show = (ctx, s, cards) => {
  if (cards.length) ctx.log(ctx.name(s) + '展示了' + cards.map((c) => ctx.label(c)).join('、') + '。');
};
export const normalSha = () => ({ kind: 'sha', virtual: true, subcards: [] });
export const virtual = (kind, cards = [], nature) => ({
  kind,
  virtual: true,
  subcards: cards,
  suit: cards.length === 1 ? cards[0].suit : null,
  rank: cards.length === 1 ? cards[0].rank : null,
  ...(nature ? { nature } : {})
});
export const inRange = (ctx, from, to) =>
  from !== to &&
  (ctx.inAttackRange ? ctx.inAttackRange(from, to) : ctx.distance(from, to) <= ctx.range(from));
export const largest = (ctx, s, f) => ctx.alive().every((i) => f(ctx.p(s)) >= f(ctx.p(i)));
export const smallest = (ctx, s, f) => ctx.alive().every((i) => f(ctx.p(s)) <= f(ctx.p(i)));
export function* ask(ctx, s, msg) {
  return (yield* ctx.choose(s, msg, [yes, pass])) === 'yes';
}
export function* seat(ctx, s, seats, msg, opt = false) {
  if (!seats.length) return null;
  if (seats.length === 1 && !opt) return seats[0];
  const a = seats.map((i) => ({ value: String(i), target: i, label: ctx.name(i) }));
  const v = yield* ctx.choose(s, msg, opt ? [...a, pass] : a);
  return v === 'pass' ? null : Number(v);
}
export function* manySeats(ctx, s, seats, msg, max, min = 0) {
  const picked = [];
  while (picked.length < max && picked.length < seats.length) {
    const options = seats
      .filter((i) => !picked.includes(i))
      .map((i) => ({ value: String(i), target: i, label: ctx.name(i) }));
    if (picked.length >= min) options.push(done);
    const answer = yield* ctx.choose(s, msg + '（已选' + picked.length + '）', options);
    if (answer === 'done') break;
    picked.push(Number(answer));
  }
  return picked;
}
export function* pick(ctx, s, cards, msg, opt = false) {
  if (!cards.length) return null;
  if (cards.length === 1 && !opt) return cards[0];
  const opts = cards.map((c) => option(ctx, c)),
    v = yield* ctx.choose(s, msg, opt ? [...opts, pass] : opts);
  return cards.find((c) => c.id === v) || null;
}
export function* many(ctx, s, cards, msg, min = 1, max = cards.length) {
  const out = [];
  while (out.length < max && out.length < cards.length) {
    const next = cards.filter((c) => !out.includes(c));
    const c = yield* pick(ctx, s, next, msg + '（已选' + out.length + '）', out.length >= min);
    if (!c) break;
    out.push(c);
  }
  return out;
}
export function give(ctx, from, to, cards, actor = from) {
  if (!cards.length) return;
  for (const c of cards) ctx.remove(c, actor);
  ctx.gain(to, ...cards);
}
export function top(ctx, cards) {
  for (const c of cards) {
    ctx.remove(c);
    ctx.g.deck.push(ctx.printed(c));
  }
}
export function discard(ctx, cards, actor) {
  for (const c of cards) ctx.discard(c, actor);
}
export function field(ctx, from, to, { judge = false, gain = false, hand = true, equip = true } = {}) {
  const p = ctx.p(to);
  return [...(hand ? p.hand : []), ...(equip ? p.equip : []), ...(judge ? p.judges : [])].filter(
    (c) => gain || ctx.canDiscard(from, to, c)
  );
}
export function* zone(ctx, from, to, msg, opts = {}) {
  const p = ctx.p(to),
    cards = field(ctx, from, to, opts);
  const hidden = from === to ? [] : cards.filter((c) => p.hand.includes(c));
  const visible = cards.filter((c) => !hidden.includes(c));
  const options = visible.map((c) => option(ctx, c));
  if (hidden.length) options.unshift({ value: 'hidden', label: '随机一张手牌' });
  if (!options.length) return null;
  const v = options.length === 1 ? options[0].value : yield* ctx.choose(from, msg, options);
  return v === 'hidden' ? hidden[randomInt(hidden.length)] : visible.find((c) => c.id === v);
}
export function* slash(ctx, from, to) {
  const c = normalSha(),
    opts = { target: to, virtual: true, noLimit: true, ignoreRange: true, singleTarget: true };
  if (ctx.p(from).alive && ctx.p(to).alive && playable(ctx, from, c, opts))
    yield* useCard(ctx, from, c, opts);
}
export function drawOne(ctx, s) {
  const old = new Set(ctx.p(s).hand.map((c) => c.id));
  ctx.draw(s, 1);
  return ctx.p(s).hand.find((c) => !old.has(c.id));
}
export function perTurn(ctx, s) {
  const marks = ctx.p(s).marks,
    k = ctx.g.turnSerial || 0;
  if (marks.annualTurn?.serial !== k) marks.annualTurn = { serial: k };
  return marks.annualTurn;
}
export function* adjustTargets(ctx, s, data, id) {
  const card = id === '巧说' ? { ...data.card, annualQiaoshuiExtra: true } : data.card;
  const choices = ctx
    .alive()
    .filter((i) => !data.targets.includes(i) && ctx.canAddTarget(s, i, card, data.targets));
  const removable = data.targets.length > 1 ? data.targets : [];
  const options = [
    ...choices.map((i) => ({ value: 'add:' + i, label: '增加 ' + ctx.name(i) })),
    ...removable.map((i) => ({ value: 'remove:' + i, label: '减少 ' + ctx.name(i) }))
  ];
  if (!options.length) return false;
  const v = yield* ctx.choose(s, id + ' · 调整目标', [...options, pass]);
  if (v === 'pass') return false;
  const [which, to] = v.split(':');
  if (which === 'add') data.targets.push(Number(to));
  else data.targets.splice(data.targets.indexOf(Number(to)), 1);
  return true;
}
