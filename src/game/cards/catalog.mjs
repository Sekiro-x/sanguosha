const catalog = {};
function register(type, entries, slot) {
  for (const [kind, value] of Object.entries(entries)) {
    const [name, range] = Array.isArray(value) ? value : [value];
    catalog[kind] = { name, type, ...(slot && { slot }), ...(range && { range }) };
  }
}
register('basic', { sha:'杀', shan:'闪', tao:'桃', jiu:'酒' });
register('trick', { juedou:'决斗', nanman:'南蛮入侵', wanjian:'万箭齐发', wugu:'五谷丰登', taoyuan:'桃园结义', wuzhong:'无中生有', guohe:'过河拆桥', shunshou:'顺手牵羊', jiedao:'借刀杀人', wuxie:'无懈可击', huogong:'火攻', tiesuo:'铁索连环' });
register('delay', { lebu:'乐不思蜀', bingliang:'兵粮寸断', shandian:'闪电' });
register('equip', { zhuge:['诸葛连弩',1], cixiong:['雌雄双股剑',2], qinggang:['青釭剑',2], qinglong:['青龙偃月刀',3], zhangba:['丈八蛇矛',3], guanshi:['贯石斧',3], fangtian:['方天画戟',4], qilin:['麒麟弓',5], hanbing:['寒冰剑',2], guding:['古锭刀',2], zhuque:['朱雀羽扇',4] }, 'weapon');
register('equip', { bagua:'八卦阵', renwang:'仁王盾', tengjia:'藤甲', baiyin:'白银狮子' }, 'armor');
register('equip', { chitu:'赤兔', dayuan:'大宛', zixing:'紫骍' }, 'offhorse');
register('equip', { jueying:'绝影', dilu:'的卢', zhuahuang:'爪黄飞电', hualiu:'骅骝' }, 'defhorse');
register('equip', { piliche:'霹雳车',dagongche:'大攻车' }, 'treasure');
catalog.dagongche.destroyOnLeaveEquip=true;
register('equip', {heroWeapon:['武将牌',1]}, 'weapon');
register('equip', {qyhunduwanbi:['混毒弯匕',1],qytianleiren:['天雷刃',4],qyshuibojian:['水波剑',2],qyhongduanqiang:['红缎枪',3],qyliecuidao:['烈淬刀',2]}, 'weapon');
for(const kind of ['qyhunduwanbi','qytianleiren','qyshuibojian','qyhongduanqiang','qyliecuidao'])catalog[kind].destroyOnDiscard=true;
const aliases = { zhugeliannu:'zhuge', zhuahuangfeidian:'zhuahuang', baiyinshizi:'baiyin', qinggangjian:'qinggang' };
for (const [alias, kind] of Object.entries(aliases)) catalog[alias] = catalog[kind];
export const cardInfo = Object.assign(kind => catalog[kind], catalog);
export const cardNames = Object.fromEntries(Object.entries(catalog).map(([key, data]) => [key, data.name]));

export const isRed = card => card?.color === 'red' || card?.suit === 'heart' || card?.suit === 'diamond';

export const isBlack = card => card?.color === 'black' || card?.suit === 'spade' || card?.suit === 'club';

export const suitNames = {spade:'黑桃', heart:'红桃', diamond:'方块', club:'梅花'};

export const key = card => aliases[card?.kind] || card?.kind;

export const equipmentSlot = card => card.slotOverride ?? cardInfo[card.kind]?.slot;
