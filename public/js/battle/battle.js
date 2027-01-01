import { createInspector } from './inspector.js';
import { planCards, planCardSet } from './selection.js';
import { suitMarks as suits, ranks, equipmentSlots } from '../shared/card-labels.js';
import { modeNames } from '../shared/modes.js';
import { el, button, portrait, factions, icon, healthMeter, heroBanner } from './battle-ui.js';
import { draftPanel } from './draft.js';
import { skinChoices } from '../shared/local-media.js';
import { battleCard, publicCardFace } from './battle-cards.js';
import { compareCardFaces } from '../shared/card-art.js';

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
