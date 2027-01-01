import { createVolume } from './audio-level.js';

export const musicVolume = createVolume('music', 28, () => {
  adjustVolume(true);
  sync();
});

const theme = ['/music/sanguosha.mp3'];
if (document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"')) {
  theme.unshift('/music/sanguosha.ogg');
}
let active = false;
const speakers = new Set();
let player;

// Unlock audio during the room button gesture, before waiting for the server.
// The track itself isn't loaded until the table opens.
export function prepareMusic() {
  if (!musicVolume.level || document.hidden || !window.AudioContext) return;
  if (!player) {
    try {
      const context = new AudioContext();
      const gain = context.createGain();
      gain.connect(context.destination);
      player = {context, gain, started:false, controller:new AbortController()};
    } catch { return; }
  }
  player.context.resume().catch(() => {});
}

export function lowerMusic(value, channel = 'hero') {
  if (value) speakers.add(channel);
  else speakers.delete(channel);
  adjustVolume();
}

function adjustVolume(manual = false) {
  const speaking = speakers.size > 0;
  if (!player) return;
  const {context,gain} = player;
  // Keep the original 28% → 8% balance at every music level.
  const target = musicVolume.gain * (speaking ? 2 / 7 : 1);
  gain.gain.setTargetAtTime(target, context.currentTime, manual ? 0.015 : speaking ? 0.04 : 0.25);
}

async function playLoop(current) {
  const {context,gain,controller} = current;
  current.started = true;
  for (const url of theme) {
    try {
      const audio = await fetch(url, {signal:controller.signal});
      if (!audio.ok) continue;
      const buffer = await context.decodeAudioData(await audio.arrayBuffer());
      if (player !== current) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      // Skip the quiet lead-in and tail in both encodings of the theme.
      source.loopStart = 1.7;
      source.loopEnd = 217.7;
      source.connect(gain);
      gain.gain.value = 0;
      adjustVolume();
      source.start(0, source.loopStart);
      return;
    } catch {
      if (player !== current) return;
    }
  }
  dispose();
}

function dispose() {
  if (!player) return;
  player.controller.abort();
  player.context.close().catch(() => {});
  player = null;
}

function sync() {
  if (active && musicVolume.level && !document.hidden) {
    prepareMusic();
    if (player && !player.started) playLoop(player);
  } else {
    player?.context.suspend().catch(() => {});
  }
}

// Polling replaces the toolbar, but must not restart the loop.
export function setMusicActive(value) {
  const entering = value && !active;
  active = value;
  if (!active) dispose();
  if (entering) sync();
}

document.addEventListener('visibilitychange', () => { if (active) sync(); });
document.addEventListener('click', () => {
  if (active && musicVolume.level && player?.context.state === 'suspended') sync();
}, true);
