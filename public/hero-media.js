import { lowerMusic } from './battle-music.js';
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
let cardSpeaking = false;

export function setCardSpeaking(value) {
  if (cardSpeaking === value) return;
  cardSpeaking = value;
  lowerMusic(value, 'card');
  if (playback?.mode === 'battle') player.volume = value ? 0.35 : 1;
}

let gameKey, cursor = 0;
let current, pending = [], timer;
let loadingCues = Promise.resolve();
const skillDurationMs = 1800;
let skillTimer;
const skillBadge = document.createElement('span');
skillBadge.className = 'fighter-skill';
skillBadge.setAttribute('role', 'status');

function paint() {
  // The table replaces every portrait when a new room revision arrives.
  if (current && skillTimer) {
    const frame = document.querySelector(`.fighter[data-seat="${current.seat}"] .fighter-frame`);
    if (frame && skillBadge.parentNode !== frame) frame.append(skillBadge);
  }
  const toggle = document.querySelector('[data-control="tool-voice"]');
  if (toggle) {
    toggle.hidden = !hasVoiceCatalog;
    const label = enabled && !blocked ? '语音开' : '语音关';
    toggle.querySelector('span').textContent = label;
    toggle.setAttribute('aria-pressed', String(enabled && !blocked));
    toggle.title = enabled && !blocked ? '关闭武将语音' : '开启武将语音';
  }
}

function stopAudio() {
  const previous = playback;
  playback = null;
  if (player) {
    player.onplaying = player.onended = player.onerror = null;
    player.pause();
    lowerMusic(false);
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
    player.onplaying = player.onended = player.onerror = null;
    lowerMusic(false);
    finish?.(status);
  };
  player.onplaying = () => lowerMusic(true);
  player.onended = () => complete('ended');
  player.onerror = () => complete('error');
  player.volume = mode === 'battle' && cardSpeaking ? 0.35 : 1;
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

function hideSkill() {
  clearTimeout(skillTimer);
  skillTimer = undefined;
  skillBadge.remove();
}

function nextCue() {
  hideSkill();
  current = pending.shift();
  if (current && current.skill !== '阵亡') {
    skillBadge.textContent = current.skill;
    skillTimer = setTimeout(hideSkill, skillDurationMs);
  }
  playCurrent();
}

function playCurrent() {
  if (playback?.mode === 'battle') stopAudio();
  clearTimeout(timer);
  paint();
  const cue = current;
  if (!cue) return;
  if (!enabled || blocked || !cue.audio || playback?.mode === 'preview') {
    timer = setTimeout(nextCue, skillDurationMs);
    return;
  }
  // The host may still be fetching this recording for the first time.
  timer = setTimeout(nextCue, 45000);
  playClip(cue.audio, 'battle', status => {
    if (current !== cue) return;
    clearTimeout(timer);
    timer = setTimeout(nextCue, status === 'ended' ? 300 : skillDurationMs);
  });
}

export function toggleBattleSound() {
  enabled = !enabled || blocked;
  blocked = false;
  try { localStorage.setItem(soundKey, enabled ? 'on' : 'off'); } catch {}
  playCurrent();
}

// All seats select the same alternate recording for a given public event.
function chooseLine(entry, event, key) {
  const choices = entry?.lines.filter(line => line.skill === event.skill && line.audio);
  if (!choices?.length) return;
  let hash = 0;
  for (const char of key + '/' + event.id) hash = (Math.imul(hash,31) + char.charCodeAt(0)) >>> 0;
  return choices[hash % choices.length];
}

export function resetBattleVoice() {
  gameKey = undefined;
  loadingCues = Promise.resolve();
  cursor = 0;
  pending = [];
  hideSkill();
  current = null;
  clearTimeout(timer);
  if (playback?.mode === 'battle') stopAudio();
  paint();
}

export function updateBattleVoice(view) {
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
      hasVoiceCatalog ? loadSkin(event.hero,event.skinId ?? 'classic').catch(() => null) : null));
    if (gameKey !== key) return;
    for (const [i,event] of fresh.entries()) {
      const audio = chooseLine(skins[i], event, key)?.audio;
      pending.push({seat:event.seat, skill:event.skill, audio});
    }
    // Show the latest exchanges when a tab catches up after backgrounding.
    if (pending.length > 4) pending.splice(0,pending.length - 4);
    if (!current) nextCue();
  }).catch(() => {});
}
