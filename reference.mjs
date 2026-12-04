// The reference page reads the same physical card lists used by the game.
// Omit instance IDs and never inspect a live room's shuffled deck.
import { createDeck } from './decks.mjs';
import { cardInfo } from './cards.mjs';
import { HEROES, generalName } from './heroes.mjs';

// These two classic skills also have individual BWIKI entries.
const skillPages = {小乔:'天香', 曹丕:'放逐'};
let guide;
export function referenceGuide() {
  if (guide) return guide;
  const decks = {};
  for (const mode of ['identity','landlord','duel']) {
    const deck = createDeck(mode);
    const groups = new Map();
    for (const card of deck) {
      const info = cardInfo(card.kind);
      if (!info) throw new Error('未定义游戏牌：' + card.kind);
      const name = (card.nature === 'fire' ? '火' : card.nature === 'thunder' ? '雷' : '') + info.name;
      if (!groups.has(name)) groups.set(name, {name, type:info.type, faces:[]});
      groups.get(name).faces.push({suit:card.suit,rank:card.rank});
    }
    decks[mode] = {total:deck.length, cards:[...groups.values()]};
  }
  const heroes = Object.entries(HEROES).map(([name, data]) => ({
    name:generalName(name), portrait:name, edition:data.displayName?'界限突破':'经典版本', series:data.series, pack:data.pack, kingdom:data.kingdom, hp:data.hp, startHp:data.startHp ?? data.hp,
    source:'https://wiki.biligame.com/sgs/' + encodeURIComponent(data.wikiPage || generalName(name)) + (data.displayName ? '#界限突破版本' : '#经典版本'),
    skillPage:data.displayName ? undefined : skillPages[name],
    skills:Object.values(data.skills),
  }));
  guide = {decks, heroes};
  return guide;
}
