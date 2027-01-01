import { createGame, act, modeSizes, pendingHeroSeats } from '../game/index.mjs';
import { heroPackSettings } from '../../wujiang/selection.mjs';
import { RequestError } from './http.mjs';

export function startProblem(room, playerCount) {
  const sizes = modeSizes[room.mode];
  if (playerCount < sizes[0]) return sizes.length === 1
    ? `还需 ${sizes[0] - playerCount} 人入座，坐满后自动开始。`
    : `身份场至少需要${sizes[0]}名玩家，当前有${playerCount}人`;
  try { heroPackSettings(room.mode,playerCount,room.heroPacks); }
  catch(error) { return error.message; }
  return null;
}

export function startGame(room) {
  const seats = room.names.flatMap((name,seat)=>name ? [seat] : []);
  const problem = startProblem(room,seats.length);
  if (problem) throw new RequestError(409,problem);
  let game;
  try { game = createGame(room.mode,seats.length,{heroPacks:room.heroPacks}); }
  catch(error) { throw new RequestError(400,error.message); }
  room.names = seats.map(seat=>room.names[seat]);
  room.tokens = seats.map(seat=>room.tokens[seat]);
  room.requests = seats.map(seat=>room.requests[seat]);
  room.capacity = seats.length;
  for (const joined of room.joins.values()) {
    const seat = room.tokens.indexOf(joined.token);
    if (seat >= 0) joined.seat = seat;
  }
  room.game = game;
  room.status = 'playing';
  room.endRevision = null;
  room.rematch = Array(room.capacity).fill(false);
  room.skinRevisions = Array(room.capacity).fill(0);
  if (room.ai) room.aiMemory = seats.map(() => ({}));
}

export function applyAction(room, seat, action, context) {
  let oldestRevision = room.revision;
  if (action.type === 'choose' && room.timer) oldestRevision = room.timer.startRevision;
  if (action.type === 'skin') oldestRevision = room.skinRevisions[seat];
  if (action.type === 'rematch' && room.status === 'over') oldestRevision = room.endRevision;
  if (action.revision !== undefined && (!Number.isInteger(action.revision) ||
      action.revision < oldestRevision || action.revision > room.revision)) {
    throw new RequestError(409, '牌桌状态已更新，请刷新牌桌后重试');
  }
  if (room.status === 'closed') throw new RequestError(409, '房间已关闭');
  if (action.type === 'start') {
    if (seat !== 0) throw new RequestError(403,'只有房主可以开始游戏');
    if (room.status !== 'waiting') throw new RequestError(409,'对局已经开始或结束，不能重复开局');
    startGame(room);
    return;
  }
  if (action.type === 'heroPacks') {
    if (seat !== 0) throw new RequestError(403,'只有房主可以设置武将拓展包');
    if (room.status !== 'waiting') throw new RequestError(409,'对局已开始，不能更改武将拓展包');
    if (!Array.isArray(action.heroPacks)) throw new RequestError(400,'请选择要使用的武将拓展包');
    let selected;
    try { selected=heroPackSettings(room.mode,modeSizes[room.mode][0],action.heroPacks); }
    catch(error) { throw new RequestError(400,error.message); }
    room.heroPacks=selected.heroPacks;
    room.heroCount=selected.heroCount;
    return;
  }
  if (action.type === 'leave') {
    const canVacate = room.status === 'waiting' && seat !== 0;
    if (action.onlyVacate && !canVacate) {
      throw new RequestError(409, '对局已经开始，此时离开将关闭房间，请重新确认');
    }
    if (canVacate) {
      room.names[seat] = null;
      room.tokens[seat] = null;
      room.requests[seat].clear();
    } else {
      room.status = 'closed';
      room.game = null;
    }
    return;
  }
  if (action.type === 'rematch') {
    if (room.status !== 'over') throw new RequestError(409, '请在本局结束后再战');
    if (room.rematch.every((v, i) => v || i === seat)) {
      startGame(room);
    } else {
      room.rematch[seat] = true;
    }
    return;
  }
  if (room.status !== 'playing') throw new RequestError(409, '当前没有进行中的对局');
  if (action.type !== 'skin' && action.type !== 'choose') {
    throw new RequestError(400, '请选择牌桌提供的操作');
  }
  if (action.type === 'choose' && room.game.prompt?.kind === 'heroSelection' && !pendingHeroSeats(room.game).includes(seat)) {
    throw new RequestError(409, '当前没有待你确认的选将');
  }
  try {
    act(room.game, seat, action, context);
  } catch (error) {
    throw new RequestError(400, error.message || '当前不能进行这个操作');
  }
  if (room.game.over) {
    room.status = 'over';
    room.endRevision = room.revision + 1;
    if (room.ai) room.rematch.fill(true, 1);
  }
}
