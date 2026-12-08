import { CARD_ART, cardArtKey } from './card-art.js';
import { cardImageUrl } from './local-media.js';

const suits = {
  spade: { name: '黑桃', mark: '♠' },
  heart: { name: '红桃', mark: '♥', red: true },
  club: { name: '梅花', mark: '♣' },
  diamond: { name: '方块', mark: '♦', red: true },
};
const ranks = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
const compactTypes = { 基本牌: '基本', 普通锦囊: '锦囊', 延时锦囊: '延时', 进攻坐骑: '进攻马', 防御坐骑: '防御马' };

function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text != null) element.textContent = text;
  return element;
}

function face(card, option, send, publicFace) {
  const key = cardArtKey(card);
  const art = key && Object.hasOwn(CARD_ART, key) ? CARD_ART[key] : null;
  const suit = Object.hasOwn(suits, card.suit) ? suits[card.suit] : null;
  const rank = Object.hasOwn(ranks, card.rank) ? ranks[card.rank] : card.rank ?? '';
  const type = art?.type || '游戏牌';
  const name = art?.name || card.name || card.kind || '游戏牌';
  const description = [name, suit?.name, rank, type].filter(Boolean).join('，');
  const element = node(option ? 'button' : 'div', 'bcard');
  if (publicFace) element.classList.add('bcard--public');
  if (option) {
    element.type = 'button';
    element.classList.add('bcard--playable');
    element.dataset.control = 'card-' + card.id;
    element.addEventListener('click', () => {
      element.classList.add('bcard--chosen');
      setTimeout(() => element.classList.remove('bcard--chosen'), 300);
      send({ type: 'choose', value: option.value });
    });
  } else {
    element.setAttribute('role', 'img');
  }
  element.setAttribute('aria-label', option?.label ? option.label + '，' + description : description);
  element.title = option?.label ? option.label + ' · ' + description : description;

  const index = node('span', 'bcard-index');
  const corner = node('span', 'bcard-corner' + (suit?.red ? ' bcard-corner--red' : ''));
  if (rank !== '') corner.append(node('span', 'bcard-rank', rank));
  if (suit) corner.append(node('span', 'bcard-suit', suit.mark));
  const category = node('span', 'bcard-type', type);
  category.dataset.short = compactTypes[type] || type;
  // The printed titles on both elemental card faces say 杀.
  if (key === 'firesha' || key === 'thundersha') {
    category.textContent = name + ' · 基本';
    category.dataset.short = name;
  }
  index.append(corner, category);
  const body = node('span', 'bcard-body');
  const title = node('strong', 'bcard-name', name);
  if (name.length === 3) title.classList.add('bcard-name--medium');
  if (name.length === 4) title.classList.add('bcard-name--long');
  if (name.length >= 5) title.classList.add('bcard-name--extended');
  body.append(title);

  const url = cardImageUrl(key);
  if (art && url) {
    const image = node('img', 'bcard-art');
    image.alt = '';
    image.draggable = false;
    image.addEventListener('load', () => {
      body.classList.add('bcard-body--' + art.format);
    }, { once: true });
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = url;
    body.prepend(image);
  }
  element.append(index, body);
  return element;
}

export function battleCard(card, option, send) {
  return face(card, option, send, false);
}

export function publicCardFace(card) {
  return face(card, null, null, true);
}
