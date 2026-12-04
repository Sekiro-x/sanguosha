import * as wind from './wind.mjs';
import * as fire from './fire.mjs';
import * as forest from './lin.mjs';
import * as mountain from './mountain.mjs';
import * as yin from './yin.mjs';
import * as thunder from './thunder.mjs';
import * as gods from './myth-yin-thunder-gods.mjs';
import * as jieWei from './jie-wei.mjs';
import * as jieShu from './jie-shu.mjs';
import * as jieWu from './jie-wu.mjs';

import * as annualEarly from './annual-early.mjs';
import * as annualLate from './annual-late.mjs';
import * as starsFirst from './stars-first.mjs';
import * as starsLast from './stars-last.mjs';

export const packs = [
  {name:'神话再临-风包', rules:wind}, {name:'神话再临-火包', rules:fire},
  {name:'神话再临-林包', rules:forest}, {name:'神话再临-山包', rules:mountain},
  {name:'神话再临-阴包', rules:yin, divine:gods.yinHeroes},
  {name:'神话再临-雷包', rules:thunder, divine:gods.thunderHeroes},
];

export const variantRules = [jieWei, jieShu, jieWu];
export const rulesets = [...packs.map(pack => pack.rules), gods, ...variantRules, annualEarly, annualLate, starsFirst, starsLast];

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
