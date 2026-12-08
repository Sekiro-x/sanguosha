import { toggleBattleSound } from './hero-media.js';
import { cardImageUrl, hasVoiceCatalog, portraitImage, skinChoices } from './local-media.js';
import { skinPicker } from './skin-picker.js';
import { battleCard, publicCardFace } from './battle-cards.js';
import { cardArtKey } from './card-art.js';

const modeNames = { duel: '1V1', landlord: '斗地主', identity: '身份场' };
const factions = { 魏: 'wei', 蜀: 'shu', 吴: 'wu', 群: 'qun', 神: 'divine' };
const roles = { 主公: 'lord', 忠臣: 'loyal', 反贼: 'rebel', 内奸: 'spy', 地主: 'lord', 农民: 'rebel' };
const suits = { spade: '♠', heart: '♥', club: '♣', diamond: '♦' };
const ranks = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
const equipmentSlots = {weapon:'武器', armor:'防具', offhorse:'进攻马', defhorse:'防御马'};
const events = { use: '使用', respond: '响应', judge: '判定' };
const phases = ['准备', '判定', '摸牌', '出牌', '弃牌', '结束'];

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

function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#i-' + id);
  svg.append(use);
  return svg;
}

function toolButton(label, symbol, click) {
  const node = button(label, 'battle-tool', click, 'tool-' + symbol);
  node.prepend(icon(symbol));
  return node;
}

function who(view, seat) {
  const player = view.game.players[seat];
  return player?.hero || view.names[seat] || (seat + 1) + '号位';
}

function portrait(name, skinId = 'classic') {
  const box = el('span', 'portrait-art');
  if (name) {
    box.append(portraitImage(name,{skinId}));
  } else {
    box.classList.add('concealed');
    box.append(el('span', '', '将'));
  }
  return box;
}

function life(hp, max) {
  const row = el('span', 'life');
  row.setAttribute('aria-label', '体力 ' + hp + '/' + max);
  row.title = '体力 ' + hp + '/' + max;
  for (let i = 0; i < max; i++) {
    row.append(el('i', i < hp ? 'jade full' : 'jade'));
  }
  return row;
}

function roleBadge(role) {
  return el('span', 'role-badge role-' + (roles[role] || 'unknown'), role || '暗');
}

function fighter(view, player, target, send, inspect) {
  const me = player.seat === view.seat;
  const acting = view.status === 'playing' && view.game.actor === player.seat;
  const turn = view.game.round > 0 && view.game.turn === player.seat;
  const css = ['fighter', factions[player.kingdom] || 'neutral', me && 'self', acting && 'acting', turn && 'turn', !player.alive && 'fallen', target && 'targetable'].filter(Boolean).join(' ');
  const name = player.hero || '待选将';
  const pos = player.position ?? player.seat + 1;
  const node = button(null, css, () => target ? send({type:'choose', value:target.value}) : inspect('seat-' + player.seat),
    target ? 'choice-' + target.value : 'seat-' + player.seat);
  node.setAttribute('aria-label', (target ? target.label + '，选择目标，' : '查看') + pos + '号位 ' + name + '，' + (view.names[player.seat] || '') + (me ? '，你' : ''));
  const frame = el('span', 'fighter-frame');
  const badge = el('span', 'faction-mark', player.kingdom || '将');
  const nameplate = el('strong', 'fighter-name', name);
  const hand = el('span', 'fighter-count');
  hand.append(icon('cards'), document.createTextNode(String(player.handCount)));
  hand.setAttribute('aria-label', '手牌 ' + player.handCount + ' 张');
  frame.append(portrait(player.portrait || player.hero,player.skinId), badge, roleBadge(player.role), nameplate, hand);
  if (player.maxHp) frame.append(life(player.hp, player.maxHp));
  if (!player.alive) frame.append(el('strong', 'fallen-seal', '阵亡'));
  const flags = [];
  if (player.linked) flags.push('连环');
  if (player.flipped) flags.push('翻面');
  if (player.judges.length) flags.push(...player.judges.map(c=>c.name[0]));
  if (flags.length) frame.append(el('span', 'field-flags', flags.join(' · ')));
  const caption = el('span', 'fighter-caption');
  caption.append(el('span', 'position', String(pos)), el('span','seat-label', (view.names[player.seat] || '玩家') + (me ? ' · 我' : '')));
  if (acting || target) caption.append(el('i', 'activity-pip'));
  node.append(frame, caption);
  return node;
}

function header(view, hooks, inspect) {
  const {game} = view;
  const bar = el('header', 'battle-header');
  const brand = el('div', 'battle-brand');
  brand.append(el('b', 'battle-seal', '杀'), el('h1','',modeNames[view.mode]), el('span','capacity', view.capacity + '人桌'));
  const buttons = el('div', 'battle-tools');
  const counts = el('div', 'deck-counts');
  counts.append(icon('cards'), el('span','','牌堆 ' + game.deckCount), el('span','','弃牌 ' + game.discardCount));
  if (hasVoiceCatalog) {
    const voice = button(null, 'battle-tool', toggleBattleSound, 'tool-voice');
    voice.hidden = true;
    voice.append(icon('voice'),el('span','','语音开'));
    buttons.append(voice);
  }
  buttons.append(toolButton('战报','scroll',()=>inspect('log')), toolButton('规则','book',hooks.rules), toolButton('离开','door',hooks.leave));
  bar.append(brand, el('span','room-no','房间 ' + view.code), counts, buttons);
  return bar;
}

function journal(game) {
  const list = el('ol', 'combat-log');
  for (const text of [...game.log].reverse()) list.append(el('li','',text));
  if (!list.childNodes.length) list.append(el('li','','暂无战报'));
  return list;
}

function cardThumbnail(card) {
  const url = cardImageUrl(cardArtKey(card));
  if (!url) return null;
  const image = el('img','zone-card-art');
  image.alt = '';
  image.draggable = false;
  image.addEventListener('error', () => image.remove(), {once:true});
  image.src = url;
  return image;
}

function visibleCards(cards) {
  const list = el('ul','general-pile');
  for (const card of cards) {
    const item = el('li');
    const img = cardThumbnail(card);
    if (img) item.append(img);
    const description = el('span','zone-card-copy');
    const shade = card.suit === 'heart' || card.suit === 'diamond' ? 'red-suit' : '';
    const face = (suits[card.suit] || '') + (ranks[card.rank] || card.rank || '');
    const name = card.kind === 'sha' && card.nature === 'fire' ? '火杀' :
      card.kind === 'sha' && card.nature === 'thunder' ? '雷杀' : card.name;
    description.append(el('strong','',name),el('b',shade,face));
    if (card.slot && equipmentSlots[card.slot]) {
      description.append(document.createTextNode(' ' + equipmentSlots[card.slot]));
    }
    item.append(description);
    list.append(item);
  }
  return list;
}

function infoPanel(view, key, send) {
  if (key === 'log') return {title:'对局战报', body:journal(view.game)};
  if (key === 'choices') {
    const body = el('div');
    for (const option of view.game.options) {
      if (!option.detail) continue;
      const text = Array.isArray(option.detail) ? option.detail.join('　') : option.detail;
      body.append(el('h3','',option.label),el('p','',text));
    }
    return {title:'选项说明',body};
  }
  const seat = Number(key.split('-')[1]);
  const player = view.game.players[seat];
  const body = el('div', 'general-info');
  const stat = el('p', 'general-stats');
  stat.textContent = [view.names[seat], player.pack, player.kingdom && player.kingdom + '势力', player.role || '身份未明', player.maxHp ? '体力 ' + player.hp + '/' + player.maxHp : '等待选将', '手牌 ' + player.handCount + ' 张'].filter(Boolean).join('　');
  body.append(stat);
  if (player.portrait) {
    const appearance = el('div','inspect-appearance');
    const current = player.skinId || 'classic';
    const canChange = seat === view.seat && view.status === 'playing';
    const change = async (skinId, select) => {
      if (skinId === current) return;
      select.disabled = true;
      try {
        await send({type:'skin',hero:player.portrait,skinId,gameId:view.game.voiceGameId});
      } finally {
        // A confirmed change replaces this panel with the latest room view.
        select.value = current;
        select.disabled = false;
      }
    };
    appearance.append(portraitImage(player.portrait,{skinId:current}),
      skinPicker(skinChoices(player.portrait),current,canChange ? change : null));
    body.append(appearance);
  }
  if (player.marks?.length) {
    const list = el('ul', 'general-marks');
    for (const mark of player.marks) list.append(el('li','',mark));
    body.append(el('h3','','标记'),list);
  }
  for (const pile of player.piles || []) {
    body.append(el('h3','',pile.label + ' · ' + pile.cards.length + ' 张'),visibleCards(pile.cards));
  }
  for (const [label, cards] of [['装备区', player.equip], ['判定区', player.judges]]) {
    body.append(el('h3','',label),cards.length ? visibleCards(cards) : el('p','','无'));
  }
  if (player.skills.length) {
    body.append(el('h3','','武将技能'));
    for (const skill of player.skills) body.append(el('p','skill-line',skill));
  }
  return {title:player.hero || '待选武将', body};
}

function createInspector(view, send) {
  const dialog = el('dialog','battle-inspect');
  dialog.setAttribute('aria-labelledby','battle-inspect-title');
  dialog.addEventListener('click',e=>{ if(e.target === dialog) dialog.close(); });
  function open(key) {
    const {title,body} = infoPanel(view,key,send);
    const sheet = el('div','inspect-sheet');
    const heading = el('h2','',title);
    heading.id = 'battle-inspect-title';
    sheet.append(heading,button('关闭','inspect-close',()=>dialog.close(),'dismiss-inspect'),body);
    dialog.replaceChildren(sheet);
    dialog.dataset.panel = key;
    if (!dialog.open) dialog.showModal();
  }
  return {dialog,open};
}

let draftState;
function candidates(options, send, gameId) {
  if (!draftState || draftState.gameId !== gameId) draftState = {gameId,skins:new Map()};
  const panel = el('section','draft-panel');
  const title = el('h2','','选择出战武将');
  const list = el('div','draft-list');
  const description = el('p','draft-description');
  description.setAttribute('aria-live','polite');
  const picks = new Map();
  const actions = el('div','draft-actions');
  const appearance = el('div','draft-appearance');
  function select(option) {
    const hero = option.value;
    draftState.hero = hero;
    for (const [id,item] of picks) item.setAttribute('aria-pressed', String(id === hero));
    description.textContent = [option.pack, option.detail].flat().filter(Boolean).join('　');
    appearance.replaceChildren(skinPicker(skinChoices(hero),draftState.skins.get(hero) || 'classic',skinId => {
      draftState.skins.set(hero,skinId);
      picks.get(hero).querySelector('.hero-likeness').replaceWith(portraitImage(hero,{skinId}));
    }));
  }
  for (const option of options) {
    const [name, kingdom, hp] = option.label.split(' · ');
    const item = button(null,'draft-choice ' + (factions[kingdom] || ''),()=>select(option),'hero-' + option.value);
    item.dataset.hero = option.value;
    item.setAttribute('aria-label',[option.label,option.pack].filter(Boolean).join(' · '));
    const face = portrait(option.value,draftState.skins.get(option.value));
    face.append(el('b','draft-faction',kingdom),el('strong','draft-name',name));
    item.append(face,el('span','draft-stats',hp));
    picks.set(option.value,item);list.append(item);
  }
  select(options.find(option => option.value === draftState.hero) || options[0]);
  const confirm = button('选定武将','battle-btn primary-action',() => {
    const value = draftState.hero, skinId = draftState.skins.get(value);
    return send(skinId ? {type:'choose',value,skinId,gameId} : {type:'choose',value});
  },'confirm-hero');
  actions.append(appearance,confirm);
  panel.append(title,list,description,actions);
  return panel;
}

function deskCenter(view) {
  const {game} = view;
  const zone = el('div','desk-center');
  const stock = el('div','stock');
  stock.setAttribute('aria-label','摸牌堆 ' + game.deckCount + ' 张');
  const back = el('span','stock-back');
  back.append(el('b','',String(game.deckCount)));
  stock.append(back,el('span','stock-label','摸牌堆'));
  const recent = el('div','public-plays');
  // The current action is on the right. Virtual cards have no physical ID.
  for (const card of (game.recent || []).slice(0,3).reverse()) {
    const figure = el('figure','public-play');
    figure.append(publicCardFace(card), el('figcaption','',who(view,card.seat) + ' · ' + (events[card.event] || '出牌')));
    recent.append(figure);
  }
  if (recent.childNodes.length) zone.append(recent);
  else {
    const caption = el('div','table-idle');
    caption.append(el('small','','第 ' + game.round + ' 轮'),el('strong','',who(view,game.turn) + '的回合'));
    zone.append(stock,caption);
  }
  return zone;
}

function commandBar(view, choices, direct, send, drafting, inspect) {
  const {game} = view;
  const active = view.status === 'playing' && game.actor === view.seat;
  const strip = el('section','command-bar' + (active ? ' active' : ''));
  const phase = el('div','phase-label');
  phase.append(el('small','',game.round ? '第 ' + game.round + ' 轮' : '开局'),el('b','',game.phase.replace(/阶段$/,'')));
  const state = el('div','command-state');
  const status = view.status === 'over' ? '本局已结束' : active ? '请你行动' : game.actor != null ? '等待' + who(view,game.actor) + '行动' : '结算中';
  state.append(el('h2','',status));
  if (game.prompt && !drafting) state.append(el('p','',game.prompt));
  if (!active && view.status !== 'over' && game.turn != null && game.round) state.append(el('p','',who(view,game.turn) + '的回合'));
  strip.append(phase,state);
  const controls = el('div','command-options');
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','行动选项');
  for (const option of choices) {
    const kingdom = game.prompt === '选择本局势力' && factions[option.value];
    const tone = kingdom ? ' kingdom-choice ' + kingdom : ['end','pass','no'].includes(option.value) ? ' quiet-action' : ' primary-action';
    controls.append(button(option.label,'battle-btn' + tone,()=>send({type:'choose',value:option.value}),'choice-' + option.value));
  }
  if (active && direct.size) state.append(el('small','hand-cue','点选亮起的手牌'));
  if (!drafting && choices.some(option => option.detail)) controls.append(button('选项说明','battle-btn quiet-action',()=>inspect('choices'),'inspect-choices'));
  strip.append(controls);
  return strip;
}

function equipmentBay(owner) {
  const bay = el('section','equipment-bay');
  bay.append(el('h2','','装备区'));
  for (const [key,slot] of Object.entries(equipmentSlots)) {
    const card = owner.equip.find(c=>c.slot === key);
    const row = el('div','equip-slot' + (card ? ' filled' : ''));
    row.append(el('span','',slot));
    if (card) {
      const img = cardThumbnail(card);
      if (img) row.append(img);
    }
    row.append(el('b','',card?.name || (owner.disabledSlots?.includes(key) ? '已废除' : '—')));
    bay.append(row);
  }
  return bay;
}

function handDock(view, direct, target, send, inspect) {
  const {game,seat} = view;
  const me = game.players[seat];
  const dock = el('div','hand-dock');
  const handheld = el('section','handheld');
  const top = el('div','handheld-top');
  top.append(el('h2','','我的手牌'),el('span','hand-total',game.hand.length + ' 张'));
  if (me.skills.length) {
    const summary = me.skills.map(s=>s.split('：')[0]).join(' · ');
    top.append(button(summary,'skill-shortcut',()=>inspect('seat-' + seat),'my-skills'));
  }
  if (view.status === 'playing' && me.portrait && skinChoices(me.portrait).length > 1) {
    top.append(button('换肤','skill-shortcut skin-shortcut',()=>inspect('seat-' + seat),'my-skin'));
  }
  const row = el('div','hand-row');
  row.dataset.scroll = 'hand';
  for (const card of game.hand) row.append(battleCard(card,direct.get(card.id),send));
  if (!game.hand.length) row.append(el('span','empty-hand',game.round ? '暂无手牌' : '选将结束后发牌'));
  handheld.append(top,row);
  dock.append(equipmentBay(me),handheld,fighter(view,me,target,send,inspect));
  return dock;
}

export function battleView(view, hooks, send, resultPanel) {
  const {game} = view;
  const container = el('section','battle-view');
  container.setAttribute('aria-label','对战牌桌');
  const inspector = createInspector(view,send);
  const options = game.actor === view.seat && view.status === 'playing' ? game.options : [];
  const prompts = new Map();
  for (const option of options) if (option.card) {
    const entries = prompts.get(option.card) || [];
    entries.push(option);
    prompts.set(option.card,entries);
  }
  const direct = new Map();
  for (const card of game.hand) {
    const entries = prompts.get(card.id);
    if (entries?.length === 1 && entries[0].target == null) direct.set(card.id,entries[0]);
  }
  const targetChoices = new Map();
  for (const option of options) {
    if (!Number.isInteger(option.target)) continue;
    targetChoices.set(option.target, targetChoices.has(option.target) ? null : option);
  }
  const onSeats = new Set(targetChoices.values());
  const onCards = new Set(direct.values());
  const drafting = game.prompt === '选择你的出战武将' && options.length > 0;
  const commands = drafting ? [] : options.filter(o=>!onCards.has(o) && !onSeats.has(o));
  const field = el('div','battlefield');
  const bySeat = game.players;
  const order = bySeat.map((_,i) => bySeat[(view.seat+i+1) % bySeat.length]).slice(0,-1);
  const seatNode = p => fighter(view,p,targetChoices.get(p.seat),send,inspector.open);
  // From the local player at the bottom, turn order runs up the right edge.
  const flanks = order.length === 7;
  const topRow = flanks ? order.slice(1,-1) : order;
  const upper = el('div','opponents count-' + topRow.length);
  for (const other of [...topRow].reverse()) upper.append(seatNode(other));
  const middle = el('div','midfield');
  const left = el('div','flank left-flank');
  const right = el('div','flank right-flank');
  if (flanks) {left.append(seatNode(order.at(-1)));right.append(seatNode(order[0]));}
  const center = el('div','center-space');
  if (view.status === 'over') center.append(resultPanel(view,send));
  else if (game.round) center.append(deskCenter(view));
  else if (!drafting) {
    const prelude = el('div','table-idle setup-idle');
    prelude.append(el('small','',modeNames[view.mode]),el('strong','',game.phase === '叫地主' ? '竞叫地主' : '诸将入席'));
    center.append(prelude);
  }
  middle.append(left,center,right);
  const subtitle = el('p','battle-subtitle');
  subtitle.id = 'battle-subtitle';
  subtitle.setAttribute('role','status');
  subtitle.hidden = true;
  field.append(upper,middle,subtitle);
  if (drafting) {field.classList.add('drafting');field.append(candidates(options,send,game.voiceGameId));}
  const phaseTrack = el('div','phase-track');
  if (game.round) {
    phaseTrack.setAttribute('aria-label','回合阶段');
    for (const name of phases) phaseTrack.append(el('span',game.phase.startsWith(name) ? 'current' : '',name));
    field.append(phaseTrack);
  }
  container.append(header(view,hooks,inspector.open),field,commandBar(view,commands,direct,send,drafting,inspector.open),
    handDock(view,direct,targetChoices.get(view.seat),send,inspector.open),inspector.dialog);
  return {node:container,openInspector:inspector.open};
}
