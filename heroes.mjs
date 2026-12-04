import {annualStarHeroes} from './annual-star-data.mjs';
import {packs, rulesets, variantRules} from './hero-packs.mjs';
import { randomInt } from 'node:crypto';
import { cardInfo, damage, isRed, judge, playable, rescue, respond, useCard, useProvidedSlash } from './cards.mjs';

const hero = (hp, kingdom, gender, pack, skills) => ({ hp, kingdom, gender, series:'标准', pack, skills });
const standardHeroes = {
  曹操: hero(4, '魏', 'male', '标准-贤君明主', {jianxiong:'奸雄：受到伤害后，可获得造成此伤害的牌。', hujia:'护驾：主公技。需要闪时，可请其他魏将依次打出闪。'}),
  司马懿: hero(3, '魏', 'male', '标准-灵心慧性', {fankui:'反馈：受到伤害后，可获得来源的一张手牌或装备。', guicai:'鬼才：任一角色的判定生效前，可打出一张手牌替换判定牌。'}),
  夏侯惇: hero(4, '魏', 'male', '标准-勇冠三军', {ganglie:'刚烈：受到伤害后可判定。若非红桃，来源弃两张手牌或受到你造成的一点伤害。'}),
  张辽: hero(4, '魏', 'male', '标准-勇冠三军', {tuxi:'突袭：摸牌阶段，可改为从至多两名其他角色各获得一张随机手牌。'}),
  许褚: hero(4, '魏', 'male', '标准-勇冠三军', {luoyi:'裸衣：摸牌阶段可少摸一张，本回合你以杀或决斗造成的伤害加一。'}),
  郭嘉: hero(3, '魏', 'male', '标准-灵心慧性', {tiandu:'天妒：你的判定生效后，可获得判定牌。', yiji:'遗计：每受到一点伤害，可看牌堆顶两张牌并分给任意存活角色。'}),
  甄姬: hero(3, '魏', 'female', '标准-国色天香', {qingguo:'倾国：可将一张黑色手牌当闪使用或打出。', luoshen:'洛神：准备阶段可判定。若为黑色，获得该牌并可重复判定。'}),
  刘备: hero(4, '蜀', 'male', '标准-贤君明主', {rende:'仁德：出牌阶段可将任意张手牌交给一名其他角色。本阶段以此法给出第二张时，回复一点体力。', jijiang:'激将：主公技。需要杀时，可请其他蜀将依次打出杀。'}),
  关羽: hero(4, '蜀', 'male', '标准-蜀汉虎将', {wusheng:'武圣：可将一张红色手牌或装备当杀使用或打出。'}),
  张飞: hero(4, '蜀', 'male', '标准-蜀汉虎将', {paoxiao:'咆哮：锁定技。出牌阶段使用杀没有次数限制。'}),
  诸葛亮: hero(3, '蜀', 'male', '标准-灵心慧性', {guanxing:'观星：准备阶段可观看牌堆顶的牌，数量等于存活人数且至多五张。以任意顺序放回牌堆顶或底。', kongcheng:'空城：锁定技。没有手牌时，不能成为杀或决斗的目标。'}),
  赵云: hero(4, '蜀', 'male', '标准-蜀汉虎将', {longdan:'龙胆：手牌中的杀与闪可以互相转化。'}),
  马超: hero(4, '蜀', 'male', '标准-蜀汉虎将', {mashu:'马术：锁定技。计算与其他角色的距离时减一。', tieji:'铁骑：你用杀指定目标后可判定，若为红色，该目标不能出闪。'}),
  黄月英: hero(3, '蜀', 'female', '标准-国色天香', {jizhi:'集智：使用非转化的普通锦囊牌时，可摸一张牌。', qicai:'奇才：锁定技。使用锦囊牌无距离限制。'}),
  孙权: hero(4, '吴', 'male', '标准-贤君明主', {zhiheng:'制衡：出牌阶段限一次，可弃任意张手牌或装备并摸等量的牌。', jiuyuan:'救援：主公技，锁定技。其他吴将对你使用桃时，回复值加一。'}),
  甘宁: hero(4, '吴', 'male', '标准-勇冠三军', {qixi:'奇袭：可将一张黑色手牌或装备当过河拆桥使用。'}),
  吕蒙: hero(4, '吴', 'male', '标准-灵心慧性', {keji:'克己：若本回合出牌阶段没有使用或打出杀，可跳过弃牌阶段。'}),
  黄盖: hero(4, '吴', 'male', '标准-勇冠三军', {kurou:'苦肉：出牌阶段可失去一点体力，再摸两张牌。'}),
  周瑜: hero(3, '吴', 'male', '标准-灵心慧性', {yingzi:'英姿：摸牌阶段可多摸一张。', fanjian:'反间：出牌阶段限一次，令另一角色猜一种花色，再获得并展示你的一张手牌。猜错则你对其造成一点伤害。'}),
  大乔: hero(3, '吴', 'female', '标准-国色天香', {guose:'国色：可将一张方片手牌或装备当乐不思蜀使用。', liuli:'流离：成为杀的目标时，可弃一张牌，将杀移给你攻击范围内的另一名其他角色，使用者除外。'}),
  陆逊: hero(3, '吴', 'male', '标准-灵心慧性', {qianxun:'谦逊：锁定技。不能成为顺手牵羊和乐不思蜀的目标。', lianying:'连营：失去最后一张手牌时，可摸一张牌。'}),
  孙尚香: hero(3, '吴', 'female', '标准-国色天香', {jieyin:'结姻：出牌阶段限一次，弃两张手牌，选择一名受伤的男性角色，你与其各回复一点体力。', xiaoji:'枭姬：每失去装备区的一张牌，可摸两张牌。'}),
  华佗: hero(3, '群', 'male', '标准-灵心慧性', {qingnang:'青囊：出牌阶段限一次，可弃一张手牌，令一名受伤的角色回复一点体力。', jijiu:'急救：回合外可将红色手牌或装备当桃使用。'}),
  吕布: hero(4, '群', 'male', '标准-勇冠三军', {wushuang:'无双：锁定技。你的杀需两张闪抵消。与你决斗的角色每次须连续打出两张杀。'}),
  貂蝉: hero(3, '群', 'female', '标准-国色天香', {lijian:'离间：出牌阶段限一次，弃一张牌，依次选择两名其他男性角色。后者视为对前者使用决斗。', biyue:'闭月：结束阶段可摸一张牌。'}),
};

export const HEROES = {...standardHeroes};
for (const {name:pack, rules, divine} of packs) {
  for (const [name, general] of Object.entries({...rules.heroes, ...divine})) HEROES[name] = {...general, series:'神话再临', pack};
}
for (const [id, general] of Object.entries(annualStarHeroes)) {
  if(HEROES[id]) throw new Error('武将编号重复 '+id);
  HEROES[id]=general;
}
// Keep the classic skills addressable for awakening and temporary skill grants.
const classicSkills = Object.values(HEROES).map(hero => hero.skills);
for (const rules of variantRules) {
  for (const [name, variant] of Object.entries(rules.variants)) {
    const original = HEROES[name];
    if (!original || original.displayName) throw new Error('界限突破名单重复或缺少本体 ' + name);
    HEROES[name] = {...original, ...variant, displayName:'界' + name};
  }
}
export const skillTexts = Object.assign({}, ...classicSkills, ...Object.values(HEROES).map(h => h.skills),
  ...rulesets.map(rules => rules.extraSkillTexts || {}));
export const generalName = id => HEROES[id]?.displayName || id;
export function currentSkills(player) {
  const base = HEROES[player.hero]?.skills || {};
  const ids = [...new Set([...Object.keys(base), ...(player.extraSkills || [])])];
  return Object.fromEntries(ids.filter(id => !player.disabledSkills?.includes(id))
    .map(id => [id, base[id] || skillTexts[id] || id]));
}

const lordSkills = new Set(Object.keys(skillTexts).filter(id => /^[^：]+：主公技/.test(skillTexts[id])));
export function skillAvailableForRole(id, role) {
  return role === '主公' || !lordSkills.has(id);
}

const pass = {value:'pass',label:'放弃'};
const yes = {value:'yes',label:'发动'};
const suitLabels = {spade:'黑桃',heart:'红桃',club:'梅花',diamond:'方块'};
const ownCards = p => [...p.hand, ...p.equip];
const isMale = p => (p.gender || HEROES[p.hero]?.gender) === 'male';
const targetOption = (ctx, i) => ({value:String(i), label:ctx.name(i), target:i});
const cardOption = (ctx, c) => ({value:c.id, label:ctx.label(c), card:c.id});
const red = c => isRed(c);
const black = c => c.suit === 'spade' || c.suit === 'club';
const convert = {wusheng:['sha',red],longdan:['sha',c => c.kind==='shan'],qixi:['guohe',black],guose:['lebu',c => c.suit==='diamond']};

function* heal(ctx, seat) {
  if(ctx.recover) return yield* ctx.recover(seat,1);
  const p = ctx.p(seat);
  if (p.hp < p.maxHp) {
    p.hp++;
    ctx.log(ctx.name(seat)+'回复了一点体力。');
  }
}

function* offer(ctx, seat, text, skill) {
  const accepted=(yield* ctx.choose(seat,text,[yes,pass]))==='yes';
  if(accepted && skill) ctx.voice?.(seat,skill);
  return accepted;
}

function* pickSeat(ctx, seat, candidates, text) {
  if (candidates.length===1) return candidates[0];
  return Number(yield* ctx.choose(seat,text,candidates.map(i=>targetOption(ctx,i))));
}

function* pickCard(ctx, seat, cards, text) {
  if (cards.length===1) return cards[0];
  const id=yield* ctx.choose(seat,text,cards.map(c=>cardOption(ctx,c)));
  return cards.find(c=>c.id===id);
}

function* pickMany(ctx, seat, cards, text, min, max) {
  const chosen=[];
  const remaining=[...cards];
  while (remaining.length && chosen.length<max) {
    const options=remaining.map(c=>cardOption(ctx,c));
    if (chosen.length>=min) options.push({value:'done',label:'确认已选 '+chosen.length+' 张'});
    const id=yield* ctx.choose(seat,text+'（已选 '+chosen.length+' 张）',options);
    if (id==='done') break;
    chosen.push(remaining.splice(remaining.findIndex(c=>c.id===id),1)[0]);
  }
  return chosen;
}

function give(ctx, seat, chooser, ...cards) {
  for (const card of cards) ctx.remove(card,chooser);
  ctx.gain(seat,...cards);
}

function eligibleAllies(ctx, seat, kingdom) {
  return ctx.order(seat).filter(i => i!==seat && ctx.p(i).alive && (ctx.kingdom?.(i) || HEROES[ctx.p(i).hero]?.kingdom)===kingdom);
}

function* askAllies(ctx,seat,kind,forUse=false) {
  const skill=kind==='sha'?'激将':'护驾';
  ctx.voice?.(seat,skill);
  const label=kind==='sha'?'杀':'闪';
  for (const ally of eligibleAllies(ctx,seat,kind==='sha'?'蜀':'魏')) {
    const provided=yield* respond(ctx,ally,kind,ctx.name(seat)+'发动'+skill+'，是否提供【'+label+'】？',{allowLord:false,source:seat,forUse,provider:true});
    if (provided) {
      ctx.log(ctx.name(ally)+'响应了'+ctx.name(seat)+'的'+skill+'。');
      return provided;
    }
  }
  return null;
}

function* acquireFrom(ctx, seat, target, skill) {
  const from=ctx.p(target);
  const choices=from.equip.map(c=>cardOption(ctx,c));
  if (from.hand.length) choices.unshift({value:'hidden',label:'随机一张手牌'});
  if (!choices.length) return;
  const selected=choices.length===1 ? choices[0].value : yield* ctx.choose(seat,skill+' · 获得一张牌',choices);
  const card=selected==='hidden'?from.hand[randomInt(from.hand.length)]:from.equip.find(c=>c.id===selected);
  give(ctx,seat,seat,card);
  yield* ctx.flush();
  ctx.log(ctx.name(seat)+'发动'+skill+'，获得'+ctx.name(target)+'的一张牌。');
}

function afterPaying(ctx,seat,card,evaluate) {
  const p=ctx.p(seat), equipment=p.equip;
  if(!equipment.includes(card)) return evaluate();
  p.equip=equipment.filter(c=>c!==card);
  try {
    return evaluate();
  } finally {
    p.equip=equipment;
  }
}

function asConversion(card,kind) {
  const {nature,...base}=card;
  return {...base,kind,originalKind:card.kind,originalNature:nature};
}

function convertible(ctx,seat,id) {
  const [kind,condition]=convert[id];
  const p=ctx.p(seat);
  const cards=[...(id==='longdan'?p.hand:ownCards(p)),...(p.stored || [])];
  return cards.filter(c => condition(c) && afterPaying(ctx,seat,c,()=>playable(ctx,seat,asConversion(c,kind))));
}

function skillAvailable(ctx, seat, id) {
  if (!ctx.has(seat,id)) return false;
  const p=ctx.p(seat);
  const others=ctx.alive().filter(i=>i!==seat);
  if (convert[id]) return convertible(ctx,seat,id).length>0;
  switch(id) {
    case 'rende': return p.hand.length>0 && others.length>0;
    case 'kurou': return p.hp>0;
    case 'jijiang': return !p.turnMarks.jijiangFailed && eligibleAllies(ctx,seat,'蜀').length>0 && playable(ctx,seat,{kind:'sha',virtual:true});
    case 'zhiheng': return !p.turnMarks.zhiheng && ownCards(p).length>0;
    case 'fanjian': return !p.turnMarks.fanjian && others.length>0 && p.hand.length>0;
    case 'qingnang': return !p.turnMarks.qingnang && p.hand.length>0 && ctx.alive().some(i=>ctx.p(i).hp<ctx.p(i).maxHp);
    case 'jieyin': return !p.turnMarks.jieyin && p.hand.length>=2 && others.some(i=>isMale(ctx.p(i)) && ctx.p(i).hp<ctx.p(i).maxHp);
    case 'lijian': {
      const males=others.filter(i=>isMale(ctx.p(i)));
      return !p.turnMarks.lijian && ownCards(p).length && males.length>=2 && males.some(i=>!(ctx.has(i,'kongcheng') && !ctx.p(i).hand.length));
    }
    default: return false;
  }
}

export function activeSkills(ctx,seat) {
  if(!ctx.p(seat).alive || !ctx.g.inPlay || ctx.g.turn!==seat) return [];
  const skills=currentSkills(ctx.p(seat));
  return Object.keys(skills).filter(id=>skillAvailable(ctx,seat,id)).map(id=>({
    value:'skill:'+id,label:skills[id].split('：')[0],
  })).concat(rulesets.flatMap(rules => rules.activeSkills?.(ctx,seat) || []));
}

export function* useSkill(ctx,seat,skillID) {
  const id=skillID.replace(/^skill:/,'');
  if (ctx.g.inPlay && ctx.g.turn === seat) {
    for (const rules of rulesets) {
      if (rules.activeSkills?.(ctx,seat).some(o => o.value === 'skill:'+id)) return yield* rules.useSkill(ctx,seat,id);
    }
  }
  if(!ctx.g.inPlay || ctx.g.turn!==seat || !skillAvailable(ctx,seat,id)) throw new Error('当前不能使用此技能。');
  const p=ctx.p(seat), others=ctx.alive().filter(i=>i!==seat);
  if(id!=='jijiang') delete p.turnMarks.jijiangFailed;
  const name=currentSkills(p)[id].split('：')[0];
  ctx.log(ctx.name(seat)+'发动了【'+name+'】。');
  if (convert[id]) {
    const card=yield* pickCard(ctx,seat,convertible(ctx,seat,id),name+' · 选择转化的牌');
    const view=asConversion(card,convert[id][0]);
    const eligible=afterPaying(ctx,seat,card,()=>ctx.alive().filter(i=>playable(ctx,seat,view,{target:i})));
    const target=yield* pickSeat(ctx,seat,eligible,name+' · 选择目标');
    yield* useCard(ctx,seat,view,{virtual:false,target,conversionSkill:id});
    return;
  }
  switch(id) {
    case 'rende': {
      const receiver=yield* pickSeat(ctx,seat,others,'仁德 · 交给谁？');
      const cards=yield* pickMany(ctx,seat,p.hand,'仁德 · 选择交出的手牌',1,p.hand.length);
      ctx.voice?.(seat,id);
      give(ctx,receiver,undefined,...cards);
      const before=p.turnMarks.rende || 0;
      p.turnMarks.rende=before+cards.length;
      yield* ctx.flush();
      if(before<2 && p.turnMarks.rende>=2) yield* heal(ctx,seat);
      ctx.log(ctx.name(seat)+'交给'+ctx.name(receiver)+' '+cards.length+' 张手牌。');
      break;
    }
    case 'jijiang': {
      const targets=ctx.alive().filter(i=>playable(ctx,seat,{kind:'sha'},{target:i}));
      const target=yield* pickSeat(ctx,seat,targets,'激将 · 选择杀的目标');
      const supplied=yield* askAllies(ctx,seat,'sha',true);
      if (supplied) yield* useProvidedSlash(ctx,seat,target,{kind:'sha',suit:supplied.suit,color:supplied.color,rank:supplied.rank,nature:supplied.nature,subcards:supplied.subcards || [supplied],virtual:true});
      else p.turnMarks.jijiangFailed=true;
      break;
    }
    case 'zhiheng': {
      const pool=ownCards(p);
      const cards=yield* pickMany(ctx,seat,pool,'制衡 · 选择弃置的牌',1,pool.length);
      ctx.voice?.(seat,id);
      p.turnMarks.zhiheng=true;
      for(const c of cards) ctx.discard(c);
      yield* ctx.flush();
      ctx.draw(seat,cards.length);
      break;
    }
    case 'kurou':
      ctx.voice?.(seat,id);
      if (ctx.loseHp) yield* ctx.loseHp(seat,1);
      else { p.hp--; if(p.hp<=0) yield* rescue(ctx,seat,null); }
      if(p.alive) ctx.draw(seat,2);
      break;
    case 'fanjian': {
      const target=yield* pickSeat(ctx,seat,others,'反间 · 选择目标');
      ctx.voice?.(seat,id);
      p.turnMarks.fanjian=true;
      const suit=yield* ctx.choose(target,'反间 · 猜测将获得的手牌花色',Object.entries(suitLabels).map(([value,label])=>({value,label})));
      const card=p.hand[randomInt(p.hand.length)];
      give(ctx,target,undefined,card);
      const shown=ctx.cardFace(target,card,'hand');
      yield* ctx.flush();
      ctx.log(ctx.name(target)+'选择了'+suitLabels[suit]+'，获得并展示'+ctx.label(shown)+'。');
      if(shown.suit!==suit) yield* damage(ctx,seat,target,1);
      break;
    }
    case 'qingnang': {
      const target=yield* pickSeat(ctx,seat,ctx.alive().filter(i=>ctx.p(i).hp<ctx.p(i).maxHp),'青囊 · 选择回复体力的角色');
      const card=yield* pickCard(ctx,seat,p.hand,'青囊 · 弃置一张手牌');
      ctx.voice?.(seat,id);
      p.turnMarks.qingnang=true;
      ctx.discard(card);
      yield* ctx.flush();
      yield* heal(ctx,target);
      break;
    }
    case 'jieyin': {
      const target=yield* pickSeat(ctx,seat,others.filter(i=>isMale(ctx.p(i)) && ctx.p(i).hp<ctx.p(i).maxHp),'结姻 · 选择一名受伤的男性角色');
      const cards=yield* pickMany(ctx,seat,p.hand,'结姻 · 弃置两张手牌',2,2);
      ctx.voice?.(seat,id);
      p.turnMarks.jieyin=true;
      for(const c of cards) ctx.discard(c);
      yield* ctx.flush();
      yield* heal(ctx,seat);
      yield* heal(ctx,target);
      break;
    }
    case 'lijian': {
      const males=others.filter(i=>isMale(ctx.p(i)));
      const to=yield* pickSeat(ctx,seat,males.filter(i=>!(ctx.has(i,'kongcheng') && !ctx.p(i).hand.length)),'离间 · 选择被决斗者（先出杀）');
      const from=yield* pickSeat(ctx,seat,males.filter(i=>i!==to),'离间 · 选择发起决斗者');
      const c=yield* pickCard(ctx,seat,ownCards(p),'离间 · 弃置一张牌');
      ctx.voice?.(seat,id);
      p.turnMarks.lijian=true;
      ctx.discard(c);
      yield* ctx.flush();
      yield* useCard(ctx,from,{kind:'juedou',virtual:true},{virtual:true,target:to});
      break;
    }
  }
}

function* guanxing(ctx,seat) {
  const cards=[];
  for(let i=0;i<Math.min(5,ctx.alive().length);i++){
    const card=ctx.takeTop();
    if(!card) break;
    cards.push(card);
  }
  const top=[], bottom=[];
  while(cards.length) {
    const card=yield* pickCard(ctx,seat,cards,'观星 · 选择下一张，先选的先摸到');
    const destination=yield* ctx.choose(seat,'观星 · 将'+ctx.label(card)+'置于',
      [{value:'top',label:'牌堆顶'},{value:'bottom',label:'牌堆底'}]);
    (destination==='top'?top:bottom).push(card);
    cards.splice(cards.indexOf(card),1);
  }
  ctx.g.deck.push(...top.reverse());
  ctx.g.deck.unshift(...bottom.reverse());
  ctx.log(ctx.name(seat)+'观星，将 '+top.length+' 张放于牌堆顶，'+bottom.length+' 张放于牌堆底。');
}

function* tuxi(ctx,seat,data) {
  const candidates=ctx.alive().filter(i=>i!==seat && ctx.p(i).hand.length);
  if(!candidates.length || !(yield* offer(ctx,seat,'突袭 · 用取牌代替本次摸牌？'))) return;
  const first=yield* pickSeat(ctx,seat,candidates,'突袭 · 选择第一名角色');
  const targets=[first], remaining=candidates.filter(i=>i!==first);
  if(remaining.length) {
    const second=yield* ctx.choose(seat,'突袭 · 还可选择一名角色',[...remaining.map(i=>targetOption(ctx,i)),{value:'done',label:'只取一人'}]);
    if(second!=='done') targets.push(Number(second));
  }
  ctx.voice?.(seat,'突袭');
  data.skip=true;
  for(const i of targets) {
    const hand=ctx.p(i).hand;
    give(ctx,seat,seat,hand[randomInt(hand.length)]);
    yield* ctx.flush();
    ctx.log(ctx.name(seat)+'突袭，获得'+ctx.name(i)+'的一张手牌。');
  }
}

function* yiji(ctx,seat,amount) {
  for(let point=0;point<amount;point++) {
    if(!(yield* offer(ctx,seat,'遗计 · 观看两张牌并分配？','遗计'))) continue;
    const cards=[ctx.takeTop(),ctx.takeTop()].filter(Boolean);
    const shares=new Map();
    while(cards.length) {
      const card=yield* pickCard(ctx,seat,cards,'遗计 · 选择要分给他人的牌');
      const target=yield* pickSeat(ctx,seat,ctx.alive(),'遗计 · 将'+ctx.label(card)+'交给谁？');
      if(!shares.has(target)) shares.set(target,[]);
      shares.get(target).push(card);
      cards.splice(cards.indexOf(card),1);
    }
    for(const [target,share] of shares) {
      ctx.gain(target,...share);
      ctx.log(ctx.name(seat)+'发动遗计，将'+share.length+'张牌交给'+ctx.name(target)+'。');
    }
    yield* ctx.flush();
  }
}

function* ganglie(ctx,seat,data) {
  const source=data.source;
  if(!(yield* offer(ctx,seat,'刚烈 · 进行一次判定？','刚烈'))) return;
  const result=yield* judge(ctx,seat,'刚烈');
  if(!result || result.suit==='heart' || source==null || !ctx.p(source).alive) return;
  const hand=ctx.p(source).hand;
  if(hand.length>=2) {
    const effect=yield* ctx.choose(source,'刚烈 · 弃两张手牌或受到一点伤害',[
      {value:'discard',label:'弃两张手牌'},{value:'hurt',label:'受到一点伤害'},
    ]);
    if(effect==='discard') {
      for(const card of yield* pickMany(ctx,source,hand,'刚烈 · 选择两张手牌',2,2)) ctx.discard(card);
      return;
    }
  }
  yield* damage(ctx,seat,source,1);
}

function redirectTargets(ctx,seat,source,cost) {
  return afterPaying(ctx,seat,cost,()=>ctx.alive().filter(i=>
    i!==source && i!==seat && ctx.distance(seat,i)<=ctx.range(seat) &&
    !(ctx.has(i,'kongcheng') && ctx.p(i).hand.length===0)));
}

function* redirect(ctx,seat,data) {
  const valid=ownCards(ctx.p(seat)).filter(card=>redirectTargets(ctx,seat,data.source,card).length);
  if(!valid.length || !(yield* offer(ctx,seat,'流离 · 弃一张牌以转移此杀？'))) return;
  const card=yield* pickCard(ctx,seat,valid,'流离 · 选择要弃置的牌');
  const target=yield* pickSeat(ctx,seat,redirectTargets(ctx,seat,data.source,card),'流离 · 选择新的目标');
  ctx.discard(card);
  yield* ctx.flush();
  ctx.voice?.(seat,'流离');
  data.target=target;
  ctx.log(ctx.name(seat)+'以流离将杀转向'+ctx.name(target)+'。');
}

function heldByPlayer(ctx, card) {
  return ctx.g.players.some(player => [player.hand, player.equip, player.judges, player.stored || []]
    .some(zone => zone.some(other => other.id === card.id)));
}

function gainableDamageCards(ctx, card) {
  if (!card) return [];
  const parts=card.subcards || (card.id ? [card] : []);
  return parts.filter(c => !ctx.g.deck.some(other => other.id === c.id) && !heldByPlayer(ctx,c)).map(c => {
    if(!c.originalKind) return c;
    const {originalKind,originalNature,...printed}=c;
    return {...printed,kind:originalKind,nature:originalNature};
  });
}

export function* heroHook(ctx,event,seat,data={}) {
  // Awakening can grant a skill usable in this same preparation phase.
  const order = (event==='gameStart' || event==='preparePhase')
    ? [packs[3].rules, ...rulesets.filter(rules => rules !== packs[3].rules)] : rulesets;
  for (const rules of order) if (rules.heroHook) yield* rules.heroHook(ctx,event,seat,data);
  yield* standardHook(ctx,event,seat,data);
}

function* standardHook(ctx,event,seat,data) {
  if(!ctx.p(seat)?.alive) return;
  const p=ctx.p(seat), has=id=>ctx.has(seat,id);
  switch(event) {
    case 'preparePhase': {
      if(has('guanxing') && (yield* offer(ctx,seat,'观星 · 查看并排列牌堆？','观星'))) yield* guanxing(ctx,seat);
      if(has('luoshen')) {
        while(yield* offer(ctx,seat,'洛神 · 进行一次判定？','洛神')) {
          const card=yield* judge(ctx,seat,'洛神');
          if(!card || !black(card)) break;
          if(ctx.g.discard.some(c=>c.id===card.id)) {
            give(ctx,seat,undefined,card);
            yield* ctx.flush();
          }
        }
      }
      break;
    }
    case 'drawPhase':
      if(has('tuxi')) yield* tuxi(ctx,seat,data);
      if(has('luoyi') && data.count>0 && (yield* offer(ctx,seat,'裸衣 · 少摸一张牌，使本回合杀和决斗伤害加一？','裸衣'))) {
        data.count--; p.turnMarks.luoyi=true;
      }
      if(has('yingzi') && (yield* offer(ctx,seat,'英姿 · 多摸一张牌？','英姿'))) data.count++;
      break;
    case 'playPhase':
      for (const skill of ['rende','zhiheng','fanjian','jieyin','qingnang','lijian','jijiangFailed']) delete p.turnMarks[skill];
      break;
    case 'useCard':
    case 'respondCard':
      if(seat===ctx.g.turn && ctx.g.inPlay && data.card?.kind==='sha') p.turnMarks.usedShaInPlay=true;
      if(event==='useCard') {
        delete p.turnMarks.jijiangFailed;
        const card=data.card;
        if(has('jizhi') && cardInfo[card?.kind]?.type==='trick' && !card.virtual && !card.originalKind &&
            (yield* offer(ctx,seat,'集智 · 摸一张牌？','集智'))) ctx.draw(seat,1);
      }
      break;
    case 'discardPhase':
      if(has('keji') && !p.turnMarks.usedShaInPlay && p.hand.length>data.limit && (yield* offer(ctx,seat,'克己 · 跳过本次弃牌阶段？','克己'))) data.skip=true;
      break;
    case 'endPhase':
      if(has('biyue') && (yield* offer(ctx,seat,'闭月 · 摸一张牌？','闭月'))) ctx.draw(seat,1);
      break;
    case 'beforeJudgeResult': {
      const candidates=[...p.hand,...(p.stored||[])];
      if(has('guicai') && candidates.length) {
        const options=[...candidates.map(c=>cardOption(ctx,c)),pass];
        const chosen=yield* ctx.choose(seat,'鬼才 · '+ctx.name(data.target)+'的'+data.reason+'判定为'+ctx.label(data.card)+'，可替换',options);
        if(chosen!=='pass') {
          ctx.voice?.(seat,'鬼才');
          const card=candidates.find(c=>c.id===chosen);
          ctx.remove(card);
          ctx.discard(data.card);
          data.card=card;
          ctx.log(ctx.name(seat)+'发动鬼才，改判为'+ctx.label(card)+'。');
          yield* ctx.flush();
        }
      }
      break;
    }
    case 'afterJudge':
      if(has('tiandu') && data.card && !heldByPlayer(ctx,data.card) && (yield* offer(ctx,seat,'天妒 · 获得判定牌'+ctx.label(data.card)+'？','天妒'))) {
        give(ctx,seat,undefined,data.card);
        yield* ctx.flush();
      }
      break;
    case 'beforeSlashTarget':
      if(has('liuli')) yield* redirect(ctx,seat,data);
      break;
    case 'slashTarget':
      if(has('tieji') && (yield* offer(ctx,seat,'铁骑 · 判定以令'+ctx.name(data.target)+'不能出闪？','铁骑'))) {
        if(isRed(yield* judge(ctx,seat,'铁骑'))) data.unavoidable=true;
      }
      break;
    case 'beforeDealDamage':
      if(has('luoyi') && p.turnMarks.luoyi && seat===ctx.g.turn && !data.chain && ['sha','juedou'].includes(data.card?.kind)) data.amount++;
      break;
    case 'afterDamage': {
      if(has('jianxiong')) {
        const cards=gainableDamageCards(ctx,data.card);
        if(cards.length && (yield* offer(ctx,seat,'奸雄 · 获得造成伤害的牌？','奸雄'))) {
          give(ctx,seat,undefined,...cards);
          ctx.log(ctx.name(seat)+'发动奸雄，获得了伤害牌。');
          yield* ctx.flush();
        }
      }
      if(has('fankui') && data.source!=null && ctx.p(data.source).alive && ownCards(ctx.p(data.source)).length &&
          (yield* offer(ctx,seat,'反馈 · 获得伤害来源的一张牌？','反馈'))) yield* acquireFrom(ctx,seat,data.source,'反馈');
      if(has('ganglie')) yield* ganglie(ctx,seat,data);
      if(has('yiji')) yield* yiji(ctx,seat,data.amount);
      break;
    }
    case 'beforeRespond': {
      const lordSkill={sha:['jijiang','蜀','激将'],shan:['hujia','魏','护驾']}[data.kind];
      if(!data.allowLord || !lordSkill) break;
      const [id,kingdom,name]=lordSkill;
      if(has(id) && eligibleAllies(ctx,seat,kingdom).length && (yield* offer(ctx,seat,name+' · 请同势力武将代为响应？'))) {
        const supplied=yield* askAllies(ctx,seat,data.kind,data.forUse);
        if(supplied) {
          // 激将沿用所供的这张杀，护驾使主公视为打出一张闪。
          data.card = data.kind==='sha' ? supplied : {kind:'shan',virtual:true,suit:null,rank:null,subcards:[]};
          if(data.kind==='sha' && seat===ctx.g.turn && ctx.g.inPlay) p.turnMarks.usedShaInPlay=true;
        }
      }
      break;
    }
    case 'lostHand':
      if(has('lianying') && (yield* offer(ctx,seat,'连营 · 失去了最后一张手牌，摸一张？','连营'))) ctx.draw(seat,1);
      break;
    case 'lostEquipment':
      if(has('xiaoji') && (yield* offer(ctx,seat,'枭姬 · 失去装备，摸两张牌？','枭姬'))) ctx.draw(seat,2);
      break;
  }
}
