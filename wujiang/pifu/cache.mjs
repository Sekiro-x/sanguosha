import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, rename, unlink, writeFile } from 'node:fs/promises';
import https from 'node:https';
import path from 'node:path';

const hosts = new Set([
  'patchwiki.biligame.com', 'web.sanguosha.com', 'x.sanguosha.com', 'xoss.sanguosha.com',
]);
const limits = new Map([['portrait', 16 * 1024 * 1024], ['audio', 8 * 1024 * 1024]]);
const agent = new https.Agent({
  keepAlive: true, maxSockets: 8, maxTotalSockets: 12, proxyEnv: process.env,
});
const pending = new Map();

function sourceUrl(value, base) {
  const url = new URL(value, base);
  if (url.protocol !== 'https:' || !hosts.has(url.hostname) || url.port || url.username || url.password) {
    throw new Error('媒体来源地址不受支持');
  }
  url.hash = '';
  return url;
}

function mpegOffset(head) {
  if (head.toString('ascii', 0, 3) !== 'ID3') return 0;
  const bytes = head.subarray(6, 10);
  if (head[3] < 2 || head[3] > 4 || bytes.some(b => b >= 128)) return -1;
  return 10 + bytes.reduce((size, b) => size * 128 + b, 0);
}

function mediaType(kind, head, tail, size, frames) {
  const tag = head.toString('latin1', 0, 4);
  if (kind === 'portrait') {
    if (head.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
        head.toString('ascii', 12, 16) === 'IHDR' && tail.subarray(-12).equals(Buffer.from('0000000049454e44ae426082','hex'))) {
      return 'image/png';
    }
    if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff &&
        tail[tail.length - 2] === 0xff && tail[tail.length - 1] === 0xd9) return 'image/jpeg';
    if (tag === 'RIFF' && head.toString('ascii', 8, 12) === 'WEBP' && head.readUInt32LE(4) + 8 === size) return 'image/webp';
  } else {
    if (tag === 'RIFF' && head.toString('ascii', 8, 12) === 'WAVE' && head.readUInt32LE(4) + 8 === size) return 'audio/wav';
    // Some recordings include a short encoder credit between the ID3 tag and the first MPEG frame.
    const count = tag.startsWith('ID3') ? frames.length - 3 : Math.min(1, frames.length - 3);
    for (let i = 0; i < count; i++) {
      const versionLayer = frames[i + 1], rate = frames[i + 2];
      if (frames[i] === 0xff && (versionLayer & 0xe0) === 0xe0 &&
          (versionLayer & 0x18) !== 0x08 && (versionLayer & 0x06) !== 0 &&
          (rate >> 4) < 15 && (rate & 0x0c) !== 0x0c) return 'audio/mpeg';
    }
  }
  return null;
}

async function existing(filename, kind) {
  let file;
  try {
    file = await open(filename, 'r');
    const { size } = await file.stat();
    if (size < 32 || size > limits.get(kind)) return null;
    const head = Buffer.alloc(32), tail = Buffer.alloc(12);
    const first = await file.read(head, 0, head.length, 0);
    const last = await file.read(tail, 0, tail.length, size - tail.length);
    if (first.bytesRead !== head.length || last.bytesRead !== tail.length) return null;
    let frames = head;
    if (kind === 'audio') {
      const offset = mpegOffset(head);
      if (offset < 0 || offset >= size) return null;
      if (offset > 0) {
        frames = Buffer.alloc(Math.min(128, size - offset));
        const read = await file.read(frames, 0, frames.length, offset);
        if (read.bytesRead !== frames.length) return null;
      }
    }
    const type = mediaType(kind, head, tail, size, frames);
    return type ? { filename, type } : null;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  } finally {
    if (file) await file.close();
  }
}

async function download(initialUrl, kind) {
  const signal = AbortSignal.timeout(30000);
  const max = limits.get(kind);
  let url = initialUrl;
  for (let redirects = 0; redirects <= 4; redirects++) {
    const referer = url.hostname === 'patchwiki.biligame.com' ? 'https://wiki.biligame.com/sgs/' : 'https://x.sanguosha.com/';
    const headers = { Referer: referer, 'Accept-Encoding': 'identity', 'User-Agent': 'Sanguosha-LAN/2.8' };
    const response = await new Promise((resolve, reject) => {
      https.get(url, { agent, signal, headers }, resolve).on('error', reject);
    });
    try {
      if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
        url = sourceUrl(response.headers.location, url);
        continue;
      }
      if (response.statusCode !== 200) throw new Error('远端媒体请求失败（HTTP ' + response.statusCode + '）');
      const announcedSize = Number(response.headers['content-length']);
      if (announcedSize > max) throw new Error('媒体文件过大');
      const chunks = [];
      let size = 0;
      for await (const chunk of response) {
        size += chunk.length;
        if (size > max) throw new Error('媒体文件过大');
        chunks.push(chunk);
      }
      if (!response.complete || size < 32 || (Number.isFinite(announcedSize) && announcedSize !== size)) throw new Error('媒体文件不完整');
      const data = Buffer.concat(chunks, size);
      const head = data.subarray(0, 32);
      const offset = kind === 'audio' ? mpegOffset(head) : 0;
      const frames = offset < 0 ? Buffer.alloc(0) : data.subarray(offset, offset + 128);
      const type = mediaType(kind, head, data.subarray(-12), size, frames);
      if (!type) throw new Error('远端文件的媒体格式不匹配');
      return { data, type };
    } finally {
      if (!response.readableEnded) response.destroy();
    }
  }
  throw new Error('媒体来源重定向过多');
}

async function load(filename, url, kind) {
  const saved = await existing(filename, kind);
  if (saved) return saved;
  const { data, type } = await download(url, kind);
  await mkdir(path.dirname(filename), { recursive: true });
  const temporary = filename + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, data, { flag: 'wx' });
    try {
      await rename(temporary, filename);
    } catch (error) {
      // A second host process can publish the same entry while this one downloads.
      if (!['EEXIST','EPERM','EACCES'].includes(error.code)) throw error;
      const winner = await existing(filename, kind);
      if (winner) return winner;
      throw error;
    }
    return { filename, type };
  } finally {
    await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
}

export async function cachedAsset({ url, kind, cacheDir }) {
  if (!limits.has(kind)) throw new Error('未知的媒体类别');
  const source = sourceUrl(url);
  const key = createHash('sha256').update(kind + '\n' + source.href).digest('hex');
  const filename = path.resolve(cacheDir, key);
  let task = pending.get(filename);
  if (!task) {
    task = load(filename, source, kind).finally(() => pending.delete(filename));
    pending.set(filename, task);
  }
  return task;
}
