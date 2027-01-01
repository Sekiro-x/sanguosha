import { createServer } from 'node:http';
import { randomBytes, randomInt } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createGame, gameView, act, modeSizes, decisionTimeoutMs, pendingHeroSeats, pendingDecisionSeats, timeoutChoice } from './game.mjs';
import { chooseAI } from './ai.mjs';
import { referenceGuide } from './reference.mjs';
import { getSkin, skinDetails, skinOptions } from './wujiang/pifu/index.mjs';
import { cardImageKeys, cardImageResolver } from './card-images.mjs';
import { createAssetResolver } from './wujiang/pifu/assets.mjs';
import { heroPackCatalog, heroPackSettings, heroPackNames } from './wujiang/selection.mjs';

export { modeSizes };

const publicDirectory = fileURLToPath(new URL('./public/', import.meta.url));
const roomLifetime = 24 * 60 * 60 * 1000;
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.wav':'audio/wav', '.m4a':'audio/mp4',
  '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(data));
}

async function readObject(req) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw new RequestError(415, '请使用 JSON 格式发送请求');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16 * 1024) throw new RequestError(413, '请求内容过大');
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {}
  throw new RequestError(400, '请求内容格式有误');
}

function playerName(value) {
  if (typeof value !== 'string' || !value.trim() || [...value.trim()].length > 16) {
    throw new RequestError(400, '请输入 1 到 16 个字的昵称');
  }
  return value.trim();
}

function roomSettings({mode = 'identity', ai = false, capacity, heroPacks}) {
  if (typeof mode !== 'string' || !Object.hasOwn(modeSizes, mode)) {
    throw new RequestError(400, '请选择身份场、斗地主或 1V1');
  }
  if (typeof ai !== 'boolean') throw new RequestError(400, 'AI 对战选项无效');
  const sizes = modeSizes[mode];
  if (capacity === undefined) capacity = ai ? sizes[0] : sizes.at(-1);
  if (!sizes.includes(capacity)) throw new RequestError(400, '该模式支持的人数为 ' + sizes.join('、') + ' 人');
  if (!ai && capacity !== sizes.at(-1)) {
    throw new RequestError(400, '身份场按实际入座人数开局，无需预选人数');
  }
  let selected;
  try { selected=heroPackSettings(mode,ai ? capacity : sizes[0],heroPacks); }
  catch(error) { throw new RequestError(400,error.message); }
  return { mode, capacity, ai, ...selected };
}

function requestKey(req) {
  const key = req.headers['idempotency-key'];
  if (key === undefined) return null;
  if (typeof key !== 'string' || key.length > 128 || !key.trim()) {
    throw new RequestError(400, '请求标识格式有误');
  }
  return key;
}

function lanUrls(port) {
  const addresses = new Set();
  for (const entry of Object.values(networkInterfaces()).flat()) {
    if (entry && !entry.internal && (entry.family === 'IPv4' || entry.family === 4)) {
      addresses.add('http://' + entry.address + ':' + port);
    }
  }
  return [...addresses];
}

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

function tokenFrom(req) {
  return /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
}

function authenticate(room, token) {
  const seat = token ? room.tokens.indexOf(token) : -1;
  if (seat === -1) throw new RequestError(401, '座位凭证无效，请重新加入房间');
  return seat;
}

function startProblem(room, playerCount) {
  const sizes = modeSizes[room.mode];
  if (playerCount < sizes[0]) return sizes.length === 1
    ? `还需 ${sizes[0] - playerCount} 人入座，坐满后自动开始。`
    : `身份场至少需要${sizes[0]}名玩家，当前有${playerCount}人`;
  try { heroPackSettings(room.mode,playerCount,room.heroPacks); }
  catch(error) { return error.message; }
  return null;
}

function startGame(room) {
  // AI seats have names but never receive credentials.
  const seats = room.names.flatMap((name,seat)=>name ? [seat] : []);
  const problem = startProblem(room,seats.length);
  if (problem) throw new RequestError(409,problem);
  let game;
  try { game = createGame(room.mode,seats.length,{heroPacks:room.heroPacks}); }
  catch(error) { throw new RequestError(400,error.message); }
  // Keep each seat's credentials and idempotency history together when empty
  // waiting-room seats disappear. The host remains at seat 0.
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

function applyAction(room, seat, action, context) {
  // Other seats can submit the same selection batch from its opening revision.
  // Cosmetics also leave the current decision valid.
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

function clearDecisionTimer(room) {
  if (!room.timer) return;
  clearTimeout(room.timer.handle);
  clearTimeout(room.timer.aiHandle);
  room.timer = null;
}

// Seat zero is the human. Shared prompts can still need another AI answer
// after a player has replied, without starting a second deadline.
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
      // The normal deadline remains armed if the strategy cannot answer.
    }
  }, 650).unref();
}

function syncDecisionTimer(room) {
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

function commitAction(room, seat, action, context) {
  applyAction(room, seat, action, context);
  room.revision++;
  if (action.type === 'skin') room.skinRevisions[seat] = room.revision;
  syncDecisionTimer(room);
}

function advanceExpiredDecision(room, now) {
  const timer = room.timer;
  if (!timer || (!timer.expired && now < timer.deadline)) return;
  // This check and both action paths run synchronously, so the same choice
  // can only be settled once, even if the timer and an HTTP request are ready.
  try {
    const announce = !timer.expired;
    timer.expired = true;
    const seats = timer.seat === null ? pendingDecisionSeats(room.game) : [timer.seat];
    for (const seat of seats) {
      if (room.timer !== timer) break;
      commitAction(room, seat, { type: 'choose', value: timeoutChoice(room.game, seat) }, { timedOut: announce });
    }
    if (room.timer === timer && timer.prompt.kind === 'playMenu') {
      // Cancelling an unpaid target at the deadline returns to the expired play menu.
      commitAction(room, timer.seat, { type: 'choose', value: 'end' });
    }
    if (room.timer === timer) {
      // Resolve one more mandatory cost/target next tick without blocking other rooms.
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

async function serveFile(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new RequestError(405, '不支持此请求方式');
  let decoded;
  try { decoded = decodeURIComponent(pathname); }
  catch { throw new RequestError(400, '页面地址格式有误'); }
  const filename = path.resolve(publicDirectory, '.' + (decoded === '/' ? '/index.html' : decoded));
  if (!filename.startsWith(publicDirectory) || filename.includes('\0')) throw new RequestError(404, '页面不存在');
  return sendFile(req,res,filename,contentTypes[path.extname(filename).toLowerCase()] || 'application/octet-stream',pathname.startsWith('/art/') || pathname.startsWith('/music/') || pathname.startsWith('/audio/'));
}

async function sendFile(req,res,filename,type,cacheable) {
  const info = await stat(filename).catch(() => null);
  if (!info?.isFile()) throw new RequestError(404, '页面不存在');
  const headers = {'Content-Type':type, 'Content-Length':info.size, 'X-Content-Type-Options':'nosniff', 'Cache-Control':'no-cache'};
  if (cacheable) {
    headers.ETag = 'W/"' + info.size + '-' + Math.trunc(info.mtimeMs) + '"';
    if (!req.headers.range && req.headers['if-none-match'] === headers.ETag) {
      res.writeHead(304, {ETag:headers.ETag, 'Cache-Control':'no-cache'});
      return res.end();
    }
  }
  let range;
  if (type.startsWith('audio/')) {
    headers['Accept-Ranges'] = 'bytes';
    const slice = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (slice && (slice[1] || slice[2])) {
      const start = slice[1] ? Number(slice[1]) : Math.max(0, info.size - Number(slice[2]));
      const end = slice[1] && slice[2] ? Math.min(info.size - 1, Number(slice[2])) : info.size - 1;
      if (start > end || start >= info.size) {
        res.writeHead(416, {'Content-Range':'bytes */' + info.size});
        return res.end();
      }
      range = {start,end};
      headers['Content-Length'] = end - start + 1;
      headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + info.size;
    }
  }
  res.writeHead(range ? 206 : 200,headers);
  if (req.method === 'HEAD') return res.end();
  const source = createReadStream(filename,range);
  source.on('error', () => res.destroy());
  res.on('close', () => source.destroy());
  source.pipe(res);
}

export function createAppServer({ maxOpenRooms = 128, cacheDir = path.resolve(publicDirectory,'../.media-cache') } = {}) {
  const rooms = new Map();
  const created = new Map();
  const resolveAsset = createAssetResolver(publicDirectory,cacheDir);
  const resolveCard = cardImageResolver(publicDirectory,cacheDir);
  const localMedia = {
    cards: cardImageKeys,
    voices: true,
    skinOptions,
  };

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

  async function dispatch(req, res) {
    const { pathname, searchParams } = new URL(req.url, 'http://localhost');
    if (!pathname.startsWith('/api/')) return serveFile(req, res, pathname);
    if (pathname === '/api/info' && req.method === 'GET') {
      return json(res, 200, { urls: lanUrls(req.socket.localPort) });
    }
    if (pathname === '/api/guide' && req.method === 'GET') {
      return json(res, 200, referenceGuide());
    }
    if (pathname === '/api/hero-packs' && req.method === 'GET') {
      return json(res, 200, heroPackCatalog());
    }
    if (pathname === '/api/local-media' && req.method === 'GET') {
      return json(res, 200, localMedia);
    }
    if (pathname === '/api/card-image') {
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new RequestError(405,'不支持此请求方式');
      const media = await resolveCard(searchParams.get('key')).catch(() => {
        throw new RequestError(503,'主机暂时无法读取这张牌图，请稍后重试');
      });
      if (!media) throw new RequestError(404,'没有这张牌图');
      return sendFile(req,res,media.filename,media.type,true);
    }
    if (pathname === '/api/hero-media' || pathname === '/api/skin-asset') {
      const asset = pathname === '/api/skin-asset';
      if (req.method !== 'GET' && !(asset && req.method === 'HEAD')) throw new RequestError(405,'不支持此请求方式');
      const hero = searchParams.get('hero');
      const skin = getSkin(hero,searchParams.get('skin') ?? 'classic');
      if (!skin) throw new RequestError(404,'没有这个武将或皮肤');
      if (!asset) return json(res,200,skinDetails(hero,skin));
      const file = searchParams.get('file') ?? '';
      if (file !== 'portrait' && !/^(0|[1-9]\d{0,3})$/.test(file)) throw new RequestError(404,'没有这项皮肤素材');
      const media = await resolveAsset(hero,skin,file).catch(() => {
        throw new RequestError(503,'主机无法读取此素材，请检查本地素材文件后重试');
      });
      if (!media) throw new RequestError(404,'没有这项皮肤素材');
      if (file === 'portrait') {
        res.setHeader('X-SGS-Portrait-Skin', skin.portraitSkinId);
        res.setHeader('X-SGS-Portrait-Fallback', skin.portraitFallback ? '1' : '0');
      }
      return sendFile(req,res,media.filename,media.type,true);
    }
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
      // Authenticate after reading the body: the seat could have changed hands while awaiting input.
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

  const server = createServer((req, res) => {
    dispatch(req, res).catch((error) => {
      if (res.headersSent || res.destroyed) return;
      json(res, error.status || 500, { error: error.status ? error.message : '服务暂时无法处理请求' });
    });
  });
  const cleanup = setInterval(expireRooms, 15 * 60 * 1000);
  cleanup.unref();
  server.on('close', () => {
    clearInterval(cleanup);
    for (const room of rooms.values()) clearDecisionTimer(room);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const portIndex = args.indexOf('--port');
  const rawPort = portIndex >= 0 ? args[portIndex + 1] : args.find((arg) => arg.startsWith('--port='))?.slice(7) ?? process.env.PORT ?? 3000;
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error('端口无效，请设置 0 到 65535 之间的整数');
    process.exit(1);
  }
  const server = createAppServer();
  server.on('error', (error) => {
    console.error('无法启动房间服务：' + error.message);
    process.exitCode = 1;
  });
  server.listen(port, '0.0.0.0', () => {
    const actualPort = server.address().port;
    console.log('本机打开 http://localhost:' + actualPort);
    for (const url of lanUrls(actualPort)) console.log('同一局域网的玩家打开 ' + url);
  });
}
