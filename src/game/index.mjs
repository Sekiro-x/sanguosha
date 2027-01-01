import { randomUUID } from 'node:crypto';
import { hasSkin } from '../../wujiang/pifu/index.mjs';
import { heroPackSettings } from '../../wujiang/selection.mjs';
import { validateSelection } from './card-selection.mjs';
import { createDeck } from './decks.mjs';
import { modeSizes, closed, sessions, phaseNames, shuffle, seatPosition } from './state.mjs';
import { makeContext } from './context.mjs';
import { run } from './turns.mjs';
import { optionsForSeat } from './prompts.mjs';

export { modeSizes, makeContext };
export { gameView } from './view.mjs';
export { decisionTimeoutMs, pendingHeroSeats, pendingDecisionSeats, timeoutChoice } from './prompts.mjs';

function advance(g, value) {
  const {task} = sessions.get(g);
  try {
    const step = task.next(value);
    const next = step.done ? null : step.value;
    if (next && next !== g.prompt) g.promptId = (g.promptId ?? 0) + 1;
    g.prompt = next;
  } catch (error) {
    if (error !== closed) throw error;
    g.prompt = null;
  }
  if (g.over) {
    g.phase = '对局结束';
    g.prompt = null;
    g.inPlay = false;
    sessions.delete(g);
  }
}

export function createGame(mode='identity', capacity=modeSizes[mode]?.at?.(-1), {heroPacks}={}) {
  if (!Object.hasOwn(modeSizes,mode) || !modeSizes[mode].includes(capacity)) throw new Error('模式与人数不匹配');
  const selected = heroPackSettings(mode,capacity,heroPacks);
  const players = Array.from({length:capacity},(_,seat) => ({
    seat, alive:true, hp:0, maxHp:0, hand:[], equip:[], judges:[], hero:null, skinId:'classic', role:null, linked:false, flipped:false, marks:{}, turnMarks:{}, piles:{}, extraSkills:[], disabledSkills:[]
  }));
  const g = {mode,heroPacks:selected.heroPacks,players,voiceGameId:randomUUID(),cardUseEvents:[],cardUseSeq:0,deck:shuffle(createDeck(mode)),discard:[],turn:null,first:null,round:0,phase:phaseNames.setup,
    started:false,over:false,inPlay:false,winners:[],log:[],prompt:null};
  g.originals = new Map(g.deck.map(card => [card.id,card]));
  const ctx = makeContext(g);
  sessions.set(g, {ctx,task:run(ctx)});
  advance(g);
  return g;
}

export function act(g, seat, action, {timedOut = false} = {}) {
  if (g.over || !g.prompt) throw new Error('牌局已结束');
  if (action?.type === 'skin') {
    const player = g.players[seat];
    if (!player?.hero) throw new Error('请先选定出战武将');
    if (action.hero !== player.hero) throw new Error('只能更换自己出战武将的皮肤');
    setSkin(g, seat, player.hero, action);
    return;
  }
  const options = optionsForSeat(g.prompt, seat);
  if (!options) throw new Error('当前应由其他座位操作');
  if (action?.type !== 'choose' || (action.promptId !== undefined && action.promptId !== g.promptId)) {
    throw new Error('该选项已失效或不合法');
  }
  if (g.prompt.cardSelection) {
    if (action.targetChoice !== undefined) throw new Error('选牌时不能指定角色');
    validateSelection(options, g.prompt.cardSelection, action.value);
  } else {
    const option = options.find(o => o.value === action.value);
    if (!option) throw new Error('该选项已失效或不合法');
    if (action.targetChoice !== undefined && !option.targetChoices?.some(to => to.value === action.targetChoice)) {
      throw new Error('该牌不能选择这个目标');
    }
  }
  if (action.skinId !== undefined) {
    if (g.setupStage !== 'heroes' || g.players[seat].hero) throw new Error('只有选将时可以随选项提交皮肤');
    // The final pick can immediately trigger game-start skills in advance().
    setSkin(g, seat, action.value, action);
  }
  let answer = action.value;
  if (g.prompt.offers) answer = {seat, value:action.value};
  else if (action.targetChoice !== undefined) answer = {value:action.value, targetChoice:action.targetChoice};
  if (!timedOut) return advance(g, answer);
  const position = seatPosition(g, seat);
  const seatLabel = position == null ? '房间座位' + (seat + 1) : position + '号位';
  // The timeout precedes resulting battle events, and a failed resolution is not reported.
  const previousLog = g.log.slice();
  try {
    sessions.get(g).ctx.log(g.prompt.hideParticipants ? '秘密选择超时，系统已自动处理。' : seatLabel + '操作超时，系统已自动处理。');
    advance(g, answer);
  } catch (error) {
    g.log.splice(0, g.log.length, ...previousLog);
    throw error;
  }
}

function setSkin(g, seat, hero, action) {
  if (typeof action.gameId !== 'string' || action.gameId !== g.voiceGameId) throw new Error('牌局已变更，请刷新牌桌后重试');
  if (action.seat !== undefined && action.seat !== seat) throw new Error('只能更换自己的皮肤');
  if (typeof action.skinId !== 'string' || !hasSkin(hero, action.skinId)) throw new Error('该武将没有这款皮肤');
  g.players[seat].skinId = action.skinId;
}
