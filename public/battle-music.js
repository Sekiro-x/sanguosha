import { hasCustomMusic } from './local-media.js';

const key = 'sanguosha.music.enabled';
let track = hasCustomMusic ? '/music/custom.mp3' : null;
let failed = false;
let enabled = true;
try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
let active = false;
let speaking = false;
let player;

function paint() {
  const button = document.querySelector('[data-control="tool-music"]');
  if (!button) return;
  if (!track) {
    button.removeAttribute('aria-pressed');
    button.querySelector('span').textContent = failed ? '重选音乐' : '选音乐';
    button.title = failed ? '无法播放此音频，请重新选择' : '选择本机背景音乐，仅在本标签页播放';
    button.setAttribute('aria-label', button.title);
    return;
  }
  button.setAttribute('aria-label', '背景音乐');
  const on = enabled && player?.context.state === 'running';
  button.setAttribute('aria-pressed', String(on));
  button.querySelector('span').textContent = on ? '音乐开' : '音乐关';
  button.title = on ? '关闭背景音乐' : '开启背景音乐';
}

// Unlock audio during the room button gesture, before waiting for the server.
// The track itself isn't loaded until the table opens.
export function prepareMusic() {
  if (!track || !enabled || document.hidden || !window.AudioContext) return;
  if (!player) {
    try {
      const context = new AudioContext();
      const gain = context.createGain();
      gain.connect(context.destination);
      context.onstatechange = paint;
      player = {context, gain, started:false, controller:new AbortController()};
    } catch { return; }
  }
  player.context.resume().catch(paint);
}

export function lowerMusic(value) {
  speaking = value;
  if (!player) return;
  const {context,gain} = player;
  gain.gain.setTargetAtTime(speaking ? 0.08 : 0.28, context.currentTime, speaking ? 0.04 : 0.25);
}

async function playLoop(current) {
  const {context,gain,controller} = current;
  current.started = true;
  try {
    // Locally picked files never leave this tab.
    let audio = track;
    if (typeof track === 'string') {
      const response = await fetch(track, {signal:controller.signal});
      if (!response.ok) throw new Error('无法读取房主的背景音乐');
      audio = response;
    }
    const buffer = await context.decodeAudioData(await audio.arrayBuffer());
    if (player !== current) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    gain.gain.value = 0;
    lowerMusic(speaking);
    source.start();
  } catch {
    if (player !== current) return;
    dispose();
    track = null;
    failed = true;
    paint();
  }
}

function dispose() {
  if (!player) return;
  player.controller.abort();
  player.context.onstatechange = null;
  player.context.close().catch(() => {});
  player = null;
}

function sync() {
  if (active && enabled && !document.hidden) {
    prepareMusic();
    if (player && !player.started) playLoop(player);
  } else {
    player?.context.suspend().catch(() => {});
  }
  paint();
}

export function toggleMusic() {
  if (!track) {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'audio/*';
    picker.onchange = () => {
      if (!active || !picker.files.length) return;
      track = picker.files[0];
      failed = false;
      setEnabled(true);
    };
    picker.click();
    return;
  }
  setEnabled(!enabled || player?.context.state !== 'running');
}

function setEnabled(value) {
  enabled = value;
  try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
  sync();
}

// Polling replaces the toolbar, but must not restart the loop.
export function setMusicActive(value) {
  const entering = value && !active;
  active = value;
  if (!active) dispose();
  if (entering) sync();
  else paint();
}

document.addEventListener('visibilitychange', () => { if (active) sync(); });
document.addEventListener('click', event => {
  if (active && enabled && player?.context.state === 'suspended' && !event.target.closest('[data-control="tool-music"]')) sync();
}, true);
