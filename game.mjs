import {effectiveCard, freeSlash, ignoresSlashRange, responseChoices, rulesets} from './wujiang/packs.mjs';
import { randomInt, randomUUID } from 'node:crypto';
import { chooseCards, selectCards, validateSelection } from './card-selection.mjs';
import { createDeck } from './decks.mjs';
import * as cards from './cards.mjs';
import { HEROES, generalName, activeSkills, useSkill, heroHook, skillAvailableForRole, currentSkills, skillTexts } from './wujiang/index.mjs';
import { hasSkin } from './wujiang/pifu/index.mjs';
import { setup, onDeath, checkVictory, modeJudge, modeShaBonus, modeDrawBonus } from './modes.mjs';

export const modeSizes = Object.freeze({duel:[2], landlord:[3], identity:[5,8]});
const closed = Symbol('对局结束');
const voiceLabels = new Set(['阵亡',...Object.values(skillTexts).map(text=>text.split('：')[0])]);
const sessions = new WeakMap();
const phaseNames = {setup:'选将', prepare:'准备阶段', judge:'判定阶段', draw:'摸牌阶段', play:'出牌阶段', discard:'弃牌阶段', end:'结束阶段'};
const suits = {spade:'♠', heart:'♥', club:'♣', diamond:'♦'};
const rankNames = {1:'A', 11:'J', 12:'Q', 13:'K'};

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const n = randomInt(i + 1);
    [array[i], array[n]] = [array[n], array[i]];
  }
  return array;
}

function cardName(card) {
  if (card.kind === 'sha' && card.nature === 'fire') return '火杀';
  if (card.kind === 'sha' && card.nature === 'thunder') return '雷杀';
  return cards.cardNames[card.kind] || card.name || card.kind;
}

function visibleCard(card) {
  return {id:card.id, kind:card.kind, name:cardName(card), rank:card.rank, suit:card.suit, nature:card.nature};
}

function visibleEquipment(card) {
  const {slot,range} = cards.cardInfo(card.kind) ?? {};
  return {...visibleCard(card),slot,...(slot === 'weapon' && {range})};
}

function seatPosition(g, seat) {
  if (g.first == null) return null;
  return (seat - g.first + g.players.length) % g.players.length + 1;
}

export function makeContext(g) {
  const pending = [];
  const removedOwners = new Map();
  const maximums = new Map();
  const equipmentCounts=new Map();
  const sumRules = (method,...args) => rulesets.reduce((sum,r)=>sum+(r[method]?.(ctx,...args) || 0),0);
  const removedHandOwners = new Map();
  const removedFromOutside = new Set();
  const deathChoices = new Set();
  function heroPiles(player) {
    return [player.stars || [], player.marks?.buquCards || [], ...Object.values(player.piles || {})];
  }
  function zones(player) {
    return [player.hand,player.equip,player.judges,...heroPiles(player)];
  }
  const recent = g.recent ??= [];
  function recordCardSound({kind,nature}) {
    // Only the declared face is public. A converted card's materials stay private.
    const sounds = g.cardSoundEvents ??= [];
    const id = (sounds.at(-1)?.id ?? 0) + 1;
    sounds.push({id,kind,nature:kind === 'sha' ? nature ?? null : null});
    if (sounds.length > 32) sounds.shift();
  }
  let playPreparation = null;
  function commitPlayAction() {
    playPreparation = null;
  }
  const ctx = {
    g, heroes:HEROES, random:randomInt,
    cardAllowed:(seat,card,mode)=>rulesets.every(r=>r.cardAllowed?.(ctx,seat,card,mode)!==false),
    armorIgnored:(from,to,card)=>rulesets.some(r=>r.armorIgnored?.(ctx,from,to,card)),
    extraSlashTargets:(seat,card)=>sumRules('extraSlashTargets',seat,card),
    canAddTarget:(from,to,card,targets=[])=>cards.canAddTarget(ctx,from,to,card,targets),
    handLimit:(seat)=>Math.max(0,ctx.p(seat).hp)+sumRules('handLimitBonus',seat),
    playPhase:(seat,opts)=>runPlay(ctx,seat,opts),
    drawPhase:(seat,opts)=>runDraw(ctx,seat,opts),
    shuffleDeck:()=>shuffle(g.deck),
    responseChoices:(seat,kind,opts)=>responseChoices(ctx,seat,kind,opts),
    freeSlash:(seat,card)=>freeSlash(ctx,seat,card),
    ignoresSlashRange:(seat,target,card)=>ignoresSlashRange(ctx,seat,target,card),
    p: seat => g.players[seat],
    kingdom:seat => g.players[seat]?.kingdom || HEROES[g.players[seat]?.hero]?.kingdom,
    gender:seat => g.players[seat]?.gender || HEROES[g.players[seat]?.hero]?.gender,
    isPlaced(id) {
      if (!id) return false;
      return [g.deck,g.discard,...g.players.flatMap(zones)].some(zone => zone.some(c => c.id === id));
    },
    removedFromHand: (seat,id) => removedHandOwners.get(id) === seat,
    canDiscard(source,owner,card) {
      if (source == null || source === owner || !ctx.has(owner,'jieQicai')) return true;
      const equip = ctx.p(owner).equip.find(c=>c.id===card?.id);
      return !equip || !['armor','treasure'].includes(cards.cardInfo(equip.kind)?.slot);
    },
    cardFace(seat, card, zone='hand') {
      return effectiveCard(ctx, seat, card, zone);
    },
    cardTargetAllowed(from,to,card) {
      const p=ctx.p(from);
      if (p.marks?.yinJuzhanBan?.includes(to)) return false;
      if (from!==to && g.inPlay && g.turn===from && ctx.has(from,'chezheng') && ctx.distance(to,from)>ctx.range(to)) return false;
      return rulesets.every(r=>r.cardTargetAllowed?.(ctx,from,to,card)!==false);
    },
    ignoresCardDistance(from,to,card) {
      return rulesets.some(r=>r.unlimitedSuit?.(ctx,from,card) || r.ignoresCardDistance?.(ctx,from,to,card));
    },
    ignoresCardLimit(from,to,card) {
      return rulesets.some(r=>r.unlimitedSuit?.(ctx,from,card) || r.ignoresCardLimit?.(ctx,from,to,card));
    },
    handBlocked(seat) {
      return !!ctx.p(seat).marks?.jieHandBan || (g.turn!=null && ctx.p(g.turn).turnMarks?.xiongluanTarget===seat);
    },
    slotAvailable(seat,slot) {
      const p=ctx.p(seat);
      return !!slot && !p.disabledSlots?.includes(slot) && !p.marks?.duoruiSlots?.some(entry=>entry.slot===slot);
    },
    canEquip(seat,card) { return ctx.slotAvailable(seat,typeof card==='string'?card:cards.cardInfo(card.kind)?.slot); },
    placeFieldCard(seat,zone,card) {
      ctx.p(seat)[zone].push(card);
      if (zone === 'equip') recordCardSound(card);
    },
    canJudge(seat) { return !ctx.p(seat).judgeDisabled; },
    canReceiveDelay(seat) { return ctx.canJudge(seat) && !ctx.has(seat,'qianjie'); },
    canPindian(from,to) { return from!==to && !ctx.has(to,'qianjie'); },
    canLink(seat) { return !ctx.has(seat,'qianjie'); },
    setLinked(seat,linked) {
      const p=ctx.p(seat);
      if (p.linked===linked) return false;
      if (linked && !ctx.canLink(seat)) {ctx.voice(seat,'qianjie');return false;}
      if (!linked && ctx.has(seat,'shenJieying')) {ctx.voice(seat,'shenJieying');return false;}
      p.linked=linked;
      pending.push({type:'linkedChanged',seat,linked});
      return true;
    },
    extraTurn(seat) { (g.extraTurns ??= []).push(seat); },
    *pindian(from,to,reason) {
      const picks = [];
      for (const seat of [from,to]) {
        const selection={from,to,card:null,rank:null};
        yield* ctx.hook('pindianCard',seat,selection);
        if(selection.card) {picks.push(selection.card);continue;}
        const options = ctx.p(seat).hand.map(c => ({value:c.id, card:c.id, label:ctx.label(c)}));
        const pick = yield* ctx.choose(seat, reason+' · 选择拼点手牌', options);
        picks.push(ctx.p(seat).hand.find(c => c.id === pick));
      }
      for (const card of picks) {ctx.remove(card);ctx.discard(card);}
      const [fromCard,toCard] = picks;
      const result={from,to,fromCard,toCard,fromRank:ctx.cardFace(from,fromCard).rank,toRank:ctx.cardFace(to,toCard).rank};
      yield* ctx.hook('pindianRevealed',from,result);
      result.won=result.fromRank>result.toRank;
      ctx.log(ctx.name(from)+'与'+ctx.name(to)+'拼点：'+ctx.label(fromCard)+' 对 '+ctx.label(toCard)+'。');
      yield* ctx.flush();
      yield* ctx.hook('afterPindian',from,result);
      return result;
    },
    *turnOver(seat) {
      const p = ctx.p(seat);
      p.flipped = !p.flipped;
      ctx.log(ctx.name(seat)+(p.flipped?'翻至背面。':'翻回正面。'));
      if (!p.flipped) yield* ctx.hook('turnedFaceUp',seat);
    },
    *loseHp(seat,count=1) {
      const p = ctx.p(seat);
      if (!p.alive || count <= 0) return;
      p.hp -= count;
      ctx.log(ctx.name(seat)+'失去'+count+'点体力。');
      if (p.alive && p.hp <= 0) yield* cards.rescue(ctx,seat,null);
      if (p.alive) yield* ctx.hook('hpLost',seat,{amount:count});
    },
    *loseMaxHp(seat,count=1) {
      const p = ctx.p(seat);
      p.maxHp = Math.max(0,p.maxHp-count);
      p.hp = Math.min(p.hp,p.maxHp);
      if (p.maxHp === 0 && p.alive) yield* ctx.kill(seat,null);
    },
    *recover(seat,count=1) {
      const p = ctx.p(seat);
      const amount = Math.min(count,p.maxHp-p.hp);
      if(!p.alive || amount <= 0) return;
      p.hp += amount;
      ctx.log(ctx.name(seat)+'回复'+amount+'点体力。');
      yield* ctx.hook('recovered',seat,{amount});
    },
    name(seat) {
      if (!g.players[seat]) return '无来源';
      const position = seatPosition(g, seat);
      return generalName(g.players[seat].hero) || (position == null ? '房间座位' + (seat + 1) : position + '号位');
    },
    label: card => (suits[card.suit] || '') + (rankNames[card.rank] || card.rank || '') + ' ' + cardName(card),
    printed(card) {
      if (g.originals?.has(card.id)) return g.originals.get(card.id);
      if (!card.originalKind && !card.originalSuit) return card;
      const {originalKind,originalNature,originalSuit,originalRank,...base} = card;
      if (originalKind) { base.kind=originalKind; base.nature=originalNature; }
      if (originalSuit) base.suit=originalSuit;
      if(originalRank)base.rank=originalRank;
      return base;
    },
    alive: () => g.players.filter(p => p.alive).map(p => p.seat),
    order(first) {
      return g.players.map((_, i) => (first + i) % g.players.length).filter(seat => g.players[seat].alive);
    },
    log(message) {
      g.log.push(message);
      if (g.log.length > 160) g.log.shift();
    },
    cardCommitted:commitPlayAction,
    voice(seat,skill) {
      if (skill !== '阵亡') commitPlayAction();
      const player=ctx.p(seat);
      const hero=player?.hero;
      const label=skillTexts[skill]?.split('：')[0] || skill;
      if (!hero || g.started===false || !voiceLabels.has(label)) return;
      const events=g.voiceEvents ??= [];
      const id=g.voiceSeq=(g.voiceSeq||0)+1;
      events.push({id,seat,hero,skill:label,skinId:player.skinId ?? 'classic'});
      if (events.length>64) events.shift();
    },
    recordPublicCard(event, seat, card) {
      // Copy the public face now; a physical card may later return to a hidden zone.
      recent.unshift({
        event, seat, kind:card.kind, name:cardName(card), suit:card.suit ?? null,
        rank:card.rank ?? null, nature:card.nature ?? null,
      });
      if (recent.length > 5) recent.pop();
    },
    finishDraw(message) {
      g.over = true;
      g.winners = [];
      ctx.log(message);
      throw closed;
    },
    has(seat, skill) {
      const p = g.players[seat];
      if (!p?.alive || p.disabledSkills?.includes(skill) || !skillAvailableForRole(skill,p.role)) return false;
      if (p.marks?.jieNonLockedBan) {
        const text = HEROES[p.hero]?.skills[skill] || skillTexts[skill] || '';
        if (!/：(主公技[。，、]\s*)?(锁定技|觉醒技)/.test(text)) return false;
      }
      if (p.marks?.chanyuan && p.hp === 1 && skill !== 'chanyuan') return false;
      if (skill === 'chanyuan' && p.marks?.chanyuan) return true;
      if (skill === 'wushuang' && g.inPlay && g.turn === seat && p.turnMarks.wuqianTargets?.length) return true;
      return !!(HEROES[p.hero]?.skills[skill] || p.extraSkills?.includes(skill)) || rulesets.some(r=>r.grantsSkill?.(ctx,seat,skill));
    },
    shaLimit(seat) {
      if (ctx.has(seat,'paoxiao') || ctx.has(seat,'jiePaoxiao') || ctx.p(seat).equip.some(c => ['zhuge','zhugeliannu'].includes(c.kind))) return Infinity;
      const marks = ctx.p(seat).turnMarks;
      return 1 + sumRules('shaLimitBonus',seat) + modeShaBonus(ctx,seat) + (marks.qimou || 0) + (g.inPlay && g.turn===seat ? (marks.zhajiang || 0)+(marks.jueyanSlash || 0) : 0) + Number(marks.tianyi === 'win') + Number(ctx.p(seat).marks?.raidCamp!=null);
    },
    inAttackRange(from,to) {return from!==to && (ctx.distance(from,to)<=ctx.range(from)||rulesets.some(r=>r.attackRangeIncludes?.(ctx,from,to)));},
    range(seat) {
      return Math.max(1,Math.max(1, ...ctx.p(seat).equip.map(card => cards.cardInfo(card.kind)?.range || 0))+sumRules('rangeBonus',seat));
    },
    distance(from, to) {
      if (from === to) return 0;
      const live = ctx.alive();
      const steps = Math.abs(live.indexOf(from) - live.indexOf(to));
      const attackHorse = ctx.p(from).equip.some(c => ['chitu','dayuan','zixing'].includes(c.kind));
      const defenseHorse = ctx.p(to).equip.some(c => ['jueying','dilu','zhuahuang','zhuahuangfeidian','hualiu'].includes(c.kind));
      return Math.max(1, Math.min(steps, live.length - steps) + sumRules('distanceBonus',from,to) - Number(attackHorse) + Number(defenseHorse) - Number(ctx.has(from,'mashu')) + Number(ctx.has(to,'feiying'))
        - (ctx.p(from).turnMarks.qimou || 0) - (ctx.has(from,'tuntian') ? ctx.p(from).piles?.tian?.length || 0 : 0));
    },
    takeTop(fromBottom=false) {
      if (!g.deck.length && g.discard.length) {
        g.deck = shuffle(g.discard.splice(0));
        ctx.log('牌堆用尽，弃牌重新洗入摸牌堆。');
      }
      if (!g.deck.length) {
        ctx.finishDraw('摸牌堆和弃牌堆都已用尽，本局平局。');
      }
      const next=fromBottom ? g.deck.shift() : g.deck.pop();
      removedOwners.delete(next.id);
      removedHandOwners.delete(next.id);
      removedFromOutside.delete(next.id);
      return next;
    },
    toPile(seat,pile,cards,source) {
      if (!cards.length) return;
      const zone=typeof pile==='string' ? ((ctx.p(seat).piles??={})[pile]??=[]) : pile;
      for (const card of cards) {
        ctx.remove(card,source);
        zone.push(ctx.printed(card));
        removedFromOutside.delete(card.id);
        removedOwners.delete(card.id);
      }
      pending.push({type:'toOutside',seat,cards:[...cards]});
    },
    gain(seat,...cards) {
      const physical = cards.map(c=>ctx.printed(c));
      if (!physical.length) return physical;
      const origins=physical.map(c=>removedOwners.get(c.id) ?? null);
      for(const c of physical) removedOwners.delete(c.id);
      ctx.p(seat).hand.push(...physical);
      if (g.started !== false) {
        pending.push({type:'afterGainCards',seat,cards:physical,origins,from:origins.every(i=>i===origins[0])?origins[0]:null,drawPhase:g.drawing===seat});
        const returning=physical.filter(c=>removedFromOutside.delete(c.id));
        if(returning.length) pending.push({type:'gainOutside',seat,cards:returning});
      }
      return physical;
    },
    draw(seat, count, opts={}) {
      const drawn = [];
      const handSize = ctx.p(seat).hand.length;
      const naturalBottom=g.started!==false && count>0 && ctx.has(seat,'cunmu');
      const bottom=opts.fromBottom ?? naturalBottom;
      if(naturalBottom && opts.fromBottom==null) ctx.voice(seat,'cunmu');
      try {
        for (let i = 0; i < count; i++) {
          drawn.push(ctx.takeTop(bottom));
          if (handSize + drawn.length === g.originals?.size) {
            ctx.finishDraw(ctx.name(seat) + '已摸光整副牌，本局平局。');
          }
        }
      } finally {
        ctx.gain(seat,...drawn);
        if(g.started&&drawn.length) pending.push({type:'cardsDrawn',seat,cards:drawn});
      }
      return drawn;
    },
    remove(card, source) {
      if (!card?.id) return;
      for (const p of g.players) {
        for (const zone of ['hand','equip','judges']) {
          const index = p[zone].findIndex(c => c.id === card.id);
          if (index < 0) continue;
          const [removed] = p[zone].splice(index, 1);
          removedFromOutside.delete(removed.id);
          removedOwners.set(removed.id,p.seat);
          if (zone === 'hand') removedHandOwners.set(removed.id,p.seat);
          else removedHandOwners.delete(removed.id);
          if (p.alive && (zone === 'hand' || zone === 'equip' || zone === 'judges')) pending.push({type:'lostCard',seat:p.seat,source,zone,card:removed});
          if (p.alive && zone === 'hand' && !p.hand.length) {
            let count=0;
            for (let j=pending.length-1; j>=0; j--) {
              const entry=pending[j];
              if(entry.seat!==p.seat) continue;
              if(entry.type==='afterGainCards' || entry.type==='lostHand') break;
              if(entry.type==='lostCard' && entry.zone==='hand') count++;
            }
            pending.push({type:'lostHand',seat:p.seat,card:removed,count});
          }
          if (zone === 'equip') pending.push({type:'lostEquipment',seat:p.seat,card:removed});
          return removed;
        }
      }
      for (const zone of [...g.players.flatMap(heroPiles),g.discard,g.deck]) {
        const index = zone.findIndex(c => c.id === card.id);
        if (index >= 0) {
          removedOwners.delete(card.id);
          removedHandOwners.delete(card.id);
          if (zone!==g.discard && zone!==g.deck) removedFromOutside.add(card.id);
          else removedFromOutside.delete(card.id);
          return zone.splice(index,1)[0];
        }
      }
    },
    discard(card, source) {
      if (!card || card.virtual) return;
      if (source != null) {
        const wearer=g.players.find(p=>p.equip.some(c=>c.id===card.id));
        if (wearer && !ctx.canDiscard(source,wearer.seat,card)) return false;
      }
      const owner = g.discarding == null ? null : ctx.p(g.discarding);
      if (owner && (source==null || source===owner.seat) && [owner.hand,owner.equip].some(zone=>zone.some(c=>c.id===card.id))) g.phaseDiscards.push(card);
      if (g.turn!=null) {
        const actor=ctx.p(g.turn);
        if (actor.hand.some(c=>c.id===card.id) || actor.equip.some(c=>c.id===card.id)) actor.turnMarks.thunderDiscarded=true;
      }
      const holder=g.players.find(p=>p.alive && (p.hand.some(c=>c.id===card.id)||p.equip.some(c=>c.id===card.id)));
      const physical = ctx.remove(card,source) || card;
      if(holder) pending.push({type:'cardsDiscarded',seat:holder.seat,card,source});
      removedOwners.delete(card.id);
      removedFromOutside.delete(card.id);
      g.discard.push(ctx.printed(physical));
    },
    *hook(event, seat, data = {}) {
      if (g.over) throw closed;
      if (event === 'useCard' || event === 'respondCard') {
        ctx.recordPublicCard(event === 'respondCard' || data.responseUse ? 'respond' : 'use', seat, data.card);
        // Equipment may be redirected before placement or installed by a skill without being played.
        if (!data.skipCardSound && cards.cardInfo(data.card.kind)?.type !== 'equip') recordCardSound(data.card);
      }
      yield* heroHook(ctx, event, seat, data);
    },
    *flush() {
      if(g.started && !g.over) {
        for(const p of g.players){
          const oldCount=equipmentCounts.get(p.seat);equipmentCounts.set(p.seat,p.equip.length);
          if(oldCount!=null && oldCount!==p.equip.length && p.alive) pending.push({type:'equipmentCountChanged',seat:p.seat,count:p.equip.length});
          const before=maximums.get(p.seat);
          maximums.set(p.seat,p.maxHp);
          if(before!=null && before!==p.maxHp && p.alive) pending.push({type:'maxHpChanged',seat:p.seat,before,after:p.maxHp});
        }
      }
      while (pending.length && !g.over) {
        const first = pending.shift();
        const {type,seat,card} = first;
        if (['linkedChanged','maxHpChanged','cardsDrawn','equipmentCountChanged'].includes(type)) {
          if(ctx.p(seat).alive) yield* ctx.hook(type,seat,first);
          continue;
        }
        if(type==='cardsDiscarded'){
          const cards=[first.card];
          for(let i=0;i<pending.length;){
            const entry=pending[i];
            if(entry.type==='afterGainCards' && entry.seat===seat) break;
            if(entry.type===type && entry.seat===seat && entry.source===first.source) cards.push(pending.splice(i,1)[0].card);
            else i++;
          }
          yield* ctx.hook(type,seat,{cards,source:first.source});
          continue;
        }
        if (type === 'afterGainCards' || type==='toOutside' || type==='gainOutside') {
          if(ctx.p(seat).alive) yield* ctx.hook(type,seat,{cards:first.cards,drawPhase:first.drawPhase,from:first.from,origins:first.origins});
          continue;
        }
        if (type === 'lostCard') {
          const batch = [first];
          for (let i=0; i<pending.length;) {
            const entry = pending[i];
            if (entry.type==='afterGainCards' && entry.seat===seat) break;
            if (entry.type==='lostCard' && entry.seat===seat && entry.source===first.source) batch.push(...pending.splice(i,1));
            else i++;
          }
          if (ctx.p(seat).alive) {
            yield* ctx.hook('loseCards',seat,{cards:batch.map(e=>e.card), zones:batch.map(e=>e.zone)});
            const hand = batch.filter(e=>e.zone==='hand').map(e=>e.card);
            if (hand.length && first.source != null && first.source !== seat)
              yield* ctx.hook('handDisrupted',seat,{source:first.source,target:seat,cards:hand});
          }
          continue;
        }
        const p = ctx.p(seat);
        if (!p.alive) continue;
        if (type === 'lostEquipment' && card.kind === 'baiyin' && p.hp < p.maxHp && !cards.armorDisabled(ctx,seat)) {
          yield* ctx.recover(seat);
        }
        yield* ctx.hook(type, seat, type==='lostHand' ? {card,count:first.count} : {card});
      }
    },
    chooseCards: (seat, prompt, pool, rules) => chooseCards(ctx, seat, prompt, pool, rules),
    *choose(seat, prompt, options, {kind = 'action', timeoutValue, batch, cardSelection, response} = {}) {
      if (g.over) throw closed;
      if (!Number.isInteger(seat) || (!ctx.p(seat)?.alive && !deathChoices.has(seat)) || !Array.isArray(options) || !options.length) {
        throw new Error('牌局生成了无效选择：' + prompt);
      }
      const safe = options.map(option => ({...option, value:String(option.value)}));
      if (safe.length !== new Set(safe.map(o => o.value)).size) throw new Error('牌局生成了重复选项：' + prompt);
      if (batch) {
        batch.seat = seat;
        batch.options = safe;
        return yield batch;
      }
      if (!g.inPlay || playPreparation?.seat !== seat) playPreparation = null;
      if (kind === 'playMenu') playPreparation ??= {seat};
      // A card/skill and its uncommitted target or material selections share the menu's clock.
      const choice = yield {seat, prompt, options:safe, kind, timeoutValue, cardSelection, response, clockGroup:playPreparation};
      if (kind === 'playMenu' && choice === 'end') playPreparation = null;
      return choice;
    },
    *kill(target, source) {
      const p = ctx.p(target);
      if (!p.alive) return;
      p.alive = false;
      ctx.voice(target,'阵亡');
      ctx.log(ctx.name(target) + '阵亡，身份为' + p.role + '。');
      if (!checkVictory(ctx,target)) {
        deathChoices.add(target);
        try {
          yield* ctx.hook('beforeDeathCleanup',target,{source,target});
          for (const card of zones(p).flat()) ctx.discard(card);
          yield* onDeath(ctx,target,source);
          if (!g.over) yield* ctx.hook('death',target,{source,target});
        } finally { deathChoices.delete(target); }
      } else {
        for (const card of zones(p).flat()) ctx.discard(card);
      }
      if (g.over) throw closed;
    }
  };
  return ctx;
}

function* runPlay(ctx,seat,opts={}) {
  const {g} = ctx;
  const p = ctx.p(seat);
  const phase=g.phase, previousDrawing=g.drawing, previousPlay=g.inPlay;
  try {
    g.phase = phaseNames.play;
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
    g.drawing = previousDrawing;
    g.inPlay = previousPlay;
  }
}

function* runDraw(ctx,seat,opts={}) {
  const {g} = ctx;
  const p = ctx.p(seat);
  const phase=g.phase, previousDrawing=g.drawing, previousPlay=g.inPlay;
  try {
    g.inPlay = false;
    g.phase = phaseNames.draw;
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
    g.drawing = previousDrawing;
    g.inPlay = previousPlay;
  }
}

function* runTurn(ctx, seat) {
  const {g} = ctx;
  const p = ctx.p(seat);
  yield* ctx.hook('turnBeginning',seat);
  yield* ctx.flush();
  if (!p.alive) return false;
  if (p.flipped) {
    yield* ctx.turnOver(seat);
    yield* ctx.flush();
    ctx.log(ctx.name(seat) + '跳过此回合。');
    return false;
  }
  g.phase = phaseNames.prepare;
  ctx.log('第' + g.round + '轮，' + ctx.name(seat) + '的回合。');
  yield* ctx.hook('turnStart',seat);
  yield* ctx.flush();
  if (!p.alive) return;
  yield* ctx.hook('preparePhase',seat);
  yield* ctx.flush();
  if (!p.alive) return;
  g.phase = phaseNames.judge;
  const judgeStage = {phase:'judge',skip:false,skipDraw:false};
  yield* ctx.hook('beforePhase',seat,judgeStage);
  let skipped = {};
  if (!judgeStage.skip && p.alive) {
    yield* ctx.hook('judgePhaseStart',seat);
    yield* ctx.flush();
    if(!p.alive) return;
    yield* modeJudge(ctx,seat);
    yield* ctx.flush();
    skipped = yield* cards.judgePhase(ctx,seat);
  } else if(p.alive) yield* ctx.hook('phaseSkipped',seat,{phase:'judge'});
  yield* ctx.flush();
  if (!p.alive) return;
  yield* runDraw(ctx,seat,{skip:skipped?.skipDraw || judgeStage.skipDraw});
  if(!p.alive) return;
  yield* runPlay(ctx,seat,{skip:skipped?.skipPlay});
  if(!p.alive) return;
  g.phase = phaseNames.discard;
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
  const excess = discard.skip ? 0 : Math.max(0,counted.length - Math.max(0,discard.limit));
  if (excess > 0) {
    const selected = yield* ctx.chooseCards(seat, '请选择' + excess + '张手牌弃置', counted, {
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
  g.phase = phaseNames.end;
  yield* ctx.hook('endPhase',seat);
  yield* ctx.flush();
  if(p.alive&&!g.over)yield* ctx.hook('afterEndPhase',seat);
  yield* ctx.flush();
}

function* run(ctx) {
  const {g} = ctx;
  yield* setup(ctx);
  g.started = true;
  g.turn = g.first;
  for (const seat of ctx.order(g.first)) {
    yield* ctx.hook('gameStart',seat);
    yield* ctx.flush();
  }
  g.round = 1;
  let normalSeat = g.first;
  let extra = false;
  while (!g.over) {
    const prev = g.turn;
    g.turnSerial = (g.turnSerial || 0) + 1;
    const executed = yield* runTurn(ctx,prev);
    g.inPlay = false; g.discarding=null; g.phaseDiscards=null;
    if (!g.over && executed !== false) {
      yield* ctx.hook('turnEnd',prev);
      yield* ctx.flush();
    }
    for(const player of g.players)delete player.turnMarks.drunk;
    ctx.p(prev).turnMarks = {};
    if (g.over) return;
    if (!extra) normalSeat = prev;
    while (g.extraTurns?.length && !ctx.p(g.extraTurns[0])?.alive) g.extraTurns.shift();
    if (g.extraTurns?.length) {
      g.turn = g.extraTurns.shift();
      extra = true;
      continue;
    }
    extra = false;
    const next = ctx.order((normalSeat+1) % g.players.length)[0];
    if (next === undefined) throw new Error('牌桌没有存活座位');
    const rank = i => (i - g.first + g.players.length) % g.players.length;
    if (rank(next) <= rank(normalSeat)) g.round++;
    g.turn = next;
  }
}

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

export function decisionTimeoutMs(g) {
  if (g.prompt?.kind === 'heroSelection') return 60_000;
  if (g.prompt?.kind === 'discard') return 30_000;
  if (g.prompt?.kind === 'wuxieResponse') return 10_000;
  return 20_000;
}

export function pendingHeroSeats(g) {
  return g.prompt?.offers ? Array.from(g.prompt.offers.keys()) : [];
}

function optionsForSeat(prompt, seat) {
  if (prompt?.offers) return prompt.offers.get(seat);
  return prompt && prompt.seat === seat ? prompt.options : null;
}

export function timeoutChoice(g, seat = g.prompt?.seat) {
  const prompt = g.prompt;
  const options = optionsForSeat(prompt, seat);
  if (g.over || !options?.length) return null;
  if (prompt.cardSelection) {
    return prompt.cardSelection.cancelLabel ? [] : selectCards(options, prompt.cardSelection);
  }
  const values = options.map(option => option.value);
  for (const value of [prompt.timeoutValue, 'end', 'pass', 'no', 'done', 'cancel']) {
    if (values.includes(value)) return value;
  }
  // A required target, card or faction must advance the current selection.
  return values.find(value => value !== 'back' && value !== 'undo') ?? values[0];
}

export function createGame(mode='duel', capacity=mode === 'identity' ? 8 : mode === 'landlord' ? 3 : 2) {
  if (!Object.hasOwn(modeSizes,mode) || !modeSizes[mode].includes(capacity)) throw new Error('模式与人数不匹配');
  const players = Array.from({length:capacity},(_,seat) => ({
    seat, alive:true, hp:0, maxHp:0, hand:[], equip:[], judges:[], hero:null, skinId:'classic', role:null, linked:false, flipped:false, marks:{}, turnMarks:{}, piles:{}, extraSkills:[], disabledSkills:[]
  }));
  const g = {mode,players,voiceGameId:randomUUID(),deck:shuffle(createDeck(mode)),discard:[],turn:null,first:null,round:0,phase:phaseNames.setup,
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
    sessions.get(g).ctx.log(seatLabel + '操作超时，系统已自动处理。');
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
    for(const pile of state?.piles || []) piles.push({label:pile.label,cards:pile.cards.map(visibleCard)});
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
  const actor = ownOptions ? seat : pendingSeats.length > 1 ? null : g.prompt?.seat ?? null;
  return {voiceGameId:g.voiceGameId,voiceEvents:(g.voiceEvents||[]).map(e=>({...e})),mode:g.mode,phase:g.setupStage === 'bid' ? '叫地主' : g.phase,setupStage:g.setupStage ?? null,draft,round:g.round,turn:g.turn,deckCount:g.deck.length,discardCount:g.discard.length,
    cardSoundEvents:(g.cardSoundEvents || []).map(event => ({...event})),
    players,hand:g.players[seat].hand.map(c=>visibleCard(ctx.cardFace(seat,c,'hand'))),promptId:g.prompt ? g.promptId : null,prompt:ownOptions ? g.prompt.prompt : null,
    promptKind:ownOptions ? g.prompt.kind : undefined, response:ownOptions ? g.prompt.response : undefined,
    cardSelection:ownOptions && g.prompt.cardSelection ? {...g.prompt.cardSelection} : undefined,
    discardRequired:ownOptions && g.prompt.kind === 'discard' ? g.prompt.cardSelection.min : undefined,
    options:ownOptions?.map(o => o.targetChoices ? {...o,targetChoices:o.targetChoices.map(to=>({...to}))} : {...o}) || [],
    actor,recent:(g.recent || []).map(card => ({...card})),log:[...g.log],winners:[...g.winners]};
}
