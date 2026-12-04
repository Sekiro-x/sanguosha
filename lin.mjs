import { randomInt } from 'node:crypto';
import { cardInfo, damage, judge, playable, respond, useCard, useProvidedSlash } from './cards.mjs';

// 十周年 BWIKI 各武将页“经典版本”；曹丕的放逐另见 /sgs/放逐/曹丕 经典栏。
const general = (hp,kingdom,gender,skills) => ({ hp,kingdom,gender,skills });
const ordinaryHeroes = {
  曹丕: general(3,'魏','male',{
    xingshang:'行殇：其他角色阵亡时，可获得其所有手牌和装备。',
    fangzhu:'放逐：受到伤害后，可令一名其他角色摸等同于你已损失体力的牌，然后翻面。',
    songwei:'颂威：主公技。其他魏将的黑色判定牌生效后，其可令你摸一张牌。',
  }),
  徐晃: general(4,'魏','male',{
    duanliang:'断粮：黑色基本牌或装备牌可当兵粮寸断使用。对手牌数不少于你的角色使用兵粮寸断没有距离限制。',
    jiezi:'截辎：锁定技。其他角色跳过摸牌阶段后，你摸一张牌。',
  }),
  孟获: general(4,'蜀','male',{
    huoshou:'祸首：锁定技。南蛮入侵对你无效。其他角色使用南蛮入侵指定目标后，你成为该牌的伤害来源。',
    zaiqi:'再起：摸牌阶段，若已受伤，可改为展示与失去体力数相同的牌堆顶牌。每有一张红桃回复一点体力，获得其余牌。',
  }),
  祝融: general(4,'蜀','female',{
    juxiang:'巨象：锁定技。南蛮入侵对你无效。其他角色用完的南蛮入侵进入弃牌堆时，你获得之。',
    lieren:'烈刃：使用杀对其目标造成伤害后，可与其拼点。若赢，获得其一张手牌或装备。',
  }),
  孙坚: general(4,'吴','male',{
    yinghun:'英魂：准备阶段若已受伤，可令另一人摸X弃一，或摸一弃X。X为你已损失的体力值。',
  }),
  鲁肃: general(3,'吴','male',{
    haoshi:'好施：摸牌阶段可多摸两张。若摸完手牌超过五张，将一半手牌（向下取整）交给一名手牌最少的其他角色。',
    dimeng:'缔盟：出牌阶段限一次，选两名其他角色，弃置等于两人手牌数之差的牌，令两人交换所有手牌。',
  }),
  董卓: general(8,'群','male',{
    jiuchi:'酒池：可将一张黑桃手牌当酒使用。',
    roulin:'肉林：锁定技。你对女性使用杀，或女性对你使用杀时，被杀的角色须连续使用两张闪。',
    benghuai:'崩坏：锁定技。结束阶段，若有角色体力比你低，须失去一点体力或减少一点体力上限。',
    baonue:'暴虐：主公技。其他群将造成伤害后，其可判定。若为黑桃，你回复一点体力。',
  }),
  贾诩: general(3,'群','male',{
    wansha:'完杀：锁定技。你的回合内，只有你和濒死者可以对该濒死者使用桃。',
    luanwu:'乱武：限定技。所有其他角色依次选择对距离自己最近且在攻击范围内的一名其他角色使用杀，或失去一点体力。',
    weimu:'帷幕：锁定技。你不能成为黑色锦囊牌的目标。',
  }),
};

const pass={value:'pass',label:'放弃'};
const allCards=p=>[...p.hand,...p.equip];
const usingCards=(ctx,seat)=>{
  const p=ctx.p(seat);
  return [...(ctx.handBlocked?.(seat)?[]:p.hand),...p.stored];
};
const black=c=>c.suit==='spade'||c.suit==='club';
const pickCard=(ctx,c)=>({value:c.id,label:ctx.label(c),card:c.id});
const pickSeat=(ctx,i)=>({value:String(i),label:ctx.name(i),target:i});
function* optional(ctx,seat,text) {
  return (yield* ctx.choose(seat,text,[{value:'yes',label:'发动'},pass]))==='yes';
}
function* selectSeat(ctx,seat,targets,text,canPass=false) {
  if(!targets.length) return null;
  if(targets.length===1&&!canPass) return targets[0];
  const opts=targets.map(i=>pickSeat(ctx,i));
  if(canPass)opts.push(pass);
  const chosen=yield* ctx.choose(seat,text,opts);
  return chosen==='pass'?null:Number(chosen);
}
function* selectCards(ctx,seat,cards,number,text) {
  if(number<=0) return [];
  if(cards.length<=number) return [...cards];
  const selected=[],remaining=[...cards];
  while(selected.length<number) {
    const picked=yield* ctx.choose(seat,text+'（'+(selected.length+1)+'/'+number+'）',remaining.map(card=>pickCard(ctx,card)));
    selected.push(remaining.splice(remaining.findIndex(c=>c.id===picked),1)[0]);
  }
  return selected;
}
function* discardFrom(ctx,seat,number,text) {
  const chosen=yield* selectCards(ctx,seat,allCards(ctx.p(seat)),number,text);
  for(const card of chosen) ctx.discard(card);
  if(chosen.length)ctx.log(ctx.name(seat)+'弃置了'+chosen.length+'张牌。');
  yield* ctx.flush();
}
function moveToHand(ctx,target,by,...cards) {
  for(const card of cards)ctx.remove(card,by);
  ctx.gain(target,...cards);
}
function* gainZoneCard(ctx,seat,target) {
  const p=ctx.p(target),options=p.equip.map(c=>pickCard(ctx,c));
  if(p.hand.length) options.unshift({value:'hidden',label:'一张暗置手牌'});
  if(!options.length)return;
  const choice=options.length===1?options[0].value:yield* ctx.choose(seat,'烈刃 · 获得一张牌',options);
  const card=choice==='hidden'?p.hand[randomInt(p.hand.length)]:p.equip.find(c=>c.id===choice);
  moveToHand(ctx,seat,seat,card);
  yield* ctx.flush();
}

function transformed(card,kind) {
  return {...card,kind,originalKind:card.kind,originalNature:card.nature,nature:undefined};
}
function conversionCandidates(ctx,seat,id) {
  const p=ctx.p(seat);
  if(id==='jiuchi')return usingCards(ctx,seat).filter(c=>c.suit==='spade'&&playable(ctx,seat,transformed(c,'jiu')));
  return [...usingCards(ctx,seat),...p.equip].filter(c=>black(c)&&['basic','equip'].includes(cardInfo[c.kind]?.type)&&legalSupplyTargets(ctx,seat,c).length);
}
function legalSupplyTargets(ctx,seat,c) {
  const p=ctx.p(seat),equipment=p.equip;
  if(equipment.includes(c))p.equip=equipment.filter(card=>card!==c);
  try {
    return ctx.alive().filter(target=>playable(ctx,seat,transformed(c,'bingliang'),{target}));
  } finally {p.equip=equipment;}
}
function dealPartners(ctx,seat) {
  const candidates=ctx.alive().filter(i=>i!==seat);
  const budget=allCards(ctx.p(seat)).length;
  return candidates.filter(a=>candidates.some(b=>a!==b&&Math.abs(ctx.p(a).hand.length-ctx.p(b).hand.length)<=budget));
}
export function activeSkills(ctx,seat) {
  const p=ctx.p(seat);
  if(ctx.g.turn!==seat || !ctx.g.inPlay || !p.alive)return [];
  const skills=divineActions(ctx,seat);
  for(const [id,label] of [['duanliang','断粮'],['jiuchi','酒池']]){
    if(ctx.has(seat,id)&&conversionCandidates(ctx,seat,id).length)skills.push({value:'skill:'+id,label});
  }
  if(ctx.has(seat,'dimeng')&&!p.turnMarks.dimeng&&dealPartners(ctx,seat).length)skills.push({value:'skill:dimeng',label:'缔盟'});
  if(ctx.has(seat,'luanwu')&&!p.marks.luanwu)skills.push({value:'skill:luanwu',label:'乱武'});
  return skills;
}
export function respondOptions(ctx,seat,kind,opts={}) {
  if(kind!=='tao' || !opts.selfWine || !ctx.has(seat,'jiuchi'))return [];
  return usingCards(ctx,seat).filter(c=>c.suit==='spade'&&c.kind!=='jiu').map(c=>({
    ...pickCard(ctx,c),value:'skill:jiuchi:'+c.id,label:'酒池 · '+ctx.label(c)+'当酒自救',
  }));
}
export function* respondSkill(ctx,seat,kind,value,opts={}) {
  const name=value.startsWith('skill:')?value:'skill:'+value;
  if(!respondOptions(ctx,seat,kind,opts).some(o=>o.value===name)) return null;
  const card=usingCards(ctx,seat).find(c=>c.id===name.slice('skill:jiuchi:'.length));
  ctx.remove(card);
  ctx.voice?.(seat,'jiuchi');
  return {kind:'jiu',suit:card.suit,rank:card.rank,virtual:true,subcards:[card]};
}
function* dimeng(ctx,seat) {
  const p=ctx.p(seat);
  const a=yield* selectSeat(ctx,seat,dealPartners(ctx,seat),'缔盟 · 选择第一名角色');
  const eligible=ctx.alive().filter(b=>b!==seat&&b!==a&&Math.abs(ctx.p(b).hand.length-ctx.p(a).hand.length)<=allCards(p).length);
  const b=yield* selectSeat(ctx,seat,eligible,'缔盟 · 选择另一名角色');
  const difference=Math.abs(ctx.p(a).hand.length-ctx.p(b).hand.length);
  p.turnMarks.dimeng=true;
  yield* discardFrom(ctx,seat,difference,'缔盟 · 支付两人手牌数之差');
  ctx.voice?.(seat,'dimeng');
  const cardsA=[...ctx.p(a).hand],cardsB=[...ctx.p(b).hand];
  for(const c of cardsA)ctx.remove(c,b);
  for(const c of cardsB)ctx.remove(c,a);
  ctx.gain(a,...cardsB);
  ctx.gain(b,...cardsA);
  ctx.log(ctx.name(a)+'和'+ctx.name(b)+'交换了手牌。');
  yield* ctx.flush();
}
function* luanwu(ctx,seat) {
  ctx.p(seat).marks.luanwu=true;
  ctx.voice?.(seat,'luanwu');
  ctx.log(ctx.name(seat)+'发动了限定技【乱武】。');
  for(const actor of ctx.order(seat).filter(i=>i!==seat)){
    if(!ctx.p(actor).alive)continue;
    const others=ctx.alive().filter(i=>i!==actor);
    const least=Math.min(...others.map(i=>ctx.distance(actor,i)));
    const targets=others.filter(i=>ctx.distance(actor,i)===least && playable(ctx,actor,{kind:'sha'},{target:i,noLimit:true}));
    const target=yield* selectSeat(ctx,actor,targets,'乱武 · 选最近的目标使用杀，或放弃并失去体力',true);
    const supplied=target===null?null:yield* respond(ctx,actor,'sha','乱武 · 使用一张杀',{source:seat,target,forUse:true});
    if(supplied)yield* useProvidedSlash(ctx,actor,target,supplied,{noLimit:true});
    else yield* ctx.loseHp(actor,1);
  }
}
export function* useSkill(ctx,seat,id) {
  if(id==='shenfen'||id==='wuqian'){yield* divineSkill(ctx,seat,id);return;}
  if(!activeSkills(ctx,seat).some(o=>o.value==='skill:'+id))throw new Error('当前不能发动该技能。');
  if(id==='luanwu'){yield* luanwu(ctx,seat);return;}
  if(id==='dimeng'){yield* dimeng(ctx,seat);return;}
  const [c]=yield* selectCards(ctx,seat,conversionCandidates(ctx,seat,id),1,id==='jiuchi'?'酒池 · 选黑桃牌':'断粮 · 选黑色基本牌或装备');
  if(id==='jiuchi'){yield* useCard(ctx,seat,transformed(c,'jiu'),{conversionSkill:id});return;}
  const target=yield* selectSeat(ctx,seat,legalSupplyTargets(ctx,seat,c),'断粮 · 选择目标');
  yield* useCard(ctx,seat,transformed(c,'bingliang'),{target,conversionSkill:id});
}

function* haoshiGift(ctx,seat) {
  const hand=ctx.p(seat).hand;
  const others=ctx.alive().filter(i=>i!==seat);
  if(hand.length<=5||!others.length)return;
  const least=Math.min(...others.map(i=>ctx.p(i).hand.length));
  const target=yield* selectSeat(ctx,seat,others.filter(i=>ctx.p(i).hand.length===least),'好施 · 选择手牌最少的角色');
  const cards=yield* selectCards(ctx,seat,hand,Math.floor(hand.length/2),'好施 · 选择交给对方的手牌');
  moveToHand(ctx,target,undefined,...cards);
  ctx.log(ctx.name(seat)+'发动好施，将'+cards.length+'张牌交给'+ctx.name(target)+'。');
  yield* ctx.flush();
}
function* yinghun(ctx,seat) {
  const p=ctx.p(seat),lost=p.maxHp-p.hp;
  if(lost<=0)return;
  const other=yield* selectSeat(ctx,seat,ctx.alive().filter(i=>i!==seat),'英魂 · 选择另一名角色',true);
  if(other===null)return;
  let moreDraw=true;
  if(lost>1)moreDraw=(yield* ctx.choose(seat,'英魂 · 令'+ctx.name(other)+'执行',[
    {value:'draw',label:'摸'+lost+'张，弃一张'},{value:'discard',label:'摸一张，弃'+lost+'张'},
  ]))==='draw';
  ctx.voice?.(seat,'yinghun');
  ctx.draw(other,moreDraw?lost:1);
  yield* discardFrom(ctx,other,moreDraw?1:lost,'英魂 · 选择弃置的牌');
}
function* zaiqi(ctx,seat,data) {
  const p=ctx.p(seat),lost=p.maxHp-p.hp;
  if(lost<=0||!(yield* optional(ctx,seat,'再起 · 改为展示牌堆顶'+lost+'张牌？')))return;
  data.skip=true;
  ctx.voice?.(seat,'zaiqi');
  const revealed=[];
  for(let i=0;i<lost;i++)revealed.push(ctx.takeTop());
  ctx.log(ctx.name(seat)+'发动再起，展示'+revealed.map(c=>ctx.label(c)).join('、')+'。');
  const hearts=revealed.filter(c=>c.suit==='heart');
  if(hearts.length)yield* ctx.recover(seat,hearts.length);
  for(const c of hearts)ctx.discard(c);
  ctx.gain(seat,...revealed.filter(c=>c.suit!=='heart'));
}
function* fangzhu(ctx,seat) {
  const p=ctx.p(seat);
  const target=yield* selectSeat(ctx,seat,ctx.alive().filter(i=>i!==seat),'放逐 · 选择摸牌并翻面的角色',true);
  if(target===null)return;
  ctx.voice?.(seat,'fangzhu');
  ctx.draw(target,Math.max(0,p.maxHp-p.hp));
  yield* ctx.turnOver(target);
}
function* xingshang(ctx,dead) {
  for(const owner of ctx.order(ctx.g.turn??dead)){
    if(owner===dead||!ctx.has(owner,'xingshang'))continue;
    const cards=allCards(ctx.p(dead));
    if(!cards.length)break;
    if(!(yield* optional(ctx,owner,'行殇 · 获得'+ctx.name(dead)+'的手牌和装备？')))continue;
    ctx.voice?.(owner,'xingshang');
    moveToHand(ctx,owner,undefined,...cards);
    ctx.log(ctx.name(owner)+'发动行殇，获得'+cards.length+'张牌。');
    yield* ctx.flush();
  }
}
function* lordReward(ctx,seat,id,kingdom) {
  if(ctx.kingdom(seat)!==kingdom)return;
  for(const lord of ctx.order(seat)){
    if(lord===seat||!ctx.has(lord,id))continue;
    if(id==='songwei'){
      if(yield* optional(ctx,seat,'颂威 · 令'+ctx.name(lord)+'摸一张牌？')){
        ctx.voice?.(lord,id);
        ctx.draw(lord,1);
      }
    }else if(yield* optional(ctx,seat,'暴虐 · 判定，若为黑桃则令'+ctx.name(lord)+'回复一点体力？')){
      ctx.voice?.(lord,id);
      const result=yield* judge(ctx,seat,'暴虐');
      if(result?.suit==='spade'&&ctx.p(lord).alive)yield* ctx.recover(lord,1);
    }
  }
}
function* juxiang(ctx,seat,data) {
  if(data.card?.kind!=='nanman')return;
  const ids=new Set((data.discardedMaterials || []).map(c=>c.id));
  for(const owner of ctx.order(seat)){
    if(owner===seat||!ctx.has(owner,'juxiang'))continue;
    const cards=ctx.g.discard.filter(c=>ids.has(c.id));
    if(!cards.length)break;
    ctx.voice?.(owner,'juxiang');
    moveToHand(ctx,owner,undefined,...cards);
    ctx.log(ctx.name(owner)+'以巨象获得已经结算的南蛮入侵。');
    yield* ctx.flush();
  }
}
function* lieren(ctx,seat,data) {
  const victim=data.target;
  if(data.chain||data.card?.kind!=='sha'||victim==null||seat===victim||!ctx.p(victim).alive||
    !ctx.p(seat).hand.length||!ctx.p(victim).hand.length||ctx.canPindian?.(seat,victim)===false)return;
  if(!(yield* optional(ctx,seat,'烈刃 · 是否与'+ctx.name(victim)+'拼点？')))return;
  ctx.voice?.(seat,'lieren');
  const result=yield* ctx.pindian(seat,victim,'烈刃');
  if(result.won&&ctx.p(seat).alive&&ctx.p(victim).alive)yield* gainZoneCard(ctx,seat,victim);
}
function* benghuai(ctx,seat) {
  const p=ctx.p(seat);
  if(!ctx.alive().some(i=>ctx.p(i).hp<p.hp))return;
  const chosen=yield* ctx.choose(seat,'崩坏 · 选择一项',[
    {value:'hp',label:'失去一点体力'},{value:'max',label:'减少一点体力上限'},
  ]);
  ctx.voice?.(seat,'benghuai');
  if(chosen==='hp')yield* ctx.loseHp(seat,1);
  else yield* ctx.loseMaxHp(seat,1);
}
export function* heroHook(ctx,event,seat,data={}) {
  if(event==='beforeDeathCleanup'){yield* xingshang(ctx,seat);return;}
  if(event==='cardFinished'){yield* juxiang(ctx,seat,data);return;}
  if(event==='targetsSpecified' && data.card?.kind==='nanman' && !ctx.has(seat,'huoshou')){
    const owner=ctx.order(seat).find(i=>ctx.has(i,'huoshou'));
    if(owner!==undefined){
      data.damageSource=owner;
      ctx.voice?.(owner,'huoshou');
    }
  }
  if(!ctx.p(seat)?.alive)return;
  yield* divineHook(ctx,event,seat,data);
  const p=ctx.p(seat);
  switch(event){
    case 'preparePhase':
      if(ctx.has(seat,'yinghun'))yield* yinghun(ctx,seat);
      break;
    case 'drawPhase':
      if(ctx.has(seat,'zaiqi'))yield* zaiqi(ctx,seat,data);
      if(!data.skip && ctx.has(seat,'haoshi') && (yield* optional(ctx,seat,'好施 · 多摸两张牌？'))){
        ctx.voice?.(seat,'haoshi');
        data.count+=2;
        p.turnMarks.haoshi=true;
      }
      break;
    case 'afterDrawPhase':
      if(p.turnMarks.haoshi){
        delete p.turnMarks.haoshi;
        yield* haoshiGift(ctx,seat);
      }
      break;
    case 'skippedDraw':
      for(const owner of ctx.order(seat))if(owner!==seat&&ctx.has(owner,'jiezi')){
        ctx.voice?.(owner,'jiezi');
        ctx.draw(owner,1);
        ctx.log(ctx.name(owner)+'发动截辎，摸一张牌。');
      }
      break;
    case 'afterJudge':
      if(black(data.card))yield* lordReward(ctx,seat,'songwei','魏');
      break;
    case 'afterDealDamage':
      if(ctx.has(seat,'lieren'))yield* lieren(ctx,seat,data);
      yield* lordReward(ctx,seat,'baonue','群');
      break;
    case 'afterDamage':
      if(ctx.has(seat,'fangzhu'))yield* fangzhu(ctx,seat);
      break;
    case 'playPhase':
      delete p.turnMarks.dimeng;
      break;
    case 'endPhase':
      if(ctx.has(seat,'benghuai'))yield* benghuai(ctx,seat);
      break;
  }
}
import { randomInt as divineRandomInt } from 'node:crypto';
import { cardInfo as divineCardInfo, damage as divineDamage } from './cards.mjs';

export const divineHeroes = {
  神曹操: {
    hp: 3, kingdom: '神', gender: 'male',
    skills: {
      guixin: '归心：每受到一点伤害，可优先从指定的区域随机获得每名其他角色各一张牌，然后翻面。',
      feiying: '飞影：锁定技。其他角色计算到你的距离时加一。',
    },
  },
  神吕布: {
    hp: 5, kingdom: '神', gender: 'male',
    skills: {
      kuangbao: '狂暴：锁定技。游戏开始时获得两枚暴怒。每造成或受到一点伤害，获得一枚暴怒。',
      wumou: '无谋：锁定技。使用普通锦囊时，须移去一枚暴怒或失去一点体力。',
      wuqian: '无前：出牌阶段，移去两枚暴怒并选一名其他角色。本阶段你获得无双，该角色的防具失效。',
      shenfen: '神愤：出牌阶段限一次，移去六枚暴怒。对每名其他角色造成一点伤害，再令他们依次弃置全部装备，再依次弃置四张手牌，然后翻面。',
    },
  },
};

function divineEnrage(ctx, seat, amount) {
  const marks = ctx.p(seat).marks;
  marks.kuangbao = (marks.kuangbao || 0) + amount;
  ctx.voice?.(seat,'kuangbao');
  ctx.log(ctx.name(seat) + '获得' + amount + '枚暴怒，现有' + marks.kuangbao + '枚。');
}

function* divineGuixin(ctx, seat, points) {
  const owner = ctx.p(seat);
  for (let i = 0; i < points && owner.alive && owner.hp > 0; i++) {
    const priority = yield* ctx.choose(seat, '归心 · 选择本次取牌优先区域，缺少时随机取其他区域的一张', [
      { value: 'hand', label: '优先手牌' }, { value: 'equip', label: '优先装备' },
      { value: 'judges', label: '优先判定牌' }, { value: 'pass', label: '放弃本次' },
    ]);
    if (priority === 'pass') continue;
    ctx.voice?.(seat,'guixin');
    for (const other of ctx.order(ctx.g.turn ?? seat)) {
      const target = ctx.p(other);
      if (other === seat || !target.alive) continue;
      const pool = target[priority].length ? target[priority] : [...target.hand, ...target.equip, ...target.judges];
      if (!pool.length) continue;
      const card = pool[randomInt(pool.length)];
      const area = target.hand.includes(card) ? '手牌区' : target.equip.includes(card) ? '装备区' : '判定区';
      ctx.remove(card,seat);
      ctx.gain(seat,card);
      ctx.log(ctx.name(seat) + '发动归心，从' + ctx.name(other) + '的' + area + '获得一张牌。');
      yield* ctx.flush();
    }
    if (owner.alive) yield* ctx.turnOver(seat);
  }
}

function* divineWumou(ctx, seat) {
  const p = ctx.p(seat);
  const option = p.marks.kuangbao > 0
    ? yield* ctx.choose(seat, '无谋 · 支付使用普通锦囊的代价', [
      { value: 'rage', label: '移去一枚暴怒' }, { value: 'hp', label: '失去一点体力' },
    ])
    : 'hp';
  ctx.voice?.(seat,'wumou');
  if (option === 'rage') {
    p.marks.kuangbao--;
    ctx.log(ctx.name(seat) + '因无谋移去一枚暴怒。');
    return;
  }
  ctx.log(ctx.name(seat) + '因无谋须失去一点体力。');
  yield* ctx.loseHp(seat, 1);
}

function* divineDiscardFour(ctx, seat) {
  const { hand } = ctx.p(seat);
  let chosen;
  if (hand.length <= 4) {
    chosen = [...hand];
  } else {
    chosen = [];
    while (chosen.length < 4) {
      const remaining = hand.filter(card => !chosen.includes(card));
      const id = yield* ctx.choose(seat, '神愤 · 选择第' + (chosen.length + 1) + '张要弃置的手牌', remaining.map(card => ({
        value: card.id, label: ctx.label(card), card: card.id,
      })));
      chosen.push(remaining.find(card => card.id === id));
    }
  }
  for (const card of chosen) ctx.discard(card);
  if (chosen.length) ctx.log(ctx.name(seat) + '因神愤弃置' + chosen.length + '张手牌。');
  yield* ctx.flush();
}

export function divineActions(ctx, seat) {
  const p = ctx.p(seat);
  if (!p.alive || !ctx.g.inPlay || ctx.g.turn !== seat) return [];
  const options = [];
  if (ctx.has(seat, 'wuqian') && p.marks.kuangbao >= 2 && ctx.alive().some(other => other !== seat)) {
    options.push({ value: 'skill:wuqian', label: '无前' });
  }
  if (ctx.has(seat, 'shenfen') && p.marks.kuangbao >= 6 && !p.turnMarks.shenfen) {
    options.push({ value: 'skill:shenfen', label: '神愤' });
  }
  return options;
}

export function* divineSkill(ctx, seat, id) {
  if (!divineActions(ctx, seat).some(option => option.value === 'skill:' + id)) throw new Error('当前不能发动该技能。');
  const p = ctx.p(seat);
  const others = ctx.order(seat).filter(other => other !== seat);
  if (id === 'wuqian') {
    const choices = others.map(target => ({ value: String(target), target, label: ctx.name(target) }));
    const chosen = choices.length === 1 ? choices[0].value : yield* ctx.choose(seat, '无前 · 选择防具失效的角色', choices);
    const target = Number(chosen);
    p.marks.kuangbao -= 2;
    ctx.voice?.(seat,'wuqian');
    p.turnMarks.wuqianTargets ??= [];
    if (!p.turnMarks.wuqianTargets.includes(target)) p.turnMarks.wuqianTargets.push(target);
    ctx.log(ctx.name(seat) + '发动无前，本阶段获得无双，' + ctx.name(target) + '的防具失效。');
    return;
  }
  p.marks.kuangbao -= 6;
  p.turnMarks.shenfen = true;
  ctx.voice?.(seat,'shenfen');
  ctx.log(ctx.name(seat) + '发动神愤。');
  for (const target of others) {
    if (ctx.p(target).alive) yield* damage(ctx, p.alive ? seat : null, target, 1);
  }
  for (const target of others) {
    const victim = ctx.p(target);
    if (!victim.alive) continue;
    const equipment = [...victim.equip];
    for (const card of equipment) ctx.discard(card,target);
    if (equipment.length) ctx.log(ctx.name(target) + '因神愤弃置所有装备。');
    yield* ctx.flush();
  }
  for (const target of others) {
    if (ctx.p(target).alive) yield* divineDiscardFour(ctx, target);
  }
  if (p.alive) yield* ctx.turnOver(seat);
}

export function* divineHook(ctx, event, seat, data = {}) {
  const p = ctx.p(seat);
  if (!p.alive) return;
  if (event === 'gameStart' && ctx.has(seat, 'kuangbao')) {
    divineEnrage(ctx, seat, 2);
  } else if ((event === 'afterDamage' || event === 'afterDealDamage') && ctx.has(seat, 'kuangbao')) {
    divineEnrage(ctx, seat, data.amount);
  }
  if (event === 'afterDamage' && ctx.has(seat, 'guixin')) {
    yield* divineGuixin(ctx, seat, data.amount);
  } else if (event === 'useCard' && ctx.has(seat, 'wumou') && cardInfo[data.card?.kind]?.type === 'trick') {
    yield* divineWumou(ctx, seat);
  } else if (event === 'playPhase') {
    delete p.turnMarks.shenfen;
    delete p.turnMarks.wuqianTargets;
  }
}
export const heroes=Object.fromEntries(Object.entries({...ordinaryHeroes,...divineHeroes}).map(([name,entry])=>[
  name,{...entry,source:'https://wiki.biligame.com/sgs/'+name+'#经典版本'},
]));
