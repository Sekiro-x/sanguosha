import { cardVolume } from '../audio/card-voice.js';
import { musicVolume } from '../audio/battle-music.js';
import { voiceVolume } from '../audio/hero-media.js';
import { modal } from './dialogs.js';

export function showSettings() {
  const channels = [
    ['music', '背景音乐', musicVolume],
    ['sfx', '卡牌音效', cardVolume],
    ['voice', '武将语音', voiceVolume],
  ];
  // Keep the sliders outside the table so a room update cannot interrupt a drag.
  const panel = modal(`<h2 id="dialog-title">声音设置</h2>
    <div class="audio-settings">${channels.map(([id, name]) => `
      <div class="audio-row">
        <label for="volume-${id}"><svg aria-hidden="true"><use href="#i-${id}"/></svg>${name}</label>
        <input id="volume-${id}" type="range" min="0" max="100" step="1">
        <output for="volume-${id}"></output>
        <button type="button" role="switch" aria-label="${name}开关"></button>
      </div>`).join('')}</div>`);
  panel.querySelectorAll('.audio-row').forEach((row, index) => {
    const [, name, volume] = channels[index];
    const slider = row.querySelector('input');
    const value = row.querySelector('output');
    const toggle = row.querySelector('button');
    function paint() {
      const level = volume.level + '%';
      slider.value = volume.level;
      slider.setAttribute('aria-valuetext', level);
      slider.style.setProperty('--level', level);
      value.value = level;
      toggle.setAttribute('aria-checked', String(volume.level > 0));
      toggle.title = (volume.level ? '关闭' : '开启') + name;
    }
    slider.oninput = () => { volume.setLevel(slider.valueAsNumber); paint(); };
    // Portrait phones rotate the whole table. Native range controls still
    // expect a horizontal swipe in some browsers, so follow the rotated track.
    function dragRotated(event) {
      const rect = slider.getBoundingClientRect();
      if (rect.height <= rect.width || event.touches.length !== 1) return;
      event.preventDefault();
      const thumb = parseFloat(getComputedStyle(slider).getPropertyValue('--thumb-size'));
      const offset = event.touches[0].clientY - rect.top - thumb / 2;
      volume.setLevel(100 * offset / (rect.height - thumb));
      paint();
    }
    slider.addEventListener('touchstart', dragRotated, {passive:false});
    slider.addEventListener('touchmove', dragRotated, {passive:false});
    toggle.onclick = () => { volume.toggle(); paint(); };
    paint();
  });
}
