#!/usr/bin/env node
// Maintenance only: resolve the complete catalog before publishing an offline index.
// Existing source files and validated downloads are reused on subsequent runs.
import {createHash, randomUUID} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {copyFile, mkdir, rename, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Worker} from 'node:worker_threads';
import {wikiCards, clientAtlas} from '../src/media/card-image-sources.mjs';
import {cachedAsset, readMediaFile} from '../wujiang/pifu/cache.mjs';
import {skinOptions, getSkin} from '../wujiang/pifu/index.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const outputDir = path.resolve(process.env.BUNDLE_OUTPUT_DIR || path.join(root, 'public/media'));
const cacheDir = path.resolve(process.env.BUNDLE_CACHE_DIR || path.join(root, '.media-cache'));
const reportFile = path.resolve(process.env.BUNDLE_REPORT_FILE || path.join(tmpdir(), 'sanguosha-offline-media-report.json'));
const concurrency = Number(process.env.BUNDLE_CONCURRENCY || 8);
const extensions = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp',
  'audio/mpeg': 'mp3', 'audio/wav': 'wav',
};

if (process.argv.includes('--help')) {
  console.log(`Usage: npm run bundle:media [-- --dry-run]

Downloads every portrait and speech source in the skin catalog, individual card
images, and the official atlas used for the remaining card illustrations.
Source bytes, image dimensions, and audio quality are retained. No music is fetched.

Environment:
  BUNDLE_CACHE_DIR    Validated download cache (default: .media-cache)
  BUNDLE_OUTPUT_DIR   Bundle directory (default: public/media)
  BUNDLE_REPORT_FILE  Progress/failure report (default: ${reportFile})
  BUNDLE_CONCURRENCY  Concurrent jobs, 1–8 (default: 8)

The index is replaced only when every required file succeeds. A failed run exits
nonzero and retains its cache so the next run can resume.`);
  process.exit(0);
}
if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 8) {
  throw new Error('BUNDLE_CONCURRENCY must be an integer from 1 to 8');
}
const unknown = process.argv.slice(2).filter(arg => arg !== '--dry-run');
if (unknown.length) throw new Error('Unknown arguments: ' + unknown.join(' '));

const sources = new Map();
const counts = {heroes: Object.keys(skinOptions).length, skins: 0, portraitReferences: 0, voiceReferences: 0};
function addSource(url, kind) {
  if (typeof url !== 'string' || !url) throw new Error('Missing ' + kind + ' source URL');
  const previous = sources.get(url);
  if (previous && previous.kind !== kind) throw new Error('Conflicting media types for ' + url);
  if (!previous) sources.set(url, {url, kind});
}
for (const [hero, options] of Object.entries(skinOptions)) {
  for (const {id} of options) {
    const skin = getSkin(hero, id);
    counts.skins++;
    addSource(skin.art?.url, 'portrait');
    counts.portraitReferences++;
    for (const line of skin.lines) {
      if (!line.audioSource) continue;
      addSource(line.audioSource, 'audio');
      counts.voiceReferences++;
    }
  }
}
for (const url of Object.values(wikiCards)) addSource(url, 'portrait');
addSource(clientAtlas.url, 'portrait');
const cardKeys = [...Object.keys(wikiCards), ...Object.keys(clientAtlas.cards)];
if (new Set(cardKeys).size !== cardKeys.length) throw new Error('Duplicate card image keys');
for (const key of cardKeys) {
  if (!/^[a-z0-9_-]+$/.test(key)) throw new Error('Unsafe card image key: ' + key);
}
Object.assign(counts, {
  imageSources: [...sources.values()].filter(source => source.kind === 'portrait').length,
  voiceSources: [...sources.values()].filter(source => source.kind === 'audio').length,
  sourceFiles: sources.size,
  cards: cardKeys.length,
});
if (process.argv.includes('--dry-run')) {
  console.log(JSON.stringify({counts, cacheDir, outputDir, reportFile, concurrency}, null, 2));
  process.exit(0);
}

async function atomicWrite(filename, data) {
  await mkdir(path.dirname(filename), {recursive: true});
  const temporary = filename + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, data, {flag: 'wx'});
    await rename(temporary, filename);
  } finally {
    await rm(temporary, {force: true});
  }
}

async function atomicCopy(source, destination) {
  await mkdir(path.dirname(destination), {recursive: true});
  const temporary = destination + '.' + randomUUID() + '.tmp';
  try {
    await copyFile(source, temporary);
    await rename(temporary, destination);
  } finally {
    await rm(temporary, {force: true});
  }
}

const startedAt = new Date().toISOString();
const failures = [];
const completedSources = new Map();
const storedSourceFiles = new Set();
const assets = {};
const cards = {};
let completed = 0;
let sourceBytes = 0;
let cardBytes = 0;
let reportQueue = Promise.resolve();

function report(status) {
  const snapshot = JSON.stringify({
    version: 1, status, startedAt, updatedAt: new Date().toISOString(),
    cacheDir, outputDir, counts, completed, succeeded: completedSources.size,
    cardsCompleted: Object.keys(cards).length, totalBytes: sourceBytes + cardBytes,
    failures: [...failures],
  }, null, 2) + '\n';
  // Concurrent download workers must not let an older snapshot replace a newer one.
  reportQueue = reportQueue.then(() => atomicWrite(reportFile, snapshot));
  return reportQueue;
}

function recordFailure(detail, error) {
  const failure = {...detail, message: error.message || String(error)};
  if (error.code) failure.code = error.code;
  if (error.status) failure.status = error.status;
  failures.push(failure);
  console.error('[failed] ' + (detail.url || detail.card || detail.stage) + ': ' + failure.message);
}

async function downloadSource({url, kind}) {
  try {
    const saved = await cachedAsset({url, kind, cacheDir});
    const extension = extensions[saved.type];
    if (!extension) throw new Error('Unsupported media type: ' + saved.type);
    // Different catalog URLs sometimes return the same bytes. Store that media once.
    const digest = createHash('sha256');
    for await (const chunk of createReadStream(saved.filename)) digest.update(chunk);
    const hash = digest.digest('hex');
    const file = (kind === 'audio' ? 'voices/' : 'portraits/') + hash + '.' + extension;
    const destination = path.join(outputDir, file);
    await atomicCopy(saved.filename, destination);
    const {size} = await stat(destination);
    assets[url] = {file, type: saved.type};
    completedSources.set(url, saved);
    if (!storedSourceFiles.has(file)) {
      storedSourceFiles.add(file);
      sourceBytes += size;
    }
  } catch (error) {
    recordFailure({stage: 'download', url, kind}, error);
  } finally {
    completed++;
  }
  if (completed % 100 === 0 || completed === sources.size) {
    console.log(`[media] ${completed}/${sources.size}, ${completedSources.size} saved, ${failures.length} failed`);
    await report('downloading');
  }
}

function extractAtlas(filename, directory) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../src/media/card-atlas.mjs', import.meta.url), {workerData: {filename, directory}});
    worker.once('error', reject);
    worker.once('exit', code => code === 0 ? resolve() : reject(new Error('Card atlas worker exited with code ' + code)));
  });
}

async function bundleCards() {
  for (const [key, url] of Object.entries(wikiCards)) {
    const saved = completedSources.get(url);
    if (!saved) {
      recordFailure({stage: 'card', card: key, url}, new Error('Required card source was not downloaded'));
      continue;
    }
    try {
      const file = 'cards/' + key + '.' + extensions[saved.type];
      await atomicCopy(saved.filename, path.join(outputDir, file));
      cards[key] = {file, type: saved.type};
      cardBytes += (await stat(path.join(outputDir, file))).size;
    } catch (error) {
      recordFailure({stage: 'card', card: key, url}, error);
    }
  }
  const atlas = completedSources.get(clientAtlas.url);
  if (!atlas) {
    for (const key of Object.keys(clientAtlas.cards)) {
      recordFailure({stage: 'card', card: key, url: clientAtlas.url}, new Error('Required card atlas was not downloaded'));
    }
    return;
  }
  // Stage the worker's output so a failed crop never damages a published card.
  const staging = path.join(cacheDir, 'card-atlas-' + randomUUID());
  try {
    await extractAtlas(atlas.filename, staging);
    for (const key of Object.keys(clientAtlas.cards)) {
      const image = await readMediaFile(path.join(staging, key + '.png'), 'portrait');
      if (!image || image.type !== 'image/png') throw new Error('Invalid extracted card: ' + key);
      const file = 'cards/' + key + '.png';
      await atomicCopy(image.filename, path.join(outputDir, file));
      cards[key] = {file, type: image.type};
      cardBytes += (await stat(path.join(outputDir, file))).size;
    }
  } catch (error) {
    recordFailure({stage: 'card-atlas', url: clientAtlas.url}, error);
  } finally {
    await rm(staging, {recursive: true, force: true});
  }
}

async function main() {
  console.log(`[media] Bundling ${counts.heroes} heroes, ${counts.skins} skins, ${counts.sourceFiles} unique sources and ${counts.cards} cards`);
  console.log('[media] Cache: ' + cacheDir + '\n[media] Report: ' + reportFile);
  await report('downloading');
  const queue = [...sources.values()];
  let next = 0;
  await Promise.all(Array.from({length: concurrency}, async () => {
    while (next < queue.length) await downloadSource(queue[next++]);
  }));
  await report('cards');
  await bundleCards();
  if (failures.length || Object.keys(assets).length !== sources.size || Object.keys(cards).length !== cardKeys.length) {
    await report('failed');
    console.error(`[media] Incomplete: ${failures.length} failures. Existing index.json was retained. Rerun to reuse the cache.`);
    process.exitCode = 1;
    return;
  }
  const sorted = entries => Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)));
  counts.storedSourceFiles = storedSourceFiles.size;
  const manifest = {version: 1, assets: sorted(assets), cards: sorted(cards), counts, totalBytes: sourceBytes + cardBytes};
  await atomicWrite(path.join(outputDir, 'index.json'), JSON.stringify(manifest, null, 2) + '\n');
  await report('complete');
  console.log(`[media] Complete: ${sources.size} source files, ${cardKeys.length} cards, ${(manifest.totalBytes / 1024 / 1024).toFixed(1)} MiB`);
}

main().catch(async error => {
  recordFailure({stage: 'bundle'}, error);
  // Preserve diagnostics even if an earlier progress write itself failed.
  reportQueue = reportQueue.catch(() => {});
  await report('failed').catch(reportError => console.error('[media] Report failed: ' + reportError.message));
  process.exitCode = 1;
});
