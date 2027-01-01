import { cardVolume, prepareCardVoice, updateCardVoice } from './card-voice.js';
import { musicVolume, prepareMusic, setMusicActive } from './battle-music.js';
import { voiceVolume, resetBattleVoice, updateBattleVoice } from './hero-media.js';
import { renderTable } from './table.js';
import { modeNames } from './modes.js';
import { showGuide } from './guide.js';
import { syncTurnClock } from './turn-clock.js';
import { loadHeroPacks, heroPackPicker } from './hero-packs.js';
import { syncCardUseEffects } from './card-use-effects.js';

const $ = (selector) => document.querySelector(selector);
const dialog = $('#dialog');
const content = $('#dialog-content');
const sessionKey = 'sanguosha.room.v1';
const nicknameKey = 'sanguosha.name';
const invited = new URLSearchParams(location.search).get('room');
let startupInvite = /^\d{6}$/.test(invited || '') ? invited : '';
let session = readSession();
let currentView = null;
let polling = false;
let posting = false;
let entering = false;
let noticeTimer;
let availableUrls = [];
let connectionLost = false;

function readSession() {
  try {
    const value = JSON.parse(sessionStorage.getItem(sessionKey));
    return /^\d{6}$/.test(value?.code) && value.token ? value : null;
  } catch { return null; }
}

function safeName() {
  try { return localStorage.getItem(nicknameKey) || ''; } catch { return ''; }
}

function key() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
}

async function request(path, {data, token, requestId} = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (requestId) headers['Idempotency-Key'] = requestId;
  if (data) headers['Content-Type'] = 'application/json';
  const options = {method: data ? 'POST' : 'GET', headers, cache: 'no-store', body: data ? JSON.stringify(data) : undefined};
  const tries = requestId ? 2 : 1;
  for (let i = 0; i < tries; i++) {
    let response, result;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        response = await fetch(path, {...options, signal: controller.signal});
        result = await response.json();
      } finally { clearTimeout(timer); }
    } catch {
      if (i + 1 < tries) continue;
      throw new Error('暂时连不上房主的电脑，请检查 Wi-Fi 后重试。');
    }
    if (response.ok) return result;
    throw Object.assign(new Error(result.error || '操作未完成，请重试。'), {status:response.status});
  }
}

function notify(message, persist = false) {
  const node = $('#notice');
  clearTimeout(noticeTimer);
  node.textContent = message;
  node.hidden = false;
  if (!persist) noticeTimer = setTimeout(() => { node.hidden = true; }, 3600);
}

function modal(html) {
  content.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  return content;
}

function showRules() {
  showGuide(modal, request, currentView?.mode || 'identity', 'rules');
}

function showSettings() {
  const channels = [
    ['music', '背景音乐', musicVolume],
    ['sfx', '卡牌音效', cardVolume],
    ['voice', '武将语音', voiceVolume],
  ];
  // Keep the sliders outside the table so a room update cannot interrupt a drag.
  const panel = modal(`<h2 id="dialog-title">声音设置</h2>
    <div class="audio-settings">${channels.map(([id, name]) => `
      <div class="audio-row">
        <label for="volume-${id}"><svg aria-hidden="true"><use href="#i-${id}"/></svg>${name}</label>
        <input id="volume-${id}" type="range" min="0" max="100" step="1">
        <output for="volume-${id}"></output>
        <button type="button" role="switch" aria-label="${name}开关"></button>
      </div>`).join('')}</div>`);
  panel.querySelectorAll('.audio-row').forEach((row, index) => {
    const [, name, volume] = channels[index];
    const slider = row.querySelector('input');
    const value = row.querySelector('output');
    const toggle = row.querySelector('button');
    function paint() {
      const level = volume.level + '%';
      slider.value = volume.level;
      slider.setAttribute('aria-valuetext', level);
      slider.style.setProperty('--level', level);
      value.value = level;
      toggle.setAttribute('aria-checked', String(volume.level > 0));
      toggle.title = (volume.level ? '关闭' : '开启') + name;
    }
    slider.oninput = () => { volume.setLevel(slider.valueAsNumber); paint(); };
    // Portrait phones rotate the whole table. Native range controls still
    // expect a horizontal swipe in some browsers, so follow the rotated track.
    function dragRotated(event) {
      const rect = slider.getBoundingClientRect();
      if (rect.height <= rect.width || event.touches.length !== 1) return;
      event.preventDefault();
      const thumb = parseFloat(getComputedStyle(slider).getPropertyValue('--thumb-size'));
      const offset = event.touches[0].clientY - rect.top - thumb / 2;
      volume.setLevel(100 * offset / (rect.height - thumb));
      paint();
    }
    slider.addEventListener('touchstart', dragRotated, {passive:false});
    slider.addEventListener('touchmove', dragRotated, {passive:false});
    toggle.onclick = () => { volume.toggle(); paint(); };
    paint();
  });
}

function openCatalog() {
  showGuide(modal, request, currentView?.mode || 'identity');
}

const modes = {
  identity: {seats:[4,5,6,7,8], description:'4～8 人，主公先选将，其他身份保密。'},
  landlord: {seats:[3], description:'3 人叫分争当地主，两名农民联手对抗。'},
  duel: {seats:[2], description:'2 人对决，双方同时盲选武将。'},
};

function openMode(mode) {
  modal(`<h2 id="dialog-title">${modeNames[mode]}</h2>
    <p>${modes[mode].description}</p>
    <div class="dialog-actions">
      <button class="cta primary" type="button" id="host">创建房间</button>
      <button class="cta secondary" type="button" id="join">加入房间</button>
    </div>
    <button class="cta" type="button" id="play-ai"><svg aria-hidden="true"><use href="#i-swords"/></svg>AI 对战</button>`);
  $('#host').onclick = () => entryForm({hostMode:mode});
  $('#join').onclick = () => entryForm();
  $('#play-ai').onclick = () => entryForm({hostMode:mode, ai:true});
}

function mountHeroPacks(slot, options, ready) {
  slot.textContent = '正在读取武将包…';
  loadHeroPacks(request).then(catalog => {
    if (!slot.isConnected || !dialog.open) return;
    const picker = heroPackPicker(catalog, options);
    slot.replaceChildren(picker.node);
    ready(picker);
  }).catch(error => {
    if (!slot.isConnected || !dialog.open) return;
    const message = document.createElement('p');
    message.textContent = error.message;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'pack-shortcut';
    retry.textContent = '重新加载';
    retry.onclick = () => mountHeroPacks(slot, options, ready);
    slot.replaceChildren(message, retry);
  });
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
    try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); } catch {}
    if (nickname !== undefined) {
      try { localStorage.setItem(nicknameKey, nickname); } catch {}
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

function entryForm({hostMode, code = '', ai = false} = {}) {
  const mode = modes[hostMode];
  const joining = !mode;
  const title = joining ? '加入房间' : ai ? 'AI 对战' : '创建房间';
  let roomField = '';
  if (joining) {
    roomField = '<label>房间号<input name="code" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" placeholder="六位数字" required></label>';
  } else if (ai && mode.seats.length > 1) {
    const options = mode.seats.map(n => `<option value="${n}">${n} 人（${n-1} 名 AI）</option>`).join('');
    roomField = `<label>对局人数<select name="capacity">${options}</select></label>`;
  }
  const heading = joining ? title : modeNames[hostMode] + ' · ' + title;
  const hint = joining ? '连接房主所在的局域网，输入六位房间号入座。'
    : ai ? '你控制一个座位，其他座位由 AI 操作。'
    : mode.seats.length === 1 ? `${mode.seats[0]} 人入座后自动开始。`
    : '房间最多 8 人，至少 4 人入座后由房主开始。';
  modal(`<h2 id="dialog-title">${heading}</h2>${hint ? '<p>' + hint + '</p>' : ''}
    <form id="room-form">${roomField}
      <label>你的昵称<input name="nickname" maxlength="16" autocomplete="nickname" placeholder="选填，默认使用${joining ? '访客' : '房主'}"></label>
      ${joining ? '' : '<div class="hero-pack-slot"></div>'}
      <p class="error" role="alert"></p>
      <button class="cta ${joining ? 'secondary' : 'primary'}" type="submit" ${joining ? '' : 'disabled'}>${ai ? '开始对战' : title}</button>
    </form>`);
  const form = $('#room-form');
  form.elements.nickname.value = safeName();
  if (joining) form.elements.code.value = code;
  // On phones keep the optional nickname keyboard out of the way of the start button.
  if (!ai || !matchMedia('(pointer: coarse)').matches) {
    (joining && !code ? form.elements.code : form.elements.nickname).focus();
  }
  const submit = form.querySelector('[type=submit]');
  let picker;
  const capacity = () => Number(form.elements.capacity?.value || mode.seats[0]);
  if (!joining) {
    mountHeroPacks(form.querySelector('.hero-pack-slot'), {
      mode:hostMode, capacity:capacity(), onChange:state => {submit.disabled = !state.valid || entering;},
    }, value => {picker = value; picker.setCapacity(capacity());});
    if (form.elements.capacity) form.elements.capacity.onchange = () => picker?.setCapacity(capacity());
  }
  let lastIntent = '', requestId = '';
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!joining && !picker?.read().valid) return;
    const roomCode = joining ? form.elements.code.value.trim() : '';
    const nickname = form.elements.nickname.value.trim();
    const name = nickname || (joining ? '访客' : '房主');
    const path = joining ? '/api/rooms/' + roomCode + '/join' : '/api/rooms';
    const data = joining ? {name} : {name, mode:hostMode, heroPacks:picker.read().ids, ...(ai ? {ai,capacity:capacity()} : {})};
    const intent = path + JSON.stringify(data);
    if (lastIntent !== intent) { lastIntent = intent; requestId = key(); }
    return enterRoom(submit, path, data, requestId, nickname);
  };
}

function editHeroPacks() {
  if (currentView?.status !== 'waiting' || currentView.seat !== 0) return;
  const view = currentView;
  modal('<h2 id="dialog-title">选择武将包</h2><p>开局选将从所选包中抽取。开始前会按实际人数检查候选是否足够。</p><form class="room-pack-editor"><div class="hero-pack-slot"></div><p class="error" role="alert"></p><button type="button" class="pack-shortcut" data-reload hidden>载入最新设置</button><button class="cta primary" type="submit" disabled>保存设置</button></form>');
  const form = content.querySelector('form');
  const submit = form.querySelector('[type=submit]');
  const error = form.querySelector('.error');
  const reload = form.querySelector('[data-reload]');
  reload.onclick = editHeroPacks;
  let picker, saving = false, stale = false;
  mountHeroPacks(form.querySelector('.hero-pack-slot'), {
    selected:view.heroPacks, mode:view.mode, capacity:view.minPlayers, expanded:true,
    onChange:state => {submit.disabled = !state.valid || saving || stale;},
  }, value => {picker = value;});
  form.onsubmit = async event => {
    event.preventDefault();
    if (saving || !picker?.read().valid) return;
    if (JSON.stringify(currentView?.heroPacks) !== JSON.stringify(view.heroPacks)) {
      stale = true;
      submit.disabled = true;
      error.textContent = '另一页面已修改武将包，请载入最新设置后再选择。';
      reload.hidden = false;
      return;
    }
    saving = true;
    error.textContent = '';
    const controls = [...form.querySelectorAll('input,button')];
    controls.forEach(control => {control.disabled = true;});
    submit.textContent = '正在保存…';
    const saved = await action({type:'heroPacks', heroPacks:picker.read().ids}, '', message => {error.textContent = message;});
    saving = false;
    if (saved) {if (form.isConnected) dialog.close(); notify('武将包已更新');}
    else {
      controls.forEach(control => {control.disabled = false;});
      submit.disabled = !picker.read().valid;
      submit.textContent = '保存设置';
    }
  };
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
  try { sessionStorage.removeItem(sessionKey); } catch {}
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
    const {view} = await request('/api/rooms/' + active.code + '/action', {token:active.token, data, requestId:key()});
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

async function copyInvite() {
  if (!session) return;
  const local = ['localhost','127.0.0.1','[::1]','0.0.0.0'].includes(location.hostname);
  if (local && !availableUrls.length) {
    try { availableUrls = (await request('/api/info')).urls; } catch {}
  }
  if (local && !availableUrls.length) { notify('未找到局域网地址，请连接 Wi-Fi 后再试。'); return; }
  const origins = local ? availableUrls : [location.origin];
  const links = origins.map(origin => {
    const invite = new URL(origin);
    invite.searchParams.set('room', session.code);
    return invite.href;
  });
  if (links.length === 1 && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(links[0]);
      notify('邀请链接已复制，发给同一 Wi-Fi 下的好友即可。');
      return;
    } catch { /* 在局域网 HTTP 页面上可改用手动复制。 */ }
  }
  const picker = links.length > 1 ? '<label>房主的 Wi-Fi 地址<select id="invite-network"></select></label>' : '';
  modal('<h2 id="dialog-title">邀请好友</h2><p>将以下链接发给同一 Wi-Fi 下的好友。</p>' + picker +
    '<label>邀请链接<input id="invite-url" readonly></label><button class="cta secondary" type="button" id="copy-link">复制链接</button>');
  const input = $('#invite-url');
  input.value = links[0];
  if (links.length > 1) {
    const select = $('#invite-network');
    for (const link of links) select.add(new Option(new URL(link).host, link));
    select.onchange = () => { input.value = select.value; };
  }
  input.select();
  $('#copy-link').onclick = () => {
    input.select();
    if (document.execCommand('copy')) { dialog.close(); notify('邀请链接已复制'); }
    else notify('请长按或按 Ctrl+C 复制选中的链接。');
  };
}

for (const button of document.querySelectorAll('#lobby [data-mode]')) {
  button.onclick = () => openMode(button.dataset.mode);
}
$('#open-guide').onclick = openCatalog;
$('#open-join').onclick = () => entryForm();
$('#dialog-close').onclick = () => dialog.close();
dialog.addEventListener('cancel', event => { if (entering) event.preventDefault(); });
dialog.addEventListener('click', event => {
  if (entering) return;
  if (event.target === dialog || event.target.closest('[data-dismiss]')) dialog.close();
});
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
