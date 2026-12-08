import { loadSkin, previewLine, stopPreview } from './hero-media.js';
import { portraitImage, skinChoices } from './local-media.js';
import { skinPicker } from './skin-picker.js';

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
  caption.className = 'guide-hero-caption';
  const hp = hero.startHp < hero.hp ? '起始体力 ' + hero.startHp + ' / 上限 ' + hero.hp : hero.hp + ' 体力';
  const title = element('strong', hero.name);
  const stats = element('small', hero.kingdom + ' · ' + hp);
  caption.append(title, stats);
  entry.dataset.kingdom = hero.kingdom;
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
    const voices = element('section');
    voices.className = 'guide-voices';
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
      voices.setAttribute('aria-busy','true');
      async function showCredit(picture) {
        credit.replaceChildren();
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
        if (skinId !== 'classic' && !media.lines?.some(line => line.audio)) {
          voices.append(element('small','这款皮肤暂未收录可试听的配音。'));
        }
      } catch {
        if (request === selection) voices.append(element('small','皮肤资料暂时无法读取。'));
      } finally {
        if (request === selection) voices.removeAttribute('aria-busy');
      }
    }
    figure.append(skinPicker(skins,'classic',showSkin),frame,credit,source);
    const info = element('section');
    info.className = 'guide-hero-copy';
    const edition = element('div', hero.edition + ' · ' + hero.pack);
    edition.className = 'guide-edition';
    info.append(edition,element('h4','武将技能'));
    for (const text of hero.skills) {
      const line = element('p');
      line.className = 'guide-hero-skill';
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

function filterFields(filters) {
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
  const bar = element('div');
  bar.className = 'guide-result-bar';
  const count = element('span');
  count.setAttribute('role','status');
  const reset = element('button','重置筛选');
  reset.id = 'guide-reset';
  reset.type = 'button';
  bar.append(count,reset);
  filters.replaceChildren(fields,bar);
  return {search,series,pack,count,reset};
}

export function renderHeroes(filters,body,heroes) {
  const audio = guideAudio();
  const {search,series,pack,count,reset} = filterFields(filters);
  const results = element('div');
  results.className = 'guide-hero-results';
  const empty = element('p','没有找到符合条件的武将。');
  empty.className = 'guide-hero-empty';
  const packs = new Map();

  for (const hero of heroes) {
    if (!packs.has(hero.pack)) {
      const section = element('section');
      section.className = 'guide-pack';
      const heading = element('h3',hero.pack);
      const matchCount = element('small');
      heading.append(matchCount);
      const list = element('div');
      list.className = 'guide-hero-grid';
      section.append(heading,list);
      results.append(section);
      packs.set(hero.pack,{series:hero.series,section,matchCount,list,entries:[]});
    }
    const group = packs.get(hero.pack);
    const skillNames = hero.skills.map(text => text.split('：',1)[0]);
    const names = [hero.name,hero.portrait,...skillNames].map(name => name.toLowerCase());
    const row = heroEntry(hero,skillNames,audio);
    group.list.append(row);
    group.entries.push({names,row});
  }
  results.append(empty);
  body.replaceChildren(results);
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
        if (!row.hidden) matches++;
        else if (row.open) { audio.stop(row); row.open = false; }
      }
      group.section.hidden = matches === 0;
      group.matchCount.textContent = matches + ' 名';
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
  series.addEventListener('change',() => { updatePacks(); filter(); });
  pack.addEventListener('change',filter);
  search.addEventListener('input',filter);
  reset.addEventListener('click',() => {
    series.value = search.value = '';
    updatePacks();
    filter();
    search.focus();
  });
  filter();
  return () => audio.stop();
}
