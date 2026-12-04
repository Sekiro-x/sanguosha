import {loadHeroMedia, previewLine, stopPreview} from './hero-media.js';
import {CARD_ART, cardArtKey} from './card-art.js';
import {cardImageUrl, portraitImage} from './local-media.js';

const modes = {identity:'身份场', landlord:'斗地主', duel:'1V1 面杀'};
const rules = {
  identity:'5 人或 8 人。主公亮明身份并先选将，其他玩家的身份保密。主忠消灭所有反贼和内奸获胜。主公阵亡时，若只剩内奸则内奸独胜，否则反贼阵营获胜。击败反贼摸三张；主公误杀忠臣，弃掉所有手牌和装备。',
  landlord:'3 人先叫分再选将。地主一人对抗两名农民，阵营共同胜负。地主体力上限加一，可用飞扬弃两张手牌清空判定区，跋扈在准备阶段生效，使本回合摸牌阶段多摸一张、出牌阶段可多用一张杀。',
  duel:'本桌采用单将面杀规则。两人各从三个候选武将中选一名。一号位忠臣先行，二号位反贼后行，击败对手即胜。本地采用四张起手、首个回合少摸一张。'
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

function appendVoices(parent,lines,audio,source) {
  if (!lines?.length) return;
  const heading = element('div');
  heading.className = 'guide-voice-heading';
  heading.append(element('h4','武将台词'));
  if (source) heading.append(sourceLink('台词出处 ↗',source));
  parent.append(heading);
  const status = element('div');
  status.setAttribute('role','status');
  status.className = 'guide-audio-status';
  const groups = new Map();
  for (const line of lines) {
    if (!line.text) continue;
    const name = line.skill || '台词';
    if (!groups.has(name)) {
      const list = element('ul');
      list.className = 'guide-lines';
      parent.append(element('h5',name),list);
      groups.set(name,list);
    }
    const list = groups.get(name);
    const row = element('li');
    row.append(element('span',line.text));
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
    if (line.audioSource) {
      const link = sourceLink('音源 ↗',line.audioSource);
      link.setAttribute('aria-label','打开「' + line.text + '」的原声文件');
      row.append(link);
    }
    list.append(row);
  }
  parent.append(status);
}

function heroEntry(hero,audio) {
  const entry = element('details');
  entry.className = 'guide-hero';
  entry.name = 'guide-selected-hero';
  const summary = element('summary');
  const thumb = portraitImage(hero.portrait,{lazy:true});
  const caption = element('span');
  const hp = hero.startHp < hero.hp ? '起始体力 ' + hero.startHp + ' / 上限 ' + hero.hp : hero.hp + ' 体力';
  caption.append(element('strong',hero.name),element('small',hero.kingdom + '势力 · ' + hp));
  summary.append(thumb,caption);
  entry.append(summary);

  let built = false;
  entry.addEventListener('toggle',async () => {
    if (!entry.open) { audio.stop(entry); return; }
    if (built) return;
    built = true;
    const detail = element('div');
    detail.className = 'guide-hero-detail';
    const figure = element('figure');
    const credit = element('figcaption');
    credit.hidden = true;
    const full = portraitImage(hero.portrait,{
      label:hero.name,
      onLoad:({url,wiki}) => {
        const enlarge = sourceLink('',url);
        enlarge.setAttribute('aria-label','在新窗口查看' + hero.name + '的原尺寸立绘');
        full.replaceWith(enlarge);
        enlarge.append(full);
        credit.hidden = !wiki;
      }
    });
    figure.append(full,credit);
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
    info.append(sources);
    detail.append(figure,info);
    entry.append(detail);
    try {
      const media = (await loadHeroMedia())[hero.portrait];
      if (!entry.isConnected || !media) return;
      if (media.art) {
        if (media.art.variant) credit.append(element('span',media.art.variant));
        if (media.art.artist) credit.append(element('span','画师 · ' + media.art.artist));
        if (media.art.filePage) credit.append(sourceLink('原图文件页 ↗',media.art.filePage));
      }
      appendVoices(info,media.lines,audio,media.source);
    } catch {
      info.append(element('small','立绘与台词资料暂时无法读取。'));
    }
  });
  return entry;
}

let lastPack = '';

export async function showGuide(modal, request, activeMode) {
  modal('<h2 id="dialog-title">游戏规则与图鉴</h2><div class="guide-filters"><label>查看<select id="guide-tab"><option value="rules">玩法规则</option><option value="deck">完整牌表</option><option value="heroes">武将图鉴</option></select></label><label>玩法<select id="guide-mode"><option value="identity">身份场</option><option value="landlord">斗地主</option><option value="duel">1V1 面杀</option></select></label><label hidden>武将包<select id="guide-pack"><option value="">全部武将包</option></select></label></div><div id="guide-body"></div><button class="cta secondary" type="button" data-dismiss>关闭</button>');
  const selector = document.querySelector('#guide-mode');
  const tab = document.querySelector('#guide-tab');
  const pack = document.querySelector('#guide-pack');
  const body = document.querySelector('#guide-body');
  const groups = new Map();
  const audio = guideAudio();
  body.closest('dialog')?.addEventListener('close',()=>audio.stop(),{once:true});
  selector.value = activeMode;
  function render() {
    audio.stop();
    body.replaceChildren();
    body.classList.toggle('guide-catalog',tab.value === 'heroes');
    const mode = selector.value;
    selector.parentElement.hidden = tab.value === 'heroes';
    pack.parentElement.hidden = tab.value !== 'heroes';
    if (tab.value === 'rules') {
      body.append(element('h3',modes[mode]),element('p',rules[mode]),element('p','每名角色起手四张。回合依次经过准备、判定、摸牌、出牌、弃牌和结束阶段；体力降到零或更低时，从当前回合角色开始依次求桃。'));
    } else if (!cached) {
      body.append(element('p','正在读入本地游戏资料…'));
    } else if (tab.value === 'deck') {
      const deck = cached.decks[mode];
      body.append(element('h3',modes[mode] + ' · ' + deck.total + ' 张'),element('p',mode==='duel' ? '本地双人牌表从军争牌堆中固定移除 51 张。' : '身份场与普通斗地主共用标准包 108 张（含 EX）和军争篇 52 张。'));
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
      if (!groups.size) {
        const series = new Map();
        for (const hero of cached.heroes) {
          if (!series.has(hero.series)) {
            const section = element('optgroup');
            section.label = hero.series;
            series.set(hero.series,section);
            pack.append(section);
          }
          if (!groups.has(hero.pack)) {
            groups.set(hero.pack,[]);
            series.get(hero.series).append(new Option(hero.pack,hero.pack));
          }
          groups.get(hero.pack).push(hero);
        }
        if (groups.has(lastPack)) pack.value = lastPack;
      }
      lastPack = pack.value;
      if (!pack.value) {
        body.append(element('h3','武将图鉴 · ' + cached.heroes.length + ' 名'),element('p','有界限突破版本的武将使用界版技能，其余使用经典版。'));
      }
      for (const [name,heroes] of groups) {
        if (pack.value && pack.value !== name) continue;
        const group = element('section');
        group.className = 'guide-pack';
        group.append(element(pack.value ? 'h3' : 'h4',name + ' · ' + heroes.length + ' 名'));
        for (const hero of heroes) group.append(heroEntry(hero,audio));
        body.append(group);
      }
    }
  }
  selector.onchange = tab.onchange = pack.onchange = render;
  render();
  if (!cached) {
    try {
      cached = await request('/api/guide');
      render();
    } catch (error) {
      if (tab.value !== 'rules') body.textContent = error.message;
      tab.onchange = () => { render(); if (!cached && tab.value!=='rules') body.textContent=error.message; };
    }
  }
}
