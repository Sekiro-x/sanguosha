import { hasVoiceCatalog } from './local-media.js';

let mediaRequest;
let hasRecordings = false;
export function loadHeroMedia() {
  if (!hasVoiceCatalog) return Promise.resolve({});
  if (!mediaRequest) {
    mediaRequest = fetch('/art/hero-media.json').then(response => {
      if (!response.ok) throw new Error('未能读取武将立绘与台词。');
      return response.json();
    }).then(media => {
      hasRecordings = Object.values(media).some(entry => entry.lines?.some(line => line.audio));
      paint();
      return media;
    }).catch(error => {
      mediaRequest = null;
      throw error;
    });
  }
  return mediaRequest;
}

const soundKey = 'sanguosha.voice.enabled';
let enabled = true;
try { enabled = localStorage.getItem(soundKey) !== 'off'; } catch {}
let blocked = false;
let player, playback;
let gameKey, cursor = 0;
let current, pending = [], timer;

function paint() {
  const caption = document.querySelector('#battle-subtitle');
  if (caption) {
    caption.hidden = !current;
    if (current && caption.textContent !== current.caption) caption.textContent = current.caption;
    if (!current) caption.textContent = '';
  }
  const toggle = document.querySelector('[data-control="tool-voice"]');
  if (toggle) {
    toggle.hidden = !hasRecordings;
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
  timer = setTimeout(nextCue, 15000);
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
    loadHeroMedia().catch(() => {});
    return;
  }
  paint();
  const fresh = events.filter(event => event.id > cursor);
  if (!fresh.length) return;
  cursor = fresh.at(-1).id;
  loadHeroMedia().then(media => {
    if (gameKey !== key) return;
    for (const event of fresh) {
      const entry = media[event.hero];
      const line = chooseLine(entry, event, key);
      if (line) pending.push({...line,caption:entry.name + ' · ' + event.skill + '　' + line.text});
    }
    // Show the latest exchanges when a tab catches up after backgrounding.
    if (pending.length > 4) pending.splice(0,pending.length - 4);
    if (!current) nextCue();
  }).catch(() => {});
}
