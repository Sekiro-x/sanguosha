import { randomInt } from 'node:crypto';
import { HEROES, generalName, skillAvailableForRole } from './wujiang/index.mjs';
import { heroIdsForPacks, identityDraftChoices } from './wujiang/selection.mjs';

export const identityRoles = Object.freeze(Object.fromEntries(Object.entries({
  4: ['主公', '忠臣', '反贼', '内奸'],
  5: ['主公', '忠臣', '反贼', '反贼', '内奸'],
  6: ['主公', '忠臣', '反贼', '反贼', '反贼', '内奸'],
  7: ['主公', '忠臣', '忠臣', '反贼', '反贼', '反贼', '内奸'],
  8: ['主公', '忠臣', '忠臣', '反贼', '反贼', '反贼', '反贼', '内奸'],
  9: ['主公', '忠臣', '忠臣', '忠臣', '反贼', '反贼', '反贼', '反贼', '内奸'],
  10: ['主公', '忠臣', '忠臣', '忠臣', '反贼', '反贼', '反贼', '反贼', '内奸', '内奸'],
}).map(([count,roles])=>[count,Object.freeze(roles)])));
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

function setRoles(ctx, roles) {
  roles.forEach((role, i) => { ctx.p(i).role = role; });
}

function assignHero(player, name, playerCount) {
  const hero = HEROES[name];
  const bonus = Number(player.role === '主公' && playerCount > 4);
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
  if (g.mode !== 'identity' || !identityRoles[seats]) throw new Error('身份场支持4至10人。');
  for (const player of g.players) player.alive = true;
  let pool = shuffled(heroIdsForPacks(g.heroPacks));
  const roles = shuffled(identityRoles[seats]);
  setRoles(ctx, roles);
  g.first = roles.indexOf('主公');
  ctx.log(ctx.name(g.first) + ' 亮出主公身份。');

  g.turn = g.first;
  g.setupStage = 'heroes';
  const draftOrder = ctx.order(g.first);
  const leader = draftOrder.shift();
  const eligibleSovereigns = sovereigns.filter(name=>pool.includes(name));
  const candidates = [...eligibleSovereigns, ...pool.filter(name => !eligibleSovereigns.includes(name)).slice(0, 5-eligibleSovereigns.length)];
  yield* heroDraft(ctx, [leader], () => candidates, 'leader');
  const name = ctx.p(leader).hero;
  pool = shuffled(pool.filter(other => other !== name));
  ctx.log('主公选定' + generalName(name) + '。');
  yield* heroDraft(ctx, draftOrder, () => pool.splice(0, identityDraftChoices(seats)), 'simultaneous');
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

function finish(ctx, winningRoles, winningSeats) {
  ctx.g.over = true;
  ctx.g.winners = winningSeats ?? ctx.g.players.flatMap((player, i) => winningRoles.includes(player.role) ? [i] : []);
}

export function checkVictory(ctx,target) {
  const role = ctx.p(target).role;
  const alive = ctx.alive();
  if (role === '主公') {
    const loneSpy = alive.length === 1 && ctx.p(alive[0]).role === '内奸';
    // Multiple spies are independent: a dead spy does not share another
    // spy's solo victory, and two surviving spies cannot win together.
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
