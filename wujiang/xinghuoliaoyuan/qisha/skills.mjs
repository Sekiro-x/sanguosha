import {cardInfo,damage,isRed,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {
  held, others, face, voice, offer, buttons, target, cardPick, selection, seats,
  zoneChoice, give, kindsOf, deactivate, extraTargets
} from '../last-helpers.mjs';

export function* xuehen(ctx,seat){
  const p=ctx.p(seat);
  const own=held(ctx.p(seat));
  const c=yield* cardPick(ctx,seat,own.filter(c=>isRed(face(ctx,seat,c))),'雪恨 · 弃置红色牌');
  const targets=yield* seats(ctx,seat,ctx.alive(),Math.max(1,p.maxHp-p.hp),'雪恨 · 选择横置的角色');
  ctx.discard(c,seat);for(const i of targets)ctx.setLinked(i,true);
  const to=yield* target(ctx,seat,targets,'雪恨 · 对谁造成火焰伤害？');yield* damage(ctx,seat,to,1,'fire');
}

export function* zengdao(ctx,seat){
  const p=ctx.p(seat);
  const other=others(ctx,seat);
  const cards=yield* selection(ctx,seat,p.equip,p.equip.length,'赠刀 · 选择置于对方武将牌旁的装备');
  const to=yield* target(ctx,seat,other,'赠刀 · 选择一人');p.marks.赠刀用=true;ctx.toPile(to,'赠刀',cards);
}

export function* wengua(ctx,seat,id){
  const p=ctx.p(seat);
  const m=p.turnMarks;
  const own=held(ctx.p(seat));
  const to=yield* target(ctx,seat,ctx.alive().filter(i=>ctx.has(i,'问卦')),'问卦 · 向谁问卦？');
  const gift=yield* cardPick(ctx,seat,own,'问卦 · 选择一张牌');m.问卦=true;voice(ctx,to,id);
  if(to!==seat)give(ctx,to,[gift]);
  const dir=yield* buttons(ctx,to,'问卦 · 将'+ctx.label(gift)+'放到哪一端？',[['top','牌堆顶'],['bottom','牌堆底']],to!==seat);
  if(!dir)return;
  ctx.remove(gift);if(dir==='top')ctx.g.deck.push(gift);else ctx.g.deck.unshift(gift);
  for(const i of new Set([to,seat])){
    const drawFrom=ctx.has(i,'cunmu')?undefined:{fromBottom:dir==='top'};
    ctx.draw(i,1,drawFrom);
  }
}

export function distanceBonus(ctx,from,to){
  return -Number(ctx.has(from,'义从'))+Number(ctx.has(to,'义从')&&ctx.p(to).maxHp-ctx.p(to).hp>=2);
}
export function ignoresCardLimit(ctx,from,to){return ctx.p(from).turnMarks.虎啸?.includes(to);}

export function* luanzhan(ctx,seat,d,p,c,t){
  if(ctx.has(seat,'乱战')&&(c.kind==='sha'||(t==='trick'&&['spade','club'].includes(c.suit)))){
    const n=p.marks.乱战||0;
    yield* extraTargets(ctx,seat,d,ctx.alive(),n,'乱战');
    if(d.targets.length<n)p.marks.乱战=0;
  }
}

export function* qiaomeng(ctx,seat,d,c){
  if(ctx.has(seat,'趫猛')&&!isRed(c)&&(c.color==='black'||c.suit==='spade'||c.suit==='club')){
    const to=yield* target(ctx,seat,d.targets.filter(i=>i!==seat&&held(ctx.p(i)).some(x=>ctx.canDiscard(seat,i,x))),'趫猛 · 可弃置目标一张牌',true);
    if(to!=null){
      voice(ctx,seat,'趫猛');const picked=yield* zoneChoice(ctx,seat,to,'趫猛 · 选择一张牌',true);
      if(picked){const type=kindsOf(face(ctx,to,picked));
        if(type==='equip')give(ctx,seat,[picked],seat);
        else {ctx.discard(picked,seat);if(type==='trick'||type==='delay')d.noResponse=true;}
      }
    }
  }
}

export function* fengpo(ctx,seat,d,p,c){
  if(ctx.has(seat,'凤魄')&&ctx.g.turn===seat&&['sha','juedou'].includes(c.kind)){
    const key='凤魄'+c.kind;
    const first=!p.turnMarks[key];p.turnMarks[key]=true;
    if(first&&d.targets.length===1){
      const n=held(ctx.p(d.targets[0])).filter(x=>face(ctx,d.targets[0],x).suit==='diamond').length;
      const mode=yield* buttons(ctx,seat,'凤魄 · 选择效果',[['one','摸X张，伤害+1'],['many','摸一张，伤害+X']],true);
      if(mode){voice(ctx,seat,'凤魄');ctx.draw(seat,mode==='one'?n:1);c.starFengpo=mode==='one'?1:n;}
    }
  }
}

export function* jijun(ctx,seat,d,c,t){
  if(ctx.has(seat,'集军')&&ctx.g.inPlay&&ctx.g.turn===seat&&d.targets.includes(seat)&&(t!=='equip'||cardInfo[c.kind].slot==='weapon')&&(yield* offer(ctx,seat,'集军 · 进行判定，收为“方”？'))){
    voice(ctx,seat,'集军');const result=yield* judge(ctx,seat,'集军');
    if(result&&ctx.g.discard.some(x=>x.id===result.id)&&(yield* offer(ctx,seat,'集军 · 将'+ctx.label(result)+'置为方？')))ctx.toPile(seat,'方',[result]);
  }
}

export function* yinbing(ctx,seat,p){
  if(ctx.has(seat,'引兵')){
    const picks=yield* selection(ctx,seat,held(p).filter(c=>kindsOf(face(ctx,seat,c))!=='basic'),Infinity,'引兵 · 可将非基本牌置于武将牌上',0);
    if(picks.length){voice(ctx,seat,'引兵');ctx.toPile(seat,'引兵',picks);}
  }
}

export function* wuji(ctx,seat,p,m){
  if(ctx.has(seat,'武继')&&!m.武继&&(p.turnMarks.武继||0)>=3){
    voice(ctx,seat,'武继');m.武继=true;p.maxHp++;yield* ctx.recover(seat);deactivate(p,'虎啸');
    const found=[...ctx.g.deck,...ctx.g.discard,...ctx.g.players.flatMap(q=>q.equip)].find(c=>c.kind==='qinglong');
    if(found)give(ctx,seat,[found],seat);
  }
}

export function* fangtong(ctx,seat,p){
  if(ctx.has(seat,'方统')&&p.piles.方?.length){
    const c=yield* cardPick(ctx,seat,held(p),'方统 · 可弃一张牌，与“方”凑成36点',true);
    if(c){voice(ctx,seat,'方统');const n=face(ctx,seat,c).rank;ctx.discard(c,seat);
      const picks=yield* selection(ctx,seat,p.piles.方,Infinity,'方统 · 选择移去的“方”',0);
      for(const x of picks)ctx.discard(x);
      if(n+picks.reduce((s,x)=>s+x.rank,0)===36){const to=yield* target(ctx,seat,others(ctx,seat),'方统 · 对一人造成三点雷电伤害');if(to!=null)yield* damage(ctx,seat,to,3,'thunder');}
    }
  }
}

export function* fuzhu(ctx,seat,p){
  if((ctx.gender?.(seat)??p.gender)==='male')for(const i of ctx.order(seat)){
    if(i===seat||!p.alive||!ctx.has(i,'伏诛')||ctx.g.deck.length>ctx.p(i).hp*10||!ctx.g.deck.some(c=>c.kind==='sha'))continue;
    if(!(yield* offer(ctx,i,'伏诛 · 依次对'+ctx.name(seat)+'使用牌堆中的杀？')))continue;
    voice(ctx,i,'伏诛');
    const slashes=ctx.g.deck.slice().reverse().filter(c=>c.kind==='sha').slice(0,ctx.g.players.length);
    for(const c of slashes){
      if(!p.alive||!ctx.p(i).alive)break;
      if(!ctx.g.deck.includes(c)||!playable(ctx,i,c,{target:seat,noLimit:true,ignoreRange:true}))continue;
      yield* useCard(ctx,i,c,{fromPile:ctx.g.deck,target:seat,noLimit:true,ignoreRange:true,singleTarget:true});
    }
    ctx.shuffleDeck();
  }
}

export function* juedi(ctx,seat,p){
  const pile=p.piles?.引兵;
  if(ctx.has(seat,'绝地')&&pile?.length){
    voice(ctx,seat,'绝地');const to=yield* target(ctx,seat,[seat,...others(ctx,seat).filter(i=>ctx.p(i).hp<=p.hp)],'绝地 · 选自己移去引兵，或将牌交给他人');
    const n=pile.length;
    if(to===seat){for(const c of [...pile])ctx.discard(c);ctx.draw(seat,Math.max(0,p.maxHp-p.hand.length));}
    else {give(ctx,to,[...pile]);yield* ctx.recover(to);ctx.draw(to,n);}
  }
}

export function* weilu(ctx,seat,p){
  const foes=p.marks.威虏;
  if(ctx.has(seat,'威虏')&&foes?.length){
    const victims=foes.splice(0);
    for(const i of victims){
      const q=ctx.p(i);if(!q.alive||q.hp<=1)continue;
      voice(ctx,seat,'威虏');const n=q.hp-1;(p.turnMarks.威虏??=[]).push([i,n]);yield* ctx.loseHp(i,n);
    }
  }
}

export function onDealDamage(ctx,seat,p,d) {
  if(ctx.has(seat,'乱战')){p.marks.乱战=(p.marks.乱战||0)+1;voice(ctx,seat,'乱战');}
  if(ctx.g.turn===seat)p.turnMarks.武继=(p.turnMarks.武继||0)+d.amount;
  if(d.nature==='fire'&&ctx.has(seat,'虎啸')&&ctx.p(d.target).alive){ctx.draw(d.target,1);(p.turnMarks.虎啸??=[]).push(d.target);voice(ctx,seat,'虎啸');}
}

export function* onDamage(ctx,seat,p,c,d) {
  if(ctx.has(seat,'威虏')&&d.source!=null&&d.source!==seat){const foes=p.marks.威虏??=[];if(!foes.includes(d.source))foes.push(d.source);voice(ctx,seat,'威虏');}
  if(ctx.has(seat,'引兵')&&p.piles.引兵?.length&&['sha','juedou'].includes(c?.kind))ctx.discard(yield* cardPick(ctx,seat,p.piles.引兵,'引兵 · 移去一张牌'));
}
