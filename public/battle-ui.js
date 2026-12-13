import { portraitImage } from './local-media.js';

const factions = { 魏: 'wei', 蜀: 'shu', 吴: 'wu', 群: 'qun', 神: 'divine' };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function button(label, className, click, control) {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', click);
  if (control) node.dataset.control = control;
  return node;
}

function portrait(name, skinId = 'classic', noticeTarget) {
  const box = el('span', 'portrait-art');
  if (name) {
    box.append(portraitImage(name,{skinId,noticeTarget}));
  } else {
    box.classList.add('concealed');
    box.append(el('span', '', '将'));
  }
  return box;
}

export { el, button, portrait, factions };
