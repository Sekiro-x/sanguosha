import { cardInfo, damage, equipmentSlot, isRed, judge, playable, respond, useCard, useProvidedSlash } from '../../../src/game/cards/index.mjs';
import { active, ask, category, discard, field, give, inRange, many, manySeats, others, own, owners, perTurn, pick, rank, seat, show, virtual, zone } from '../../yijiangchengming/shared.mjs';

const face = (c, s, card) => c.cardFace(s, card, c.p(s).equip.includes(card) ? 'equip' : c.p(s).judges.includes(card) ? 'judge' : 'hand');
const ready = (c, s, id) => c.has(s, id) && !c.p(s).turnMarks[id];
const allZones = p => [...p.hand, ...p.equip, ...p.judges];
function camp(c, s) {
  const p = c.p(s);
  if (c.g.mode === 'duel') return s;
  if (['主公', '忠臣'].includes(p.role)) return '主忠';
  return p.role === '内奸' ? '内奸' + s : p.role || c.kingdom(s);
}
const enemies = (c, s) => others(c, s).filter(t => camp(c, t) !== camp(c, s));
const duelTargets = (c, s) => others(c, s).filter(t => c.p(t).hand.length && c.canPindian(s, t));
const slotNames = { weapon: '武器', armor: '防具', offhorse: '进攻坐骑', defhorse: '防御坐骑', treasure: '宝物' };
export const extraSkillTexts = {
  bhTiaoxin: '挑衅：出牌阶段限一次，你可以选择一名攻击范围内含你的其他角色，除非其对你使用一张【杀】，否则你弃置其一张牌。',
  bhPaoxiao: '咆哮：锁定技，①你使用【杀】无次数限制；②当你使用的【杀】被抵消后，你本回合下一次使用【杀】造成的伤害+1。',
  bhShensu: '神速：你可以：1.跳过判定阶段和摸牌阶段；2.跳过出牌阶段并弃置一张装备牌；3.跳过弃牌阶段并翻面。当你执行一项后，视为你使用一张无距离限制的【杀】。',
  bhXieju: '偕举：出牌阶段限一次，你可以选择任意名本回合成为过牌的目标的角色，这些角色依次视为使用一张【杀】。',
  bhBeishui: '背水：觉醒技，准备阶段，若你的手牌数或体力值小于2，你减1点体力上限并获得技能“清剿”，然后将“膂力”描述中的“造成伤害后”改为“造成或受到伤害后”。',
  bhQingjiao: '清剿：出牌阶段开始时，你可以弃置所有手牌，然后从牌堆或弃牌堆中随机获得八张牌名各不相同且副类别不同的牌。若如此做，结束阶段，你弃置所有牌。',
};
const isIdentity = c => !c.g.mode || c.g.mode === 'identity';
const allies = (c, s) => c.alive().filter(t => camp(c, t) === camp(c, s));
const kuijiCards = (c, s) => own(c.p(s)).filter(k => cardInfo(face(c, s, k).kind)?.type === 'basic' && ['spade', 'club'].includes(face(c, s, k).suit));
const jinggongCards = (c, s) => own(c.p(s)).filter(k => cardInfo(face(c, s, k).kind)?.type === 'equip' && !(c.handBlocked(s) && c.p(s).hand.includes(k)));
function jinggongCard(c, s, material) { return { ...virtual('sha', [face(c, s, material)]), bhJinggongOwner: s }; }
const zheng = p => p.piles?.bhZhengyue || [];
const tongye = (c, s, threshold) => c.has(s, 'bhTongye') && c.p(s).marks.bhTongyeKingdoms != null && c.p(s).marks.bhTongyeKingdoms <= threshold;
function targetedThisTurn(c) {
  if (c.g.bhTargetTurn?.serial !== (c.g.turnSerial || 0)) c.g.bhTargetTurn = { serial: c.g.turnSerial || 0, seats: [] };
  return c.g.bhTargetTurn.seats;
}
function grant(p, skill) { if (!(p.extraSkills ??= []).includes(skill)) p.extraSkills.push(skill); }
function shouhuUnlimited(c, s, card) {
  const cards = card?.subcards || (card?.id ? [card] : []), ids = c.p(s).marks.bhShouhuUnlimitedIds || [];
  return cards.length > 0 && cards.every(k => ids.includes(k.id));
}
function lijiLimit(c) {
  const turn = c.g.bhDiscardTurn;
  return turn?.serial === (c.g.turnSerial || 0) ? Math.floor(((c.g.discardSerial || 0) - turn.base) / turn.divisor) : 0;
}

export function activeSkills(c, s) {
  const p = c.p(s), out = [];
  if (ready(c, s, 'bhDuanxie') && others(c, s).some(t => !c.p(t).linked && c.canLink(t))) out.push(active('bhDuanxie', '断绁'));
  if (ready(c, s, 'bhShangyi') && others(c, s).length) out.push(active('bhShangyi', '尚义'));
  if (c.has(s, 'bhJianguo')) {
    if (!p.turnMarks.bhJianguoDraw) out.push(active('bhJianguo/draw', '谏国 · 摸一张后弃一半手牌'));
    if (!p.turnMarks.bhJianguoDiscard && c.alive().some(t => own(c.p(t)).length)) out.push(active('bhJianguo/discard', '谏国 · 弃一张后摸半数手牌'));
  }
  if (c.has(s, 'bhFenyue') && (p.turnMarks.bhFenyue || 0) < enemies(c, s).length && p.hand.length && duelTargets(c, s).length) out.push(active('bhFenyue', '奋钺'));
  if (ready(c, s, 'bhFenxun') && others(c, s).length) out.push(active('bhFenxun', '奋迅'));
  if (c.has(s, 'bhLiji') && (p.turnMarks.bhLiji || 0) < lijiLimit(c) && own(p).length && others(c, s).length) out.push(active('bhLiji', '力激'));
  if (ready(c, s, 'bhJiuxian') && p.hand.length && playable(c, s, virtual('juedou'))) out.push(active('bhJiuxian', '救陷'));
  if (ready(c, s, 'bhKuiji') && kuijiCards(c, s).length && c.canReceiveDelay(s) && !p.judges.some(k => k.kind === 'bingliang')) out.push(active('bhKuiji', '溃击'));
  if (c.has(s, 'bhJinggong') && jinggongCards(c, s).some(k => playable(c, s, jinggongCard(c, s, k), { ignoreRange: true }))) out.push(active('bhJinggong', '精弓'));
  if (ready(c, s, 'bhTiaoxin') && others(c, s).some(t => inRange(c, t, s))) out.push(active('bhTiaoxin', '挑衅'));
  if (ready(c, s, 'bhChangqu') && others(c, s).length) out.push(active('bhChangqu', '长驱'));
  if (ready(c, s, 'bhXieju') && targetedThisTurn(c).some(t => c.p(t).alive && playable(c, t, virtual('sha'), { noLimit: true }))) out.push(active('bhXieju', '偕举'));
  if (c.has(s, 'bhShouhu') && !p.turnMarks.bhShouhuUsed && playable(c, s, virtual('sha'), { noLimit: true })) out.push(active('bhShouhu', '狩虎'));
  return out;
}

function* duanxie(c, s) {
  const target = yield* seat(c, s, others(c, s).filter(t => !c.p(t).linked && c.canLink(t)), '断绁 · 横置一名其他角色');
  c.setLinked(target, true); c.setLinked(s, true); yield* c.flush();
}

function* fenming(c, s) {
  if (!c.p(s).linked || !(yield* ask(c, s, '奋命 · 弃置所有连环角色的各一张牌？'))) return;
  c.voice(s, 'bhFenming');
  for (const target of c.order(c.g.turn).filter(t => c.p(t).linked && field(c, s, t).length)) {
    const card = yield* zone(c, s, target, '奋命 · 弃置' + c.name(target) + '的一张牌');
    if (card) c.discard(card, s);
    yield* c.flush();
  }
}

function* jianguo(c, s, branch) {
  const target = yield* seat(c, s, c.alive().filter(t => branch === 'draw' || own(c.p(t)).length), '谏国 · 选择一名角色');
  c.p(s).turnMarks[branch === 'draw' ? 'bhJianguoDraw' : 'bhJianguoDiscard'] = true;
  c.voice(s, 'bhJianguo');
  if (branch === 'draw') {
    c.draw(target, 1); yield* c.flush();
    if (!c.p(target).alive) return;
    const n = Math.ceil(c.p(target).hand.length / 2);
    discard(c, yield* many(c, target, c.p(target).hand, '谏国 · 弃置一半手牌（向上取整）', n, n), target);
  } else {
    const card = yield* pick(c, target, own(c.p(target)), '谏国 · 弃置一张牌');
    c.discard(card, target); yield* c.flush();
    if (c.p(target).alive) c.draw(target, Math.ceil(c.p(target).hand.length / 2));
  }
  yield* c.flush();
}

function* shangyi(c, s) {
  const target = yield* seat(c, s, others(c, s), '尚义 · 与哪名角色互相观看手牌？');
  yield* c.choose(target, '尚义 · ' + c.name(s) + '的手牌：' + (c.p(s).hand.map(k => c.label(face(c, s, k))).join('、') || '无'), [{ value: 'done', label: '查看完毕' }]);
  const hand = c.p(target).hand, black = hand.filter(k => ['spade', 'club'].includes(face(c, target, k).suit) && c.canDiscard(s, target, k));
  const cards = yield* c.chooseCards(s, '尚义 · 对方手牌：' + hand.map(k => c.label(face(c, target, k))).join('、') + '；可弃置花色不同的黑色牌', black, {
    min: 0, max: 2, compatible: (a, b) => face(c, target, a).suit !== face(c, target, b).suit,
  });
  discard(c, cards, s); yield* c.flush();
}

function* fenyue(c, s) {
  const target = yield* seat(c, s, duelTargets(c, s), '奋钺 · 选择拼点角色');
  c.p(s).turnMarks.bhFenyue = (c.p(s).turnMarks.bhFenyue || 0) + 1;
  const result = yield* c.pindian(s, target, '奋钺');
  if (!result.won || !c.p(s).alive) return;
  const number = rank({ rank: result.fromRank });
  if (number <= 5 && c.p(target).alive) {
    const card = yield* zone(c, s, target, '奋钺 · 获得其一张牌', { gain: true });
    if (card) give(c, target, s, [card], s); yield* c.flush();
  }
  if (number <= 9) {
    const found = [...c.g.deck].reverse().find(k => k.kind === 'sha');
    if (found) give(c, s, s, [found]); yield* c.flush();
  }
  if (number <= 13 && c.p(target).alive) {
    const card = virtual('sha', [], 'thunder'), opts = { target, noLimit: true, singleTarget: true };
    if (playable(c, s, card, opts)) yield* useCard(c, s, card, opts);
  }
}

export function* useSkill(c, s, id) {
  if (!activeSkills(c, s).some(option => option.value === 'skill:' + id)) return false;
  if (id.startsWith('bhJianguo/')) { yield* jianguo(c, s, id.split('/')[1]); return true; }
  if (id === 'bhJinggong') { yield* jinggong(c, s); return true; }
  if (id === 'bhShouhu') { yield* shouhu(c, s); return true; }
  const action = { bhDuanxie: duanxie, bhShangyi: shangyi, bhFenyue: fenyue, bhFenxun: fenxun, bhLiji: liji, bhJiuxian: jiuxian, bhKuiji: kuiji, bhTiaoxin: tiaoxin, bhChangqu: changqu, bhXieju: xieju }[id];
  if (!action) return false;
  if (!['bhFenyue', 'bhLiji'].includes(id)) c.p(s).turnMarks[id] = true;
  c.voice(s, id); yield* action(c, s); return true;
}

function* guangao(c, source, d) {
  for (const owner of owners(c, 'bhGuangao')) {
    const candidates = (owner === source ? c.alive() : [owner]).filter(t => c.canAddTarget(source, t, d.card, d.targets));
    const target = yield* seat(c, owner, candidates, '犷骜 · 可为此杀增加一名合法目标', true);
    if (target == null) continue;
    c.voice(owner, 'bhGuangao'); d.targets.push(target);
    if (c.p(owner).hand.length % 2 === 0) {
      c.draw(owner, 1); (d.card.bhGuangaoOwners ??= []).push(owner); d.card.bhGuangaoDeclaration = d;
      yield* c.flush();
    }
  }
}

function* guangaoEffects(c, d) {
  const card = d.card;
  if (card?.bhGuangaoOwners) {
    const owners = card.bhGuangaoOwners; delete card.bhGuangaoOwners;
    for (const owner of owners) if (c.p(owner).alive) {
      const targets = card.bhGuangaoDeclaration.targets.filter(t => c.p(t).alive);
      const cancelled = yield* manySeats(c, owner, targets, '犷骜 · 可令此杀对任意名目标无效', targets.length);
      (card.bhGuangaoNull ??= []).push(...cancelled);
    }
  }
  if (card?.bhGuangaoNull?.includes(d.target)) d.cancelled = true;
}

function* xieju(c, s) {
  const targets = yield* manySeats(c, s, targetedThisTurn(c).filter(t => c.p(t).alive), '偕举 · 选择本回合成为过牌目标的角色', c.alive().length);
  for (const target of c.order(c.g.turn).filter(t => targets.includes(t))) {
    const card = virtual('sha');
    if (playable(c, target, card, { noLimit: true })) yield* useCard(c, target, card, { noLimit: true });
  }
}

function* luli(c, s) {
  const p = c.p(s), used = perTurn(c, s).bhLuli || 0;
  if (used >= (p.marks.bhQiujue && c.g.turn === s ? 2 : 1)) return;
  const options = [];
  if (p.hand.length < p.hp) options.push({ value: 'draw', label: '将手牌摸至体力值' });
  if (p.hp < Math.min(p.maxHp, p.hand.length)) options.push({ value: 'heal', label: '将体力回复至手牌数' });
  if (!options.length) return;
  const choice = yield* c.choose(s, '膂力 · 可以选择一项', [...options, { value: 'pass', label: '不发动' }]);
  if (choice === 'pass') return;
  perTurn(c, s).bhLuli = used + 1; c.voice(s, 'bhLuli');
  if (choice === 'draw') c.draw(s, p.hp - p.hand.length); else yield* c.recover(s, p.hand.length - p.hp);
  yield* c.flush();
}

function* awakenWenyang(c, s, second) {
  const p = c.p(s), key = second ? 'bhBeishui' : 'bhQiujue';
  if (p.marks[key] || (second ? p.hand.length >= 2 && p.hp >= 2 : Math.abs(p.hand.length - p.hp) < 3)) return;
  p.marks[key] = true; c.voice(s, key); yield* c.loseMaxHp(s);
  if (p.alive) grant(p, second ? 'bhQingjiao' : 'bhBeishui');
  yield* c.flush();
}

function* qingjiao(c, s) {
  if (!(yield* ask(c, s, '清剿 · 弃置所有手牌，随机获得八张不同牌名及装备副类别的牌？'))) return;
  c.voice(s, 'bhQingjiao'); c.p(s).turnMarks.bhQingjiaoClear = true;
  discard(c, [...c.p(s).hand], s); yield* c.flush();
  const chosen = [], names = new Set(), slots = new Set();
  let available = [...c.g.deck, ...c.g.discard];
  while (chosen.length < 8) {
    available = available.filter(k => !names.has(cardInfo(k.kind)?.name || k.kind) && (cardInfo(k.kind)?.type !== 'equip' || !slots.has(equipmentSlot(k))));
    if (!available.length) break;
    const card = available[c.random(available.length)]; chosen.push(card); names.add(cardInfo(card.kind)?.name || card.kind);
    if (cardInfo(card.kind)?.type === 'equip') slots.add(equipmentSlot(card));
  }
  give(c, s, s, chosen); yield* c.flush();
}

function* weiwei(c, source, d) {
  if (d.card.kind === 'wuxie') return;
  for (const owner of owners(c, 'bhWeiwei')) {
    if (owner === source || !d.targets.includes(owner) || perTurn(c, owner).bhWeiwei || !(yield* ask(c, owner, '维卫 · 与使用者各摸两张牌并交换一张手牌？'))) continue;
    perTurn(c, owner).bhWeiwei = true; c.voice(owner, 'bhWeiwei'); c.draw(owner, 2); c.draw(source, 2); yield* c.flush();
    if (!c.p(owner).alive || !c.p(source).alive || !c.p(owner).hand.length || !c.p(source).hand.length) continue;
    const a = yield* pick(c, owner, c.p(owner).hand, '维卫 · 选择交给对方的手牌');
    const b = yield* pick(c, source, c.p(source).hand, '维卫 · 选择交给对方的手牌');
    c.remove(a); c.remove(b); c.gain(source, a); c.gain(owner, b);
    (d.card.bhWeiweiUses ??= []).push({ owner, receivedId: b.id });
    (c.g.bhWeiweiDebts ??= []).push({ owner, target: source, cardId: a.id, serial: c.g.turnSerial || 0, lost: false });
    yield* c.flush();
  }
}

function* useWeiweiCards(c, card) {
  const uses = card.bhWeiweiUses || []; delete card.bhWeiweiUses;
  for (const { owner, receivedId } of uses) {
    const received = c.p(owner).hand.find(k => k.id === receivedId);
    if (c.p(owner).alive && received && playable(c, owner, received) && (yield* ask(c, owner, '维卫 · 使用对方交给你的牌？'))) yield* useCard(c, owner, received, { cancellable: true });
  }
}

function* settleWeiwei(c) {
  const debts = (c.g.bhWeiweiDebts || []).filter(debt => debt.serial === (c.g.turnSerial || 0));
  c.g.bhWeiweiDebts = (c.g.bhWeiweiDebts || []).filter(debt => !debts.includes(debt));
  for (const debt of debts) if (!debt.lost && c.p(debt.owner).alive && c.p(debt.target).alive && c.p(debt.target).hand.some(k => k.id === debt.cardId) && (yield* ask(c, debt.owner, '维卫 · 对方未失去收到的牌，对其造成1点伤害？'))) yield* damage(c, debt.owner, debt.target);
}

function refreshShouhu(c) {
  const s = c.g.turn;
  if (!c.g.inPlay || s == null || !c.has(s, 'bhShouhu')) return;
  const p = c.p(s), current = others(c, s).filter(t => inRange(c, s, t)), previous = p.turnMarks.bhShouhuInRange;
  if (previous && current.some(t => !previous.includes(t))) delete p.turnMarks.bhShouhuUsed;
  p.turnMarks.bhShouhuInRange = current;
}

function* shouhu(c, s) {
  const state = { owner: s, targets: [], dying: [] }, card = { ...virtual('sha'), bhShouhuState: state };
  let committed = false;
  yield* useCard(c, s, card, { noLimit: true, singleTarget: true, cancellable: true, confirmUse: function* (targets) {
    committed = true; state.targets = [...targets]; c.p(s).turnMarks.bhShouhuUsed = true; c.voice(s, 'bhShouhu'); refreshShouhu(c); return true;
  } });
  if (!committed || !c.p(s).alive) return;
  const distances = c.p(s).turnMarks.bhShouhuDistances ??= {};
  for (const target of state.targets) distances[target] = (distances[target] || 0) + 1;
  refreshShouhu(c);
  for (const target of state.dying) {
    const cards = c.draw(s, c.p(s).maxHp);
    (c.p(s).marks.bhShouhuUnlimitedIds ??= []).push(...cards.map(k => k.id));
    yield* c.flush();
  }
}

function fieldMoves(c) {
  const moves = [];
  for (const from of c.alive()) for (const card of [...c.p(from).equip, ...c.p(from).judges]) {
    const equip = c.p(from).equip.includes(card), slot = equipmentSlot(card);
    const targets = others(c, from).filter(to => equip ? c.slotAvailable(to, slot) && !c.p(to).equip.some(k => equipmentSlot(k) === slot) : c.canReceiveDelay(to) && !c.p(to).judges.some(k => k.kind === card.kind));
    if (targets.length) moves.push({ from, card, equip, targets });
  }
  return moves;
}

function* ningzhun(c, s) {
  const turn = perTurn(c, s); turn.bhNingzhunProgress = (turn.bhNingzhunProgress || 0) + 1;
  if (turn.bhNingzhunProgress < 2) return;
  const used = turn.bhNingzhunUsed ??= [], moves = fieldMoves(c);
  const options = [{ value: 'less', label: '攻击范围-1' }, { value: 'more', label: '攻击范围+1' }, ...(moves.length ? [{ value: 'move', label: '移动场上一张牌' }] : [])].filter(o => !used.includes(o.value));
  const choice = yield* c.choose(s, '凝准 · 可以选择一项', [...options, { value: 'pass', label: '不发动' }]);
  if (choice === 'pass') return;
  c.voice(s, 'bhNingzhun'); used.push(choice); turn.bhNingzhunProgress = 0;
  if (choice === 'less' || choice === 'more') c.p(s).marks.bhNingzhunRange = (c.p(s).marks.bhNingzhunRange || 0) + (choice === 'less' ? -1 : 1);
  else {
    const card = yield* pick(c, s, moves.map(move => move.card), '凝准 · 选择要移动的场上牌');
    const move = moves.find(move => move.card === card), to = yield* seat(c, s, move.targets, '凝准 · 选择移入的角色');
    c.remove(card, s); c.placeFieldCard(to, move.equip ? 'equip' : 'judges', card); yield* c.flush();
  }
  if (used.length >= 2) turn.bhNingzhunUsed = [];
  refreshShouhu(c);
}

function* updateTongye(c, s) {
  const count = new Set(c.alive().map(t => c.kingdom(t))).size;
  c.p(s).marks.bhTongyeKingdoms = count; c.voice(s, 'bhTongye');
  if (count <= 1) yield* c.recover(s, 3);
}

function* changqu(c, s) {
  const around = c.order(s).filter(t => t !== s);
  const direction = yield* c.choose(s, '长驱 · 从上家还是下家开始？', [{ value: 'next', label: '下家 ' + c.name(around[0]) }, { value: 'previous', label: '上家 ' + c.name(around.at(-1)) }]);
  const terminal = yield* seat(c, s, around, '长驱 · 选择终止角色');
  const ordered = direction === 'next' ? around : [...around].reverse();
  const path = ordered.slice(0, ordered.indexOf(terminal) + 1); let payments = 0;
  for (const target of path) {
    if (!c.p(s).alive) break;
    if (!c.p(target).alive) continue;
    const count = Math.max(1, payments), options = [{ value: 'harm', label: '横置，下一次属性伤害+' + count }];
    if (c.p(target).hand.length >= count) options.unshift({ value: 'give', label: '交给其' + count + '张手牌并传递' });
    const choice = yield* c.choose(target, '长驱 · 请选择', options);
    if (choice === 'give') {
      const cards = yield* many(c, target, c.p(target).hand, '长驱 · 交出手牌', count, count);
      give(c, target, s, cards); payments++; yield* c.flush();
    } else {
      c.p(target).marks.bhChangqu = (c.p(target).marks.bhChangqu || 0) + count;
      c.setLinked(target, true); yield* c.flush(); break;
    }
  }
}

function* orderZheng(c, s, cards) {
  const remaining = [...cards], ordered = [];
  while (remaining.length) {
    const card = yield* pick(c, s, remaining, '征越 · 依次选择征的顺序（先选者在前）');
    remaining.splice(remaining.indexOf(card), 1); ordered.push(card);
  }
  return ordered;
}

function* startZheng(c, s) {
  if (zheng(c.p(s)).length) return;
  const max = Math.min(5, c.g.deck.length + c.g.discard.length);
  if (!max) return;
  const count = Number(yield* c.choose(s, '征越 · 将牌堆顶多少张牌置为征？', Array.from({ length: max + 1 }, (_, n) => ({ value: String(n), label: n ? n + '张' : '不发动' }))));
  if (!count) return;
  c.voice(s, 'bhZhengyue');
  const cards = Array.from({ length: count }, () => c.takeTop());
  c.toPile(s, 'bhZhengyue', yield* orderZheng(c, s, cards)); yield* c.flush();
}

function* finishZheng(c, s, d) {
  const first = zheng(c.p(s))[0], card = d.card;
  const same = first && ((card.suit && card.suit === first.suit) || (rank(card) && rank(card) === rank(first)) || cardInfo(card.kind)?.name === cardInfo(first.kind)?.name);
  if (same) {
    c.voice(s, 'bhZhengyue'); c.discard(first, s); c.draw(s, 2); yield* c.flush(); return;
  }
  const available = [...c.g.discard, ...c.g.players.flatMap(p => [...p.equip, ...p.judges])];
  let cards = (card.subcards || (card.id ? [card] : [])).map(k => available.find(v => v.id === k.id)).filter(Boolean);
  const room = 5 - zheng(c.p(s)).length;
  if (!cards.length || room <= 0) return;
  if (cards.length > room) cards = yield* many(c, s, cards, '征越 · 选择能放入剩余位置的牌', room, room);
  c.voice(s, 'bhZhengyue'); c.toPile(s, 'bhZhengyue', cards);
  perTurn(c, s).bhZhengyueAdds = (perTurn(c, s).bhZhengyueAdds || 0) + cards.length;
  yield* c.flush();
  const pile = zheng(c.p(s));
  if (pile.length > 1 && (yield* ask(c, s, '征越 · 调整征的顺序？'))) {
    const ordered = yield* orderZheng(c, s, pile); pile.splice(0, pile.length, ...ordered);
  }
}

function cuoruiSecond(c, s, first) { return (isIdentity(c) ? others(c, s) : enemies(c, s)).filter(t => t !== first); }
function* cuorui(c, s) {
  const first = yield* seat(c, s, c.alive().filter(t => (isIdentity(c) ? c.distance(s, t) <= 1 : allies(c, s).includes(t)) && field(c, s, t, { judge: true }).length && cuoruiSecond(c, s, t).length), '挫锐 · 可先弃置一名角色区域内的一张牌', true);
  if (first == null) return;
  const cost = yield* zone(c, s, first, '挫锐 · 选择弃置的牌', { judge: true });
  const red = isRed(face(c, first, cost)); c.voice(s, 'bhCuorui'); c.discard(cost, s); yield* c.flush();
  const target = yield* seat(c, s, cuoruiSecond(c, s, first), '挫锐 · 选择另一名其他角色');
  if (target == null) return;
  const branch = yield* c.choose(s, '挫锐 · 请选择', [{ value: 'equip', label: '弃至多两张同色装备牌' }, { value: 'hand', label: '展示至多两张手牌并获得同色牌' }]);
  if (branch === 'equip') {
    const cards = c.p(target).equip.filter(k => isRed(face(c, target, k)) === red && c.canDiscard(s, target, k));
    discard(c, yield* many(c, s, cards, '挫锐 · 选择至多两张同色装备', 0, 2), s);
  } else {
    const cards = yield* c.chooseCards(s, '挫锐 · 选择至多两张手牌展示', c.p(target).hand, { min: 0, max: 2, hidden: c.p(target).hand });
    show(c, target, cards.map(k => face(c, target, k)));
    give(c, target, s, cards.filter(k => isRed(face(c, target, k)) === red), s);
  }
  yield* c.flush();
}

function* kuiji(c, s) {
  const material = yield* pick(c, s, kuijiCards(c, s), '溃击 · 选择置入判定区的黑色基本牌');
  const declared = face(c, s, material);
  c.remove(material); c.placeFieldCard(s, 'judges', { ...declared, kind: 'bingliang', name: '兵粮寸断', originalKind: declared.originalKind || declared.kind });
  c.draw(s, 1); yield* c.flush();
  const pool = isIdentity(c) ? c.alive() : enemies(c, s), maximum = Math.max(...pool.map(t => c.p(t).hp));
  const target = yield* seat(c, s, pool.filter(t => t !== s && c.p(t).hp === maximum), '溃击 · 可对体力最大的其他角色造成2点伤害', true);
  if (target == null) return;
  const frame = { owner: s, target, dying: false }; (c.g.bhKuijiStack ??= []).push(frame);
  try { yield* damage(c, s, target, 2); } finally { c.g.bhKuijiStack.splice(c.g.bhKuijiStack.indexOf(frame), 1); }
  if (!frame.dying || !c.p(s).alive) return;
  const wounded = (isIdentity(c) ? c.alive() : allies(c, s)).filter(t => t !== target && c.p(t).hp < c.p(t).maxHp);
  const minimum = Math.min(...wounded.map(t => c.p(t).hp));
  const heal = yield* seat(c, s, wounded.filter(t => c.p(t).hp === minimum), '溃击 · 可令体力最少的另一名受伤角色回复1点体力', true);
  if (heal != null) yield* c.recover(heal);
}

function* jinggong(c, s) {
  const material = yield* pick(c, s, jinggongCards(c, s).filter(k => playable(c, s, jinggongCard(c, s, k), { ignoreRange: true })), '精弓 · 选择当杀使用的装备牌');
  if (!material) return;
  yield* useCard(c, s, jinggongCard(c, s, material), { ignoreRange: true, cancellable: true, conversionSkill: 'bhJinggong', confirmUse: function* () { c.remove(material); return true; } });
}

export function respondOptions(c, s, kind, opts = {}) {
  return kind === 'sha' && opts.forUse && c.has(s, 'bhJinggong') && jinggongCards(c, s).some(k => c.cardAllowed(s, jinggongCard(c, s, k), 'use')) ? [active('bhJinggong', '精弓 · 装备牌当杀使用')] : [];
}

export function* respondSkill(c, s, kind, value, opts = {}) {
  if (kind !== 'sha' || !opts.forUse || value !== 'skill:bhJinggong') return null;
  const material = yield* pick(c, s, jinggongCards(c, s).filter(k => c.cardAllowed(s, jinggongCard(c, s, k), 'use')), '精弓 · 选择当杀使用的装备牌');
  if (!material) return null;
  const card = jinggongCard(c, s, material); c.voice(s, 'bhJinggong'); c.remove(material); yield* c.flush(); return card;
}

function* xiaojun(c, s, d) {
  if (d.card.kind === 'wuxie' || cardInfo(d.card.kind)?.type === 'equip' || d.targets.length !== 1) return;
  const target = d.targets[0], p = c.p(target), n = Math.floor(p.hand.length / 2);
  if (!n || !(yield* ask(c, s, '骁隽 · 弃置目标一半的手牌（向下取整）？'))) return;
  c.voice(s, 'bhXiaojun');
  const cards = yield* c.chooseCards(s, '骁隽 · 选择要弃置的手牌', p.hand, { min: n, max: n, hidden: target === s ? [] : p.hand });
  const matched = cards.some(k => face(c, target, k).suit === d.card.suit);
  discard(c, cards, s); yield* c.flush();
  if (matched && c.p(s).hand.length) c.discard(yield* pick(c, s, c.p(s).hand, '骁隽 · 弃置一张手牌'), s);
  yield* c.flush();
}

function* tiaoxin(c, s) {
  const target = yield* seat(c, s, others(c, s).filter(t => inRange(c, t, s)), '挑衅 · 选择攻击范围包含你的角色');
  const card = yield* respond(c, target, 'sha', '挑衅 · 对' + c.name(s) + '使用杀，或被弃置一张牌', { forUse: true, target: s, source: s });
  if (card) yield* useProvidedSlash(c, target, s, card, { noLimit: true });
  else { const taken = yield* zone(c, s, target, '挑衅 · 弃置其一张牌'); if (taken) c.discard(taken, s); yield* c.flush(); }
}

function* shensu(c, s, d) {
  const option = ['judge', 'play', 'discard'].indexOf(d.phase);
  const equip = own(c.p(s)).filter(k => cardInfo(face(c, s, k).kind)?.type === 'equip');
  const card = virtual('sha'), opts = { noLimit: true, ignoreRange: true, singleTarget: true };
  const targets = others(c, s).filter(t => playable(c, s, card, { ...opts, target: t }));
  if (option < 0 || (option === 1 && !equip.length) || !targets.length || !(yield* ask(c, s, '神速 · ' + ['跳过判定和摸牌阶段', '弃装备并跳过出牌阶段', '翻面并跳过弃牌阶段'][option] + '，视为使用杀？'))) return;
  const material = option === 1 ? yield* pick(c, s, equip, '神速 · 弃置一张装备牌') : null;
  const target = yield* seat(c, s, targets, '神速 · 选择杀的目标');
  c.voice(s, 'bhShensu'); d.skip = true; if (option === 0) d.skipDraw = true;
  if (material) { c.discard(material, s); yield* c.flush(); }
  if (option === 2) yield* c.turnOver(s);
  if (c.p(s).alive && c.p(target).alive) yield* useCard(c, s, card, { ...opts, target });
}

function* fenxun(c, s) {
  const target = yield* seat(c, s, others(c, s), '奋迅 · 选择本回合距离视为1的角色');
  c.p(s).turnMarks.bhFenxunTarget = target;
  delete c.p(s).turnMarks.bhFenxunHurt;
}

function* duanbing(c, s, d) {
  const target = yield* seat(c, s, others(c, s).filter(t => c.distance(s, t) === 1 && c.canAddTarget(s, t, d.card, d.targets)), '短兵 · 可额外指定一名距离为1的角色', true);
  if (target != null) { c.voice(s, 'bhDuanbing'); d.targets.push(target); }
}

function* dufeng(c, s) {
  const p = c.p(s), slots = Object.keys(slotNames).filter(slot => c.slotAvailable(s, slot));
  const choices = [{ value: 'hp', label: '失去1点体力' }];
  if (slots.length) choices.push({ value: 'slot', label: '废除一个装备栏' }, { value: 'both', label: '失去体力并废除装备栏' });
  c.voice(s, 'bhDufeng');
  const choice = yield* c.choose(s, '独锋 · 至少选择一项', choices);
  if (choice !== 'slot') yield* c.loseHp(s);
  if (!p.alive) return;
  if (choice !== 'hp') {
    const slot = yield* c.choose(s, '独锋 · 废除哪一个装备栏？', slots.map(value => ({ value, label: slotNames[value] })));
    (p.disabledSlots ??= []).push(slot);
    discard(c, p.equip.filter(k => equipmentSlot(k) === slot), s);
    yield* c.flush();
  }
  const x = Math.min(p.maxHp, (p.disabledSlots?.length || 0) + p.maxHp - p.hp);
  p.turnMarks.bhDufengBonus = x - 1;
  c.draw(s, x); yield* c.flush();
}

function* liji(c, s) {
  const card = yield* pick(c, s, own(c.p(s)), '力激 · 弃置一张牌');
  const target = yield* seat(c, s, others(c, s), '力激 · 对一名其他角色造成1点伤害');
  c.p(s).turnMarks.bhLiji = (c.p(s).turnMarks.bhLiji || 0) + 1;
  c.discard(card, s); yield* c.flush(); yield* damage(c, s, target);
}

function* fenyin(c, d) {
  const owner = c.g.turn;
  if (owner == null || !c.has(owner, 'bhFenyin')) return;
  const used = perTurn(c, owner).bhFenyinSuits ??= [];
  for (const card of d.cards) {
    if (!card.suit || used.includes(card.suit)) continue;
    used.push(card.suit); c.voice(owner, 'bhFenyin'); c.draw(owner, 1);
    yield* c.flush();
  }
}

function* fengshi(c, s, d) {
  for (const target of d.targets.filter(t => t !== s && c.p(t).alive && !inRange(c, t, s))) {
    const cards = c.p(target).equip.filter(k => ['armor', 'defhorse'].includes(equipmentSlot(k)) && c.canDiscard(s, target, k));
    const card = yield* pick(c, s, cards, '锋矢 · 可弃置目标的防具或防御坐骑', true);
    if (card) { c.voice(s, 'bhFengshi'); c.discard(card, s); yield* c.flush(); }
  }
}

function* chuanxin(c, s, d) {
  if (d.cancelled || d.chain || d.card?.bhUser !== s || !['sha', 'juedou'].includes(d.card.kind) || !(yield* ask(c, s, '穿心 · 防止此伤害，令目标弃装备失体力或弃手牌封技？'))) return;
  d.cancelled = true; c.voice(s, 'bhChuanxin');
  const p = c.p(d.target), options = [{ value: 'equip', label: '弃置全部装备并失去1点体力' }];
  if (p.hand.length >= 2) options.push({ value: 'hand', label: '弃置两张手牌，本回合非锁定技失效' });
  const choice = yield* c.choose(d.target, '穿心 · 请选择', options);
  if (choice === 'equip') { discard(c, [...p.equip], d.target); yield* c.flush(); yield* c.loseHp(d.target); }
  else {
    discard(c, yield* many(c, d.target, p.hand, '穿心 · 弃置两张手牌', 2, 2), d.target);
    p.marks.jieNonLockedBan = true;
    yield* c.flush();
  }
}

function* jiuxian(c, s) {
  const n = Math.ceil(c.p(s).hand.length / 2);
  const cards = yield* many(c, s, c.p(s).hand, '救陷 · 重铸一半手牌（向上取整）', n, n);
  discard(c, cards, s); c.draw(s, n); yield* c.flush();
  const card = virtual('juedou'); card.bhJiuxianOwner = s;
  if (playable(c, s, card)) yield* useCard(c, s, card);
}

function* jiuxianRecover(c, s, d) {
  if (!c.p(d.target).alive) return;
  const choices = c.alive().filter(t => t !== d.target && c.p(t).hp < c.p(t).maxHp && inRange(c, d.target, t));
  const target = yield* seat(c, s, choices, '救陷 · 可令目标攻击范围内的另一名角色回复1点体力', true);
  if (target != null) yield* c.recover(target);
}

function* zhantao(c, s, d) {
  if (d.source == null || !c.p(d.source).alive || !rank(d.card)) return;
  for (const owner of owners(c, 'bhZhantao')) {
    if (owner === d.source || (owner !== s && !inRange(c, owner, s)) || !(yield* ask(c, owner, '斩涛 · 判定，若点数更大则对伤害来源使用杀？'))) continue;
    c.voice(owner, 'bhZhantao'); const result = yield* judge(c, owner, '斩涛');
    if (!result || rank(result) <= rank(d.card)) continue;
    const card = virtual('sha'), opts = { target: d.source, noLimit: true, singleTarget: true };
    if (playable(c, owner, card, opts)) yield* useCard(c, owner, card, opts);
  }
}

function* anjing(c, s) {
  if (perTurn(c, s).bhAnjing) return;
  const number = (c.p(s).marks.bhAnjingCount || 0) + 1;
  const targets = yield* manySeats(c, s, c.alive().filter(t => c.p(t).hp < c.p(t).maxHp), '安境 · 可令至多' + number + '名受伤角色摸牌', number);
  if (!targets.length) return;
  c.voice(s, 'bhAnjing'); perTurn(c, s).bhAnjing = true; c.p(s).marks.bhAnjingCount = number;
  for (const target of c.order(c.g.turn).filter(t => targets.includes(t))) { c.draw(target, 1); yield* c.flush(); }
  const live = targets.filter(t => c.p(t).alive), hp = Math.min(...live.map(t => c.p(t).hp));
  for (const target of live.filter(t => c.p(t).hp === hp)) yield* c.recover(target);
}

function* zhulie(c, s, d) {
  for (const target of [...d.targets].filter(t => t !== s && c.p(t).alive && !inRange(c, s, t))) {
    c.voice(s, 'bhZhulie'); d.noShaCount = true;
    const result = yield* judge(c, s, '追猎');
    if (result && ['weapon', 'offhorse', 'defhorse'].includes(cardInfo(result.kind)?.slot)) (d.card.bhZhulieTargets ??= []).push(target);
    else yield* c.loseHp(s);
    if (!c.p(s).alive) break;
  }
}

function* qingshi(c, s, d) {
  const count = perTurn(c, s).bhUsedCards;
  if (count !== c.p(s).hand.length || (d.card.kind !== 'sha' && !['trick', 'delay'].includes(cardInfo(d.card.kind)?.type))) return;
  const target = yield* seat(c, s, d.targets.filter(t => t !== s && c.p(t).alive), '倾势 · 可对一名其他目标造成1点伤害', true);
  if (target != null) { c.voice(s, 'bhQingshi'); yield* damage(c, s, target); }
}

function* hanyong(c, s, d) {
  const card = d.card, p = c.p(s);
  if (p.hp >= p.maxHp || !(card.kind === 'nanman' || card.kind === 'wanjian' || (card.kind === 'sha' && card.suit === 'spade' && (!card.nature || card.nature === 'normal')))) return;
  if (!(yield* ask(c, s, '悍勇 · 令此牌伤害+1？'))) return;
  c.voice(s, 'bhHanyong'); card.bhHanyong = true;
  if (p.hp > (c.g.round || 1)) p.marks.bhRanshang = (p.marks.bhRanshang || 0) + 1;
}

export const ignoreSlashRange = (c, s, target, card) => c.has(s, 'bhZhulie') || card?.bhJinggongOwner === s;
export const ignoresCardLimit = (c, s, target, card) => (c.has(s, 'bhZhulie') && card.kind === 'sha' && !inRange(c, s, target)) || shouhuUnlimited(c, s, card);
export const freeSlash = (c, s, card) => c.has(s, 'bhPaoxiao') && card.kind === 'sha';
export const cardAllowed = (c, s, card, mode) => mode !== 'use' || (perTurn(c, s).bhZhengyueAdds || 0) < 2;
export const fixedDistance = (c, s, t) => c.p(s).turnMarks.bhFenxunTarget === t ? 1 : undefined;
export const distanceBonus = (c, s, t) => (c.p(s).turnMarks.bhShouhuDistances?.[t] || 0) - (c.has(s, 'bhZhijue') && !perTurn(c, s).bhZhijueDisabled ? 2 : 0);
export const rangeBonus = (c, s) => (c.g.inPlay && c.g.turn === s ? c.p(s).turnMarks.bhDufengBonus || 0 : 0) + (tongye(c, s, 3) ? 3 : 0) + (c.p(s).marks.bhNingzhunRange || 0);
export const shaLimitBonus = (c, s) => c.g.inPlay && c.g.turn === s ? (c.p(s).turnMarks.bhDufengBonus || 0) + (tongye(c, s, 2) ? 3 : 0) : 0;
export const handLimitBonus = (c, s) => tongye(c, s, 4) ? 3 : 0;

export function* heroHook(c, event, s, d = {}) {
  const p = c.p(s), m = p.turnMarks;
  refreshShouhu(c);
  if (event === 'gameStart' && c.has(s, 'bhTongye')) yield* updateTongye(c, s);
  if (event === 'death') for (const owner of owners(c, 'bhTongye')) if (owner !== s) yield* updateTongye(c, owner);
  if (event === 'drawPhase' && !d.skip && tongye(c, s, 4)) d.count += 4 - p.marks.bhTongyeKingdoms;
  if (event === 'turnStart' && c.has(s, 'bhZhengyue')) yield* startZheng(c, s);
  if (event === 'preparePhase' && c.has(s, 'bhBeishui')) yield* awakenWenyang(c, s, true);
  if (event === 'turnBeginning') c.g.bhDiscardTurn = { serial: c.g.turnSerial || 0, base: c.g.discardSerial || 0, divisor: c.alive().length < 5 ? 4 : 8 };
  if (event === 'enterPlayPhase') {
    for (const key of ['bhDuanxie', 'bhShangyi', 'bhFenyue', 'bhJianguoDraw', 'bhJianguoDiscard', 'bhFenxun', 'bhLiji', 'bhJiuxian', 'bhDufengBonus', 'bhKuiji', 'bhTiaoxin', 'bhChangqu', 'bhXieju', 'bhShouhuUsed', 'bhShouhuInRange']) delete m[key];
    if (c.has(s, 'bhDufeng')) yield* dufeng(c, s);
    if (c.has(s, 'bhCuorui')) yield* cuorui(c, s);
    if (c.has(s, 'bhQingjiao')) yield* qingjiao(c, s);
  }
  if (event === 'beforePhase' && !d.skip && c.has(s, 'bhShensu')) yield* shensu(c, s, d);
  if (event === 'useCard') {
    d.card.bhUser = s;
    if (c.g.turn === s) {
      const turn = perTurn(c, s); turn.bhUsedCards = (turn.bhUsedCards || 0) + 1;
      const types = turn.bhChenyongTypes ??= []; if (!types.includes(category(d.card))) types.push(category(d.card));
    }
    if (c.has(s, 'bhDuanbing') && d.card.kind === 'sha') yield* duanbing(c, s, d);
    if (d.card.kind === 'sha') yield* guangao(c, s, d);
    if (c.has(s, 'bhPaoxiao') && d.card.kind === 'sha' && perTurn(c, s).bhPaoxiaoNext) { d.card.bhPaoxiaoBonus = perTurn(c, s).bhPaoxiaoNext; delete perTurn(c, s).bhPaoxiaoNext; }
  }
  if (event === 'slashDodged' && c.has(s, 'bhPaoxiao')) { c.voice(s, 'bhPaoxiao'); perTurn(c, s).bhPaoxiaoNext = (perTurn(c, s).bhPaoxiaoNext || 0) + 1; }
  if (event === 'cardsEnteredDiscard') yield* fenyin(c, d);
  if (event === 'targetsSpecified') {
    if (d.card.bhShouhuState) d.card.bhShouhuState.targets = [...d.targets];
    if (c.has(s, 'bhZhulie') && d.card.kind === 'sha') yield* zhulie(c, s, d);
    if (c.has(s, 'bhQingshi') && c.g.turn === s) yield* qingshi(c, s, d);
    if (c.has(s, 'bhHanyong')) yield* hanyong(c, s, d);
    if (c.has(s, 'bhFengshi') && d.card.kind === 'sha') yield* fengshi(c, s, d);
    if (c.has(s, 'bhXiaojun')) yield* xiaojun(c, s, d);
    yield* weiwei(c, s, d);
  }
  if (event === 'beforeCardEffect') yield* guangaoEffects(c, d);
  if (event === 'slashTarget' && c.has(s, 'bhNiaoxiang') && inRange(c, d.target, s)) {
    c.voice(s, 'bhNiaoxiang'); d.dodgeRequired = Math.max(2, d.dodgeRequired || 1);
  }
  if (event === 'slashTarget' && c.has(s, 'bhDuanbing') && c.distance(s, d.target) === 1) { c.voice(s, 'bhDuanbing'); d.dodgeRequired = Math.max(2, d.dodgeRequired || 1); }
  if (event === 'beforeDealDamage' && !d.chain) {
    if (d.card?.bhJinggongOwner === s) d.amount = Math.min(5, c.distance(s, d.target));
    if (d.card?.bhPaoxiaoBonus) d.amount += d.card.bhPaoxiaoBonus;
    if (d.card?.bhZhulieTargets?.includes(d.target)) d.amount = Math.max(d.amount, c.p(d.target).hp);
    if (d.card?.bhHanyong) d.amount++;
    if (c.g.inPlay && c.g.turn === s && c.has(s, 'bhChuanxin')) yield* chuanxin(c, s, d);
  }
  if (event === 'damageLanded' && d.source != null && c.p(d.source).turnMarks.bhFenxunTarget === s) c.p(d.source).turnMarks.bhFenxunHurt = true;
  if (event === 'damageLanded' && !d.chain && p.hp <= 0 && d.card?.bhShouhuState) (c.g.bhShouhuDamageFrames ??= []).push({ target: s, source: d.source, card: d.card, state: d.card.bhShouhuState });
  if (event === 'dying') {
    const frame = (c.g.bhShouhuDamageFrames || []).findLast(f => f.target === s && f.source === d.source);
    if (frame && !frame.state.dying.includes(s)) frame.state.dying.push(s);
  }
  if (event === 'damageFinished') c.g.bhShouhuDamageFrames = (c.g.bhShouhuDamageFrames || []).filter(f => f.card !== d.card || f.target !== s);
  if (event === 'afterDealDamage') {
    if (d.card?.bhJiuxianOwner === s) yield* jiuxianRecover(c, s, d);
    if (c.has(s, 'bhAnjing')) yield* anjing(c, s);
    if (c.has(s, 'bhLuli')) yield* luli(c, s);
    if (c.has(s, 'bhZhijue') && !perTurn(c, s).bhZhijueDisabled && p.hand.length < p.maxHp) {
      perTurn(c, s).bhZhijueDisabled = true; c.voice(s, 'bhZhijue'); c.draw(s, p.maxHp - p.hand.length); yield* c.flush();
    }
  }
  if (event === 'afterDamage') {
    yield* zhantao(c, s, d);
    if (p.marks.bhBeishui && c.has(s, 'bhLuli')) yield* luli(c, s);
    if (c.has(s, 'bhBaobian') && (p.marks.bhBaobian || 0) < 3) {
      const id = ['bhTiaoxin', 'bhPaoxiao', 'bhShensu'][p.marks.bhBaobian || 0];
      p.marks.bhBaobian = (p.marks.bhBaobian || 0) + 1; c.voice(s, 'bhBaobian');
      if (!(p.extraSkills ??= []).includes(id)) p.extraSkills.push(id);
    }
  }
  if (event === 'loseCards') for (const debt of c.g.bhWeiweiDebts || []) if (debt.target === s && d.cards.some(k => k.id === debt.cardId)) debt.lost = true;
  if (event === 'dying') for (const frame of c.g.bhKuijiStack || []) if (frame.target === s) frame.dying = true;
  if (event === 'afterDamage' && c.has(s, 'bhRanshang') && d.nature === 'fire') {
    c.voice(s, 'bhRanshang'); p.marks.bhRanshang = (p.marks.bhRanshang || 0) + d.amount;
  }
  if (event === 'beforeDamage' && !d.cancelled && d.amount > 0 && ['fire', 'thunder'].includes(d.nature) && p.marks.bhChangqu) { d.amount += p.marks.bhChangqu; delete p.marks.bhChangqu; }
  if (event === 'endPhase') {
    if (m.bhQingjiaoClear) { delete m.bhQingjiaoClear; discard(c, own(p), s); yield* c.flush(); }
    if (c.has(s, 'bhFenming')) yield* fenming(c, s);
    const count = perTurn(c, s).bhChenyongTypes?.length || 0;
    if (c.has(s, 'bhChenyong') && count && (yield* ask(c, s, '沉勇 · 摸' + count + '张牌？'))) { c.voice(s, 'bhChenyong'); c.draw(s, count); yield* c.flush(); }
    if (c.has(s, 'bhRanshang') && p.marks.bhRanshang) {
      c.voice(s, 'bhRanshang'); const amount = p.marks.bhRanshang;
      yield* c.loseHp(s, amount);
      if (p.alive && amount > 2) { yield* c.loseMaxHp(s, 2); if (p.alive) c.draw(s, 2); yield* c.flush(); }
    }
  }
  if (event === 'turnEnd' && m.bhFenxunTarget != null && !m.bhFenxunHurt && own(p).length) {
    const card = yield* pick(c, s, own(p), '奋迅 · 未伤害所选角色，弃置一张牌'); c.discard(card, s); yield* c.flush();
  }
  if (event === 'turnEnd' || (event === 'turnFinished' && d.skipped)) {
    yield* settleWeiwei(c);
    for (const owner of owners(c, 'bhQiujue')) yield* awakenWenyang(c, owner, false);
    const targets = [...targetedThisTurn(c)];
    if (targets.length === 3) for (const owner of owners(c, 'bhHuiqi')) if (!c.p(owner).marks.bhHuiqi && targets.includes(owner)) {
      c.p(owner).marks.bhHuiqi = true; c.voice(owner, 'bhHuiqi'); grant(c.p(owner), 'bhXieju'); c.extraTurn(owner);
    }
  }
  if (event === 'cardFinished' && d.card) {
    const seen = targetedThisTurn(c); for (const target of d.card.kind === 'wuxie' ? [] : d.targets || []) if (!seen.includes(target)) seen.push(target);
    if (d.card.bhShouhuState) d.card.bhShouhuState.targets = [...(d.targets || [])];
    if (c.has(s, 'bhNingzhun')) yield* ningzhun(c, s);
    if (c.has(s, 'bhZhengyue')) yield* finishZheng(c, s, d);
    yield* useWeiweiCards(c, d.card);
    const spent = d.card.subcards || (d.card.id ? [d.card] : []);
    if (p.marks.bhShouhuUnlimitedIds) p.marks.bhShouhuUnlimitedIds = p.marks.bhShouhuUnlimitedIds.filter(id => !spent.some(k => k.id === id));
    delete d.card.bhGuangaoOwners; delete d.card.bhGuangaoDeclaration; delete d.card.bhGuangaoNull;
    delete d.card.bhZhulieTargets; delete d.card.bhHanyong; delete d.card.bhUser; delete d.card.bhPaoxiaoBonus;
  }
  refreshShouhu(c);
}

export function publicState(g, p) {
  return { marks: [
    ...(p.marks.bhRanshang ? ['燃 × ' + p.marks.bhRanshang] : []),
    ...(p.marks.bhTongyeKingdoms != null ? ['统业 · 势力数' + p.marks.bhTongyeKingdoms] : []),
    ...(p.marks.bhChangqu ? ['长驱 · 下次属性伤害+' + p.marks.bhChangqu] : []),
    ...(p.marks.bhHuiqi ? ['彗企已觉醒'] : []),
    ...(p.marks.bhQiujue ? ['仇决已觉醒'] : []),
    ...(p.marks.bhBeishui ? ['背水已觉醒'] : []),
    ...(p.marks.bhNingzhunRange ? ['凝准 · 攻击范围' + (p.marks.bhNingzhunRange > 0 ? '+' : '') + p.marks.bhNingzhunRange] : []),
  ], piles: zheng(p).length ? [{ label: '征', cards: zheng(p) }] : [] };
}

// Reset only the owner's skill counters and rewritten skill state.
export const skillState = {
  "bhJianguo": [
    "turnMarks.bhJianguoDraw",
    "turnMarks.bhJianguoDiscard"
  ],
  "bhFenxun": [
    "turnMarks.bhFenxunTarget",
    "turnMarks.bhFenxunHurt"
  ],
  "bhDufeng": [
    "turnMarks.bhDufengBonus"
  ],
  "bhFenyin": [
    "marks.annualTurn.bhFenyinSuits"
  ],
  "bhAnjing": [
    "marks.annualTurn.bhAnjing",
    "marks.bhAnjingCount"
  ],
  "bhBaobian": [
    "marks.bhBaobian"
  ],
  "bhPaoxiao": [
    "marks.annualTurn.bhPaoxiaoNext"
  ],
  "bhTongye": [
    "marks.bhTongyeKingdoms"
  ],
  "bhZhengyue": [
    "marks.annualTurn.bhZhengyueAdds"
  ],
  "bhHuiqi": [
    "marks.bhHuiqi"
  ],
  "bhLuli": [
    "marks.annualTurn.bhLuli"
  ],
  "bhQiujue": [
    "marks.bhQiujue"
  ],
  "bhBeishui": [
    "marks.bhBeishui"
  ],
  "bhQingjiao": [
    "turnMarks.bhQingjiaoClear"
  ],
  "bhZhijue": [
    "marks.annualTurn.bhZhijueDisabled"
  ],
  "bhWeiwei": [
    "marks.annualTurn.bhWeiwei"
  ],
  "bhShouhu": [
    "turnMarks.bhShouhuUsed",
    "turnMarks.bhShouhuInRange",
    "turnMarks.bhShouhuDistances",
    "marks.bhShouhuUnlimitedIds"
  ],
  "bhNingzhun": [
    "marks.bhNingzhunRange",
    "marks.annualTurn.bhNingzhunProgress",
    "marks.annualTurn.bhNingzhunUsed"
  ]
};
