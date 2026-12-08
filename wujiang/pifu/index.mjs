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
      const skins = new Map([['classic', {...classic,id:'classic',skinName:'经典形象',portraitSkinId:'classic'}]]);
      for (const outfit of outfits) {
        if (skins.has(outfit.id)) throw new Error('重复的皮肤：' + hero + ' / ' + outfit.id);
        const art = outfit.art;
        const wikiPortrait = art?.url && (art.filePage?.startsWith('https://wiki.biligame.com/sgs/')
          || art.url.startsWith('https://patchwiki.biligame.com/images/sgs/'));
        skins.set(outfit.id,{...outfit, name:classic.name,
          art:wikiPortrait ? outfit.art : classic.art, portraitSkinId:wikiPortrait ? outfit.id : 'classic'});
      }
      catalog.set(hero,skins);
    }
  }
}

export function hasSkin(hero,id) {
  return catalog.get(hero)?.has(id) === true;
}

export const skinOptions = Object.fromEntries(Array.from(catalog, ([hero,skins]) =>
  [hero, Array.from(skins.values(), skin => ({id:skin.id, name:skin.skinName, portraitSkinId:skin.portraitSkinId}))]));

export function getSkin(hero,id) {
  return catalog.get(hero)?.get(id);
}

export function skinDetails(hero,skin) {
  const asset = (id,file) => '/api/skin-asset?' + new URLSearchParams({hero,skin:id,file});
  const recording = (line,id,index) => ({...line, voiceSkinId:id, audio:asset(id,String(index))});
  const lines = skin.lines.map((line,i) => line.audioSource ? recording(line,skin.id,i) : line);
  if (skin.id !== 'classic') {
    const voicedSkills = new Set(lines.filter(line => line.audio).map(line => line.skill));
    for (const [i,line] of getSkin(hero,'classic').lines.entries()) {
      if (!line.audioSource || voicedSkills.has(line.skill)) continue;
      // Keep skin-specific captions. A classic recording always carries its own transcript.
      const exact = lines.findIndex(item => !item.audio && item.skill === line.skill && item.text === line.text);
      const fallback = recording(line,'classic',i);
      if (exact < 0) lines.push(fallback);
      else lines[exact] = fallback;
    }
  }
  return {
    id:skin.id, name:skin.name, skinName:skin.skinName, source:skin.source,
    officialSource:skin.officialSource,
    editionNote:skin.id !== 'classic' && hero !== skin.name
      ? '此皮肤按「' + hero + '」收录，牌局使用「' + skin.name + '」的技能。' : undefined,
    art:{...skin.art, skinId:skin.portraitSkinId, asset:asset(skin.portraitSkinId,'portrait')},
    lines,
  };
}
