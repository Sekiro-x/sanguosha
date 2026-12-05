import { rulesets, awakeningRulesets } from './packs.mjs';
import * as standard from './standard/rules.mjs';

export { HEROES, generalName, currentSkills, skillAvailableForRole, skillTexts } from './roster.mjs';

export function activeSkills(ctx, seat) {
  if (!ctx.p(seat).alive || !ctx.g.inPlay || ctx.g.turn !== seat) return [];
  return standard.activeSkills(ctx, seat).concat(rulesets.flatMap(rules => rules.activeSkills?.(ctx, seat) || []));
}

export function* useSkill(ctx, seat, skillID) {
  const id = skillID.replace(/^skill:/, '');
  if (ctx.g.inPlay && ctx.g.turn === seat) {
    for (const rules of rulesets) {
      if (rules.activeSkills?.(ctx, seat).some(option => option.value === 'skill:' + id)) {
        return yield* rules.useSkill(ctx, seat, id);
      }
    }
  }
  return yield* standard.useSkill(ctx,seat,id);
}

export function* heroHook(ctx, event, seat, data = {}) {
  const order = event === 'gameStart' || event === 'preparePhase' ? awakeningRulesets : rulesets;
  for (const rules of order) if (rules.heroHook) yield* rules.heroHook(ctx, event, seat, data);
  yield* standard.heroHook(ctx, event, seat, data);
}
