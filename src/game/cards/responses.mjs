import { cardNames, isBlack, isRed } from './catalog.mjs';
import { armor, armorDisabled, cardChoice, equipment, finishUsedCard, handCountAtUse, has, heldFace, hook, materialsOf, pass, releaseMaterials, spearFirstCards, spearMaterials, tianyi, usableHand, virtualCard } from './helpers.mjs';
import { judge } from './judgment.mjs';

export function equivalents(ctx,seat,kind) {
  const p=ctx.p(seat), hand=usableHand(ctx,seat).map(card=>heldFace(ctx,seat,card));
  const results=hand.filter(c=>c.kind===kind).map(card=>({card}));
  function add(cards,skill) {
    for(const card of cards) if(!results.some(r=>r.card.id===card.id)) results.push({card,skill});
  }
  if(kind==='wuxie' && has(ctx,seat,'kanpo')) add(hand.filter(isBlack),'看破');
  if(kind==='sha' && has(ctx,seat,'wusheng')) add([...hand,...p.equip].filter(isRed),'武圣');
  if(kind==='shan' && has(ctx,seat,'qingguo')) add(hand.filter(isBlack),'倾国');
  if(has(ctx,seat,'longdan') && ['sha','shan'].includes(kind)) add(hand.filter(c=>c.kind===(kind==='sha'?'shan':'sha')),'龙胆');
  if(kind==='tao' && ctx.g.turn!==seat && has(ctx,seat,'jijiu')) add([...hand,...p.equip].filter(isRed),'急救');
  return results;
}

export function* useDodge(ctx,seat,card,fromHand,againstCard,supplied=false,responseTo) {
  const handCountBefore=handCountAtUse(ctx,seat,card);
  try {
    if(ctx.flush) yield* ctx.flush();
    ctx.log(ctx.name(seat)+'使用【闪】响应【杀】。');
    // 护驾的闪已由提供者打出，主公视为使用时不重复报牌。
    yield* hook(ctx,'useCard',seat,{card,targets:[],fromHand,handCountBefore,responseUse:true,responseTo:responseTo??card.responseTo,againstCard,skipCardSound:supplied});
  } finally {
    const discardedMaterials=yield* finishUsedCard(ctx,seat,card);
    if(!ctx.g.over) yield* hook(ctx,'cardFinished',seat,{card,targets:[],discardedMaterials,againstCard});
  }
  return card;
}

export function* respond(ctx,seat,kind,message,opts={}) {
  const p=ctx.p(seat);
  if(opts.againstCard?.annualNoResponse?.includes(seat)||opts.againstCard?.cannotRespondSeats?.includes(seat))return null;
  if(!p.alive || (kind==='sha' && opts.forUse && !opts.provider && tianyi(ctx,seat)==='lose')) return null;
  const data={kind,message,card:null,cancelled:false,source:opts.source??null,allowLord:opts.allowLord!==false,forUse:!!opts.forUse,againstCard:opts.againstCard,againstSeat:opts.againstSeat,provider:!!opts.provider,useDodge:!!opts.useDodge};
  yield* hook(ctx,'beforeRespond',seat,data);
  if(data.cancelled)return null;
  if(data.card) return opts.useDodge ? yield* useDodge(ctx,seat,data.card,false,opts.againstCard,true,opts.againstSeat??opts.source) : data.card;
  const mode=opts.forUse || opts.useDodge ? 'use':'respond';
  const allowed=c=>ctx.cardAllowed?.(seat,c,mode)!==false;
  const denyPeach=opts.blockSelfPeach&&kind==='tao';
  const matches=(denyPeach?[]:equivalents(ctx,seat,kind)).filter(({card,skill})=>allowed(skill?virtualCard(kind,[card]):card));
  if(opts.selfWine) {
    for(const card of usableHand(ctx,seat).map(c=>heldFace(ctx,seat,c)).filter(c=>c.kind==='jiu' && allowed(c))) {
      const same=matches.findIndex(option=>option.card.id===card.id);
      if(same>=0) matches.splice(same,1);
      matches.push({card});
    }
  }
  const packs=(ctx.responseChoices?.(seat,kind,opts) ?? []).filter(x=>!denyPeach || /酒|醇醪|酒诗/.test(x.option.label));
  const choices=matches.map(({card,skill})=>({...cardChoice(ctx,card),label:(skill?'【'+skill+'】':'')+ctx.label(card)}));
  choices.push(...packs.map(entry=>entry.option));
  const spear=kind==='sha' && armor(ctx,seat,'zhangba') && spearFirstCards(usableHand(ctx,seat),allowed).length>0;
  if(spear) choices.push({value:'spear',label:'丈八蛇矛 · 两张手牌当杀'});
  const bagua=kind==='shan' && !opts.ignoreArmor && !armorDisabled(ctx,seat) && (armor(ctx,seat,'bagua') || (!equipment(p,'armor')&&has(ctx,seat,'bazhen')));
  if(bagua) choices.push({value:'bagua',label:'八卦阵 · 判定'});
  if(!choices.length) return null;
  const selected=yield* ctx.choose(seat,message,[...choices,pass],{
    kind:kind==='wuxie' ? 'wuxieResponse' : 'action',
    response:{kind, target:opts.rescueTarget ?? opts.target, counter:opts.counter}
  });
  if(selected==='pass') return null;
  const module=packs.find(entry=>entry.option.value===selected);
  // 响应使用的杀先支付素材，再为方天画戟选择额外目标。
  const handBeforeUse=p.hand.map(c=>c.id);
  let result;
  if(module) {
    result=yield* ctx.withLossReason(seat,mode,function*(){return yield* module.rules.respondSkill(ctx,seat,module.kind,selected,opts);});
    if(!result) return yield* respond(ctx,seat,kind,message,{...opts,allowLord:false});
  } else if(selected==='bagua') {
    if(!equipment(p,'armor')) ctx.voice?.(seat,'bazhen');
    if(!isRed(yield* judge(ctx,seat,'八卦阵'))) return yield* respond(ctx,seat,kind,message,{...opts,ignoreArmor:true,allowLord:false});
    result=virtualCard('shan',[]);
  } else if(selected==='spear') {
    const costs=yield* spearMaterials(ctx,seat,allowed,false);
    for(const material of costs) ctx.remove(material,undefined,mode);
    result=virtualCard('sha',costs);
  } else {
    const {card,skill}=matches.find(x=>x.card.id===selected);
    if(skill) ctx.voice?.(seat,skill);
    ctx.remove(card,undefined,mode);
    result=skill?virtualCard(kind,[card]):card;
  }
  ctx.cardCommitted?.(seat);
  if(opts.forUse || opts.useDodge) result={...result,responseHandCount:handBeforeUse.length,responseTo:opts.againstSeat??opts.source};
  if(opts.againstCard && opts.againstSeat!=null) yield* hook(ctx,'cardRespondedTo',opts.againstSeat,{other:seat,card:opts.againstCard,response:result});
  if(opts.useDodge) {
    const materials=materialsOf(result);
    return yield* useDodge(ctx,seat,result,!!materials.length && materials.every(c=>handBeforeUse.includes(c.id)),opts.againstCard);
  }
  if(opts.forUse && !opts.provider) {
    const materials=result.subcards || (result.id ? [result] : []);
    if(kind==='sha' && handBeforeUse.length && materials.length===handBeforeUse.length && materials.every(c=>handBeforeUse.includes(c.id))) {
      return {...result,subcards:materials,lastHandFrom:seat};
    }
    return result;
  }
  try {
    if(ctx.flush) yield* ctx.flush();
    ctx.log(ctx.name(seat)+'响应了【'+(cardNames[result.kind]||result.kind)+'】。');
    const materials=materialsOf(result);
    // 激将代为提供的杀若随后要使用，等最终属性确定后再报牌。
    yield* hook(ctx,'respondCard',seat,{card:result,kind,source:opts.source,responseTo:opts.againstSeat??opts.source,againstCard:opts.againstCard,skipCardSound:!!opts.forUse,provider:!!opts.provider,forUse:!!opts.forUse,useDodge:!!opts.useDodge,fromHand:!!materials.length && materials.every(c=>handBeforeUse.includes(c.id))});
    if(opts.forUse&&opts.provider)yield* hook(ctx,'respondFinished',seat,{card:result,discardedMaterials:[],provider:true,forUse:true});
  } catch(error) {
    if(opts.forUse) releaseMaterials(ctx,result,'respond',seat);
    throw error;
  } finally {
    if(!opts.forUse) {
      const discardedMaterials=releaseMaterials(ctx,result,'respond',seat);
      if(!ctx.g.over) yield* hook(ctx,'respondFinished',seat,{card:result,discardedMaterials});
    }
  }
  return result;
}
