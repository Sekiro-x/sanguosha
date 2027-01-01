import { gameView, decisionTimeoutMs, pendingDecisionSeats, timeoutChoice } from '../game/index.mjs';
import { chooseAI } from '../game/ai.mjs';
import { applyAction } from './room-state.mjs';

export function clearDecisionTimer(room) {
  if (!room.timer) return;
  clearTimeout(room.timer.handle);
  clearTimeout(room.timer.aiHandle);
  room.timer = null;
}
function scheduleAI(room, timer) {
  if (!room.ai || timer.aiHandle || timer.expired) return;
  const seat = timer.seat ?? pendingDecisionSeats(room.game).find(i => i !== 0);
  if (!seat) return;
  timer.aiHandle = setTimeout(() => {
    timer.aiHandle = null;
    if (room.timer !== timer || timer.expired) return;
    if (Date.now() >= timer.deadline) return advanceExpiredDecision(room, Date.now());
    try {
      const action = chooseAI(gameView(room.game, seat), room.aiMemory[seat]);
      commitAction(room, seat, action);
    } catch (error) {
      console.error('房间 ' + room.code + ' 的 AI 操作失败', error);
    }
  }, 650).unref();
}

export function syncDecisionTimer(room) {
  const prompt = room.status === 'playing' ? room.game.prompt : null;
  const current = room.timer;
  if (prompt && current?.prompt === prompt) return scheduleAI(room, current);
  if (prompt?.clockGroup && current?.prompt.clockGroup === prompt.clockGroup) {
    current.prompt = prompt;
    current.startRevision = room.revision;
    return scheduleAI(room, current);
  }
  clearDecisionTimer(room);
  if (!prompt) return;
  const durationMs = decisionTimeoutMs(room.game);
  const timer = {
    prompt, seat: prompt.offers ? null : prompt.seat,
    deadline: Date.now() + durationMs, durationMs, id: room.revision, startRevision: room.revision,
  };
  room.timer = timer;
  scheduleDecisionTimer(room, timer, durationMs);
  scheduleAI(room, timer);
}

function scheduleDecisionTimer(room, timer, delay) {
  timer.handle = setTimeout(function onDecisionDeadline() {
    if (room.timer !== timer) return;
    const now = Date.now();
    if (!timer.expired && now < timer.deadline) {
      scheduleDecisionTimer(room, timer, timer.deadline - now);
      return;
    }
    advanceExpiredDecision(room, now);
  }, delay).unref();
}

export function commitAction(room, seat, action, context) {
  applyAction(room, seat, action, context);
  room.revision++;
  if (action.type === 'skin') room.skinRevisions[seat] = room.revision;
  syncDecisionTimer(room);
}

export function advanceExpiredDecision(room, now) {
  const timer = room.timer;
  if (!timer || (!timer.expired && now < timer.deadline)) return;
  try {
    const announce = !timer.expired;
    timer.expired = true;
    const seats = timer.seat === null ? pendingDecisionSeats(room.game) : [timer.seat];
    for (const seat of seats) {
      if (room.timer !== timer) break;
      commitAction(room, seat, { type: 'choose', value: timeoutChoice(room.game, seat) }, { timedOut: announce });
    }
    if (room.timer === timer && timer.prompt.kind === 'playMenu') {
      commitAction(room, timer.seat, { type: 'choose', value: 'end' });
    }
    if (room.timer === timer) {
      clearTimeout(timer.handle);
      scheduleDecisionTimer(room, timer, 0);
    }
    room.hasTimedOut = true;
  } catch (error) {
    console.error('房间 ' + room.code + ' 的超时结算失败', error);
    clearDecisionTimer(room);
    room.status = 'closed';
    room.game = null;
    room.revision++;
  }
}
