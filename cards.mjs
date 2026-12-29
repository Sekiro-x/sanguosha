import { randomInt } from 'node:crypto';

const catalog = {};
function register(type, entries, slot) {
  for (const [kind, value] of Object.entries(entries)) {
    const [name, range] = Array.isArray(value) ? value : [value];
    catalog[kind] = { name, type, ...(slot && { slot }), ...(range && { range }) };
  }
}
register('basic', { sha:'杀', shan:'闪', tao:'桃', jiu:'酒' });
register('trick', { juedou:'决斗', nanman:'南蛮入侵', wanjian:'万箭齐发', wugu:'五谷丰登', taoyuan:'桃园结义', wuzhong:'无中生有', guohe:'过河拆桥', shunshou:'顺手牵羊', jiedao:'借刀杀人', wuxie:'无懈可击', huogong:'火攻', tiesuo:'铁索连环' });
register('delay', { lebu:'乐不思蜀', bingliang:'兵粮寸断', shandian:'闪电' });
register('equip', { zhuge:['诸葛连弩',1], cixiong:['雌雄双股剑',2], qinggang:['青釭剑',2], qinglong:['青龙偃月刀',3], zhangba:['丈八蛇矛',3], guanshi:['贯石斧',3], fangtian:['方天画戟',4], qilin:['麒麟弓',5], hanbing:['寒冰剑',2], guding:['古锭刀',2], zhuque:['朱雀羽扇',4] }, 'weapon');
register('equip', { bagua:'八卦阵', renwang:'仁王盾', tengjia:'藤甲', baiyin:'白银狮子' }, 'armor');
register('equip', { chitu:'赤兔', dayuan:'大宛', zixing:'紫骍' }, 'offhorse');
register('equip', { jueying:'绝影', dilu:'的卢', zhuahuang:'爪黄飞电', hualiu:'骅骝' }, 'defhorse');
register('equip', { piliche:'霹雳车',dagongche:'大攻车' }, 'treasure');
catalog.dagongche.destroyOnLeaveEquip=true;
register('equip', {heroWeapon:['武将牌',1]}, 'weapon');
register('equip', {qyhunduwanbi:['混毒弯匕',1],qytianleiren:['天雷刃',4],qyshuibojian:['水波剑',2],qyhongduanqiang:['红缎枪',3],qyliecuidao:['烈淬刀',2]}, 'weapon');
for(const kind of ['qyhunduwanbi','qytianleiren','qyshuibojian','qyhongduanqiang','qyliecuidao'])catalog[kind].destroyOnDiscard=true;
const aliases = { zhugeliannu:'zhuge', zhuahuangfeidian:'zhuahuang', baiyinshizi:'baiyin', qinggangjian:'qinggang' };
for (const [alias, kind] of Object.entries(aliases)) catalog[alias] = catalog[kind];
export const cardInfo = Object.assign(kind => catalog[kind], catalog);
export const cardNames = Object.fromEntries(Object.entries(catalog).map(([key, data]) => [key, data.name]));
export const isRed = card => card?.color === 'red' || card?.suit === 'heart' || card?.suit === 'diamond';
const isBlack = card => card?.color === 'black' || card?.suit === 'spade' || card?.suit === 'club';
const suitNames = {spade:'黑桃', heart:'红桃', diamond:'方块', club:'梅花'};
const key = card => aliases[card?.kind] || card?.kind;
const armor = (ctx, seat, kind) => (ctx.activeEquipment?.(seat)??ctx.p(seat).equip).some(c => key(c) === kind);
const has = (ctx, seat, skill) => seat != null && ctx.has(seat, skill);
export const equipmentSlot = card => card.slotOverride ?? cardInfo[card.kind]?.slot;
const equipment = (p, slot) => p.equip.find(c => equipmentSlot(c) === slot);
const usableHand = (ctx,seat) => (ctx.handBlocked?.(seat) ?? ctx.p(seat).marks?.jieHandBan) ? [] : ctx.p(seat).hand;
const zoneCards = (p, judges = false) => [...p.hand, ...p.equip, ...(judges ? p.judges : [])];
const cardChoice = (ctx, card) => ({value:card.id, card:card.id, label:ctx.label(card)});
const targetChoice = (ctx, seat) => ({value:String(seat), target:seat, label:ctx.name(seat)});
const pass = {value:'pass', label:'放弃'};
const cancelUse = {value:'cancel', label:'取消用牌'};
const recastChoice = {value:'recast', label:'重铸 · 弃置并摸一张牌'};
const targetedCards = new Set(['sha','juedou','shunshou','guohe','jiedao','huogong','lebu','bingliang','shandian']);
const optionsFor = (ctx, cards) => cards.map(c => cardChoice(ctx,c));
const materialsOf = card => card.subcards || (card.id ? [card] : []);
function effectRepetitions(declaration,target){
  const total=Number(declaration.effectCount),extra=Number(declaration.extraTargetEffects?.[target]);
  return (Number.isFinite(total)?Math.max(1,Math.floor(total)):1)+(Number.isFinite(extra)?Math.max(0,Math.floor(extra)):0);
}
function handMaterial(ctx,seat,material) {
  if(ctx.p(seat).hand.some(c=>c.id===material.id)) return true;
  return !!ctx.removedFromHand?.(seat,material.id) && !ctx.isPlaced(material.id);
}
function usedFromHand(ctx,seat,card) {
  const materials=materialsOf(card);
  return !!materials.length && materials.every(c=>handMaterial(ctx,seat,c));
}
function handCountAtUse(ctx,seat,card) {
  return card.responseHandCount ?? ctx.p(seat).hand.length + materialsOf(card).filter(material=>
    !ctx.p(seat).hand.some(held=>held.id===material.id) && ctx.removedFromHand?.(seat,material.id) && !placed(ctx,material.id)).length;
}
const discardable = (ctx,by,owner,card) => ctx.canDiscard?.(by,owner,card) ?? true;
function tianyi(ctx,seat) {
  return ctx.g.turn===seat && ctx.g.inPlay ? ctx.p(seat).turnMarks.tianyi : null;
}
export function armorDisabled(ctx,target,source,card) {
  if(ctx.armorIgnored?.(source,target,card)) return true;
  const actor=ctx.g.turn;
  return ctx.g.inPlay && actor!=null && ctx.p(actor).turnMarks.wuqianTargets?.includes(target);
}
function canSlash(ctx,from,to,ignoreRange=false,card=null) {
  if(!ctx.p(from)?.alive||!ctx.p(to)?.alive)return false;
  card??={kind:'sha',virtual:true,subcards:[]};
  const fast=card && (tianyi(ctx,from)==='win' || ctx.ignoresSlashRange?.(from,to,card));
  return from!==to && ctx.p(to).alive && ctx.cardTargetAllowed?.(from,to,card)!==false && (ignoreRange || card.ignoreDistance || fast || ctx.ignoresCardDistance?.(from,to,card) || (ctx.inAttackRange?.(from,to) ?? ctx.distance(from,to)<=ctx.range(from))) &&
    !(has(ctx,to,'kongcheng') && !ctx.p(to).hand.length);
}
function heldFace(ctx,seat,card) {
  if (!card || card.virtual || card.originalKind || card.originalSuit) return card;
  const p=ctx.p(seat);
  const inHand=p.hand.some(c=>c.id===card.id);
  return ctx.cardFace?.(seat,card,inHand?'hand':'equip') ?? card;
}
function* heal(ctx, seat, n=1,opts={}) {
  if (ctx.recover) { yield* ctx.recover(seat,n,opts); return; }
  const p = ctx.p(seat), before = p.hp;
  p.hp = Math.min(p.maxHp,p.hp+n);
  if (p.hp > before) ctx.log(ctx.name(seat)+'回复了 '+(p.hp-before)+' 点体力。');
}
function* chooseBeforeCost(ctx, seat, prompt, choices, cancellable) {
  if (cancellable) return yield* ctx.choose(seat,prompt,[...choices,cancelUse],{timeoutValue:'cancel'});
  return yield* ctx.choose(seat,prompt,choices);
}
function* chooseTarget(ctx, seat, seats, prompt, fixed, cancellable = false) {
  if (fixed != null) {
    if (!seats.includes(fixed)) throw new Error('目标选择无效。');
    return fixed;
  }
  if (!seats.length) throw new Error('没有合法目标。');
  if (seats.length === 1 && !cancellable) return seats[0];
  const choice = yield* chooseBeforeCost(ctx,seat,prompt,seats.map(i=>targetChoice(ctx,i)),cancellable);
  return choice === 'cancel' ? null : Number(choice);
}
function* optional(ctx, seat, message, label='发动') {
  return (yield* ctx.choose(seat,message,[{value:'yes',label},pass])) === 'yes';
}
function* hook(ctx, type, seat, data) {
  if (seat != null && ctx.hook) yield* ctx.hook(type,seat,data);
  return data;
}
export function* loseEquipment(ctx, seat, card) {
  if (!ctx.p(seat).equip.some(c=>c.id===card.id)) return;
  ctx.remove(card);
  if(ctx.flush) yield* ctx.flush();
}
function* selectZone(ctx, chooser, owner, message, withJudges=false, gain=false) {
  const p=ctx.p(owner), isOwn=chooser===owner;
  const visible = [...(isOwn?p.hand:[]),...p.equip,...(withJudges?p.judges:[])].filter(c=>gain || discardable(ctx,chooser,owner,c));
  const choices=optionsFor(ctx,visible);
  const hidden = isOwn ? [] : p.hand.filter(c=>gain || discardable(ctx,chooser,owner,c));
  if (hidden.length) choices.unshift({value:'hidden',label:'随机一张手牌'});
  if (!choices.length) return null;
  const selected=choices.length===1 ? choices[0].value : yield* ctx.choose(chooser,message,choices);
  return selected==='hidden' ? hidden[randomInt(hidden.length)] : visible.find(c=>c.id===selected);
}
function* moveSelected(ctx,chooser,target,message,judges=false,gain=false) {
  const card=yield* selectZone(ctx,chooser,target,message,judges,gain);
  if (!card) return;
  if (gain) {ctx.remove(card,chooser);ctx.gain(chooser,asPrinted(card));}
  else {ctx.discard(asPrinted(card),chooser);ctx.log(ctx.name(target)+'的'+ctx.label(asPrinted(card))+'被弃置。');}
  if(ctx.flush) yield* ctx.flush();
}
export function* judge(ctx,seat,reason) {
  const initial={card:null,reason,target:seat};
  yield* hook(ctx,'initialJudgeCard',seat,initial);
  const card=initial.card||ctx.takeTop();
  if (!card) return null;
  const face=c=>{
    const shown=ctx.cardFace?.(seat,c,'judge') ?? c;
    if(c.suit==='spade' && shown.suit==='heart' && has(ctx,seat,'hongyan')) ctx.voice?.(seat,'hongyan');
    return shown;
  };
  const data={card:face(card),reason,target:seat};
  ctx.log(ctx.name(seat)+'进行'+reason+'判定，亮出'+ctx.label(data.card)+'。');
  ctx.recordPublicCard?.('judge',seat,data.card);
  for (const i of ctx.order(ctx.g.turn)) {
    const previous=data.card;
    yield* hook(ctx,'beforeJudgeResult',i,data);
    if (data.card !== previous) { data.card=face(data.card);ctx.recordPublicCard?.('judge',seat,data.card); }
  }
  try {
    yield* hook(ctx,'afterJudge',seat,data);
  } finally {
    if(!placed(ctx,data.card.id)) {ctx.discard(asPrinted(data.card));
      if(!ctx.g.over) yield* hook(ctx,'judgeDiscarded',seat,data);
    }
  }
  return data.card;
}
function equivalents(ctx,seat,kind) {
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
function virtualCard(kind, cards) {
  const only=cards.length===1?cards[0]:null;
  let color=null;
  if(cards.length && cards.every(isRed)) color='red';
  if(cards.length && cards.every(isBlack)) color='black';
  return {kind,suit:only?.suit??null,rank:only?.rank??null,color,virtual:true,subcards:cards};
}
// A dodge against Slash is used. A dodge supplied for Arrows or for a lord is played out.
function* useDodge(ctx,seat,card,fromHand,againstCard,supplied=false,responseTo) {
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
export function canRescue(ctx,rescuer,target,dying={}) {
  const turn=ctx.g.turn;
  return ctx.cardTargetAllowed?.(rescuer,target,{kind:'tao'})!==false &&
    (rescuer===turn || rescuer===target || (!dying.blockOthers && !has(ctx,turn,'wansha')));
}
export function* rescue(ctx,target,source,opts={}) {
  const p=ctx.p(target);
  if(!p.alive || p.hp>0) return;
  const dying={source,target,blockOthers:false,reason:opts.reason??'damage',card:opts.card??null,damage:opts.damage??null};
  yield* hook(ctx,'dying',target,dying);
  if(p.hp<=0 && p.alive) {
    ctx.log(ctx.name(target)+'进入濒死状态。');
    const turn=ctx.g.turn;
    if(has(ctx,turn,'wansha') && ctx.alive().some(i=>i!==turn && i!==target)) ctx.voice?.(turn,'wansha');
    for(const rescuer of ctx.order(turn)) {
      if(!canRescue(ctx,rescuer,target,dying)) continue;
      while(p.hp<=0 && p.alive && ctx.p(rescuer).alive) {
        const card=yield* respond(ctx,rescuer,'tao','救援'+ctx.name(target)+'（还需 '+(1-p.hp)+' 点体力）',{rescueTarget:target,selfWine:rescuer===target,blockSelfPeach:rescuer===target&&dying.blockSelfPeach,source,forUse:true});
        if(!card) break;
        const declaration={card,targets:[target],ineffectiveTargets:[],fromHand:usedFromHand(ctx,rescuer,card),handCountBefore:handCountAtUse(ctx,rescuer,card),effectCount:1,extraTargetEffects:{}};
        try {
          if(ctx.flush) yield* ctx.flush();
          ctx.log(ctx.name(rescuer)+'对'+ctx.name(target)+'使用了【'+cardNames[card.kind]+'】。');
          yield* hook(ctx,'useCard',rescuer,declaration);
          yield* hook(ctx,'targetsSpecified',rescuer,declaration);
          for(const recipient of [...new Set(declaration.targets)])for(let repeat=0;repeat<effectRepetitions(declaration,recipient);repeat++){
          if(recipient==null || !ctx.p(recipient)?.alive || declaration.ineffectiveTargets.includes(recipient)) continue;
          const effect={card,source:rescuer,target:recipient,targets:declaration.targets,cancelled:false};
          yield* hook(ctx,'beforeCardEffect',recipient,effect);
          if(!effect.cancelled)yield* hook(ctx,'cardEffective',recipient,effect);
          if(effect.cancelled)continue;
          const kingdom=ctx.kingdom?.(rescuer) ?? ctx.p(rescuer).kingdom;
          const bonus=rescuer!==recipient && card.kind==='tao' && has(ctx,recipient,'jiuyuan') && (kingdom==='吴'||kingdom==='wu');
          if(bonus) ctx.voice?.(recipient,'jiuyuan');
          yield* heal(ctx,recipient,1+Number(bonus)+(card.healBonus||0),{source:rescuer,card});
          }
        } finally {
          const discardedMaterials=yield* finishUsedCard(ctx,rescuer,card);
          if(!ctx.g.over) yield* hook(ctx,'cardFinished',rescuer,{card,targets:declaration.targets,discardedMaterials});
        }
      }
      if(p.hp>0 || !p.alive) break;
    }
  }
  if(p.alive && p.hp<=0)yield* hook(ctx,'dyingRescueFinished',target,dying);
  if(p.alive && p.hp>0) yield* hook(ctx,'quitDying',target,dying);
  else if(p.alive) yield* ctx.kill(target,source);
}
export function* damage(ctx,source,target,n=1,nature='normal',card=null,opts={}) {
  const p=ctx.p(target);
  if(!p.alive || n<=0) return;
  let amount=n,cancelled=false,next=[];
  const data={source,target,nature,card,chain:!!opts.chain,actualAmount:0,reducedOrPrevented:false};
  Object.defineProperties(data,{
    amount:{enumerable:true,get:()=>amount,set:value=>{if(value<amount)data.reducedOrPrevented=true;amount=value;}},
    cancelled:{enumerable:true,get:()=>cancelled,set:value=>{if(value)data.reducedOrPrevented=true;cancelled=value;}}
  });
  try {
  if(source!=null) yield* hook(ctx,'beforeDealDamage',source,data);
  if(data.cancelled) return;
  if(!opts.ignoreArmor && !armorDisabled(ctx,target,data.source,card) && armor(ctx,target,'tengjia') && data.nature==='fire') data.amount++;
  yield* hook(ctx,'beforeDamage',target,data);
  if(data.cancelled || data.amount<=0) return;
  if(!opts.ignoreArmor && !armorDisabled(ctx,target,data.source,card) && armor(ctx,target,'baiyin')) data.amount=Math.min(data.amount,1);
  const chain=p.linked && data.nature!=='normal';
  if(chain) {if(ctx.setLinked) ctx.setLinked(target,false);else p.linked=false;}
  next=chain&&!opts.chain?ctx.order(target).filter(i=>i!==target&&ctx.p(i).linked):[];
  p.hp-=data.amount;
  data.actualAmount=data.amount;
  ctx.log(ctx.name(target)+'受到 '+data.amount+' 点'+({fire:'火焰',thunder:'雷电',normal:''}[data.nature]||'')+'伤害。');
  yield* hook(ctx,'damageLanded',target,data);
  if(p.alive && p.hp<=0) yield* rescue(ctx,target,data.source,{card:data.card,damage:data});
  if(data.source!=null && ctx.p(data.source)?.alive) yield* hook(ctx,'afterDealDamage',data.source,data);
  if(p.alive) yield* hook(ctx,'afterDamage',target,data);
  yield* hook(ctx,'damageFinished',target,data);
  } finally {
    if(!ctx.g.over)yield* hook(ctx,'damageResolved',target,data);
  }
  for(const i of next) if(ctx.p(i).alive && ctx.p(i).linked) yield* damage(ctx,data.source,i,data.amount,data.nature,card,{chain:true});
}

function* axe(ctx,source) {
  const p=ctx.p(source), options=zoneCards(p).filter(c=>key(c)!=='guanshi');
  if(options.length<2) return false;
  const chosen=yield* ctx.chooseCards(source,'贯石斧 · 弃两张牌强制命中',options,{min:2,max:2,cancelLabel:'放弃'});
  if(!chosen.length) return false;
  for(const card of chosen) ctx.discard(card);
  if(ctx.flush) yield* ctx.flush();
  return true;
}
export function* slash(ctx,source,target,card,opts={}) {
  const data={source,target,card,targets:opts.targets??[target],cancelled:false,unavoidable:false};
  const weapon=kind=>!opts.effectOnly&&armor(ctx,source,kind);
  try {
  if(!opts.effectOnly){
  yield* hook(ctx,'beforeCardEffect',target,data);
  if(data.cancelled || !ctx.p(target).alive)return;
  yield* hook(ctx,'beforeSlashTarget',target,data);
  if(data.cancelled || !ctx.p(data.target).alive) return;
  if(data.target!==target && opts.cardUseEventId!=null) {
    ctx.recordCardUse?.(source,card,[data.target],{redirectOf:opts.cardUseEventId,redirectFrom:target});
  }
  target=data.target;
  yield* hook(ctx,'slashTarget',source,data);
  if(data.cancelled || !ctx.p(target).alive) return;
  yield* hook(ctx,'afterSlashTarget',target,data);
  if(!data.cancelled)yield* hook(ctx,'cardEffective',target,data);
  if(data.cancelled || !ctx.p(target).alive) return;
  }
  const defender=ctx.p(target);
  const ignoreArmor=opts.ignoreArmor || weapon('qinggang') || armorDisabled(ctx,target,source,card);
  const nature=card.nature || 'normal';
  if(weapon('cixiong') && genderOf(ctx,source) && genderOf(ctx,target) && genderOf(ctx,source)!==genderOf(ctx,target) &&
      (yield* optional(ctx,source,'雌雄双股剑 · 是否发动？'))) {
    const selected=defender.hand.length?yield* ctx.choose(target,'弃一张手牌，或令对方摸一张牌',[...optionsFor(ctx,defender.hand),{value:'draw',label:'令对方摸牌'}],{timeoutValue:'draw'}):'draw';
    if(selected==='draw') {
      ctx.draw(source,1);
      if(ctx.flush) yield* ctx.flush();
    }
    else {
      ctx.discard(defender.hand.find(c=>c.id===selected));
      if(ctx.flush) yield* ctx.flush();
    }
  }
  if(!opts.effectOnly && !ignoreArmor && ((armor(ctx,target,'renwang') && isBlack(card)) || (armor(ctx,target,'tengjia') && nature==='normal'))) {
    data.cancelled=true;ctx.log(ctx.name(target)+'的防具抵消了【杀】。'); return;
  }
  if(opts.effectCard&&key(opts.effectCard)!=='sha')return yield* resolveTrickEffect(ctx,source,target,card,{...(opts.effectExtra||{}),effectKind:key(opts.effectCard),skipPrelude:true},data.targets);
  let defended=!data.unavoidable && !opts.noResponse, lastDodge=null;
  if(defended) {
    const sourceDouble=!opts.effectOnly&&has(ctx,source,'wushuang');
    const sourceRoulin=!opts.effectOnly&&has(ctx,source,'roulin') && genderOf(ctx,target)==='female';
    const targetRoulin=!opts.effectOnly&&has(ctx,target,'roulin') && genderOf(ctx,source)==='female';
    const announced=opts.announced || new Set();
    function announce(seat,skill) {
      const key=seat+':'+skill;
      if(announced.has(key)) return;
      announced.add(key);
      ctx.voice?.(seat,skill);
    }
    if(sourceDouble) announce(source,'wushuang');
    if(sourceRoulin) announce(source,'roulin');
    if(targetRoulin) announce(target,'roulin');
    const need=Math.max(sourceDouble || sourceRoulin || targetRoulin ? 2 : 1,data.dodgeRequired||1);
    for(let i=0;i<need;i++) {
      const response=yield* respond(ctx,target,'shan',ctx.name(source)+'使用了【杀】，请出【闪】'+(need>1?'（'+(i+1)+'/2）':''),{source,ignoreArmor,useDodge:true,againstSeat:source,againstCard:card});
      if(!response) { defended=false;break; }
      lastDodge=response;
    }
  }
  if(defended) {
    if(!opts.effectOnly)yield* hook(ctx,'slashDodged',source,{card,target});
    if(weapon('guanshi')) defended=!(yield* axe(ctx,source));
  }
  if(defended) {
    yield* hook(ctx,'cardCountered',source,{card,source,target,counterer:target,counterCard:lastDodge,
      replay:function*(){return yield* slash(ctx,source,target,card,opts);}});
    if(weapon('qinglong') && canSlash(ctx,source,target,true)) {
      yield* requestedSlash(ctx,source,target,'青龙偃月刀 · 对相同目标再使用一张杀',source,{ignoreRange:true,singleTarget:true});
    }
    return true;
  }
  if(weapon('hanbing') && zoneCards(defender).some(c=>discardable(ctx,source,target,c)) && (yield* optional(ctx,source,'寒冰剑 · 防止伤害并依次弃置对方两张牌？'))) {
    for(let i=0;i<2 && zoneCards(defender).some(c=>discardable(ctx,source,target,c));i++) yield* moveSelected(ctx,source,target,'寒冰剑 · 选择弃置的牌');
    return;
  }
  if(weapon('qilin')) {
    const horses=defender.equip.filter(c=>['offhorse','defhorse'].includes(cardInfo[c.kind]?.slot));
    if(horses.length) {
      const pick=yield* ctx.choose(source,'麒麟弓 · 可弃置对方一匹坐骑',[...optionsFor(ctx,horses),pass]);
      if(pick!=='pass') {
        const horse=horses.find(c=>c.id===pick);
        ctx.discard(horse,source);
        yield* ctx.flush();
      }
    }
  }
  const base=1+(opts.drunk||0)+(data.bonusDamage||0)+(Number(weapon('guding') && defender.hand.length===0));
  yield* damage(ctx,source,target,base,nature,card,{ignoreArmor});
  } finally {
    if(data.cancelled&&!ctx.g.over)yield* hook(ctx,'cardNullified',source,{source,target:data.target,card});
    if(!ctx.g.over&&!opts.effectOnly)yield* hook(ctx,'cardTargetFinished',source,{source,target,card});
  }
}
// 借刀与青龙要求“使用”杀。支付的牌留在结算区，依次走使用、指定目标及伤害时机。
function* requestedSlash(ctx,seat,target,message,source,opts={}) {
  const card=yield* respond(ctx,seat,'sha',message,{...opts,source,target,forUse:true});
  if(!card) return false;
  yield* useProvidedSlash(ctx,seat,target,card,{...opts,noLimit:true});
  return true;
}
export function* useProvidedSlash(ctx,seat,target,card,opts={}) {
  try {
    yield* useCard(ctx,seat,card,{...opts,virtual:true,target,declaredTarget:target});
  } finally {
    releaseMaterials(ctx,card,'use',seat);
  }
}
function releaseMaterials(ctx,card,reason='use',seat) {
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
function* finishUsedCard(ctx,seat,card,payment=card) {
  const materials=materialsOf(payment).filter(c=>c.id && !placed(ctx,c.id));
  if(materials.length && !ctx.g.over) {
    const placement={card,materials,destination:'discard',cancelled:false};
    yield* hook(ctx,'beforeCardPlacement',seat,placement);
    if(placement.cancelled) return [];
  }
  return releaseMaterials(ctx,payment,'use',seat);
}
function genderOf(ctx,seat) { const p=ctx.p(seat);return ctx.gender?.(seat) || p.gender || p.sex; }
function trickAllowed(ctx,seat,target,card,opts={}) {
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
function targetsFor(ctx,seat,card,opts={}) {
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
function useTargets(ctx,seat,card,opts) {
  const seats = targetsFor(ctx,seat,card,opts);
  return opts.targetFilter ? seats.filter(opts.targetFilter) : seats;
}
function slashLimit(ctx,seat) {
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
function* countered(ctx,source,target,card,againstSeat=source,replay) {
  if(card.noWuxie)return false;
  let negated=false, start=ctx.g.turn;
  const resolving=[];
  try {
    while(true) {
      let responder=null;
      for(const i of ctx.order(start)) {
        const prompt=resolving.length?'是否反制上一张【无懈可击】？':'是否抵消【'+cardNames[key(card)]+'】对'+ctx.name(target)+'的效果？';
        if(ctx.cardTargetAllowed?.(i,target,{kind:'wuxie'})===false) continue;
        const previous=resolving.at(-1);
        const actual=yield* respond(ctx,i,'wuxie',prompt,{
          forUse:true,source,againstSeat:previous?.seat ?? againstSeat,againstCard:previous?.card ?? card,
          counter:{target, trick:key(card), negated}
        });
        if(!actual) continue;
        const fromHand=usedFromHand(ctx,i,actual);
        resolving.push({seat:i,card:actual});
        if(ctx.flush) yield* ctx.flush();
        ctx.log(ctx.name(i)+'使用了【无懈可击】。');
        const declaration={card:actual,targets:[target],ineffectiveTargets:[],fromHand,responseTo:actual.responseTo,handCountBefore:handCountAtUse(ctx,i,actual)};
        yield* hook(ctx,'useCard',i,declaration);
        yield* hook(ctx,'targetsSpecified',i,declaration);
        negated=!negated;
        if(declaration.noResponse) {responder='stop';break;}
        responder=i;
        break;
      }
      if(responder==null || responder==='stop') break;
      start=responder;
    }
    let activeCounter=resolving.length>0;
    for(let i=resolving.length-2;i>=0;i--) {
      const entry=resolving[i],counter=resolving[i+1];
      if(!activeCounter){activeCounter=true;continue;}
      let retried=false, retryNegated=true;
      function* repeatCounter() {
        retried=true;
        retryNegated=yield* countered(ctx,entry.seat,target,entry.card,entry.seat,repeatCounter);
        return retryNegated;
      }
      yield* hook(ctx,'cardCountered',entry.seat,{card:entry.card,source:entry.seat,target,
        counterer:counter.seat,counterCard:counter.card,replay:repeatCounter});
      activeCounter=retried&&!retryNegated;
    }
    if(activeCounter) yield* hook(ctx,'cardCountered',againstSeat,{card,source:againstSeat,target,
      counterer:resolving[0].seat,counterCard:resolving[0].card,replay});
    return activeCounter;
  } finally {
    for(const entry of resolving.reverse()) {
      const discardedMaterials=yield* finishUsedCard(ctx,entry.seat,entry.card);
      if(!ctx.g.over) yield* hook(ctx,'cardFinished',entry.seat,{card:entry.card,targets:[target],discardedMaterials});
    }
  }
}
function* effective(ctx,source,target,card,targets,noResponse=false,againstSeat=source,replay) {
  // 距离、空城等限制在选择目标时检查。合法指定后，失去手牌或坐骑不会撤销目标。
  if(!ctx.p(target).alive) return false;
  const data={source,target,card,targets,cancelled:false};
  try {
  yield* hook(ctx,'beforeCardEffect',target,data);
  if(data.cancelled || !ctx.p(target).alive)return false;
  yield* hook(ctx,'beforeTrickTarget',target,data);
  if(data.cancelled || !ctx.p(target).alive) return false;
  if((!noResponse && (yield* countered(ctx,source,target,card,againstSeat,replay))) || !ctx.p(target).alive) return false;
  yield* hook(ctx,'trickEffective',target,data);
  if(!data.cancelled && ctx.p(target).alive)yield* hook(ctx,'cardEffective',target,data);
  return !data.cancelled && ctx.p(target).alive;
  } finally {
    if(data.cancelled&&!ctx.g.over)yield* hook(ctx,'cardNullified',source,{source,target,card});
  }
}
function* duel(ctx,source,target,card,noResponse=false) {
  let player=target,opponent=source;
  const announced=new Set();
  while(ctx.p(player).alive && ctx.p(opponent).alive) {
    const count=card.kind==='juedou'&&has(ctx,opponent,'wushuang')?2:1;
    if(count===2 && !announced.has(opponent)) {
      ctx.voice?.(opponent,'wushuang');
      announced.add(opponent);
    }
    for(let i=0;i<count;i++) {
      if(noResponse || !(yield* respond(ctx,player,'sha','决斗 · 需要打出【杀】'+(count===2?'（'+(i+1)+'/2）':''),{source:opponent,againstSeat:source,againstCard:card}))) {
        yield* damage(ctx,opponent,player,1,'normal',card);return;
      }
    }
    [player,opponent]=[opponent,player];
  }
}
function* fireAttack(ctx,source,target,card) {
  const p=ctx.p(target);
  if(!p.hand.length || !ctx.p(source).alive) return;
  const shown=yield* ctx.choose(target,'火攻 · 展示一张手牌',optionsFor(ctx,p.hand));
  const reveal=heldFace(ctx,target,p.hand.find(c=>c.id===shown));
  if(ctx.showCards)ctx.showCards(target,[reveal]);else ctx.log(ctx.name(target)+'展示了'+ctx.label(reveal)+'。');
  const matches=ctx.p(source).hand.map(c=>heldFace(ctx,source,c)).filter(c=>c.suit===reveal.suit);
  if(!matches.length) return;
  const paid=yield* ctx.choose(source,'火攻 · 可弃置一张'+suitNames[reveal.suit]+'牌',[...optionsFor(ctx,matches),pass]);
  if(paid!=='pass') {
    ctx.discard(matches.find(c=>c.id===paid));
    if(ctx.flush) yield* ctx.flush();
    yield* damage(ctx,source,target,1,'fire',card);
  }
}
function* delayed(ctx,seat,card) {
  const p=ctx.p(seat);
  let skipDraw=false,skipPlay=false;
  const valid=yield* effective(ctx,seat,seat,card,[seat],false,null);
  if(valid) {
    const result=yield* judge(ctx,seat,cardNames[card.kind]);
    if(card.kind==='lebu' && result?.suit!=='heart') skipPlay=true;
    if(card.kind==='bingliang' && result?.suit!=='club') skipDraw=true;
    if(card.kind==='shandian' && ((result?.suit==='spade' && Number(result.rank)>=2 && Number(result.rank)<=9)||ctx.lightningEffective?.(seat,result,card))) {
      try {
        yield* damage(ctx,null,seat,3,'thunder',card);
      } finally {
        if(!placed(ctx,card.id)) ctx.discard(asPrinted(card));
      }
      return {skipDraw,skipPlay};
    }
  }
  if(placed(ctx,card.id)) return {skipDraw,skipPlay};
  if(card.kind==='shandian') {
    const next=ctx.order(seat).find(i=>i!==seat && !ctx.p(i).judges.some(c=>c.kind==='shandian') && trickAllowed(ctx,seat,i,card));
    if(next!=null) {ctx.p(next).judges.push(card);ctx.log('【闪电】移至'+ctx.name(next)+'。');}
    else if(p.alive && ctx.canReceiveDelay?.(seat,card)!==false) p.judges.push(card);
    else ctx.discard(asPrinted(card));
  } else ctx.discard(asPrinted(card));
  return {skipDraw,skipPlay};
}
export function* judgePhase(ctx,seat) {
  const p=ctx.p(seat);
  let skipDraw=false,skipPlay=false;
  for(const card of [...p.judges].reverse()) {
    if(!p.alive || !p.judges.some(c=>c.id===card.id) || card.inertJudge || cardInfo[card.kind]?.type!=='delay') continue;
    ctx.remove(card);
    try {
      const flags=yield* delayed(ctx,seat,card);
      skipDraw ||= flags.skipDraw;
      skipPlay ||= flags.skipPlay;
    } finally {
      if(!placed(ctx,card.id)) ctx.discard(asPrinted(card));
    }
  }
  if(skipDraw) ctx.log(ctx.name(seat)+'跳过摸牌阶段。');
  if(skipPlay) ctx.log(ctx.name(seat)+'跳过出牌阶段。');
  return {skipDraw,skipPlay};
}
function asPrinted(card) {
  if(!card.originalKind && !card.originalSuit) return card;
  const {originalKind,originalNature,originalSuit,...physical}=card;
  return {...physical,kind:originalKind||card.kind,suit:originalSuit||card.suit,nature:originalKind?originalNature:card.nature};
}
function placed(ctx,id) {
  if (ctx.isPlaced) return ctx.isPlaced(id);
  return ctx.g.players.some(p=>zoneCards(p,true).some(c=>c.id===id)) || ctx.g.deck.some(c=>c.id===id) || ctx.g.discard.some(c=>c.id===id);
}

function* resolveTrick(ctx,seat,target,card,extra,targets) {
  try {
    return yield* resolveTrickEffect(ctx,seat,target,card,extra,targets);
  } finally {
    if(card.kind==='juedou'&&!ctx.g.over)yield* hook(ctx,'cardTargetFinished',seat,{source:seat,target,card});
  }
}
function* resolveTrickEffect(ctx,seat,target,card,extra,targets) {
  const p=ctx.p(target), originalKind=key(card),kind=extra.effectKind||originalKind;
  if(!extra.skipPrelude){
  if(['nanman','wanjian'].includes(originalKind) && !armorDisabled(ctx,target,seat,card) && armor(ctx,target,'tengjia')) {yield* hook(ctx,'cardNullified',seat,{source:seat,target,card});return;}
  if(originalKind==='nanman' && (has(ctx,target,'huoshou') || has(ctx,target,'juxiang'))) {
    if(has(ctx,target,'huoshou') && extra.damageSource!==target) ctx.voice?.(target,'huoshou');
    if(has(ctx,target,'juxiang') && !materialsOf(card).length) ctx.voice?.(target,'juxiang');
    yield* hook(ctx,'cardNullified',seat,{source:seat,target,card});
    return;
  }
  if(!(yield* effective(ctx,seat,target,card,targets,extra.noResponse,seat,function*(){
    return yield* resolveTrick(ctx,seat,target,card,extra,[target]);
  }))) return;
  }
  if(kind==='sha')return yield* slash(ctx,seat,target,card,{effectOnly:true,noResponse:extra.noResponse,targets});
  if(kind==='juedou') yield* duel(ctx,seat,target,card,extra.noResponse);
  if(kind==='wuzhong') {
    ctx.draw(target,2);
    if(ctx.flush) yield* ctx.flush();
  }
  if(kind==='taoyuan') yield* heal(ctx,target,1,{source:seat,card});
  if(kind==='wugu' && extra.pool.length) {
    const id=yield* ctx.choose(target,'五谷丰登 · 取走一张亮出的牌',optionsFor(ctx,extra.pool));
    const index=extra.pool.findIndex(c=>c.id===id);
    const selected=extra.pool.splice(index,1)[0];
    ctx.gain(target,selected);ctx.log(ctx.name(target)+'获得'+ctx.label(selected)+'。');
    yield* hook(ctx,'wuguCardTaken',target,{source:seat,card,chosen:selected});
    if(ctx.flush) yield* ctx.flush();
  }
  if(ctx.p(seat).alive && (kind==='guohe' || kind==='shunshou')) yield* moveSelected(ctx,seat,target,'选择'+ctx.name(target)+'区域内的一张牌',true,kind==='shunshou');
  if(kind==='nanman' || kind==='wanjian') {
    const need=kind==='nanman'?'sha':'shan';
    if(extra.noResponse || !(yield* respond(ctx,target,need,cardNames[kind]+' · 请打出【'+cardNames[need]+'】',{source:seat,againstSeat:seat,againstCard:card}))) {
      yield* damage(ctx,kind==='nanman'?extra.damageSource:seat,target,1,'normal',card);
    }
  }
  if(kind==='jiedao') {
    const victim=extra.victims?.get(target) ?? extra.victim, weapon=equipment(p,'weapon');
    const attacked=!extra.noResponse && canSlash(ctx,target,victim) && (yield* requestedSlash(ctx,target,victim,'借刀杀人 · 对'+ctx.name(victim)+'使用【杀】，或交出武器',seat));
    if(!attacked && weapon && ctx.p(seat).alive && p.equip.some(c=>c.id===weapon.id)) {
      ctx.remove(weapon,seat);ctx.gain(seat,weapon);
      yield* ctx.flush();
    }
  }
  if(kind==='huogong') yield* fireAttack(ctx,seat,target,card);
  if(kind==='tiesuo') {
    const previous=p.linked;
    if(ctx.setLinked) ctx.setLinked(target,!previous);
    else p.linked=!previous;
    if(previous!==p.linked) ctx.log(ctx.name(target)+(p.linked?'被横置。':'解除连环。'));
  }

}

function resolutionOrder(ctx,seat,targets,declaration,card) {
  const normal=ctx.order(seat).filter(i=>targets.includes(i));
  const preferred=declaration.targetOrder??(card.firstTarget!=null?[card.firstTarget]:[]);
  return [...new Set([...preferred.filter(i=>normal.includes(i)),...normal])];
}

export function* useCard(ctx,seat,card,opts={}) {
  const owner=seat,controller=opts.controller??seat;
  card=heldFace(ctx,seat,card);
  const ownerHandCountBefore=handCountAtUse(ctx,seat,card);
  const initial={card,cancellable:!!opts.cancellable,user:opts.user??ctx.cardPlayAs?.(seat,card)??seat};
  yield* hook(ctx,'beforeUseTargets',seat,initial);
  if(initial.cancelled) return;
  card=initial.card;
  seat=initial.user;
  if(!ctx.p(seat)?.alive)return;
  const p=ctx.p(seat),handCountBefore=handCountAtUse(ctx,seat,card);
  opts={...opts,resolvedUser:true,noLimit:opts.noLimit||!ctx.g.inPlay||(seat!==owner&&ctx.g.turn!==seat)};
  const kind=key(card), info=cardInfo[kind];
  if(opts.ignoreRange||opts.ignoreDistance)card={...card,ignoreDistance:true};
  // A converted delayed trick occupies its single material's physical identity.
  // Material-free or multi-material virtual effects use a disposable marker.
  if(info?.type==='delay'&&!card.id){
    const materials=materialsOf(card);
    card=materials.length===1?{...card,id:materials[0].id}:{...card,id:'virtual-delay:'+(ctx.g.virtualDelaySerial=(ctx.g.virtualDelaySerial||0)+1),virtual:true,subcards:materials,ephemeralDelay:true};
  }
  if(!playable(ctx,seat,card,opts)) throw new Error('当前不能使用这张牌。');
  const virtual=opts.virtual || card.virtual===true;
  const physical=virtual?null:[...ctx.p(owner).hand,...ctx.p(owner).equip,...(opts.fromPile || [])].find(c=>c.id===card.id);
  if(!virtual && !physical) throw new Error('这张牌不在自己的区域。');
  let targets=[], extra={}, recast=false;
  const universe=useTargets(ctx,seat,card,opts), fixed=opts.target;
  if(kind==='tiesuo') {
    if(!universe.length && virtual) throw new Error('没有可选择的连环目标。');
    if(opts.recast && !virtual && !opts.noRecast) recast=true;
    else if(fixed!=null) targets=[yield* chooseTarget(ctx,controller,universe,'选择铁索连环目标',fixed)];
    else {
      const choices=universe.map(i=>targetChoice(ctx,i));
      if(!virtual && !opts.noRecast) choices.push(recastChoice);
      const pick=yield* chooseBeforeCost(ctx,controller,'铁索连环 · 选择第一个目标或重铸',choices,opts.cancellable);
      if(pick==='cancel') return;
      if(pick==='recast') recast=true;else targets=[Number(pick)];
    }
    if(!recast && !opts.singleTarget && universe.some(i=>i!==targets[0])) {
      const more=yield* chooseBeforeCost(ctx,controller,'铁索连环 · 可再选一人',[...universe.filter(i=>i!==targets[0]).map(i=>targetChoice(ctx,i)),{value:'pass',label:'只选一人'}],opts.cancellable);
      if(more==='cancel') return;
      if(more!=='pass') targets.push(Number(more));
    }
  } else if(targetedCards.has(kind)) {
    const first=yield* chooseTarget(ctx,controller,universe,'【'+info.name+'】选择目标',fixed,opts.cancellable);
    if(first===null) return;
    targets=[first];
    if(kind==='jiedao') {
      const victims=ctx.alive().filter(i=>canSlash(ctx,targets[0],i));
      extra.victim=yield* chooseTarget(ctx,controller,victims,'借刀杀人 · 选择被攻击的角色',opts.victim,opts.cancellable);
      if(extra.victim===null) return;
      extra.victims=new Map([[targets[0],extra.victim]]);
    }
    if(kind==='sha' && !opts.singleTarget) {
      const lastHand=card.lastHandFrom===seat || (p.hand.length===1 && p.hand[0].id===card.id);
      const halberd=lastHand && (ctx.activeEquipment?.(seat)??p.equip).some(c=>key(c)==='fangtian' && !materialsOf(card).some(material=>material.id===c.id));
      const extraTargets=(halberd?2:0)+Number(tianyi(ctx,seat)==='win')+(ctx.extraSlashTargets?.(seat,card)||0);
      while(targets.length<1+extraTargets) {
        const others=universe.filter(i=>!targets.includes(i));
        if(!others.length) break;
        const pick=yield* chooseBeforeCost(ctx,controller,(halberd?'方天画戟':tianyi(ctx,seat)==='win'?'天义':'技能')+' · 可增加一名目标',[...others.map(i=>targetChoice(ctx,i)),{value:'pass',label:'完成选择'}],opts.cancellable);
        if(pick==='cancel') return;
        if(pick==='pass') break;
        targets.push(Number(pick));
      }
    }
  } else if(['nanman','wanjian','taoyuan','wugu'].includes(kind)) {
    targets=ctx.order(seat).filter(i=>universe.includes(i));
  } else {
    const selfTarget=opts.singleTarget && fixed!=null ? fixed : seat;
    targets=[kind==='tao'?(opts.healTarget??selfTarget):selfTarget];
  }

  const commitment={card,targets,opts,user:seat,controller,cancelled:false};
  yield* hook(ctx,'beforeUseCommit',owner,commitment);
  if(commitment.cancelled)return;
  if(opts.confirmUse && !(yield* ctx.withLossReason(owner,recast?'other':'use',function*(){return yield* opts.confirmUse(targets);}))) return;
  ctx.cardCommitted?.(seat);
  let used=false, claimed=false;
  const ownerFromHand=usedFromHand(ctx,owner,card),fromHand=seat===owner&&ownerFromHand;
  try {
    if(physical) ctx.remove(physical,undefined,recast?'other':'use');
    if(ctx.flush) yield* ctx.flush();
    if(recast) {ctx.discard(physical);ctx.draw(owner,1);ctx.log(ctx.name(owner)+'重铸【铁索连环】。');return;}
    const announcement={card,targets,source:seat,controller,hideTargets:false};
    yield* hook(ctx,'beforeTargetsAnnounced',seat,announcement);
    ctx.log(ctx.name(seat)+'使用'+ctx.label(card)+(targets.length&&!announcement.hideTargets?'，目标为'+targets.map(i=>ctx.name(i)).join('、'):'')+'。');
    if(kind==='sha' && (!card.nature || card.nature==='normal') && armor(ctx,seat,'zhuque') &&
        (yield* optional(ctx,seat,'朱雀羽扇 · 将普通杀转换为火杀？'))) card={...card,nature:'fire'};
    if(opts.conversionSkill) ctx.voice?.(owner,opts.conversionSkill);
    if(kind==='sha' && !opts.ignoreRange && !opts.conversionSkill && !card.virtual && card.suit==='diamond' &&
      has(ctx,seat,'wusheng') && targets.some(i=>ctx.distance(seat,i)>ctx.range(seat))) ctx.voice?.(seat,'wusheng');
    if(['shunshou','bingliang'].includes(kind) && targets.some(i=>ctx.distance(seat,i)>1) &&
      (has(ctx,seat,'qicai') || has(ctx,seat,'jieQicai'))) ctx.voice?.(seat,'奇才');
    if(['nanman','wanjian','taoyuan','wugu'].includes(kind) && isBlack(card)) {
      for(const i of ctx.alive()) {
        if((i!==seat || ['taoyuan','wugu'].includes(kind)) && has(ctx,i,'weimu') && !targets.includes(i)) ctx.voice?.(i,'weimu');
      }
    }
    if(kind==='sha' && !opts.noLimit && p.turnMarks.sha>=1 && !ctx.freeSlash?.(seat,card) &&
      (has(ctx,seat,'paoxiao') || has(ctx,seat,'jiePaoxiao'))) ctx.voice?.(seat,'咆哮');
    const declaration={card,targets,source:seat,damageSource:seat,hideTargets:!!announcement.hideTargets,ineffectiveTargets:[],fromHand,handCountBefore,responseTo:card.responseTo,effectCount:1,extraTargetEffects:{}};
    // Wine present at declaration belongs to this slash. Wine obtained while
    // its use triggers resolve belongs to the next slash instead.
    const drank=kind==='sha' ? p.turnMarks.drunk||0 : 0;
    if(kind==='sha')p.turnMarks.drunk=0;
    used=true;
    if(seat!==owner){
      yield* hook(ctx,'useCard',owner,{...declaration,source:owner,fromHand:ownerFromHand,handCountBefore:ownerHandCountBefore,supersededUse:true,delegatedTo:seat,noShaCount:true,noJiuCount:true});
      if(!p.alive)return;
    }
    yield* hook(ctx,'useCard',seat,declaration);
    yield* hook(ctx,'targetsSpecified',seat,declaration);
    targets=declaration.targets;
    const user=declaration.source ?? seat;
    const cardUseEventId=ctx.cardUseEventId?.(declaration);
    const repetitions=target=>effectRepetitions(declaration,target);
    const replacement=target=>{
      const next=declaration.targetEffectCards?.[target]??declaration.effectCard;
      return next&&(key(next)==='sha'||cardInfo[key(next)]?.type==='trick')?next:null;
    };
    const hasReplacement=targets.some(t=>replacement(t));
    extra.damageSource=declaration.damageSource===seat?user:declaration.damageSource;
    extra.noResponse=declaration.noResponse;
    if(kind==='sha'&&!opts.noLimit&&!declaration.noShaCount&&!ctx.freeSlash?.(seat,card)&&!(targets.length&&targets.every(i=>ctx.ignoresCardLimit?.(seat,i,card))))p.turnMarks.sha=(p.turnMarks.sha||0)+1;
    if(hasReplacement){
      const kinds=new Map(targets.map(t=>[t,key(replacement(t)||card)]));
      if([...kinds.values()].includes('wugu')){
        extra.pool=[];
        for(let i=0,n=targets.filter(t=>kinds.get(t)==='wugu').reduce((n,t)=>n+repetitions(t),0);i<n;i++){const drawn=ctx.takeTop();if(drawn)extra.pool.push(drawn);}
        yield* ctx.flush();
      }
      extra.victims??=new Map();
      for(const t of targets)if(kinds.get(t)==='jiedao'&&!extra.victims.has(t)&&equipment(ctx.p(t),'weapon')){
        const victims=ctx.alive().filter(v=>canSlash(ctx,t,v));
        if(victims.length)extra.victims.set(t,yield* chooseTarget(ctx,user,victims,'借刀效果 · 选择'+ctx.name(t)+'的攻击目标'));
      }
      const announced=new Set();
      for(const target of resolutionOrder(ctx,seat,targets,declaration,card))for(let repeat=0;repeat<repetitions(target)&&ctx.p(target).alive;repeat++){
        if(declaration.ineffectiveTargets.includes(target)){yield* hook(ctx,'cardNullified',user,{source:user,target,card});break;}
        if(kind==='sha')yield* slash(ctx,user,target,card,{drunk:drank,announced,noResponse:declaration.noResponse,targets,effectCard:replacement(target),effectExtra:extra,cardUseEventId});
        else yield* resolveTrick(ctx,user,target,card,{...extra,effectKind:kinds.get(target)},targets);
      }
      return;
    }
    if(kind==='jiedao'){
      for(const wielder of targets){
        if(extra.victims.has(wielder)||declaration.ineffectiveTargets.includes(wielder))continue;
        const victims=ctx.alive().filter(i=>canSlash(ctx,wielder,i));
        if(victims.length)extra.victims.set(wielder,yield* chooseTarget(ctx,user,victims,'借刀杀人 · 选择'+ctx.name(wielder)+'的攻击目标'));
        else declaration.ineffectiveTargets.push(wielder);
      }
    }
    if(kind==='sha') {
      const announced=new Set();
      for(const target of resolutionOrder(ctx,seat,targets,declaration,card))for(let repeat=0;repeat<repetitions(target) && ctx.p(target).alive;repeat++) {
        if(declaration.ineffectiveTargets.includes(target)){
          yield* hook(ctx,'cardNullified',user,{source:user,target,card});
          yield* hook(ctx,'cardTargetFinished',user,{source:user,target,card});break;
        }
        yield* slash(ctx,user,target,card,{drunk:drank,announced,noResponse:declaration.noResponse,targets,cardUseEventId});
      }
    } else if(kind==='tao') {
      for(const to of resolutionOrder(ctx,seat,targets,declaration,card))for(let repeat=0;repeat<repetitions(to);repeat++) if(ctx.p(to).alive && !declaration.ineffectiveTargets.includes(to)) {
        const effect={card,source:user,target:to,targets,cancelled:false};yield* hook(ctx,'beforeCardEffect',to,effect);
        if(!effect.cancelled)yield* hook(ctx,'cardEffective',to,effect);
        if(!effect.cancelled)yield* heal(ctx,to,1+(card.healBonus||0),{source:user,card});
      }
    }
    else if(kind==='jiu' && p.alive) {
      if(!opts.noLimit && !declaration.noJiuCount && !ctx.ignoresCardLimit?.(seat,seat,card)) p.turnMarks.jiu=(p.turnMarks.jiu||0)+1;
      for(const i of resolutionOrder(ctx,seat,targets,declaration,card))for(let repeat=0;repeat<repetitions(i);repeat++)if(ctx.p(i).alive&&!declaration.ineffectiveTargets.includes(i)){
        const effect={card,source:user,target:i,targets,cancelled:false};yield* hook(ctx,'beforeCardEffect',i,effect);
        if(!effect.cancelled)yield* hook(ctx,'cardEffective',i,effect);
        if(effect.cancelled)continue;
        const marks=ctx.p(i).turnMarks;marks.drunk=(marks.drunk||0)+1+(card.wineBonus||0);
      }
    } else if(info.type==='equip' && p.alive) {
      const effect={card,source:user,target:seat,targets,cancelled:false};yield* hook(ctx,'beforeCardEffect',seat,effect);
      if(!effect.cancelled)yield* hook(ctx,'cardEffective',seat,effect);
      if(effect.cancelled)return;
      const placement={card,materials:materialsOf(physical||card),destination:'equip',cancelled:false};
      yield* hook(ctx,'beforeCardPlacement',seat,placement);
      claimed=placement.cancelled;
      if(claimed || ctx.canEquip?.(seat,card)===false) return;
      const slot=equipmentSlot(card),occupied=p.equip.filter(k=>equipmentSlot(k)===slot),capacity=ctx.equipmentCapacity?.(seat,slot)??1;
      if(occupied.length>=capacity){
        const chosen=occupied.length===1?occupied[0].id:yield* ctx.choose(seat,'选择替换的装备',occupied.map(k=>cardChoice(ctx,k)));
        const old=occupied.find(k=>k.id===chosen);ctx.discard(old,seat,'replace');
      }
      ctx.placeFieldCard(seat,'equip',physical||card);
      yield* ctx.flush();
    } else if(info.type==='delay') {
      if(targets.length && !declaration.ineffectiveTargets.includes(targets[0]) && ctx.p(targets[0]).alive && ctx.canReceiveDelay?.(targets[0],card)!==false){
        const materials=materialsOf(card);let placed=card;
        if(card.virtual&&!card.ephemeralDelay&&materials.length===1){
          const material=ctx.printed(materials[0]);
          placed={...material,...card,virtual:false,originalKind:material.kind,originalNature:material.nature,originalSuit:material.suit};delete placed.subcards;
        }
        ctx.p(targets[0]).judges.push(placed);
      }
    } else if(info.type==='trick') {
      if(kind==='wugu') {
        extra.pool=[];
        if(opts.revealedPool)for(const revealed of opts.revealedPool){ctx.remove(revealed);extra.pool.push(ctx.printed(revealed));}
        else for(let i=0,n=targets.reduce((sum,t)=>sum+repetitions(t),0);i<n;i++) {const revealed=ctx.takeTop();if(revealed) extra.pool.push(revealed);}
        if(ctx.flush)yield* ctx.flush();
        ctx.log('五谷丰登亮出'+extra.pool.map(c=>ctx.label(c)).join('、')+'。');
      }
      const affected=resolutionOrder(ctx,seat,targets,declaration,card);
      for(const target of affected)for(let repeat=0;repeat<repetitions(target) && ctx.p(target).alive;repeat++) {
        if(declaration.ineffectiveTargets.includes(target)){
          yield* hook(ctx,'cardNullified',user,{source:user,target,card});
          if(kind==='juedou')yield* hook(ctx,'cardTargetFinished',user,{source:user,target,card});break;
        }
        yield* resolveTrick(ctx,user,target,card,extra,targets);
      }
    }
  } finally {
    if(extra.pool) {
      if(opts.remainderSeat!=null && ctx.p(opts.remainderSeat)?.alive)ctx.gain(opts.remainderSeat,...extra.pool);
      else for(const left of extra.pool) ctx.discard(left);
    }
    const discardedMaterials=claimed ? [] : yield* finishUsedCard(ctx,seat,card,physical || card);
    if(used && !ctx.g.over) yield* hook(ctx,'cardFinished',seat,{card,targets,discardedMaterials});
  }
}
export function canSpear(ctx,seat) {
  return armor(ctx,seat,'zhangba') && spearFirstCards(usableHand(ctx,seat),card=>playable(ctx,seat,card)).length>0;
}
function spearFirstCards(hand,allowed) {
  return hand.filter(first=>hand.some(second=>second!==first && allowed(virtualCard('sha',[first,second]))));
}
function* spearMaterials(ctx,seat,allowed,cancellable) {
  const available=usableHand(ctx,seat);
  const firstChoices=spearFirstCards(available,allowed);
  const costs=yield* ctx.chooseCards(seat,'丈八蛇矛 · 选择两张手牌当杀',firstChoices,{
    min:2,max:2,cancelLabel:cancellable?'取消':undefined,
    compatible:(a,b)=>allowed(virtualCard('sha',[a,b]))
  });
  return costs.length ? costs : null;
}
export function* useSpear(ctx,seat) {
  if(!canSpear(ctx,seat)) throw new Error('当前不能发动丈八蛇矛。');
  const costs=yield* spearMaterials(ctx,seat,card=>playable(ctx,seat,card),true);
  if(!costs) return;
  yield* useCard(ctx,seat,virtualCard('sha',costs),{cancellable:true,confirmUse:function*(){
    for(const material of costs) ctx.remove(material);
    return true;
  }});
}
export function equipmentActions(ctx,seat) {
  return canSpear(ctx,seat) ? [{value:'spear',label:'丈八蛇矛 · 两张手牌当杀'}] : [];
}
export function* useEquipmentAction(ctx,seat,value) {
  if (value !== 'spear') throw new Error('装备能力不可用。');
  yield* useSpear(ctx,seat);
}
