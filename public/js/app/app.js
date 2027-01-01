import { prepareCardVoice, updateCardVoice } from '../audio/card-voice.js';
import { prepareMusic, setMusicActive } from '../audio/battle-music.js';
import { resetBattleVoice, updateBattleVoice } from '../audio/hero-media.js';
import { renderTable } from '../battle/table.js';
import { showGuide } from '../guide/guide.js';
import { syncTurnClock } from '../battle/turn-clock.js';
import { syncCardUseEffects } from '../battle/card-use-effects.js';
import { $, dialog, content, modal, notify, bindDialog } from './dialogs.js';
import { request, newRequestId } from './network.js';
import { readSession, saveSession, clearSession, saveNickname } from './storage.js';
import { showSettings } from './settings.js';
import { createRoomForms } from './room-forms.js';
import { createInviteDialog } from './invitations.js';

const invited = new URLSearchParams(location.search).get('room');
let startupInvite = /^\d{6}$/.test(invited || '') ? invited : '';
let session = readSession();
let currentView = null;
let polling = false;
let posting = false;
let entering = false;
let connectionLost = false;

const {openMode, entryForm, editHeroPacks} = createRoomForms({
  getView:() => currentView, isEntering:() => entering, enterRoom, action,
});
const copyInvite = createInviteDialog(() => session);

function showRules() {
  showGuide(modal, request, currentView?.mode || 'identity', 'rules');
}

function openCatalog() {
  showGuide(modal, request, currentView?.mode || 'identity');
}

async function enterRoom(button, path, data, requestId, nickname) {
  if (entering || session) return;
  entering = true;
  prepareMusic();
  prepareCardVoice();
  const controls = [...dialog.querySelectorAll('button,input,select')].map(control => [control, control.disabled]);
  for (const [control] of controls) control.disabled = true;
  const title = button.textContent;
  button.textContent = data.ai ? '正在开局…' : data.mode ? '正在开房…' : '正在入座…';
  const message = content.querySelector('.error');
  message.textContent = '';
  try {
    const result = await request(path, {data, requestId});
    session = {code:result.code, token:result.token};
    saveSession(session);
    if (nickname !== undefined) {
      saveNickname(nickname);
    }
    history.replaceState(null, '', location.pathname);
    dialog.close();
    draw(result.view);
  } catch (error) {
    if (!session) {
      setMusicActive(false);
      updateCardVoice(null);
    }
    message.textContent = error.message;
  } finally {
    entering = false;
    for (const [control, disabled] of controls) control.disabled = disabled;
    button.textContent = title;
  }
}

function lobby() {
  syncTurnClock(null,null);
  syncCardUseEffects($('#table'), null);
  setMusicActive(false);
  updateCardVoice(null);
  resetBattleVoice();
  document.body.classList.remove('in-battle');
  session = null;
  currentView = null;
  connectionLost = false;
  clearSession();
  history.replaceState(null, '', location.pathname);
  if (dialog.open) dialog.close();
  $('#table').replaceChildren();
  $('#table').hidden = true;
  $('#lobby').hidden = false;
  document.title = '三国杀 · 对战大厅';
}

function draw(view) {
  if (!session || view.code !== session.code || (currentView && currentView.revision > view.revision)) return;
  if (currentView?.revision === view.revision) {
    syncTurnClock($('#table .turn-clock-slot'),view.game,refresh);
    syncCardUseEffects($('#table'), view.status === 'closed' ? null : view.game);
    if (view.game && view.status !== 'closed') updateCardVoice(view.game);
    return;
  }
  const previous = currentView;
  currentView = view;
  if (view.status !== 'waiting' && dialog.open && content.querySelector('.room-pack-editor')) {
    dialog.close();
    if (view.status === 'playing') notify('牌局已开始，武将包已锁定。');
  }
  document.body.classList.toggle('in-battle', !!view.game && view.status !== 'closed');
  $('#lobby').hidden = true;
  $('#table').hidden = false;
  document.title = '三国杀 · 房间 ' + view.code;
  renderTable($('#table'), view, {action, leave:confirmLeave, back:lobby, copyInvite, settings:showSettings, rules:showRules, guide:openCatalog, packs:editHeroPacks}, previous);
  syncTurnClock($('#table .turn-clock-slot'),view.game,refresh);
  syncCardUseEffects($('#table'), view.status === 'closed' ? null : view.game);
  if (view.status !== 'waiting') {
    const game = view.status === 'closed' ? null : view.game;
    setMusicActive(!!game);
    updateCardVoice(game);
  }
  updateBattleVoice(view);
}

async function refresh() {
  if (!session || polling || currentView?.status === 'closed') return;
  const active = session;
  polling = true;
  try {
    const {view} = await request('/api/rooms/' + active.code, {token:active.token});
    if (active !== session) return;
    draw(view);
    if (startupInvite) {
      const code = startupInvite;
      startupInvite = '';
      history.replaceState(null, '', location.pathname);
      if (code !== active.code) {
        if (view.status === 'closed') { lobby(); entryForm({code}); }
        else confirmLeave(code);
      }
    }
    if (connectionLost) { connectionLost = false; notify('连接已恢复'); }
  } catch (error) {
    if (active !== session) return;
    if ([401,404].includes(error.status)) {
      const code = startupInvite;
      startupInvite = '';
      lobby();
      if (code) entryForm({code});
      notify('原房间已失效，请重新入座。');
    }
    else if (!connectionLost) { connectionLost = true; notify('与房主的连接中断，正在重连…', true); }
  } finally { polling = false; }
}

async function action(payload, nextRoom = '', reportError = notify) {
  if (!session || !currentView || posting) return false;
  const active = session;
  posting = true;
  try {
    const data = payload.type === 'leave' ? payload : {...payload, revision:currentView.revision};
    const {view} = await request('/api/rooms/' + active.code + '/action', {token:active.token, data, requestId:newRequestId()});
    if (active !== session) {
      // A poll may notice the departed guest before its successful POST returns.
      if (nextRoom && !session) entryForm({code:nextRoom});
      return true;
    }
    if (payload.type === 'leave') {
      lobby();
      if (nextRoom) entryForm({code:nextRoom});
    } else draw(view);
    return true;
  } catch (error) {
    reportError(error.message);
    await refresh();
    return false;
  } finally { posting = false; }
}

function confirmLeave(invitedRoom = '') {
  if (currentView?.status === 'closed') { lobby(); return; }
  const nextRoom = typeof invitedRoom === 'string' ? invitedRoom : '';
  const onlyVacate = currentView?.status === 'waiting' && currentView?.seat !== 0;
  const consequence = currentView.ai ? '离开后将结束当前 AI 对战。' : onlyVacate ? '你的座位将重新开放。' : '离开后房间将关闭。';
  const title = nextRoom ? '前往房间 ' + nextRoom + '？' : '离开牌桌？';
  const explanation = nextRoom ? '你当前在房间 ' + currentView.code + '。' + consequence
    : consequence + '刷新原标签页即可保留座位。';
  const leaveLabel = nextRoom ? '离开并前往' : currentView.ai ? '返回大厅' : '离开房间';
  modal('<h2 id="dialog-title">' + title + '</h2><p>' + explanation + '</p><div class="dialog-actions"><button type="button" class="cta secondary" data-dismiss>留在牌桌</button><button type="button" class="cta primary" id="confirm-leave">' + leaveLabel + '</button></div>');
  $('#confirm-leave').onclick = () => { dialog.close(); void action({type:'leave', onlyVacate}, nextRoom); };
}

for (const button of document.querySelectorAll('#lobby [data-mode]')) {
  button.onclick = () => openMode(button.dataset.mode);
}
$('#open-guide').onclick = openCatalog;
$('#open-join').onclick = () => entryForm();
bindDialog(() => entering);
window.addEventListener('online', refresh);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
if (session) {
  $('#lobby').hidden = true;
  $('#table').hidden = false;
  $('#table').textContent = '正在连接原来的牌桌…';
  refresh();
} else if (startupInvite) {
  entryForm({code:startupInvite});
  startupInvite = '';
}
setTimeout(function poll() {
  if (!document.hidden) refresh();
  const watchingAI = currentView?.ai && currentView.status === 'playing' && !currentView.game.options.length;
  setTimeout(poll, watchingAI && !document.hidden ? 350 : 850);
}, 850);
