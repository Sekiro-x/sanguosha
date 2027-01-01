import { healthMeter } from '../battle/battle-ui.js';
import { loadSkin, previewLine, stopPreview } from '../audio/hero-media.js';
import { galleryClassicId, portraitImage, skinChoices } from '../shared/local-media.js';
import { skinPicker } from '../shared/skin-picker.js';

function element(tag, text) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  return n;
}

function guideAudio() {
  let current;
  function reset(button) {
    button.textContent = '试听';
    button.setAttribute('aria-label','试听' + button.dataset.voiceLine);
    button.setAttribute('aria-pressed','false');
  }
  function stop() {
    if (!current) return;
    const previous = current;
    current = null;
    reset(previous);
    stopPreview();
  }
  function play(line,button,status) {
    const same = button === current;
    stop();
    status.textContent = '';
    if (same) return;
    current = button;
    button.textContent = '停止';
    button.setAttribute('aria-label','停止试听' + button.dataset.voiceLine);
    button.setAttribute('aria-pressed','true');
    function finish(result) {
      if (current !== button) return;
      current = null;
      reset(button);
      if (result === 'error') status.textContent = '这句台词未能播放，可再次试听。';
    }
    try { previewLine(line,finish); }
    catch { finish('error'); }
  }
  return {stop,play};
}

function appendVoices(parent,lines,audio) {
  if (!lines?.some(line => line.text || line.audio)) return;
  const heading = element('div');
  heading.className = 'guide-voice-heading';
  heading.append(element('h4','武将台词'));
  parent.append(heading);
  const status = element('div');
  status.setAttribute('role','status');
  status.className = 'guide-audio-status';
  const groups = new Map();
  for (const line of lines) {
    if (!line.text && !line.audio) continue;
    const name = line.skill || '台词';
    if (!groups.has(name)) {
      const list = element('ul');
      list.className = 'guide-lines';
      parent.append(element('h5',name),list);
      groups.set(name,list);
    }
    const list = groups.get(name);
    const row = element('li');
    const title = line.text || '第' + (list.childElementCount + 1) + '段录音';
    row.append(element('span',title));
    if (line.audio) {
      const button = element('button','试听');
      button.className = 'guide-listen';
      button.type = 'button';
      button.dataset.voiceLine = name + '第' + (list.childElementCount + 1) + '句';
      button.setAttribute('aria-label','试听' + button.dataset.voiceLine);
      button.setAttribute('aria-pressed','false');
      button.addEventListener('click',()=>audio.play(line,button,status));
      row.append(button);
    }
    list.append(row);
  }
  parent.append(status);
}

function skinSwitcher(skins,initialSkin,onChange) {
  const picker = skinPicker(skins,initialSkin,onChange);
  const select = picker.querySelector('select');
  if (!select) return picker;
  const controls = element('div');
  controls.className = 'guide-skin-switch';
  for (const offset of [-1,1]) {
    const button = element('button',offset < 0 ? '‹' : '›');
    button.type = 'button';
    button.setAttribute('aria-label',offset < 0 ? '上一款皮肤' : '下一款皮肤');
    button.onclick = () => {
      select.selectedIndex = (select.selectedIndex + offset + skins.length) % skins.length;
      onChange(select.value);
    };
    controls.append(button);
  }
  controls.firstChild.after(picker);
  return controls;
}

function heroStats(hero) {
  const stats = element('div');
  stats.className = 'guide-hero-stats';
  const kingdom = element('span',hero.kingdom);
  kingdom.className = 'guide-kingdom';
  kingdom.dataset.kingdom = hero.kingdom;
  kingdom.title = hero.kingdom + '势力';
  const heading = element('div');
  const edition = element('div',hero.edition + ' · ' + hero.pack);
  edition.className = 'guide-edition';
  const hp = element('div');
  hp.className = 'guide-hp';
  hp.append(healthMeter(hero.startHp,hero.hp),hero.startHp < hero.hp ? '起始体力 ' + hero.startHp + ' / 上限 ' + hero.hp : hero.hp + ' 体力');
  heading.append(edition,hp);
  stats.append(kingdom,heading);
  return stats;
}

export function renderHeroDetail(body,hero) {
  const audio = guideAudio();
  const detail = element('div');
  detail.className = 'guide-hero-detail';
  const figure = element('figure');
  const frame = element('div');
  frame.className = 'guide-skin-frame';
  const skins = skinChoices(hero.portrait);
  const editionNote = element('p');
  editionNote.className = 'guide-edition';
  editionNote.hidden = true;
  const voices = element('section');
  voices.className = 'guide-voices';
  const initialSkin = galleryClassicId(hero.portrait);
  let selected;
  let selection = 0;
  async function showSkin(skinId) {
    if (selected === skinId) return;
    const request = ++selection;
    const skin = skins.find(item => item.id === skinId);
    selected = skinId;
    audio.stop();
    editionNote.hidden = true;
    voices.replaceChildren();
    voices.setAttribute('aria-busy','true');
    frame.replaceChildren(portraitImage(hero.portrait,{skinId,label:hero.name + ' · ' + skin.name}));
    try {
      const media = await loadSkin(hero.portrait,skinId);
      if (request !== selection || media?.id !== skinId) return;
      const notes = [media.art?.original && '本项目原创立绘。',media.editionNote].filter(Boolean);
      if (notes.length) {
        editionNote.textContent = notes.join('');
        editionNote.hidden = false;
      }
      appendVoices(voices,media.lines,audio);
      if (!media.lines?.some(line => line.audio)) {
        voices.append(element('small','这款皮肤暂未收录可试听的配音。'));
      }
    } catch {
      if (request === selection) voices.append(element('small','台词暂时无法读取。'));
    } finally {
      if (request === selection) voices.removeAttribute('aria-busy');
    }
  }
  figure.append(skinSwitcher(skins,initialSkin,showSkin),frame);
  const info = element('section');
  info.className = 'guide-hero-copy';
  info.append(heroStats(hero),editionNote,element('h4','武将技能'));
  for (const text of hero.skills) {
    const line = element('p');
    line.className = 'guide-hero-skill';
    const split = text.indexOf('：');
    if (split >= 0) line.append(element('b',text.slice(0,split + 1)),document.createTextNode(text.slice(split + 1)));
    else line.textContent = text;
    info.append(line);
  }
  info.append(voices);
  detail.append(figure,info);
  body.replaceChildren(detail);
  void showSkin(initialSkin);
  return () => {
    selection++;
    audio.stop();
  };
}

let lastSeries = '';
let lastPack = '';

function heroAvatar(hero) {
  const frame = element('span');
  frame.className = 'guide-avatar';
  frame.setAttribute('aria-hidden','true');
  function fallback() {
    frame.replaceChildren(portraitImage(hero.portrait,{lazy:true}));
  }
  if (hero.avatar) {
    const img = element('img');
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.onerror = fallback;
    img.src = hero.avatar;
    frame.append(img);
  } else fallback();
  return frame;
}

function filterFields(filters, availableKingdoms) {
  const fields = element('div');
  fields.className = 'guide-hero-fields';
  const search = element('input');
  search.id = 'guide-search';
  search.type = 'search';
  search.autocomplete = 'off';
  search.placeholder = '武将名或技能名';
  const series = element('select');
  series.id = 'guide-series';
  series.add(new Option('全部系列',''));
  const pack = element('select');
  pack.id = 'guide-pack';
  for (const [name, control] of [['搜索',search],['系列',series],['扩展包',pack]]) {
    const label = element('label',name);
    label.append(control);
    fields.append(label);
  }
  const kingdoms = element('div');
  kingdoms.className = 'guide-kingdoms';
  kingdoms.setAttribute('role','group');
  kingdoms.setAttribute('aria-label','按势力筛选');
  for (const id of ['',...['魏','蜀','吴','群','晋','神','冥'].filter(k=>availableKingdoms.has(k))]) {
    const option = element('button',id || '全部');
    option.type = 'button';
    option.dataset.kingdom = id;
    kingdoms.append(option);
  }
  const bar = element('div');
  bar.className = 'guide-result-bar';
  const count = element('span');
  count.setAttribute('role','status');
  const reset = element('button','重置筛选');
  reset.id = 'guide-reset';
  reset.type = 'button';
  bar.append(kingdoms,count,reset);
  filters.replaceChildren(fields,bar);
  return {search,series,pack,kingdoms,count,reset};
}

export function renderHeroes(filters,body,heroes,openHero) {
  const {search,series,pack,kingdoms,count,reset} = filterFields(filters,new Set(heroes.map(h=>h.kingdom)));
  let kingdom = '';
  const grid = element('div');
  grid.className = 'guide-hero-grid';
  const empty = element('p','没有找到符合条件的武将。');
  empty.className = 'guide-hero-empty';
  const packs = new Map();
  const entries = heroes.map(hero => {
    packs.set(hero.pack,hero.series);
    const button = element('button');
    button.type = 'button';
    button.className = 'guide-hero';
    const name = element('span',hero.name);
    name.className = 'guide-hero-name';
    button.append(heroAvatar(hero),name);
    button.onclick = () => openHero(hero,button);
    grid.append(button);
    const skillNames = hero.skills.map(text => text.split('：',1)[0]);
    const names = [hero.name,hero.portrait,...skillNames].map(value => value.toLowerCase());
    return {hero,button,names};
  });
  body.replaceChildren(grid,empty);
  for (const name of new Set(packs.values())) series.add(new Option(name,name));
  series.value = lastSeries;

  function updatePacks() {
    pack.replaceChildren(new Option('全部扩展包',''));
    pack.disabled = !series.value;
    for (const [name,packSeries] of packs) {
      if (packSeries === series.value) {
        const separator = name.indexOf('-');
        const label = separator >= 0 ? name.slice(separator + 1) : name;
        pack.add(new Option(label,name));
      }
    }
  }

  function filter() {
    const query = search.value.trim().toLowerCase();
    let total = 0;
    for (const {hero,button,names} of entries) {
      const inPack = (!series.value || hero.series === series.value) && (!pack.value || hero.pack === pack.value);
      button.hidden = !inPack || (kingdom && hero.kingdom !== kingdom) || !names.some(value => value.includes(query));
      if (!button.hidden) total++;
    }
    count.textContent = '共 ' + total + ' 名武将';
    empty.hidden = total > 0;
    reset.disabled = !series.value && !search.value && !kingdom;
    for (const option of kingdoms.children) {
      option.setAttribute('aria-pressed',String(option.dataset.kingdom === kingdom));
    }
    lastSeries = series.value;
    lastPack = pack.value;
    body.scrollTop = 0;
  }

  updatePacks();
  if (packs.get(lastPack) === series.value) pack.value = lastPack;
  series.addEventListener('change',() => { updatePacks(); filter(); });
  pack.addEventListener('change',filter);
  search.addEventListener('input',filter);
  for (const option of kingdoms.children) {
    option.onclick = () => {
      kingdom = option.dataset.kingdom;
      filter();
    };
  }
  reset.addEventListener('click',() => {
    series.value = search.value = kingdom = '';
    updatePacks();
    filter();
    search.focus();
  });
  filter();
}
