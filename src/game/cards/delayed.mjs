import { cardInfo, cardNames } from './catalog.mjs';
import { damage } from './damage.mjs';
import { asPrinted, placed } from './helpers.mjs';
import { judge } from './judgment.mjs';
import { trickAllowed } from './targets.mjs';
import { effective } from './tricks.mjs';

export function* delayed(ctx,seat,card) {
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
