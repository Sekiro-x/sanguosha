export const suits = {
  spade: { name: '黑桃', mark: '♠' },
  heart: { name: '红桃', mark: '♥', red: true },
  club: { name: '梅花', mark: '♣' },
  diamond: { name: '方块', mark: '♦', red: true },
};
export const suitMarks = Object.fromEntries(Object.entries(suits).map(([key, suit]) => [key, suit.mark]));
export const ranks = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
export const equipmentSlots = {weapon:'武器', armor:'防具', defhorse:'防御马', offhorse:'进攻马', treasure:'宝物'};
