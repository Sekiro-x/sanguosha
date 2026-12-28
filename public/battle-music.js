import { button, el, icon } from './battle-ui.js';
import { hasCustomMusic, gwynMusic } from './local-media.js';

const key = 'sanguosha.music.enabled';
const vorbis = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"');
const theme = {id:'theme', name:'三国杀主题曲', files:['sanguosha.mp3']};
if (vorbis) theme.files.unshift('sanguosha.ogg');
const gwyn = {id:'gwyn', name:'乌薪王葛温', files:gwynMusic};
const custom = {id:'custom', name:'房主配乐', files:['custom.mp3']};
const local = {id:'local', name:'本机音乐', files:[]};
const songs = hasCustomMusic ? [theme, gwyn, custom, local] : [theme, gwyn, local];

let enabled = true;
try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
let active = false;
let speaking = false;
let external = false;
let selected = theme;
let pending;
let player;

// Keep the same controls across table redraws so an open picker stays open.
export const musicControl = el('div','music-control');
const trigger = button(null,'battle-tool',() => showMenu(menu.hidden),'tool-music');
trigger.append(icon('music'),el('span','','音乐'));
trigger.setAttribute('aria-label','背景音乐');
trigger.setAttribute('aria-controls','music-menu');
trigger.addEventListener('contextmenu', event => {
  event.preventDefault();
  pickFile(local);
});
const menu = el('section','music-menu');
menu.id = 'music-menu';
menu.setAttribute('aria-label','背景音乐');
const heading = el('div','music-heading');
const toggle = button(null,'music-toggle',() => {
  setEnabled(!isPlaying());
  showMenu(false);
},'music-toggle');
heading.append(el('b','','背景音乐'),toggle);
menu.append(heading);
for (const song of songs) {
  const item = button(null,'music-track',() => {
    if (song.files.length) choose(song);
    else pickFile(song);
  },'music-' + song.id);
  item.dataset.track = song.id;
  const label = el('span');
  label.append(el('b','',song.name));
  if (song === gwyn) label.append(el('small','','Gwyn, Lord of Cinder'));
  item.append(label,el('small','music-origin'));
  menu.append(item);
  song.item = item;
}
const listen = el('a','music-listen','在 Apple Music 收听葛温 ↗');
listen.href = 'https://music.apple.com/us/song/gwyn-lord-of-cinder/1777191721';
listen.target = '_blank';
listen.rel = 'noopener noreferrer';
listen.addEventListener('click', () => {
  external = true;
  sync();
  showMenu(false);
});
gwyn.item.after(listen);
const message = el('p','music-message');
message.setAttribute('role','status');
menu.append(button('＋  选择本机音乐','music-open',() => pickFile(local),'music-open'),message);
musicControl.append(trigger,menu);
showMenu(false);

function showMenu(open) {
  menu.hidden = !open;
  trigger.setAttribute('aria-expanded',String(open));
  if (!open && menu.contains(document.activeElement)) trigger.focus({preventScroll:true});
}

function isPlaying() {
  return enabled && !external && player?.context.state === 'running';
}

function paint() {
  const on = isPlaying();
  trigger.dataset.muted = String(!on);
  trigger.querySelector('span').textContent = on ? '音乐开' : '音乐关';
  trigger.title = '背景音乐 · ' + selected.name + ' · 点击切换';
  toggle.setAttribute('aria-pressed',String(on));
  toggle.textContent = on ? '关闭音乐' : '开启音乐';
  local.item.hidden = !local.files.length;
  listen.hidden = !!gwyn.files.length;
  for (const song of songs) {
    song.item.setAttribute('aria-pressed',String(song === selected));
    const origin = song === theme ? '默认' : !song.files.length ? '选择文件' :
      song.files[0] instanceof File ? '本机' : '房主';
    song.item.querySelector('.music-origin').textContent = player?.loading === song ? '载入中' : origin;
  }
}

// Unlock audio during the room button gesture, before waiting for the server.
export function prepareMusic() {
  if (!enabled || external || document.hidden || !window.AudioContext) return;
  if (!player) {
    try {
      const context = new AudioContext();
      const gain = context.createGain();
      gain.connect(context.destination);
      context.onstatechange = paint;
      player = {context, gain};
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

async function playLoop(song, files) {
  const {context,gain} = player;
  const controller = new AbortController();
  const {signal} = controller;
  player.controller = controller;
  player.loading = song;
  paint();
  for (const file of files) {
    try {
      // Local files never leave this tab. Keep the old loop until decoding succeeds.
      const audio = typeof file === 'string' ? await fetch('/music/' + file, {signal}) : file;
      if (signal.aborted) return;
      if (audio.ok === false) continue;
      const buffer = await context.decodeAudioData(await audio.arrayBuffer());
      if (signal.aborted) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      if (song === theme) {
        source.loopStart = 1.7;
        source.loopEnd = 217.7;
      }
      source.connect(gain);
      player.source?.stop();
      player.source?.disconnect();
      gain.gain.value = 0;
      lowerMusic(speaking);
      source.start(0, source.loopStart);
      player.source = source;
      player.loading = null;
      selected = song;
      song.files = files;
      if (song === local) {
        local.name = file.name;
        local.item.querySelector('b').textContent = file.name;
      }
      paint();
      return;
    } catch {
      if (signal.aborted) return;
    }
  }
  player.loading = null;
  if (song === gwyn) gwyn.files = [];
  message.textContent = '无法播放这首曲子，请检查音频或换个文件。';
  showMenu(true);
  paint();
}

function sync() {
  if (active && enabled && !external && !document.hidden) {
    prepareMusic();
    if (player && !player.loading && (pending || !player.source)) {
      const {song = selected, file} = pending ?? {};
      pending = null;
      if (!player.source || file || song !== selected) playLoop(song,file ? [file] : song.files);
    }
  } else {
    player?.context.suspend().catch(() => {});
  }
  paint();
}

function pickFile(song) {
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'audio/*';
  picker.onchange = () => {
    if (active && picker.files.length) choose(song,picker.files[0]);
  };
  picker.click();
}

function choose(song, file) {
  message.textContent = '';
  showMenu(false);
  player?.controller?.abort();
  if (player) player.loading = null;
  pending = {song,file};
  setEnabled(true);
}

function setEnabled(value) {
  external = false;
  enabled = value;
  try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
  sync();
}

// Polling replaces the toolbar, but must not restart the loop.
export function setMusicActive(value) {
  const entering = value && !active;
  active = value;
  if (!active) {
    player?.controller?.abort();
    if (player) {
      player.context.onstatechange = null;
      player.context.close().catch(() => {});
      player = null;
    }
    external = false;
    pending = null;
    selected = theme;
    message.textContent = '';
    showMenu(false);
  } else if (entering) sync();
  else paint();
}

document.addEventListener('visibilitychange', () => { if (active) sync(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) showMenu(false);
});
document.addEventListener('focusin', event => {
  if (!menu.hidden && !musicControl.contains(event.target)) showMenu(false);
});
document.addEventListener('click', event => {
  if (!active || musicControl.contains(event.target)) return;
  if (!menu.hidden) showMenu(false);
  if (enabled && !external && player?.context.state === 'suspended') sync();
}, true);
