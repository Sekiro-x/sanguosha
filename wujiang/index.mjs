import { rulesets, awakeningRulesets, rulesForGeneral } from './packs.mjs';
import { HEROES } from './roster.mjs';
import * as standard from './biaozhun/rules.mjs';

export { HEROES, generalName, currentSkills, skillAvailableForRole, skillTexts } from './roster.mjs';
export {rememberInitialSkills,captureInitialSkillState,resetHeroSkills} from './skill-state.mjs';

function* resolve(ctx,task){return ctx.withRuleResolution?yield* ctx.withRuleResolution(task):yield* task();}

export function rulesForHero(hero) {
  return [...rulesForGeneral(hero,HEROES[hero]),standard];
}

export function activeSkills(ctx, seat) {
  if (!ctx.p(seat).alive || !ctx.g.inPlay || ctx.g.turn !== seat) return [];
  return standard.activeSkills(ctx, seat).concat(rulesets.flatMap(rules => rules.activeSkills?.(ctx, seat) || []));
}

export function* useSkill(ctx, seat, skillID) {
  const id = skillID.replace(/^skill:/, '');
  if (ctx.g.inPlay && ctx.g.turn === seat) {
    for (const rules of rulesets) {
      if (rules.activeSkills?.(ctx, seat).some(option => option.value === 'skill:' + id)) {
        return yield* resolve(ctx,()=>rules.useSkill(ctx, seat, id));
      }
    }
  }
  return yield* resolve(ctx,()=>standard.useSkill(ctx,seat,id));
}

export function* heroHook(ctx, event, seat, data = {}) {
  const order = event === 'gameStart' || event === 'preparePhase' ? awakeningRulesets : rulesets;
  for (const rules of order) if (rules.heroHook) yield* resolve(ctx,()=>rules.heroHook(ctx, event, seat, data));
  yield* resolve(ctx,()=>standard.heroHook(ctx, event, seat, data));
}
