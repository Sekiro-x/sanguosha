import {randomInt} from 'node:crypto';
import {cardInfo, isRed, useCard, playable, damage} from './cards.mjs';

export const held=p=>[...p.hand,...p.equip];
export const others=(ctx,seat)=>ctx.alive().filter(i=>i!==seat);
export const face=(ctx,seat,c)=>ctx.cardFace(seat,c,ctx.p(seat).hand.some(h=>h.id===c.id)?'hand':'equip');
export const opponentCard=(ctx,seat,owner,reason)=>zoneChoice(ctx,seat,owner,reason);
const pass={value:'pass',label:'放弃'};
export const voice=(ctx,seat,id)=>{ctx.voice(seat,id);ctx.log(ctx.name(seat)+'发动【'+id+'】。');};
export function* offer(ctx,seat,label) {
  return (yield* ctx.choose(seat,label,[{value:'yes',label:'发动'},pass]))==='yes';
}
export function* buttons(ctx,seat,text,choices,optional=false){
  if(!choices.length)return null;
  const options=choices.map(([value,label])=>({value,label}));
  if(optional)options.push(pass);
  const v=options.length===1?options[0].value:yield* ctx.choose(seat,text,options);
  return v==='pass'?null:v;
}
export function* target(ctx,seat,ids,text,optional=false){
  if(!ids.length)return null;
  const opts=ids.map(i=>({value:String(i),label:ctx.name(i),target:i}));
  if(optional)opts.push(pass);
  const v=opts.length===1?opts[0].value:yield* ctx.choose(seat,text,opts);
  return v==='pass'?null:Number(v);
}
export function* cardPick(ctx,seat,cards,text,optional=false) {
  if(!cards.length)return null;
  const opts=cards.map(c=>({value:c.id,card:c.id,label:ctx.label(c)}));
  if(optional)opts.push(pass);
  const v=opts.length===1?opts[0].value:yield* ctx.choose(seat,text,opts);
  return cards.find(c=>c.id===v)??null;
}
export function* selection(ctx,seat,pool,cap,text,min=1) {
  const picked=[];
  while(picked.length<Math.min(pool.length,cap)){
    const c=yield* cardPick(ctx,seat,pool.filter(a=>!picked.includes(a)),text,picked.length>=min);
    if(!c)break;
    picked.push(c);
  }
  return picked;
}
export function* seats(ctx,seat,ids,cap,text,min=1){
  const selected=[];
  while(selected.length<Math.min(ids.length,cap)){
    const i=yield* target(ctx,seat,ids.filter(i=>!selected.includes(i)),text,selected.length>=min);
    if(i==null)break;
    selected.push(i);
  }
  return selected;
}
export function* zoneChoice(ctx,seat,owner,reason,discard=false,discarder=seat){
  const p=ctx.p(owner);
  const visible=(owner===seat?held(p):p.equip).filter(c=>!discard||ctx.canDiscard(discarder,owner,c));
  const opts=visible.map(c=>({value:c.id,label:ctx.label(c),card:c.id}));
  if(owner!==seat && p.hand.length)opts.unshift({value:'hidden',label:'一张暗置手牌'});
  if(!opts.length)return null;
  const v=opts.length===1?opts[0].value:yield* ctx.choose(seat,reason,opts);
  return v==='hidden'?p.hand[randomInt(p.hand.length)]:visible.find(c=>c.id===v);
}
export function give(ctx,to,cards,by){
  const gone=cards.map(c=>ctx.remove(c,by)).filter(Boolean);
  ctx.gain(to,...gone);
}
function canSum(cards,sum){
  const possible=new Set([0]);
  for(const card of cards)for(const n of [...possible])if(n+card.rank<=sum)possible.add(n+card.rank);
  return possible.has(sum);
}
const allNames=['过论','决死','击虚','督粮','资援','抚蛮','断发','闪袭','戡难','雪恨','赠刀','问卦'];
const limited=new Set(['过论','击虚','督粮','资援','闪袭','雪恨']);
function eligible(ctx,seat,id) {
  const p=ctx.p(seat), m=p.turnMarks;
  const other=others(ctx,seat), own=held(p);
  if(id==='问卦')return !m.问卦 && own.length && ctx.alive().some(i=>ctx.has(i,'问卦'));
  if(!ctx.has(seat,id)||(limited.has(id)&&m[id]))return false;
  switch(id){
    case '过论': return other.some(i=>ctx.p(i).hand.length);
    case '决死': return own.some(c=>face(ctx,seat,c).kind==='sha') && other.some(i=>ctx.inAttackRange(seat,i)&&held(ctx.p(i)).length);
    case '击虚': return p.hp>0 && other.length;
    case '督粮': return other.some(i=>held(ctx.p(i)).length);
    case '资援': return other.length && canSum(p.hand,13);
    case '抚蛮': return own.length && ctx.alive().some(i=>!m.抚蛮?.includes(i));
    case '断发': return (m.断发||0)<p.maxHp && own.some(c=>!isRed(face(ctx,seat,c)));
    case '闪袭': return own.some(c=>isRed(face(ctx,seat,c))&&cardInfo[face(ctx,seat,c).kind].type==='basic') && other.some(i=>ctx.inAttackRange(seat,i)&&held(ctx.p(i)).length);
    case '戡难': return !m.戡难赢 && (m.戡难?.length||0)<p.hp && p.hand.length && other.some(i=>!m.戡难?.includes(i)&&ctx.p(i).hand.length&&ctx.canPindian(seat,i));
    case '雪恨': return own.some(c=>isRed(face(ctx,seat,c))) && ctx.alive().length;
    case '赠刀': return !p.marks.赠刀用 && p.equip.length && other.length;
    default:return false;
  }
}
export function activeSkills(ctx,seat){
  if(!ctx.g.inPlay||ctx.g.turn!==seat||!ctx.p(seat).alive)return [];
  return allNames.filter(id=>eligible(ctx,seat,id)).map(id=>({value:'skill:'+id,label:id}));
}
export function clearPhase(p){
  for(const id of [...allNames,'戡难赢','击虚猜错','击虚额外'])delete p.turnMarks[id];
}
export function* useSkill(ctx,seat,id){
  const p=ctx.p(seat), m=p.turnMarks, own=held(p), other=others(ctx,seat);
  if(!eligible(ctx,seat,id))throw new Error('当前不能发动'+id);
  if(limited.has(id))m[id]=true;
  if(id!=='问卦')voice(ctx,seat,id);
  switch(id){
    case '过论':{
      const to=yield* target(ctx,seat,other.filter(i=>ctx.p(i).hand.length),'过论 · 展示谁的手牌？');
      const h=ctx.p(to).hand,shown=h[randomInt(h.length)];
      ctx.log(ctx.name(to)+'展示'+ctx.label(shown)+'。');
      const gift=yield* cardPick(ctx,seat,own,'过论 · 可用一张牌交换'+ctx.label(shown),true);
      if(!gift)break;
      const a=face(ctx,seat,gift).rank,b=face(ctx,to,shown).rank;
      const first=ctx.remove(gift),second=ctx.remove(shown,seat);
      ctx.gain(seat,second);ctx.gain(to,first);
      if(a!==b)ctx.draw(a<b?seat:to,1);
      break;
    }
    case '决死':{
      const cost=yield* cardPick(ctx,seat,own.filter(c=>face(ctx,seat,c).kind==='sha'),'决死 · 弃置杀');
      const to=yield* target(ctx,seat,other.filter(i=>ctx.inAttackRange(seat,i)&&held(ctx.p(i)).length),'决死 · 选择目标');
      ctx.discard(cost,seat);yield* ctx.flush();
      if(!p.alive||!ctx.p(to).alive)break;
      const paid=yield* cardPick(ctx,to,held(ctx.p(to)),'决死 · 弃置一张牌');
      if(!paid)break;
      const duel=face(ctx,to,paid).kind!=='sha';ctx.discard(paid,to);yield* ctx.flush();
      if(duel&&p.alive&&ctx.p(to).alive&&p.hp<=ctx.p(to).hp&&playable(ctx,seat,{kind:'juedou',virtual:true},{target:to}))yield* useCard(ctx,seat,{kind:'juedou',virtual:true},{target:to});
      break;
    }
    case '击虚':{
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
      ctx.draw(seat,wrong.length);break;
    }
    case '督粮':{
      const to=yield* target(ctx,seat,other.filter(i=>held(ctx.p(i)).length),'督粮 · 选择一人');
      const c=yield* zoneChoice(ctx,seat,to,'督粮 · 获得一张牌');give(ctx,seat,[c],seat);
      const mode=yield* buttons(ctx,seat,'督粮 · 选择效果',[['top','观看牌堆顶两张'],['later','下次摸牌阶段多摸一张']]);
      if(mode==='later')ctx.p(to).marks.督粮=(ctx.p(to).marks.督粮||0)+1;
      else {
        const shown=[ctx.takeTop(),ctx.takeTop()];
        const basics=shown.filter(x=>cardInfo[x.kind].type==='basic');
        const visible='督粮 · 牌堆顶为'+shown.map(ctx.label).join('、');
        if(!basics.length)yield* ctx.choose(seat,visible+'，其中没有基本牌。',[{value:'ok',label:'确认'}]);
        const keep=yield* selection(ctx,seat,basics,2,visible+'，选择交给对方的基本牌',0);
        ctx.gain(to,...keep);ctx.g.deck.push(...shown.filter(x=>!keep.includes(x)).reverse());
      }break;
    }
    case '资援':{
      let left=13;const cards=[];
      while(left){
        const rest=p.hand.filter(c=>!cards.includes(c));
        const c=yield* cardPick(ctx,seat,rest.filter(c=>c.rank<=left&&canSum(rest.filter(x=>x!==c),left-c.rank)),'资援 · 尚差'+left+'点');
        cards.push(c);left-=c.rank;
      }
      const to=yield* target(ctx,seat,other,'资援 · 交给谁？');give(ctx,to,cards);yield* ctx.recover(to);break;
    }
    case '抚蛮':{
      const cost=yield* cardPick(ctx,seat,own,'抚蛮 · 弃置一张牌');
      const to=yield* target(ctx,seat,ctx.alive().filter(i=>!m.抚蛮?.includes(i)),'抚蛮 · 选择一人');
      (m.抚蛮??=[]).push(to);ctx.discard(cost,seat);yield* ctx.flush();
      const slash=ctx.g.discard.findLast(c=>c.kind==='sha');
      if(slash&&ctx.p(to).alive){give(ctx,to,[slash]);(ctx.p(to).marks.抚蛮牌??=[]).push({id:slash.id,owner:seat,serial:ctx.g.turnSerial});}break;
    }
    case '断发':{
      const cards=yield* selection(ctx,seat,own.filter(c=>!isRed(face(ctx,seat,c))),p.maxHp-(m.断发||0),'断发 · 选择弃置的黑色牌');
      m.断发=(m.断发||0)+cards.length;for(const c of cards)ctx.discard(c,seat);ctx.draw(seat,cards.length);break;
    }
    case '闪袭':{
      const cost=yield* cardPick(ctx,seat,own.filter(c=>isRed(face(ctx,seat,c))&&cardInfo[face(ctx,seat,c).kind].type==='basic'),'闪袭 · 选择红色基本牌');
      const to=yield* target(ctx,seat,other.filter(i=>ctx.inAttackRange(seat,i)&&held(ctx.p(i)).length),'闪袭 · 选择攻击范围内的目标');
      ctx.discard(cost,seat);const c=yield* zoneChoice(ctx,seat,to,'闪袭 · 选择令目标弃置的牌',true,to);if(!c)break;
      const dodge=face(ctx,to,c).kind==='shan';ctx.discard(c,to);
      const viewer=dodge?seat:to, seen=dodge?to:seat;
      yield* ctx.choose(viewer,'闪袭 · '+ctx.name(seen)+'的手牌：'+(ctx.p(seen).hand.map(ctx.label).join('、')||'无'),[{value:'ok',label:'确认'}]);break;
    }
    case '戡难':{
      const to=yield* target(ctx,seat,other.filter(i=>!m.戡难?.includes(i)&&ctx.p(i).hand.length&&ctx.canPindian(seat,i)),'戡难 · 选择拼点对手');
      (m.戡难??=[]).push(to);
      const result=yield* ctx.pindian(seat,to,id);
      if(result.fromRank!==result.toRank){const w=result.won?seat:to;ctx.p(w).marks.戡难=(ctx.p(w).marks.戡难||0)+1;if(w===seat)m.戡难赢=true;}break;
    }
    case '雪恨':{
      const c=yield* cardPick(ctx,seat,own.filter(c=>isRed(face(ctx,seat,c))),'雪恨 · 弃置红色牌');
      const targets=yield* seats(ctx,seat,ctx.alive(),Math.max(1,p.maxHp-p.hp),'雪恨 · 选择横置的角色');
      ctx.discard(c,seat);for(const i of targets)ctx.setLinked(i,true);
      const to=yield* target(ctx,seat,targets,'雪恨 · 对谁造成火焰伤害？');yield* damage(ctx,seat,to,1,'fire');break;
    }
    case '赠刀':{
      const cards=yield* selection(ctx,seat,p.equip,p.equip.length,'赠刀 · 选择置于对方武将牌旁的装备');
      const to=yield* target(ctx,seat,other,'赠刀 · 选择一人');p.marks.赠刀用=true;ctx.toPile(to,'赠刀',cards);break;
    }
    case '问卦':{
      const to=yield* target(ctx,seat,ctx.alive().filter(i=>ctx.has(i,'问卦')),'问卦 · 向谁问卦？');
      const gift=yield* cardPick(ctx,seat,own,'问卦 · 选择一张牌');m.问卦=true;voice(ctx,to,id);
      if(to!==seat)give(ctx,to,[gift]);
      const dir=yield* buttons(ctx,to,'问卦 · 将'+ctx.label(gift)+'放到哪一端？',[['top','牌堆顶'],['bottom','牌堆底']],to!==seat);
      if(!dir)break;
      ctx.remove(gift);if(dir==='top')ctx.g.deck.push(gift);else ctx.g.deck.unshift(gift);
      for(const i of new Set([to,seat])){
        const drawFrom=ctx.has(i,'cunmu')?undefined:{fromBottom:dir==='top'};
        ctx.draw(i,1,drawFrom);
      }break;
    }
  }
  yield* ctx.flush();
}
