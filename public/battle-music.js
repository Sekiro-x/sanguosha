import { hasCustomMusic } from './local-media.js';

const key = 'sanguosha.music.enabled';
const theme = ['/music/sanguosha.mp3'];
if (document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"')) {
  theme.unshift('/music/sanguosha.ogg');
}
let tracks = hasCustomMusic ? ['/music/custom.mp3', ...theme] : theme;
let enabled = true;
try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
let active = false;
let speaking = false;
let player;

function paint() {
  const button = document.querySelector('[data-control="tool-music"]');
  if (!button) return;
  if (!tracks.length) {
    button.removeAttribute('aria-pressed');
    button.querySelector('span').textContent = '重选音乐';
    button.title = '无法播放此音频，请重新选择';
    button.setAttribute('aria-label', button.title);
    return;
  }
  button.setAttribute('aria-label', '背景音乐');
  const on = enabled && player?.context.state === 'running';
  button.setAttribute('aria-pressed', String(on));
  button.querySelector('span').textContent = on ? '音乐开' : '音乐关';
  button.title = (on ? '关闭背景音乐' : '开启背景音乐') + ' · 右键选择本机音乐';
}

// Unlock audio during the room button gesture, before waiting for the server.
// The track itself isn't loaded until the table opens.
export function prepareMusic() {
  if (!tracks.length || !enabled || document.hidden || !window.AudioContext) return;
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
  for (const track of tracks) {
    try {
      // Locally picked files never leave this tab.
      let audio = track;
      if (typeof track === 'string') {
        audio = await fetch(track, {signal:controller.signal});
        if (!audio.ok) continue;
      }
      const buffer = await context.decodeAudioData(await audio.arrayBuffer());
      if (player !== current) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      if (theme.includes(track)) {
        // Skip only the quiet lead-in and tail of the bundled recording.
        source.loopStart = 1.7;
        source.loopEnd = 217.7;
      }
      source.connect(gain);
      gain.gain.value = 0;
      lowerMusic(speaking);
      source.start(0, source.loopStart);
      return;
    } catch {
      if (player !== current) return;
    }
  }
  dispose();
  tracks = [];
  paint();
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

export function pickMusic(event) {
  event?.preventDefault();
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'audio/*';
  picker.onchange = () => {
    if (!active || !picker.files.length) return;
    dispose();
    tracks = [picker.files[0]];
    setEnabled(true);
  };
  picker.click();
}

export function toggleMusic() {
  if (!tracks.length) return pickMusic();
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
