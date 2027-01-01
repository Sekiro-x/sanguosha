import { cardInfo, isBlack, key } from './catalog.mjs';
import { armor, discardable, equipment, handMaterial, has, heldFace, materialsOf, recastChoice, targetChoice, tianyi, zoneCards } from './helpers.mjs';

export const targetedCards = new Set(['sha','juedou','shunshou','guohe','jiedao','huogong','lebu','bingliang','shandian']);

export function canSlash(ctx,from,to,ignoreRange=false,card=null) {
  if(!ctx.p(from)?.alive||!ctx.p(to)?.alive)return false;
  card??={kind:'sha',virtual:true,subcards:[]};
  const fast=card && (tianyi(ctx,from)==='win' || ctx.ignoresSlashRange?.(from,to,card));
  return from!==to && ctx.p(to).alive && ctx.cardTargetAllowed?.(from,to,card)!==false && (ignoreRange || card.ignoreDistance || fast || ctx.ignoresCardDistance?.(from,to,card) || (ctx.inAttackRange?.(from,to) ?? ctx.distance(from,to)<=ctx.range(from))) &&
    !(has(ctx,to,'kongcheng') && !ctx.p(to).hand.length);
}

export function trickAllowed(ctx,seat,target,card,opts={}) {
  const kind=key(card), p=ctx.p(target);
  if(ctx.cardTargetAllowed?.(seat,target,card)===false) return false;
  if(cardInfo[kind]?.type==='delay' && ctx.canReceiveDelay?.(target,card)===false) return false;
  if(has(ctx,target,'weimu') && isBlack(card)) return false;
  if(kind==='juedou' && has(ctx,target,'kongcheng') && !p.hand.length) return false;
  if(['shunshou','lebu'].includes(kind) && has(ctx,target,'qianxun')) return false;
  if(['lebu','bingliang','shandian'].includes(kind) && p.judges.some(c=>c.kind===kind)) return false;
  if(['bingliang','shunshou'].includes(kind) && !opts.ignoreRange && !opts.ignoreDistance && !card.ignoreDistance && !has(ctx,seat,'qicai') && !has(ctx,seat,'jieQicai') && !ctx.ignoresCardDistance?.(seat,target,card) && ctx.distance(seat,target)>1) {
    if (!(kind==='bingliang' && has(ctx,seat,'duanliang') && p.hand.length>=ctx.p(seat).hand.length)) return false;
  }
  return true;
}

export function targetsFor(ctx,seat,card,opts={}) {
  const kind=key(card), alive=ctx.alive();
  if(kind==='sha') {
    const withinLimit=opts.noLimit || !ctx.g.inPlay || ctx.freeSlash?.(seat,card) || (ctx.p(seat).turnMarks.sha||0)<slashLimit(ctx,seat);
    const legal=alive.filter(i=>(withinLimit || ctx.ignoresCardLimit?.(seat,i,card)) && canSlash(ctx,seat,i,opts.ignoreRange||opts.ignoreDistance,card));
    if(opts.target!=null && opts.declaredTarget===opts.target && opts.target!==seat && ctx.p(opts.target)?.alive && (withinLimit || ctx.ignoresCardLimit?.(seat,opts.target,card)) && ctx.cardTargetAllowed?.(seat,opts.target,card)!==false && !legal.includes(opts.target)) legal.push(opts.target);
    return legal;
  }
  const others=alive.filter(i=>trickAllowed(ctx,seat,i,card,opts));
  if(['wanjian','nanman','taoyuan','wugu'].includes(kind))return others.filter(i=>(!opts.singleTarget||i===opts.target)&&(['taoyuan','wugu'].includes(kind)||i!==seat));
  if(kind==='huogong'){
    const paid=new Set(materialsOf(card).map(c=>c.id));
    return others.filter(i=>ctx.p(i).hand.some(c=>!paid.has(c.id)));
  }
  if(kind==='tiesuo') return others;
  if(kind==='lebu' && card.limu) return others.filter(i=>i===seat);
  if(kind==='shandian') return others.filter(i=>i===seat);
  return others.filter(i=>i!==seat).filter(i=>{
    if(kind==='guohe') return zoneCards(ctx.p(i),true).some(c=>discardable(ctx,seat,i,c));
    if(kind==='shunshou') return zoneCards(ctx.p(i),true).length>0;
    if(kind==='jiedao') return equipment(ctx.p(i),'weapon') && alive.some(t=>canSlash(ctx,i,t));
    return true;
  });
}

export function useTargets(ctx,seat,card,opts) {
  const seats = targetsFor(ctx,seat,card,opts);
  return opts.targetFilter ? seats.filter(opts.targetFilter) : seats;
}

export function slashLimit(ctx,seat) {
  return ctx.shaLimit?.(seat) ?? (armor(ctx,seat,'zhuge')||has(ctx,seat,'paoxiao')?Infinity:1);
}

export function playOption(ctx,seat,card) {
  const option = {value:'card:'+card.id, label:ctx.label(card), card:card.id};
  const kind = key(card);
  if (targetedCards.has(kind) || kind === 'tiesuo') {
    const user=ctx.cardPlayAs?.(seat,card)??seat;
    option.targetChoices = targetsFor(ctx,user,card,{noLimit:user!==seat&&ctx.g.turn!==user}).map(i=>targetChoice(ctx,i));
    if (kind === 'tiesuo' && !card.virtual) option.targetChoices.push(recastChoice);
  }
  return option;
}

export function canAddTarget(ctx,from,to,card,targets=[]) {
  if(targets.includes(to) || !ctx.p(to)?.alive || ctx.cardTargetAllowed?.(from,to,card)===false) return false;
  const kind=key(card);
  if(['sha','guohe','shunshou','jiedao','huogong','juedou','tiesuo','lebu','bingliang','shandian'].includes(kind))
    return targetsFor(ctx,from,card,{noLimit:true}).includes(to);
  if(kind==='tao') return ctx.p(to).hp<ctx.p(to).maxHp;
  if(kind==='taoyuan'||kind==='wugu'||kind==='wuzhong'||kind==='jiu') return trickAllowed(ctx,from,to,card);
  return false;
}

export function playable(ctx,seat,card,opts={}) {
  card=heldFace(ctx,seat,card);
  if(!opts.resolvedUser){
    const user=opts.user??ctx.cardPlayAs?.(seat,card)??seat;
    if(user!==seat){
      if(ctx.cardAllowed?.(seat,card,'use')===false||(ctx.handBlocked?.(seat)&&materialsOf(card).some(c=>handMaterial(ctx,seat,c))))return false;
      return playable(ctx,user,card,{...opts,resolvedUser:true,noLimit:opts.noLimit||ctx.g.turn!==user});
    }
  }
  const kind=key(card), p=ctx.p(seat);
  if(!p?.alive || !cardInfo[kind] || ctx.cardAllowed?.(seat,card,'use')===false) return false;
  if(cardInfo[kind].type==='equip' && ctx.canEquip?.(seat,card)===false) return false;
  if((ctx.handBlocked?.(seat) ?? p.marks?.jieHandBan) && materialsOf(card).some(c=>handMaterial(ctx,seat,c))) return false;
  if(targetedCards.has(kind)) {
    if(kind==='sha' && tianyi(ctx,seat)==='lose') return false;
    const valid=useTargets(ctx,seat,card,opts);
    return opts.target==null?valid.length>0:valid.includes(opts.target);
  }
  if(['wanjian','nanman','taoyuan','wugu'].includes(kind)) {
    return useTargets(ctx,seat,card,opts).length>0;
  }
  if(kind==='tiesuo') {
    if(opts.target != null) return useTargets(ctx,seat,card,opts).includes(opts.target);
    return (!opts.noRecast && !opts.virtual && !card.virtual) || useTargets(ctx,seat,card,opts).length>0;
  }
  const selfTarget=opts.singleTarget && opts.target!=null ? opts.target : seat;
  if(opts.targetFilter && !opts.targetFilter(kind==='tao'?(opts.healTarget??selfTarget):selfTarget))return false;
  if(kind==='jiu') return !!ctx.p(selfTarget)?.alive && ctx.cardTargetAllowed?.(seat,selfTarget,card)!==false && (opts.noLimit || !(p.turnMarks.jiu>=1) || ctx.ignoresCardLimit?.(seat,selfTarget,card));
  if(kind==='tao') {const to=opts.healTarget??selfTarget;return ctx.p(to)?.alive&&ctx.p(to).hp<ctx.p(to).maxHp&&ctx.cardTargetAllowed?.(seat,to,card)!==false;}
  if(kind==='wuzhong' && opts.singleTarget) return !!ctx.p(selfTarget)?.alive && trickAllowed(ctx,seat,selfTarget,card);
  return kind!=='shan' && kind!=='wuxie';
}
