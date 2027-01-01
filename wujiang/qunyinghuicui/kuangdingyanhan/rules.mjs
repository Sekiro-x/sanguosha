import { cardInfo, damage, isRed, playable, useCard } from '../../../src/game/cards/index.mjs';
import { active, ask, category, discard, field, give, inRange, many, manySeats, others, own, owners, perTurn, pick, rank, seat, show, virtual, zone } from '../../yijiangchengming/shared.mjs';

const evenSuits = (c, s) => new Set(c.p(s).hand.map(k => c.cardFace(s, k).suit).filter(Boolean)).size % 2 === 0;
const exempt = (c, s) => {
  const mark = c.p(s).marks.qyFangzhengExempt;
  return mark?.serial === (c.g.turnSerial || 0) ? mark.ids : [];
};

function* arrange(c, s) {
  if (!evenSuits(c, s) || !(yield* ask(c, s, '方整 · 观看并排列牌堆顶四张牌？'))) return;
  c.voice(s, 'qyFangzheng');
  const cards = Array.from({ length: Math.min(4, c.g.deck.length + c.g.discard.length) }, () => c.takeTop());
  const top = [], bottom = [];
  while (cards.length) {
    const card = yield* pick(c, s, cards, '方整 · 选择下一张牌（同组先选者更靠近牌堆顶）');
    cards.splice(cards.indexOf(card), 1);
    const place = yield* c.choose(s, '方整 · ' + c.label(card) + '放在哪里？', [
      { value: 'top', label: '牌堆顶' }, { value: 'bottom', label: '牌堆底' },
    ]);
    (place === 'top' ? top : bottom).push(card);
  }
  c.g.deck.push(...top.reverse());
  c.g.deck.unshift(...bottom.reverse());
  c.log(c.name(s) + '发动方整，将' + top.length + '张牌置顶、' + bottom.length + '张牌置底。');
}

function* aid(c, s, d) {
  const count = d.handCountBefore;
  const p = c.p(s), used = p.turnMarks.qyFangzhengNumbers || [];
  if (!Number.isInteger(count) || count % 2 || used.includes(count)) return;
  const targets = yield* manySeats(c, s, c.alive(), '方整 · 可令至多两名角色各摸两张牌', 2);
  if (!targets.length) return;
  (p.turnMarks.qyFangzhengNumbers ??= []).push(count);
  c.voice(s, 'qyFangzheng');
  for (const target of c.order(c.g.turn).filter(t => targets.includes(t))) {
    if (!c.p(target).alive) continue;
    const ids = exempt(c, target);
    const drawn = c.draw(target, 2);
    c.p(target).marks.qyFangzhengExempt = { serial: c.g.turnSerial || 0, ids: [...ids, ...drawn.map(k => k.id)] };
    yield* c.flush();
  }
}

function* extremes(c, s) {
  if (!evenSuits(c, s) || !c.g.discard.length) return;
  const minimum = Math.min(...c.g.discard.map(rank)), maximum = Math.max(...c.g.discard.map(rank));
  const high = c.g.discard.filter(k => rank(k) === maximum);
  const first = high[c.random(high.length)];
  const low = c.g.discard.filter(k => k !== first && rank(k) === minimum);
  const cards = [first, ...(low.length ? [low[c.random(low.length)]] : [])];
  c.voice(s, 'qyFangzheng');
  give(c, s, s, cards);
  yield* c.flush();
}

const reflectionOptions = source => ({ target: source, healTarget: source, singleTarget: true, noLimit: true, noRecast: true });
const reflect = (card, material) => virtual(card.kind, [material], card.nature);

function* retaliate(c, owner, source, original) {
  const p = c.p(owner), opts = reflectionOptions(source);
  if (p.hand.length < p.hp || !p.hand.length || !c.p(source).alive) return;
  const candidates = p.hand.filter(k => playable(c, owner, reflect(original, k), opts));
  const material = yield* pick(c, owner, candidates, '举阵 · 可将一张手牌当【' + (cardInfo(original.kind)?.name || original.kind) + '】对' + c.name(source) + '使用', true);
  if (!material) return;
  const card = reflect(original, material), before = c.p(source).hp;
  card.qyJuzhenTarget = source;
  yield* useCard(c, owner, card, {
    ...opts,
    confirmUse: function* () {
      c.voice(owner, 'qyJuzhen');
      c.remove(material);
      return true;
    },
  });
  if (p.alive && (card.qyJuzhenHpChanged || c.p(source).hp !== before)) yield* c.recover(owner);
}

export function* heroHook(c, event, s, d = {}) {
  yield* additionalHook(c, event, s, d);
  if (event === 'enterPlayPhase') delete c.p(s).turnMarks.qyFangzhengNumbers;
  if (event === 'preparePhase' && c.has(s, 'qyFangzheng')) yield* arrange(c, s);
  if (event === 'useCard' && c.g.inPlay && c.g.turn === s && c.has(s, 'qyFangzheng')) yield* aid(c, s, d);
  if (event === 'endPhase' && c.has(s, 'qyFangzheng')) yield* extremes(c, s);
  if (event === 'discardPhase') for (const id of exempt(c, s)) d.exemptHandIds.add(id);
  if (event === 'turnFinished') for (const p of c.g.players) delete p.marks.qyFangzhengExempt;
  if (event === 'damageLanded' && d.card?.qyJuzhenTarget === s) d.card.qyJuzhenHpChanged = true;
  if (event === 'cardFinished' && d.card && ['basic', 'trick'].includes(cardInfo(d.card.kind)?.type)) {
    for (const owner of owners(c, 'qyJuzhen')) {
      if (owner !== s && c.g.turn !== owner && d.targets?.includes(owner)) yield* retaliate(c, owner, s, d.card);
    }
  }
}

export function publicState(g, p) {
  const mark = p.marks?.qyFangzhengExempt;
  const count = mark?.serial === (g.turnSerial || 0) ? p.hand.filter(k => mark.ids.includes(k.id)).length : 0;
  return { marks: count ? ['方整 · ' + count + '张牌不计手牌上限'] : [] };
}

const face = (c,s,k) => c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const suits = (c,s) => c.p(s).hand.map(k=>face(c,s,k).suit);
const costCards = (c,s) => own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const round = (c,s) => { const p=c.p(s); if(p.marks.kyRound?.number!==(c.g.round||1))p.marks.kyRound={number:c.g.round||1};return p.marks.kyRound; };
const materials = k => k.subcards || (k.id?[k]:[]);
const ordinary = Object.keys(cardInfo).filter(k=>cardInfo(k)?.type==='trick'&&k!=='wuxie');
const ready = (c,s,id) => c.has(s,id)&&!c.p(s).turnMarks[id];
const lostHp = p => p.maxHp-p.hp;
const usedNames = (c,s) => perTurn(c,s).kyNames??=[];
const recast = (c,s,cards) => {for(const k of cards){c.remove(k,s);c.discard(k);}c.draw(s,cards.length);};

export function activeSkills(c,s){
  const p=c.p(s),out=[];
  if(c.has(s,'kyKanji')&&(p.turnMarks.kyKanji||0)<2&&p.hand.length)out.push(active('kyKanji','勘集'));
  if(c.has(s,'kyMuzhen')&&others(c,s).length)for(const type of ['basic','trick','equip'])if(!p.turnMarks.kyMuzhen?.includes(type)&&own(p).some(k=>category(face(c,s,k))===type))out.push(active('kyMuzhen/'+type,'睦阵 · '+({basic:'基本牌',trick:'锦囊牌',equip:'装备牌'})[type]));
  if(ready(c,s,'kyChiying'))out.push(active('kyChiying','驰应'));
  if(c.has(s,'kyQuanjian'))for(const type of ['damage','hand'])if(!p.turnMarks['kyQuanjian'+type]&&others(c,s).some(t=>type==='hand'||others(c,t).some(v=>inRange(c,t,v))))out.push(active('kyQuanjian/'+type,'劝谏 · '+(type==='hand'?'调整手牌':'令其造成伤害')));
  if(c.has(s,'kyXingbang')&&(p.turnMarks.kyXingbang||0)<(p.turnMarks.kyFanhuo?3:1)&&others(c,s).length)out.push(active('kyXingbang','兴邦'));
  if(c.has(s,'kyFanhuo')&&!p.marks.kyFanhuo)out.push(active('kyFanhuo','泛祸'));
  if(c.has(s,'kyGengdu')&&p.turnMarks.kyGengdu?.color==='red'&&p.turnMarks.kyGengdu.left>0)for(const kind of ordinary)if(!usedNames(c,s).includes(kind)&&own(p).some(k=>isRed(face(c,s,k))&&playable(c,s,virtual(kind,[face(c,s,k)]))))out.push(active('kyGengdu/'+kind,'耕读 · '+cardInfo(kind).name));
  return out;
}

export function* useSkill(c,s,id){
  if(!activeSkills(c,s).some(k=>k.value==='skill:'+id))return false;
  const p=c.p(s),[key,arg]=id.split('/');
  if(key==='kyGengdu'){
    const material=yield* pick(c,s,own(p).filter(k=>isRed(face(c,s,k))&&playable(c,s,virtual(arg,[face(c,s,k)]))),'耕读 · 选择转化的红色牌');
    yield* useCard(c,s,virtual(arg,[face(c,s,material)]),{cancellable:true,conversionSkill:key,confirmUse:function*(){p.turnMarks.kyGengdu.left--;c.remove(material);return true;}});return true;
  }
  c.voice(s,key);
  if(key==='kyKanji'){
    p.turnMarks.kyKanji=(p.turnMarks.kyKanji||0)+1;show(c,s,p.hand.map(k=>face(c,s,k)));
    if(new Set(suits(c,s)).size===p.hand.length){c.draw(s,2);yield* c.flush();if(new Set(suits(c,s)).size===4)p.turnMarks.kyKanjiSkip=true;}
  }else if(key==='kyMuzhen')yield* muzhen(c,s,arg);
  else if(key==='kyChiying'){p.turnMarks.kyChiying=true;yield* chiying(c,s);}
  else if(key==='kyQuanjian'){p.turnMarks['kyQuanjian'+arg]=true;yield* quanjian(c,s,arg);}
  else if(key==='kyXingbang'){p.turnMarks.kyXingbang=(p.turnMarks.kyXingbang||0)+1;yield* xingbang(c,s);}
  else if(key==='kyFanhuo'){p.marks.kyFanhuo=true;p.turnMarks.kyFanhuo=true;}
  yield* c.flush();return true;
}

function* muzhen(c,s,type){
  const p=c.p(s),pool=own(p).filter(k=>category(face(c,s,k))===type),cards=yield* many(c,s,pool,'睦阵 · 交出至多三张同类型的牌',1,Math.min(3,pool.length));
  const t=yield* seat(c,s,others(c,s),'睦阵 · 选择接收者');(p.turnMarks.kyMuzhen??=[]).push(type);give(c,s,t,cards);yield* c.flush();if(!c.p(t).alive)return;
  const n=cards.length,options=[{value:'discard',label:'令其弃置其他类型的牌'},{value:'top',label:'展示牌堆顶牌并按类型分配'}];
  if(c.p(t).equip.length+c.p(t).judges.length>=n)options.splice(1,0,{value:'field',label:'获得其场上'+n+'张牌'});
  const choice=yield* c.choose(s,'睦阵 · 选择效果',options);
  if(choice==='discard'){
    const pool=costCards(c,t).filter(k=>category(face(c,t,k))!==type),count=Math.min(n,pool.length);
    discard(c,yield* many(c,t,pool,'睦阵 · 弃置其他类型的牌',count,count),t);if(pool.length<n)show(c,t,c.p(t).hand.map(k=>face(c,t,k)));
  }else if(choice==='field'){
    const taken=yield* many(c,s,[...c.p(t).equip,...c.p(t).judges],'睦阵 · 获得场上的牌',n,n);give(c,t,s,taken,s);
  }else{
    const top=Array.from({length:Math.min(n,c.g.deck.length+c.g.discard.length)},()=>c.takeTop());show(c,t,top);give(c,t,t,top.filter(k=>category(k)===type));give(c,s,s,top.filter(k=>category(k)!==type));
  }
  yield* c.flush();
}

function* chiying(c,s){
  const t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hp<=c.p(s).hp),'驰应 · 选择体力不大于你的角色');
  const targets=yield* manySeats(c,t,others(c,t).filter(v=>inRange(c,t,v)&&field(c,t,v).length),'驰应 · 弃置范围内任意其他角色的牌',c.alive().length),taken=[];
  for(const v of c.order(c.g.turn).filter(v=>targets.includes(v))){const k=yield* zone(c,t,v,'驰应 · 弃置一张牌');if(k){c.discard(k,t);taken.push(k);}yield* c.flush();}
  if(t!==s)give(c,t,t,taken.filter(k=>category(k)==='basic'&&c.g.discard.some(v=>v.id===k.id)));yield* c.flush();
}

function* quanjian(c,s,type){
  const t=yield* seat(c,s,others(c,s).filter(t=>type==='hand'||others(c,t).some(v=>inRange(c,t,v))),'劝谏 · 选择接受劝谏的角色');
  const victim=type==='damage'?yield* seat(c,s,others(c,t).filter(v=>inRange(c,t,v)),'劝谏 · 指定其造成伤害的目标'):null;
  if(!(yield* ask(c,t,type==='damage'?'劝谏 · 对指定角色造成1点伤害？拒绝则本回合下次受到伤害+1':'劝谏 · 调整手牌至上限，本回合不能使用手牌？拒绝则下次受到伤害+1'))){perTurn(c,t).kyQuanjianHarm=(perTurn(c,t).kyQuanjianHarm||0)+1;return;}
  if(type==='damage')yield* damage(c,t,victim);
  else{
    const limit=Math.max(0,c.handLimit(t));
    if(c.p(t).hand.length<limit)c.draw(t,Math.max(0,Math.min(5,limit)-c.p(t).hand.length));
    else{const pool=c.p(t).hand.filter(k=>c.canDiscard(t,t,k)),n=Math.min(pool.length,c.p(t).hand.length-limit);discard(c,yield* many(c,t,pool,'劝谏 · 弃置至手牌上限',n,n),t);}
    perTurn(c,t).kyQuanjianBan=true;yield* c.flush();
  }
}

function* xingbang(c,s){
  c.draw(s,1);yield* c.flush();if(!own(c.p(s)).length)return;
  const t=yield* seat(c,s,others(c,s),'兴邦 · 交给一名其他角色一张牌'),k=yield* pick(c,s,own(c.p(s)),'兴邦 · 选择交出的牌');give(c,s,t,[k]);yield* c.flush();
  for(let i=0;i<3&&c.p(s).alive&&c.p(t).alive&&c.p(t).hand.length;i++){
    const got=yield* zone(c,s,t,'兴邦 · 获得其一张手牌',{gain:true,equip:false});give(c,t,s,[got],s);yield* c.flush();
    if(got.id===k.id){const attack=virtual('sha'),opts={target:t,singleTarget:true,noLimit:true};if(playable(c,s,attack,opts))yield* useCard(c,s,attack,opts);break;}
  }
}

function* xuewei(c,s){
  const t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hp<=c.p(s).hp),'血卫 · 可保护一名体力不大于你的角色',true);if(t==null)return;c.voice(s,'kyXuewei');c.p(s).marks.kyXuewei=t;
}
function* yuguan(c,s){
  const p=c.p(s);if(!c.alive().every(t=>lostHp(p)>=lostHp(c.p(t)))||!(yield* ask(c,s,'御关 · 减1点体力上限，令受援角色补满手牌？')))return;
  c.voice(s,'kyYuguan');yield* c.loseMaxHp(s);if(!p.alive)return;const n=Math.min(c.alive().length,Math.max(0,lostHp(p)));
  const targets=yield* manySeats(c,s,c.alive(),'御关 · 选择'+n+'名角色',n,n);for(const t of c.order(c.g.turn).filter(t=>targets.includes(t))){c.draw(t,Math.max(0,c.p(t).maxHp-c.p(t).hand.length));yield* c.flush();}
}
function* guying(c,s){
  const p=c.p(s),old=p.marks.kyGuying;if(old&&!old.triggered)p.marks.kyGuyingBonus=(p.marks.kyGuyingBonus||0)+1;delete p.marks.kyGuying;
  const targets=yield* manySeats(c,s,c.alive(),'固营 · 可选择受伤后获得支援的角色',Math.min(c.alive().length,1+(p.marks.kyGuyingBonus||0)));
  if(targets.length){c.voice(s,'kyGuying');p.marks.kyGuying={targets,triggered:false};delete p.marks.kyGuyingBonus;}
}
function* qianzheng(c,source,d){
  if(d.card.kind!=='sha'&&cardInfo(d.card.kind)?.type!=='trick'||d.card.kind==='wuxie')return;
  for(const owner of owners(c,'kyQianzheng')){
    if(owner===source||!d.targets.includes(owner)||(perTurn(c,owner).kyQianzheng||0)>=2||own(c.p(owner)).length<2||!(yield* ask(c,owner,'愆正 · 重铸两张牌？')))continue;
    const cards=yield* many(c,owner,own(c.p(owner)),'愆正 · 选择重铸的两张牌',2,2),different=cards.every(k=>category(face(c,owner,k))!==category(d.card));
    perTurn(c,owner).kyQianzheng=(perTurn(c,owner).kyQianzheng||0)+1;c.voice(owner,'kyQianzheng');recast(c,owner,cards);if(different)(d.card.kyQianzhengOwners??=[]).push(owner);yield* c.flush();
  }
}
function* dingcuo(c,s){
  if(perTurn(c,s).kyDingcuo||!(yield* ask(c,s,'定措 · 摸两张牌，颜色不同则弃置一张手牌？')))return;
  perTurn(c,s).kyDingcuo=true;c.voice(s,'kyDingcuo');const cards=c.draw(s,2);yield* c.flush();
  if(cards.length===2&&isRed(cards[0])!==isRed(cards[1])){const k=yield* pick(c,s,c.p(s).hand.filter(k=>c.canDiscard(s,s,k)),'定措 · 弃置一张手牌');if(k)c.discard(k,s);yield* c.flush();}
}
function* juanxia(c,s){
  const t=yield* seat(c,s,others(c,s),'狷狭 · 可选择一名其他角色作为锦囊目标',true);if(t==null)return;
  const used=[],opts={target:t,singleTarget:true,noLimit:true,noRecast:true};
  while(used.length<3&&c.p(s).alive&&c.p(t).alive){
    const available=ordinary.filter(k=>k!=='jiedao'&&!used.includes(k)&&playable(c,s,virtual(k),opts));if(!available.length)break;
    const kind=yield* c.choose(s,'狷狭 · 选择仅指定该角色的锦囊',[...available.map(k=>({value:k,label:cardInfo(k).name})),{value:'pass',label:'结束使用'}]);if(kind==='pass')break;
    if(!used.length)c.voice(s,'kyJuanxia');used.push(kind);yield* useCard(c,s,virtual(kind),opts);
  }
  if(used.length)(c.p(t).marks.kyJuanxiaDebts??=[]).push({source:s,count:used.length});
}
function* gengdu(c,s){
  if(!(yield* ask(c,s,'耕读 · 亮出牌堆顶四张牌，获得一种颜色？')))return;c.voice(s,'kyGengdu');
  const cards=Array.from({length:Math.min(4,c.g.deck.length+c.g.discard.length)},()=>c.takeTop());show(c,s,cards);
  const colors=[...new Set(cards.map(k=>isRed(k)?'red':'black'))];if(!colors.length)return;
  const color=yield* c.choose(s,'耕读 · 获得哪种颜色？',colors.map(v=>({value:v,label:v==='red'?'红色 · 转化锦囊':'黑色 · 用牌摸二'}))),got=cards.filter(k=>(isRed(k)?'red':'black')===color),rest=cards.filter(k=>!got.includes(k));
  c.p(s).turnMarks.kyGengdu={color,left:rest.length};give(c,s,s,got);discard(c,rest);yield* c.flush();
}
function* gumai(c,s,d,attack){
  if(round(c,s).gumai||!c.p(s).hand.length||!(yield* ask(c,s,'孤脉 · 展示手牌，令此伤害'+(attack?'+1':'-1')+'？')))return;
  round(c,s).gumai=true;c.voice(s,'kyGumai');show(c,s,c.p(s).hand.map(k=>face(c,s,k)));d.amount+=attack?1:-1;
  if(new Set(suits(c,s)).size===1){const k=yield* pick(c,s,c.p(s).hand.filter(k=>c.canDiscard(s,s,k)),'孤脉 · 可弃置一张手牌以重置技能次数',true);if(k){c.discard(k,s);delete round(c,s).gumai;}}
  yield* c.flush();
}
function* murui(c,s,timing){
  const deleted=c.p(s).marks.kyMuruiDeleted??=[];if(deleted.includes(timing))return;
  const k=yield* pick(c,s,c.p(s).hand.filter(k=>playable(c,s,face(c,s,k),{noLimit:true})),'暮锐 · 可使用一张牌',true);if(!k)return;
  const state={hurt:false},card={...face(c,s,k),kyMurui:state};let committed=false;
  yield* useCard(c,s,card,{noLimit:true,cancellable:true,confirmUse:function*(){committed=true;c.voice(s,'kyMurui');return true;}});
  if(committed&&state.hurt&&c.p(s).alive){deleted.push(timing);c.draw(s,2);yield* c.flush();}
}
function* sigong(c,s,t){
  if(round(c,s).sigong||!perTurn(c,t).kyResponded)return;
  const attack={...virtual('sha'),kySigong:{owner:s,hurt:false}},opts={target:t,singleTarget:true,noLimit:true};
  if(!playable(c,s,attack,opts)||!(yield* ask(c,s,'伺攻 · 调整手牌至一张，对回合角色使用强化杀？')))return;c.voice(s,'kySigong');
  let discarded=0;const p=c.p(s);
  if(p.hand.length<1)c.draw(s,1-p.hand.length);
  else{const pool=p.hand.filter(k=>c.canDiscard(s,s,k)),n=Math.min(pool.length,p.hand.length-1),cards=yield* many(c,s,pool,'伺攻 · 弃置手牌至一张',n,n);discarded=cards.length;discard(c,cards,s);}
  attack.kySigong.dodges=Math.max(1,discarded);yield* c.flush();yield* useCard(c,s,attack,opts);if(attack.kySigong.hurt)round(c,s).sigong=true;
}

export function respondOptions(c,s,kind,opts={}){
  const options=[];
  if(c.has(s,'kyGue')&&c.g.turn!==s&&['sha','shan'].includes(kind)&&!perTurn(c,s).kyGue&&c.p(s).hand.filter(k=>['sha','shan'].includes(face(c,s,k).kind)).length<=1&&c.cardAllowed(s,virtual(kind),opts.forUse?'use':'respond'))options.push({value:'skill:kyGue',label:'孤扼 · 视为'+cardInfo(kind).name});
  if(kind==='wuxie'&&c.has(s,'kyGengdu')&&c.g.inPlay&&c.g.turn===s&&c.p(s).turnMarks.kyGengdu?.color==='red'&&c.p(s).turnMarks.kyGengdu.left>0&&!usedNames(c,s).includes(kind)&&own(c.p(s)).some(k=>isRed(face(c,s,k))&&c.cardAllowed(s,virtual(kind,[face(c,s,k)]),'use')))options.push({value:'skill:kyGengdu',label:'耕读 · 红色牌当无懈可击'});
  return options;
}
export function* respondSkill(c,s,kind,value,opts={}){
  if(!respondOptions(c,s,kind,opts).some(k=>k.value===value))return null;
  if(value==='skill:kyGengdu'){const k=yield* pick(c,s,own(c.p(s)).filter(k=>isRed(face(c,s,k))&&c.cardAllowed(s,virtual(kind,[face(c,s,k)]),'use')),'耕读 · 将红色牌当无懈可击'),result=virtual(kind,[face(c,s,k)]);c.p(s).turnMarks.kyGengdu.left--;c.voice(s,'kyGengdu');c.remove(k);yield* c.flush();return result;}
  perTurn(c,s).kyGue=true;c.voice(s,'kyGue');show(c,s,c.p(s).hand.map(k=>face(c,s,k)));yield* c.flush();return virtual(kind);
}
export const canDiscard=(c,from,owner,k)=>!(c.has(owner,'kyTunchu')&&c.p(owner).hand.some(v=>v.id===k.id));
export function cardAllowed(c,s,k,mode){
  const turn=perTurn(c,s),ids=materials(k).map(v=>v.id);
  if(ids.some(id=>turn.kyGengduLocked?.includes(id)))return false;
  if(mode==='use'&&turn.kyQuanjianBan&&materials(k).some(v=>c.p(s).hand.some(h=>h.id===v.id)||c.removedFromHand?.(s,v.id)))return false;
  return mode!=='use'||!c.p(s).turnMarks.kyTunchuCap||(turn.kyUses||0)<3;
}
export function cardTargetAllowed(c,from,to,k){const tagged=perTurn(c,to).kyLiuzhuan;if(from!==c.g.turn||!c.has(to,'kyLiuzhuan')||!tagged)return true;return !materials(k).some(v=>tagged.includes(v.id));}

function* additionalHook(c,event,s,d){
  const p=c.p(s),turn=perTurn(c,s),m=p.turnMarks;
  if(event==='turnBeginning')delete p.marks.kyXuewei;
  if(event==='gameStart'&&c.has(s,'kyTunchu')){c.voice(s,'kyTunchu');c.draw(s,Math.max(0,c.g.players.length*4-p.hand.length));yield* c.flush();}
  if(event==='preparePhase'&&c.has(s,'kyTunchu')&&p.hand.length>p.hp){c.voice(s,'kyTunchu');m.kyTunchuCap=true;}
  if(event==='beforePhase'&&d.phase==='discard'&&m.kyKanjiSkip)d.skip=true;
  if(event==='enterPlayPhase'){
    for(const key of ['kyKanji','kyMuzhen','kyChiying','kyQuanjianhand','kyQuanjiandamage','kyXingbang','kyGengdu'])delete m[key];
    if(c.has(s,'kyGengdu'))yield* gengdu(c,s);
  }
  if(event==='afterPlayPhase')delete m.kyGengdu;
  if(event==='useCard'){
    turn.kyUses=(turn.kyUses||0)+1;if(!usedNames(c,s).includes(d.card.kind))usedNames(c,s).push(d.card.kind);
    if(d.responseTo!=null&&d.responseTo===c.g.turn)perTurn(c,d.responseTo).kyResponded=true;
  }
  if(event==='respondCard'&&d.responseTo!=null&&d.responseTo===c.g.turn)perTurn(c,d.responseTo).kyResponded=true;
  if(event==='afterGainCards'&&c.g.turn===s&&!d.drawPhase)for(const owner of owners(c,'kyLiuzhuan'))if(owner!==s)(perTurn(c,owner).kyLiuzhuan??=[]).push(...d.cards.map(k=>k.id));
  if(event==='cardsEnteredDiscard')for(const owner of owners(c,'kyLiuzhuan')){
    const ids=perTurn(c,owner).kyLiuzhuan||[],cards=d.cards.filter(k=>ids.includes(k.id)&&c.g.discard.some(v=>v.id===k.id));if(cards.length){c.voice(owner,'kyLiuzhuan');give(c,owner,owner,cards);yield* c.flush();}
  }
  if(event==='cardsDiscarded'&&d.cards.some(k=>k.suit==='diamond'))for(const owner of owners(c,'kyZhubi')){
    const pool=[...c.g.deck,...c.g.discard].filter(k=>k.kind==='wuzhong');if(pool.length&&(yield* ask(c,owner,'铸币 · 将一张无中生有置于牌堆顶？'))){c.voice(owner,'kyZhubi');const k=pool[c.random(pool.length)];c.remove(k);c.g.deck.push(k);}
  }
  if(event==='loseCards'&&s!==c.g.turn&&c.g.turn!=null&&c.has(c.g.turn,'kyYouzhan')){
    const owner=c.g.turn;turn.kyYouzhanLost=(turn.kyYouzhanLost||0)+1;turn.kyYouzhanHarm=(turn.kyYouzhanHarm||0)+1;c.voice(owner,'kyYouzhan');const drawn=c.draw(owner,1);(perTurn(c,owner).kyYouzhanExempt??=[]).push(...drawn.map(k=>k.id));yield* c.flush();
  }
  if(event==='lostHand'&&s!==c.g.turn)for(const owner of owners(c,'kyShoucheng'))if(!perTurn(c,owner).kyShoucheng&&(yield* ask(c,owner,'守成 · 令失去最后手牌的角色摸两张牌？'))){perTurn(c,owner).kyShoucheng=true;c.voice(owner,'kyShoucheng');c.draw(s,2);yield* c.flush();}
  if(event==='targetsSpecified')yield* qianzheng(c,s,d);
  if(event==='beforeDealDamage'&&c.has(s,'kyGumai')&&!d.cancelled)yield* gumai(c,s,d,true);
  if(event==='beforeDamage'&&!d.cancelled){
    if(turn.kyQuanjianHarm){d.amount+=turn.kyQuanjianHarm;delete turn.kyQuanjianHarm;}
    if(turn.kyYouzhanHarm){d.amount+=turn.kyYouzhanHarm;delete turn.kyYouzhanHarm;}
    if(c.has(s,'kyGumai'))yield* gumai(c,s,d,false);
    if(d.amount>0)for(const owner of owners(c,'kyXuewei'))if(c.p(owner).marks.kyXuewei===s){d.cancelled=true;c.voice(owner,'kyXuewei');yield* c.loseHp(owner);if(c.p(owner).alive)c.draw(owner,1);if(s!==owner&&p.alive)c.draw(s,1);yield* c.flush();break;}
  }
  if(event==='beforeDealDamage'&&!d.chain&&d.card?.kySigong)d.amount++;
  if(event==='slashTarget'&&d.card.kySigong)d.dodgeRequired=Math.max(d.dodgeRequired||1,d.card.kySigong.dodges);
  if(event==='damageLanded'){
    turn.kyHurt=true;if(d.source!=null)perTurn(c,d.source).kyDealt=true;
    if(d.card?.kyMurui)d.card.kyMurui.hurt=true;
    if(d.card?.kySigong)d.card.kySigong.hurt=true;
  }
  if(event==='afterDealDamage'&&d.target!==s&&c.has(s,'kyDingcuo'))yield* dingcuo(c,s);
  if(event==='afterDamage'){
    if(d.source!==s&&c.has(s,'kyDingcuo'))yield* dingcuo(c,s);
    for(const owner of owners(c,'kyGuying')){
      const mark=c.p(owner).marks.kyGuying;if(!mark?.targets.includes(s))continue;mark.targets=mark.targets.filter(t=>t!==s);mark.triggered=true;c.voice(owner,'kyGuying');c.draw(s,Math.min(5,p.maxHp));yield* c.flush();
      if(owner!==s){const n=Math.max(0,p.hand.length-p.maxHp),cards=yield* many(c,s,p.hand,'固营 · 将超出体力上限的手牌交给向宠',n,n);give(c,s,owner,cards);yield* c.flush();}
    }
  }
  if(event==='dying'&&c.has(s,'kyTujue')&&!p.marks.kyTujue&&own(p).length){
    const t=yield* seat(c,s,others(c,s),'途绝 · 可交出所有牌并回复等量体力、摸等量牌',true);if(t!=null){p.marks.kyTujue=true;c.voice(s,'kyTujue');const cards=own(p);give(c,s,t,cards);yield* c.flush();yield* c.recover(s,cards.length);c.draw(s,cards.length);yield* c.flush();}
  }
  if(event==='death')c.g.kyDeathTurn=c.g.turnSerial||0;
  if(event==='roundStart')for(const owner of owners(c,'kyMurui'))yield* murui(c,owner,'round');
  if(event==='turnStart'&&c.has(s,'kyMurui'))yield* murui(c,s,'turn');
  if(event==='endPhase'){
    const debts=p.marks.kyJuanxiaDebts||[];delete p.marks.kyJuanxiaDebts;
    for(const debt of debts)for(let i=0;i<debt.count&&p.alive&&c.p(debt.source).alive;i++){
      const k=virtual('sha'),opts={target:debt.source,singleTarget:true,noLimit:true};if(!playable(c,s,k,opts)||!(yield* ask(c,s,'狷狭 · 可对杨仪使用杀（剩余'+(debt.count-i)+'次）？')))break;yield* useCard(c,s,k,opts);
    }
    if(c.has(s,'kyXuewei'))yield* xuewei(c,s);
    if(c.has(s,'kyGuying'))yield* guying(c,s);
    if(c.has(s,'kyJuanxia'))yield* juanxia(c,s);
    if(c.has(s,'kyShengxi')&&!turn.kyDealt&&(yield* ask(c,s,'生息 · 本回合未造成伤害，摸两张牌？'))){c.voice(s,'kyShengxi');c.draw(s,2);yield* c.flush();}
    if(c.has(s,'kyYouzhan'))for(const t of others(c,s)){const mark=perTurn(c,t);if(mark.kyYouzhanLost&&!mark.kyHurt){c.draw(t,Math.min(3,mark.kyYouzhanLost));yield* c.flush();}}
    for(const owner of owners(c,'kyYuguan'))yield* yuguan(c,owner);
    for(const owner of owners(c,'kyQiansu'))if(owner!==s&&p.hand.length>c.p(owner).hand.length&&(yield* ask(c,owner,'谦素 · 摸三张牌并交给该角色其中一张？'))){c.voice(owner,'kyQiansu');const cards=c.draw(owner,3);yield* c.flush();const k=yield* pick(c,owner,cards.filter(k=>c.p(owner).hand.some(v=>v.id===k.id)),'谦素 · 交给回合角色一张新摸的牌');if(k)give(c,owner,s,[k]);yield* c.flush();}
  }
  if(event==='turnEnd'||event==='turnFinished'&&d.skipped){
    if(c.g.kyDeathTurn===(c.g.turnSerial||0))for(const owner of owners(c,'kyMurui'))yield* murui(c,owner,'death');
    for(const owner of owners(c,'kySigong'))if(owner!==s)yield* sigong(c,owner,s);
    for(const owner of owners(c,'kyShuliang')){
      const targets=yield* manySeats(c,owner,others(c,owner).filter(t=>!c.p(t).hand.length),'输粮 · 可交牌给任意空手的其他角色',own(c.p(owner)).length);
      if(targets.length)c.voice(owner,'kyShuliang');for(const t of targets){const k=yield* pick(c,owner,own(c.p(owner)),'输粮 · 选择交出的牌');if(!k)break;give(c,owner,t,[k]);yield* c.flush();const opts={target:t,singleTarget:true,noLimit:true,noRecast:true};if(c.p(t).hand.includes(k)&&playable(c,t,k,opts)&&(yield* ask(c,t,'输粮 · 对自己使用收到的牌？')))yield* useCard(c,t,k,opts);}
    }
    if(m.kyFanhuo){delete m.kyFanhuo;yield* c.loseHp(s,3);}
  }
  if(event==='discardPhase')for(const id of [...turn.kyYouzhanExempt||[],...turn.kyGengduLocked||[]])d.exemptHandIds.add(id);
  if(event==='cardFinished'){
    if(c.has(s,'kyGengdu')&&c.g.turn===s&&c.g.inPlay&&m.kyGengdu?.color==='black'&&m.kyGengdu.left>0&&!isRed(d.card)&&['club','spade'].includes(d.card.suit)){
      m.kyGengdu.left--;c.voice(s,'kyGengdu');const cards=c.draw(s,2);(turn.kyGengduLocked??=[]).push(...cards.map(k=>k.id));yield* c.flush();
    }
    for(const owner of d.card.kyQianzhengOwners||[]){const cards=materials(d.card).filter(k=>c.g.discard.some(v=>v.id===k.id));if(cards.length&&c.p(owner).alive&&(yield* ask(c,owner,'愆正 · 获得结算后置入弃牌堆的牌？'))){give(c,owner,owner,cards);yield* c.flush();}}
    delete d.card.kyQianzhengOwners;
    if(c.has(s,'kyAoren')&&category(d.card)==='basic'&&(round(c,s).aoren||0)<(p.marks.kyMuruiDeleted?.length||0)){
      const cards=materials(d.card).filter(k=>c.g.discard.some(v=>v.id===k.id));if(cards.length&&(yield* ask(c,s,'鏖刃 · 获得使用结算后的基本牌？'))){round(c,s).aoren=(round(c,s).aoren||0)+1;c.voice(s,'kyAoren');give(c,s,s,cards);yield* c.flush();}
    }
  }
}

// Reset only the owner's skill counters and rewritten skill state.
export const skillState = {
  "qyFangzheng": [
    "turnMarks.qyFangzhengNumbers"
  ],
  "kyKanji": [
    "turnMarks.kyKanjiSkip"
  ],
  "kyQuanjian": [
    "turnMarks.kyQuanjiandamage",
    "turnMarks.kyQuanjianhand"
  ],
  "kyFanhuo": [
    "marks.kyFanhuo"
  ],
  "kyGuying": [
    "marks.kyGuying",
    "marks.kyGuyingBonus"
  ],
  "kyQianzheng": [
    "marks.annualTurn.kyQianzheng"
  ],
  "kyDingcuo": [
    "marks.annualTurn.kyDingcuo"
  ],
  "kyGengdu": [
    "turnMarks.kyGengdu",
    "marks.annualTurn.kyGengduLocked"
  ],
  "kyGumai": [
    "marks.kyRound.gumai"
  ],
  "kyMurui": [
    "marks.kyMuruiDeleted"
  ],
  "kyAoren": [
    "marks.kyRound.aoren"
  ],
  "kySigong": [
    "marks.kyRound.sigong"
  ],
  "kyGue": [
    "marks.annualTurn.kyGue"
  ],
  "kyShoucheng": [
    "marks.annualTurn.kyShoucheng"
  ],
  "kyTujue": [
    "marks.kyTujue"
  ],
  "kyTunchu": [
    "turnMarks.kyTunchuCap"
  ]
};
