// The reference page reads the same physical card lists used by the game.
// Omit instance IDs and never inspect a live room's shuffled deck.
import { createDeck } from './decks.mjs';
import { cardInfo } from './cards/index.mjs';
import { heroGuide } from '../../wujiang/guide.mjs';
import { identityRoles } from './modes.mjs';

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
  guide = {decks, identityRoles, heroes:heroGuide()};
  return guide;
}
