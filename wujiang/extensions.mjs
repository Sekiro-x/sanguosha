import { existsSync, readdirSync } from 'node:fs';

// Pack-local rosters and rule modules are loaded together so an unfinished
// catalogue entry cannot enter the playable roster without a rules module.
const series = ['yijiangchengming', 'qunyinghuicui', 'xinghecuican', 'moudingtianxia', 'weizhentianxia', 'xianding'];
const modules = [];
for (const folder of series) {
  const directory = new URL('./' + folder + '/', import.meta.url);
  if (!existsSync(directory)) continue;
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a,b)=>a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    if (folder === 'yijiangchengming' && Number(entry.name) < 2022) continue;
    const roster = new URL(entry.name + '/roster.mjs', directory);
    const rules = new URL(entry.name + '/rules.mjs', directory);
    if (!existsSync(roster) || !existsSync(rules)) continue;
    modules.push({ path: folder + '/' + entry.name, roster: await import(roster.href), rules: await import(rules.href) });
  }
}

export const extensionRulesets = modules.map(m=>m.rules);
export const extensionRulesByDirectory = Object.fromEntries(modules.map(m=>[m.path,m.rules]));
export const extensionHeroes = {};
for (const { path, roster } of modules) {
  for (const [id, hero] of Object.entries(roster.heroes)) {
    if (extensionHeroes[id]) throw new Error('武将编号重复 ' + id);
    extensionHeroes[id] = { ...hero, directory: path };
  }
}
