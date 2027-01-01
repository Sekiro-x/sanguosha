import { portraitImage } from '../shared/local-media.js';

const factions = { 魏: 'wei', 蜀: 'shu', 吴: 'wu', 群: 'qun', 晋: 'jin', 神: 'divine', 冥: 'ming' };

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

function heroBanner(name, changeSkin) {
  const banner = changeSkin
    ? button(null,'fighter-banner',changeSkin,'my-skin')
    : el('span','fighter-banner');
  if (changeSkin) {
    banner.title = '点击更换皮肤';
    banner.setAttribute('aria-label',name + '，更换皮肤');
    banner.setAttribute('aria-haspopup','dialog');
  }
  const nameplate = el('strong', 'fighter-name', name);
  if (name.length > 3) nameplate.classList.add('long-name');
  if (name.includes('SP')) {
    const [prefix,rest] = name.split('SP');
    nameplate.replaceChildren(prefix,el('span','name-prefix','SP'),rest);
  }
  banner.append(nameplate);
  return banner;
}

function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#i-' + id);
  svg.append(use);
  return svg;
}

function healthMeter(current, maximum, {compact = false} = {}) {
  const meter = el('span','hp-meter');
  meter.title = '体力 ' + current + '/' + maximum;
  meter.setAttribute('role','img');
  meter.setAttribute('aria-label',meter.title);
  if (current === 1) meter.classList.add('critical');
  else if (current === 2) meter.classList.add('low');
  for (let i = 0; i < (compact ? 1 : maximum); i++) {
    const jade = icon('health');
    if (i >= current) jade.classList.add('spent');
    meter.append(jade);
  }
  if (compact) meter.append(el('b','',current + '/' + maximum));
  return meter;
}

export { el, button, portrait, factions, icon, healthMeter, heroBanner };
