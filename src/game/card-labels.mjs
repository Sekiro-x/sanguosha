import * as cards from './cards/index.mjs';

export function cardName(card) {
  if(card.weaponName)return card.weaponName;
  if (card.kind === 'sha' && card.nature === 'fire') return '火杀';
  if (card.kind === 'sha' && card.nature === 'thunder') return '雷杀';
  return cards.cardNames[card.kind] || card.name || card.kind;
}

export function visibleCard(card) {
  return {id:card.id, kind:card.kind, name:cardName(card), rank:card.rank, suit:card.suit, nature:card.nature};
}

export function visibleEquipment(card) {
  const slot=cards.equipmentSlot(card), range=card.range??cards.cardInfo(card.kind)?.range;
  return {...visibleCard(card),slot,...(slot === 'weapon' && {range}),...(card.weaponHero&&{weaponHero:card.weaponHero})};
}
