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

function physicalCard(face, suit, rank) {
  if (face === 'fireSha' || face === 'thunderSha') {
    return { id: randomUUID(), kind: 'sha', rank, suit, nature: face === 'fireSha' ? 'fire' : 'thunder' };
  }
  return { id: randomUUID(), kind: face, rank, suit };
}

export function createDeck(mode = 'identity') {
  if (mode !== 'identity') {
    throw new Error('未知牌堆模式。');
  }

  const deck = [];
  for (const [suit, ranks] of Object.entries(militaryDeck)) {
    for (const [index, faces] of ranks.entries()) {
      const cards = faces.split(' ');
      for (const face of cards) {
        deck.push(physicalCard(face, suit, index + 1));
      }
    }
  }
  return deck;
}
