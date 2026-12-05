import { HEROES, generalName } from './roster.mjs';

// These two classic skills also have individual BWIKI entries.
const skillPages = {小乔:'天香', 曹丕:'放逐'};

export function heroGuide() {
  return Object.entries(HEROES).map(([name, data]) => ({
    name:generalName(name), portrait:name, edition:data.displayName?'界限突破':'经典版本', series:data.series, pack:data.pack, kingdom:data.kingdom, hp:data.hp, startHp:data.startHp ?? data.hp,
    source:'https://wiki.biligame.com/sgs/' + encodeURIComponent(data.wikiPage || generalName(name)) + (data.displayName ? '#界限突破版本' : '#经典版本'),
    skillPage:data.displayName ? undefined : skillPages[name],
    skills:Object.values(data.skills),
  }));
}
