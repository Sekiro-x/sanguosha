import { HEROES, generalName } from './roster.mjs';

// These two classic skills also have individual BWIKI entries.
const skillPages = {小乔:'天香', 曹丕:'放逐'};

export function heroGuide() {
  return Object.entries(HEROES).map(([name, data]) => {
    const jie=data.displayName==='界'+name;
    return {
    name:generalName(name), portrait:name, edition:jie?'界限突破':'经典版本', series:data.series, pack:data.pack, kingdom:data.kingdom, hp:data.hp, startHp:data.startHp ?? data.hp,
    source:data.source||'https://wiki.biligame.com/sgs/' + encodeURIComponent(data.wikiPage || name) + (jie ? '#界限突破版本' : '#经典版本'),
    skillPage:jie ? undefined : skillPages[name],
    skills:Object.values(data.skills),
  };});
}
