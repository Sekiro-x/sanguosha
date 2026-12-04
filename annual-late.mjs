import * as year13 from './annual-2013.mjs';
import * as year14 from './annual-2014.mjs';
import * as year15 from './annual-2015.mjs';

const years = [year13, year14, year15];
export function activeSkills(ctx, seat) {
  if (!ctx.p(seat).alive || !ctx.g.inPlay || ctx.g.turn !== seat) return [];
  return years.flatMap((r) => r.activeSkills?.(ctx, seat) || []);
}
export function* useSkill(ctx, seat, id) {
  for (const r of years)
    if (r.activeSkills?.(ctx, seat).some((o) => o.value === 'skill:' + id))
      return yield* r.useSkill(ctx, seat, id);
  return false;
}
export function* heroHook(ctx, event, seat, data) {
  for (const r of years) if (r.heroHook) yield* r.heroHook(ctx, event, seat, data);
}
export function respondOptions(ctx, seat, kind, opts) {
  return years.flatMap((r) => r.respondOptions?.(ctx, seat, kind, opts) || []);
}
export function* respondSkill(ctx, seat, kind, value, opts) {
  for (const r of years)
    if (r.respondOptions?.(ctx, seat, kind, opts).some((o) => o.value === value))
      return yield* r.respondSkill(ctx, seat, kind, value, opts);
  return null;
}
export function effectiveCard(ctx, seat, card, zone) {
  return year15.effectiveCard?.(ctx, seat, card, zone) ?? card;
}
export const distanceBonus = (...args) => years.reduce((n, r) => n + (r.distanceBonus?.(...args) || 0), 0);
export const shaLimitBonus = (...args) => year15.shaLimitBonus?.(...args) || 0;
export const handLimitBonus = (...args) => year15.handLimitBonus?.(...args) || 0;
export const attackRangeIncludes = (...args) => !!year15.attackRangeIncludes?.(...args);
export const cardAllowed = (...args) => years.every((r) => r.cardAllowed?.(...args) !== false);
export const cardTargetAllowed = (...args) => years.every((r) => r.cardTargetAllowed?.(...args) !== false);
export const armorIgnored = (...args) => years.some((r) => r.armorIgnored?.(...args));
export const ignoresCardDistance = (...args) => years.some((r) => r.ignoresCardDistance?.(...args));
export function publicState(g, player, viewer) {
  const marks = [],
    piles = [];
  for (const r of years) {
    const state = r.publicState?.(g, player, viewer);
    if (state) {
      marks.push(...(state.marks || []));
      piles.push(...(state.piles || []));
    }
  }
  return { marks, piles };
}
