import {randomInt} from 'node:crypto';
import {cardInfo, damage} from './cards.mjs';

const general=(hp,kingdom,skills)=>({hp,kingdom,gender:'male',skills});
export const heroes={
  王基:general(3,'魏',{
    qizhi:'奇制：在你的回合内，使用非装备牌指定目标后，可弃置一名非目标角色的一张牌，然后令其摸一张牌。',
    jinqu:'进趋：结束阶段，可摸两张牌，然后将超过本回合奇制发动次数的手牌弃置。',
  }),
  蒯良蒯越:general(3,'魏',{
    jianxiang:'荐降：成为其他角色使用牌的目标后，可令手牌最少的一名角色摸一张牌。',
    shenshi:'审时：转换技。阳：出牌阶段限一次，交给手牌最多的一名其他角色一张牌，对其造成1点伤害。若其因此阵亡，可令一名角色将手牌摸至四张。阴：受到其他角色的伤害后，可观看其手牌并交给其一张牌。若其到本回合结束都未失去此牌，你将手牌摸至四张。',
  }),
  严颜:general(4,'蜀',{
    juzhan:'拒战：转换技。阳：成为其他角色使用杀的目标后，可与其各摸一张牌，然后其本回合不能再对你使用牌。阴：使用杀指定目标后，可获得其一张牌，然后你本回合不能再对其使用牌。',
  }),
  王平:general(4,'蜀',{
    feijun:'飞军：出牌阶段限一次，可弃置一张牌，令手牌比你多的一名其他角色交给你一张牌，或令装备区牌数比你多的一名其他角色弃置一张装备牌。',
    binglue:'兵略：锁定技。你首次对一名角色发动飞军时，摸两张牌。',
  }),
};
for(const [name,hero] of Object.entries(heroes))hero.source='https://wiki.biligame.com/sgs/'+name+'#经典版本';

const pass={value:'pass',label:'放弃'};
const held=p=>[...p.hand,...p.equip];
const others=(ctx,seat)=>ctx.alive().filter(i=>i!==seat);
const selectableCard=(ctx,card)=>({value:card.id,card:card.id,label:ctx.label(card)});
const discardable=(ctx,by,owner,card)=>ctx.canDiscard?.(by,owner,card)??true;
function* chooseSeat(ctx,seat,candidates,prompt,canPass=false){
  if(!candidates.length)return null;
  const options=candidates.map(i=>({value:String(i),target:i,label:ctx.name(i)}));
  if(canPass)options.push(pass);
  const answer=options.length===1?options[0].value:yield* ctx.choose(seat,prompt,options);
  return answer==='pass'?null:Number(answer);
}
function* chooseCards(ctx,seat,cards,count,prompt){
  if(cards.length<=count)return cards.slice();
  const remaining=cards.slice(),selected=[];
  while(selected.length<count){
    const id=yield* ctx.choose(seat,prompt,remaining.map(c=>selectableCard(ctx,c)));
    selected.push(remaining.splice(remaining.findIndex(c=>c.id===id),1)[0]);
  }
  return selected;
}
function* offer(ctx,seat,prompt){
  return (yield* ctx.choose(seat,prompt,[{value:'yes',label:'发动'},pass]))==='yes';
}
function give(ctx,to,card,by){
  const taken=ctx.remove(card,by);
  if(taken)ctx.gain(to,taken);
}
function* obtainFrom(ctx,actor,owner,reason,discard){
  const p=ctx.p(owner);
  const available=held(p).filter(c=>!discard||discardable(ctx,actor,owner,c));
  const shown=available.filter(c=>actor===owner||!p.hand.includes(c));
  const hidden=actor===owner?[]:available.filter(c=>p.hand.includes(c));
  const options=shown.map(c=>selectableCard(ctx,c));
  if(hidden.length)options.unshift({value:'hidden',label:'一张暗置手牌'});
  if(!options.length)return;
  const choice=options.length===1?options[0].value:yield* ctx.choose(actor,reason,options);
  const card=choice==='hidden'?hidden[randomInt(hidden.length)]:shown.find(c=>c.id===choice);
  if(discard)ctx.discard(card,actor);
  else give(ctx,actor,card,actor);
  yield* ctx.flush();
}

function* qizhi(ctx,seat,data){
  if(ctx.g.turn!==seat||!data.targets?.length||cardInfo[data.card?.kind]?.type==='equip')return;
  const targets=ctx.alive().filter(i=>!data.targets.includes(i)&&held(ctx.p(i)).some(c=>discardable(ctx,seat,i,c)));
  const target=yield* chooseSeat(ctx,seat,targets,'奇制 · 弃置一名非目标角色的一张牌，令其摸一张',true);
  if(target===null)return;
  ctx.p(seat).turnMarks.qizhi=(ctx.p(seat).turnMarks.qizhi||0)+1;
  ctx.voice?.(seat,'qizhi');
  ctx.log(ctx.name(seat)+'对'+ctx.name(target)+'发动奇制。');
  yield* obtainFrom(ctx,seat,target,'奇制 · 选择弃置的牌',true);
  if(ctx.p(target).alive)ctx.draw(target,1);
}
function* jinqu(ctx,seat){
  const p=ctx.p(seat),limit=p.turnMarks.qizhi||0;
  if(!(yield* offer(ctx,seat,'进趋 · 摸两张牌，然后将手牌弃至'+limit+'张？')))return;
  ctx.voice?.(seat,'jinqu');
  ctx.draw(seat,2);
  yield* ctx.flush();
  if(!p.alive||p.hand.length<=limit)return;
  const discard=yield* chooseCards(ctx,seat,p.hand,p.hand.length-limit,'进趋 · 选择要弃置的手牌');
  for(const card of discard)ctx.discard(card,seat);
  yield* ctx.flush();
}
function* jianxiang(ctx,owner){
  const least=Math.min(...ctx.alive().map(i=>ctx.p(i).hand.length));
  const targets=ctx.alive().filter(i=>ctx.p(i).hand.length===least);
  const target=yield* chooseSeat(ctx,owner,targets,'荐降 · 可令一名手牌最少的角色摸一张牌',true);
  if(target===null)return;
  ctx.voice?.(owner,'jianxiang');
  ctx.log(ctx.name(owner)+'发动荐降，令'+ctx.name(target)+'摸一张牌。');
  ctx.draw(target,1);
  yield* ctx.flush();
}
function shenshiTargets(ctx,seat){
  const candidates=others(ctx,seat);
  const max=Math.max(...candidates.map(i=>ctx.p(i).hand.length));
  return candidates.filter(i=>ctx.p(i).hand.length===max);
}
function* shenshiYang(ctx,seat){
  const owner=ctx.p(seat);
  const target=yield* chooseSeat(ctx,seat,shenshiTargets(ctx,seat),'审时 · 选择手牌最多的其他角色');
  const [gift]=yield* chooseCards(ctx,seat,held(owner),1,'审时 · 交给对方一张牌');
  owner.marks.shenshiYin=true;
  owner.turnMarks.shenshi=true;
  ctx.voice?.(seat,'shenshi');
  ctx.log(ctx.name(seat)+'发动审时，将一张牌交给'+ctx.name(target)+'。');
  give(ctx,target,gift);
  yield* ctx.flush();
  if(!ctx.p(target).alive)return;
  yield* damage(ctx,seat,target,1);
  if(ctx.p(target).alive||!owner.alive)return;
  const recipient=yield* chooseSeat(ctx,seat,ctx.alive().filter(i=>ctx.p(i).hand.length<4),'审时 · 可令一名角色将手牌摸至四张',true);
  if(recipient!==null)ctx.draw(recipient,4-ctx.p(recipient).hand.length);
}
function* shenshiYin(ctx,seat,data){
  const owner=ctx.p(seat),source=data.source;
  if(source==null||source===seat||!ctx.p(source)?.alive||!held(owner).length)return;
  if(!(yield* offer(ctx,seat,'审时 · 是否观看伤害来源的手牌并交给其一张牌？')))return;
  owner.marks.shenshiYin=false;
  ctx.voice?.(seat,'shenshi');
  const seen=ctx.p(source).hand.map(c=>ctx.label(ctx.cardFace?.(source,c)||c)).join('、')||'空';
  // 此提示仅向发动者传送，公开日志、标记和目标的私有视图都不包含所见牌。
  const options=held(owner).map(c=>selectableCard(ctx,c));
  const picked=yield* ctx.choose(seat,'审时 · '+ctx.name(source)+'的手牌：'+seen+'。选择交给其的牌',options);
  const gift=held(owner).find(c=>c.id===picked);
  give(ctx,source,gift);
  ctx.log(ctx.name(seat)+'发动审时，将一张牌交给'+ctx.name(source)+'。');
  (owner.marks.shenshiPending??=[]).push({target:source,id:gift.id});
  yield* ctx.flush();
}
function* endShenshi(ctx){
  for(const p of ctx.g.players){
    const gifts=p.marks.shenshiPending;
    delete p.marks.shenshiPending;
    if(!p.alive||!gifts?.length)continue;
    for(const {target,id} of gifts){
      if(!p.alive||p.hand.length>=4)break;
      if(ctx.p(target).alive&&held(ctx.p(target)).some(c=>c.id===id)){
        ctx.draw(p.seat,4-p.hand.length);
        yield* ctx.flush();
      }
    }
  }
}
function prohibit(ctx,from,to){
  const targets=ctx.p(from).marks.yinJuzhanBan??=[];
  if(!targets.includes(to))targets.push(to);
}
function* juzhan(ctx,seat,data,defending){
  const p=ctx.p(seat);
  const other=defending?data.source:data.target;
  if(other==null||seat===other||!ctx.p(other)?.alive||!!p.marks.juzhanYin===defending)return;
  if(!defending&&!held(ctx.p(other)).length)return;
  const text=defending?'与'+ctx.name(other)+'各摸一张牌':'获得'+ctx.name(other)+'的一张牌';
  if(!(yield* offer(ctx,seat,'拒战 · 是否'+text+'？')))return;
  p.marks.juzhanYin=defending;
  ctx.voice?.(seat,'juzhan');
  ctx.log(ctx.name(seat)+'对'+ctx.name(other)+'发动拒战。');
  if(defending){
    ctx.draw(seat,1);
    ctx.draw(other,1);
    prohibit(ctx,other,seat);
  }else{
    yield* obtainFrom(ctx,seat,other,'拒战 · 选择获得的牌',false);
    prohibit(ctx,seat,other);
  }
  yield* ctx.flush();
}
function feijunModes(ctx,seat,target){
  const p=ctx.p(seat),victim=ctx.p(target),modes=[];
  if(victim.hand.length>p.hand.length)modes.push({value:'give',label:'令其交给你一张牌'});
  if(victim.equip.length>p.equip.length)modes.push({value:'discard',label:'令其弃置一张装备牌'});
  return modes;
}
function* feijun(ctx,seat){
  const p=ctx.p(seat),costs=held(p).filter(c=>discardable(ctx,seat,seat,c));
  const [cost]=yield* chooseCards(ctx,seat,costs,1,'飞军 · 选择一张要弃置的牌');
  p.turnMarks.feijun=true;
  ctx.voice?.(seat,'feijun');
  ctx.discard(cost,seat);
  yield* ctx.flush();
  if(!p.alive)return;
  const target=yield* chooseSeat(ctx,seat,others(ctx,seat).filter(i=>feijunModes(ctx,seat,i).length),'飞军 · 选择手牌或装备数比你多的角色');
  if(target===null)return;
  const modes=feijunModes(ctx,seat,target);
  const mode=modes.length===1?modes[0].value:yield* ctx.choose(seat,'飞军 · 选择对目标执行的效果',modes);
  ctx.log(ctx.name(seat)+'对'+ctx.name(target)+'发动飞军。');
  const past=p.marks.feijunTargets??=[];
  const first=!past.includes(target);
  if(first)past.push(target);
  const victim=ctx.p(target);
  if(!p.alive||!victim.alive)return;
  const cards=mode==='give'?held(victim):held(victim).filter(c=>cardInfo[c.kind]?.type==='equip'&&discardable(ctx,target,target,c));
  if(!cards.length)return;
  const [selected]=yield* chooseCards(ctx,target,cards,1,mode==='give'?'飞军 · 交给王平一张牌':'飞军 · 弃置一张装备牌');
  if(mode==='give')give(ctx,seat,selected);
  else ctx.discard(selected,target);
  yield* ctx.flush();
  if(first&&ctx.has(seat,'binglue')){
    ctx.voice?.(seat,'binglue');
    ctx.draw(seat,2);
    yield* ctx.flush();
  }
}
export function activeSkills(ctx,seat){
  const p=ctx.p(seat);
  if(!p.alive||ctx.g.turn!==seat||!ctx.g.inPlay)return [];
  const actions=[];
  if(ctx.has(seat,'shenshi')&&!p.marks.shenshiYin&&!p.turnMarks.shenshi&&held(p).length&&others(ctx,seat).length)actions.push({value:'skill:shenshi',label:'审时 · 阳'});
  if(ctx.has(seat,'feijun')&&!p.turnMarks.feijun&&held(p).some(c=>discardable(ctx,seat,seat,c))&&others(ctx,seat).some(i=>feijunModes(ctx,seat,i).length))actions.push({value:'skill:feijun',label:'飞军'});
  return actions;
}
export function* useSkill(ctx,seat,id){
  if(!activeSkills(ctx,seat).some(o=>o.value==='skill:'+id))throw new Error('当前不能发动该技能。');
  if(id==='shenshi')yield* shenshiYang(ctx,seat);
  else yield* feijun(ctx,seat);
}
export function* heroHook(ctx,event,seat,data={}){
  const p=ctx.p(seat);
  if(event==='turnEnd'){
    for(const player of ctx.g.players)delete player.marks.yinJuzhanBan;
    yield* endShenshi(ctx);
  }
  if(event==='loseCards'){
    const lost=new Set(data.cards.map(c=>c.id));
    for(const player of ctx.g.players)if(player.marks.shenshiPending)
      player.marks.shenshiPending=player.marks.shenshiPending.filter(g=>g.target!==seat||!lost.has(g.id));
  }
  if(!p?.alive)return;
  if(event==='playPhase'){
    delete p.turnMarks.shenshi;
    delete p.turnMarks.feijun;
  }else if(event==='targetsSpecified'){
    if(ctx.has(seat,'qizhi'))yield* qizhi(ctx,seat,data);
    for(const target of new Set(data.targets||[])){
      if(target!==seat&&ctx.has(target,'jianxiang'))yield* jianxiang(ctx,target);
    }
  }else if(event==='endPhase'&&ctx.has(seat,'jinqu')){
    yield* jinqu(ctx,seat);
  }else if(event==='afterDamage'&&ctx.has(seat,'shenshi')&&p.marks.shenshiYin){
    yield* shenshiYin(ctx,seat,data);
  }else if((event==='slashTarget'||event==='afterSlashTarget')&&ctx.has(seat,'juzhan')){
    yield* juzhan(ctx,seat,data,event==='afterSlashTarget');
  }
}
export function publicState(g,p){
  const marks=[];
  const positions=seats=>seats.map(seat=>((seat-(g.first??0)+g.players.length)%g.players.length+1)+'号位').join('、');
  for(const [id,label] of [['shenshi','审时'],['juzhan','拒战']]){
    if(heroes[p.hero]?.skills[id]||p.extraSkills?.includes(id))marks.push(label+' · '+(p.marks[id+'Yin']?'阴':'阳'));
  }
  if(p.marks.feijunTargets?.length)marks.push('飞军已指定 · '+positions(p.marks.feijunTargets));
  if(p.marks.yinJuzhanBan?.length)marks.push('拒战 · 本回合不能对'+positions(p.marks.yinJuzhanBan)+'使用牌');
  return {marks,piles:[]};
}
