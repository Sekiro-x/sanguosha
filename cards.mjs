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
const aliases = { zhugeliannu:'zhuge', zhuahuangfeidian:'zhuahuang', baiyinshizi:'baiyin', qinggangjian:'qinggang' };
for (const [alias, kind] of Object.entries(aliases)) catalog[alias] = catalog[kind];
export const cardInfo = Object.assign(kind => catalog[kind], catalog);
export const cardNames = Object.fromEntries(Object.entries(catalog).map(([key, data]) => [key, data.name]));
export const isRed = card => card?.color === 'red' || card?.suit === 'heart' || card?.suit === 'diamond';
const isBlack = card => card?.color === 'black' || card?.suit === 'spade' || card?.suit === 'club';
const suitNames = {spade:'黑桃', heart:'红桃', diamond:'方块', club:'梅花'};
const key = card => aliases[card?.kind] || card?.kind;
const armor = (ctx, seat, kind) => ctx.p(seat).equip.some(c => key(c) === kind);
const has = (ctx, seat, skill) => seat != null && ctx.has(seat, skill);
const equipment = (p, slot) => p.equip.find(c => cardInfo[c.kind]?.slot === slot);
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
function handMaterial(ctx,seat,material) {
  if(ctx.p(seat).hand.some(c=>c.id===material.id)) return true;
  return !!ctx.removedFromHand?.(seat,material.id) && !ctx.isPlaced(material.id);
}
function usedFromHand(ctx,seat,card) {
  const materials=materialsOf(card);
  return !!materials.length && materials.every(c=>handMaterial(ctx,seat,c));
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
  const fast=card && (tianyi(ctx,from)==='win' || ctx.ignoresSlashRange?.(from,to,card));
  return from!==to && ctx.p(to).alive && ctx.cardTargetAllowed?.(from,to,card)!==false && (ignoreRange || fast || ctx.ignoresCardDistance?.(from,to,card) || (ctx.inAttackRange?.(from,to) ?? ctx.distance(from,to)<=ctx.range(from))) &&
    !(has(ctx,to,'kongcheng') && !ctx.p(to).hand.length);
}
function heldFace(ctx,seat,card) {
  if (!card || card.virtual || card.originalKind || card.originalSuit) return card;
  const p=ctx.p(seat);
  const inHand=p.hand.some(c=>c.id===card.id);
  return ctx.cardFace?.(seat,card,inHand?'hand':'equip') ?? card;
}
function* heal(ctx, seat, n=1) {
  if (ctx.recover) { yield* ctx.recover(seat,n); return; }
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
  if (!isOwn && p.hand.length) choices.unshift({value:'hidden',label:'随机一张手牌'});
  if (!choices.length) return null;
  const selected=choices.length===1 ? choices[0].value : yield* ctx.choose(chooser,message,choices);
  return selected==='hidden' ? p.hand[randomInt(p.hand.length)] : visible.find(c=>c.id===selected);
}
function* moveSelected(ctx,chooser,target,message,judges=false,gain=false) {
  const card=yield* selectZone(ctx,chooser,target,message,judges,gain);
  if (!card) return;
  if (gain) {ctx.remove(card,chooser);ctx.gain(chooser,asPrinted(card));}
  else {ctx.discard(asPrinted(card),chooser);ctx.log(ctx.name(target)+'的'+ctx.label(asPrinted(card))+'被弃置。');}
  if(ctx.flush) yield* ctx.flush();
}
export function* judge(ctx,seat,reason) {
  const card=ctx.takeTop();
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
function* useDodge(ctx,seat,card,fromHand,againstCard) {
  try {
    if(ctx.flush) yield* ctx.flush();
    ctx.log(ctx.name(seat)+'使用【闪】响应【杀】。');
    yield* hook(ctx,'useCard',seat,{card,targets:[],fromHand,responseUse:true,againstCard});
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
  const data={kind,message,card:null,source:opts.source??null,allowLord:opts.allowLord!==false,forUse:!!opts.forUse};
  yield* hook(ctx,'beforeRespond',seat,data);
  if(data.card) return opts.useDodge ? yield* useDodge(ctx,seat,data.card,false,opts.againstCard) : data.card;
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
    result=yield* module.rules.respondSkill(ctx,seat,module.kind,selected,opts);
    if(!result) return yield* respond(ctx,seat,kind,message,{...opts,allowLord:false});
  } else if(selected==='bagua') {
    if(!equipment(p,'armor')) ctx.voice?.(seat,'bazhen');
    if(!isRed(yield* judge(ctx,seat,'八卦阵'))) return yield* respond(ctx,seat,kind,message,{...opts,ignoreArmor:true,allowLord:false});
    result=virtualCard('shan',[]);
  } else if(selected==='spear') {
    const costs=yield* spearMaterials(ctx,seat,allowed,false);
    for(const material of costs) ctx.remove(material);
    result=virtualCard('sha',costs);
  } else {
    const {card,skill}=matches.find(x=>x.card.id===selected);
    if(skill) ctx.voice?.(seat,skill);
    ctx.remove(card);
    result=skill?virtualCard(kind,[card]):card;
  }
  ctx.cardCommitted?.(seat);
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
    yield* hook(ctx,'respondCard',seat,{card:result,kind,fromHand:!!materials.length && materials.every(c=>handBeforeUse.includes(c.id))});
  } catch(error) {
    if(opts.forUse) releaseMaterials(ctx,result);
    throw error;
  } finally {
    if(!opts.forUse) {
      const discardedMaterials=releaseMaterials(ctx,result);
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
export function* rescue(ctx,target,source) {
  const p=ctx.p(target);
  if(!p.alive || p.hp>0) return;
  const dying={source,target,blockOthers:false};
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
        const declaration={card,targets:[target],ineffectiveTargets:[],fromHand:usedFromHand(ctx,rescuer,card)};
        try {
          if(ctx.flush) yield* ctx.flush();
          ctx.log(ctx.name(rescuer)+'对'+ctx.name(target)+'使用了【'+cardNames[card.kind]+'】。');
          yield* hook(ctx,'useCard',rescuer,declaration);
          yield* hook(ctx,'targetsSpecified',rescuer,declaration);
          const recipient=declaration.targets[0];
          if(recipient==null || !ctx.p(recipient).alive || declaration.ineffectiveTargets.includes(recipient)) continue;
          const kingdom=ctx.kingdom?.(rescuer) ?? ctx.p(rescuer).kingdom;
          const bonus=rescuer!==recipient && card.kind==='tao' && has(ctx,recipient,'jiuyuan') && (kingdom==='吴'||kingdom==='wu');
          if(bonus) ctx.voice?.(recipient,'jiuyuan');
          yield* heal(ctx,recipient,1+Number(bonus)+(card.healBonus||0));
        } finally {
          const discardedMaterials=yield* finishUsedCard(ctx,rescuer,card);
          if(!ctx.g.over) yield* hook(ctx,'cardFinished',rescuer,{card,targets:declaration.targets,discardedMaterials});
        }
      }
      if(p.hp>0 || !p.alive) break;
    }
  }
  if(p.alive && p.hp>0) yield* hook(ctx,'quitDying',target,dying);
  else if(p.alive) yield* ctx.kill(target,source);
}
export function* damage(ctx,source,target,n=1,nature='normal',card=null,opts={}) {
  const p=ctx.p(target);
  if(!p.alive || n<=0) return;
  const data={source,target,amount:n,nature,card,cancelled:false,chain:!!opts.chain};
  if(source!=null) yield* hook(ctx,'beforeDealDamage',source,data);
  if(data.cancelled) return;
  if(!opts.ignoreArmor && !armorDisabled(ctx,target,source,card) && armor(ctx,target,'tengjia') && data.nature==='fire') data.amount++;
  yield* hook(ctx,'beforeDamage',target,data);
  if(data.cancelled || data.amount<=0) return;
  if(!opts.ignoreArmor && !armorDisabled(ctx,target,source,card) && armor(ctx,target,'baiyin')) data.amount=Math.min(data.amount,1);
  const chain=p.linked && nature!=='normal';
  if(chain) {if(ctx.setLinked) ctx.setLinked(target,false);else p.linked=false;}
  const next=chain&&!opts.chain?ctx.order(target).filter(i=>i!==target&&ctx.p(i).linked):[];
  p.hp-=data.amount;
  ctx.log(ctx.name(target)+'受到 '+data.amount+' 点'+({fire:'火焰',thunder:'雷电',normal:''}[nature]||'')+'伤害。');
  yield* hook(ctx,'damageLanded',target,data);
  if(p.alive && p.hp<=0) yield* rescue(ctx,target,source);
  if(source!=null && ctx.p(source).alive) yield* hook(ctx,'afterDealDamage',source,data);
  if(p.alive) yield* hook(ctx,'afterDamage',target,data);
  for(const i of next) if(ctx.p(i).alive && ctx.p(i).linked) yield* damage(ctx,source,i,data.amount,nature,card,{chain:true});
}

function* axe(ctx,source) {
  const p=ctx.p(source), options=zoneCards(p).filter(c=>key(c)!=='guanshi');
  if(options.length<2) return false;
  const pick=yield* ctx.choose(source,'贯石斧 · 是否弃两张牌强制命中？',[...optionsFor(ctx,options),pass]);
  if(pick==='pass') return false;
  const second=yield* ctx.choose(source,'贯石斧 · 选择第二张牌',optionsFor(ctx,options.filter(c=>c.id!==pick)));
  for(const card of options.filter(c=>c.id===pick||c.id===second)) ctx.discard(card);
  if(ctx.flush) yield* ctx.flush();
  return true;
}
export function* slash(ctx,source,target,card,opts={}) {
  const data={source,target,card,cancelled:false,unavoidable:false};
  yield* hook(ctx,'beforeSlashTarget',target,data);
  if(data.cancelled || !ctx.p(data.target).alive) return;
  target=data.target;
  yield* hook(ctx,'slashTarget',source,data);
  if(data.cancelled || !ctx.p(target).alive) return;
  yield* hook(ctx,'afterSlashTarget',target,data);
  if(data.cancelled || !ctx.p(target).alive) return;
  const defender=ctx.p(target);
  const ignoreArmor=opts.ignoreArmor || armor(ctx,source,'qinggang') || armorDisabled(ctx,target,source,card);
  const nature=card.nature || 'normal';
  if(armor(ctx,source,'cixiong') && genderOf(ctx,source) && genderOf(ctx,target) && genderOf(ctx,source)!==genderOf(ctx,target) &&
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
  if(!ignoreArmor && ((armor(ctx,target,'renwang') && isBlack(card)) || (armor(ctx,target,'tengjia') && nature==='normal'))) {
    ctx.log(ctx.name(target)+'的防具抵消了【杀】。'); return;
  }
  let defended=!data.unavoidable && !opts.noResponse;
  if(defended) {
    const sourceDouble=has(ctx,source,'wushuang');
    const sourceRoulin=has(ctx,source,'roulin') && genderOf(ctx,target)==='female';
    const targetRoulin=has(ctx,target,'roulin') && genderOf(ctx,source)==='female';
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
    const need=sourceDouble || sourceRoulin || targetRoulin ? 2 : 1;
    for(let i=0;i<need;i++) {
      const response=yield* respond(ctx,target,'shan',ctx.name(source)+'使用了【杀】，请出【闪】'+(need>1?'（'+(i+1)+'/2）':''),{source,ignoreArmor,useDodge:true,againstSeat:source,againstCard:card});
      if(!response) { defended=false;break; }
    }
  }
  if(defended) {
    yield* hook(ctx,'slashDodged',source,{card,target});
    if(armor(ctx,source,'guanshi')) defended=!(yield* axe(ctx,source));
  }
  if(defended) {
    if(armor(ctx,source,'qinglong') && canSlash(ctx,source,target,true)) {
      yield* requestedSlash(ctx,source,target,'青龙偃月刀 · 对相同目标再使用一张杀',source,{ignoreRange:true,singleTarget:true});
    }
    return;
  }
  if(armor(ctx,source,'hanbing') && zoneCards(defender).some(c=>discardable(ctx,source,target,c)) && (yield* optional(ctx,source,'寒冰剑 · 防止伤害并依次弃置对方两张牌？'))) {
    for(let i=0;i<2 && zoneCards(defender).some(c=>discardable(ctx,source,target,c));i++) yield* moveSelected(ctx,source,target,'寒冰剑 · 选择弃置的牌');
    return;
  }
  if(armor(ctx,source,'qilin')) {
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
  const base=1+(opts.drunk||0)+(data.bonusDamage||0)+(Number(armor(ctx,source,'guding') && defender.hand.length===0));
  yield* damage(ctx,source,target,base,nature,card,{ignoreArmor});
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
    releaseMaterials(ctx,card);
  }
}
function releaseMaterials(ctx,card) {
  const materials=card.subcards || (card.id ? [card] : []);
  const discarded=[];
  for(const material of materials) {
    if(material.id && !placed(ctx,material.id)) {
      const base=asPrinted(material);
      const physical=ctx.printed?.(base) ?? base;
      ctx.discard(physical);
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
  return releaseMaterials(ctx,payment);
}
function genderOf(ctx,seat) { const p=ctx.p(seat);return ctx.gender?.(seat) || p.gender || p.sex; }
function trickAllowed(ctx,seat,target,card) {
  const kind=key(card), p=ctx.p(target);
  if(ctx.cardTargetAllowed?.(seat,target,card)===false) return false;
  if(cardInfo[kind]?.type==='delay' && ctx.canReceiveDelay?.(target,card)===false) return false;
  if(has(ctx,target,'weimu') && isBlack(card)) return false;
  if(kind==='juedou' && has(ctx,target,'kongcheng') && !p.hand.length) return false;
  if(['shunshou','lebu'].includes(kind) && has(ctx,target,'qianxun')) return false;
  if(['lebu','bingliang','shandian'].includes(kind) && p.judges.some(c=>c.kind===kind)) return false;
  if(['bingliang','shunshou'].includes(kind) && !has(ctx,seat,'qicai') && !has(ctx,seat,'jieQicai') && !ctx.ignoresCardDistance?.(seat,target,card) && ctx.distance(seat,target)>1) {
    if (!(kind==='bingliang' && has(ctx,seat,'duanliang') && p.hand.length>=ctx.p(seat).hand.length)) return false;
  }
  return true;
}
function targetsFor(ctx,seat,card,opts={}) {
  const kind=key(card), alive=ctx.alive();
  if(kind==='sha') {
    const withinLimit=opts.noLimit || ctx.freeSlash?.(seat,card) || (ctx.p(seat).turnMarks.sha||0)<slashLimit(ctx,seat);
    const legal=alive.filter(i=>(withinLimit || ctx.ignoresCardLimit?.(seat,i,card)) && canSlash(ctx,seat,i,opts.ignoreRange,card));
    if(opts.target!=null && opts.declaredTarget===opts.target && opts.target!==seat && ctx.p(opts.target)?.alive && (withinLimit || ctx.ignoresCardLimit?.(seat,opts.target,card)) && ctx.cardTargetAllowed?.(seat,opts.target,card)!==false && !legal.includes(opts.target)) legal.push(opts.target);
    return legal;
  }
  const others=alive.filter(i=>trickAllowed(ctx,seat,i,card));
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
    option.targetChoices = targetsFor(ctx,seat,card).map(i=>targetChoice(ctx,i));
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
    return ctx.alive().some(i=>(i!==seat || kind==='taoyuan' || kind==='wugu') && trickAllowed(ctx,seat,i,card));
  }
  if(kind==='tiesuo') {
    if(opts.target != null) return useTargets(ctx,seat,card,opts).includes(opts.target);
    return (!opts.noRecast && !opts.virtual && !card.virtual) || useTargets(ctx,seat,card,opts).length>0;
  }
  if(kind==='jiu') return !(p.turnMarks.jiu>=1) || ctx.ignoresCardLimit?.(seat,seat,card);
  if(kind==='tao') {const to=opts.healTarget??seat;return ctx.p(to)?.alive&&ctx.p(to).hp<ctx.p(to).maxHp&&ctx.cardTargetAllowed?.(seat,to,card)!==false;}
  return kind!=='shan' && kind!=='wuxie';
}
function* countered(ctx,source,target,card,againstSeat=source) {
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
        const declaration={card:actual,targets:[target],ineffectiveTargets:[],fromHand};
        yield* hook(ctx,'useCard',i,declaration);
        yield* hook(ctx,'targetsSpecified',i,declaration);
        negated=!negated;
        if(declaration.noResponse) return negated;
        responder=i;
        break;
      }
      if(responder==null) return negated;
      start=responder;
    }
  } finally {
    for(const entry of resolving.reverse()) {
      const discardedMaterials=yield* finishUsedCard(ctx,entry.seat,entry.card);
      if(!ctx.g.over) yield* hook(ctx,'cardFinished',entry.seat,{card:entry.card,targets:[target],discardedMaterials});
    }
  }
}
function* effective(ctx,source,target,card,targets,noResponse=false,againstSeat=source) {
  // 距离、空城等限制在选择目标时检查。合法指定后，失去手牌或坐骑不会撤销目标。
  if(!ctx.p(target).alive) return false;
  const data={source,target,card,targets,cancelled:false};
  yield* hook(ctx,'beforeTrickTarget',target,data);
  if(data.cancelled || !ctx.p(target).alive) return false;
  if((!noResponse && (yield* countered(ctx,source,target,card,againstSeat))) || !ctx.p(target).alive) return false;
  yield* hook(ctx,'trickEffective',target,data);
  return !data.cancelled && ctx.p(target).alive;
}
function* duel(ctx,source,target,card,noResponse=false) {
  let player=target,opponent=source;
  const announced=new Set();
  while(ctx.p(player).alive && ctx.p(opponent).alive) {
    const count=has(ctx,opponent,'wushuang')?2:1;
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
  ctx.log(ctx.name(target)+'展示了'+ctx.label(reveal)+'。');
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
    if(card.kind==='shandian' && result?.suit==='spade' && Number(result.rank)>=2 && Number(result.rank)<=9) {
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
    if(!p.alive || !p.judges.some(c=>c.id===card.id)) continue;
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
  const p=ctx.p(target), kind=key(card);
  if(['nanman','wanjian'].includes(kind) && !armorDisabled(ctx,target,seat,card) && armor(ctx,target,'tengjia')) return;
  if(kind==='nanman' && (has(ctx,target,'huoshou') || has(ctx,target,'juxiang'))) {
    if(has(ctx,target,'huoshou') && extra.damageSource!==target) ctx.voice?.(target,'huoshou');
    if(has(ctx,target,'juxiang') && !materialsOf(card).length) ctx.voice?.(target,'juxiang');
    return;
  }
  if(!(yield* effective(ctx,seat,target,card,targets,extra.noResponse))) return;
  if(kind==='juedou') yield* duel(ctx,seat,target,card,extra.noResponse);
  if(kind==='wuzhong') {
    ctx.draw(target,2);
    if(ctx.flush) yield* ctx.flush();
  }
  if(kind==='taoyuan') yield* heal(ctx,target);
  if(kind==='wugu' && extra.pool.length) {
    const id=yield* ctx.choose(target,'五谷丰登 · 取走一张亮出的牌',optionsFor(ctx,extra.pool));
    const index=extra.pool.findIndex(c=>c.id===id);
    const selected=extra.pool.splice(index,1)[0];
    ctx.gain(target,selected);ctx.log(ctx.name(target)+'获得'+ctx.label(selected)+'。');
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

export function* useCard(ctx,seat,card,opts={}) {
  card=heldFace(ctx,seat,card);
  const p=ctx.p(seat);
  const initial={card,cancellable:!!opts.cancellable};
  yield* hook(ctx,'beforeUseTargets',seat,initial);
  if(initial.cancelled) return;
  card=initial.card;
  const kind=key(card), info=cardInfo[kind];
  if(!playable(ctx,seat,card,opts)) throw new Error('当前不能使用这张牌。');
  const virtual=opts.virtual || card.virtual===true;
  const physical=virtual?null:[...p.hand,...p.equip,...(opts.fromPile || [])].find(c=>c.id===card.id);
  if(!virtual && !physical) throw new Error('这张牌不在自己的区域。');
  let targets=[], extra={}, recast=false;
  const universe=useTargets(ctx,seat,card,opts), fixed=opts.target;
  if(kind==='tiesuo') {
    if(!universe.length && virtual) throw new Error('没有可选择的连环目标。');
    if(opts.recast && !virtual && !opts.noRecast) recast=true;
    else if(fixed!=null) targets=[yield* chooseTarget(ctx,seat,universe,'选择铁索连环目标',fixed)];
    else {
      const choices=universe.map(i=>targetChoice(ctx,i));
      if(!virtual && !opts.noRecast) choices.push(recastChoice);
      const pick=yield* chooseBeforeCost(ctx,seat,'铁索连环 · 选择第一个目标或重铸',choices,opts.cancellable);
      if(pick==='cancel') return;
      if(pick==='recast') recast=true;else targets=[Number(pick)];
    }
    if(!recast && universe.some(i=>i!==targets[0])) {
      const more=yield* chooseBeforeCost(ctx,seat,'铁索连环 · 可再选一人',[...universe.filter(i=>i!==targets[0]).map(i=>targetChoice(ctx,i)),{value:'pass',label:'只选一人'}],opts.cancellable);
      if(more==='cancel') return;
      if(more!=='pass') targets.push(Number(more));
    }
  } else if(targetedCards.has(kind)) {
    const first=yield* chooseTarget(ctx,seat,universe,'【'+info.name+'】选择目标',fixed,opts.cancellable);
    if(first===null) return;
    targets=[first];
    if(kind==='jiedao') {
      const victims=ctx.alive().filter(i=>canSlash(ctx,targets[0],i));
      extra.victim=yield* chooseTarget(ctx,seat,victims,'借刀杀人 · 选择被攻击的角色',opts.victim,opts.cancellable);
      if(extra.victim===null) return;
      extra.victims=new Map([[targets[0],extra.victim]]);
    }
    if(kind==='sha' && !opts.singleTarget) {
      const lastHand=card.lastHandFrom===seat || (p.hand.length===1 && p.hand[0].id===card.id);
      const halberd=lastHand && p.equip.some(c=>key(c)==='fangtian' && !materialsOf(card).some(material=>material.id===c.id));
      const extraTargets=(halberd?2:0)+Number(tianyi(ctx,seat)==='win')+(ctx.extraSlashTargets?.(seat,card)||0);
      while(targets.length<1+extraTargets) {
        const others=universe.filter(i=>!targets.includes(i));
        if(!others.length) break;
        const pick=yield* chooseBeforeCost(ctx,seat,(halberd?'方天画戟':tianyi(ctx,seat)==='win'?'天义':'技能')+' · 可增加一名目标',[...others.map(i=>targetChoice(ctx,i)),{value:'pass',label:'完成选择'}],opts.cancellable);
        if(pick==='cancel') return;
        if(pick==='pass') break;
        targets.push(Number(pick));
      }
    }
  } else if(['nanman','wanjian','taoyuan','wugu'].includes(kind)) {
    targets=ctx.order(seat).filter(i=>(['taoyuan','wugu'].includes(kind)||i!==seat) && trickAllowed(ctx,seat,i,card));
  } else targets=[kind==='tao'?(opts.healTarget??seat):seat];

  if(opts.confirmUse && !(yield* opts.confirmUse(targets))) return;
  ctx.cardCommitted?.(seat);
  let used=false, claimed=false;
  const fromHand=usedFromHand(ctx,seat,card);
  try {
    if(physical) ctx.remove(physical);
    if(ctx.flush) yield* ctx.flush();
    if(recast) {ctx.discard(physical);ctx.draw(seat,1);ctx.log(ctx.name(seat)+'重铸【铁索连环】。');return;}
    ctx.log(ctx.name(seat)+'使用'+ctx.label(card)+(targets.length?'，目标为'+targets.map(i=>ctx.name(i)).join('、'):'')+'。');
    if(kind==='sha' && (!card.nature || card.nature==='normal') && armor(ctx,seat,'zhuque') &&
        (yield* optional(ctx,seat,'朱雀羽扇 · 将普通杀转换为火杀？'))) card={...card,nature:'fire'};
    if(opts.conversionSkill) ctx.voice?.(seat,opts.conversionSkill);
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
    const declaration={card,targets,source:seat,damageSource:seat,ineffectiveTargets:[],fromHand};
    used=true;
    yield* hook(ctx,'useCard',seat,declaration);
    yield* hook(ctx,'targetsSpecified',seat,declaration);
    targets=declaration.targets;
    const user=declaration.source ?? seat;
    extra.damageSource=declaration.damageSource===seat?user:declaration.damageSource;
    extra.noResponse=declaration.noResponse;
    if(kind==='jiedao'){
      for(const wielder of targets){
        if(extra.victims.has(wielder)||declaration.ineffectiveTargets.includes(wielder))continue;
        const victims=ctx.alive().filter(i=>canSlash(ctx,wielder,i));
        if(victims.length)extra.victims.set(wielder,yield* chooseTarget(ctx,user,victims,'借刀杀人 · 选择'+ctx.name(wielder)+'的攻击目标'));
        else declaration.ineffectiveTargets.push(wielder);
      }
    }
    if(kind==='sha') {
      if(!opts.noLimit && !declaration.noShaCount && !ctx.freeSlash?.(seat,card) && !targets.every(i=>ctx.ignoresCardLimit?.(seat,i,card))) p.turnMarks.sha=(p.turnMarks.sha||0)+1;
      const drank=p.turnMarks.drunk||0;p.turnMarks.drunk=0;
      const announced=new Set();
      for(const target of ctx.order(seat).filter(i=>targets.includes(i))) if(ctx.p(target).alive && !declaration.ineffectiveTargets.includes(target)) yield* slash(ctx,user,target,card,{drunk:drank,announced,noResponse:declaration.noResponse});
    } else if(kind==='tao') {
      for(const to of targets) if(ctx.p(to).alive && !declaration.ineffectiveTargets.includes(to)) yield* heal(ctx,to,1+(card.healBonus||0));
    }
    else if(kind==='jiu' && p.alive) {
      if(!ctx.ignoresCardLimit?.(seat,seat,card)) p.turnMarks.jiu=(p.turnMarks.jiu||0)+1;
      for(const i of targets)if(ctx.p(i).alive&&!declaration.ineffectiveTargets.includes(i)){
        const marks=ctx.p(i).turnMarks;marks.drunk=(marks.drunk||0)+1;
      }
    } else if(info.type==='equip' && p.alive) {
      const placement={card,materials:materialsOf(physical||card),destination:'equip',cancelled:false};
      yield* hook(ctx,'beforeCardPlacement',seat,placement);
      claimed=placement.cancelled;
      if(claimed || ctx.canEquip?.(seat,card)===false) return;
      const old=equipment(p,info.slot);
      if(old) {ctx.remove(old);ctx.discard(old);}
      p.equip.push(physical||card);
      yield* ctx.flush();
    } else if(info.type==='delay') {
      if(targets.length && !declaration.ineffectiveTargets.includes(targets[0]) && ctx.p(targets[0]).alive && ctx.canReceiveDelay?.(targets[0],card)!==false) ctx.p(targets[0]).judges.push(card);
    } else if(info.type==='trick') {
      if(kind==='wugu') {
        extra.pool=[];
        for(const target of targets) {
          const revealed=ctx.takeTop();
          if(revealed) extra.pool.push(revealed);
        }
        ctx.log('五谷丰登亮出'+extra.pool.map(c=>ctx.label(c)).join('、')+'。');
      }
      const affected=ctx.order(seat).filter(i=>targets.includes(i) && !declaration.ineffectiveTargets.includes(i));
      for(const target of affected) if(ctx.p(target).alive) yield* resolveTrick(ctx,user,target,card,extra,targets);
    }
  } finally {
    if(extra.pool) for(const left of extra.pool) ctx.discard(left);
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
  const firstId=yield* chooseBeforeCost(ctx,seat,'丈八蛇矛 · 选择第一张牌',optionsFor(ctx,firstChoices),cancellable);
  if(firstId==='cancel') return null;
  const first=firstChoices.find(c=>c.id===firstId);
  const seconds=available.filter(c=>c!==first && allowed(virtualCard('sha',[first,c])));
  const secondId=yield* chooseBeforeCost(ctx,seat,'丈八蛇矛 · 选择第二张牌',optionsFor(ctx,seconds),cancellable);
  if(secondId==='cancel') return null;
  return [first,seconds.find(c=>c.id===secondId)];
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
