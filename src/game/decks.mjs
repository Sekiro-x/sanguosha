import { randomUUID } from 'node:crypto';

// Each row is one rank (A through K). Repeated names are separate physical cards.
const militaryDeck = {
  spade: [
    'juedou shandian guding',
    'cixiong bagua hanbing tengjia',
    'shunshou guohe jiu',
    'shunshou guohe thunderSha',
    'jueying qinglong thunderSha',
    'qinggang lebu thunderSha',
    'sha nanman thunderSha',
    'sha sha thunderSha',
    'sha sha jiu',
    'sha sha bingliang',
    'shunshou wuxie tiesuo',
    'zhangba guohe tiesuo',
    'nanman dayuan wuxie',
  ],
  club: [
    'zhuge juedou baiyin',
    'sha bagua renwang tengjia',
    'sha guohe jiu',
    'sha guohe bingliang',
    'dilu sha thunderSha',
    'sha lebu thunderSha',
    'sha nanman thunderSha',
    'sha sha thunderSha',
    'sha sha jiu',
    'sha sha tiesuo',
    'sha sha tiesuo',
    'jiedao wuxie tiesuo',
    'jiedao wuxie tiesuo',
  ],
  heart: [
    'taoyuan wanjian wuxie',
    'shan shan huogong',
    'tao wugu huogong',
    'tao wugu fireSha',
    'chitu qilin tao',
    'tao lebu tao',
    'tao wuzhong fireSha',
    'tao wuzhong shan',
    'tao wuzhong shan',
    'sha sha fireSha',
    'sha wuzhong shan',
    'tao guohe shandian shan',
    'shan zhuahuang wuxie',
  ],
  diamond: [
    'zhuge juedou zhuque',
    'shan shan tao',
    'shan shunshou tao',
    'shan shunshou fireSha',
    'shan guanshi fireSha',
    'sha shan shan',
    'sha shan shan',
    'sha shan shan',
    'sha shan jiu',
    'sha shan shan',
    'shan shan shan',
    'tao fangtian wuxie huogong',
    'sha zixing hualiu',
  ],
};

// The duel deck keeps all three ♦5 cards and removes one card at every other suit/rank.
const duelCuts = {
  spade:   ['shandian', 'tengjia', 'shunshou', 'guohe', 'jueying', 'lebu', 'nanman', 'sha', 'sha', 'sha', 'tiesuo', 'tiesuo', 'dayuan'],
  club:    ['zhuge', 'bagua', 'sha', 'bingliang', 'sha', 'sha', 'nanman', 'sha', 'sha', 'sha', 'sha', 'jiedao', 'tiesuo'],
  heart:   ['taoyuan', 'shan', 'wugu', 'wugu', 'chitu', 'tao', 'fireSha', 'wuzhong', 'tao', 'sha', 'shan', 'shandian', 'zhuahuang'],
  diamond: ['juedou', 'shan', 'tao', 'shan', null, 'shan', 'shan', 'shan', 'jiu', 'shan', 'shan', 'fangtian', 'hualiu'],
};

function physicalCard(face, suit, rank) {
  if (face === 'fireSha' || face === 'thunderSha') {
    return { id: randomUUID(), kind: 'sha', rank, suit, nature: face === 'fireSha' ? 'fire' : 'thunder' };
  }
  return { id: randomUUID(), kind: face, rank, suit };
}

export function createDeck(mode = 'identity') {
  if (!['identity', 'landlord', 'duel'].includes(mode)) {
    throw new Error('未知牌堆模式。');
  }

  const deck = [];
  for (const [suit, ranks] of Object.entries(militaryDeck)) {
    for (const [index, faces] of ranks.entries()) {
      const cards = faces.split(' ');
      const excludedFace = mode === 'duel' ? duelCuts[suit][index] : null;
      if (excludedFace !== null) {
        const cut = cards.indexOf(excludedFace);
        if (cut === -1) throw new Error('1V1 牌堆移除清单与军争牌表不一致。');
        cards.splice(cut, 1);
      }
      for (const face of cards) {
        deck.push(physicalCard(face, suit, index + 1));
      }
    }
  }
  return deck;
}
