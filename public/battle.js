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
  const node = button(null, 'battle-tool', click, 'tool-' + symbol);
  node.append(icon(symbol),el('span','',label));
  node.setAttribute('aria-label',label);
  node.title = label;
  return node;
}

function who(view, seat) {
  const player = view.game.players[seat];
  return player?.hero || view.names[seat] || (seat + 1) + '号位';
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

function life(hp, max) {
  const row = el('span', 'life');
  row.setAttribute('aria-label', '体力 ' + hp + '/' + max);
  row.title = '体力 ' + hp + '/' + max;
  if (max > 5 || hp < 0) row.append(el('i','jade full'),el('b','',hp + '/' + max));
  else for (let i = 0; i < max; i++) row.append(el('i', i < hp ? 'jade full' : 'jade'));
  return row;
}

function roleBadge(role) {
  return el('span', 'role-badge role-' + (roles[role] || 'unknown'), role || '暗');
}

function fighter(view, player, targets, send, inspect) {
  const target = targets?.[0];
  const me = player.seat === view.seat;
  const acting = view.status === 'playing' && view.game.actor === player.seat;
  const turn = view.game.round > 0 && view.game.turn === player.seat;
  const css = ['fighter', factions[player.kingdom] || 'neutral', me && 'self', acting && 'acting', turn && 'turn', !player.alive && 'fallen', target && 'targetable'].filter(Boolean).join(' ');
  const name = player.hero || '待选将';
  const pos = player.position ?? player.seat + 1;
  const chooseTarget = targets?.length === 1;
  const node = button(null, css, () => chooseTarget ? send({type:'choose',value:target.value}) :
    inspect((target ? 'target-' : 'seat-') + player.seat), chooseTarget ? 'choice-' + target.value : 'seat-' + player.seat);
  node.setAttribute('aria-label', (target ? target.label + '，选择目标，' : '查看') + pos + '号位 ' + name + '，' + (view.names[player.seat] || '') + (me ? '，你' : ''));
  const frame = el('span', 'fighter-frame');
  const artNotice = el('small', 'battle-portrait-note');
  artNotice.id = 'seat-portrait-note-' + player.seat;
  node.setAttribute('aria-describedby',artNotice.id);
  const badge = el('span', 'faction-mark', player.kingdom || '将');
  const nameplate = el('strong', 'fighter-name', name);
  const hand = el('span', 'fighter-count');
  hand.append(icon('cards'), document.createTextNode(String(player.handCount)));
  hand.setAttribute('aria-label', '手牌 ' + player.handCount + ' 张');
  frame.append(portrait(player.portrait || player.hero,player.skinId,artNotice), badge, roleBadge(player.role), nameplate);
  const vitals = el('span','fighter-vitals');
  vitals.append(hand);
  if (player.maxHp) vitals.append(life(player.hp, player.maxHp));
  const state = target ? '可选目标' : acting && !turn ? '行动中' :
    turn && view.status === 'playing' ? gamePhase(view.game) : '';
  if (state) frame.append(el('span','fighter-state',state));
  if (!player.alive) frame.append(el('strong', 'fallen-seal', '阵亡'));
  const flags = [];
  if (player.linked) flags.push('连环');
  if (player.flipped) flags.push('翻面');
  if (player.judges.length) flags.push(...player.judges.map(c=>c.name[0]));
  if (flags.length) frame.append(el('span', 'field-flags', flags.join(' · ')));
  const caption = el('span', 'fighter-caption');
  caption.append(el('span', 'position', String(pos)), el('span','seat-label', (view.names[player.seat] || '玩家') + (me ? ' · 我' : '')));
  if (acting || target) caption.append(el('i', 'activity-pip'));
  node.append(frame, vitals, caption, artNotice);
  return node;
}

function gamePhase(game) {
  return game.phase.replace(/阶段$/,'');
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
    voice.setAttribute('aria-label','切换牌局语音');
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

function infoPanel(view, key, send, dismiss) {
  if (key.startsWith('card-') || key.startsWith('target-')) {
    const card = key.startsWith('card-');
    const id = key.slice(card ? 5 : 7);
    const options = view.game.options.filter(o=>card ? o.card === id : o.target === Number(id));
    const body = el('div','inspect-options');
    for (const opt of options) body.append(button(opt.label,'battle-btn primary-action',()=>{
      dismiss(); send({type:'choose',value:opt.value});
    },'choice-' + opt.value));
    if (!options.length) body.append(el('p','','选择已结束'));
    const name = card ? view.game.hand.find(c=>c.id === id)?.name : who(view,Number(id));
    return {title:name || '选择操作',body};
  }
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
    const artNotice = el('small','battle-portrait-note');
    appearance.append(portraitImage(player.portrait,{skinId:current,noticeTarget:artNotice}),
      skinPicker(skinChoices(player.portrait),current,canChange ? change : null),artNotice);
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
    const {title,body} = infoPanel(view,key,send,()=>dialog.close());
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
function appendCandidates(panel,view,send) {
  const {options,voiceGameId:gameId} = view.game;
  if (draftState?.gameId !== gameId || draftState?.seat !== view.seat) {
    draftState = {gameId,seat:view.seat,skins:new Map()};
  }
  const list = el('div','draft-list');
  list.dataset.scroll = 'draft';
  const description = el('div','draft-description');
  description.setAttribute('aria-live','polite');
  const picks = new Map();
  const actions = el('div','draft-actions');
  const appearance = el('div','draft-appearance');
  function select(option) {
    const hero = option.value;
    draftState.hero = hero;
    for (const [id,item] of picks) item.setAttribute('aria-pressed', String(id === hero));
    description.replaceChildren();
    const name = option.label.split(' · ')[0];
    const selectedName = el('div','draft-selected');
    selectedName.append(el('strong','',name));
    if (option.pack) selectedName.append(el('small','',option.pack));
    description.append(selectedName);
    for (const text of [option.detail].flat().filter(Boolean).flatMap(detail=>detail.split('　'))) {
      const line = el('p');
      const split = text.indexOf('：');
      if (split === -1) line.textContent = text;
      else line.append(el('b','',text.slice(0,split + 1)),document.createTextNode(text.slice(split + 1)));
      description.append(line);
    }
    appearance.replaceChildren(skinPicker(skinChoices(hero),draftState.skins.get(hero) || 'classic',skinId => {
      draftState.skins.set(hero,skinId);
      const item = picks.get(hero);
      const oldNotice = item.querySelector('.battle-portrait-note');
      const artNotice = oldNotice.cloneNode(false);
      oldNotice.replaceWith(artNotice);
      item.querySelector('.hero-likeness').replaceWith(portraitImage(hero,{skinId,noticeTarget:artNotice}));
    }));
  }
  for (const option of options) {
    const [name, kingdom, hp] = option.label.split(' · ');
    const item = button(null,'draft-choice ' + (factions[kingdom] || ''),()=>select(option),'hero-' + option.value);
    item.dataset.hero = option.value;
    item.setAttribute('aria-label',[option.label,option.pack].filter(Boolean).join(' · '));
    const artNotice = el('small','battle-portrait-note');
    artNotice.id = 'draft-portrait-note-' + picks.size;
    item.setAttribute('aria-describedby',artNotice.id);
    const face = portrait(option.value,draftState.skins.get(option.value),artNotice);
    face.append(el('b','draft-faction',kingdom),el('strong','draft-name',name));
    item.append(face,el('span','draft-stats',hp),artNotice);
    picks.set(option.value,item);list.append(item);
  }
  select(options.find(option => option.value === draftState.hero) || options[0]);
  const confirm = button('选定武将','battle-btn primary-action',() => {
    const value = draftState.hero, skinId = draftState.skins.get(value);
    return send(skinId ? {type:'choose',value,skinId,gameId} : {type:'choose',value});
  },'confirm-hero');
  actions.append(appearance,confirm);
  panel.append(list,description,actions);
}

function draftPortrait(player,label,isLeader,inspect) {
  const card = button(null,isLeader ? 'draft-leader' : 'draft-own-hero',
    () => inspect('seat-' + player.seat),'draft-seat-' + player.seat);
  const artNotice = el('small','battle-portrait-note');
  const art = portraitImage(player.portrait,{skinId:player.skinId || 'classic',noticeTarget:artNotice});
  const text = el('span','draft-general-label');
  text.append(el('small','',label),el('strong','',player.hero));
  card.append(art,text,el('span','draft-general-more','查看技能'),artNotice);
  return card;
}

function draftPanel(view,send,inspect) {
  const {game,mode,seat} = view;
  const draft = game.draft;
  const choosing = game.options.length > 0;
  const submitted = draft.submitted;
  const me = game.players[seat];
  const leader = Number.isInteger(draft.leader) ? game.players[draft.leader] : null;
  const leaderRole = mode === 'identity' ? '主公' : '地主';
  const panel = el('section','draft-panel' + (choosing ? '' : ' draft-waiting'));
  const heading = el('div','draft-heading');
  const title = choosing ? '选择出战武将' : submitted ? '已选定武将' : '等待' + leaderRole + '选将';
  heading.append(el('h2','',title),el('span','turn-clock-slot'));
  const context = el('div','draft-context');
  if (mode !== 'duel' && me.role) context.append(el('b','draft-identity','你的身份 · ' + me.role));
  let message;
  if (mode === 'duel') {
    message = submitted ? '等待对手确认后揭晓双方武将。' : '双方同时盲选，两人都确认后亮将。';
  } else if (draft.stage === 'leader') {
    message = choosing ? '你确认后，其他玩家将看到你的武将并开始选将。' : leaderRole + '确认武将后，你就可以选将。';
  } else if (submitted) {
    message = '还有 ' + draft.pendingSeats.length + ' 人正在选将。';
  } else {
    message = mode === 'landlord' ? '两名农民同时选将，两人都确认后亮将。' : '除主公外的玩家同时选将，全员确认后亮将。';
  }
  context.append(el('span','',message));
  panel.append(heading,context);
  if (leader?.hero && leader.portrait) {
    panel.append(draftPortrait(leader,'已公开的' + leaderRole,true,inspect));
  }
  if (submitted && me.hero && me.portrait && me.seat !== leader?.seat) {
    panel.append(draftPortrait(me,'你的武将',false,inspect));
  }
  if (choosing) appendCandidates(panel,view,send);
  return panel;
}

function deskCenter(view) {
  const {game} = view;
  const zone = el('div','desk-center');
  const cards = (game.recent || []).slice(0,3).reverse();
  if (!cards.length) {
    const stock = el('div','stock');
    const back = el('span','stock-back',String(game.deckCount));
    stock.append(back,el('span','stock-label','摸牌堆'));
    zone.append(stock);
    return zone;
  }
  const recent = el('div','public-plays');
  recent.setAttribute('aria-label','最近结算的牌');
  for (const [i, card] of cards.entries()) {
    const figure = el('figure','public-play' + (i === cards.length-1 ? ' latest' : ''));
    const caption = el('figcaption');
    caption.append(el('span','',who(view,card.seat)),el('b','',events[card.event] || '出牌'));
    figure.append(publicCardFace(card),caption);
    recent.append(figure);
  }
  zone.append(recent);
  return zone;
}

function commandBar(view, choices, hasTargets, inspect, send) {
  const {game} = view;
  const active = view.status === 'playing' && game.actor === view.seat;
  const strip = el('section','command-bar' + (active ? ' active' : ''));
  const state = el('div','command-state');
  const status = view.status === 'over' ? '本局结束' : active ? '你的行动' :
    game.actor != null ? '等待' + who(view,game.actor) : '结算中';
  state.append(el('h2','',status));
  if (active && game.prompt) state.append(el('p','',game.prompt));
  strip.append(state);
  if (view.status === 'playing') strip.append(el('span','turn-clock-slot'));
  const controls = el('div','command-options');
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','行动选项');
  for (const option of choices) {
    const kingdom = game.prompt === '选择本局势力' && factions[option.value];
    const tone = kingdom ? ' kingdom-choice ' + kingdom : ['end','pass','no'].includes(option.value) ? ' quiet-action' : ' primary-action';
    controls.append(button(option.label,'battle-btn' + tone,()=>send({type:'choose',value:option.value}),'choice-' + option.value));
  }
  if (active && hasTargets) controls.prepend(el('span','target-hint','点选目标'));
  if (choices.some(option => option.detail)) controls.append(button('选项说明','battle-btn quiet-action',()=>inspect('choices'),'inspect-choices'));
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

function skillTray(me, choices, send, inspect) {
  const tray = el('section','skill-tray');
  const open = () => inspect('seat-' + me.seat);
  const title = button('武将技能','dock-heading',open,'my-skills');
  title.title = '查看武将技能说明';
  const list = el('div','skill-list');
  for (const opt of choices) {
    list.append(button(opt.label,'skill-button available',()=>send({type:'choose',value:opt.value}),'choice-' + opt.value));
  }
  for (const [i,skill] of me.skills.entries()) {
    const name = skill.split('：',1)[0];
    if (choices.some(o=>o.label === name || o.label.startsWith(name + ' ·'))) continue;
    const detail = button(name,'skill-button',open,'my-skill-' + i);
    detail.title = skill;
    detail.setAttribute('aria-label','查看' + name + '说明');
    list.append(detail);
  }
  tray.append(title,list);
  return tray;
}

function handDock(view, byCard, skills, targets, send, inspect) {
  const {game,seat} = view;
  const me = game.players[seat];
  const dock = el('div','hand-dock');
  const handheld = el('section','handheld');
  const top = el('div','handheld-top');
  top.append(el('h2','','手牌'),el('span','hand-total',game.hand.length + ' 张'));
  const equip = button('装备 ' + me.equip.length,'dock-tool mobile-equipment',()=>inspect('seat-' + seat),'my-equipment');
  top.append(equip);
  if (view.status === 'playing' && me.portrait && skinChoices(me.portrait).length > 1) {
    top.append(button('换肤','dock-tool',()=>inspect('seat-' + seat),'my-skin'));
  }
  const row = el('div','hand-row' + (byCard.size ? ' has-actions' : ''));
  row.dataset.scroll = 'hand';
  for (const card of game.hand) {
    const opts = byCard.get(card.id) || [];
    const direct = opts.length === 1 && opts[0].target == null;
    const option = direct ? opts[0] : opts.length ? {label:'选择此牌的操作'} : null;
    row.append(battleCard(card,option,direct ? send : ()=>inspect('card-' + card.id)));
  }
  if (!game.hand.length) row.append(el('span','empty-hand',game.round ? '暂无手牌' : '等待发牌'));
  handheld.append(top,row);
  dock.append(equipmentBay(me),handheld,skillTray(me,skills,send,inspect),fighter(view,me,targets,send,inspect));
  return dock;
}

export function battleView(view, hooks, send, resultPanel) {
  const {game} = view;
  const container = el('section','battle-view');
  container.setAttribute('aria-label','对战牌桌');
  const inspector = createInspector(view,send);
  const options = game.actor === view.seat && view.status === 'playing' ? game.options : [];
  const drafting = view.status === 'playing' && !!game.draft;
  container.append(header(view,hooks,inspector.open));
  const field = el('div','battlefield');
  if (drafting) {
    container.classList.add('is-drafting');
    field.classList.add('drafting');
    field.append(draftPanel(view,send,inspector.open));
  } else {
    const byCard = new Map(), byTarget = new Map();
    const commands = [], skills = [];
    const hand = new Set(game.hand.map(card=>card.id));
    for (const option of options) {
      const inHand = hand.has(option.card);
      const hasTarget = Number.isInteger(option.target);
      if (inHand) {
        if (!byCard.has(option.card)) byCard.set(option.card,[]);
        byCard.get(option.card).push(option);
      }
      if (hasTarget) {
        if (!byTarget.has(option.target)) byTarget.set(option.target,[]);
        byTarget.get(option.target).push(option);
      }
      if (!inHand && !hasTarget) {
        if (option.value.startsWith('skill:') && !option.card) skills.push(option);
        else commands.push(option);
      }
    }
    if (byTarget.size) container.classList.add('choosing-target');
    field.dataset.seats = game.players.length;
    for (let offset=1; offset<game.players.length; offset++) {
      const seat = (view.seat + offset) % game.players.length;
      const slot = el('div','opponent-slot');
      slot.style.gridArea = 's' + offset;
      slot.append(fighter(view,game.players[seat],byTarget.get(seat),send,inspector.open));
      field.append(slot);
    }
    const center = el('div','center-space');
    if (view.status === 'over') center.append(resultPanel(view,send));
    else if (game.round) center.append(deskCenter(view));
    else {
      const setupLabel = game.setupStage === 'bid' ? '竞叫地主' : game.setupStage === 'kingdom' ? '选择势力' : '准备开局';
      center.append(el('strong','setup-idle',setupLabel));
    }
    field.append(center);
    const phaseTrack = el('div','phase-track');
    if (game.round) {
      phaseTrack.setAttribute('aria-label','回合阶段');
      phaseTrack.append(el('b','round-number','第 ' + game.round + ' 轮'));
      for (const name of phases) phaseTrack.append(el('span',game.phase.startsWith(name) ? 'current' : '',name));
      field.append(phaseTrack);
    }
    container.append(field,commandBar(view,commands,byTarget.size > 0,inspector.open,send),
      handDock(view,byCard,skills,byTarget.get(view.seat),send,inspector.open));
  }
  const subtitle = el('p','battle-subtitle');
  subtitle.id = 'battle-subtitle';
  subtitle.setAttribute('role','status');
  subtitle.hidden = true;
  field.append(subtitle);
  if (drafting) container.append(field);
  container.append(inspector.dialog);
  return {node:container,openInspector:inspector.open};
}
