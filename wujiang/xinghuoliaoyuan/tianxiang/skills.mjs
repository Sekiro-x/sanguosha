import {playable,useCard,cardInfo,isRed} from '../../../src/game/cards/index.mjs';
import {
  offer, kindsOf, held, others, face, voice, buttons, target, cardPick, selection,
  zoneChoice, give, materials
} from '../last-helpers.mjs';

export const suitCount=p=>new Set(p.equip.map(c=>c.suit)).size;

export function canSum(cards,sum){
  const possible=new Set([0]);
  for(const card of cards)for(const n of [...possible])if(n+card.rank<=sum)possible.add(n+card.rank);
  return possible.has(sum);
}

export function* duliang(ctx,seat){
  const other=others(ctx,seat);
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
  }
}

export function* ziyuan(ctx,seat){
  const p=ctx.p(seat);
  const other=others(ctx,seat);
  let left=13;const cards=[];
  while(left){
    const rest=p.hand.filter(c=>!cards.includes(c));
    const c=yield* cardPick(ctx,seat,rest.filter(c=>c.rank<=left&&canSum(rest.filter(x=>x!==c),left-c.rank)),'资援 · 尚差'+left+'点');
    cards.push(c);left-=c.rank;
  }
  const to=yield* target(ctx,seat,other,'资援 · 交给谁？');give(ctx,to,cards);yield* ctx.recover(to);
}

export function* fuman(ctx,seat,id){
  const p=ctx.p(seat);
  const m=p.turnMarks;
  const own=held(ctx.p(seat));
  const cost=yield* cardPick(ctx,seat,own,'抚蛮 · 弃置一张牌');
  const to=yield* target(ctx,seat,ctx.alive().filter(i=>!m.抚蛮?.includes(i)),'抚蛮 · 选择一人');
  (m.抚蛮??=[]).push(to);ctx.discard(cost,seat);yield* ctx.flush();
  const slash=ctx.g.discard.findLast(c=>c.kind==='sha');
  if(slash&&ctx.p(to).alive){give(ctx,to,[slash]);(ctx.p(to).marks.抚蛮牌??=[]).push({id:slash.id,owner:seat,serial:ctx.g.turnSerial});}
}

export function* duanfa(ctx,seat){
  const p=ctx.p(seat);
  const m=p.turnMarks;
  const own=held(ctx.p(seat));
  const cards=yield* selection(ctx,seat,own.filter(c=>!isRed(face(ctx,seat,c))),p.maxHp-(m.断发||0),'断发 · 选择弃置的黑色牌');
  m.断发=(m.断发||0)+cards.length;for(const c of cards)ctx.discard(c,seat);ctx.draw(seat,cards.length);
}

export function* shanxi(ctx,seat){
  const own=held(ctx.p(seat));
  const other=others(ctx,seat);
  const cost=yield* cardPick(ctx,seat,own.filter(c=>isRed(face(ctx,seat,c))&&cardInfo[face(ctx,seat,c).kind].type==='basic'),'闪袭 · 选择红色基本牌');
  const to=yield* target(ctx,seat,other.filter(i=>ctx.inAttackRange(seat,i)&&held(ctx.p(i)).length),'闪袭 · 选择攻击范围内的目标');
  ctx.discard(cost,seat);const c=yield* zoneChoice(ctx,seat,to,'闪袭 · 选择令目标弃置的牌',true,to);if(!c)return;
  const dodge=face(ctx,to,c).kind==='shan';ctx.discard(c,to);
  const viewer=dodge?seat:to, seen=dodge?to:seat;
  yield* ctx.choose(viewer,'闪袭 · '+ctx.name(seen)+'的手牌：'+(ctx.p(seen).hand.map(ctx.label).join('、')||'无'),[{value:'ok',label:'确认'}]);
}

export function* kannan(ctx,seat,id){
  const p=ctx.p(seat);
  const m=p.turnMarks;
  const other=others(ctx,seat);
  const to=yield* target(ctx,seat,other.filter(i=>!m.戡难?.includes(i)&&ctx.p(i).hand.length&&ctx.canPindian(seat,i)),'戡难 · 选择拼点对手');
  (m.戡难??=[]).push(to);
  const result=yield* ctx.pindian(seat,to,id);
  if(result.fromRank!==result.toRank){const w=result.won?seat:to;ctx.p(w).marks.戡难=(ctx.p(w).marks.戡难||0)+1;if(w===seat)m.戡难赢=true;}
}

export function* zhenwei(ctx,seat,d,c,t){
  if(d.targets.length===1&&(c.kind==='sha'||(['trick','delay'].includes(t)&&['spade','club'].includes(c.suit)))){
    const original=d.targets[0];
    for(const i of ctx.order(seat)){
      if(i===seat||i===original||!ctx.has(i,'镇卫')||ctx.p(i).hp<ctx.p(original).hp||!held(ctx.p(i)).length)continue;
      const cost=yield* cardPick(ctx,i,held(ctx.p(i)),'镇卫 · 可弃一张牌保护'+ctx.name(original),true);
      if(!cost)continue;
      voice(ctx,i,'镇卫');ctx.discard(cost,i);
      const choices=[['return','令此牌无效，回合结束交回使用者']];
      if(ctx.canAddTarget(seat,i,c,d.targets))choices.unshift(['take','摸一张牌，转移给自己']);
      const choice=yield* buttons(ctx,i,'镇卫 · 选择效果',choices);
      if(choice==='take'){ctx.draw(i,1);d.targets=[i];}
      else {d.ineffectiveTargets.push(original);c.starZhenwei=seat;
        if(t==='delay'){const mat=materials(c).filter(x=>!ctx.isPlaced(x.id));ctx.toPile(seat,'镇卫',mat);}
      }
      break;
    }
  }
}

export function* youdi(ctx,seat,p){
  if(ctx.has(seat,'诱敌')&&p.hand.length){
    const i=yield* target(ctx,seat,others(ctx,seat),'诱敌 · 令谁弃你一张手牌？',true);
    if(i!=null){
      voice(ctx,seat,'诱敌');const c=p.hand[ctx.random(p.hand.length)],shown=face(ctx,seat,c);ctx.discard(c,i);
      if(shown.kind!=='sha'){const take=yield* zoneChoice(ctx,seat,i,'诱敌 · 获得对方一张牌');if(take)give(ctx,seat,[take],seat);}
      if(isRed(shown))ctx.draw(seat,1);
    }
  }
}

export function initialJujiaDraw(ctx,seat,p) {
  if(ctx.has(seat,'巨贾')){voice(ctx,seat,'巨贾');ctx.draw(seat,p.maxHp);}
}

export function scheduleDuliang(p) {
  if(p.marks.督粮)p.turnMarks.督粮=p.marks.督粮;
  else delete p.turnMarks.督粮;
  delete p.marks.督粮;
}

export function drawPhaseBonuses(ctx,seat,p,d) {
  if(p.turnMarks.督粮){d.count+=p.turnMarks.督粮;delete p.turnMarks.督粮;}
  if(ctx.has(seat,'绮胄')&&suitCount(p)>=2){voice(ctx,seat,'英姿');d.count++;}
}

export function markFulinCards(ctx,seat,p,d) {
  if(ctx.has(seat,'腹鳞')&&ctx.g.turn===seat)(p.turnMarks.腹鳞??=[]).push(...d.cards.map(c=>c.id));
}

export function discardPhaseBonuses(ctx,seat,p,d) {
  if(ctx.has(seat,'腹鳞'))for(const id of p.turnMarks.腹鳞||[])d.exemptHandIds.add(id);
  if(ctx.has(seat,'绮胄')&&suitCount(p)>=2)d.overrideBaseLimit=p.maxHp;
}

export function rewardFumanUse(ctx,p,c) {
  const ids=new Set(materials(c).map(c=>c.id));
  for(const entry of p.marks.抚蛮待用||[])if(ids.has(entry.id)&&ctx.p(entry.owner).alive){ctx.draw(entry.owner,1);voice(ctx,entry.owner,'抚蛮');}
  p.marks.抚蛮待用=p.marks.抚蛮待用?.filter(e=>!ids.has(e.id));
}

export function trackFumanLoss(ctx,seat,p,d) {
  if(p.marks.抚蛮牌?.length){
    const ids=new Set(d.cards.map(c=>c.id));const lost=p.marks.抚蛮牌.filter(e=>ids.has(e.id));p.marks.抚蛮牌=p.marks.抚蛮牌.filter(e=>!ids.has(e.id));
    for(const e of lost){ctx.draw(seat,1);if(!ctx.isPlaced(e.id))(p.marks.抚蛮待用??=[]).push(e);}
  }
}

export function* recoverQinguo(ctx,seat,p,d) {
  if(ctx.has(seat,'勤国')&&d.count===p.hp&&p.hp<p.maxHp){voice(ctx,seat,'勤国');yield* ctx.recover(seat);}
}

export function setAsideZhenwei(ctx,seat,c,d) {
  if(c?.starZhenwei===seat&&d.destination==='discard'&&d.materials?.length){ctx.toPile(seat,'镇卫',d.materials);d.cancelled=true;}
}

export function* attackQinguo(ctx,seat,c) {
  if(ctx.has(seat,'勤国')&&ctx.g.turn===seat&&kindsOf(c)==='equip'&&playable(ctx,seat,{kind:'sha',virtual:true},{noLimit:true})&&(yield* offer(ctx,seat,'勤国 · 视为使用一张杀？'))){
    voice(ctx,seat,'勤国');yield* useCard(ctx,seat,{kind:'sha',virtual:true},{noLimit:true});
  }
}
