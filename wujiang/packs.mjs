import * as wind from './shenhuazailin/feng/rules.mjs';
import * as fire from './shenhuazailin/huo/rules.mjs';
import * as forest from './shenhuazailin/lin/rules.mjs';
import * as mountain from './shenhuazailin/shan/rules.mjs';
import * as yin from './shenhuazailin/yin/rules.mjs';
import * as thunder from './shenhuazailin/lei/rules.mjs';
import * as gods from './shenhuazailin/divine-rules.mjs';
import * as jieWei from './biaozhun/jiexiantupo/wei.mjs';
import * as jieShu from './biaozhun/jiexiantupo/shu.mjs';
import * as jieWu from './biaozhun/jiexiantupo/wu.mjs';

import * as annualEarly from './yijiangchengming/early-rules.mjs';
import * as annualLate from './yijiangchengming/late-rules.mjs';
import * as starsFirst from './xinghuoliaoyuan/first-rules.mjs';
import * as starsLast from './xinghuoliaoyuan/last-rules.mjs';
import { extensionRulesets, extensionRulesByDirectory } from './extensions.mjs';

export const packs = [
  {name:'神话再临-风包', rules:wind}, {name:'神话再临-火包', rules:fire},
  {name:'神话再临-林包', rules:forest}, {name:'神话再临-山包', rules:mountain},
  {name:'神话再临-阴包', rules:yin, divine:gods.yinHeroes},
  {name:'神话再临-雷包', rules:thunder, divine:gods.thunderHeroes},
];

export const variantRules = [jieWei, jieShu, jieWu];
export const rulesets = [...packs.map(pack => pack.rules), gods, ...variantRules, annualEarly, annualLate, starsFirst, starsLast, ...extensionRulesets];

// Mountain awakenings can grant skills that trigger in this same preparation phase.
export const awakeningRulesets = [mountain, ...rulesets.filter(rules => rules !== mountain)];

export function rulesForGeneral(id,hero) {
  if(hero?.directory)return [extensionRulesByDirectory[hero.directory]].filter(Boolean);
  if(hero?.series==='标准')return variantRules.filter(r=>r.variants?.[id]);
  if(hero?.series==='神话再临')return [packs.find(p=>p.name===hero.pack)?.rules,gods].filter(Boolean);
  if(hero?.series==='一将成名')return [Number(hero.pack.split('-').at(-1))<=2012?annualEarly:annualLate];
  if(hero?.series==='星火燎原')return [/天府|天梁|天机/.test(hero.pack)?starsFirst:starsLast];
  return [];
}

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
