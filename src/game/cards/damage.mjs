import { cardNames } from './catalog.mjs';
import { armor, armorDisabled, effectRepetitions, finishUsedCard, handCountAtUse, has, heal, hook, usedFromHand } from './helpers.mjs';
import { respond } from './responses.mjs';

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
