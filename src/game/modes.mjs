import { randomInt } from 'node:crypto';
import { HEROES, generalName, skillAvailableForRole } from '../../wujiang/index.mjs';
import { heroIdsForPacks } from '../../wujiang/selection.mjs';
import { identityRoles, identitySizes, nonLordChoices } from './identity.mjs';

export { identityRoles };
const sovereigns = ['曹操', '刘备', '孙权'];

function shuffled(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function heroOption(name, role) {
  const { hp, startHp = hp, kingdom, pack, skills } = HEROES[name];
  const available = Object.entries(skills).filter(([id]) => skillAvailableForRole(id, role)).map(([,text]) => text);
  const health=startHp===hp ? hp+' 体力' : '起始 '+startHp+' / 上限 '+hp;
  return { value: name, pack, label: generalName(name) + ' · ' + kingdom + ' · ' + health, detail: available.join('　') };
}

function* auction(ctx, frames) {
  const opener = randomInt(ctx.g.players.length);
  let highest = 0;
  let landlord = opener;
  ctx.g.setupStage = 'bid';
  for (const seat of ctx.order(opener)) {
    const options = [{ value: '0', label: '不叫' }];
    for (let score = highest + 1; score <= 3; score++) {
      options.push({ value: String(score), label: '叫 ' + score + ' 分' });
    }
    const privateNames = frames[seat].map(generalName).join('、');
    const score = Number(yield* ctx.choose(seat, '叫地主。你的备选武将有' + privateNames + '。', options, {timeoutValue:'0'}));
    if (score) { landlord = seat; highest = score; }
    ctx.log(ctx.name(seat) + (score ? ' 叫 ' + score + ' 分。' : ' 不叫。'));
    if (score === 3) break;
  }
  ctx.g.bid = highest || 1;
  ctx.g.first = landlord;
  ctx.g.players.forEach((player, i) => { player.role = i === landlord ? '地主' : '农民'; });
  ctx.log(ctx.name(landlord) + ' 以 ' + ctx.g.bid + ' 分成为地主，先行动。');
}

function setRoles(ctx, roles) {
  roles.forEach((role, i) => { ctx.p(i).role = role; });
}

function assignHero(player, name, playerCount) {
  const hero = HEROES[name];
  const bonus = Number(player.role === '地主' || (player.role === '主公' && playerCount > 4));
  player.hero = name;
  player.maxHp = hero.hp + bonus;
  player.hp = Math.min(player.maxHp,(hero.startHp ?? hero.hp) + bonus);
}

function* heroDraft(ctx, seats, candidates, stage) {
  const offers = new Map(seats.map(seat => [
    seat, candidates(seat).map(name => heroOption(name, ctx.p(seat).role))
  ]));
  const batch = {kind:'heroSelection', prompt:'选择你的出战武将', offers, stage};
  while (offers.size) {
    const [seat, options] = offers.entries().next().value;
    const answer = yield* ctx.choose(seat, batch.prompt, options, {batch});
    // A sequential driver answers for the displayed seat; online seats may reply in any order.
    const pick = typeof answer === 'string' ? {seat, value:answer} : answer;
    if (!offers.get(pick?.seat)?.some(option => option.value === pick.value)) {
      throw new Error('该座位没有此武将候选');
    }
    assignHero(ctx.p(pick.seat), pick.value, ctx.g.players.length);
    offers.delete(pick.seat);
  }
}

export function* setup(ctx) {
  const g = ctx.g;
  const seats = g.players.length;
  for (const player of g.players) player.alive = true;
  let pool = shuffled(heroIdsForPacks(g.heroPacks));
  let frames;
  if (g.mode === 'landlord') {
    if (seats !== 3) throw new Error('斗地主需要三位玩家。');
    frames = g.players.map(() => pool.splice(0, 3));
    yield* auction(ctx, frames);
    frames[g.first].push(...pool.splice(0, 2));
  } else if (g.mode === 'identity') {
    if (!identityRoles[seats]) throw new Error(`身份场支持${identitySizes[0]}至${identitySizes.at(-1)}人。`);
    const roles = shuffled(identityRoles[seats]);
    setRoles(ctx, roles);
    g.first = roles.indexOf('主公');
    ctx.log(ctx.name(g.first) + ' 亮出主公身份。');
  } else if (g.mode === 'duel') {
    if (seats !== 2) throw new Error('1V1 需要两位玩家。');
    setRoles(ctx, ['忠臣', '反贼']);
    g.first = 0;
  } else {
    throw new Error('未知的玩法。');
  }

  g.turn = g.first;
  g.setupStage = 'heroes';
  const draftOrder = ctx.order(g.first);
  if (g.mode !== 'duel') {
    const leader = draftOrder.shift();
    const lord = g.mode === 'identity';
    const eligibleSovereigns = sovereigns.filter(name=>pool.includes(name));
    const candidates = lord
      ? [...eligibleSovereigns, ...pool.filter(name => !eligibleSovereigns.includes(name)).slice(0, 5-eligibleSovereigns.length)]
      : frames[leader];
    yield* heroDraft(ctx, [leader], () => candidates, 'leader');
    const name = ctx.p(leader).hero;
    if (lord) pool = shuffled(pool.filter(other => other !== name));
    ctx.log((lord ? '主公' : '地主') + '选定' + generalName(name) + '。');
  }
  yield* heroDraft(ctx, draftOrder, seat => frames ? frames[seat] : pool.splice(0, nonLordChoices), 'simultaneous');
  g.setupStage = 'kingdom';
  for (const seat of ctx.order(g.first)) {
    const player = ctx.p(seat);
    if (HEROES[player.hero].kingdom === '神') {
      player.kingdom = yield* ctx.choose(seat,'选择本局势力',['魏','蜀','吴','群'].map(value=>({value,label:value})));
    }
  }
  for (const seat of ctx.order(g.first)) {
    const initial={count:4};
    yield* ctx.hook('initialDraw',seat,initial);
    ctx.draw(seat,Math.max(0,Math.floor(initial.count)));
  }
  yield* ctx.hook('initialHandsDealt',g.first);
  g.started = true;
  g.setupStage = null;
  ctx.log('武将亮相，每名角色获得四张起始手牌。');
}

export function modeDrawBonus(ctx, seat) {
  if (ctx.g.mode === 'duel' && ctx.g.round === 1 && !ctx.g.turnOptions?.extra && seat === ctx.g.first) return -1;
  return modeShaBonus(ctx, seat);
}

export function modeShaBonus(ctx, seat) {
  return Number(ctx.g.mode === 'landlord' && ctx.p(seat).role === '地主');
}

export function* modeJudge(ctx, seat) {
  const owner = ctx.p(seat);
  if (!modeShaBonus(ctx, seat) || !owner.judges.length) return;
  const hand = owner.hand.filter(card => ctx.canDiscard(seat, seat, card));
  if (hand.length < 2) return;
  const accepted = yield* ctx.choose(seat, '飞扬：弃两张手牌，清空自己的判定区？', [
    { value: 'no', label: '保留手牌' }, { value: 'yes', label: '发动飞扬' }
  ]);
  if (accepted !== 'yes') return;
  const chosen = yield* ctx.chooseCards(seat, '飞扬 · 选择两张手牌弃置', hand, {min:2, max:2});
  for (const card of [...chosen, ...owner.judges]) ctx.discard(card);
  ctx.log(ctx.name(seat) + ' 发动飞扬，弃两张手牌并清空判定区。');
}

function finish(ctx, winningRoles, winningSeats) {
  ctx.g.over = true;
  ctx.g.winners = winningSeats ?? ctx.g.players.flatMap((player, i) => winningRoles.includes(player.role) ? [i] : []);
}

export function checkVictory(ctx,target) {
  const mode = ctx.g.mode;
  const role = ctx.p(target).role;
  const alive = ctx.alive();
  if (mode === 'duel') {
    finish(ctx, [], [1 - target]);
    return true;
  }
  if (mode === 'landlord') {
    if (role === '地主') finish(ctx, ['农民']);
    else if (alive.every(i => ctx.p(i).role === '地主')) finish(ctx, ['地主']);
    return ctx.g.over;
  }

  if (role === '主公') {
    const loneSpy = alive.length === 1 && ctx.p(alive[0]).role === '内奸';
    finish(ctx, ['反贼'], loneSpy ? [alive[0]] : undefined);
    return true;
  }
  if (alive.every(i => !['反贼', '内奸'].includes(ctx.p(i).role))) {
    finish(ctx, ['主公', '忠臣']);
    return true;
  }
  return false;
}

export function* onDeath(ctx,target,source) {
  if (ctx.g.over || checkVictory(ctx,target)) return;
  const role = ctx.p(target).role;
  if (source === null || source === undefined || !ctx.p(source)?.alive) return;
  const reward={source,target,cancelled:false};
  yield* ctx.hook('deathReward',source,reward);
  if(reward.cancelled)return;
  if (role === '反贼') {
    ctx.draw(source, 3);
    ctx.log(ctx.name(source) + ' 击败反贼，摸三张牌。');
  } else if (role === '忠臣' && ctx.p(source).role === '主公') {
    const lord = ctx.p(source);
    for (const card of [...lord.hand, ...lord.equip]) ctx.discard(card);
    ctx.log(ctx.name(source) + ' 误杀忠臣，弃置所有手牌和装备。');
  }
}
