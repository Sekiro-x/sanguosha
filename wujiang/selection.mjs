import { HEROES } from './roster.mjs';
import { identitySizes, nonLordChoices } from '../src/game/identity.mjs';

const seriesDefinitions = [
  ['biaozhun','标准'], ['shenhuazailin','神话再临'], ['yijiangchengming','一将成名'],
  ['xinghuoliaoyuan','星火燎原'], ['qunyinghuicui','群英荟萃'], ['xinghecuican','星河璀璨'],
  ['moudingtianxia','谋定天下'], ['weizhentianxia','威震天下'], ['xianding','限定'],
];
const originalPacks = {
  '标准-贤君明主':'biaozhun/xianjunmingzhu', '标准-灵心慧性':'biaozhun/lingxinhuixing',
  '标准-勇冠三军':'biaozhun/yongguansanjun', '标准-国色天香':'biaozhun/guosetianxiang',
  '标准-蜀汉虎将':'biaozhun/shuhanhujiang',
  '神话再临-风包':'shenhuazailin/feng', '神话再临-火包':'shenhuazailin/huo',
  '神话再临-林包':'shenhuazailin/lin', '神话再临-山包':'shenhuazailin/shan',
  '神话再临-阴包':'shenhuazailin/yin', '神话再临-雷包':'shenhuazailin/lei',
  ...Object.fromEntries([2011,2012,2013,2014,2015].map(year=>['一将成名-'+year,'yijiangchengming/'+year])),
  ...Object.fromEntries([['天府','tianfu'],['天梁','tianliang'],['天机','tianji'],['天同','tiantong'],['天相','tianxiang'],['七杀','qisha']]
    .map(([name,id])=>['星火燎原-'+name,'xinghuoliaoyuan/'+id])),
};

const packs = new Map();
const heroPack = new Map();
for (const [name, hero] of Object.entries(HEROES)) {
  const id = hero.directory || originalPacks[hero.pack];
  const series = seriesDefinitions.find(([key])=>id?.startsWith(key+'/'));
  if (!id || !series) throw new Error('武将缺少可选择的拓展包：'+name);
  if (!packs.has(id)) {
    const separator=hero.pack.indexOf('-');
    packs.set(id,{id,name:separator<0?hero.pack:hero.pack.slice(separator+1),fullName:hero.pack,series:series[0],count:0});
  }
  const pack = packs.get(id);
  if (pack.fullName !== hero.pack) throw new Error('武将包编号对应了不同包：'+id);
  pack.count++;
  heroPack.set(name,id);
}
const originalOrder=Object.values(originalPacks);
const packOrder=[...packs.keys()].sort((a,b)=>{
  const sa=seriesDefinitions.findIndex(([id])=>a.startsWith(id+'/'));
  const sb=seriesDefinitions.findIndex(([id])=>b.startsWith(id+'/'));
  if(sa!==sb)return sa-sb;
  const ai=originalOrder.indexOf(a),bi=originalOrder.indexOf(b);
  if(ai>=0||bi>=0)return (ai<0?Infinity:ai)-(bi<0?Infinity:bi);
  return a.localeCompare(b,'en');
});

export const DEFAULT_HERO_PACKS = Object.freeze(packOrder.filter(id=>
  id.startsWith('biaozhun/') || id.startsWith('shenhuazailin/') || /^yijiangchengming\/201[1-5]$/.test(id)
));
const minimumHeroes = {
  identity:Object.fromEntries(identitySizes.map(count=>[count,1+nonLordChoices*(count-1)])),
  landlord:{3:11},
  duel:{2:6},
};

export function heroPackCatalog() {
  return {
    series:seriesDefinitions.map(([id,name])=>({id,name,packs:packOrder.filter(key=>packs.get(key).series===id)
      .map(key=>{const {series,...pack}=packs.get(key);return {...pack};})})).filter(series=>series.packs.length),
    defaultPacks:[...DEFAULT_HERO_PACKS],
    minimumHeroes:Object.fromEntries(Object.entries(minimumHeroes).map(([mode,counts])=>[mode,{...counts}])),
  };
}

export function normalizeHeroPacks(value) {
  if (value === undefined) return [...DEFAULT_HERO_PACKS];
  if (!Array.isArray(value) || !value.length || value.some(id=>typeof id!=='string'||!packs.has(id))) {
    throw new Error('请至少选择一个有效的武将拓展包');
  }
  const chosen = new Set(value);
  return packOrder.filter(id=>chosen.has(id));
}

export function heroIdsForPacks(value) {
  const chosen = new Set(normalizeHeroPacks(value));
  // Keep all definitions available to skill effects; only the draft is restricted.
  return Object.keys(HEROES).filter(name=>chosen.has(heroPack.get(name)));
}

export function heroPackNames(value) {
  return normalizeHeroPacks(value).map(id=>packs.get(id).fullName);
}

export function heroPackSettings(mode,capacity,value) {
  const heroPacks = normalizeHeroPacks(value);
  const heroCount = heroIdsForPacks(heroPacks).length;
  const required = minimumHeroes[mode]?.[capacity];
  if (!required) throw new Error('模式与人数不匹配');
  if (heroCount < required) {
    const label={duel:'1V1',landlord:'斗地主',identity:'身份场'}[mode];
    throw new Error(capacity+'人'+label+'至少需要'+required+'名候选武将，当前所选拓展包仅有'+heroCount+'名');
  }
  return {heroPacks,heroCount};
}
