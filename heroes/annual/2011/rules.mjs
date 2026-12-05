import {randomInt} from 'node:crypto';
import {cardInfo, damage, isRed, playable, useCard} from '../../../cards.mjs';

const pass={value:'pass',label:'放弃'};
const done={value:'done',label:'完成选择'};
const he=p=>[...p.hand,...p.equip];
const others=(ctx,i)=>ctx.alive().filter(j=>j!==i);
const option=(ctx,c)=>({value:c.id,card:c.id,label:ctx.label(c)});
const seatOpt=(ctx,i)=>({value:String(i),target:i,label:ctx.name(i)});
const skillOpt=id=>({value:'skill:'+id,label:id});
const kind=c=>cardInfo[c.kind]?.type;
const category=c=>kind(c)==='delay'?'trick':kind(c);
const voice=(ctx,s,id)=>ctx.voice?.(s,id);
function* accept(ctx,s,label){
  return (yield* ctx.choose(s,label,[{value:'yes',label:'发动'},pass]))==='yes';
}
function* pick(ctx,s,options,prompt,optional=false){
  if(!options.length)return null;
  if(optional)options=[...options,pass];
  const v=options.length===1?options[0].value:yield* ctx.choose(s,prompt,options);
  return v==='pass'?null:v;
}
function* seat(ctx,s,seats,prompt,optional=false){
  const id=yield* pick(ctx,s,seats.map(i=>seatOpt(ctx,i)),prompt,optional);
  return id==null?null:Number(id);
}
function* selectCards(ctx,s,cards,min,max,prompt){
  const left=[...cards],list=[];
  max=Math.min(max,left.length);
  if(max===min&&left.length===min)return left;
  while(list.length<max){
    const opts=left.map(c=>option(ctx,c));
    if(list.length>=min)opts.push(done);
    const id=yield* pick(ctx,s,opts,prompt);
    if(id==='done')break;
    list.push(left.splice(left.findIndex(c=>c.id===id),1)[0]);
  }
  return list;
}
function* zoneCards(ctx,actor,owner,cards,min,max,prompt){
  const p=ctx.p(owner),remaining=[...cards],selected=[];
  while(selected.length<max && remaining.length){
    const shown=remaining.filter(c=>actor===owner||!p.hand.includes(c));
    const hidden=remaining.filter(c=>actor!==owner&&p.hand.includes(c));
    const opts=shown.map(c=>option(ctx,c));
    if(hidden.length)opts.unshift({value:'hidden',label:'一张暗置手牌'});
    if(selected.length>=min)opts.push(done);
    const id=yield* pick(ctx,actor,opts,prompt);
    if(id==='done')break;
    const c=id==='hidden'?hidden[randomInt(hidden.length)]:shown.find(c=>c.id===id);
    selected.push(c);remaining.splice(remaining.indexOf(c),1);
  }
  return selected;
}
const canDiscard=(ctx,s,t,c)=>ctx.canDiscard?.(s,t,c)??true;
const discardable=(ctx,s,t)=>he(ctx.p(t)).filter(c=>canDiscard(ctx,s,t,c));
function transfer(ctx,to,cards,by){
  const moved=cards.map(c=>ctx.remove(c,by)).filter(Boolean);
  ctx.gain(to,...moved);
}
const virtual=(kind,nature,extra)=>({kind,nature,virtual:true,...extra});
const transformed=(card,as)=>({...card,kind:as,originalKind:card.originalKind||card.kind,originalNature:card.originalNature||card.nature,nature:undefined});
function* discard(ctx,who,cards){
  for(const c of cards)ctx.discard(c,who);
  yield* ctx.flush();
}
function awakenSkill(p,id){
  if(!(p.extraSkills??=[]).includes(id))p.extraSkills.push(id);
  if(p.disabledSkills)p.disabledSkills=p.disabledSkills.filter(k=>k!==id);
}

function* xuanhuo(ctx,s){
  const p=ctx.p(s);
  if(p.hand.length<2||others(ctx,s).length<2)return;
  const actor=yield* seat(ctx,s,others(ctx,s),'眩惑 · 可交给一名其他角色两张手牌',true);
  if(actor===null)return;
  const gifts=yield* selectCards(ctx,s,p.hand,2,2,'眩惑 · 选择交给对方的两张手牌');
  const target=yield* seat(ctx,s,others(ctx,s).filter(i=>i!==actor),'眩惑 · 选择另一名其他角色');
  voice(ctx,s,'眩惑');transfer(ctx,actor,gifts);yield* ctx.flush();
  if(!ctx.p(actor).alive||!p.alive)return;
  const opts={target,noLimit:true,ignoreRange:true};
  const cards=[virtual('sha'),virtual('sha','fire'),virtual('sha','thunder'),virtual('juedou')];
  const names=['普通杀','火杀','雷杀','决斗'];
  const choices=cards.flatMap((c,i)=>playable(ctx,actor,c,opts)?[{value:String(i),label:'使用'+names[i]}]:[]);
  choices.push({value:'give',label:'交给其所有手牌'});
  const answer=yield* pick(ctx,actor,choices,'眩惑 · 选择效果');
  if(answer==='give')transfer(ctx,s,[...ctx.p(actor).hand]);
  else yield* useCard(ctx,actor,cards[Number(answer)],opts);
  yield* ctx.flush();
}
function* enyuan(ctx,s,data){
  const source=data.source;
  if(source==null||source===s)return;
  for(let i=0;i<data.amount&&ctx.p(s).alive&&ctx.p(source).alive;i++){
    if(!(yield* accept(ctx,s,'恩怨 · 令伤害来源交给你一张手牌，或失去一点体力？')))continue;
    voice(ctx,s,'恩怨');
    const hand=ctx.p(source).hand,answer=yield* pick(ctx,source,[...hand.map(c=>option(ctx,c)),{value:'hp',label:'失去1点体力'}],'恩怨 · 选择');
    if(answer==='hp'){yield* ctx.loseHp(source,1);continue;}
    const c=hand.find(c=>c.id===answer),suit=ctx.cardFace?.(source,c)?.suit||c.suit;
    transfer(ctx,s,[c]);
    if(suit!=='heart')ctx.draw(s,1);
    yield* ctx.flush();
  }
}
function maxHpTargets(ctx,s){
  const other=others(ctx,s);
  const highest=Math.max(...ctx.alive().map(i=>ctx.p(i).hp));
  return other.filter(i=>ctx.p(i).hp===highest);
}
function* sanyao(ctx,s){
  const candidates=maxHpTargets(ctx,s),p=ctx.p(s);
  const costs=yield* selectCards(ctx,s,discardable(ctx,s,s),1,candidates.length,'散谣 · 每选择一张代价，可选择一名目标');
  const targets=[];
  while(targets.length<costs.length){
    targets.push(yield* seat(ctx,s,candidates.filter(i=>!targets.includes(i)),'散谣 · 选择当前体力值最高的角色'));
  }
  p.turnMarks.散谣=true;voice(ctx,s,'散谣');yield* discard(ctx,s,costs);
  for(const i of ctx.order(s).filter(i=>targets.includes(i)))if(ctx.p(i).alive)yield* damage(ctx,s,i,1);
}
function* zhiman(ctx,s,data){
  if(data.target===s||data.cancelled||!ctx.p(data.target).alive)return;
  if(!(yield* accept(ctx,s,'制蛮 · 防止此伤害并获得其区域里的一张牌？')))return;
  data.cancelled=true;voice(ctx,s,'制蛮');
  const v=ctx.p(data.target);
  const list=yield* zoneCards(ctx,s,data.target,[...he(v),...v.judges],1,1,'制蛮 · 选择获得的牌');
  if(list.length)transfer(ctx,s,list,s);
  yield* ctx.flush();
}
function* zhuhai(ctx,ending){
  if(!ctx.p(ending).turnMarks.annualDealtDamage)return;
  for(const s of ctx.order(ending)){
    if(s===ending||!ctx.has(s,'诛害')||!ctx.p(ending).alive)continue;
    const opts={target:ending,noLimit:true,ignoreRange:true,conversionSkill:'诛害'};
    const modes=['sha','guohe'].filter(k=>ctx.p(s).hand.some(c=>playable(ctx,s,transformed(c,k),opts)));
    const as=yield* pick(ctx,s,modes.map(k=>({value:k,label:k==='sha'?'当杀使用':'当过河拆桥使用'})),'诛害 · 对本回合造成过伤害的角色使用牌',true);
    if(!as)continue;
    const [c]=yield* selectCards(ctx,s,ctx.p(s).hand.filter(c=>playable(ctx,s,transformed(c,as),opts)),1,1,'诛害 · 选择转化的手牌');
    yield* useCard(ctx,s,transformed(c,as),opts);
  }
}
function* jianyan(ctx,s){
  const p=ctx.p(s);
  const types=[['basic','基本牌'],['trick','锦囊牌'],['equip','装备牌']];
  const colors=[['red','红色'],['black','黑色']];
  const choices=[...(p.turnMarks.jyType?[]:types),...(p.turnMarks.jyColor?[]:colors)];
  const id=yield* pick(ctx,s,choices.map(([value,label])=>({value,label})),'荐言 · 选择牌的类别或颜色');
  const color=id==='red'||id==='black';
  p.turnMarks[color?'jyColor':'jyType']=true;voice(ctx,s,'荐言');
  const pool=ctx.g.deck.filter(c=>color?(isRed(c)===(id==='red')):category(c)===id);
  if(!pool.length){ctx.log('荐言未在摸牌堆找到符合条件的牌。');return;}
  const card=pool[randomInt(pool.length)];
  ctx.log('荐言亮出了'+ctx.label(card)+'。');
  const recipient=yield* seat(ctx,s,ctx.alive().filter(i=>ctx.gender(i)==='male'),'荐言 · 选择获得此牌的男性角色');
  if(recipient!==null)transfer(ctx,recipient,[card]);
}
function* ganlu(ctx,s){
  const p=ctx.p(s),owners=ctx.alive().filter(i=>ctx.p(i).equip.length);
  const a=yield* seat(ctx,s,ctx.alive(),'甘露 · 选择第一名角色');
  const b=yield* seat(ctx,s,(ctx.p(a).equip.length?ctx.alive():owners).filter(i=>i!==a),'甘露 · 选择第二名角色');
  const ea=[...ctx.p(a).equip],eb=[...ctx.p(b).equip];
  p.turnMarks.甘露=true;voice(ctx,s,'甘露');
  for(const c of [...ea,...eb])ctx.remove(c);
  for(const [receiver,cards] of [[a,eb],[b,ea]]){
    for(const c of cards){if(ctx.canEquip(receiver,c))ctx.p(receiver).equip.push(c);else ctx.discard(c);}
  }
  yield* ctx.flush();
  if(p.alive&&Math.abs(ea.length-eb.length)>p.maxHp-p.hp){
    yield* discard(ctx,s,yield* selectCards(ctx,s,p.hand,2,2,'甘露 · 弃置两张手牌'));
  }
}
function* buyi(ctx,target){
  const p=ctx.p(target);
  for(const s of ctx.order(ctx.g.turn??target)){
    if(!p.alive||p.hp>0||!p.hand.length)break;
    if(!ctx.has(s,'补益')||!(yield* accept(ctx,s,'补益 · 是否展示濒死角色的一张手牌？')))continue;
    const [c]=yield* zoneCards(ctx,s,target,p.hand,1,1,'补益 · 选择要展示的手牌');
    voice(ctx,s,'补益');ctx.log(ctx.name(target)+'展示了'+ctx.label(c)+'。');
    if(category(ctx.cardFace?.(target,c)||c)==='basic')continue;
    const last=p.hand.length===1;
    ctx.discard(c,target);yield* ctx.flush();
    if(p.alive)yield* ctx.recover(target,1);
    if(last&&p.alive)ctx.draw(target,1);
  }
}
function* xuanfeng(ctx,s){
  let n=0;const touched=[];
  while(n<2&&ctx.p(s).alive){
    const candidates=others(ctx,s).filter(i=>discardable(ctx,s,i).length);
    const t=yield* seat(ctx,s,candidates,'旋风 · 可弃置一名其他角色的一张牌（'+(n+1)+'/2）',true);
    if(t===null)break;
    if(!n)voice(ctx,s,'旋风');
    const list=yield* zoneCards(ctx,s,t,discardable(ctx,s,t),1,1,'旋风 · 选择弃置的牌');
    yield* discard(ctx,s,list);if(!touched.includes(t))touched.push(t);n++;
  }
  if(ctx.g.turn!==s||!ctx.p(s).alive)return;
  const t=yield* seat(ctx,s,touched.filter(i=>ctx.p(i).alive),'旋风 · 可对其中一人造成一点伤害',true);
  if(t!==null)yield* damage(ctx,s,t,1);
}
function destinations(ctx,owner,card){
  const slot=cardInfo[card.kind]?.slot;
  return others(ctx,owner).filter(i=>ctx.canEquip(i,card)&&!ctx.p(i).equip.some(c=>cardInfo[c.kind]?.slot===slot));
}
function movable(ctx,moved){
  return ctx.alive().flatMap(s=>ctx.p(s).equip.filter(c=>!moved.has(c.id)&&destinations(ctx,s,c).length).map(c=>({s,c})));
}
function* yongjin(ctx,s){
  const moved=new Set();
  while(moved.size<3&&ctx.p(s).alive){
    const items=movable(ctx,moved);
    const id=yield* pick(ctx,s,items.map(({s:owner,c})=>({...option(ctx,c),label:ctx.name(owner)+' · '+ctx.label(c)})),'勇进 · 选择要移动的装备',moved.size>0);
    if(!id)break;
    const {s:owner,c}=items.find(i=>i.c.id===id);
    const t=yield* seat(ctx,s,destinations(ctx,owner,c),'勇进 · 选择新的装备者');
    if(!moved.size){ctx.p(s).marks.勇进=true;voice(ctx,s,'勇进');}
    moved.add(id);ctx.remove(c);ctx.p(t).equip.push(c);yield* ctx.flush();
  }
}
function* pojun(ctx,s,data){
  const t=data.target,p=ctx.p(t);
  if(!p.alive||p.hp<=0)return;
  const list=yield* zoneCards(ctx,s,t,he(p),0,p.hp,'破军 · 选择置于武将牌上的牌');
  if(!list.length)return;
  voice(ctx,s,'破军');
  p.piles??={};const pile=p.piles.破军??=[];
  for(const c of list){const actual=ctx.remove(c,s);if(actual)pile.push(ctx.printed(actual));}
  const gears=list.filter(c=>category(c)==='equip');
  if(gears.length){
    const [c]=yield* selectCards(ctx,s,gears,1,1,'破军 · 弃置其中一张装备牌');
    ctx.discard(c);
  }
  if(list.some(c=>category(c)==='trick'))ctx.draw(s,1);
  yield* ctx.flush();
}
function* luoying(ctx,owner,cards){
  const list=(cards||[]).filter(c=>c?.suit==='club');
  if(!list.length)return;
  for(const s of ctx.order(ctx.g.turn??owner)){
    if(s===owner||!ctx.has(s,'落英'))continue;
    const eligible=list.filter(c=>ctx.g.discard.some(x=>x.id===c.id));
    const take=yield* selectCards(ctx,s,eligible,0,eligible.length,'落英 · 可获得进入弃牌堆的梅花牌');
    if(take.length){voice(ctx,s,'落英');transfer(ctx,s,take);yield* ctx.flush();}
  }
}
function canDrink(ctx,s){
  return ctx.p(s).alive&&!ctx.p(s).flipped&&ctx.has(s,'酒诗')&&cardAllowed(ctx,s,{kind:'jiu'},'use')!==false&&ctx.cardAllowed?.(s,{kind:'jiu'},'use')!==false;
}
export function respondOptions(ctx,seat,kind,opts={}){
  return ((kind==='tao'&&opts.selfWine)||kind==='jiu')&&canDrink(ctx,seat)?
    [{value:'skill:酒诗',label:'酒诗 · 翻面，视为使用酒'}]:[];
}
export function* respondSkill(ctx,seat,kind,value,opts={}){
  if(value.replace(/^skill:/,'')!=='酒诗'||!respondOptions(ctx,seat,kind,opts).length)return null;
  voice(ctx,seat,'酒诗');yield* ctx.turnOver(seat);return virtual('jiu');
}
function* shangshi(ctx,s){
  const p=ctx.p(s);
  if(ctx.g.discarding===s){p.turnMarks.annualShangshiDiscard=true;return;}
  const n=p.maxHp-Math.max(0,p.hp)-p.hand.length;
  if(n>0&&(yield* accept(ctx,s,'伤逝 · 是否摸'+n+'张牌？'))){
    voice(ctx,s,'伤逝');ctx.draw(s,n);
  }
}
function* jueqing(ctx,s,data){
  if(data.cancelled||data.amount<=0)return;
  const p=ctx.p(s);
  if(p.marks.绝情){
    data.cancelled=true;voice(ctx,s,'绝情');yield* ctx.loseHp(data.target,data.amount);return;
  }
  if(!(yield* accept(ctx,s,'绝情 · 是否失去'+data.amount+'点体力，令这次伤害翻倍并永久修改技能？')))return;
  voice(ctx,s,'绝情');
  const payment=data.amount;
  yield* ctx.loseHp(s,payment);
  data.amount+=payment;p.marks.绝情=true;
}
function* zhenjun(ctx,s){
  const t=yield* seat(ctx,s,ctx.alive().filter(i=>discardable(ctx,s,i).length),'镇军 · 选择一名角色进行弃牌',true);
  if(t===null)return;
  const victim=ctx.p(t),count=Math.max(1,victim.hand.length-victim.hp);
  const selected=yield* zoneCards(ctx,s,t,discardable(ctx,s,t),count,count,'镇军 · 选择弃置的牌');
  voice(ctx,s,'镇军');const equipment=selected.some(c=>category(c)==='equip');
  yield* discard(ctx,s,selected);
  if(equipment||!ctx.p(s).alive||!victim.alive)return;
  const own=discardable(ctx,s,s);
  const decision=yield* pick(ctx,s,[...own.map(c=>option(ctx,c)),{value:'draw',label:'令其摸'+selected.length+'张牌'}],'镇军 · 弃一张牌或令目标摸牌');
  if(decision==='draw')ctx.draw(t,selected.length);
  else yield* discard(ctx,s,[own.find(c=>c.id===decision)]);
}
function mingceCards(ctx,s){
  return he(ctx.p(s)).filter(c=>category(c)==='equip'||(ctx.cardFace?.(s,c)||c).kind==='sha');
}
function* mingce(ctx,s){
  const p=ctx.p(s);
  const [gift]=yield* selectCards(ctx,s,mingceCards(ctx,s),1,1,'明策 · 选择一张装备牌或杀');
  const actor=yield* seat(ctx,s,others(ctx,s),'明策 · 选择收牌人');
  const target=yield* seat(ctx,s,others(ctx,actor),'明策 · 选择另一名角色');
  p.turnMarks.明策=true;voice(ctx,s,'明策');transfer(ctx,actor,[gift]);yield* ctx.flush();
  if(!p.alive||!ctx.p(actor).alive)return;
  const card=virtual('sha',undefined,{annualMingce:s});
  const opts={target,noLimit:true,ignoreRange:true};
  const can=ctx.p(target).alive&&playable(ctx,actor,card,opts);
  const choice=yield* pick(ctx,actor,[...(can?[{value:'sha',label:'视为对其使用杀'}]:[]),{value:'draw',label:'与发动者各摸一张牌'}],'明策 · 选择效果');
  if(choice==='sha')yield* useCard(ctx,actor,card,opts);
  else{ctx.draw(s,1);ctx.draw(actor,1);yield* ctx.flush();}
}
function* xianzhen(ctx,s){
  const p=ctx.p(s);
  const target=yield* seat(ctx,s,others(ctx,s).filter(i=>ctx.p(i).hand.length),'陷阵 · 选择拼点对象');
  voice(ctx,s,'陷阵');p.turnMarks.陷阵=true;
  const result=yield* ctx.pindian(s,target,'陷阵');
  if(result.won){p.turnMarks.xianzhenTarget=target;p.turnMarks.xianzhenNames=[];}
  else p.turnMarks.xianzhenLost=true;
}
function against(ctx,s,t){
  return s!=null&&t!=null&&ctx.g.turn===s&&ctx.p(s).turnMarks.xianzhenTarget===t;
}
export function armorIgnored(ctx,s,t){return against(ctx,s,t);}
export function ignoresCardDistance(ctx,s,t){return against(ctx,s,t);}
export function ignoresCardLimit(ctx,s,t){return against(ctx,s,t);}
export function shaLimitBonus(ctx,s){return ctx.p(s).marks.annualJiushiSlash||0;}
export function effectiveCard(ctx,s,c,zone){
  if(!c||c.kind!=='jiu'||!ctx.has(s,'禁酒'))return c;
  return {...c,kind:'sha',rank:13,nature:undefined,originalKind:c.originalKind||c.kind,originalRank:c.originalRank||c.rank,originalNature:c.originalNature||c.nature};
}
export function cardAllowed(ctx,s,c,mode='use'){
  if(mode==='respond')return true;
  if(c?.kind==='sha'&&ctx.g.turn===s&&ctx.p(s).turnMarks.xianzhenLost)return false;
  return !(c?.kind==='jiu'&&ctx.g.turn!=null&&s!==ctx.g.turn&&ctx.has(ctx.g.turn,'禁酒'));
}
function* releasePojun(ctx){
  for(const p of ctx.g.players){
    const cards=p.piles?.破军;
    if(p.alive&&cards?.length){ctx.gain(p.seat,...cards.splice(0));yield* ctx.flush();}
  }
}
export function activeSkills(ctx,s){
  const p=ctx.p(s);
  if(!p.alive||ctx.g.turn!==s||!ctx.g.inPlay)return [];
  const actions=[];
  if(ctx.has(s,'散谣')&&!p.turnMarks.散谣&&discardable(ctx,s,s).length&&maxHpTargets(ctx,s).length)actions.push(skillOpt('散谣'));
  if(ctx.has(s,'荐言')&&(!p.turnMarks.jyType||!p.turnMarks.jyColor)&&ctx.alive().some(i=>ctx.gender(i)==='male'))actions.push(skillOpt('荐言'));
  if(ctx.has(s,'甘露')&&!p.turnMarks.甘露&&ctx.alive().length>1&&ctx.alive().some(i=>ctx.p(i).equip.length))actions.push(skillOpt('甘露'));
  if(ctx.has(s,'勇进')&&!p.marks.勇进&&movable(ctx,new Set()).length)actions.push(skillOpt('勇进'));
  if(canDrink(ctx,s)&&playable(ctx,s,virtual('jiu')))actions.push(skillOpt('酒诗'));
  if(ctx.has(s,'明策')&&!p.turnMarks.明策&&mingceCards(ctx,s).length&&others(ctx,s).length)actions.push(skillOpt('明策'));
  if(ctx.has(s,'陷阵')&&!p.turnMarks.陷阵&&p.hand.length&&others(ctx,s).some(i=>ctx.p(i).hand.length))actions.push(skillOpt('陷阵'));
  return actions;
}
const actions={'散谣':sanyao,'荐言':jianyan,'甘露':ganlu,'勇进':yongjin,'明策':mingce,'陷阵':xianzhen};
export function* useSkill(ctx,s,id){
  if(!activeSkills(ctx,s).some(o=>o.value==='skill:'+id))throw new Error('当前不能发动该技能。');
  if(id==='酒诗'){
    voice(ctx,s,id);yield* ctx.turnOver(s);yield* useCard(ctx,s,virtual('jiu'));
  }else yield* actions[id](ctx,s);
}
export function* heroHook(ctx,event,s,data={}){
  const p=ctx.p(s);
  if(event==='cardsDiscarded'){yield* luoying(ctx,s,data.cards);return;}
  if(event==='judgeDiscarded'){yield* luoying(ctx,s,[data.card]);return;}
  if(event==='turnEnd'){
    yield* releasePojun(ctx);
    for(const other of ctx.g.players)delete other.marks.annualZhichi;
    delete p.marks.annualJiushiSlash;
  }
  if(!p?.alive)return;
  if(event==='afterGainCards'&&ctx.has(s,'伤逝'))yield* shangshi(ctx,s);
  if(event==='recovered'&&p.hp>0&&ctx.has(s,'伤逝'))yield* shangshi(ctx,s);
  if(event==='afterDiscardPhase'&&p.turnMarks.annualShangshiDiscard){
    delete p.turnMarks.annualShangshiDiscard;
    if(ctx.has(s,'伤逝'))yield* shangshi(ctx,s);
  }
  if(event==='playPhase'){
    for(const key of ['散谣','明策','甘露','jyColor','jyType'])delete p.turnMarks[key];
  }else if(event==='afterDrawPhase'&&ctx.has(s,'眩惑')){
    yield* xuanhuo(ctx,s);
  }else if(event==='afterGainCards'&&ctx.has(s,'恩怨')&&data.cards?.length>=2){
    const sources=new Map();
    const origins=data.origins||data.cards.map(()=>data.from);
    for(const i of origins)if(i!=null&&i!==s)sources.set(i,(sources.get(i)||0)+1);
    for(const [i,n] of sources)if(n>=2&&ctx.p(i).alive&&(yield* accept(ctx,s,'恩怨 · 是否令'+ctx.name(i)+'摸一张牌？'))){voice(ctx,s,'恩怨');ctx.draw(i,1);}
  }else if(event==='preparePhase'||event==='endPhase'){
    if(ctx.has(s,'镇军'))yield* zhenjun(ctx,s);
    if(event==='endPhase')yield* zhuhai(ctx,s);
  }else if(event==='dying'){
    yield* buyi(ctx,s);
  }else if(event==='afterDiscardPhase'&&ctx.has(s,'旋风')&&data.discarded>=2){
    yield* xuanfeng(ctx,s);
  }else if(event==='loseCards'){
    if(ctx.has(s,'旋风')&&data.zones?.includes('equip'))yield* xuanfeng(ctx,s);
    if(ctx.has(s,'伤逝')&&data.zones?.includes('hand'))yield* shangshi(ctx,s);
  }else if(event==='hpLost'&&ctx.has(s,'伤逝')){
    yield* shangshi(ctx,s);
  }else if(event==='beforeDealDamage'&&!data.cancelled){
    if(ctx.has(s,'绝情'))yield* jueqing(ctx,s,data);
    if(ctx.has(s,'制蛮')&&!data.cancelled)yield* zhiman(ctx,s,data);
    if(!data.cancelled&&against(ctx,s,data.target)&&data.card?.kind&&!p.turnMarks.xianzhenNames.includes(data.card.kind))data.amount++;
  }else if(event==='beforeDamage'&&ctx.has(s,'酒诗')){
    data.annualJiushiBack=!!p.flipped;
  }else if(event==='damageLanded'){
    if(data.source!=null&&ctx.p(data.source).alive){
      const src=ctx.p(data.source);
      if(ctx.g.turn===data.source)src.turnMarks.annualDealtDamage=true;
      if(against(ctx,data.source,s)&&data.card?.kind&&!src.turnMarks.xianzhenNames.includes(data.card.kind))
        src.turnMarks.xianzhenNames.push(data.card.kind);
    }
    if(ctx.has(s,'伤逝')){
      if(p.hp<=0)data.annualShangshiDying=true;
      else yield* shangshi(ctx,s);
    }
  }else if(event==='afterDealDamage'){
    const advisor=data.card?.annualMingce;
    if(advisor!=null){if(ctx.p(advisor).alive)ctx.draw(advisor,1);if(p.alive)ctx.draw(s,1);}
    if(ctx.has(s,'潜心')&&p.hp<p.maxHp&&!p.marks.潜心){
      p.marks.潜心=true;voice(ctx,s,'潜心');yield* ctx.loseMaxHp(s,1);
      if(p.alive)awakenSkill(p,'荐言');
    }
  }else if(event==='afterDamage'){
    if(data.annualShangshiDying&&ctx.has(s,'伤逝'))yield* shangshi(ctx,s);
    if(ctx.has(s,'智迟')&&ctx.g.turn!==s&&!p.marks.annualZhichi){voice(ctx,s,'智迟');p.marks.annualZhichi=true;}
    if(ctx.has(s,'恩怨'))yield* enyuan(ctx,s,data);
    if(ctx.has(s,'酒诗')&&data.annualJiushiBack&&p.flipped&&(yield* accept(ctx,s,'酒诗 · 是否将武将牌翻回正面？'))){voice(ctx,s,'酒诗');yield* ctx.turnOver(s);}
  }else if(event==='beforeSlashTarget'&&p.marks.annualZhichi){
    data.cancelled=true;
  }else if(event==='beforeTrickTarget'&&p.marks.annualZhichi&&kind(data.card)==='trick'){
    data.cancelled=true;
  }else if(event==='slashTarget'&&ctx.has(s,'破军')){
    yield* pojun(ctx,s,data);
  }else if(event==='useCard'&&data.card.kind==='jiu'&&ctx.has(s,'酒诗')){
    p.marks.annualJiushiSlash=(p.marks.annualJiushiSlash||0)+1;
  }else if(event==='discardPhase'&&p.turnMarks.xianzhenLost){
    for(const c of p.hand)if((ctx.cardFace?.(s,c)||c).kind==='sha')data.exemptHandIds.add(c.id);
  }
}
export function publicState(g,p,viewer){
  const marks=[],piles=[];
  if(p.marks.潜心)marks.push('潜心已觉醒');
  if(p.marks.绝情)marks.push('绝情已修改');
  if(p.marks.勇进)marks.push('勇进已发动');
  if(p.marks.annualZhichi)marks.push('智迟 · 杀和普通锦囊无效');
  if(p.turnMarks?.xianzhenLost)marks.push('陷阵 · 不能使用杀');
  if(p.marks.annualJiushiSlash)marks.push('酒诗 · 使用杀的次数上限+'+p.marks.annualJiushiSlash);
  if(p.piles?.破军?.length){marks.push('破军 × '+p.piles.破军.length);}
  return {marks,piles};
}
