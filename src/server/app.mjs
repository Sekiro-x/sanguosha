import { createServer } from 'node:http';
import path from 'node:path';
import { publicDirectory } from './config.mjs';
import { json, serveFile } from './http.mjs';
import { createMediaRoutes } from './media-routes.mjs';
import { createRoomRoutes } from './room-routes.mjs';

export { modeSizes } from '../game/index.mjs';

export function createAppServer({maxOpenRooms = 128, cacheDir = path.resolve(publicDirectory,'../.media-cache')} = {}) {
  const rooms = createRoomRoutes({maxOpenRooms});
  const media = createMediaRoutes(cacheDir);

  async function dispatch(req, res) {
    const {pathname, searchParams} = new URL(req.url, 'http://localhost');
    if (!pathname.startsWith('/api/')) return serveFile(req, res, pathname);
    if (await media(req, res, pathname, searchParams)) return;
    return rooms.handle(req, res, pathname);
  }

  const server = createServer((req, res) => {
    dispatch(req, res).catch(error => {
      if (res.headersSent || res.destroyed) return;
      json(res, error.status || 500, {error:error.status ? error.message : '服务暂时无法处理请求'});
    });
  });
  const cleanup = setInterval(rooms.expireRooms, 15 * 60 * 1000);
  cleanup.unref();
  server.on('close', () => {
    clearInterval(cleanup);
    rooms.close();
  });
  return server;
}
