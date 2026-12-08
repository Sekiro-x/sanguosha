import { hasVoiceCatalog } from './local-media.js';

const skinRequests = new Map();
export function loadSkin(hero,skinId = 'classic') {
  const query = new URLSearchParams({hero,skin:skinId}).toString();
  if (!skinRequests.has(query)) {
    const request = fetch('/api/hero-media?' + query).then(response => {
      if (!response.ok) throw new Error('未能读取这款皮肤的立绘和台词。');
      return response.json();
    }).catch(error => {
      skinRequests.delete(query);
      throw error;
    });
    skinRequests.set(query,request);
  }
  return skinRequests.get(query);
}

const soundKey = 'sanguosha.voice.enabled';
let enabled = true;
try { enabled = localStorage.getItem(soundKey) !== 'off'; } catch {}
let blocked = false;
let player, playback;
let gameKey, cursor = 0;
let current, pending = [], timer;
let loadingCues = Promise.resolve();

function paint() {
  const caption = document.querySelector('#battle-subtitle');
  if (caption) {
    caption.hidden = !current;
    if (current && caption.textContent !== current.caption) caption.textContent = current.caption;
    if (!current) caption.textContent = '';
  }
  const toggle = document.querySelector('[data-control="tool-voice"]');
  if (toggle) {
    toggle.hidden = !hasVoiceCatalog;
    const label = enabled && !blocked ? '语音开' : '语音关';
    toggle.querySelector('span').textContent = label;
    toggle.setAttribute('aria-pressed', String(enabled && !blocked));
    toggle.title = enabled && !blocked ? '关闭牌局配音，保留字幕' : '开启牌局配音';
  }
}

function stopAudio() {
  const previous = playback;
  playback = null;
  if (player) {
    player.onended = null;
    player.onerror = null;
    player.pause();
  }
  previous?.finish?.('stopped');
}

function playClip(url, mode, finish) {
  stopAudio();
  player ??= new Audio();
  const request = {mode,finish};
  playback = request;
  const complete = status => {
    if (playback !== request) return;
    playback = null;
    player.onended = null;
    player.onerror = null;
    finish?.(status);
  };
  player.onended = () => complete('ended');
  player.onerror = () => complete('error');
  player.src = url;
  player.play().catch(error => {
    if (playback !== request) return;
    if (mode === 'battle' && error.name === 'NotAllowedError') {
      blocked = true;
      paint();
    }
    complete('error');
  });
}

export function stopPreview() {
  if (playback?.mode === 'preview') stopAudio();
}
export function previewLine(line, onEnd) {
  if (!line?.audio) { onEnd?.('error'); return; }
  playClip(line.audio, 'preview', onEnd);
}

function nextCue() {
  clearTimeout(timer);
  current = null;
  if (playback?.mode === 'battle') stopAudio();
  current = pending.shift();
  paint();
  if (!current) return;
  // Keep captions legible even when sound is disabled or a recording is unavailable.
  const cue = current;
  const readingTime = Math.min(6500, Math.max(2600, cue.text.length * 170));
  timer = setTimeout(nextCue, readingTime);
  if (!enabled || blocked || !cue.audio || playback?.mode === 'preview') return;
  clearTimeout(timer);
  // The host may still be fetching this recording for the first time.
  timer = setTimeout(nextCue, 45000);
  playClip(cue.audio, 'battle', status => {
    if (current !== cue) return;
    clearTimeout(timer);
    timer = setTimeout(nextCue, status === 'ended' ? 300 : readingTime);
  });
}

export function toggleBattleSound() {
  enabled = !enabled || blocked;
  blocked = false;
  try { localStorage.setItem(soundKey, enabled ? 'on' : 'off'); } catch {}
  if (playback?.mode === 'battle') stopAudio();
  if (current) {
    pending.unshift(current);
    nextCue();
  } else paint();
}

// All seats select the same alternate recording for a given public event.
function chooseLine(entry, event, key) {
  const lines = entry?.lines.filter(line => line.skill === event.skill);
  if (!lines?.length) return;
  const recordings = lines.filter(line => line.audio);
  const choices = recordings.length ? recordings : lines;
  let hash = 0;
  for (const char of key + '/' + event.id) hash = (Math.imul(hash,31) + char.charCodeAt(0)) >>> 0;
  return choices[hash % choices.length];
}

export function resetBattleVoice() {
  gameKey = undefined;
  loadingCues = Promise.resolve();
  cursor = 0;
  pending = [];
  current = null;
  clearTimeout(timer);
  if (playback?.mode === 'battle') stopAudio();
  paint();
}

export function updateBattleVoice(view) {
  if (!hasVoiceCatalog) return;
  const key = view.game?.voiceGameId;
  const events = view.game?.voiceEvents || [];
  if (!key) { resetBattleVoice(); return; }
  if (key !== gameKey) {
    resetBattleVoice();
    gameKey = key;
    cursor = events.at(-1)?.id || 0;
    return;
  }
  paint();
  const fresh = events.filter(event => event.id > cursor);
  if (!fresh.length) return;
  cursor = fresh.at(-1).id;
  loadingCues = loadingCues.then(async () => {
    if (gameKey !== key) return;
    const skins = await Promise.all(fresh.map(event =>
      loadSkin(event.hero,event.skinId ?? 'classic').catch(() => null)));
    if (gameKey !== key) return;
    for (const [i,event] of fresh.entries()) {
      const entry = skins[i];
      const line = chooseLine(entry, event, key);
      if (line) pending.push({...line,caption:entry.name + ' · ' + event.skill + '　' + line.text});
    }
    // Show the latest exchanges when a tab catches up after backgrounding.
    if (pending.length > 4) pending.splice(0,pending.length - 4);
    if (!current) nextCue();
  }).catch(() => {});
}
