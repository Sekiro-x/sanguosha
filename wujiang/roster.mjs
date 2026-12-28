import { heroes as standardHeroes } from './biaozhun/roster.mjs';
import { heroes as annualHeroes } from './yijiangchengming/roster.mjs';
import { heroes as starHeroes } from './xinghuoliaoyuan/roster.mjs';
import { packs, rulesets, variantRules } from './packs.mjs';
import { extensionHeroes } from './extensions.mjs';

export const HEROES = {...standardHeroes};
for (const {name:pack, rules, divine} of packs) {
  for (const [name, general] of Object.entries({...rules.heroes, ...divine})) HEROES[name] = {...general, series:'神话再临', pack};
}
for (const roster of [annualHeroes, starHeroes, extensionHeroes]) {
  for (const [id, general] of Object.entries(roster)) {
    if (HEROES[id]) throw new Error('武将编号重复 ' + id);
    HEROES[id] = general;
  }
}
// Keep the classic skills addressable for awakening and temporary skill grants.
const classicSkills = Object.values(HEROES).map(hero => hero.skills);
for (const rules of variantRules) {
  for (const [name, variant] of Object.entries(rules.variants)) {
    const original = HEROES[name];
    if (!original || original.displayName) throw new Error('界限突破名单重复或缺少本体 ' + name);
    HEROES[name] = {...original, ...variant, displayName:'界' + name};
  }
}
export const skillTexts = Object.assign({}, ...classicSkills, ...Object.values(HEROES).map(h => h.skills),
  ...rulesets.map(rules => rules.extraSkillTexts || {}));
export const generalName = id => HEROES[id]?.displayName || id;
export function currentSkills(player) {
  const base = HEROES[player.hero]?.skills || {};
  const ids = [...new Set([...Object.keys(base), ...(player.extraSkills || [])])];
  return Object.fromEntries(ids.filter(id => !player.disabledSkills?.includes(id))
    .map(id => [id, base[id] || skillTexts[id] || id]));
}

const lordSkills = new Set(Object.keys(skillTexts).filter(id => /^[^：]+：主公技/.test(skillTexts[id])));
export function skillAvailableForRole(id, role) {
  return role === '主公' || !lordSkills.has(id);
}
