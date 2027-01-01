import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { publicDirectory } from './config.mjs';

const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.wav':'audio/wav', '.m4a':'audio/mp4',
  '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(data));
}

export async function readObject(req) {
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

export async function serveFile(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new RequestError(405, '不支持此请求方式');
  let decoded;
  try { decoded = decodeURIComponent(pathname); }
  catch { throw new RequestError(400, '页面地址格式有误'); }
  const filename = path.resolve(publicDirectory, '.' + (decoded === '/' ? '/index.html' : decoded));
  if (!filename.startsWith(publicDirectory) || filename.includes('\0')) throw new RequestError(404, '页面不存在');
  return sendFile(req,res,filename,contentTypes[path.extname(filename).toLowerCase()] || 'application/octet-stream',pathname.startsWith('/art/') || pathname.startsWith('/music/') || pathname.startsWith('/audio/'));
}

export async function sendFile(req,res,filename,type,cacheable) {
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
