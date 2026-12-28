import { existsSync, readdirSync, readFileSync } from 'node:fs';

const catalog = new Map();
const editions = JSON.parse(readFileSync(new URL('./editions.json', import.meta.url), 'utf8'));
const classicNames = { base: '普通版·经典形象', jie: '界限突破·经典形象' };

function editionClassicId(edition, currentEdition) {
  if (!edition || edition === currentEdition) return 'classic';
  return edition === 'jie' ? 'classic-jie' : 'classic-standard';
}

function heroSkins(hero, classic, outfits) {
  const versions = editions[hero] ?? {};
  const currentEdition = versions.classicEdition ?? (classic.name === '界' + hero ? 'jie' : 'base');
  const skins = new Map();
  for (const edition of [currentEdition, currentEdition === 'jie' ? 'base' : 'jie']) {
    const id = editionClassicId(edition, currentEdition);
    const record = id === 'classic' ? classic : versions[edition];
    if (!record) continue;
    const portraitFallback = !record.art?.url;
    skins.set(id, {
      ...record, id, edition, skinName: classicNames[edition], rulesName: classic.name,
      fallbackClassicId: id, portraitSkinId: portraitFallback ? 'classic' : id,
      art: portraitFallback ? classic.art : record.art, portraitFallback,
    });
  }
  for (const outfit of outfits) {
    if (skins.has(outfit.id)) throw new Error('重复的皮肤：' + hero + ' / ' + outfit.id);
    const version = versions.outfitEditions?.[outfit.id];
    const edition = version?.edition;
    const classicId = editionClassicId(edition, currentEdition);
    const fallback = skins.get(classicId) ?? skins.get('classic');
    const portraitFallback = !outfit.art?.url;
    skins.set(outfit.id, {
      ...outfit, skinName: edition === 'jie' ? '界限突破·' + outfit.skinName : outfit.skinName,
      name: classic.name, rulesName: classic.name, edition, editionSource: version?.source,
      art: portraitFallback ? fallback.art : outfit.art,
      fallbackClassicId: fallback.id, portraitSkinId: portraitFallback ? fallback.portraitSkinId : outfit.id, portraitFallback,
    });
  }
  return skins;
}

for (const series of ['biaozhun', 'shenhuazailin', 'yijiangchengming', 'xinghuoliaoyuan', 'qunyinghuicui', 'xinghecuican', 'moudingtianxia', 'weizhentianxia', 'xianding']) {
  const directory = new URL('../' + series + '/', import.meta.url);
  if (!existsSync(directory)) continue;
  for (const pack of readdirSync(directory, {withFileTypes: true})) {
    if (!pack.isDirectory()) continue;
    const file = new URL(pack.name + '/pifu.json', directory);
    if (!existsSync(file)) continue;
    const records = JSON.parse(readFileSync(file, 'utf8'));
    for (const [hero, {classic, outfits}] of Object.entries(records)) {
      if (catalog.has(hero)) throw new Error('重复的武将皮肤目录：' + hero);
      catalog.set(hero, heroSkins(hero, classic, outfits));
    }
  }
}

export function hasSkin(hero, id) {
  return catalog.get(hero)?.has(id) === true;
}

export const skinOptions = Object.fromEntries(Array.from(catalog, ([hero, skins]) => [
  hero, Array.from(skins.values(), ({id, skinName, edition, portraitSkinId, portraitFallback, fallbackClassicId}) =>
    ({id, name: skinName, edition, portraitSkinId, portraitFallback, fallbackClassicId})),
]));

export function getSkin(hero, id) {
  return catalog.get(hero)?.get(id);
}

export function skinDetails(hero, skin) {
  const asset = (id, file) => '/api/skin-asset?' + new URLSearchParams({hero, skin: id, file});
  const recording = (line, id, index) => ({...line, voiceSkinId: id, audio: asset(id, String(index))});
  const lines = skin.lines.map((line, i) => line.audioSource ? recording(line, skin.id, i) : line);
  // Prefer same-edition recordings. A skill available only under the table's rules can use that edition.
  for (const id of new Set([skin.fallbackClassicId, 'classic'])) {
    if (skin.id === id) continue;
    const voicedSkills = new Set(lines.filter(line => line.audio).map(line => line.skill));
    for (const [i, line] of getSkin(hero, id).lines.entries()) {
      if (!line.audioSource || voicedSkills.has(line.skill)) continue;
      const exact = lines.findIndex(item => !item.audio && item.skill === line.skill && item.text === line.text);
      const fallback = recording(line, id, i);
      if (exact < 0) lines.push(fallback);
      else lines[exact] = fallback;
    }
  }
  const editionName = skin.edition === 'jie' ? '界' + hero : skin.edition === 'base' ? hero : null;
  return {
    id: skin.id, name: skin.name, skinName: skin.skinName, source: skin.source, officialSource: skin.officialSource,
    edition: skin.edition, editionSource: skin.editionSource, fallbackClassicId: skin.fallbackClassicId,
    editionNote: editionName && editionName !== skin.rulesName
      ? '牌局使用「' + skin.rulesName + '」的技能，此形象属于「' + editionName + '」。' : undefined,
    art: {...skin.art, skinId: skin.portraitSkinId, fallback: skin.portraitFallback, asset: asset(skin.portraitSkinId, 'portrait')},
    lines,
  };
}
