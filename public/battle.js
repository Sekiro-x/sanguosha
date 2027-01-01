import { modeNames } from './modes.js';
import { el, button, portrait, factions, icon, healthMeter, heroBanner } from './battle-ui.js';
import { draftPanel } from './draft.js';
import { cardImageUrl, portraitImage, skinChoices } from './local-media.js';
import { skinPicker } from './skin-picker.js';
import { battleCard, publicCardFace } from './battle-cards.js';
import { cardArtKey, compareCardFaces } from './card-art.js';

const suits = { spade: '♠', heart: '♥', club: '♣', diamond: '♦' };
const ranks = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
const equipmentSlots = {weapon:'武器', armor:'防具', defhorse:'防御马', offhorse:'进攻马', treasure:'宝物'};
const slotIcons = {weapon:'swords', armor:'armor', offhorse:'horse', defhorse:'horse', treasure:'armor'};
const events = { use: '使用', respond: '响应', judge: '判定' };
const phases = ['准备', '判定', '摸牌', '出牌', '弃牌', '结束'];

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

function roleBadge(role) {
  const badge = el('span', 'role-badge', role?.[0] || '暗');
  if (role) badge.dataset.role = role;
  badge.title = role || '身份未公开';
  badge.setAttribute('aria-hidden','true');
  return badge;
}

function portraitEquipment(player, byCard, selection) {
  const items = el('span','fighter-equipment');
  items.id = 'seat-equipment-' + player.seat;
  const descriptions = [];
  const extraWeapons=Math.max(0,player.equip.filter(c=>c.slot==='weapon').length-1);
  const rows={weapon:1,armor:2+extraWeapons,defhorse:3+extraWeapons,offhorse:4+extraWeapons,treasure:5+extraWeapons};
  items.style.setProperty('--equipment-rows',String((player.equip.some(c=>c.slot==='treasure')?5:4)+extraWeapons));
  for (const [slot,label] of Object.entries(equipmentSlots)) {
    const equipped = player.equip.filter(c => c.slot === slot);
    if (!equipped.length) {
      if (player.disabledSlots?.includes(slot)) {
        const row = el('span','fighter-equip-row abolished',label + '已废除');
        row.dataset.slot = slot;
        row.style.gridRow=rows[slot];
        descriptions.push(row.textContent);
        items.append(row);
      }
      continue;
    }
    for(const [index,card] of equipped.entries()){
    const red = card.suit === 'diamond' || card.suit === 'heart';
    const face = (ranks[card.rank] || card.rank || '') + (suits[card.suit] || '');
    const description = [label,card.name,face].join(' ');
    const option = byCard?.get(card.id)?.[0];
    const row = option
      ? button(null,'fighter-equip-row',() => selection.pickCard(card.id),'card-' + card.id)
      : el('span','fighter-equip-row');
    row.dataset.slot = slot;
    row.style.gridRow=rows[slot]+index;
    if (option) {
      row.dataset.card = card.id;
      row.setAttribute('aria-label',description + '，' + option.label);
    }
    row.append(icon(slotIcons[slot]), el('span','equip-name',card.name), el('span',red ? 'equip-face red' : 'equip-face',face));
    items.append(row);
    descriptions.push(description);
    }
  }
  items.title = descriptions.join('，');
  items.setAttribute('role','group');
  items.setAttribute('aria-label',items.title);
  return items;
}

function judgmentZone(cards) {
  const zone = el('span','judge-zone');
  const labels = [];
  // The most recently placed trick is judged first.
  for (const card of [...cards].reverse()) {
    const mark = el('span','judge-card',card.name[0]);
    mark.dataset.kind = card.kind;
    const face = (ranks[card.rank] || card.rank || '') + (suits[card.suit] || '');
    mark.title = [card.name,face].filter(Boolean).join(' ');
    labels.push(mark.title);
    zone.append(mark);
  }
  zone.setAttribute('role','group');
  zone.setAttribute('aria-label','判定区，' + labels.join('、'));
  return zone;
}

function fighter(view, player, selection, inspect, byCard) {
  const me = player.seat === view.seat;
  const acting = view.status === 'playing' && view.game.actor === player.seat;
  const turn = view.game.round > 0 && view.game.turn === player.seat;
  const css = ['fighter', factions[player.kingdom] || 'neutral', me && 'self', acting && 'acting', turn && 'turn', !player.alive && 'fallen'].filter(Boolean).join(' ');
  const name = player.hero || '待选将';
  const pos = player.position ?? player.seat + 1;
  const node = el('div',css);
  node.classList.toggle('flipped',player.flipped);
  node.classList.toggle('linked',player.linked);
  const caption = button(null,'fighter-caption',() => {
    if (!selection.pickSeat(player.seat)) inspect('seat-' + player.seat);
  }, 'seat-' + player.seat);
  // Nameplate, equipment and seat actions are separate native buttons.
  node.addEventListener('click',event => {
    if (!event.target.closest('button')) caption.click();
  });
  node.dataset.seat = player.seat;
  node.dataset.seatLabel = pos + '号位 ' + name + '，' + (view.names[player.seat] || '') + (me ? '，你' : '');
  const frame = el('span', 'fighter-frame');
  const artNotice = el('small', 'battle-portrait-note');
  artNotice.id = 'seat-portrait-note-' + player.seat;
  const describedBy = [artNotice.id];
  const hand = el('span', 'fighter-count');
  hand.append(icon('cards'), document.createTextNode(String(player.handCount)));
  hand.setAttribute('aria-label', '手牌 ' + player.handCount + ' 张');
  const art = el('span','fighter-portrait');
  const back = el('span','fighter-back');
  back.setAttribute('aria-hidden','true');
  art.append(portrait(player.portrait || player.hero,player.skinId,artNotice),back);
  frame.append(art);
  if (player.flipped) {
    art.title = '武将牌已翻面';
    node.dataset.seatLabel += '，已翻面';
  }
  if (player.linked) {
    const chain = el('span','fighter-chain');
    chain.title = '铁索连环';
    frame.append(chain);
    node.dataset.seatLabel += '，已连环';
  }
  const badge = roleBadge(player.role);
  node.dataset.seatLabel += '，' + badge.title;
  if (player.kingdom) node.dataset.seatLabel += '，' + player.kingdom + '势力';
  const canReskin = me && view.status === 'playing' && player.portrait && skinChoices(player.portrait).length > 1;
  frame.append(heroBanner(name, canReskin ? () => inspect('skin') : null), badge, hand);
  if (player.maxHp) {
    const life = healthMeter(player.hp,player.maxHp,{compact:player.maxHp > 5 || player.hp < 0});
    life.classList.add('life');
    life.id = 'life-' + player.seat;
    describedBy.push(life.id);
    frame.append(life);
  }
  const state = acting && !turn ? '行动中' :
    turn && view.status === 'playing' ? gamePhase(view.game) : '';
  if (state) frame.append(el('span','fighter-state',state));
  frame.append(el('span','fighter-state fighter-choice'));
  if (!player.alive) frame.append(el('strong', 'fallen-seal', '阵亡'));
  if (player.judges.length) {
    const zone = judgmentZone(player.judges);
    zone.id = 'seat-judges-' + player.seat;
    describedBy.push(zone.id);
    caption.append(zone);
  }
  caption.setAttribute('aria-label','查看' + node.dataset.seatLabel);
  caption.append(el('span', 'position', String(pos)), el('span','seat-label', (view.names[player.seat] || '玩家') + (me ? ' · 我' : '')));
  if (acting) caption.append(el('i', 'activity-pip'));
  if (player.equip.length || player.disabledSlots?.length) {
    const items = portraitEquipment(player,byCard,selection);
    describedBy.push(items.id);
    frame.append(items);
  }
  caption.setAttribute('aria-describedby',describedBy.join(' '));
  node.append(frame, caption, artNotice);
  return node;
}

function gamePhase(game) {
  return game.phase.replace(/阶段$/,'');
}

function header(view, hooks, inspect) {
  const {game} = view;
  const bar = el('header', 'battle-header');
  const brand = el('div', 'battle-brand');
  brand.append(el('b', 'battle-seal', '杀'), el('h1','',modeNames[view.mode]), el('span','capacity', game.players.length + '人桌'));
  const buttons = el('div', 'battle-tools');
  const counts = el('div', 'deck-counts');
  counts.append(icon('cards'), el('span','','牌堆 ' + game.deckCount), el('span','','弃牌 ' + game.discardCount));
  const settings = toolButton('设置','settings',hooks.settings);
  settings.setAttribute('aria-haspopup','dialog');
  buttons.append(settings, toolButton('战报','scroll',()=>inspect('log')), toolButton('规则','book',hooks.rules), toolButton('离开','door',hooks.leave));
  brand.append(el('span','room-no',view.ai ? 'AI 对战' : '房间 ' + view.code));
  bar.append(brand);
  if (game.round && !game.draft) {
    const phaseTrack = el('div','phase-track');
    phaseTrack.setAttribute('aria-label','回合阶段');
    phaseTrack.append(el('b','round-number','第 ' + game.round + ' 轮'));
    for (const name of phases) {
      const step = el('span','',name);
      if (game.phase.startsWith(name)) {
        step.classList.add('current');
        step.setAttribute('aria-current','step');
      }
      phaseTrack.append(step);
    }
    bar.append(phaseTrack);
  }
  bar.append(counts, buttons);
  return bar;
}

function journal(game) {
  const list = el('ol', 'combat-log');
  for (const text of [...game.log].reverse()) list.append(el('li','',text));
  if (!list.childNodes.length) list.append(el('li','','暂无战报'));
  return list;
}

function cardThumbnail(card) {
  if(card.weaponHero){const image=portraitImage(card.weaponHero);image.classList.add('zone-card-art');return image;}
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
  const skinOnly = key === 'skin';
  const seat = skinOnly ? view.seat : Number(key.split('-')[1]);
  const player = view.game.players[seat];
  const body = el('div', 'general-info');
  const stat = el('p', 'general-stats');
  stat.textContent = [view.names[seat], player.kingdom && player.kingdom + '势力', player.role || '身份未明', player.maxHp ? '体力 ' + player.hp + '/' + player.maxHp : '等待选将', '手牌 ' + player.handCount + ' 张'].filter(Boolean).join('　');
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
    if (skinOnly) {
      appearance.querySelector('select')?.setAttribute('autofocus','');
      return {title:player.hero + ' · 换肤',body:appearance};
    }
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
  if (player.skills.length) {
    body.append(el('h3','','武将技能'));
    for (const skill of player.skills) {
      const line = el('p','skill-line');
      const split = skill.indexOf('：');
      if (split === -1) line.textContent = skill;
      else line.append(el('b','',skill.slice(0,split)),document.createTextNode(skill.slice(split + 1)));
      body.append(line);
    }
  }
  for (const [label, cards] of [['装备区', player.equip], ['判定区', player.judges]]) {
    body.append(el('h3','',label),cards.length ? visibleCards(cards) : el('p','','无'));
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

function recentPlays(view) {
  const cards = view.game.recent.slice(0,3).reverse();
  const recent = el('div','public-plays');
  recent.setAttribute('aria-label','最近结算的牌');
  for (const [i, card] of cards.entries()) {
    const figure = el('figure','public-play' + (i === cards.length-1 ? ' latest' : ''));
    const caption = el('figcaption');
    caption.append(el('span','',who(view,card.seat)),el('b','',events[card.event] || '出牌'));
    figure.append(publicCardFace(card),caption);
    recent.append(figure);
  }
  return recent;
}

// A skill cost or discard is one decision. The click order is also the card order.
function planCardSet(container,game,send,restored) {
  const {discardRequired:required} = game;
  const {min,max,cancelLabel,maxSum} = game.cardSelection ?? {min:required,max:required};
  const options = new Map(game.options.map(o => [o.value,o]));
  const picked = new Set((restored || []).filter(id => options.has(id)));
  let sending = false;
  const accept = button(required ? '确定弃牌' : '确定','battle-btn primary-action',() => confirm(false),'confirm-card');
  const cancel = button(cancelLabel || '取消','battle-btn',() => {
    if (cancelLabel) return confirm(true);
    picked.clear();
    paint();
  },'cancel-card');

  function total() {
    return [...picked].reduce((sum,id) => sum + options.get(id).rank,0);
  }
  function canAdd(id) {
    if (!options.has(id) || picked.size >= max) return false;
    const option = options.get(id);
    if (maxSum != null && option.rank + total() > maxSum) return false;
    return !option.conflicts?.some(other => picked.has(other));
  }
  function pickCard(id) {
    if (sending) return;
    if (picked.has(id)) picked.delete(id);
    else if (canAdd(id)) picked.add(id);
    paint();
  }

  async function confirm(skip) {
    if (sending || (!skip && picked.size < min)) return;
    sending = true;
    paint();
    try { await send({type:'choose',value:skip ? [] : [...picked]}); }
    finally {
      sending = false;
      if (container.isConnected) paint();
    }
  }

  function paint() {
    const planning = container.querySelector('.card-planning');
    if (planning.hidden) {
      planning.hidden = false;
      planning.append(accept,cancel);
    }
    let status = '已选 ' + picked.size + ' / ' + max + ' 张';
    if (min > 1 && min !== max) status += ' · 至少 ' + min + ' 张';
    if (maxSum != null) status += ' · 点数 ' + total() + ' / ' + maxSum;
    container.querySelector(required ? '.command-prompt' : '.command-state h2').textContent = status;
    if (!min) accept.textContent = picked.size ? '确定' : '不选';
    accept.disabled = sending || picked.size < min;
    cancel.disabled = sending || (!cancelLabel && !picked.size);
    const order = [...picked];
    for (const card of container.querySelectorAll('[data-card]')) {
      const id = card.dataset.card;
      const chosen = picked.has(id);
      if (card.classList.contains('bcard')) card.classList.toggle('bcard--chosen',chosen);
      if (card.classList.contains('selection-option')) card.dataset.order = chosen ? order.indexOf(id) + 1 : '';
      card.setAttribute('aria-pressed',String(chosen));
      card.disabled = sending || (!chosen && !canAdd(id));
    }
  }
  return {paint, pickCard, pickSeat:() => false, current:() => [...picked]};
}

// A preview belongs to one server prompt. Only confirm submits its chosen option.
function planCards(container,view,options,byCard,byTarget,send,restored) {
  const {game} = view;
  let plan = restored || null;
  let sending = false;

  function uses() {
    if (!plan) return [];
    if (plan.from === 'card') return byCard.get(plan.key) || [];
    if (plan.from === 'seat') return byTarget.get(plan.key) || [];
    return options.filter(o => o.card != null && !byCard.has(o.card) && !Number.isInteger(o.target));
  }
  function selected() { return uses().find(o => o.value === plan?.value); }
  if (plan && (!uses().length || (plan.value != null && !selected()))) plan = null;
  if (plan?.targetChoice != null && !selected()?.targetChoices?.some(t => t.value === plan.targetChoice)) {
    plan = {...plan,targetChoice:null};
  }

  function previewUse(from,key,option) {
    // Count all choices, including alternatives such as recasting 铁索连环.
    const targets = option?.targetChoices;
    const only = targets?.length === 1 ? targets[0] : null;
    return {from,key,value:option?.value ?? null,targetChoice:Number.isInteger(only?.target) ? only.value : null};
  }
  function pick(from,key,choices) {
    if (sending || !choices?.length) return;
    if (plan?.from === from && plan.key === key) plan = null;
    else plan = previewUse(from,key,choices.length === 1 ? choices[0] : null);
    paint();
  }
  function pickSeat(seat) {
    const preview = selected()?.targetChoices;
    if (preview) {
      const target = preview.find(t => t.target === seat);
      if (!target) return false;
      if (!sending) {
        plan = {...plan,targetChoice:plan.targetChoice === target.value ? null : target.value};
        paint();
      }
      return true;
    }
    if (!byTarget.has(seat)) return false;
    pick('seat',seat,byTarget.get(seat));
    return true;
  }
  function clear() {
    if (sending) return;
    const controlId = plan.from === 'option' ? 'choice-' + plan.key : plan.from + '-' + plan.key;
    plan = null;
    paint();
    for (const control of container.querySelectorAll('[data-control]')) {
      if (control.dataset.control === controlId) control.focus({preventScroll:true});
    }
  }
  async function confirm() {
    const option = selected();
    if (sending || !option || (option.targetChoices && plan.targetChoice == null)) return;
    sending = true;
    const payload = {type:'choose',value:option.value};
    if (plan.targetChoice != null) payload.targetChoice = plan.targetChoice;
    paint();
    try { await send(payload); }
    finally {
      sending = false;
      if (container.isConnected) paint();
    }
  }

  function paint() {
    const option = selected();
    const targetChoices = option?.targetChoices;
    const target = targetChoices?.find(t => t.value === plan.targetChoice);
    const allowed = targetChoices ? new Set(targetChoices.map(t => t.target).filter(Number.isInteger)) : byTarget;
    const pickedSeat = target?.target ?? option?.target ?? (plan?.from === 'seat' ? plan.key : null);
    const pickedCard = plan?.from === 'card' ? plan.key : option?.card;
    container.classList.toggle('choosing-target',allowed.size > 0);
    for (const card of container.querySelectorAll('.hand-dock [data-card]')) {
      const chosen = card.dataset.card === pickedCard;
      if (card.classList.contains('bcard')) card.classList.toggle('bcard--chosen',chosen);
      card.setAttribute('aria-pressed',String(chosen));
    }
    for (const fighter of container.querySelectorAll('.fighter[data-seat]')) {
      const seat = Number(fighter.dataset.seat);
      const available = allowed.has(seat), chosen = available && pickedSeat === seat;
      fighter.classList.toggle('targetable',available);
      fighter.classList.toggle('target-chosen',chosen);
      fighter.querySelector('.fighter-choice').textContent = chosen ? '已选目标' : available ? '可选目标' : '';
      const caption = fighter.querySelector('.fighter-caption');
      caption.setAttribute('aria-label',(available ? '选择目标，' : '查看') + fighter.dataset.seatLabel);
      if (available) caption.setAttribute('aria-pressed',String(chosen));
      else caption.removeAttribute('aria-pressed');
    }
    const choices = container.querySelector('.command-options');
    const planning = container.querySelector('.card-planning');
    const prompt = container.querySelector('.command-prompt');
    choices.hidden = !!plan;
    planning.hidden = !plan;
    const lastFocus = planning.contains(document.activeElement) && document.activeElement.dataset.control;
    planning.replaceChildren();
    for (const skill of container.querySelectorAll('.skill-button.available')) skill.disabled = !!plan;
    if (!plan) {
      if (prompt) prompt.textContent = game.promptKind === 'playMenu' ? '' : game.prompt;
      return;
    }

    const variants = uses();
    if (variants.length > 1) {
      for (const use of variants) {
        const control = button(use.label,'battle-btn plan-use',() => {
          plan = previewUse(plan.from,plan.key,use);
          paint();
        },'card-use-' + use.value);
        control.setAttribute('aria-pressed',String(option === use));
        control.disabled = sending;
        planning.append(control);
      }
    }
    for (const extra of targetChoices || []) {
      if (Number.isInteger(extra.target)) continue;
      const control = button(extra.label,'battle-btn plan-use',() => {
        plan = {...plan,targetChoice:plan.targetChoice === extra.value ? null : extra.value};
        paint();
      },'card-target-' + extra.value);
      control.setAttribute('aria-pressed',String(target === extra));
      control.disabled = sending;
      planning.append(control);
    }
    if (prompt) {
      if (!option) prompt.textContent = plan.from === 'card' ? '请选择这张牌的用途。' : '请选择对该角色的操作。';
      else if (target) prompt.textContent = option.label + ' → ' + target.label;
      else if (targetChoices) prompt.textContent = option.label + ' · 请选择目标' + (targetChoices.some(t => !Number.isInteger(t.target)) ? '或其他用途' : '');
      else prompt.textContent = '已选：' + option.label;
    }
    const accept = button('确定','battle-btn primary-action',confirm,'confirm-card');
    accept.disabled = sending || !option || (!!targetChoices && !target);
    const cancel = button('取消','battle-btn',clear,'cancel-card');
    cancel.disabled = sending;
    planning.append(accept,cancel);
    if (lastFocus) {
      for (const control of planning.children) {
        if (!control.disabled && control.dataset.control === lastFocus) control.focus({preventScroll:true});
      }
    }
  }
  return {paint,pickSeat,pickCard:id => pick('card',id,byCard.get(id)),pickOption:o => pick('option',o.value,[o]),current:() => plan};
}

function commandBar(view, choices, hasTargets, inspect, send, selection) {
  const {game} = view;
  const active = view.status === 'playing' && game.actor === view.seat;
  const strip = el('section','command-bar' + (active ? ' active' : ''));
  const state = el('div','command-state');
  const status = view.status === 'over' ? '本局结束' : game.discardRequired ? '弃牌阶段' :
    active ? (game.promptKind === 'playMenu' ? game.phase : '你的行动') :
    game.actor != null ? '等待' + who(view,game.actor) : '结算中';
  const heading = el('h2','',status);
  if (game.cardSelection && !game.discardRequired) heading.setAttribute('aria-live','polite');
  state.append(heading);
  if (active && game.prompt && game.setupStage !== 'bid') {
    const prompt = el('p','command-prompt',game.prompt);
    prompt.setAttribute('aria-live','polite');
    state.append(prompt);
  }
  strip.append(state);
  if (view.status === 'playing') strip.append(el('span','turn-clock-slot'));
  const controls = el('div','command-options');
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','行动选项');
  for (const option of choices) {
    if (game.cardSelection) {
      const choice = button(option.label,'battle-btn selection-option',() => selection.pickCard(option.value),'choice-' + option.value);
      choice.dataset.card = option.value;
      controls.append(choice);
      continue;
    }
    const kingdom = game.prompt === '选择本局势力' && factions[option.value];
    const tone = kingdom ? ' kingdom-choice ' + kingdom : ['end','pass','no'].includes(option.value) ? ' quiet-action' : ' primary-action';
    controls.append(button(option.label,'battle-btn' + tone,() => {
      if (option.card != null) selection.pickOption(option);
      else send({type:'choose',value:option.value});
    },'choice-' + option.value));
  }
  if (active && hasTargets) controls.prepend(el('span','target-hint','点选目标'));
  if (choices.some(option => option.detail)) controls.append(button('选项说明','battle-btn quiet-action',()=>inspect('choices'),'inspect-choices'));
  const planning = el('div','card-planning');
  planning.hidden = true;
  strip.append(controls,planning);
  return strip;
}

function skillTray(me, choices, send, inspect) {
  const tray = el('section','skill-tray');
  tray.setAttribute('aria-label','武将技能');
  const open = () => inspect('seat-' + me.seat);
  for (const opt of choices) {
    tray.append(button(opt.label,'skill-button available',()=>send({type:'choose',value:opt.value}),'choice-' + opt.value));
  }
  for (const [i,skill] of me.skills.entries()) {
    const name = skill.split('：',1)[0];
    if (choices.some(o=>o.label === name || o.label.startsWith(name + ' ·'))) continue;
    const detail = button(name,'skill-button',open,'my-skill-' + i);
    detail.title = skill;
    detail.setAttribute('aria-label','查看' + name + '说明');
    tray.append(detail);
  }
  return tray;
}

function handDock(view, byCard, skills, selection, send, inspect) {
  const {game,seat} = view;
  const me = game.players[seat];
  const dock = el('div','hand-dock');
  const handheld = el('section','handheld');
  handheld.setAttribute('aria-label','手牌');
  const row = el('div','hand-row' + (byCard.size ? ' has-actions' : ''));
  row.dataset.scroll = 'hand';
  row.style.setProperty('--hand-gaps',Math.max(1,game.hand.length - 1));
  for (const card of [...game.hand].sort(compareCardFaces)) {
    const opts = byCard.get(card.id) || [];
    const option = opts.length === 1 ? opts[0] : opts.length ? {label:'选择此牌的用途'} : null;
    row.append(battleCard(card,option,selection.pickCard));
  }
  if (!game.hand.length) row.append(el('span','empty-hand',game.round ? '暂无手牌' : '等待发牌'));
  handheld.append(row);
  dock.append(handheld,skillTray(me,skills,send,inspect),fighter(view,me,selection,inspect,byCard));
  return dock;
}

export function battleView(view, hooks, submit, resultPanel, previousSelection) {
  const {game} = view;
  const send = payload => submit(payload.type === 'choose' && game.promptId != null ? {...payload,promptId:game.promptId} : payload);
  const container = el('section','battle-view');
  container.setAttribute('aria-label','对战牌桌');
  const inspector = createInspector(view,send);
  const options = game.actor === view.seat && view.status === 'playing' ? game.options : [];
  const drafting = view.status === 'playing' && !!game.draft;
  let selection;
  container.append(header(view,hooks,inspector.open));
  const field = el('div','battlefield');
  if (drafting) {
    container.classList.add('is-drafting');
    field.classList.add('drafting');
    field.append(draftPanel(view,send,inspector.open));
  } else {
    const byCard = new Map(), byTarget = new Map();
    const commands = [], skills = [];
    const dockCards = new Set(game.hand.map(card=>card.id));
    for (const card of game.players[view.seat].equip) dockCards.add(card.id);
    for (const option of options) {
      const inDock = dockCards.has(option.card);
      const hasTarget = Number.isInteger(option.target);
      if (inDock) {
        if (!byCard.has(option.card)) byCard.set(option.card,[]);
        byCard.get(option.card).push(option);
      }
      if (hasTarget) {
        if (!byTarget.has(option.target)) byTarget.set(option.target,[]);
        byTarget.get(option.target).push(option);
      }
      if (!inDock && !hasTarget) {
        if (option.value.startsWith('skill:') && !option.card) skills.push(option);
        else commands.push(option);
      }
    }
    selection = game.cardSelection || game.discardRequired
      ? planCardSet(container,game,send,previousSelection)
      : planCards(container,view,options,byCard,byTarget,send,previousSelection);
    field.dataset.seats = game.players.length;
    const seatOrder=game.seatOrder??game.players.map(p=>p.seat),ownIndex=seatOrder.indexOf(view.seat);
    for (let offset=1; offset<game.players.length; offset++) {
      const seat = seatOrder[(ownIndex + offset) % seatOrder.length];
      const slot = el('div','opponent-slot');
      slot.style.setProperty('--seat-area','s' + offset);
      // The nearest seats flank the local hand on phones. Keep the opposite seat above it.
      const distance = Math.min(offset,seatOrder.length - offset);
      if (distance === 1 && seatOrder.length > 2) slot.dataset.flank = seatOrder.length <= 4 ? 'middle' : 'bottom';
      else if (distance === 2 && seatOrder.length > 4) slot.dataset.flank = 'top';
      if (offset * 2 >= seatOrder.length) slot.classList.add('left-half');
      slot.append(fighter(view,game.players[seat],selection,inspector.open));
      field.append(slot);
    }
    const center = el('div','center-space');
    if (view.status === 'over') center.append(resultPanel(view,send));
    else if (!game.round) {
      const setupLabel = game.setupStage === 'bid' ? '竞叫地主' : game.setupStage === 'kingdom' ? '选择势力' : '准备开局';
      const setup = el('strong','setup-idle',setupLabel);
      if (game.setupStage === 'bid' && game.prompt) {
        const candidates = el('span','bid-candidates',game.prompt.replace(/^叫地主。/,''));
        candidates.setAttribute('aria-live','polite');
        setup.append(candidates);
      }
      center.append(setup);
    } else if (game.recent?.length) center.append(recentPlays(view));
    field.append(center);
    container.append(field,commandBar(view,commands,byTarget.size > 0,inspector.open,send,selection),
      handDock(view,byCard,skills,selection,send,inspector.open));
    selection.paint();
  }
  if (drafting) container.append(field);
  container.append(inspector.dialog);
  return {node:container,openInspector:inspector.open,readSelection:() => selection?.current()};
}
