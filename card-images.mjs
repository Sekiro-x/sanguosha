import path from 'node:path';
import {Worker} from 'node:worker_threads';
import {clientAtlas, wikiCards} from './card-image-sources.mjs';
import {cachedAsset, readMediaFile} from './wujiang/pifu/cache.mjs';

export const cardImageKeys = [...Object.keys(wikiCards),...Object.keys(clientAtlas.cards)].sort();

async function buildFrames(cacheDir,directory) {
  const {filename} = await cachedAsset({url:clientAtlas.url,kind:'portrait',cacheDir});
  await new Promise((resolve,reject) => {
    const worker = new Worker(new URL('./card-atlas.mjs',import.meta.url),{workerData:{filename,directory},execArgv:[]});
    worker.once('error',reject);
    worker.once('exit',code => code === 0 ? resolve() : reject(new Error('图集切片处理失败')));
  });
}

export function cardImageResolver(publicDirectory,cacheDir) {
  const local = path.join(publicDirectory,'art','wiki-cards');
  const directory = path.join(cacheDir,'card-frames',clientAtlas.sha256);
  let building;
  return async function resolveCard(key) {
    if (!Object.hasOwn(wikiCards,key) && !Object.hasOwn(clientAtlas.cards,key)) return null;
    const installed = await readMediaFile(path.join(local,key+'.webp'),'portrait');
    if (installed) return installed;
    if (Object.hasOwn(wikiCards,key)) return cachedAsset({url:wikiCards[key],kind:'portrait',cacheDir});

    const filename = path.join(directory,key+'.png');
    const saved = await readMediaFile(filename,'portrait');
    if (saved) return saved;
    building ??= buildFrames(cacheDir,directory).finally(() => {building = undefined;});
    await building;
    const frame = await readMediaFile(filename,'portrait');
    if (!frame) throw new Error('牌图切片不完整');
    return frame;
  };
}
