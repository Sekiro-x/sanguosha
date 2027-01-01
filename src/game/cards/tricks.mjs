import { cardNames, key, suitNames } from './catalog.mjs';
import { damage } from './damage.mjs';
import { finishUsedCard, handCountAtUse, has, heldFace, hook, optionsFor, pass, usedFromHand } from './helpers.mjs';
import { respond } from './responses.mjs';

export function* countered(ctx,source,target,card,againstSeat=source,replay) {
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

export function* effective(ctx,source,target,card,targets,noResponse=false,againstSeat=source,replay) {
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

export function* duel(ctx,source,target,card,noResponse=false) {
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

export function* fireAttack(ctx,source,target,card) {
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
