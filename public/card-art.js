const wiki = 'https://wiki.biligame.com/sgs/';
const clientCards = 'https://web.sanguosha.com/10/pc/res/assets/cards/normal/card.png';

// Full faces include the printed title. Standalone illustrations need a caption.
const groups = {
  基本牌: [
    ['sha', '杀', 'face'],
    ['firesha', '火杀', 'face'],
    ['thundersha', '雷杀', 'face'],
    ['shan', '闪', 'face'],
    ['tao', '桃', 'face'],
    ['jiu', '酒', 'face', clientCards],
  ],
  普通锦囊: [
    ['juedou', '决斗', 'face'],
    ['nanman', '南蛮入侵', 'face'],
    ['wanjian', '万箭齐发', 'face'],
    ['wugu', '五谷丰登', 'face'],
    ['taoyuan', '桃园结义', 'face', clientCards],
    ['wuzhong', '无中生有', 'face'],
    ['guohe', '过河拆桥', 'face'],
    ['shunshou', '顺手牵羊', 'face'],
    ['jiedao', '借刀杀人', 'face'],
    ['wuxie', '无懈可击', 'face'],
    ['huogong', '火攻', 'face'],
    ['tiesuo', '铁索连环', 'face'],
  ],
  延时锦囊: [
    ['lebu', '乐不思蜀', 'face'],
    ['bingliang', '兵粮寸断', 'face'],
    ['shandian', '闪电', 'face', clientCards],
  ],
  武器: [
    ['zhuge', '诸葛连弩', 'illustration'],
    ['cixiong', '雌雄双股剑', 'illustration'],
    ['qinggang', '青釭剑', 'illustration'],
    ['qinglong', '青龙偃月刀', 'illustration'],
    ['zhangba', '丈八蛇矛', 'illustration'],
    ['guanshi', '贯石斧', 'illustration'],
    ['fangtian', '方天画戟', 'illustration'],
    ['qilin', '麒麟弓', 'illustration'],
    ['hanbing', '寒冰剑', 'illustration'],
    ['guding', '古锭刀', 'illustration'],
    ['zhuque', '朱雀羽扇', 'illustration', 'https://wiki.biligame.com/sgs/index.php?curid=6500'],
    ['qyhunduwanbi','混毒弯匕','face',clientCards],
    ['qytianleiren','天雷刃','face',clientCards],
    ['qyshuibojian','水波剑','face',clientCards],
    ['qyhongduanqiang','红缎枪','face',clientCards],
    ['qyliecuidao','烈淬刀','face',clientCards],
  ],
  防具: [
    ['bagua', '八卦阵', 'illustration'],
    ['renwang', '仁王盾', 'illustration'],
    ['tengjia', '藤甲', 'illustration'],
    ['baiyin', '白银狮子', 'illustration'],
  ],
  进攻坐骑: [
    ['chitu', '赤兔', 'face', clientCards],
    ['dayuan', '大宛', 'face', clientCards],
    ['zixing', '紫骍', 'face', clientCards],
  ],
  防御坐骑: [
    ['jueying', '绝影', 'face', clientCards],
    ['dilu', '的卢', 'face', clientCards],
    ['zhuahuang', '爪黄飞电', 'face', clientCards],
    ['hualiu', '骅骝', 'face', clientCards],
  ],
  宝物: [
    ['piliche','霹雳车','illustration',wiki + encodeURIComponent('霹雳车')],
    ['dagongche','大攻车','illustration',wiki + encodeURIComponent('大攻车')],
  ],
};

const entries = Object.entries(groups).flatMap(([type,cards]) => cards.map(([key,name,format,source]) =>
  [key,{name,type,format,source:source ?? wiki + encodeURIComponent('文件:' + name + '.png')}]));
export const CARD_ART = Object.fromEntries(entries);
const byName = new Map(entries.map(([key,{name}]) => [name,key]));
const faceOrder = new Map(entries.map(([key],index) => [key,index]));

const aliases = {
  zhugeliannu: 'zhuge', zhuahuangfeidian: 'zhuahuang', baiyinshizi: 'baiyin', qinggangjian: 'qinggang',
  fireSha: 'firesha', thunderSha: 'thundersha',
};

export function cardArtKey(card) {
  if (!card) return null;
  if (!card.kind) return byName.get(card.name) ?? null;
  let key = Object.hasOwn(aliases, card.kind) ? aliases[card.kind] : card.kind;
  if (key === 'sha') {
    if (card.nature === 'fire') key = 'firesha';
    else if (card.nature === 'thunder') key = 'thundersha';
  }
  return Object.hasOwn(CARD_ART, key) ? key : null;
}

// Use the same face order in the hand and deck guide. Equal faces keep their draw order.
export function compareCardFaces(a, b) {
  const left = faceOrder.get(cardArtKey(a)), right = faceOrder.get(cardArtKey(b));
  if (left == null && right == null) {
    return (a.name || a.kind || '').localeCompare(b.name || b.kind || '', 'zh-CN');
  }
  return (left ?? faceOrder.size) - (right ?? faceOrder.size);
}
