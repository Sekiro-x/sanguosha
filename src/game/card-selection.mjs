// One prompt for one group of cards. Keep the originals in the generator, so
// the client can submit an ordered list without changing any zones mid-pick.
export function* chooseCards(ctx, seat, prompt, pool, {
  min = 1, max = pool.length, cancelLabel, compatible, maxSum,
  hidden = [], label = card => ctx.label(card), kind = 'cards'
} = {}) {
  max = Math.min(max, pool.length);
  if (max <= 0) return [];
  min = Math.min(min, max);
  const concealed = new Set(hidden);
  const unknown = [];
  const visible = new Map();
  const options = pool.map(card => {
    if (concealed.has(card)) {
      const n = unknown.push(card);
      return {value:'hidden-' + n, card:'hidden-' + n, label:'暗置手牌 ' + n};
    }
    visible.set(card.id, card);
    const option = {value:card.id, card:card.id, label:label(card)};
    if (maxSum != null) option.rank = card.rank;
    if (compatible) {
      option.conflicts = pool.filter(other => other !== card && !compatible(card, other)).map(c => c.id);
    }
    return option;
  });
  const ids = yield* ctx.choose(seat, prompt, options, {
    kind, cardSelection:{min, max, cancelLabel, maxSum}
  });
  // Anonymous slots never encode the order or IDs of another player's hand.
  return ids.map(id => visible.get(id) ?? unknown.splice(ctx.random(unknown.length), 1)[0]);
}

function fits(option, chosen, maxSum) {
  if (option.conflicts?.some(id => chosen.some(c => c.value === id))) return false;
  return maxSum == null || chosen.reduce((sum, c) => sum + c.rank, option.rank) <= maxSum;
}

export function validateSelection(options, {min, max, cancelLabel, maxSum}, ids) {
  if (!Array.isArray(ids) || ids.length > max || (ids.length < min && !(cancelLabel && !ids.length))) {
    throw new Error('请选择' + (min === max ? min : min + ' 至 ' + max) + '张牌');
  }
  const allowed = new Map(options.map(o => [o.value, o]));
  const chosen = [];
  for (const id of ids) {
    const option = allowed.get(id);
    if (!option) throw new Error('有重复或不可选择的牌');
    if (!fits(option, chosen, maxSum)) throw new Error('所选牌不符合技能要求');
    allowed.delete(id);
    chosen.push(option);
  }
}

// Timeout and AI use the same constraints, with different preference orders.
export function selectCards(options, {min, maxSum}, count = min) {
  const picked = [];
  function fill(start) {
    if (picked.length === count) return true;
    for (let i = start; i <= options.length - (count - picked.length); i++) {
      if (!fits(options[i], picked, maxSum)) continue;
      picked.push(options[i]);
      if (fill(i + 1)) return true;
      picked.pop();
    }
    return false;
  }
  if (!fill(0)) throw new Error('没有符合要求的选牌组合');
  return picked.map(o => o.value);
}
