import { el, button } from './battle-ui.js';
import { cardImageUrl, portraitImage, skinChoices } from '../shared/local-media.js';
import { skinPicker } from '../shared/skin-picker.js';
import { cardArtKey } from '../shared/card-art.js';
import { suitMarks as suits, ranks, equipmentSlots } from '../shared/card-labels.js';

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

export function createInspector(view, send) {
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
