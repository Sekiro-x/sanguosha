import { randomInt } from 'node:crypto';
import { equipmentSlot, isBlack, isRed, key } from './catalog.mjs';

export const armor = (ctx, seat, kind) => (ctx.activeEquipment?.(seat)??ctx.p(seat).equip).some(c => key(c) === kind);

export const has = (ctx, seat, skill) => seat != null && ctx.has(seat, skill);

export const equipment = (p, slot) => p.equip.find(c => equipmentSlot(c) === slot);

export const usableHand = (ctx,seat) => (ctx.handBlocked?.(seat) ?? ctx.p(seat).marks?.jieHandBan) ? [] : ctx.p(seat).hand;

export const zoneCards = (p, judges = false) => [...p.hand, ...p.equip, ...(judges ? p.judges : [])];

export const cardChoice = (ctx, card) => ({value:card.id, card:card.id, label:ctx.label(card)});

export const targetChoice = (ctx, seat) => ({value:String(seat), target:seat, label:ctx.name(seat)});

export const pass = {value:'pass', label:'放弃'};

export const cancelUse = {value:'cancel', label:'取消用牌'};

export const recastChoice = {value:'recast', label:'重铸 · 弃置并摸一张牌'};

export const optionsFor = (ctx, cards) => cards.map(c => cardChoice(ctx,c));

export const materialsOf = card => card.subcards || (card.id ? [card] : []);

export function effectRepetitions(declaration,target){
  const total=Number(declaration.effectCount),extra=Number(declaration.extraTargetEffects?.[target]);
  return (Number.isFinite(total)?Math.max(1,Math.floor(total)):1)+(Number.isFinite(extra)?Math.max(0,Math.floor(extra)):0);
}

export function handMaterial(ctx,seat,material) {
  if(ctx.p(seat).hand.some(c=>c.id===material.id)) return true;
  return !!ctx.removedFromHand?.(seat,material.id) && !ctx.isPlaced(material.id);
}

export function usedFromHand(ctx,seat,card) {
  const materials=materialsOf(card);
  return !!materials.length && materials.every(c=>handMaterial(ctx,seat,c));
}

export function handCountAtUse(ctx,seat,card) {
  return card.responseHandCount ?? ctx.p(seat).hand.length + materialsOf(card).filter(material=>
    !ctx.p(seat).hand.some(held=>held.id===material.id) && ctx.removedFromHand?.(seat,material.id) && !placed(ctx,material.id)).length;
}

export const discardable = (ctx,by,owner,card) => ctx.canDiscard?.(by,owner,card) ?? true;

export function tianyi(ctx,seat) {
  return ctx.g.turn===seat && ctx.g.inPlay ? ctx.p(seat).turnMarks.tianyi : null;
}

export function armorDisabled(ctx,target,source,card) {
  if(ctx.armorIgnored?.(source,target,card)) return true;
  const actor=ctx.g.turn;
  return ctx.g.inPlay && actor!=null && ctx.p(actor).turnMarks.wuqianTargets?.includes(target);
}

export function heldFace(ctx,seat,card) {
  if (!card || card.virtual || card.originalKind || card.originalSuit) return card;
  const p=ctx.p(seat);
  const inHand=p.hand.some(c=>c.id===card.id);
  return ctx.cardFace?.(seat,card,inHand?'hand':'equip') ?? card;
}

export function* heal(ctx, seat, n=1,opts={}) {
  if (ctx.recover) { yield* ctx.recover(seat,n,opts); return; }
  const p = ctx.p(seat), before = p.hp;
  p.hp = Math.min(p.maxHp,p.hp+n);
  if (p.hp > before) ctx.log(ctx.name(seat)+'回复了 '+(p.hp-before)+' 点体力。');
}

export function* chooseBeforeCost(ctx, seat, prompt, choices, cancellable) {
  if (cancellable) return yield* ctx.choose(seat,prompt,[...choices,cancelUse],{timeoutValue:'cancel'});
  return yield* ctx.choose(seat,prompt,choices);
}

export function* chooseTarget(ctx, seat, seats, prompt, fixed, cancellable = false) {
  if (fixed != null) {
    if (!seats.includes(fixed)) throw new Error('目标选择无效。');
    return fixed;
  }
  if (!seats.length) throw new Error('没有合法目标。');
  if (seats.length === 1 && !cancellable) return seats[0];
  const choice = yield* chooseBeforeCost(ctx,seat,prompt,seats.map(i=>targetChoice(ctx,i)),cancellable);
  return choice === 'cancel' ? null : Number(choice);
}

export function* optional(ctx, seat, message, label='发动') {
  return (yield* ctx.choose(seat,message,[{value:'yes',label},pass])) === 'yes';
}

export function* hook(ctx, type, seat, data) {
  if (seat != null && ctx.hook) yield* ctx.hook(type,seat,data);
  return data;
}

export function* selectZone(ctx, chooser, owner, message, withJudges=false, gain=false) {
  const p=ctx.p(owner), isOwn=chooser===owner;
  const visible = [...(isOwn?p.hand:[]),...p.equip,...(withJudges?p.judges:[])].filter(c=>gain || discardable(ctx,chooser,owner,c));
  const choices=optionsFor(ctx,visible);
  const hidden = isOwn ? [] : p.hand.filter(c=>gain || discardable(ctx,chooser,owner,c));
  if (hidden.length) choices.unshift({value:'hidden',label:'随机一张手牌'});
  if (!choices.length) return null;
  const selected=choices.length===1 ? choices[0].value : yield* ctx.choose(chooser,message,choices);
  return selected==='hidden' ? hidden[randomInt(hidden.length)] : visible.find(c=>c.id===selected);
}

export function* moveSelected(ctx,chooser,target,message,judges=false,gain=false) {
  const card=yield* selectZone(ctx,chooser,target,message,judges,gain);
  if (!card) return;
  if (gain) {ctx.remove(card,chooser);ctx.gain(chooser,asPrinted(card));}
  else {ctx.discard(asPrinted(card),chooser);ctx.log(ctx.name(target)+'的'+ctx.label(asPrinted(card))+'被弃置。');}
  if(ctx.flush) yield* ctx.flush();
}

export function virtualCard(kind, cards) {
  const only=cards.length===1?cards[0]:null;
  let color=null;
  if(cards.length && cards.every(isRed)) color='red';
  if(cards.length && cards.every(isBlack)) color='black';
  return {kind,suit:only?.suit??null,rank:only?.rank??null,color,virtual:true,subcards:cards};
}

export function releaseMaterials(ctx,card,reason='use',seat) {
  const materials=card.subcards || (card.id ? [card] : []);
  const discarded=[];
  for(const material of materials) {
    if(material.id && !placed(ctx,material.id)) {
      const base=asPrinted(material);
      const physical=ctx.printed?.(base) ?? base;
      ctx.discard(physical,seat,reason);
      discarded.push(physical);
    }
  }
  return discarded;
}

export function* finishUsedCard(ctx,seat,card,payment=card) {
  const materials=materialsOf(payment).filter(c=>c.id && !placed(ctx,c.id));
  if(materials.length && !ctx.g.over) {
    const placement={card,materials,destination:'discard',cancelled:false};
    yield* hook(ctx,'beforeCardPlacement',seat,placement);
    if(placement.cancelled) return [];
  }
  return releaseMaterials(ctx,payment,'use',seat);
}

export function genderOf(ctx,seat) { const p=ctx.p(seat);return ctx.gender?.(seat) || p.gender || p.sex; }

export function asPrinted(card) {
  if(!card.originalKind && !card.originalSuit) return card;
  const {originalKind,originalNature,originalSuit,...physical}=card;
  return {...physical,kind:originalKind||card.kind,suit:originalSuit||card.suit,nature:originalKind?originalNature:card.nature};
}

export function placed(ctx,id) {
  if (ctx.isPlaced) return ctx.isPlaced(id);
  return ctx.g.players.some(p=>zoneCards(p,true).some(c=>c.id===id)) || ctx.g.deck.some(c=>c.id===id) || ctx.g.discard.some(c=>c.id===id);
}

export function spearFirstCards(hand,allowed) {
  return hand.filter(first=>hand.some(second=>second!==first && allowed(virtualCard('sha',[first,second]))));
}

export function* spearMaterials(ctx,seat,allowed,cancellable) {
  const available=usableHand(ctx,seat);
  const firstChoices=spearFirstCards(available,allowed);
  const costs=yield* ctx.chooseCards(seat,'丈八蛇矛 · 选择两张手牌当杀',firstChoices,{
    min:2,max:2,cancelLabel:cancellable?'取消':undefined,
    compatible:(a,b)=>allowed(virtualCard('sha',[a,b]))
  });
  return costs.length ? costs : null;
}
