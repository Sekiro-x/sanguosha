import { asPrinted, has, hook, placed } from './helpers.mjs';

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
