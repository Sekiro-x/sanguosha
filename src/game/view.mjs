import { rulesets } from '../../wujiang/packs.mjs';
import { HEROES, generalName, currentSkills, skillAvailableForRole } from '../../wujiang/index.mjs';
import { sessions, seatPosition } from './state.mjs';
import { makeContext } from './context.mjs';
import { visibleCard, visibleEquipment } from './card-labels.mjs';
import { pendingHeroSeats, pendingDecisionSeats, optionsForSeat } from './prompts.mjs';

function publicGeneralState(g,player,viewer) {
  const marks = [], piles = [];
  const flags = player.marks || {};
  for (const [id,label] of [['nightmare','梦魇'],['kuangbao','暴怒'],['ren','忍']]) {
    if (flags[id]) marks.push(label+' × '+flags[id]);
  }
  for (const [id,label] of [['chanyuan','缠怨'],['hunzi','魂姿'],['zhiji','志继'],['zaoxian','凿险'],['ruoyu','若愚'],['baiyin','拜印'],['qinxue','勤学']]) {
    if (flags[id]) marks.push(id==='chanyuan'?label:label+'已觉醒');
  }
  for (const [id,label] of [['niepan','涅槃'],['yeyan','业炎'],['luanwu','乱武'],['qimouUsed','奇谋'],['fenwei','奋威'],['tishen','替身']]) {
    if (flags[id]) marks.push(label+'已发动');
  }
  for (const [key,label] of [['dawu','大雾'],['kuangfeng','狂风']]) {
    if (g.players.some(p=>p.marks?.[key]?.includes(player.seat))) marks.push(label);
  }
  if (flags.duanchang) marks.push('断肠');
  if (flags.jieNonLockedBan) marks.push('本回合非锁定技失效');
  if (flags.jieHandBan) marks.push('本回合不能使用或打出手牌');
  if (player.jieLuoyiBuff) marks.push('裸衣 · 杀和决斗伤害加一');
  if (flags.jiePaoxiaoNext) marks.push('咆哮 · 本回合下次以杀造成的伤害 +' + flags.jiePaoxiaoNext);
  if (player.avatarHero) marks.push('化身 · '+generalName(player.avatarHero));
  if (viewer===player.seat && player.avatarPool?.length) marks.push('化身牌 · '+player.avatarPool.map(generalName).join('、'));
  for (const [label,cards,visible] of [
    ['星',player.stars,viewer===player.seat], ['田',player.piles?.tian,true], ['创',flags.buquCards,true],
    ['谦逊',player.piles?.qianxun,viewer===player.seat],
  ]) {
    if (!cards?.length) continue;
    marks.push(label+' × '+cards.length);
    if (visible) piles.push({label,cards:cards.map(visibleCard)});
  }
  for (const rules of rulesets) {
    const state=rules.publicState?.(g,player,viewer);
    if(state?.marks) marks.push(...state.marks);
    for(const pile of state?.piles || []) piles.push({label:pile.label??pile.name,cards:pile.cards.map(visibleCard)});
  }
  const disabledSlots=[...new Set([...(player.disabledSlots || []), ...(flags.duoruiSlots || []).map(s=>s.slot)])];
  return {marks,piles,disabledSlots,pack:HEROES[player.hero]?.pack};
}

export function gameView(g, seat) {
  if (!g.players[seat]) throw new Error('座位无效');
  const ctx = sessions.get(g)?.ctx || makeContext(g);
  const players = g.players.map(p => {
    const showRole = g.mode !== 'identity' || p.seat === seat || p.role === '主公' || !p.alive || g.over;
    const showHero = g.started || g.setupStage === 'kingdom' || p.seat === seat || p.role === '主公' || p.role === '地主';
    const skills = showHero ? Object.entries(currentSkills(p)).filter(([id]) => skillAvailableForRole(id, p.role)).map(([,label]) => label) : [];
    if (p.role === '地主') skills.push('飞扬：判定阶段可弃两张手牌，弃置判定区所有牌。','跋扈：摸牌阶段多摸一张，出牌阶段可多出一张杀。');
    const state = showHero ? publicGeneralState(g,p,seat) : {marks:[],piles:[]};
    return {...state,seat:p.seat,position:seatPosition(g,p.seat),hero:showHero?generalName(p.hero):null,portrait:showHero?p.hero:null,skinId:showHero && p.hero ? (p.skinId ?? 'classic') : null,kingdom:showHero?(p.kingdom || HEROES[p.hero]?.kingdom || null):null,role:showRole?p.role:null,skills,hp:showHero?p.hp:0,maxHp:showHero?p.maxHp:0,alive:p.alive,
      handCount:p.hand.length,equip:p.equip.map(visibleEquipment),judges:p.judges.map(visibleCard),linked:p.linked,flipped:p.flipped};
  });
  const ownOptions = optionsForSeat(g.prompt, seat);
  const pendingSeats = pendingHeroSeats(g);
  const draft = pendingSeats.length ? {stage:g.prompt.stage, leader:g.mode === 'duel' ? null : g.first,
    pendingSeats, submitted:!!g.players[seat].hero} : null;
  const actor = ownOptions ? seat : g.prompt?.hideParticipants || pendingDecisionSeats(g).length > 1 ? null : g.prompt?.seat ?? null;
  return {voiceGameId:g.voiceGameId,voiceEvents:(g.voiceEvents||[]).map(e=>({...e})),mode:g.mode,phase:g.setupStage === 'bid' ? '叫地主' : g.phase,setupStage:g.setupStage ?? null,draft,round:g.round,turn:g.turn,deckCount:g.deck.length,discardCount:g.discard.length,
    cardSoundEvents:(g.cardSoundEvents || []).map(event => ({...event})),
    cardUseEvents:(g.cardUseEvents || []).map(event => ({...event,targets:[...event.targets]})),
    players,seatOrder:ctx.tableOrder(),hand:g.players[seat].hand.map(c=>visibleCard(ctx.cardFace(seat,c,'hand'))),promptId:g.prompt ? g.promptId : null,prompt:ownOptions ? g.prompt.prompt : null,
    promptKind:ownOptions ? g.prompt.kind : undefined, response:ownOptions ? g.prompt.response : undefined,
    cardSelection:ownOptions && g.prompt.cardSelection ? {...g.prompt.cardSelection} : undefined,
    discardRequired:ownOptions && g.prompt.kind === 'discard' ? g.prompt.cardSelection.min : undefined,
    options:ownOptions?.map(o => o.targetChoices ? {...o,targetChoices:o.targetChoices.map(to=>({...to}))} : {...o}) || [],
    actor,recent:(g.recent || []).map(card => ({...card})),log:[...g.log],winners:[...g.winners]};
}
