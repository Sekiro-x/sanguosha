import { el, button, portrait, factions, healthMeter, heroBanner } from './battle-ui.js';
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

// Each card and its larger preview use the same skin, banner and base health.
function showCard(card, option, skinId, noticeId) {
  const [name, kingdom, hp] = option.label.split(' · ');
  const notice = el('small','battle-portrait-note');
  notice.id = noticeId;
  card.setAttribute('aria-describedby', noticeId);
  const face = portrait(option.value, skinId, notice);
  face.classList.add(factions[kingdom] || 'neutral');
  face.append(heroBanner(name, kingdom), healthLine(hp));
  card.replaceChildren(face, notice);
}

function appendCandidates(panel, view, send) {
  const {options, voiceGameId:gameId, players} = view.game;
  if (draftState?.gameId !== gameId || draftState?.seat !== view.seat) {
    draftState = {gameId, seat:view.seat, skins:new Map()};
  }
  const section = el('section','draft-selection');
  const heading = el('div','draft-heading');
  heading.append(el('h2','','选择武将'));
  const list = el('div','draft-list');
  list.dataset.count = options.length;
  const description = el('div','draft-description');
  description.setAttribute('aria-live','polite');
  description.tabIndex = 0;
  const picks = new Map();
  const actions = el('div','draft-actions');
  const preview = el('div','draft-preview');
  preview.setAttribute('aria-hidden','true');
  const appearance = el('div','draft-appearance');
  function select(option) {
    const hero = option.value;
    draftState.hero = hero;
    for (const [id,item] of picks) item.setAttribute('aria-pressed', String(id === hero));
    describeHero(description,option);
    const current = draftState.skins.get(hero) || 'classic';
    showCard(preview, option, current, 'draft-preview-note');
    appearance.replaceChildren(skinPicker(skinChoices(hero), current, skinId => {
      draftState.skins.set(hero,skinId);
      const item = picks.get(hero);
      showCard(item, option, skinId, item.getAttribute('aria-describedby'));
      showCard(preview, option, skinId, 'draft-preview-note');
    }));
  }
  for (const option of options) {
    const item = button(null,'draft-choice',()=>select(option),'hero-' + option.value);
    item.dataset.hero = option.value;
    item.setAttribute('aria-label',[option.label,option.pack].filter(Boolean).join(' · '));
    showCard(item, option, draftState.skins.get(option.value), 'draft-portrait-note-' + picks.size);
    picks.set(option.value,item);
    list.append(item);
  }
  select(options.find(option => option.value === draftState.hero) || options[0]);
  const confirm = button('选定武将','battle-btn primary-action',() => {
    const value = draftState.hero, skinId = draftState.skins.get(value);
    return send(skinId ? {type:'choose',value,skinId,gameId} : {type:'choose',value});
  },'confirm-hero');
  const seat = el('div','draft-seat');
  seat.append(el('b','',players[view.seat].position + '号位'), el('span','',view.names[view.seat]));
  section.append(heading,list,description);
  actions.append(seat,preview,appearance,confirm);
  panel.append(section,actions);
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

const goals = {
  主公: '消灭所有反贼和内奸',
  忠臣: '保护主公，消灭所有反贼和内奸',
  反贼: '合力击败主公，防止内奸独胜',
  内奸: '除掉其他人，最后与主公单挑获胜',
  地主: '击败两名农民',
  农民: '与队友合力击败地主'
};

function rolePanel(view, leader, inspect) {
  const {mode,game,seat} = view;
  const me = game.players[seat];
  const duel = mode === 'duel';
  const role = duel ? (me.position === 1 ? '先手' : '后手') : me.role;
  const side = el('aside','draft-context');
  side.dataset.role = role;
  const identity = el('div','draft-identity');
  identity.append(el('span','',duel ? '出牌顺序' : '本局身份'), el('strong','',role));
  const goal = el('div','draft-goal');
  goal.append(el('b','','胜利条件'), el('p','',duel ? '击败对手' : goals[role]));
  side.append(identity, goal);
  if (leader?.hero && leader.portrait) {
    side.append(draftPortrait(leader, '已公开的' + leader.role, true, inspect));
  } else {
    const hint = el('p','draft-hint',duel ? '双方同时盲选，确认后一起亮将。' : '你先选将，确认后立即亮将。');
    hint.append(el('span','',duel ? '先手首回合少摸一张牌。' : '开局体力和上限各加一。'));
    side.append(hint);
  }
  return side;
}

export function draftPanel(view,send,inspect) {
  const {game,mode,seat} = view;
  const {draft} = game;
  const choosing = game.options.length > 0;
  const me = game.players[seat];
  const leader = Number.isInteger(draft.leader) ? game.players[draft.leader] : null;
  const panel = el('section','draft-panel' + (choosing ? '' : ' draft-waiting'));
  panel.append(el('div','turn-clock-slot'));
  if (choosing) {
    panel.append(rolePanel(view,leader,inspect));
    appendCandidates(panel,view,send);
    return panel;
  }
  const heading = el('div','draft-heading');
  const role = mode === 'identity' ? '主公' : '地主';
  heading.append(el('h2','',draft.submitted ? '已选定武将' : '等待' + role + '选将'));
  const cards = el('div','draft-lineup');
  if (leader?.hero && leader.portrait) cards.append(draftPortrait(leader,'已公开的' + role,true,inspect));
  if (draft.submitted && me.hero && me.portrait && me.seat !== leader?.seat) {
    cards.append(draftPortrait(me,'你的武将',false,inspect));
  }
  if (!draft.submitted) {
    const back = el('div','draft-back');
    back.setAttribute('aria-hidden','true');
    back.append(el('span','','将'));
    cards.append(back);
  }
  const status = el('p','draft-status');
  if (mode === 'duel') status.textContent = '等待对手确认后揭晓双方武将。';
  else {
    status.append(el('b','','你的身份 · ' + me.role),
      draft.submitted ? '还有 ' + draft.pendingSeats.length + ' 人正在选将。' : role + '亮将后，你就可以选将。');
  }
  panel.append(heading,cards,status);
  return panel;
}
