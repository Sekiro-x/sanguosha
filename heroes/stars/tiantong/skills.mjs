import {randomInt} from 'node:crypto';
import {cardInfo,isRed,playable,useCard,canRescue} from '../../../cards.mjs';
import {
  held, others, face, voice, offer, buttons, target, cardPick, selection, seats,
  zoneChoice, kindsOf, gainSkill, deactivate
} from '../last-helpers.mjs';

const hasSlot=(p,slots)=>p.equip.some(c=>slots.includes(cardInfo[c.kind]?.slot));
export const armorAbsent=p=>!hasSlot(p,['armor']);
export const horseAbsent=p=>!hasSlot(p,['offhorse','defhorse']);
export const treasureAbsent=p=>!hasSlot(p,['treasure']);

export function* guolun(ctx,seat){
  const own=held(ctx.p(seat));
  const other=others(ctx,seat);
  const to=yield* target(ctx,seat,other.filter(i=>ctx.p(i).hand.length),'过论 · 展示谁的手牌？');
  const h=ctx.p(to).hand,shown=h[randomInt(h.length)];
  ctx.log(ctx.name(to)+'展示'+ctx.label(shown)+'。');
  const gift=yield* cardPick(ctx,seat,own,'过论 · 可用一张牌交换'+ctx.label(shown),true);
  if(!gift)return;
  const a=face(ctx,seat,gift).rank,b=face(ctx,to,shown).rank;
  const first=ctx.remove(gift),second=ctx.remove(shown,seat);
  ctx.gain(seat,second);ctx.gain(to,first);
  if(a!==b)ctx.draw(a<b?seat:to,1);
}

export function* juesi(ctx,seat){
  const p=ctx.p(seat);
  const own=held(ctx.p(seat));
  const other=others(ctx,seat);
  const cost=yield* cardPick(ctx,seat,own.filter(c=>face(ctx,seat,c).kind==='sha'),'决死 · 弃置杀');
  const to=yield* target(ctx,seat,other.filter(i=>ctx.inAttackRange(seat,i)&&held(ctx.p(i)).length),'决死 · 选择目标');
  ctx.discard(cost,seat);yield* ctx.flush();
  if(!p.alive||!ctx.p(to).alive)return;
  const paid=yield* cardPick(ctx,to,held(ctx.p(to)),'决死 · 弃置一张牌');
  if(!paid)return;
  const duel=face(ctx,to,paid).kind!=='sha';ctx.discard(paid,to);yield* ctx.flush();
  if(duel&&p.alive&&ctx.p(to).alive&&p.hp<=ctx.p(to).hp&&playable(ctx,seat,{kind:'juedou',virtual:true},{target:to}))yield* useCard(ctx,seat,{kind:'juedou',virtual:true},{target:to});
}

export function* jixu(ctx,seat){
  const p=ctx.p(seat);
  const m=p.turnMarks;
  const other=others(ctx,seat);
  const victims=yield* seats(ctx,seat,other,p.hp,'击虚 · 选择猜测的人');
  const yes=p.hand.some(c=>face(ctx,seat,c).kind==='sha'),wrong=[];
  const summary=[];
  for(const i of victims){
    const guess=yield* buttons(ctx,i,'击虚 · 猜测'+ctx.name(seat)+'手里有杀吗？',[['yes','有杀'],['no','没有杀']]);
    summary.push(ctx.name(i)+(guess==='yes'?'猜有杀':'猜无杀'));
    if((guess==='yes')!==yes)wrong.push(i);
  }
  ctx.log(summary.join('、')+'。'+ctx.name(seat)+(yes?'有杀。':'没有杀。'));
  if(yes){m.击虚猜错=wrong;m.击虚额外=wrong.length;}
  else for(const i of wrong){const c=yield* zoneChoice(ctx,seat,i,'击虚 · 弃置一张牌',true);if(c)ctx.discard(c,seat);}
  ctx.draw(seat,wrong.length);
}

export function shaLimitBonus(ctx,seat){return ctx.p(seat).turnMarks.击虚额外||0;}

export function* kunfen(ctx,seat,p,m){
  if(ctx.has(seat,'困奋')&&(!m.逢亮|| (yield* offer(ctx,seat,'困奋 · 失去1点体力并摸两张？')))){
    voice(ctx,seat,'困奋');yield* ctx.loseHp(seat);if(p.alive)ctx.draw(seat,2);
  }
}

export function* jujian(ctx,seat,p){
  if(ctx.has(seat,'举荐')){
    const cost=yield* cardPick(ctx,seat,held(p).filter(c=>kindsOf(face(ctx,seat,c))!=='basic'),'举荐 · 可弃一张非基本牌',true);
    if(cost){
      const to=yield* target(ctx,seat,others(ctx,seat),'举荐 · 选择一人');voice(ctx,seat,'举荐');ctx.discard(cost,seat);
      const q=ctx.p(to),options=[['draw','摸两张牌']];
      if(q.hp<q.maxHp)options.push(['heal','回复一点体力']);
      if(q.linked||q.flipped)options.push(['restore','复原武将牌']);
      const choice=yield* buttons(ctx,to,'举荐 · 选择效果',options);
      if(choice==='draw')ctx.draw(to,2);else if(choice==='heal')yield* ctx.recover(to);else {ctx.setLinked(to,false);if(q.flipped)yield* ctx.turnOver(to);}
    }
  }
}

export function* moshi(ctx,seat,p){
  if(ctx.has(seat,'默识')){
    for(const original of p.turnMarks.默识||[]){
      const view=c=>({...original,virtual:true,subcards:[c],suit:c.suit,rank:c.rank,color:isRed(c)?'red':'black'});
      const options={noRecast:true,noLimit:original.kind==='sha'};
      const c=yield* cardPick(ctx,seat,p.hand.filter(c=>playable(ctx,seat,view(c),options)),'默识 · 可将手牌当'+cardInfo[original.kind].name+'使用',true);
      if(!c)break;
      voice(ctx,seat,'默识');ctx.remove(c);yield* useCard(ctx,seat,view(c),options);
    }
  }
}

export function* fanxiang(ctx,seat,p){
  if(ctx.has(seat,'返乡')&&!p.marks.返乡&&ctx.alive().some(i=>p.marks.良助?.includes(i)&&ctx.p(i).hp<ctx.p(i).maxHp)){
    voice(ctx,seat,'返乡');p.marks.返乡=true;p.maxHp++;deactivate(p,'良助');gainSkill(p,'xiaoji');yield* ctx.recover(seat);
  }
}

export function* jiqiao(ctx,seat,p){
  if(ctx.has(seat,'机巧')){
    const cost=yield* selection(ctx,seat,held(p),Infinity,'机巧 · 可弃任意张牌',0);
    if(cost.length){voice(ctx,seat,'机巧');
      const count=cost.length+cost.filter(c=>kindsOf(face(ctx,seat,c))==='equip').length;
      for(const c of cost)ctx.discard(c,seat);
      const shown=Array.from({length:count},()=>ctx.takeTop());
      ctx.log('机巧亮出'+shown.map(ctx.label).join('、')+'。');
      ctx.gain(seat,...shown.filter(c=>kindsOf(c)!=='equip'));for(const c of shown.filter(c=>kindsOf(c)==='equip'))ctx.discard(c);
    }
  }
}

export function* songsang(ctx,seat){
  for(const i of ctx.order(seat))if(ctx.has(i,'送丧')&&!ctx.p(i).marks.送丧&&(yield* offer(ctx,i,'送丧 · 获得展骥？'))){
    const q=ctx.p(i);q.marks.送丧=true;voice(ctx,i,'送丧');if(q.hp<q.maxHp)yield* ctx.recover(i);else q.maxHp++;gainSkill(q,'展骥');
  }
}

export function* dying(ctx,seat,dyingState){
  const p=ctx.p(seat);
  if(ctx.has(seat,'逢亮')&&!p.marks.逢亮){
    p.marks.逢亮=true;voice(ctx,seat,'逢亮');yield* ctx.loseMaxHp(seat);
    if(p.alive){yield* ctx.recover(seat,2-p.hp);gainSkill(p,'tiaoxin');}
  }
  for(const i of ctx.order(seat)){
    if(!p.alive||p.hp>0)break;
    if(!ctx.has(i,'陈情')||ctx.p(i).marks.陈情轮===ctx.g.round)continue;
    const to=yield* target(ctx,i,others(ctx,i).filter(j=>j!==seat),'陈情 · 令一人摸四弃四',true);
    if(to==null)continue;
    voice(ctx,i,'陈情');ctx.p(i).marks.陈情轮=ctx.g.round;ctx.draw(to,4);yield* ctx.flush();
    const picks=yield* selection(ctx,to,held(ctx.p(to)),4,'陈情 · 弃置四张牌',4);
    const suits=new Set(picks.map(c=>face(ctx,to,c).suit));for(const c of picks)ctx.discard(c,to);
    const peach={kind:'tao',virtual:true},options={healTarget:seat};
    if(suits.size===4&&p.alive&&canRescue(ctx,to,seat,dyingState)&&playable(ctx,to,peach,options))yield* useCard(ctx,to,peach,options);
  }
}

export function* liangzhu(ctx,seat) {
  if(ctx.g.inPlay&&ctx.g.turn===seat)for(const i of ctx.order(seat)){
    if(!ctx.has(i,'良助'))continue;
    const mode=yield* buttons(ctx,i,'良助 · 选择摸牌角色',[['self','自己摸一张'],['target','令'+ctx.name(seat)+'摸两张']],true);
    if(!mode)continue;
    voice(ctx,i,'良助');if(mode==='self')ctx.draw(i,1);
    else {ctx.draw(seat,2);(ctx.p(i).marks.良助??=[]).push(seat);}
  }
}

export function zhanji(ctx,seat,p,d) {
  if(ctx.has(seat,'展骥')&&ctx.g.turn===seat&&ctx.g.inPlay){
    if(p.marks.展骥跳过?.includes(d.cards[0]?.id)){p.marks.展骥跳过=p.marks.展骥跳过.filter(id=>id!==d.cards[0].id);}
    else {voice(ctx,seat,'展骥');const extra=ctx.draw(seat,1);if(extra.length)(p.marks.展骥跳过??=[]).push(extra[0].id);}
  }
}

export function rememberMoshi(ctx,event,seat,p,c) {
  if(event==='useCard'&&ctx.has(seat,'默识')&&ctx.g.turn===seat&&ctx.g.inPlay&&['basic','trick'].includes(kindsOf(c))){
    const used=p.turnMarks.默识??=[];if(used.length<2)used.push({kind:c.kind,nature:c.nature});
  }
}
