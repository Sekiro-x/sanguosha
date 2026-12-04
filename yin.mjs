import {randomInt} from 'node:crypto';
import {cardInfo, damage, isRed} from './cards.mjs';
import * as weiShu from './yin-weishu.mjs';

const general=(kingdom,skills)=>({hp:3,kingdom,gender:'male',skills});
const wuQun={
  陆绩:general('吴',{
    huaiju:'怀橘：锁定技。游戏开始时获得三个橘。有橘的角色受到伤害时，防止该次伤害并移去一个橘；有橘的角色摸牌阶段多摸一张。',
    yili:'遗礼：出牌阶段开始时，可失去一点体力或移去一个橘，令一名其他角色获得一个橘。',
    zhenglun:'整论：没有橘时，可跳过摸牌阶段，获得一个橘。',
  }),
  孙亮:general('吴',{
    kuizhu:'溃诛：弃牌阶段结束时，令至多X名角色各摸一张牌，或对体力值之和为X的若干名角色各造成一点伤害。若伤害选项指定了多名角色，你失去一点体力。X为你本阶段弃置的牌数。你可以放弃发动。',
    chezheng:'掣政：锁定技。出牌阶段，你不能对攻击范围内不包含你的其他角色使用牌。出牌阶段结束时，若本阶段使用的牌数小于这些角色数，你弃置其中一名角色的一张牌。',
    lijun:'立军：主公技。其他吴势力角色的出牌阶段限一次，其使用杀结算结束后，可将此杀交给你，然后你可令其摸一张牌。',
  }),
  许攸:general('群',{
    chenglue:'成略：转换技，出牌阶段限一次。阳：摸一张牌，弃置两张手牌。阴：摸两张牌，弃置一张手牌。本回合你使用与所弃牌花色相同的牌无距离与次数限制。',
    shicai:'恃才：每回合你使用每种类别的第一张牌即将进入弃牌堆或装备区时，可以将此牌置于牌堆顶，然后摸一张牌。',
    cunmu:'寸目：锁定技。摸牌时改从牌堆底摸。',
  }),
  卢植:general('群',{
    mingren:'明任：游戏开始时，摸一张牌，将一张手牌置于武将牌上，称为任。结束阶段，可用一张手牌替换任。',
    zhenliang:'贞良：转换技。阳：出牌阶段限一次，可弃置X张与任同色的牌，对攻击范围内的一名其他角色造成一点伤害。X为你与其体力差的绝对值，至少为一。阴：回合外使用或打出的牌进入弃牌堆时，若其与任类别相同，可令一名角色摸一张牌。',
  }),
};
for(const [name,h] of Object.entries(wuQun))h.source='https://wiki.biligame.com/sgs/'+name+'#经典版本';
export const heroes={...weiShu.heroes,...wuQun};
const pass={value:'pass',label:'放弃'};
const yes={value:'yes',label:'发动'};
const seatOption=(ctx,i)=>({value:String(i),label:ctx.name(i),target:i});
const cardOption=(ctx,c)=>({value:c.id,label:ctx.label(c),card:c.id});
const personal=p=>[...p.hand,...p.equip];
const category=c=>{
  const t=cardInfo(c?.kind)?.type;
  return t==='delay'?'trick':t;
};
const other=(ctx,seat)=>ctx.alive().filter(i=>i!==seat);
const face=(ctx,seat,c)=>ctx.cardFace(seat,c,ctx.p(seat).equip.includes(c)?'equip':'hand');
const ren=p=>p.piles?.ren?.[0];
const suitNames={spade:'黑桃',heart:'红桃',club:'梅花',diamond:'方块'};
function* chooseSeat(ctx,seat,list,prompt,optional=false){
  if(!list.length)return null;
  if(!optional&&list.length===1)return list[0];
  const options=list.map(i=>seatOption(ctx,i));
  if(optional)options.push(pass);
  const answer=yield* ctx.choose(seat,prompt,options);
  return answer==='pass'?null:Number(answer);
}
function* pickCards(ctx,seat,cards,n,prompt){
  if(cards.length<=n)return [...cards];
  const rest=[...cards],selected=[];
  while(selected.length<n){
    const id=yield* ctx.choose(seat,prompt,rest.map(c=>cardOption(ctx,c)));
    selected.push(rest.splice(rest.findIndex(c=>c.id===id),1)[0]);
  }
  return selected;
}
function* yili(ctx,seat){
  const p=ctx.p(seat);
  const target=yield* chooseSeat(ctx,seat,other(ctx,seat),'遗礼 · 可令一名其他角色获得一个橘',true);
  if(target===null)return;
  const cost=p.marks.orange>0?yield* ctx.choose(seat,'遗礼 · 选择代价',[{value:'orange',label:'移去一个橘'},{value:'hp',label:'失去一点体力'}]):'hp';
  ctx.voice(seat,'yili');
  if(cost==='hp')yield* ctx.loseHp(seat,1);
  else p.marks.orange--;
  if(ctx.p(target).alive){
    const m=ctx.p(target).marks;
    m.orange=(m.orange||0)+1;
    ctx.log(ctx.name(target)+'从遗礼获得一个橘。');
  }
}
function huaiju(ctx,seat,event,data){
  const p=ctx.p(seat);
  if(!(p.marks.orange>0))return;
  const owner=ctx.order(ctx.g.turn??seat).find(i=>ctx.has(i,'huaiju'));
  if(owner===undefined)return;
  if(event==='beforeDamage'&&!data.cancelled&&data.amount>0){
    p.marks.orange--;
    data.cancelled=true;
    ctx.voice(owner,'huaiju');
    ctx.log(ctx.name(seat)+'移去一个橘，防止此次伤害。');
  }else if(event==='drawPhase'&&!data.skip){
    data.count++;
    ctx.voice(owner,'huaiju');
  }
}
function canTotal(ctx,seats,needed){
  if(needed===0)return true;
  if(needed<0||!seats.length)return false;
  const [first,...rest]=seats;
  return canTotal(ctx,rest,needed-ctx.p(first).hp)||canTotal(ctx,rest,needed);
}
function* kuizhu(ctx,seat,n){
  if(!(n>0))return;
  const alive=ctx.alive();
  const modes=[{value:'draw',label:'令至多'+n+'名角色各摸一张牌'}];
  if(canTotal(ctx,alive,n))modes.push({value:'damage',label:'对体力值合计为'+n+'的角色各造成一点伤害'});
  const mode=yield* ctx.choose(seat,'溃诛 · 选择效果',[...modes,pass]);
  if(mode==='pass')return;
  const selected=[];
  let remaining=n;
  while(remaining>0 && selected.length<alive.length){
    const left=alive.filter(i=>!selected.includes(i));
    const allowed=mode==='damage'?left.filter(i=>canTotal(ctx,left.filter(j=>j!==i),remaining-ctx.p(i).hp)):left;
    const options=allowed.map(i=>seatOption(ctx,i));
    if(mode==='draw'&&selected.length)options.push({value:'done',label:'完成选择'});
    const answer=options.length===1?options[0].value:yield* ctx.choose(seat,mode==='draw'?'溃诛 · 选择摸牌角色':'溃诛 · 尚需指定合计'+remaining+'点体力的角色',options);
    if(answer==='done')break;
    const target=Number(answer);
    selected.push(target);
    remaining-=mode==='damage'?ctx.p(target).hp:1;
  }
  ctx.voice(seat,'kuizhu');
  for(const i of ctx.order(ctx.g.turn??seat).filter(i=>selected.includes(i))){
    if(!ctx.p(i).alive)continue;
    if(mode==='damage')yield* damage(ctx,seat,i,1);
    else {ctx.draw(i,1);yield* ctx.flush();}
  }
  if(mode==='damage'&&selected.length>1&&ctx.p(seat).alive)yield* ctx.loseHp(seat,1);
}
function* chezheng(ctx,seat){
  const distant=other(ctx,seat).filter(i=>ctx.distance(i,seat)>ctx.range(i));
  if(distant.length<=(ctx.p(seat).turnMarks.chezhengCount||0))return;
  const available=i=>personal(ctx.p(i)).filter(c=>ctx.canDiscard(seat,i,c));
  const target=yield* chooseSeat(ctx,seat,distant.filter(i=>available(i).length),'掣政 · 弃置一名攻击范围不含你的角色的一张牌');
  if(target===null)return;
  ctx.voice(seat,'chezheng');
  const p=ctx.p(target),cards=available(target),hidden=cards.filter(c=>p.hand.includes(c));
  const shown=cards.filter(c=>!p.hand.includes(c)).map(c=>cardOption(ctx,c));
  if(hidden.length)shown.unshift({value:'hidden',label:'随机一张手牌'});
  const id=shown.length===1?shown[0].value:yield* ctx.choose(seat,'掣政 · 选择弃置的牌',shown);
  const card=id==='hidden'?hidden[randomInt(hidden.length)]:cards.find(c=>c.id===id);
  ctx.discard(card,seat);
  ctx.log(ctx.name(seat)+'以掣政弃置'+ctx.name(target)+'的'+ctx.label(card)+'。');
  yield* ctx.flush();
}
function* lijun(ctx,seat,data){
  const p=ctx.p(seat);
  if(ctx.g.turn!==seat||!ctx.g.inPlay||p.turnMarks.lijun||ctx.kingdom(seat)!=='吴'||data.card.kind!=='sha')return;
  const materials=(data.discardedMaterials||[]).filter(c=>ctx.g.discard.some(d=>d.id===c.id));
  if(!materials.length)return;
  const lord=yield* chooseSeat(ctx,seat,other(ctx,seat).filter(i=>ctx.has(i,'lijun')),'立军 · 可将此杀交给主公',true);
  if(lord===null)return;
  p.turnMarks.lijun=true;
  ctx.voice(lord,'lijun');
  for(const c of materials)ctx.remove(c);
  ctx.gain(lord,...materials);
  yield* ctx.flush();
  if(p.alive&&ctx.p(lord).alive&&(yield* ctx.choose(lord,'立军 · 令'+ctx.name(seat)+'摸一张牌？',[yes,pass]))==='yes')ctx.draw(seat,1);
}
export function unlimitedSuit(ctx,seat,card){
  return !!(card && ctx.g.turn===seat && ctx.p(seat).turnMarks.chenglueSuits?.includes(card.suit));
}
export const freeSlash=unlimitedSuit;
export const ignoreSlashRange=(ctx,seat,to,card)=>unlimitedSuit(ctx,seat,card);
function* chenglue(ctx,seat){
  const p=ctx.p(seat),yin=!!p.marks.chenglueYin;
  p.turnMarks.chenglueUsed=true;
  p.marks.chenglueYin=!yin;
  ctx.voice(seat,'chenglue');
  ctx.draw(seat,yin?2:1);
  yield* ctx.flush();
  if(!p.alive)return;
  const cost=yield* pickCards(ctx,seat,p.hand,yin?1:2,'成略 · 选择弃置的手牌');
  const suits=p.turnMarks.chenglueSuits??=[];
  for(const c of cost){
    const suit=face(ctx,seat,c).suit;
    if(suit&&!suits.includes(suit))suits.push(suit);
    ctx.discard(c,seat);
  }
  yield* ctx.flush();
}
const shicaiTurns=new WeakMap();
function firstUse(ctx,seat,card){
  const type=category(card);
  if(!type)return;
  const turn=ctx.g.turnSerial??(ctx.g.round+'/'+ctx.g.turn);
  let record=shicaiTurns.get(ctx.g);
  if(!record||record.turn!==turn){
    record={turn,seen:new Map(),first:new WeakSet()};
    shicaiTurns.set(ctx.g,record);
  }
  let seen=record.seen.get(seat);
  if(!seen)record.seen.set(seat,seen=new Set());
  if(!seen.has(type)){
    seen.add(type);
    record.first.add(card);
  }
}
function* shicai(ctx,seat,data){
  const ledger=shicaiTurns.get(ctx.g)?.first;
  if(!ledger?.delete(data.card)||!data.materials?.length||data.cancelled)return;
  const cards=data.materials.filter(c=>!ctx.isPlaced(c.id));
  if(!cards.length)return;
  if((yield* ctx.choose(seat,'恃才 · 将此牌置于牌堆顶，然后摸一张牌？',[yes,pass]))!=='yes')return;
  ctx.voice(seat,'shicai');
  data.cancelled=true;
  const rest=[...cards],topFirst=[];
  while(rest.length>1){
    const id=yield* ctx.choose(seat,'恃才 · 选择更靠近牌堆顶的一张牌',rest.map(c=>cardOption(ctx,c)));
    topFirst.push(rest.splice(rest.findIndex(c=>c.id===id),1)[0]);
  }
  topFirst.push(...rest);
  ctx.g.deck.push(...topFirst.reverse().map(c=>ctx.printed(c)));
  ctx.draw(seat,1);
  yield* ctx.flush();
}
function* mingren(ctx,seat,initial){
  const p=ctx.p(seat);
  if(initial){ctx.voice(seat,'mingren');ctx.draw(seat,1);yield* ctx.flush();}
  const old=ren(p);
  if(!p.hand.length||!p.alive||(!initial&&!old))return;
  const options=p.hand.map(c=>cardOption(ctx,c));
  if(!initial)options.push(pass);
  const id=options.length===1?options[0].value:yield* ctx.choose(seat,initial?'明任 · 将一张手牌置为任':'明任 · 可选择一张手牌替换任',options);
  if(id==='pass')return;
  const next=p.hand.find(c=>c.id===id);
  if(!initial)ctx.voice(seat,'mingren');
  if(old)ctx.remove(old);
  ctx.toPile(seat,'ren',[next]);
  if(old)ctx.gain(seat,old);
  ctx.log(ctx.name(seat)+'将'+ctx.label(next)+'置为任。');
  yield* ctx.flush();
}
function zhenliangCosts(ctx,seat){
  const p=ctx.p(seat),token=ren(p);
  if(!token)return [];
  return personal(p).filter(c=>ctx.canDiscard(seat,seat,c)&&isRed(face(ctx,seat,c))===isRed(token));
}
const difference=(ctx,from,to)=>Math.max(1,Math.abs(ctx.p(from).hp-ctx.p(to).hp));
function zhenliangTargets(ctx,seat){
  const size=zhenliangCosts(ctx,seat).length;
  return other(ctx,seat).filter(i=>ctx.distance(seat,i)<=ctx.range(seat)&&difference(ctx,seat,i)<=size);
}
function* zhenliang(ctx,seat){
  const p=ctx.p(seat);
  const target=yield* chooseSeat(ctx,seat,zhenliangTargets(ctx,seat),'贞良 · 选择攻击范围内的目标');
  const cost=yield* pickCards(ctx,seat,zhenliangCosts(ctx,seat),difference(ctx,seat,target),'贞良 · 弃置与任颜色相同的牌');
  p.turnMarks.zhenliangUsed=true;
  p.marks.zhenliangYin=true;
  ctx.voice(seat,'zhenliang');
  for(const c of cost)ctx.discard(c,seat);
  yield* ctx.flush();
  if(ctx.p(target).alive)yield* damage(ctx,seat,target,1);
}
function* zhenliangResponse(ctx,seat,data){
  const p=ctx.p(seat);
  if(seat===ctx.g.turn||!p.marks.zhenliangYin||!ren(p)||!data.discardedMaterials?.length||category(data.card)!==category(ren(p)))return;
  const target=yield* chooseSeat(ctx,seat,ctx.alive(),'贞良 · 可令一名角色摸一张牌',true);
  if(target===null)return;
  p.marks.zhenliangYin=false;
  ctx.voice(seat,'zhenliang');
  ctx.draw(target,1);
}
export function activeSkills(ctx,seat){
  const actions=weiShu.activeSkills(ctx,seat);
  if(!ctx.p(seat).alive||ctx.g.turn!==seat||!ctx.g.inPlay)return actions;
  const p=ctx.p(seat);
  if(ctx.has(seat,'chenglue')&&!p.turnMarks.chenglueUsed)actions.push({value:'skill:chenglue',label:'成略 · '+(p.marks.chenglueYin?'阴':'阳')});
  if(ctx.has(seat,'zhenliang')&&!p.turnMarks.zhenliangUsed&&!p.marks.zhenliangYin&&zhenliangTargets(ctx,seat).length)actions.push({value:'skill:zhenliang',label:'贞良 · 阳'});
  return actions;
}
export function* useSkill(ctx,seat,id){
  if(id!=='chenglue'&&id!=='zhenliang'){yield* weiShu.useSkill(ctx,seat,id);return;}
  if(!activeSkills(ctx,seat).some(o=>o.value==='skill:'+id))throw new Error('当前不能发动该技能。');
  if(id==='chenglue')yield* chenglue(ctx,seat);
  else yield* zhenliang(ctx,seat);
}
export function* heroHook(ctx,event,seat,data={}){
  yield* weiShu.heroHook(ctx,event,seat,data);
  const p=ctx.p(seat);
  if(!p?.alive)return;
  if(event==='gameStart'){
    if(ctx.has(seat,'huaiju')){p.marks.orange=(p.marks.orange||0)+3;ctx.voice(seat,'huaiju');}
    if(ctx.has(seat,'mingren'))yield* mingren(ctx,seat,true);
  }else if(event==='beforePhase'&&data.phase==='draw'&&!data.skip&&ctx.has(seat,'zhenglun')&&!p.marks.orange){
    if((yield* ctx.choose(seat,'整论 · 跳过摸牌阶段，获得一个橘？',[yes,pass]))==='yes'){
      ctx.voice(seat,'zhenglun');data.skip=true;p.marks.orange=1;
    }
  }else if(event==='drawPhase'||event==='beforeDamage'){
    huaiju(ctx,seat,event,data);
  }else if(event==='enterPlayPhase'){
    delete p.turnMarks.chezhengCount;
  }else if(event==='playPhase'){
    for(const key of ['lijun','chenglueUsed','zhenliangUsed'])delete p.turnMarks[key];
    if(ctx.has(seat,'yili'))yield* yili(ctx,seat);
  }else if(event==='afterDiscardPhase'&&ctx.has(seat,'kuizhu')){
    yield* kuizhu(ctx,seat,data.discarded);
  }else if(event==='afterPlayPhase'&&ctx.has(seat,'chezheng')){
    yield* chezheng(ctx,seat);
  }else if(event==='useCard'){
    if(ctx.g.turn===seat&&ctx.g.inPlay)p.turnMarks.chezhengCount=(p.turnMarks.chezhengCount||0)+1;
    firstUse(ctx,seat,data.card);
  }else if(event==='beforeCardPlacement'&&ctx.has(seat,'shicai')){
    yield* shicai(ctx,seat,data);
  }else if(event==='cardFinished'||event==='respondFinished'){
    if(event==='cardFinished'){
      shicaiTurns.get(ctx.g)?.first.delete(data.card);
      yield* lijun(ctx,seat,data);
    }
    if(ctx.has(seat,'zhenliang'))yield* zhenliangResponse(ctx,seat,data);
  }else if(event==='endPhase'&&ctx.has(seat,'mingren')){
    yield* mingren(ctx,seat,false);
  }
}
export function publicState(g,p,viewer){
  const state=weiShu.publicState(g,p,viewer);
  if(p.marks.orange>0)state.marks.push('橘 ×'+p.marks.orange);
  for(const [id,label] of [['chenglue','成略'],['zhenliang','贞良']]){
    if(heroes[p.hero]?.skills[id]||p.extraSkills?.includes(id))state.marks.push(label+' · '+(p.marks[id+'Yin']?'阴':'阳'));
  }
  if(p.turnMarks.chenglueSuits?.length)state.marks.push('成略 · '+p.turnMarks.chenglueSuits.map(s=>suitNames[s]).join('、'));
  if(ren(p))state.piles.push({label:'任',cards:p.piles.ren});
  return state;
}
