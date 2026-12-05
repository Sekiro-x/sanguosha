import {others,voice,cardPick,give,kindsOf,extraTargets} from './last-helpers.mjs';
import {
  armorAbsent, horseAbsent, treasureAbsent, kunfen, jujian, moshi, fanxiang, jiqiao,
  songsang, dying, liangzhu, zhanji, rememberMoshi
} from './tiantong/skills.mjs';
import {
  suitCount, zhenwei, youdi, initialJujiaDraw, scheduleDuliang, drawPhaseBonuses,
  markFulinCards, discardPhaseBonuses, rewardFumanUse, trackFumanLoss, recoverQinguo,
  setAsideZhenwei, attackQinguo
} from './tianxiang/skills.mjs';
import {
  luanzhan, qiaomeng, fengpo, jijun, yinbing, wuji, fangtong, fuzhu, juedi, weilu,
  onDealDamage, onDamage
} from './qisha/skills.mjs';
import {clearPhase} from './last-actions.mjs';

export const extraSkillTexts={
  展骥:'展骥：锁定技，出牌阶段内以其他方式摸牌后，摸一张牌。',
  短兵:'短兵：使用杀时，可额外选择一名距离为1的角色为目标。',
};

export function grantsSkill(ctx,seat,id){
  const p=ctx.p(seat);
  if(id==='bazhen')return ctx.has(seat,'玲珑')&&armorAbsent(p);
  if(id==='qicai')return ctx.has(seat,'玲珑')&&treasureAbsent(p);
  if(id==='mashu'||id==='fenwei')return ctx.has(seat,'绮胄')&&suitCount(p)>=(id==='mashu'?1:4);
  return false;
}
export function handLimitBonus(ctx,seat){
  const p=ctx.p(seat);return (ctx.has(seat,'巨贾')?p.maxHp:0)+(ctx.has(seat,'玲珑')&&horseAbsent(p)?2:0);
}

export {activeSkills,useSkill} from './last-actions.mjs';
export {shaLimitBonus} from './tiantong/skills.mjs';
export {distanceBonus,ignoresCardLimit} from './qisha/skills.mjs';

// 后续目标技能读取前一个技能修改后的目标列表。
function* declaration(ctx,seat,d){
  const p=ctx.p(seat),c=d.card,t=kindsOf(c);
  if(!d.targets?.length)return;
  if(ctx.has(seat,'玲珑')&&armorAbsent(p)&&horseAbsent(p)&&treasureAbsent(p)&&(c.kind==='sha'||t==='trick')){
    d.noResponse=true;voice(ctx,seat,'玲珑');
  }
  if(c.kind==='sha'){
    if(ctx.has(seat,'绮胄')&&suitCount(p)>=3)yield* extraTargets(ctx,seat,d,others(ctx,seat).filter(i=>ctx.distance(seat,i)===1),1,'短兵');
    if(p.turnMarks.击虚猜错?.length)yield* extraTargets(ctx,seat,d,p.turnMarks.击虚猜错,p.turnMarks.击虚猜错.length,'击虚');
    if(p.marks.戡难){c.starKannan=p.marks.戡难;delete p.marks.戡难;}
  }
  yield* luanzhan(ctx,seat,d,p,c,t);
  yield* qiaomeng(ctx,seat,d,c);
  yield* fengpo(ctx,seat,d,p,c);
  yield* jijun(ctx,seat,d,c,t);
  yield* zhenwei(ctx,seat,d,c,t);
}
function* activateEnd(ctx,seat){
  const p=ctx.p(seat), m=p.marks;
  yield* kunfen(ctx,seat,p,m);
  if(!p.alive)return;
  yield* jujian(ctx,seat,p);
  yield* moshi(ctx,seat,p);
  yield* youdi(ctx,seat,p);
  yield* yinbing(ctx,seat,p);
  yield* wuji(ctx,seat,p,m);
  yield* fangtong(ctx,seat,p);
  yield* fuzhu(ctx,seat,p);
}
function* prepare(ctx,seat){
  const p=ctx.p(seat);
  yield* fanxiang(ctx,seat,p);
  yield* juedi(ctx,seat,p);
}
function* playStart(ctx,seat){
  const p=ctx.p(seat);
  clearPhase(p);
  yield* jiqiao(ctx,seat,p);
  yield* weilu(ctx,seat,p);
}

export function* heroHook(ctx,event,seat,d={}){
  const p=ctx.p(seat),c=d.card;
  if(event==='turnEnd'){
    for(const q of ctx.g.players){
      if(q.alive&&q.piles.镇卫?.length)give(ctx,q.seat,[...q.piles.镇卫]);
      delete q.turnMarks.虎啸;
      delete q.marks.抚蛮待用;
    }
    p.marks.抚蛮牌=p.marks.抚蛮牌?.filter(e=>e.serial===ctx.g.turnSerial);
    for(const [i,n] of p.turnMarks.威虏||[])if(ctx.p(i).alive)yield* ctx.recover(i,n);
    return;
  }
  if(event==='death'){
    yield* songsang(ctx,seat);
    return;
  }
  if(!p?.alive)return;
  switch(event){
    case 'gameStart': initialJujiaDraw(ctx,seat,p); break;
    case 'preparePhase': yield* prepare(ctx,seat);break;
    case 'playPhase':yield* playStart(ctx,seat);break;
    case 'endPhase':yield* activateEnd(ctx,seat);break;
    case 'dying':yield* dying(ctx,seat,d);break;
    case 'recovered':
      yield* liangzhu(ctx,seat); break;
    case 'turnBeginning':
      scheduleDuliang(p);
      break;
    case 'skippedDraw':delete p.turnMarks.督粮;break;
    case 'drawPhase':
      drawPhaseBonuses(ctx,seat,p,d);
      break;
    case 'afterGainCards':
      markFulinCards(ctx,seat,p,d);
      break;
    case 'cardsDrawn':
      zhanji(ctx,seat,p,d); break;
    case 'discardPhase':
      discardPhaseBonuses(ctx,seat,p,d);
      break;
    case 'targetsSpecified':yield* declaration(ctx,seat,d);break;
    case 'beforeDamage':case 'beforeDealDamage':
      if(ctx.has(seat,'无言')&&['trick','delay'].includes(kindsOf(c))){voice(ctx,seat,'无言');d.cancelled=true;break;}
      if(event==='beforeDealDamage'&&!d.cancelled){
        if(!d.chain)d.amount+=(c?.starFengpo||0)+(c?.starKannan||0);
        if(p.piles?.赠刀?.length){const paid=yield* cardPick(ctx,seat,p.piles.赠刀,'赠刀 · 移去一张牌，伤害+1');ctx.discard(paid);d.amount++;}
      }break;
    case 'afterDealDamage':
      onDealDamage(ctx,seat,p,d);
      break;
    case 'afterDamage':
      yield* onDamage(ctx,seat,p,c,d);
      break;
    case 'useCard':case 'respondCard':{
      rememberMoshi(ctx,event,seat,p,c);
      rewardFumanUse(ctx,p,c); break;
    }
    case 'loseCards':{
      trackFumanLoss(ctx,seat,p,d); break;
    }
    case 'equipmentCountChanged':
      yield* recoverQinguo(ctx,seat,p,d); break;
    case 'beforeCardPlacement':
      setAsideZhenwei(ctx,seat,c,d); break;
    case 'cardFinished':
      delete c?.starFengpo;delete c?.starKannan;delete c?.starZhenwei;
      yield* attackQinguo(ctx,seat,c); break;
  }
}
export function publicState(g,p){
  const marks=[],piles=[];
  for(const id of ['方','镇卫','引兵','赠刀'])if(p.piles?.[id]?.length){marks.push(id+' × '+p.piles[id].length);piles.push({label:id,cards:p.piles[id]});}
  if(p.marks?.乱战)marks.push('乱战 × '+p.marks.乱战);
  if(p.marks?.戡难)marks.push('下张杀伤害 +'+p.marks.戡难);
  for(const id of ['返乡','逢亮','武继'])if(p.marks?.[id])marks.push(id+'已觉醒');
  return {marks,piles};
}
