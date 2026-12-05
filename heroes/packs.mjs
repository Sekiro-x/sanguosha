import * as wind from './myth/wind/rules.mjs';
import * as fire from './myth/fire/rules.mjs';
import * as forest from './myth/forest/rules.mjs';
import * as mountain from './myth/mountain/rules.mjs';
import * as yin from './myth/yin/rules.mjs';
import * as thunder from './myth/thunder/rules.mjs';
import * as gods from './myth/divine-rules.mjs';
import * as jieWei from './standard/breakthrough/wei.mjs';
import * as jieShu from './standard/breakthrough/shu.mjs';
import * as jieWu from './standard/breakthrough/wu.mjs';

import * as annualEarly from './annual/early-rules.mjs';
import * as annualLate from './annual/late-rules.mjs';
import * as starsFirst from './stars/first-rules.mjs';
import * as starsLast from './stars/last-rules.mjs';

export const packs = [
  {name:'神话再临-风包', rules:wind}, {name:'神话再临-火包', rules:fire},
  {name:'神话再临-林包', rules:forest}, {name:'神话再临-山包', rules:mountain},
  {name:'神话再临-阴包', rules:yin, divine:gods.yinHeroes},
  {name:'神话再临-雷包', rules:thunder, divine:gods.thunderHeroes},
];

export const variantRules = [jieWei, jieShu, jieWu];
export const rulesets = [...packs.map(pack => pack.rules), gods, ...variantRules, annualEarly, annualLate, starsFirst, starsLast];

// Mountain awakenings can grant skills that trigger in this same preparation phase.
export const awakeningRulesets = [mountain, ...rulesets.filter(rules => rules !== mountain)];

export function responseChoices(ctx, seat, kind, opts) {
  return rulesets.flatMap(rules => {
    const choices = rules.respondOptions?.(ctx, seat, kind, opts) || [];
    return choices.map(option => ({option, rules, kind}));
  });
}

export function effectiveCard(ctx, seat, card, zone) {
  return rulesets.reduce((face, rules) => rules.effectiveCard?.(ctx, seat, face, zone) ?? face, card);
}
export function freeSlash(ctx, seat, card) {
  return rulesets.some(rules => rules.freeSlash?.(ctx, seat, card));
}
export function ignoresSlashRange(ctx, seat, target, card) {
  return rulesets.some(rules => rules.ignoreSlashRange?.(ctx, seat, target, card));
}
