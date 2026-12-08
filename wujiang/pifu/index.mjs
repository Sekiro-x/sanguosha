import { existsSync, readdirSync, readFileSync } from 'node:fs';
const catalog = new Map();

for (const series of ['biaozhun','shenhuazailin','yijiangchengming','xinghuoliaoyuan']) {
  const directory = new URL('../' + series + '/',import.meta.url);
  for (const pack of readdirSync(directory,{withFileTypes:true})) {
    if (!pack.isDirectory()) continue;
    const file = new URL(pack.name + '/pifu.json',directory);
    if (!existsSync(file)) continue;
    const records = JSON.parse(readFileSync(file,'utf8'));
    for (const [hero,{classic,outfits}] of Object.entries(records)) {
      if (catalog.has(hero)) throw new Error('重复的武将皮肤目录：' + hero);
      const skins = new Map([['classic', {...classic,id:'classic',skinName:'经典形象'}]]);
      for (const outfit of outfits) {
        if (skins.has(outfit.id)) throw new Error('重复的皮肤：' + hero + ' / ' + outfit.id);
        skins.set(outfit.id,{...outfit,name:classic.name});
      }
      catalog.set(hero,skins);
    }
  }
}

export function hasSkin(hero,id) {
  return catalog.get(hero)?.has(id) === true;
}

export const skinOptions = Object.fromEntries(Array.from(catalog, ([hero,skins]) =>
  [hero, Array.from(skins.values(), skin => ({id:skin.id, name:skin.skinName}))]));

export function getSkin(hero,id) {
  return catalog.get(hero)?.get(id);
}

export function skinDetails(hero,skin) {
  const asset = file => '/api/skin-asset?' + new URLSearchParams({hero,skin:skin.id,file});
  return {
    id:skin.id, name:skin.name, skinName:skin.skinName, source:skin.source,
    officialSource:skin.officialSource,
    editionNote:skin.id !== 'classic' && hero !== skin.name
      ? '此皮肤按「' + hero + '」收录，牌局使用「' + skin.name + '」的技能。' : undefined,
    art:{...skin.art, asset:asset('portrait')},
    lines:skin.lines.map((line,i) => line.audioSource ? {...line,audio:asset(String(i))} : line),
  };
}
