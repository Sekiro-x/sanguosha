import { modeSizes } from '../game/index.mjs';
import { heroPackSettings } from '../../wujiang/selection.mjs';
import { RequestError } from './http.mjs';

export function playerName(value) {
  if (typeof value !== 'string' || !value.trim() || [...value.trim()].length > 16) {
    throw new RequestError(400, '请输入 1 到 16 个字的昵称');
  }
  return value.trim();
}

export function roomSettings({mode = 'identity', ai = false, capacity, heroPacks}) {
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

export function requestKey(req) {
  const key = req.headers['idempotency-key'];
  if (key === undefined) return null;
  if (typeof key !== 'string' || key.length > 128 || !key.trim()) {
    throw new RequestError(400, '请求标识格式有误');
  }
  return key;
}

export function tokenFrom(req) {
  return /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
}

export function authenticate(room, token) {
  const seat = token ? room.tokens.indexOf(token) : -1;
  if (seat === -1) throw new RequestError(401, '座位凭证无效，请重新加入房间');
  return seat;
}
