import { cardInfo, damage, isRed, playable, useCard } from '../../../src/game/cards/index.mjs';
import { active, ask, discard, give, many, others, own, owners, perTurn, pick, seat, show, virtual, zone } from '../../yijiangchengming/shared.mjs';
import { longsongOfficialPool, heroes } from './roster.mjs';
import * as classicLoans from './longsong-classic.mjs';

const face = (c, s, k) => c.cardFace(s, k, c.p(s).equip.includes(k) ? 'equip' : 'hand');
const slashCards = (c, s) => own(c.p(s)).filter(k => face(c, s, k).kind === 'sha');
const materials = card => card?.subcards || (card?.id ? [card] : []);
const redCards = (c, s) => own(c.p(s)).filter(k => !(c.handBlocked?.(s) && c.p(s).hand.includes(k)) && isRed(face(c, s, k)));
const damaging = new Set(['sha', 'juedou', 'huogong', 'nanman', 'wanjian', 'shandian']);
const skillText = (c, id) => c.skillTexts?.[id] || extraSkillTexts[id] || Object.values(c.heroes).map(h => h.skills?.[id]).find(Boolean) || '';

export const skillState={
  qyDanqi:['marks.qyDanqi'],
  qyPiaoping:['marks.qyPiaopingYin','marks.annualTurn.qyPiaopingCount','marks.annualTurn.qyPiaopingDisabled'],
  qyTuoxian:['marks.qyTuoxianUsed'],
  qyZhuili:['marks.qyZhuili','marks.annualTurn.qyZhuiliDisabled'],
  qyShunshi:['marks.qyShunshi'],
  qyXiuwen:['marks.qyXiuwen'],
  qyLongsong:['marks.qyLongsong'],
  qyChongyi:['turnMarks.qyChongyiCount','turnMarks.qyChongyiLast','turnMarks.qyChongyiSlash','turnMarks.qyChongyiLimit'],
  longsongClassicZhanjue:['turnMarks.longsongClassicZhanjueDraw'],
};

export const extraSkillTexts = {
  qyMashu: '马术：锁定技，你计算与其他角色的距离-1。',
  qyNuchen: '怒嗔：出牌阶段限一次，你可以展示一名其他角色的一张手牌，选择一项：1.弃置任意张此花色的牌，对其造成等量的伤害；2.获得该角色手牌中所有此花色的牌。',
  ...heroes.关宁.skills,
  ...classicLoans.extraSkillTexts,
};

export function longsongPoolStatus(c) {
  return longsongOfficialPool.map(entry => {
    const name=entry.hero.replace(/^界/,''),label=entry.skill.split('/')[0];
    const hero=c.heroes[name];
    const skills = { ...(hero?.skills || {}), ...(entry.hero === 'SP关羽' ? { qyNuchen: extraSkillTexts.qyNuchen } : {}) };
    const classic={刘谌:{战绝:'longsongClassicZhanjue'},黄盖:{苦肉:'kurou'},徐庶:{荐言:'longsongClassicJianyan'},华佗:{青囊:'qingnang'}};
    const id=(entry.edition==='经典'&&classic[name]?.[label])||Object.keys(skills).find(id => skills[id].split('：')[0] === label);
    return { ...entry, id: id || null };
  });
}

export function randomLongsongSkill(c) {
  const pool = longsongPoolStatus(c), entry = pool[c.random(pool.length)];
  if (!entry.id) throw new Error('龙诵完整技能池尚未实现：' + entry.hero + '的' + entry.skill);
  return entry.id;
}

function endLoan(p) {
  const loan = p.marks.qyLongsong;
  if (!loan) return;
  p.extraSkills = (p.extraSkills || []).filter(id => id !== loan.id);
  delete p.marks.qyLongsong;
}

function* longsong(c, s) {
  const p = c.p(s), reds = t => own(c.p(t)).filter(k => isRed(face(c, t, k)));
  const target = yield* seat(c, s, others(c, s).filter(t => reds(s).length || reds(t).length), '龙诵 · 可与一名其他角色交换一张红色牌', true);
  if (target == null) return;
  const directions = [...(reds(s).length ? [{ value: 'give', label: '交给其一张红色牌' }] : []), ...(reds(target).length ? [{ value: 'take', label: '获得其一张红色牌' }] : [])];
  const direction = directions.length === 1 ? directions[0].value : yield* c.choose(s, '龙诵 · 请选择', directions);
  c.voice(s, 'qyLongsong');
  if (direction === 'give') give(c, s, target, [yield* pick(c, s, reds(s), '龙诵 · 选择交出的红色牌')]);
  else {
    const hidden = reds(target).filter(k => c.p(target).hand.includes(k));
    const visible = reds(target).filter(k => c.p(target).equip.includes(k));
    const options = [...(hidden.length ? [{ value: 'hidden', label: '随机一张红色手牌' }] : []), ...visible.map(k => ({ value: k.id, card: k.id, label: c.label(k) }))];
    const selected = options.length === 1 ? options[0].value : yield* c.choose(s, '龙诵 · 选择获得的红色牌', options);
    const card = selected === 'hidden' ? hidden[c.random(hidden.length)] : visible.find(k => k.id === selected);
    give(c, target, s, [card], s);
  }
  yield* c.flush();
  if (!p.alive) return;
  const targetSkills = { ...(c.heroes[c.p(target).hero]?.skills || {}), ...Object.fromEntries((c.p(target).extraSkills || []).map(id => [id, skillText(c, id)])) };
  const eligible = Object.keys(targetSkills).filter(id => c.has(target, id) && !c.has(s, id) && targetSkills[id].includes('出牌阶段'));
  const id = eligible.length ? (eligible.length === 1 ? eligible[0] : yield* c.choose(s, '龙诵 · 选择本阶段暂借的技能', eligible.map(id => ({ value: id, label: targetSkills[id].split('：')[0] })))) : randomLongsongSkill(c);
  if (c.has(s, id)) return;
  (p.extraSkills ??= []).push(id);
  const label = (targetSkills[id] || skillText(c, id) || id).split('：')[0];
  p.marks.qyLongsong = { id, label, consumed: false };
  c.log(c.name(s) + '通过龙诵获得了【' + label + '】。');
}

function* xiuwen(c, s, card) {
  const names = c.p(s).marks.qyXiuwen || [];
  // Fire and thunder Slashes share the basic card name 杀.
  if (names.includes(card.kind) || !(yield* ask(c, s, '修文 · 本局首次以此牌名发动，摸一张牌？'))) return;
  (c.p(s).marks.qyXiuwen ??= []).push(card.kind);
  c.voice(s, 'qyXiuwen'); c.draw(s, 1); yield* c.flush();
}

function redSlash(c, s, material) { return virtual('sha', [face(c, s, material)]); }
function redPlayable(c, s, material, opts = {}) {
  const p = c.p(s), equipment = p.equip, card = redSlash(c, s, material);
  p.equip = equipment.filter(k => k !== material);
  try { return playable(c, s, card, opts); } finally { p.equip = equipment; }
}

export function activeSkills(c, s) {
  const out = classicLoans.activeSkills(c,s), m = c.p(s).turnMarks;
  if (c.has(s, 'qyWuyuan') && !m.qyWuyuan && slashCards(c, s).length && others(c, s).length) out.push(active('qyWuyuan', '武缘'));
  if (c.has(s, 'qyWusheng') && redCards(c, s).some(k => redPlayable(c, s, k))) out.push(active('qyWusheng', '武圣'));
  if (c.has(s, 'qyNuchen') && !m.qyNuchen && others(c, s).some(t => c.p(t).hand.length)) out.push(active('qyNuchen', '怒嗔'));
  return out;
}

export function* useSkill(c, s, id) {
  if(id==='longsongClassicZhanjue'||id==='longsongClassicJianyan')return yield* classicLoans.useSkill(c,s,id);
  if (!activeSkills(c, s).some(o => o.value === 'skill:' + id)) return false;
  if (id === 'qyWusheng') { yield* wusheng(c, s); return true; }
  if (id === 'qyNuchen') { yield* nuchen(c, s); return true; }
  if (id !== 'qyWuyuan') return false;
  const card = yield* pick(c, s, slashCards(c, s), '武缘 · 选择交出的杀');
  const target = yield* seat(c, s, others(c, s), '武缘 · 选择获得此杀的角色');
  const declared = face(c, s, card);
  c.p(s).turnMarks.qyWuyuan = true;
  c.voice(s, 'qyWuyuan');
  give(c, s, target, [card]);
  yield* c.flush();
  yield* c.recover(s);
  if (isRed(declared)) yield* c.recover(target);
  if (c.p(s).alive) c.draw(s, 1);
  if (c.p(target).alive) c.draw(target, declared.nature && declared.nature !== 'normal' ? 2 : 1);
  yield* c.flush();
  return true;
}

function* wusheng(c, s) {
  const material = yield* pick(c, s, redCards(c, s).filter(k => redPlayable(c, s, k)), '武圣 · 选择当杀使用的红色牌');
  if (!material) return;
  yield* useCard(c, s, redSlash(c, s, material), {
    cancellable: true, conversionSkill: 'qyWusheng',
    targetFilter: target => redPlayable(c, s, material, { target }),
    confirmUse: function* () { c.remove(material); return true; },
  });
}

export function respondOptions(c, s, kind, opts = {}) {
  return kind === 'sha' && c.has(s, 'qyWusheng') && redCards(c, s).some(k => c.cardAllowed(s, redSlash(c, s, k), opts.forUse ? 'use' : 'respond'))
    ? [active('qyWusheng', '武圣 · 红色牌当杀')] : [];
}

export function* respondSkill(c, s, kind, value, opts = {}) {
  if (kind !== 'sha' || value !== 'skill:qyWusheng') return null;
  const material = yield* pick(c, s, redCards(c, s).filter(k => c.cardAllowed(s, redSlash(c, s, k), opts.forUse ? 'use' : 'respond')), '武圣 · 选择当杀打出的红色牌');
  if (!material) return null;
  const card = redSlash(c, s, material);
  c.voice(s, 'qyWusheng'); c.remove(material); yield* c.flush();
  return card;
}

function* danqi(c, s) {
  const p = c.p(s);
  if (p.marks.qyDanqi || own(p).length + p.judges.length <= p.hp) return;
  p.marks.qyDanqi = true; c.voice(s, 'qyDanqi');
  yield* c.loseMaxHp(s);
  if (!p.alive) return;
  const lost = Math.max(0, p.maxHp - p.hp);
  yield* c.recover(s, lost);
  if (lost) c.draw(s, lost);
  for (const skill of ['qyMashu', 'qyNuchen']) if (!(p.extraSkills ??= []).includes(skill)) p.extraSkills.push(skill);
  yield* c.flush();
}

function* nuchen(c, s) {
  const target = yield* seat(c, s, others(c, s).filter(t => c.p(t).hand.length), '怒嗔 · 选择展示手牌的角色');
  const shown = yield* zone(c, s, target, '怒嗔 · 展示一张手牌', { hand: true, equip: false, gain: true });
  if (!shown) return;
  c.p(s).turnMarks.qyNuchen = true; c.voice(s, 'qyNuchen');
  const suit = face(c, target, shown).suit;
  show(c, target, [face(c, target, shown)]);
  const choice = yield* c.choose(s, '怒嗔 · 选择效果', [{ value: 'damage', label: '弃同花色牌并造成等量伤害' }, { value: 'gain', label: '获得对方所有此花色手牌' }]);
  if (choice === 'gain') give(c, target, s, c.p(target).hand.filter(k => face(c, target, k).suit === suit), s);
  else {
    const cards = yield* many(c, s, own(c.p(s)).filter(k => face(c, s, k).suit === suit), '怒嗔 · 弃置任意张此花色的牌', 0);
    discard(c, cards, s); yield* c.flush();
    if (cards.length && c.p(target).alive) yield* damage(c, s, target, cards.length);
  }
  yield* c.flush();
}

function* dunxiMark(c, s, d) {
  if (!damaging.has(d.card.kind)) return;
  const target = yield* seat(c, s, d.targets.filter(t => t !== s && c.p(t).alive), '钝袭 · 可令一名目标获得一个钝标记', true);
  if (target == null) return;
  c.voice(s, 'qyDunxi');
  c.p(target).marks.qyDunxi = (c.p(target).marks.qyDunxi || 0) + 1;
}

function* dunxiRetarget(c, s, d) {
  const p = c.p(s), type = cardInfo(d.card?.kind)?.type;
  if (!p.marks.qyDunxi || d.targets.length !== 1 || !['basic', 'trick', 'delay'].includes(type) || ['shan', 'wuxie'].includes(d.card.kind)) return;
  const previous = d.targets[0];
  const legal = c.alive().filter(target => c.canAddTarget(s, target, d.card, []) ||
    (['nanman', 'wanjian'].includes(d.card.kind) && playable(c, s, d.card, { target, singleTarget: true, noLimit: true })));
  p.marks.qyDunxi--;
  if (!legal.length) return;
  const target = legal[c.random(legal.length)]; d.targets = [target];
  c.log(c.name(s) + '的钝标记将目标随机改为' + c.name(target) + '。');
  if (target === previous) {
    if (c.g.inPlay && c.g.turn === s) p.turnMarks.annualEndPlay = true;
    yield* c.loseHp(s);
  }
}

function* piaoping(c, s) {
  const p = c.p(s), turn = perTurn(c, s);
  if (turn.qyPiaopingDisabled) return;
  const yin = !!p.marks.qyPiaopingYin;
  p.marks.qyPiaopingYin = !yin;
  const count = turn.qyPiaopingCount = (turn.qyPiaopingCount || 0) + 1;
  const amount = Math.max(0, Math.min(count, p.hp));
  c.voice(s, 'qyPiaoping');
  if (!yin) { if (amount) c.draw(s, amount); yield* c.flush(); return; }
  const n = Math.min(amount, own(p).length);
  if (!n) return;
  const cards = yield* many(c, s, own(p), '漂萍 · 选择弃置的牌', n, n);
  const remaining = (p.marks.qyZhuili || 0) + 1 - (p.marks.qyTuoxianUsed || 0);
  const target = c.has(s, 'qyTuoxian') && remaining > 0 ? yield* seat(c, s, others(c, s), '托献 · 可改为将这些牌交给一名其他角色', true) : null;
  if (target == null) { discard(c, cards, s); yield* c.flush(); return; }
  p.marks.qyTuoxianUsed = (p.marks.qyTuoxianUsed || 0) + 1;
  c.voice(s, 'qyTuoxian'); give(c, s, target, cards); yield* c.flush();
  if (!c.p(target).alive) return;
  const regions = [...own(c.p(target)), ...c.p(target).judges].filter(k => c.canDiscard(target, target, k));
  const choices = [{ value: 'disable', label: '令漂萍本回合失效' }];
  if (regions.length >= cards.length) choices.unshift({ value: 'discard', label: '弃置区域内的' + cards.length + '张牌' });
  const choice = yield* c.choose(target, '托献 · 请选择', choices);
  if (choice === 'disable') turn.qyPiaopingDisabled = true;
  else discard(c, yield* many(c, target, regions, '托献 · 弃置区域内的牌', cards.length, cards.length), target);
  yield* c.flush();
}

function zhuili(c, s) {
  const p = c.p(s), turn = perTurn(c, s);
  if (turn.qyZhuiliDisabled) return;
  c.voice(s, 'qyZhuili');
  if (p.marks.qyPiaopingYin) p.marks.qyPiaopingYin = false;
  else {
    p.marks.qyZhuili = (p.marks.qyZhuili || 0) + 1;
    if (p.marks.qyZhuili + 1 - (p.marks.qyTuoxianUsed || 0) > 3) turn.qyZhuiliDisabled = true;
  }
}

export const distanceBonus = (c, s) => c.has(s, 'qyMashu') ? -1 : 0;
export const ignoreSlashRange = (c, s, target, card) => c.has(s, 'qyWusheng') && card.suit === 'diamond';

function* firstCard(c, s, d) {
  const m = c.p(s).turnMarks, first = !m.qyChongyiCount;
  m.qyChongyiCount = (m.qyChongyiCount || 0) + 1;
  m.qyChongyiLast = d.card;
  if (!first || d.card.kind !== 'sha') return;
  for (const owner of owners(c, 'qyChongyi')) {
    if (!(yield* ask(c, owner, '崇义 · 令' + c.name(s) + '摸两张牌并增加本阶段杀的次数？'))) continue;
    c.voice(owner, 'qyChongyi');
    m.qyChongyiSlash = (m.qyChongyiSlash || 0) + 1;
    c.draw(s, 2);
    yield* c.flush();
  }
}

function* lastCard(c, s) {
  const m = c.p(s).turnMarks, card = m.qyChongyiLast;
  if (card?.kind !== 'sha') return;
  for (const owner of owners(c, 'qyChongyi')) {
    const cards = materials(card).map(k => c.g.discard.find(physical => physical.id === k.id)).filter(Boolean);
    if (!cards.length || !(yield* ask(c, owner, '崇义 · 获得最后使用的杀，并令其本回合手牌上限+1？'))) continue;
    c.voice(owner, 'qyChongyi');
    give(c, s, owner, cards);
    m.qyChongyiLimit = (m.qyChongyiLimit || 0) + 1;
    yield* c.flush();
  }
}

function* deshi(c, s, d) {
  const p = c.p(s);
  if (d.cancelled || d.amount <= 0 || d.card?.kind !== 'sha' || p.hp >= p.maxHp) return;
  d.cancelled = true;
  c.voice(s, 'qyDeshi');
  const card = [...c.g.deck].reverse().find(k => k.kind === 'sha');
  if (card) give(c, s, s, [card]);
  yield* c.loseMaxHp(s);
  yield* c.flush();
}

function* shunshi(c, s, source) {
  if (!own(c.p(s)).length) return;
  const targets = others(c, s).filter(t => t !== source);
  const target = yield* seat(c, s, targets, '顺世 · 可交给一名其他角色一张牌', true);
  if (target == null) return;
  const card = yield* pick(c, s, own(c.p(s)), '顺世 · 选择交出的牌');
  c.voice(s, 'qyShunshi');
  c.p(s).marks.qyShunshi = (c.p(s).marks.qyShunshi || 0) + 1;
  give(c, s, target, [card]);
  yield* c.flush();
}

function* yise(c, s, d) {
  const origins = c.g.qyYiseZones || {};
  for (let i = 0; i < d.cards.length; i++) {
    const card = d.cards[i], owner = d.origins?.[i] ?? d.from;
    if (owner == null || owner === s || !c.has(owner, 'qyYise') || !['hand', 'equip'].includes(origins[card.id])) continue;
    delete origins[card.id];
    if (isRed(card)) {
      if (c.p(s).hp < c.p(s).maxHp && (yield* ask(c, owner, '异色 · 令获得红色牌的角色回复1点体力？'))) {
        c.voice(owner, 'qyYise');
        yield* c.recover(s);
      }
    } else if (['spade', 'club'].includes(card.suit)) {
      c.voice(owner, 'qyYise');
      c.p(s).marks.qyYise = (c.p(s).marks.qyYise || 0) + 1;
    }
  }
}

export function handLimitBonus(c, s) {
  const p = c.p(s);
  return (c.has(s, 'qyHuaizi') ? p.maxHp - Math.max(p.hp, 0) : 0) + (p.marks.qyShunshi || 0) + (p.turnMarks.qyChongyiLimit || 0);
}

export function shaLimitBonus(c, s) {
  return c.g.inPlay && c.g.turn === s ? (c.p(s).marks.qyShunshi || 0) + (c.p(s).turnMarks.qyChongyiSlash || 0) : 0;
}

export function* heroHook(c, event, s, d = {}) {
  yield* classicLoans.heroHook(c,event,s,d);
  const p = c.p(s), m = p.turnMarks;
  if (event === 'enterPlayPhase') {
    for (const key of ['qyWuyuan', 'qyNuchen', 'qyChongyiCount', 'qyChongyiLast', 'qyChongyiSlash']) delete m[key];
    if (c.has(s, 'qyLongsong')) yield* longsong(c, s);
  }
  if (event === 'useCard') {
    if (c.g.inPlay && c.g.turn === s) yield* firstCard(c, s, d);
    if (c.has(s, 'qyPiaoping')) yield* piaoping(c, s);
    if (c.has(s, 'qyDunxi')) yield* dunxiMark(c, s, d);
    if (c.has(s, 'qyXiuwen')) yield* xiuwen(c, s, d.card);
  }
  if (event === 'skillActivated' && p.marks.qyLongsong) {
    const loan = p.marks.qyLongsong, label = loan.label;
    if (d.skill === loan.id || (label && d.skill === label)) loan.consumed = true;
  }
  if (event === 'playActionFinished' && p.marks.qyLongsong?.consumed) endLoan(p);
  if (event === 'afterPlayPhase') endLoan(p);
  if (event === 'targetsSpecified') {
    yield* dunxiRetarget(c, s, d);
    if (['spade', 'club'].includes(d.card?.suit)) {
      for (const owner of owners(c, 'qyZhuili')) if (owner !== s && d.targets.includes(owner)) zhuili(c, owner);
    }
  }
  if (event === 'preparePhase' && c.has(s, 'qyDanqi')) yield* danqi(c, s);
  if (event === 'afterPlayPhase') yield* lastCard(c, s);
  if (event === 'beforeDamage') {
    if (c.has(s, 'qyDeshi')) yield* deshi(c, s, d);
    if (!d.cancelled && d.amount > 0 && !d.chain && d.card?.kind === 'sha' && p.marks.qyYise) {
      d.amount += p.marks.qyYise;
      delete p.marks.qyYise;
    }
  }
  if (event === 'preparePhase' && c.has(s, 'qyShunshi')) yield* shunshi(c, s);
  if (event === 'afterDamage' && c.g.turn !== s && c.has(s, 'qyShunshi')) yield* shunshi(c, s, d.source);
  if (event === 'drawPhase' && !d.skip) d.count += p.marks.qyShunshi || 0;
  if (event === 'turnFinished') delete p.marks.qyShunshi;
  if (event === 'loseCards' && c.has(s, 'qyYise')) {
    const zones = c.g.qyYiseZones ??= {};
    d.cards.forEach((card, i) => { zones[card.id] = d.zones[i]; });
  }
  if (event === 'afterGainCards') yield* yise(c, s, d);
}

export function publicState(g, p) {
  return { marks: [
    ...(p.marks.qyYise ? ['异色 · 下一次杀伤害+' + p.marks.qyYise] : []),
    ...(p.marks.qyShunshi ? ['顺世 × ' + p.marks.qyShunshi] : []),
    ...(p.marks.qyDanqi ? ['单骑已觉醒'] : []),
    ...(p.marks.qyDunxi ? ['钝 × ' + p.marks.qyDunxi] : []),
    ...(p.marks.qyZhuili ? ['惴 × ' + p.marks.qyZhuili] : []),
    ...(p.marks.qyTuoxianUsed ? ['托献已用 ' + p.marks.qyTuoxianUsed + ' 次'] : []),
    ...((p.hero === '秦宜禄' || p.extraSkills?.includes('qyPiaoping')) ? ['漂萍 · ' + (p.marks.qyPiaopingYin ? '阴' : '阳')] : []),
    ...(p.marks.qyLongsong ? ['龙诵 · ' + p.marks.qyLongsong.label] : []),
  ] };
}
