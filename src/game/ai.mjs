// The policy only sees the same choices and information as a player at this seat.
// Per-seat memory prevents cancelled conversions from reopening the same menu.
import { selectCards } from './card-selection.mjs';
import { cardInfo, isRed } from './cards/index.mjs';
import { identityRoles } from './identity.mjs';

const keepValues = {tao:10, shan:8, wuxie:8, wuzhong:9, jiu:6, sha:5, shandian:1, shunshou:7, lebu:7};
const playPriorities = {shunshou:85, guohe:80, lebu:66, bingliang:62, jiedao:57, sha:50, juedou:51, huogong:39};

function best(items, score) {
  let winner, high = -Infinity;
  for (const item of items) {
    const value = score(item);
    if (value > high) {
      winner = item;
      high = value;
    }
  }
  return winner;
}

function keep(card) {
  if (!card) return 4;
  return keepValues[card.kind] ?? (cardInfo(card.kind)?.slot ? 3 : 4);
}

const hostileCards = new Set(['sha','juedou','huogong','guohe','shunshou','lebu','bingliang','jiedao']);

// Negative scores protect friends, zero is neutral, positive scores prioritize threats.
// Only use public actions, the lord, our own role and the roles revealed on death.
function attitudes({mode, players, cardUseEvents = []}, me) {
  if (mode !== 'identity') {
    return players.map(p => p === me || (me.role === '农民' && p.role === '农民') ? -1 : 0);
  }
  const scores = players.map(p => p === me ? -1 : 0);
  const lord = players.find(p => p.role === '主公');
  if (!lord) return scores;
  const rebel = me.role === '反贼';
  const spy = me.role === '内奸';
  const unknown = players.filter(p => p.alive && p !== lord && p !== me);
  // The spy must keep the lord alive until the final duel.
  scores[lord.seat] = rebel || (spy && !unknown.length) ? 3 : -1;
  const faction = rebel ? '反贼' : '忠臣';
  const teammates = spy ? 0 : identityRoles[players.length].filter(role => role === faction).length
    - players.filter(p => (p === me || !p.alive) && p.role === faction).length;

  const evidence = players.map(() => 0);
  for (const {source, targets, kind, redirectOf} of cardUseEvents) {
    // An area effect or redirected attack says little about the user's intent.
    if (redirectOf != null || targets.length !== 1) continue;
    const target = players[targets[0]];
    const intent = kind === 'tao' ? -1 : hostileCards.has(kind) ? 1 : 0;
    if (target === lord) evidence[source] += intent * (rebel ? -3 : 3);
    else if (target === me) evidence[source] += intent;
  }
  // A guessed alliance cannot outnumber the potential allies still in play.
  unknown.sort((a,b) => evidence[a.seat] - evidence[b.seat]);
  unknown.forEach((p,index) => {
    const score = evidence[p.seat];
    if (score < 0 && index < teammates) scores[p.seat] = -1;
    else if (score > 0) scores[p.seat] = score >= 3 ? 2 : 1;
  });
  return scores;
}

function vulnerability(p) {
  return (p.hp <= 1 ? 12 : 0) - 2 * p.hp - Math.min(p.handCount, 5);
}

// 势斩由对方发起决斗，华雄要先出杀。
function canAnswerDuel(hand, opponent) {
  const required = opponent.skills.some(skill => skill.startsWith('无双：')) ? 2 : 1;
  return hand.filter(card => card.kind === 'sha').length >= required;
}

function attackScore(card, me, target) {
  const armor = target.equip.find(c => c.slot === 'armor')?.kind;
  const pierce = me.equip.some(c => c.kind === 'qinggang');
  if (!pierce && card.kind === 'sha') {
    if (armor === 'renwang' && !isRed(card)) return -Infinity;
    if (armor === 'tengjia' && !['fire','thunder'].includes(card.nature) &&
        !me.equip.some(c => c.kind === 'zhuque')) return -Infinity;
  }
  return vulnerability(target) + (armor === 'tengjia' && card.nature === 'fire' ? 6 : 0);
}

function play(view, me, memory, {ally, priority}) {
  const {players, hand, options, turn, round} = view;
  const turnKey = round + '/' + turn;
  if (memory.turn !== turnKey) {
    memory.turn = turnKey;
    memory.tried = new Set();
  }
  const enemies = players.filter(p => p.alive && !ally(p));
  const partners = players.filter(p => p.alive && p !== me && ally(p));
  const choices = [];
  const cardsById = new Map(hand.map(c => [c.id, c]));
  const canSlash = options.some(o => {
    const card = cardsById.get(o.card);
    return card?.kind === 'sha' && o.targetChoices?.some(t => {
      const target = players[t.target];
      return enemies.includes(target) && Number.isFinite(attackScore(card, me, target));
    });
  });
  for (const option of options) {
    const {value, label, targetChoices} = option;
    if (memory.tried.has(value)) continue;
    const offer = (score, target) => choices.push({score, value, targetChoice:target?.value});
    if (value.startsWith('skill:')) {
      // Restrict costly, optional activations to situations with a useful payoff.
      if (/^(仁德|资援|明策|举荐|眩惑|缔盟|结姻|密诏|明鉴)/.test(label)) {
        if (partners.length && hand.length > 1) offer(18);
      } else if (value === 'skill:shizhan') {
        if (enemies.some(enemy => option.duelUsers.includes(enemy.seat) && canAnswerDuel(hand,enemy))) offer(48);
      } else if (/^安国/.test(label)) {
        if (partners.length) offer(42);
      } else if (/^(苦肉|强袭|奇谋|雄乱|诈降)/.test(label)) {
        if (me.hp > 2) offer(36);
      } else if (/^(乱武|神愤|乱击)/.test(label)) {
        if (!partners.length) offer(45);
      } else if (/^(酒池|酒诗)/.test(label)) {
        if (canSlash) offer(55);
      } else if (/^(制衡|武圣|龙胆|丈八|奇袭|国色|火计|连环)/.test(label)) {
        if (hand.some(c=>keep(c)<8)) offer(24);
      } else offer(35);
      continue;
    }
    if (value === 'spear' && hand.filter(c=>keep(c)<8).length >= 2) offer(23);
    const card = cardsById.get(option.card);
    if (!card) continue;
    const {kind} = card;
    const slot = cardInfo(kind)?.slot;
    if (slot) {
      const old = me.equip.find(c => c.slot === slot);
      if (!old) offer(68);
      else if (kind === 'zhuge' || (old.kind === 'baiyin' && me.hp < me.maxHp)) offer(64);
      continue;
    }
    if (kind === 'tiesuo') {
      const unchain = targetChoices.find(t=>players[t.target]?.linked && ally(players[t.target]));
      offer(70, unchain ?? targetChoices.find(t=>t.value==='recast'));
      continue;
    }
    if (targetChoices) {
      if (kind === 'shandian' || (kind === 'huogong' && hand.length < 2)) continue;
      if (kind === 'jiedao' && enemies.length < 2) continue;
      for (const target of targetChoices) {
        const p = players[target.target];
        if (!enemies.includes(p)) continue;
        if (['shunshou','guohe'].includes(kind) && !p.handCount && !p.equip.length) continue;
        offer((playPriorities[kind] ?? 40) + attackScore(card,me,p) + priority(p) * 12,target);
      }
      continue;
    }
    if (kind === 'tao') offer(100);
    if (kind === 'wuzhong') offer(95);
    if (kind === 'jiu' && canSlash) offer(65);
    if (kind === 'wugu') offer(71);
    if (kind === 'taoyuan' && players.some(p=>p.alive && ally(p) && p.hp<p.maxHp)) offer(78);
    if (['wanjian','nanman'].includes(kind) && partners.every(p=>p.equip.some(c=>c.kind==='tengjia'))) offer(56);
  }
  const pick = best(choices, c=>c.score);
  if (!pick) {
    memory.turn = null;
    return {value:'end'};
  }
  if (pick.value !== 'skill:shizhan') memory.tried.add(pick.value);
  return {value:pick.value, targetChoice:pick.targetChoice};
}

function respond(view, cost, {ally, priority}) {
  const {response, players, options} = view;
  const {kind, target, counter} = response;
  if (kind === 'tao' && !ally(players[target])) return 'pass';
  if (kind === 'sha' && target != null && ally(players[target])) return 'pass';
  if (counter) {
    if (view.mode === 'identity' && priority(players[counter.target]) === 0) return 'pass';
    const useful = ['wuzhong','wugu','taoyuan'].includes(counter.trick);
    const wantEffect = ally(players[counter.target]) === useful;
    if (wantEffect !== counter.negated) return 'pass';
  }
  const pick = best(options.filter(o=>o.value!=='pass'), o=>{
    if (o.value === 'bagua') return 20;
    if (o.value === 'spear') return -10;
    return -cost(o);
  });
  return pick?.value ?? 'pass';
}

function followUp(view, me, cost, {ally, priority}) {
  const {options, players, prompt} = view;
  const has = value => options.some(o=>o.value===value);
  const decline = ['done','pass','no','cancel'].find(has);
  if (has('done')) return 'done';
  if (has('recast')) return 'recast';
  if (prompt.startsWith('安东') && has('prevent') && has('hand')) {
    return me.skills.some(s => s.startsWith('安东：')) ? 'prevent' : 'hand';
  }
  const targets = options.filter(o=>Number.isInteger(o.target));
  if (targets.length) {
    const help = !prompt.startsWith('反间') &&
      /仁德|资援|结姻|明策|举荐|密诏|明鉴|安国|好施|秉正|补牌|令其摸|令一名角色摸|交给谁|分配|回复体力/.test(prompt);
    const good = targets.filter(o=>ally(players[o.target]) === help);
    if (!good.length && decline) return decline;
    const safe = prompt.startsWith('势斩') ? good.filter(o=>canAnswerDuel(view.hand,players[o.target])) : [];
    const chosen = best(safe.length ? safe : good.length ? good : targets, o=>vulnerability(players[o.target]) + priority(players[o.target]) * 12);
    return chosen.value;
  }
  if (has('yes')) {
    if (decline && prompt.startsWith('好施') && me.handCount + (me.role === '地主' ? 5 : 4) > 5) {
      const others = players.filter(p => p.alive && p !== me);
      const fewest = Math.min(...others.map(p => p.handCount));
      if (!others.some(p => ally(p) && p.handCount === fewest)) return decline;
    }
    if (decline && (/寒冰剑|制蛮|自守|跳过出牌阶段|失去.*体力上限/.test(prompt) ||
        (me.hp <= 2 && /失去.*体力|受到.*伤害后摸/.test(prompt)))) return decline;
    return 'yes';
  }
  const cards = options.filter(o=>o.card);
  if (cards.length || has('hidden')) {
    // Prefer removing hostile equipment over helping an enemy clear a delayed trick.
    const equip = cards.find(o => players.some(p=>!ally(p) && p.equip.some(c=>c.id===o.card)));
    if (equip) return equip.value;
    if (has('hidden')) return 'hidden';
    if (has('pass') && !/贯石斧|火攻|麒麟弓|制衡|弃置.*造成伤害/.test(prompt)) return 'pass';
    if (/拼点/.test(prompt)) return best(cards,o=>view.hand.find(c=>c.id===o.card)?.rank ?? 0).value;
    if (/五谷丰登|获得一张亮出/.test(prompt)) return best(cards, o=>/桃|无中生有/.test(o.label)?2:/闪|无懈/.test(o.label)?1:0).value;
    return best(cards,o=>-cost(o)).value;
  }
  return decline ?? options.find(o=>!['back','undo'].includes(o.value))?.value ?? options[0].value;
}

export function chooseAI(view, memory = {}) {
  const {actor, options, players, hand} = view;
  const me = players[actor];
  const cost = o => keep(hand.find(c=>c.id===o.card) ?? me.equip.find(c=>c.id===o.card));
  const scores = attitudes(view,me);
  const priority = player => scores[player.seat];
  const policy = {priority, ally:player => priority(player) < 0};
  const action = {type:'choose', promptId:view.promptId};
  if (view.setupStage === 'bid') {
    // Keep a three-point bid open to the human.
    action.value = options.find(o=>o.value==='1' || o.value==='2')?.value ?? '0';
  } else if (view.draft) {
    action.value = best(options,o=>(Number(o.label.match(/(\d+) 体力/)?.[1]) || 3) + (o.detail?.split('　').length || 0)).value;
  } else if (view.cardSelection) {
    const rules = view.cardSelection;
    const ranked = [...options].sort((a,b)=>cost(a)-cost(b));
    let count = rules.min;
    if (view.prompt.startsWith('制衡')) {
      count = Math.max(count, ranked.filter(o => cost(o) < 5 && hand.some(c=>c.id===o.card)).length);
    } else if (rules.maxSum != null && rules.min === 0) {
      ranked.sort((a,b)=>a.rank-b.rank);
      let sum = 0;
      while (count < rules.max && sum + ranked[count].rank <= rules.maxSum) sum += ranked[count++].rank;
    }
    action.value = selectCards(ranked, rules, count);
  } else if (view.promptKind === 'playMenu') {
    Object.assign(action, play(view,me,memory,policy));
  } else if (view.response) {
    action.value = respond(view,cost,policy);
  } else {
    action.value = followUp(view,me,cost,policy);
  }
  return action;
}
