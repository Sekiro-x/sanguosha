import { rulesets } from '../../wujiang/packs.mjs';
import { activeSkills, useSkill, rememberInitialSkills, captureInitialSkillState } from '../../wujiang/index.mjs';
import * as cards from './cards/index.mjs';
import { setup, modeJudge, modeDrawBonus } from './modes.mjs';
import { phaseNames, seatPosition } from './state.mjs';

function setPhase(g,phase){g.phase=phase;g.phaseId=g.phaseIdCounter=(g.phaseIdCounter||0)+1;}

export function* runPlay(ctx,seat,opts={}) {
  const {g} = ctx;
  const p = ctx.p(seat);
  const phase=g.phase,phaseId=g.phaseId, previousDrawing=g.drawing, previousPlay=g.inPlay;
  try {
    setPhase(g,phaseNames.play);
    const playStage = {phase:'play',skip:!!opts.skip};
    if (!playStage.skip && p.alive) yield* ctx.hook('beforePhase',seat,playStage);
    if (!playStage.skip && p.alive) {
      const stage = {reason:opts.reason,skip:false};
      for(const key of ['sha','jiu','poxiEndPlay','annualEndPlay']) delete p.turnMarks[key];
      g.inPlay = true;
      yield* ctx.hook('enterPlayPhase',seat,stage);
      yield* ctx.hook('playPhase',seat,stage);
      while (!stage.skip && !p.turnMarks.poxiEndPlay && !p.turnMarks.annualEndPlay && p.alive && !g.over) {
        yield* ctx.flush();
        if (!p.alive || g.over) break;
        const accessible = p.hand.map(c=>ctx.cardFace(seat,c));
        const options = accessible.filter(c => cards.playable(ctx,seat,c)).map(c => cards.playOption(ctx,seat,c));
        options.push(...activeSkills(ctx,seat), ...cards.equipmentActions(ctx,seat), {value:'end',label:'结束出牌'});
        const answer = yield* ctx.choose(seat,'选择要使用的牌或技能',options,{kind:'playMenu'});
        const pick = typeof answer === 'string' ? answer : answer.value;
        if (pick === 'end') break;
        if (pick.startsWith('card:')) {
          const card = accessible.find(c => c.id === pick.slice(5));
          const plan = {cancellable:true};
          if (answer.targetChoice === 'recast') plan.recast = true;
          else if (answer.targetChoice != null) plan.target = Number(answer.targetChoice);
          yield* cards.useCard(ctx,seat,card,plan);
        } else if (pick.startsWith('skill:')) {
          yield* useSkill(ctx,seat,pick.slice(6));
        } else {
          yield* cards.useEquipmentAction(ctx,seat,pick);
        }
        yield* ctx.flush();
        if(!g.over)yield* ctx.hook('playActionFinished',seat,{action:pick});
      }
      if(!stage.skip && p.alive && !g.over) yield* ctx.hook('afterPlayPhase',seat,stage);
      for(let i=0;i<(stage.extraPlayPhases||0)&&p.alive&&!g.over;i++) yield* runPlay(ctx,seat,{reason:'观微'});
      yield* ctx.flush();
      g.inPlay = false;
      delete p.turnMarks.qimou;
      delete p.turnMarks.tianyi;
      delete p.turnMarks.wuqianTargets;
    } else if(p.alive) yield* ctx.hook('phaseSkipped',seat,{phase:'play'});
    yield* ctx.flush();
  } finally {
    g.phase = phase;
    g.phaseId=phaseId;
    g.drawing = previousDrawing;
    g.inPlay = previousPlay;
  }
}

export function* runDraw(ctx,seat,opts={}) {
  const {g} = ctx;
  const p = ctx.p(seat);
  const phase=g.phase,phaseId=g.phaseId, previousDrawing=g.drawing, previousPlay=g.inPlay;
  try {
    g.inPlay = false;
    setPhase(g,phaseNames.draw);
    const drawStage = {phase:'draw',skip:!!(opts.skip)};
    if (!drawStage.skip) yield* ctx.hook('beforePhase',seat,drawStage);
    if (!drawStage.skip && p.alive) {
      const stage = {reason:opts.reason,count:2 + modeDrawBonus(ctx,seat),skip:false};
      g.drawing=seat;
      try {
        yield* ctx.hook('drawPhase',seat,stage);
        if (!stage.skip && p.alive) ctx.draw(seat,stage.overrideCount??stage.count);
        yield* ctx.flush();
        if (p.alive) yield* ctx.hook('afterDrawPhase',seat,stage);
        yield* ctx.flush();
      } finally {
        g.drawing=null;
      }
    } else if (p.alive) {
      yield* ctx.hook('phaseSkipped',seat,{phase:'draw'});
      yield* ctx.hook('skippedDraw',seat);
      yield* ctx.flush();
    }
  } finally {
    g.phase = phase;
    g.phaseId=phaseId;
    g.drawing = previousDrawing;
    g.inPlay = previousPlay;
  }
}

function* runTurn(ctx, seat,opts={}) {
  const {g} = ctx;
  const p = ctx.p(seat);
  yield* ctx.hook('turnBeginning',seat,opts);
  yield* ctx.flush();
  if (!p.alive) return false;
  if (p.flipped) {
    yield* ctx.turnOver(seat);
    yield* ctx.flush();
    ctx.log(ctx.name(seat) + '跳过此回合。');
    return false;
  }
  setPhase(g,opts.playOnly?phaseNames.play:phaseNames.prepare);
  ctx.log('第' + g.round + '轮，' + ctx.name(seat) + '的回合。');
  yield* ctx.hook('turnStart',seat,opts);
  yield* ctx.flush();
  if (!p.alive) return;
  if(opts.playOnly){yield* runPlay(ctx,seat);return;}
  yield* ctx.hook('preparePhase',seat);
  yield* ctx.flush();
  if (!p.alive) return;
  setPhase(g,phaseNames.judge);
  const judgeStage = {phase:'judge',skip:false,skipDraw:false};
  yield* ctx.hook('beforePhase',seat,judgeStage);
  let skipped = {};
  if (!judgeStage.skip && p.alive) {
    yield* ctx.hook('judgePhaseStart',seat);
    yield* ctx.flush();
    if(!p.alive) return;
    yield* modeJudge(ctx,seat);
    yield* ctx.flush();
    if(!p.alive) return;
    skipped = yield* cards.judgePhase(ctx,seat);
  } else if(p.alive) yield* ctx.hook('phaseSkipped',seat,{phase:'judge'});
  yield* ctx.flush();
  if (!p.alive) return;
  yield* runDraw(ctx,seat,{skip:skipped?.skipDraw || judgeStage.skipDraw});
  if(!p.alive) return;
  yield* runPlay(ctx,seat,{skip:skipped?.skipPlay});
  if(!p.alive) return;
  setPhase(g,phaseNames.discard);
  const baseLimit=Math.max(p.hp,0);
  const discard = {phase:'discard',limit:ctx.handLimit(seat),skip:false,exemptHandIds:new Set()};
  yield* ctx.hook('beforePhase',seat,discard);
  if (!discard.skip && p.alive) {
    g.discarding=seat; g.phaseDiscards=[];
    yield* ctx.hook('discardPhase',seat,discard);
  }
  if(discard.skip && p.alive) yield* ctx.hook('phaseSkipped',seat,{phase:'discard'});
  yield* ctx.flush();
  if (!p.alive) return;
  const counted = p.hand.filter(card=>!discard.exemptHandIds.has(card.id));
  if(discard.overrideBaseLimit!=null) discard.limit+=discard.overrideBaseLimit-baseLimit;
  const discardable=counted.filter(card=>ctx.canDiscard(seat,seat,card));
  const excess = discard.skip ? 0 : Math.min(discardable.length,Math.max(0,counted.length - Math.max(0,discard.limit)));
  if (excess > 0) {
    const selected = yield* ctx.chooseCards(seat, '请选择' + excess + '张手牌弃置', discardable, {
      kind:'discard', min:excess, max:excess
    });
    for (const card of selected) ctx.discard(card);
    ctx.log(ctx.name(seat) + '弃置了' + selected.length + '张手牌。');
  }
  yield* ctx.flush();
  if (!p.alive) return;
  const phaseCards = g.phaseDiscards || [];
  g.discarding=null; g.phaseDiscards=null;
  if (!discard.skip) yield* ctx.hook('afterDiscardPhase',seat,{discarded:phaseCards.length,cards:phaseCards});
  yield* ctx.flush();
  if (!p.alive) return;
  setPhase(g,phaseNames.end);
  yield* ctx.hook('endPhase',seat);
  yield* ctx.flush();
  if(p.alive&&!g.over)yield* ctx.hook('afterEndPhase',seat);
  yield* ctx.flush();
}

function nextTurnSerial(g){
  g.turnSerialCounter=Math.max(g.turnSerialCounter||0,g.turnSerial||0)+1;
  g.turnSerial=g.turnSerialCounter;
}

function* completeTurn(ctx,seat,opts={}){
  const {g}=ctx;
  g.turnOptions=opts;
  const executed=yield* runTurn(ctx,seat,opts);
  g.inPlay=false;g.discarding=null;g.phaseDiscards=null;
  if(!g.over&&executed!==false){yield* ctx.hook('turnEnd',seat);yield* ctx.flush();}
  if(!g.over){yield* ctx.hook('turnFinished',seat,{skipped:executed===false});yield* ctx.flush();}
  for(const p of g.players)if(!rulesets.some(r=>r.preserveWine?.(ctx,p.seat)))delete p.turnMarks.drunk;
  const drunk=ctx.p(seat).turnMarks.drunk;
  ctx.p(seat).turnMarks=drunk?{drunk}:{};
  return executed;
}

export function* runImmediateExtraTurn(ctx,seat,{afterTurn}={}){
  const {g}=ctx;
  if(!ctx.p(seat)?.alive||g.over)return;
  const keys=['turn','turnSerial','phase','phaseId','inPlay','drawing','discarding','phaseDiscards','extraTurns','extraTurnOptions','turnOptions'];
  const saved=Object.fromEntries(keys.map(k=>[k,g[k]]));
  const state=g.players.map(p=>({turnMarks:p.turnMarks,annualTurn:p.marks.annualTurn}));
  for(const p of g.players){p.turnMarks=p.turnMarks.drunk?{drunk:p.turnMarks.drunk}:{};delete p.marks.annualTurn;}
  g.extraTurns=[];g.extraTurnOptions=[];
  try{
    g.turn=seat;g.inPlay=false;g.drawing=null;g.discarding=null;g.phaseDiscards=null;
    nextTurnSerial(g);
    yield* completeTurn(ctx,seat,{extra:true,immediate:true});
    if(!g.over&&afterTurn)yield* afterTurn();
    while(!g.over&&g.extraTurns.length){
      const next=g.extraTurns.shift(),opts=g.extraTurnOptions.shift()||{};if(!ctx.p(next)?.alive)continue;
      g.turn=next;nextTurnSerial(g);yield* completeTurn(ctx,next,{...opts,extra:true});
    }
  }finally{
    for(const p of g.players){
      const drunk=p.turnMarks.drunk,previous=state[p.seat];p.turnMarks=previous.turnMarks;
      if(rulesets.some(r=>r.preserveWine?.(ctx,p.seat))){if(drunk)p.turnMarks.drunk=drunk;else delete p.turnMarks.drunk;}
      if(previous.annualTurn===undefined)delete p.marks.annualTurn;else p.marks.annualTurn=previous.annualTurn;
    }
    for(const key of keys)if(saved[key]===undefined)delete g[key];else g[key]=saved[key];
  }
}

export function* run(ctx) {
  const {g} = ctx;
  yield* setup(ctx);
  for(const player of g.players)rememberInitialSkills(player);
  g.started = true;
  g.turn = g.first;
  for (const seat of ctx.order(g.first)) {
    yield* ctx.hook('gameStart',seat);
    yield* ctx.flush();
  }
  for(const player of g.players)captureInitialSkillState(player);
  g.round = 1;
  let normalSeat = g.first;
  let extra = false;
  let turnOptions={};
  let startedRound=0;
  while (!g.over) {
    if(startedRound!==g.round){
      startedRound=g.round;
      yield* ctx.hook('roundStart',g.turn,{round:g.round});
      yield* ctx.flush();
    }
    const prev = g.turn;
    nextTurnSerial(g);
    yield* completeTurn(ctx,prev,turnOptions);
    if (g.over) return;
    if (!extra) normalSeat = prev;
    while (g.extraTurns?.length && !ctx.p(g.extraTurns[0])?.alive) {g.extraTurns.shift();g.extraTurnOptions?.shift();}
    if (g.extraTurns?.length) {
      g.turn = g.extraTurns.shift();
      turnOptions={...(g.extraTurnOptions?.shift()||{}),extra:true};
      extra = true;
      continue;
    }
    extra = false;
    turnOptions={};
    let next = ctx.order(ctx.nextSeat(normalSeat))[0];
    if (next === undefined) throw new Error('牌桌没有存活座位');
    const rank = i => seatPosition(g,i)-1;
    if (rank(next) <= rank(normalSeat)) {
      yield* ctx.hook('roundEnd',prev,{round:g.round});
      yield* ctx.flush();
      if(g.over)return;
      g.round++;
      next=ctx.order(ctx.nextSeat(normalSeat))[0];
      if(next===undefined)throw new Error('牌桌没有存活座位');
    }
    g.turn = next;
  }
}
