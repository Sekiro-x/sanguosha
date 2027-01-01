import { randomBytes, randomInt } from 'node:crypto';
import { gameView, modeSizes } from '../game/index.mjs';
import { heroPackNames } from '../../wujiang/selection.mjs';
import { roomLifetime } from './config.mjs';
import { RequestError, json, readObject } from './http.mjs';
import { playerName, roomSettings, requestKey, tokenFrom, authenticate } from './room-input.mjs';
import { startProblem, startGame } from './room-state.mjs';
import { clearDecisionTimer, syncDecisionTimer, commitAction, advanceExpiredDecision } from './room-clock.mjs';

function view(room, seat) {
  advanceExpiredDecision(room, Date.now());
  const game = room.game && room.status !== 'closed' ? gameView(room.game, seat) : null;
  if (game) {
    const timer = room.timer;
    game.timer = timer ? { id: timer.id, seat: timer.seat, deadline: timer.deadline, durationMs: timer.durationMs } : null;
    game.serverNow = Date.now();
  }
  const sizes = modeSizes[room.mode];
  const playerCount = room.names.filter(Boolean).length;
  const startError = room.status === 'waiting' ? startProblem(room,playerCount) : null;
  return {
    code: room.code, seat, mode: room.mode, capacity: room.capacity, ai: room.ai, names: room.names, status: room.status,
    playerCount, minPlayers:sizes[0], maxPlayers:sizes.at(-1),
    canStart:room.status === 'waiting' && seat === 0 && !startError, startError,
    heroPacks:[...room.heroPacks], heroPackNames:heroPackNames(room.heroPacks), heroCount:room.heroCount,
    game,
    revision: room.revision, rematch: room.rematch,
  };
}

function grant(room, seat) {
  return { code: room.code, token: room.tokens[seat], view: view(room, seat) };
}

export function createRoomRoutes({maxOpenRooms = 128} = {}) {
  const rooms = new Map();
  const created = new Map();

  function expireRooms() {
    const cutoff = Date.now() - roomLifetime;
    for (const [code, room] of rooms) {
      if (room.lastSeen < cutoff) {
        clearDecisionTimer(room);
        rooms.delete(code);
        if (room.creationKey) created.delete(room.creationKey);
      }
    }
  }

  async function handle(req, res, pathname) {
    if (pathname === '/api/rooms' && req.method === 'POST') {
      const body = await readObject(req);
      const name = playerName(body.name);
      const { mode, capacity, ai, heroPacks, heroCount } = roomSettings(body);
      const key = requestKey(req);
      const existing = key && created.get(key);
      if (existing) {
        if (existing.names[0] !== name || existing.mode !== mode || existing.ai !== ai || (ai && existing.capacity !== capacity) ||
            JSON.stringify(existing.creationHeroPacks)!==JSON.stringify(heroPacks)) {
          throw new RequestError(409, '请求标识已用于其他房间设置');
        }
        return json(res, 200, grant(existing, 0));
      }
      const openCount = [...rooms.values()].filter(room => room.status !== 'closed').length;
      if (openCount >= maxOpenRooms) throw new RequestError(503, '可用房间已满，请稍后再试');
      let code;
      do { code = String(randomInt(1_000_000)).padStart(6, '0'); } while (rooms.has(code));
      const room = {
        code, mode, capacity, ai, heroPacks, heroCount, creationHeroPacks:[...heroPacks], creationKey: key, joins: new Map(), departures: new Map(),
        names: Array(capacity).fill(null), tokens: Array(capacity).fill(null),
        status: 'waiting', game: null, revision: 0, endRevision: null, rematch: Array(capacity).fill(false),
        skinRevisions: Array(capacity).fill(0), timer: null, hasTimedOut: false,
        requests: Array.from({ length: capacity }, () => new Map()), lastSeen: Date.now(),
      };
      room.names[0] = name;
      room.tokens[0] = randomBytes(32).toString('base64url');
      if (ai) {
        for (let i = 1; i < capacity; i++) room.names[i] = 'AI ' + i;
        startGame(room);
        syncDecisionTimer(room);
      }
      rooms.set(code, room);
      if (key) created.set(key, room);
      return json(res, 201, grant(room, 0));
    }
    const route = /^\/api\/rooms\/(\d{6})(?:\/(join|action))?$/.exec(pathname);
    if (!route) throw new RequestError(404, '找不到该房间或请求地址');
    const room = rooms.get(route[1]);
    if (!room) throw new RequestError(404, '房间不存在，请核对房间号');
    if (route[2] === 'join' && req.method === 'POST') {
      const body = await readObject(req);
      if (rooms.get(room.code) !== room) throw new RequestError(404, '房间已过期');
      const name = playerName(body.name);
      const key = requestKey(req);
      const joined = key && room.joins.get(key);
      if (joined) {
        if (joined.name !== name || joined.requestedSeat !== body.seat) {
          throw new RequestError(409, '请求标识已用于其他入座操作');
        }
        if (room.tokens[joined.seat] !== joined.token) throw new RequestError(409, '此前的座位已退出，请重新加入');
        return json(res, 200, grant(room, joined.seat));
      }
      if (room.status !== 'waiting') throw new RequestError(409, '对局已开始或房间已关闭，不能加入');
      if (room.tokens.every(Boolean)) throw new RequestError(409, `房间已满，最多容纳${room.capacity}名玩家`);
      const seat = body.seat === undefined ? room.tokens.indexOf(null) : body.seat;
      if (!Number.isInteger(seat) || seat < 1 || seat >= room.capacity) {
        throw new RequestError(400, '请选择房间内的空闲客席');
      }
      if (room.tokens[seat]) throw new RequestError(409, '这个座位已有人加入');
      const token = randomBytes(32).toString('base64url');
      room.names[seat] = name;
      room.tokens[seat] = token;
      if (modeSizes[room.mode].length === 1 && room.tokens.every(Boolean)) {
        try { startGame(room); }
        catch (error) {
          room.names[seat] = room.tokens[seat] = null;
          throw error;
        }
      }
      if (key) room.joins.set(key, { name, seat, token, requestedSeat: body.seat });
      room.revision++;
      room.lastSeen = Date.now();
      syncDecisionTimer(room);
      return json(res, 200, grant(room, seat));
    }
    const token = tokenFrom(req);
    if (!route[2] && req.method === 'GET') {
      const seat = authenticate(room, token);
      room.lastSeen = Date.now();
      return json(res, 200, { view: view(room, seat) });
    }
    if (route[2] === 'action' && req.method === 'POST') {
      const action = await readObject(req);
      if (rooms.get(room.code) !== room) throw new RequestError(404, '房间已过期');
      const key = requestKey(req);
      const signature = JSON.stringify(action);
      const departed = token && room.departures.get(token);
      if (departed && key && departed.key === key && departed.signature === signature) {
        return json(res, 200, { view: departed.view });
      }
      const seat = authenticate(room, token);
      room.lastSeen = Date.now();
      const previous = key && room.requests[seat].get(key);
      if (previous) {
        if (previous !== signature) throw new RequestError(409, '请求标识已用于其他操作');
        return json(res, 200, { view: view(room, seat) });
      }
      advanceExpiredDecision(room, Date.now());
      if (action.type === 'choose' && room.timer?.expired) throw new RequestError(409, '操作已超时，请等待牌桌更新');
      if (action.type === 'choose' && room.hasTimedOut && action.revision === undefined) {
        throw new RequestError(409, '牌桌已经超时推进，请刷新并提交最新的牌桌版本');
      }
      commitAction(room, seat, action);
      if (room.tokens[seat] === null) {
        const left = { ...view(room, seat), names: [...room.names], rematch: [...room.rematch], status: 'closed' };
        if (key) room.departures.set(token, { key, signature, view: left });
        return json(res, 200, { view: left });
      }
      if (key) room.requests[seat].set(key, signature);
      return json(res, 200, { view: view(room, seat) });
    }
    throw new RequestError(405, '不支持此请求方式');
  }

  function close() {
    for (const room of rooms.values()) clearDecisionTimer(room);
  }

  return {handle, expireRooms, close};
}
