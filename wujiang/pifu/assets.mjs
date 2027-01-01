import { readFileSync } from 'node:fs';
import path from 'node:path';
import { readCachedAsset, readMediaFile } from './cache.mjs';
import { createBundledMediaReader } from '../../src/media/bundled-media.mjs';

// A host can keep its v2.8 files. Match recordings by their credited source,
// so replacing a skin or changing the order of its lines cannot mix voices.
export function createAssetResolver(publicDirectory,cacheDir) {
  const readBundled = createBundledMediaReader(publicDirectory);
  const localAudio = new Map();
  const voices = path.join(publicDirectory,'art','voices') + path.sep;
  try {
    const oldCatalog = JSON.parse(readFileSync(path.join(publicDirectory,'art','hero-media.json'),'utf8'));
    for (const record of Object.values(oldCatalog)) {
      for (const line of record?.lines || []) {
        if (!line.audioSource || !line.audio?.startsWith('/art/voices/')) continue;
        const filename = path.resolve(publicDirectory,'.' + line.audio);
        if (filename.startsWith(voices)) localAudio.set(line.audioSource,filename);
      }
    }
  } catch { /* The v2.8 voice catalog is optional. */ }

  return async function resolveAsset(hero,skin,file) {
    const portrait = file === 'portrait';
    const kind = portrait ? 'portrait' : 'audio';
    const url = portrait ? skin.art?.url : skin.lines[file]?.audioSource;
    if (!url) return null;
    const bundled = await readBundled('assets',url,kind);
    if (bundled) return bundled;
    const local = portrait
      ? skin.portraitSkinId === 'classic' && path.join(publicDirectory,'art','wiki-portraits',hero + '.webp')
      : localAudio.get(url);
    if (local) {
      const installed = await readMediaFile(local, kind).catch(() => null);
      if (installed) return installed;
    }
    return readCachedAsset({url, kind, cacheDir});
  };
}
