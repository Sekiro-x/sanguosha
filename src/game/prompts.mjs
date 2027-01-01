import { selectCards } from './card-selection.mjs';

export function decisionTimeoutMs(g) {
  if (g.prompt?.kind === 'heroSelection') return 60_000;
  if (g.prompt?.kind === 'discard') return 30_000;
  if (g.prompt?.kind === 'wuxieResponse') return 10_000;
  return 20_000;
}

export function pendingHeroSeats(g) {
  return g.prompt?.kind==='heroSelection'?pendingDecisionSeats(g):[];
}
export function pendingDecisionSeats(g) {
  return g.prompt?.offers ? Array.from(g.prompt.offers.keys()) : [];
}

export function optionsForSeat(prompt, seat) {
  if (prompt?.offers) return prompt.offers.get(seat);
  return prompt && prompt.seat === seat ? prompt.options : null;
}

export function timeoutChoice(g, seat = g.prompt?.seat) {
  const prompt = g.prompt;
  const options = optionsForSeat(prompt, seat);
  if (g.over || !options?.length) return null;
  if (prompt.cardSelection) {
    return prompt.cardSelection.cancelLabel ? [] : selectCards(options, prompt.cardSelection);
  }
  const values = options.map(option => option.value);
  for (const value of [prompt.timeoutValue, 'end', 'pass', 'no', 'done', 'cancel']) {
    if (values.includes(value)) return value;
  }
  // A required target, card or faction must advance the current selection.
  return values.find(value => value !== 'back' && value !== 'undo') ?? values[0];
}
