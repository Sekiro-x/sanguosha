import { el, button, portrait, factions, healthMeter } from './battle-ui.js';
import { portraitImage, skinChoices } from './local-media.js';
import { skinPicker } from './skin-picker.js';

let draftState;

function healthLine(label) {
  const full = label.match(/^(\d+) 体力$/);
  const split = label.match(/^起始 (\d+) \/ 上限 (\d+)$/);
  if (!full && !split) return el('span','draft-stats',label);
  const current = Number((full || split)[1]);
  const stats = healthMeter(current,full ? current : Number(split[2]));
  stats.classList.add('draft-stats');
  return stats;
}

function describeHero(description,option) {
  const [name,,health] = option.label.split(' · ');
  const selectedName = el('div','draft-selected');
  selectedName.append(el('strong','',name));
  if (option.pack) selectedName.append(el('small','',option.pack));
  selectedName.append(el('small','',health));
  description.replaceChildren(selectedName);
  for (const text of [option.detail].flat().filter(Boolean).flatMap(detail=>detail.split('　'))) {
    const line = el('p');
    const split = text.indexOf('：');
    if (split === -1) line.textContent = text;
    else line.append(el('b','',text.slice(0,split)),el('span','',text.slice(split + 1)));
    description.append(line);
  }
  description.scrollTop = 0;
}

function appendCandidates(panel,view,send) {
  const {options,voiceGameId:gameId} = view.game;
  if (draftState?.gameId !== gameId || draftState?.seat !== view.seat) {
    draftState = {gameId,seat:view.seat,skins:new Map()};
  }
  const list = el('div','draft-list');
  list.dataset.count = options.length;
  const description = el('div','draft-description');
  description.setAttribute('aria-live','polite');
  description.tabIndex = 0;
  const picks = new Map();
  const actions = el('div','draft-actions');
  const appearance = el('div','draft-appearance');
  function select(option) {
    const hero = option.value;
    draftState.hero = hero;
    for (const [id,item] of picks) item.setAttribute('aria-pressed', String(id === hero));
    describeHero(description,option);
    appearance.replaceChildren(skinPicker(skinChoices(hero),draftState.skins.get(hero) || 'classic',skinId => {
      draftState.skins.set(hero,skinId);
      const item = picks.get(hero);
      const oldNotice = item.querySelector('.battle-portrait-note');
      const artNotice = el('small','battle-portrait-note');
      artNotice.id = oldNotice.id;
      oldNotice.replaceWith(artNotice);
      item.querySelector('.hero-likeness').replaceWith(portraitImage(hero,{skinId,noticeTarget:artNotice}));
    }));
  }
  for (const option of options) {
    const [name,kingdom,hp] = option.label.split(' · ');
    const item = button(null,'draft-choice ' + (factions[kingdom] || ''),()=>select(option),'hero-' + option.value);
    item.dataset.hero = option.value;
    item.setAttribute('aria-label',[option.label,option.pack].filter(Boolean).join(' · '));
    const artNotice = el('small','battle-portrait-note');
    artNotice.id = 'draft-portrait-note-' + picks.size;
    item.setAttribute('aria-describedby',artNotice.id);
    const face = portrait(option.value,draftState.skins.get(option.value),artNotice);
    const caption = el('span','draft-caption');
    caption.append(el('strong','draft-name',name),healthLine(hp));
    face.append(el('b','draft-faction',kingdom),caption);
    item.append(face,artNotice);
    picks.set(option.value,item);
    list.append(item);
  }
  select(options.find(option => option.value === draftState.hero) || options[0]);
  const confirm = button('选定武将','battle-btn primary-action',() => {
    const value = draftState.hero, skinId = draftState.skins.get(value);
    return send(skinId ? {type:'choose',value,skinId,gameId} : {type:'choose',value});
  },'confirm-hero');
  const detail = el('div','draft-detail');
  actions.append(appearance,confirm);
  detail.append(description,actions);
  panel.append(list,detail);
}

function draftPortrait(player,label,isLeader,inspect) {
  const card = button(null,isLeader ? 'draft-leader' : 'draft-own-hero',
    () => inspect('seat-' + player.seat),'draft-seat-' + player.seat);
  const artNotice = el('small','battle-portrait-note');
  const art = portraitImage(player.portrait,{skinId:player.skinId || 'classic',noticeTarget:artNotice});
  const text = el('span','draft-general-label');
  text.append(el('small','',label),el('strong','',player.hero));
  card.append(art,text,el('span','draft-general-more','查看技能'),artNotice);
  return card;
}

export function draftPanel(view,send,inspect) {
  const {game,mode,seat} = view;
  const draft = game.draft;
  const choosing = game.options.length > 0;
  const submitted = draft.submitted;
  const me = game.players[seat];
  const leader = Number.isInteger(draft.leader) ? game.players[draft.leader] : null;
  const leaderRole = mode === 'identity' ? '主公' : '地主';
  const panel = el('section','draft-panel' + (choosing ? '' : ' draft-waiting'));
  const heading = el('div','draft-heading');
  const title = choosing ? '选择出战武将' : submitted ? '已选定武将' : '等待' + leaderRole + '选将';
  heading.append(el('h2','',title),el('span','turn-clock-slot'));
  const context = el('div','draft-context');
  if (mode !== 'duel' && me.role) context.append(el('b','draft-identity','你的身份 · ' + me.role));
  let message;
  if (mode === 'duel') {
    message = submitted ? '等待对手确认后揭晓双方武将。' : '双方同时盲选，两人都确认后亮将。';
  } else if (draft.stage === 'leader') {
    message = choosing ? '你确认后，其他玩家将看到你的武将并开始选将。' : leaderRole + '确认武将后，你就可以选将。';
  } else if (submitted) {
    message = '还有 ' + draft.pendingSeats.length + ' 人正在选将。';
  } else {
    message = mode === 'landlord' ? '两名农民同时选将，两人都确认后亮将。' : '除主公外的玩家同时选将，全员确认后亮将。';
  }
  context.append(el('span','',message));
  heading.append(context);
  panel.append(heading);
  const revealed = leader?.hero && leader.portrait;
  if (choosing) {
    if (revealed) heading.append(draftPortrait(leader,'已公开的' + leaderRole,true,inspect));
    appendCandidates(panel,view,send);
  } else {
    const cards = el('div','draft-lineup');
    if (revealed) cards.append(draftPortrait(leader,'已公开的' + leaderRole,true,inspect));
    if (submitted && me.hero && me.portrait && me.seat !== leader?.seat) {
      cards.append(draftPortrait(me,'你的武将',false,inspect));
    }
    if (!submitted) {
      const back = el('div','draft-back');
      back.setAttribute('aria-hidden','true');
      back.append(el('span','','将'));
      cards.append(back);
    }
    panel.append(cards);
  }
  return panel;
}
