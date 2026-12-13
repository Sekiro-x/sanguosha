import {publicCardFace} from './battle-cards.js';
import {CARD_ART, cardArtKey} from './card-art.js';

const types = {basic:'基本牌', trick:'普通锦囊', delay:'延时锦囊', equip:'装备牌'};
const suits = {
  spade:{symbol:'♠', name:'黑桃'}, heart:{symbol:'♥', name:'红桃'},
  club:{symbol:'♣', name:'梅花'}, diamond:{symbol:'♦', name:'方块'}
};
const ranks = {1:'A', 11:'J', 12:'Q', 13:'K'};
const cardOrder = new Map(Object.values(CARD_ART).map((art,index) => [art.name,index]));

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function faceList(faces) {
  const bySuit = new Map();
  for (const {suit,rank} of faces) {
    if (!bySuit.has(suit)) bySuit.set(suit,new Map());
    const counts = bySuit.get(suit);
    counts.set(rank,(counts.get(rank) || 0) + 1);
  }

  const list = element('dl','deck-card-faces');
  list.setAttribute('aria-label','花色与点数');
  for (const [suit,{name,symbol}] of Object.entries(suits)) {
    const counts = bySuit.get(suit);
    if (!counts) continue;
    const row = element('div','deck-face-row');
    const suitLabel = element('dt','deck-face-suit');
    const mark = element('span','',symbol);
    mark.setAttribute('aria-hidden','true');
    suitLabel.dataset.suit = suit;
    suitLabel.title = name;
    suitLabel.append(mark,element('span','deck-reader-only',name));
    const values = element('dd','deck-face-values');
    for (const [rank,count] of [...counts].sort(([a],[b]) => a-b)) {
      const label = ranks[rank] || String(rank);
      const value = element('span','deck-face-rank',label);
      Object.assign(value.dataset,{suit,rank,count});
      if (count > 1) {
        const copies = element('small','deck-face-copies','×' + count);
        copies.setAttribute('aria-hidden','true');
        value.append(copies,element('span','deck-reader-only','，' + count + '张'));
      }
      values.append(value,document.createTextNode(' '));
    }
    row.append(suitLabel,values);
    list.append(row);
  }
  return list;
}

function cardEntry(card) {
  const item = element('li','deck-card-entry');
  const cover = publicCardFace({name:card.name});
  cover.setAttribute('aria-hidden','true');
  cover.removeAttribute('title');
  const info = element('div','deck-card-info');
  const header = element('div','deck-card-heading');
  header.append(element('h4','deck-card-title',card.name),element('span','deck-card-count',card.faces.length + ' 张'));
  info.append(header,faceList(card.faces));
  const art = CARD_ART[cardArtKey(card)];
  if (art?.source) {
    const link = element('a','deck-card-source','参考牌图');
    link.href = art.source;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label','在新窗口查看' + card.name + '的参考牌图出处');
    const arrow = element('span','',' ↗');
    arrow.setAttribute('aria-hidden','true');
    link.append(arrow);
    info.append(link);
  }
  item.append(cover,info);
  return item;
}

export function renderDeck(body, deck) {
  const section = element('div','deck-index');
  const summary = element('div','deck-index-summary');
  summary.append(element('strong','','共 ' + deck.total + ' 张'),element('span','',deck.cards.length + ' 种牌'));
  const filters = element('div','deck-index-filters');
  filters.setAttribute('role','group');
  filters.setAttribute('aria-label','按牌的类别筛选');
  const results = element('div','deck-index-results');
  const buttons = new Map();
  const groups = new Map();

  function addFilter(key,label) {
    const button = element('button','deck-index-filter',label);
    button.type = 'button';
    button.setAttribute('aria-pressed',String(key === 'all'));
    button.addEventListener('click',() => {
      for (const [type,control] of buttons) control.setAttribute('aria-pressed',String(type === key));
      for (const [type,group] of groups) group.hidden = key !== 'all' && type !== key;
      body.scrollTop = 0;
    });
    buttons.set(key,button);
    filters.append(button);
  }
  addFilter('all','全部');
  for (const [type,name] of Object.entries(types)) {
    const cards = deck.cards.filter(card => card.type === type);
    if (!cards.length) continue;
    cards.sort((a,b) => (cardOrder.get(a.name) ?? cardOrder.size) - (cardOrder.get(b.name) ?? cardOrder.size));
    addFilter(type,name);
    const group = element('section','deck-index-group');
    const header = element('div','deck-index-heading');
    const total = cards.reduce((sum,card) => sum + card.faces.length,0);
    header.append(element('h3','',name),element('span','',cards.length + ' 种 · ' + total + ' 张'));
    const list = element('ul','deck-index-list');
    for (const card of cards) list.append(cardEntry(card));
    group.append(header,list);
    groups.set(type,group);
    results.append(group);
  }
  const toolbar = element('div','deck-index-toolbar');
  toolbar.append(summary,filters);
  section.append(toolbar,results);
  body.replaceChildren(section);
}
