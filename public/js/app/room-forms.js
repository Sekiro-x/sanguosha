import { modeNames } from '../shared/modes.js';
import { loadHeroPacks, heroPackPicker } from '../shared/hero-packs.js';
import { $, dialog, content, modal, notify } from './dialogs.js';
import { request, newRequestId } from './network.js';
import { readNickname } from './storage.js';

const modes = {
  identity: {seats:[4,5,6,7,8], description:'4～8 人，主公先选将，其他身份保密。'},
  landlord: {seats:[3], description:'3 人叫分争当地主，两名农民联手对抗。'},
  duel: {seats:[2], description:'2 人对决，双方同时盲选武将。'},
};

export function createRoomForms({getView, isEntering, enterRoom, action}) {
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
    form.elements.nickname.value = readNickname();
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
        mode:hostMode, capacity:capacity(), onChange:state => {submit.disabled = !state.valid || isEntering();},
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
      if (lastIntent !== intent) { lastIntent = intent; requestId = newRequestId(); }
      return enterRoom(submit, path, data, requestId, nickname);
    };
  }

  function editHeroPacks() {
    if (getView()?.status !== 'waiting' || getView().seat !== 0) return;
    const view = getView();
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
      if (JSON.stringify(getView()?.heroPacks) !== JSON.stringify(view.heroPacks)) {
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
  return {openMode, entryForm, editHeroPacks};
}
