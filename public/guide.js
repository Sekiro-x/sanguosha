import {loadSkin, previewLine, stopPreview} from './hero-media.js';
import {CARD_ART, cardArtKey} from './card-art.js';
import {cardImageUrl, portraitImage, skinChoices} from './local-media.js';
import {skinPicker} from './skin-picker.js';

const modes = {identity:'身份场', landlord:'斗地主', duel:'1V1'};
const rules = {
  identity:'5 人或 8 人。主公亮明身份并先选将，其他玩家的身份保密。主忠消灭所有反贼和内奸获胜。主公阵亡时，若只剩内奸则内奸独胜，否则反贼阵营获胜。击败反贼摸三张；主公误杀忠臣，弃掉所有手牌和装备。',
  landlord:'3 人先叫分再选将。地主一人对抗两名农民，阵营共同胜负。地主体力上限加一，可用飞扬弃两张手牌清空判定区，跋扈在准备阶段生效，使本回合摸牌阶段多摸一张、出牌阶段可多用一张杀。',
  duel:'两名玩家各从三名候选武将中选择一名。一号位忠臣先行，二号位反贼后行，击败对手即胜。本地采用四张起手、首个回合少摸一张。'
};
const types = {basic:'基本牌',trick:'普通锦囊',delay:'延时锦囊',equip:'装备'};
const suits = {spade:'♠',heart:'♥',club:'♣',diamond:'♦'};
const ranks = {1:'A',11:'J',12:'Q',13:'K'};
let cached;
function element(tag, text) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  return n;
}

function sourceLink(label,url) {
  const link = element('a',label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function deckEntry(card) {
  const row = element('li');
  row.className = 'guide-deck-entry';
  const key = cardArtKey(card);
  const art = key && CARD_ART[key];
  const url = cardImageUrl(key);
  if (url) {
    const image = element('img');
    image.className = 'guide-deck-image';
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error',()=>image.remove(),{once:true});
    image.src = url;
    row.append(image);
  }
  const details = element('div');
  const name = element('strong',card.name);
  if (url && art?.source) {
    const link = sourceLink(card.name,art.source);
    link.setAttribute('aria-label','查看' + card.name + '的图片来源');
    name.replaceChildren(link);
  }
  const count = element('span',' ×' + card.faces.length);
  count.className = 'guide-deck-count';
  const faces = element('div');
  faces.className = 'guide-deck-faces';
  for (const face of card.faces) {
    const mark = element('span',(suits[face.suit] || '') + (ranks[face.rank] || face.rank));
    if (face.suit === 'heart' || face.suit === 'diamond') mark.className = 'red-suit';
    faces.append(mark,document.createTextNode(' '));
  }
  details.append(name,count,faces);
  row.append(details);
  return row;
}

function guideAudio() {
  let current;
  function reset(button) {
    button.textContent = '试听';
    button.setAttribute('aria-label','试听' + button.dataset.voiceLine);
    button.setAttribute('aria-pressed','false');
  }
  function stop(within) {
    if (!current || (within && !within.contains(current))) return;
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

function appendVoices(parent,lines,audio,skinId) {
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
    const classicVoice = skinId !== 'classic' && line.voiceSkinId === 'classic';
    row.append(element('span',title));
    if (line.audio) {
      const button = element('button','试听');
      button.className = 'guide-listen';
      button.type = 'button';
      button.dataset.voiceLine = name + '第' + (list.childElementCount + 1) + '句' + (classicVoice ? '（经典配音）' : '');
      button.setAttribute('aria-label','试听' + button.dataset.voiceLine);
      button.setAttribute('aria-pressed','false');
      button.addEventListener('click',()=>audio.play(line,button,status));
      row.append(button);
    }
    if (line.audioSource) {
      const link = sourceLink(classicVoice ? '经典配音 ↗' : '录音出处 ↗',line.audioSource);
      link.setAttribute('aria-label','查看「' + title + '」的' + (classicVoice ? '经典配音' : '录音') + '出处');
      row.append(link);
    } else if (classicVoice) row.append(element('small','经典配音'));
    list.append(row);
  }
  parent.append(status);
}

function heroEntry(hero,skillNames,audio) {
  const entry = element('details');
  entry.className = 'guide-hero';
  entry.name = 'guide-selected-hero';
  const summary = element('summary');
  let thumb = portraitImage(hero.portrait,{lazy:true});
  const caption = element('span');
  const hp = hero.startHp < hero.hp ? '起始体力 ' + hero.startHp + ' / 上限 ' + hero.hp : hero.hp + ' 体力';
  caption.append(element('strong',hero.name),element('small',hero.kingdom + '势力 · ' + hp));
  const skills = element('span',skillNames.join(' · '));
  skills.className = 'guide-skill-names';
  caption.append(skills);
  summary.append(thumb,caption);
  entry.append(summary);

  let built = false;
  entry.addEventListener('toggle',() => {
    if (!entry.open) { audio.stop(entry); return; }
    if (built) return;
    built = true;
    const detail = element('div');
    detail.className = 'guide-hero-detail';
    const figure = element('figure');
    const credit = element('figcaption');
    const source = element('div');
    source.className = 'guide-skin-source';
    const frame = element('div');
    frame.className = 'guide-skin-frame';
    const skins = skinChoices(hero.portrait);
    const voices = element('div');
    let selected;
    let selection = 0;
    async function showSkin(skinId) {
      if (selected === skinId) return;
      const request = ++selection;
      const skin = skins.find(item => item.id === skinId);
      if (selected !== undefined) {
        const nextThumb = portraitImage(hero.portrait,{skinId,lazy:true});
        thumb.replaceWith(nextThumb);
        thumb = nextThumb;
      }
      selected = skinId;
      audio.stop(entry);
      credit.replaceChildren();
      credit.hidden = true;
      source.replaceChildren();
      voices.replaceChildren();
      const details = loadSkin(hero.portrait,skinId);
      async function showCredit(picture) {
        credit.hidden = false;
        if (!picture.wiki) {
          credit.textContent = '本地备用肖像';
          return;
        }
        if (picture.skinId !== skinId) credit.append(element('span','经典形象立绘'));
        try {
          let media = await details.catch(() => null);
          if ((media?.art?.skinId ?? media?.id) !== picture.skinId) {
            media = await loadSkin(hero.portrait,picture.skinId);
          }
          if (request !== selection || !media?.art) return;
          const art = media.art;
          if (art.variant) credit.append(element('span',art.variant));
          if (art.artist) credit.append(element('span','画师 · ' + art.artist));
          if (art.filePage || art.url) credit.append(sourceLink('画作出处 ↗',art.filePage || art.url));
        } catch { /* A loaded portrait can still be enlarged when credits are unavailable. */ }
      }
      const full = portraitImage(hero.portrait,{
        skinId, label:hero.name + ' · ' + skin.name,
        onLoad:picture => {
          if (request !== selection) return;
          const enlarge = sourceLink('',picture.url);
          enlarge.setAttribute('aria-label','在新窗口查看' + hero.name + '的原尺寸立绘');
          enlarge.append(full);
          frame.replaceChildren(enlarge);
          void showCredit(picture);
        },
        onUnavailable:() => {
          if (request !== selection) return;
          credit.hidden = false;
          credit.textContent = '武将名印';
        }
      });
      frame.replaceChildren(full);
      try {
        const media = await details;
        if (request !== selection || media?.id !== skinId) return;
        if (media.source) source.append(sourceLink('皮肤资料 ↗',media.source));
        if (media.officialSource) source.append(sourceLink('游卡图鉴 ↗',media.officialSource));
        if (media.editionNote) source.append(element('small',media.editionNote));
        appendVoices(voices,media.lines,audio,skinId);
        if (skinId !== 'classic' && !media.lines.some(line => line.audio)) {
          voices.append(element('small','这款皮肤暂未收录可试听的配音。'));
        }
      } catch {
        if (request === selection) voices.append(element('small','皮肤资料暂时无法读取。'));
      }
    }
    figure.append(skinPicker(skins,'classic',showSkin),frame,source,credit);
    const info = element('section');
    info.className = 'guide-hero-copy';
    info.append(element('div',hero.edition + ' · ' + hero.pack),element('h4','武将技能'));
    for (const text of hero.skills) {
      const line = element('p');
      const split = text.indexOf('：');
      if (split >= 0) line.append(element('b',text.slice(0,split + 1)),document.createTextNode(text.slice(split + 1)));
      else line.textContent = text;
      info.append(line);
    }
    const sources = element('div');
    sources.className = 'guide-sources';
    sources.append(sourceLink('BWIKI 武将页 ↗',hero.source));
    if (hero.skillPage) sources.append(sourceLink(hero.skillPage + '技能页 ↗','https://wiki.biligame.com/sgs/' + encodeURIComponent(hero.skillPage) + '/' + encodeURIComponent(hero.name)));
    info.append(sources,voices);
    detail.append(figure,info);
    entry.append(detail);
    void showSkin('classic');
  });
  return entry;
}

let lastSeries = '';
let lastPack = '';

function createHeroCatalog(filters, body, heroes, audio) {
  const series = filters.querySelector('#guide-series');
  const pack = filters.querySelector('#guide-pack');
  const search = filters.querySelector('#guide-search');
  const reset = filters.querySelector('#guide-reset');
  const count = filters.querySelector('[role="status"]');
  const results = element('div');
  const empty = element('p','没有找到符合条件的武将。');
  const packs = new Map();

  for (const hero of heroes) {
    if (!packs.has(hero.pack)) {
      const section = element('section');
      section.className = 'guide-pack';
      const heading = element('h3');
      section.append(heading);
      results.append(section);
      packs.set(hero.pack,{series:hero.series, section, heading, entries:[]});
    }
    const group = packs.get(hero.pack);
    const skillNames = hero.skills.map(text => text.split('：',1)[0]);
    const names = [hero.name, hero.portrait, ...skillNames].map(name => name.toLowerCase());
    const row = heroEntry(hero,skillNames,audio);
    group.section.append(row);
    group.entries.push({names,row});
  }
  results.append(empty);
  for (const name of new Set(heroes.map(hero => hero.series))) series.add(new Option(name,name));
  series.value = lastSeries;

  function updatePacks() {
    pack.replaceChildren(new Option('全部扩展包',''));
    pack.disabled = !series.value;
    for (const [name,group] of packs) {
      if (group.series === series.value) {
        const label = name.startsWith(group.series + '-') ? name.slice(group.series.length + 1) : name;
        pack.add(new Option(label,name));
      }
    }
  }

  function filter() {
    const query = search.value.trim().toLowerCase();
    let total = 0;
    for (const [name,group] of packs) {
      const inPack = (!series.value || group.series === series.value) && (!pack.value || pack.value === name);
      let matches = 0;
      for (const {names,row} of group.entries) {
        row.hidden = !inPack || !names.some(value => value.includes(query));
        if (row.hidden && row.open) { audio.stop(row); row.open = false; }
        if (!row.hidden) matches++;
      }
      group.section.hidden = matches === 0;
      group.heading.textContent = name + ' · ' + matches + ' 名';
      total += matches;
    }
    count.textContent = '共 ' + total + ' 名武将';
    empty.hidden = total > 0;
    reset.disabled = !series.value && !search.value;
    lastSeries = series.value;
    lastPack = pack.value;
    body.scrollTop = 0;
  }

  updatePacks();
  if (packs.get(lastPack)?.series === series.value) pack.value = lastPack;
  series.onchange = () => { updatePacks(); filter(); };
  pack.onchange = search.oninput = filter;
  reset.onclick = () => {
    series.value = search.value = '';
    updatePacks();
    filter();
    search.focus();
  };
  filter();
  return results;
}

export async function showGuide(modal, request, activeMode, initialTab = 'rules') {
  const heroesOnly = initialTab === 'heroes';
  modal(`<h2 id="dialog-title">${heroesOnly ? '武将' : '游戏规则与图鉴'}</h2>
    <div class="guide-filters" ${heroesOnly ? 'hidden' : ''}>
      <label>查看<select id="guide-tab"><option value="rules">玩法规则</option><option value="deck">完整牌表</option><option value="heroes">武将图鉴</option></select></label>
      <label>玩法<select id="guide-mode"></select></label>
    </div>
    <div id="guide-hero-filters" hidden>
      <div class="guide-hero-fields">
        <label>系列<select id="guide-series"><option value="">全部系列</option></select></label>
        <label>扩展包<select id="guide-pack"></select></label>
        <label>搜索<input type="search" id="guide-search" placeholder="武将名或技能名" autocomplete="off"></label>
      </div>
      <div class="guide-result-bar"><span role="status"></span><button type="button" id="guide-reset">重置筛选</button></div>
    </div>
    <div id="guide-body"></div><button class="cta secondary" type="button" data-dismiss>关闭</button>`);
  const selector = document.querySelector('#guide-mode');
  const tab = document.querySelector('#guide-tab');
  const filters = document.querySelector('#guide-hero-filters');
  const body = document.querySelector('#guide-body');
  const audio = guideAudio();
  let catalog, loadError;
  body.closest('dialog').addEventListener('close',()=>audio.stop(),{once:true});
  for (const [id,name] of Object.entries(modes)) selector.add(new Option(name,id));
  selector.value = activeMode;
  tab.value = initialTab;
  function render() {
    audio.stop();
    body.replaceChildren();
    body.scrollTop = 0;
    const showHeroes = tab.value === 'heroes';
    body.classList.toggle('guide-catalog',showHeroes);
    const mode = selector.value;
    selector.parentElement.hidden = showHeroes;
    filters.hidden = !showHeroes || !cached;
    if (tab.value === 'rules') {
      body.append(element('h3',modes[mode]),element('p',rules[mode]),element('p','每名角色起手四张。回合依次经过准备、判定、摸牌、出牌、弃牌和结束阶段；体力降到零或更低时，从当前回合角色开始依次求桃。'));
    } else if (!cached) {
      body.append(element('p',loadError || '正在读入本地游戏资料…'));
    } else if (tab.value === 'deck') {
      const deck = cached.decks[mode];
      body.append(element('h3',modes[mode] + ' · ' + deck.total + ' 张'),element('p',mode==='duel' ? '1V1 牌表从军争牌堆中固定移除 51 张。' : '身份场与斗地主共用标准包 108 张（含 EX）和军争篇 52 张。'));
      for (const [key,name] of Object.entries(types)) {
        const cards = deck.cards.filter(c => c.type === key);
        if (!cards.length) continue;
        const section = element('details');
        section.append(element('summary',name + ' · ' + cards.reduce((n,c)=>n+c.faces.length,0) + ' 张'));
        const list = element('ul');
        list.className = 'guide-deck-list';
        for (const card of cards) list.append(deckEntry(card));
        section.append(list);
        body.append(section);
      }
    } else {
      catalog ??= createHeroCatalog(filters,body,cached.heroes,audio);
      body.append(catalog);
    }
  }
  selector.onchange = tab.onchange = render;
  render();
  if (!cached) {
    try {
      cached = await request('/api/guide');
    } catch (error) {
      loadError = error.message;
    }
    if (body.isConnected) render();
  }
}
