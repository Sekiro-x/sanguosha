import { battleView } from './battle.js';
import { modeNames } from '../shared/modes.js';

const renders = new WeakMap();
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function button(label, onClick, className = '') {
  const node = el('button', 'sgt-button ' + className, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function nameAt(view, seat) {
  return view.names[seat] || ('座位 ' + (seat + 1));
}

function playerLabel(view, seat) {
  const name = nameAt(view, seat);
  return seat === view.seat ? name + '（你）' : name;
}

function titleBar(view, hooks) {
  const head = el('header', 'sgt-header');
  const title = el('div', 'sgt-title');
  title.append(el('h1', '', modeNames[view.mode]), el('span', 'sgt-room', '房间 ' + view.code));
  const actions = el('div', 'sgt-header-actions');
  actions.append(button('图鉴', hooks.guide, 'sgt-quiet'), button('离开房间', hooks.leave, 'sgt-quiet'));
  head.append(title, actions);
  return head;
}

function waiting(view, hooks, send) {
  const panel = el('section', 'sgt-wait');
  const invite = el('div', 'sgt-invite');
  const count = view.names.filter(Boolean).length;
  invite.append(
    el('h2', '', '等待玩家入座'),
    el('p', '', '好友连接同一局域网后，即可用房间号或邀请链接加入。'),
    el('span', 'sgt-caption', '房间号'),
    el('strong', 'sgt-code', view.code),
    button('复制邀请链接', hooks.copyInvite, 'sgt-primary'),
  );
  const packs = el('details', 'sgt-packs');
  packs.append(el('summary', '', `武将包 · ${view.heroPacks.length} 包 · ${view.heroCount} 名`));
  const packList = el('div', 'sgt-pack-list');
  for (const name of view.heroPackNames) packList.append(el('span', '', name));
  packs.append(packList);
  invite.append(packs);
  if (view.seat === 0) invite.append(button('修改武将包', hooks.packs));
  const roster = el('section', 'sgt-wait-roster');
  roster.append(el('h3', '', '入座 ' + count + ' / ' + view.capacity));
  const list = el('ol', 'sgt-seat-list');
  for (let seat = 0; seat < view.capacity; seat++) {
    const row = el('li', view.names[seat] ? '' : 'sgt-vacant');
    row.append(
      el('span', 'sgt-seat-number', String(seat + 1).padStart(2, '0')),
      el('span', '', view.names[seat] ? playerLabel(view, seat) : '待入座'),
    );
    if (seat === 0 && view.names[seat]) row.append(el('span', 'sgt-small-tag', '房主'));
    list.append(row);
  }
  const controls = el('div', 'sgt-wait-controls');
  const help = view.startError || (view.seat === 0 ? `将以当前 ${count} 人开始，开局后停止加入。` : `等待房主开始，支持 ${view.minPlayers}—${view.maxPlayers} 人。`);
  controls.append(el('p', 'sgt-help', help));
  if (view.seat === 0 && view.minPlayers !== view.maxPlayers) {
    const start = button('开始游戏' + (count >= view.minPlayers ? ` · ${count} 人` : ''), () => send({type:'start'}), 'sgt-primary');
    start.disabled = !view.canStart;
    start.dataset.control = 'start-room';
    controls.append(start);
  }
  roster.append(list, controls);
  panel.append(invite, roster);
  return panel;
}

function results(view, send) {
  const panel = el('section', 'sgt-result');
  const winners = view.game.winners;
  const agreed = view.rematch[view.seat];
  panel.append(
    el('h2', '', winners.length ? (winners.includes(view.seat) ? '此战告捷' : '此战惜败') : '本局平局'),
    el('p', '', winners.length ? '胜方 · ' + winners.map(seat => playerLabel(view, seat)).join('、') : '本局无人获胜。'),
  );
  const controls = el('div', 'sgt-result-actions');
  const again = button(agreed ? '已同意再战' : '再战一局', () => send({ type: 'rematch' }), 'sgt-primary');
  again.disabled = agreed;
  controls.append(again);
  if (!view.ai) controls.append(el('span', '', '已同意 ' + view.rematch.filter(Boolean).length + ' / ' + view.capacity));
  panel.append(controls);
  return panel;
}

export function renderTable(container, view, hooks, previous) {
  const last = renders.get(container);
  previous ??= last?.view;
  const game = view.game, oldGame = previous?.game;
  const sameGame = !!game && game.voiceGameId === oldGame?.voiceGameId && view.seat === previous?.seat;
  const id = game?.promptId ?? game?.timer?.id ?? game?.timer?.deadline;
  const oldId = oldGame?.promptId ?? oldGame?.timer?.id ?? oldGame?.timer?.deadline;
  const sameDecision = sameGame && id != null && id === oldId && game.actor === oldGame.actor;
  const focused = container.contains(document.activeElement) && document.activeElement?.dataset.control;
  const previousDialog = container.querySelector('.battle-inspect[open]');
  const panel = previousDialog?.dataset.panel;
  const oldScroller = container.querySelector('[data-scroll]');
  const scrollLeft = oldScroller?.scrollLeft || 0;
  const logScroll = previousDialog?.scrollTop || 0;
  const root = el('div', 'sgt-root');
  let table;

  const error = el('p', 'sgt-error');
  error.setAttribute('role', 'alert');
  let busy = false;
  async function send(payload) {
    if (busy) return;
    busy = true;
    root.setAttribute('aria-busy', 'true');
    error.textContent = '';
    try {
      await hooks.action(payload);
    } catch (cause) {
      error.textContent = cause?.message || '操作失败，请重试。';
    } finally {
      root.removeAttribute('aria-busy');
      busy = false;
    }
  }
  if (view.status === 'closed') {
    const panel = el('section', 'sgt-result');
    panel.append(el('h2', '', '房间已关闭'), el('p', '', '有玩家离开了牌桌。'), button('返回大厅', hooks.back, 'sgt-primary'));
    root.append(panel);
  } else if (view.game) {
    table = battleView(view, hooks, send, results,sameDecision ? last?.table?.readSelection() : null);
    // The whole table is rebuilt on a room update. Only animate actual state changes.
    if (sameGame && !oldGame.draft) {
      for (const fighter of table.node.querySelectorAll('.fighter[data-seat]')) {
        const seat = fighter.dataset.seat;
        const before = oldGame.players[seat], after = game.players[seat];
        if (!before || before.hero !== after.hero) continue;
        if (before.flipped !== after.flipped) fighter.classList.add('turning');
        if (!before.linked && after.linked) fighter.classList.add('linking');
      }
    }
    root.append(table.node);
  } else {
    root.append(titleBar(view, hooks), waiting(view, hooks, send));
  }
  root.append(error);
  container.replaceChildren(root);
  renders.set(container,{view,table});
  const scroller = root.querySelector('[data-scroll]');
  if (scroller && scroller.dataset.scroll === oldScroller?.dataset.scroll) scroller.scrollLeft = scrollLeft;
  if (panel && table && sameGame && (panel !== 'choices' || sameDecision)) {
    table.openInspector(panel);
    root.querySelector('.battle-inspect').scrollTop = logScroll;
  }
  if (focused) {
    for (const control of root.querySelectorAll('[data-control]')) {
      if (control.dataset.control === focused) control.focus({ preventScroll: true });
    }
  }
}
