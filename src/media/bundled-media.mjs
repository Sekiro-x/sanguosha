import { readFileSync, realpathSync } from 'node:fs';
import { realpath } from 'node:fs/promises';
import path from 'node:path';
import { readMediaFile } from '../../wujiang/pifu/cache.mjs';

// The bundle is indexed by credited source URL, so skin order cannot mix assets.
export function createBundledMediaReader(publicDirectory) {
  let manifest, directory;
  try {
    directory = realpathSync(path.join(publicDirectory,'media'));
    manifest = JSON.parse(readFileSync(path.join(directory,'index.json'),'utf8'));
    if (manifest?.version !== 1) manifest = null;
  } catch { /* Older installations can still use their local files and cache. */ }

  return async function readBundledMedia(section,key,kind) {
    if (!['assets','cards'].includes(section) || !['portrait','audio'].includes(kind)) return null;
    const entries = manifest?.[section];
    const entry = entries && Object.hasOwn(entries,key) ? entries[key] : null;
    const folder = section === 'cards' ? 'cards' : kind === 'portrait' ? 'portraits' : 'voices';
    if (typeof entry?.file !== 'string' || !entry.file.startsWith(folder + '/') ||
        !/^[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|mp3|wav)$/.test(entry.file.slice(folder.length + 1))) return null;
    let filename;
    try { filename = await realpath(path.join(directory,entry.file)); }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
    // Also reject symlinks that leave the media directory.
    if (!filename.startsWith(directory + path.sep)) return null;
    const media = await readMediaFile(filename,kind);
    return media?.type === entry.type ? media : null;
  };
}
