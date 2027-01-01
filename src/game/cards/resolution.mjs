import { cardInfo, cardNames, equipmentSlot, isBlack, key } from './catalog.mjs';
import { damage } from './damage.mjs';
import { armor, armorDisabled, cardChoice, chooseBeforeCost, chooseTarget, discardable, effectRepetitions, equipment, finishUsedCard, genderOf, handCountAtUse, has, heal, heldFace, hook, materialsOf, moveSelected, optional, optionsFor, pass, placed, recastChoice, releaseMaterials, targetChoice, tianyi, usedFromHand, zoneCards } from './helpers.mjs';
import { respond, useDodge } from './responses.mjs';
import { canSlash, playable, targetedCards, useTargets } from './targets.mjs';
import { duel, effective, fireAttack } from './tricks.mjs';

export function* axe(ctx,source) {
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

export function* requestedSlash(ctx,seat,target,message,source,opts={}) {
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

export function* resolveTrick(ctx,seat,target,card,extra,targets) {
  try {
    return yield* resolveTrickEffect(ctx,seat,target,card,extra,targets);
  } finally {
    if(card.kind==='juedou'&&!ctx.g.over)yield* hook(ctx,'cardTargetFinished',seat,{source:seat,target,card});
  }
}

export function* resolveTrickEffect(ctx,seat,target,card,extra,targets) {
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

export function resolutionOrder(ctx,seat,targets,declaration,card) {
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
