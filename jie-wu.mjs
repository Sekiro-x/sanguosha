import {cardInfo, isRed, playable, useCard} from './cards.mjs';

// 十周年 BWIKI 对应“界限突破版本”。共用的技能沿用原技能标识。
export const variants = {
  孙权:{skills:{
    jiezhiheng:'制衡：出牌阶段限一次，可弃置至少一张牌并摸等量的牌。若以此法弃置了所有手牌，多摸一张。',
    jiejiuyuan:'救援：主公技。其他吴势力角色对自己使用桃时，若其体力值大于你，其可以改为对你使用，然后其摸一张牌。',
  }},
  甘宁:{skills:{
    qixi:'奇袭：可将一张黑色牌当过河拆桥使用。',
    fenwei:'奋威：限定技。一张锦囊牌指定至少两名目标后，可令其对其中任意名目标无效。',
  }},
  吕蒙:{skills:{
    keji:'克己：若本回合出牌阶段未使用或打出杀，可跳过弃牌阶段。',
    qinxue:'勤学：觉醒技。准备阶段，若手牌数比体力值至少多三，减一点体力上限并获得攻心。七人及以上游戏只须多两张。',
  }},
  黄盖:{skills:{
    jiekurou:'苦肉：出牌阶段限一次，可弃一张牌并失去一点体力。',
    zhajiang:'诈降：锁定技。每失去一点体力，摸三张牌。若此时是你的出牌阶段，本阶段使用杀的次数上限加一，使用红色杀无距离限制且不能用闪响应。',
  }},
  周瑜:{skills:{
    hunziYingzi:'英姿：锁定技。摸牌阶段多摸一张牌，手牌上限等于体力上限。',
    jiefanjian:'反间：出牌阶段限一次，可展示一张手牌并交给另一名角色。其选择展示全部手牌并弃置与该牌同花色的所有牌，或失去一点体力。',
  }},
  大乔:{skills:{
    jieguose:'国色：出牌阶段限一次，选一张方块牌和另一名角色。若其判定区有乐不思蜀，弃置方块牌及该乐不思蜀，否则将方块牌当乐不思蜀对其使用。然后摸一张牌。',
    liuli:'流离：成为其他角色使用杀的目标时，可弃置一张牌，将杀转移给攻击范围内另一名其他角色。',
  }},
  陆逊:{skills:{
    jieqianxun:'谦逊：一张延时锦囊或其他角色的普通锦囊对你生效时，若你是唯一目标，可将所有手牌置于武将牌上，当前回合结束时收回。',
    jielianying:'连营：失去最后的手牌后，可令至多X名角色各摸一张牌。X为此次失去的手牌数。',
  }},
  孙尚香:{skills:{
    jiejieyin:'结姻：出牌阶段限一次，可选择一名男性角色，弃置一张手牌或将一张装备置入其装备区。你们之中体力较高者摸一张，较低者回复一点体力。',
    xiaoji:'枭姬：每当失去装备区的一张牌后，可摸两张牌。',
  }},
};

const pass = {value:'pass',label:'放弃'};
const yes = {value:'yes',label:'发动'};
const personal = p => [...p.hand,...p.equip];
const other = (ctx,seat) => ctx.alive().filter(i=>i!==seat);
const seatOption = (ctx,i) => ({value:String(i),label:ctx.name(i),target:i});
const cardOption = (ctx,c) => ({value:c.id,label:ctx.label(c),card:c.id});
const face = (ctx,seat,c) => ctx.cardFace(seat,c,ctx.p(seat).equip.includes(c)?'equip':'hand');
const activeIDs = ['jiezhiheng','jiekurou','jiefanjian','jieguose','jiejieyin'];
const skillLabels = Object.fromEntries(Object.values(variants).flatMap(h=>Object.entries(h.skills).map(([key,s])=>[key,s.split('：')[0]])));

function* chooseSeats(ctx,seat,candidates,max,prompt) {
  const chosen=[];
  while (chosen.length<max && chosen.length<candidates.length) {
    const left=candidates.filter(i=>!chosen.includes(i)).map(i=>seatOption(ctx,i));
    const pick=yield* ctx.choose(seat,prompt,[...left,{value:'pass',label:chosen.length?'完成选择':'放弃'}]);
    if(pick==='pass')break;
    chosen.push(Number(pick));
  }
  return chosen;
}
function* pickSeat(ctx,seat,candidates,prompt) {
  if(candidates.length===1)return candidates[0];
  return Number(yield* ctx.choose(seat,prompt,candidates.map(i=>seatOption(ctx,i))));
}
function* pickCard(ctx,seat,cards,prompt) {
  if(cards.length===1)return cards[0];
  const answer=yield* ctx.choose(seat,prompt,cards.map(c=>cardOption(ctx,c)));
  return cards.find(c=>c.id===answer);
}
function delayCard(c) {return {...c,kind:'lebu',originalKind:c.kind,originalNature:c.nature,nature:undefined};}
function guoseTargets(ctx,seat,c) {
  const p=ctx.p(seat),stored=p.stored.includes(c);
  return other(ctx,seat).filter(i=>{
    if(ctx.p(i).judges.some(d=>d.kind==='lebu'))return !stored;
    return playable(ctx,seat,delayCard(c),{target:i});
  });
}
function guoseMaterials(ctx,seat) {
  const p=ctx.p(seat);
  return [...personal(p),...p.stored].filter(c=>face(ctx,seat,c).suit==='diamond'&&guoseTargets(ctx,seat,c).length);
}
function jieyinCosts(ctx,seat,target) {
  const p=ctx.p(seat),options=p.hand.map(c=>({...cardOption(ctx,c),value:'discard:'+c.id,label:'弃置手牌 · '+ctx.label(c)}));
  for(const c of personal(p)){
    const slot=cardInfo(face(ctx,seat,c).kind)?.slot;
    if(slot && (ctx.canEquip?.(target,c) ?? true) && !ctx.p(target).equip.some(eq=>cardInfo(eq.kind)?.slot===slot)){
      options.push({...cardOption(ctx,c),value:'equip:'+c.id,label:'置入装备区 · '+ctx.label(c)});
    }
  }
  return options;
}
const malePartners=(ctx,seat)=>ctx.alive().filter(i=>ctx.gender(i)==='male'&&jieyinCosts(ctx,seat,i).length);

export function activeSkills(ctx,seat) {
  const p=ctx.p(seat);
  if(!p.alive||!ctx.g.inPlay||ctx.g.turn!==seat)return [];
  return activeIDs.filter(id=>{
    if(!ctx.has(seat,id)||p.turnMarks[id])return false;
    if(id==='jiefanjian')return p.hand.length&&other(ctx,seat).length;
    if(id==='jieguose')return guoseMaterials(ctx,seat).length;
    if(id==='jiejieyin')return malePartners(ctx,seat).length;
    return personal(p).length;
  }).map(id=>({value:'skill:'+id,label:skillLabels[id]}));
}
function* zhiheng(ctx,seat) {
  const p=ctx.p(seat),cards=personal(p),chosen=[];
  while(chosen.length<cards.length) {
    const options=cards.filter(c=>!chosen.includes(c)).map(c=>cardOption(ctx,c));
    if(chosen.length)options.push({value:'done',label:'完成弃牌'});
    const id=yield* ctx.choose(seat,'制衡 · 选择弃置的牌',options);
    if(id==='done')break;
    chosen.push(cards.find(c=>c.id===id));
  }
  const emptied=p.hand.length>0&&p.hand.every(c=>chosen.includes(c));
  for(const c of chosen)ctx.discard(c);
  yield* ctx.flush();
  if(p.alive)ctx.draw(seat,chosen.length+Number(emptied));
}
function* fanjian(ctx,seat) {
  const owner=ctx.p(seat);
  const c=yield* pickCard(ctx,seat,owner.hand,'反间 · 展示并交出一张手牌');
  const target=yield* pickSeat(ctx,seat,other(ctx,seat),'反间 · 交给谁？');
  const suit=face(ctx,seat,c).suit;
  ctx.log(ctx.name(seat)+'展示'+ctx.label(face(ctx,seat,c))+'，交给'+ctx.name(target)+'。');
  ctx.remove(c);
  ctx.gain(target,c);
  yield* ctx.flush();
  const p=ctx.p(target);
  if(!p.alive)return;
  const answer=yield* ctx.choose(target,'反间 · 选择一项',[
    {value:'show',label:'展示所有手牌并弃置同花色的牌'},{value:'hp',label:'失去一点体力'},
  ]);
  if(answer==='hp'){yield* ctx.loseHp(target,1);return;}
  ctx.log(ctx.name(target)+'展示'+(p.hand.map(c=>ctx.label(face(ctx,target,c))).join('、')||'空手牌')+'。');
  for(const c of personal(p).filter(c=>face(ctx,target,c).suit===suit))ctx.discard(c);
  yield* ctx.flush();
}
function* guose(ctx,seat) {
  const c=yield* pickCard(ctx,seat,guoseMaterials(ctx,seat),'国色 · 选择方块牌');
  const target=yield* pickSeat(ctx,seat,guoseTargets(ctx,seat,c),'国色 · 选择其他角色');
  const delay=ctx.p(target).judges.find(c=>c.kind==='lebu');
  if(delay){
    ctx.discard(c);
    ctx.discard(delay,seat);
    yield* ctx.flush();
  } else {
    yield* useCard(ctx,seat,delayCard(c),{target});
  }
  if(ctx.p(seat).alive)ctx.draw(seat,1);
}
function* jieyin(ctx,seat) {
  const p=ctx.p(seat),target=yield* pickSeat(ctx,seat,malePartners(ctx,seat),'结姻 · 选择男性角色');
  const options=jieyinCosts(ctx,seat,target);
  const choice=options.length===1?options[0].value:yield* ctx.choose(seat,'结姻 · 弃手牌或为对方置入装备',options);
  const selected=options.find(o=>o.value===choice);
  const card=personal(p).find(c=>c.id===selected.card);
  if(choice.startsWith('discard:'))ctx.discard(card);
  else{
    ctx.remove(card);
    ctx.p(target).equip.push(ctx.printed(card));
    ctx.log(ctx.name(seat)+'将'+ctx.label(card)+'置入'+ctx.name(target)+'的装备区。');
  }
  yield* ctx.flush();
  const partner=ctx.p(target);
  if(!p.alive||!partner.alive||p.hp===partner.hp)return;
  const [higher,lower]=p.hp>partner.hp?[seat,target]:[target,seat];
  ctx.draw(higher,1);
  yield* ctx.recover(lower,1);
}
export function* useSkill(ctx,seat,id) {
  if(!activeSkills(ctx,seat).some(o=>o.value==='skill:'+id))throw new Error('当前不能发动该技能。');
  ctx.voice?.(seat,id);
  ctx.p(seat).turnMarks[id]=true;
  ctx.log(ctx.name(seat)+'发动了'+skillLabels[id]+'。');
  if(id==='jiezhiheng')yield* zhiheng(ctx,seat);
  if(id==='jiefanjian')yield* fanjian(ctx,seat);
  if(id==='jieguose')yield* guose(ctx,seat);
  if(id==='jiejieyin')yield* jieyin(ctx,seat);
  if(id==='jiekurou'){
    const card=yield* pickCard(ctx,seat,personal(ctx.p(seat)),'苦肉 · 选择要弃置的牌');
    ctx.discard(card);
    yield* ctx.flush();
    yield* ctx.loseHp(seat,1);
  }
}
export function ignoreSlashRange(ctx,seat,target,card) {
  return ctx.g.turn===seat && ctx.g.inPlay && ctx.p(seat).turnMarks.zhajiang>0 && card?.kind==='sha' && isRed(card);
}
function* fenwei(ctx,source,data) {
  if(data.targets.length<2 || !['trick','delay'].includes(cardInfo(data.card.kind)?.type))return;
  const ignored=data.ineffectiveTargets;
  for(const holder of ctx.order(ctx.g.turn??source)) {
    const p=ctx.p(holder);
    if(!ctx.has(holder,'fenwei')||p.marks.fenwei)continue;
    const candidates=data.targets.filter(i=>!ignored.includes(i)&&ctx.p(i).alive);
    const targets=yield* chooseSeats(ctx,holder,candidates,candidates.length,'奋威 · 选本次锦囊对哪些目标无效');
    if(!targets.length)continue;
    ctx.voice?.(holder,'奋威');
    p.marks.fenwei=true;
    ignored.push(...targets);
    ctx.log(ctx.name(holder)+'发动奋威，锦囊对'+targets.map(ctx.name).join('、')+'无效。');
  }
}
function* jiuyuan(ctx,seat,data) {
  if(data.card.kind!=='tao'||data.targets[0]!==seat||ctx.kingdom(seat)!=='吴')return;
  for(const lord of ctx.order(seat)) {
    if(lord===seat||!ctx.has(lord,'jiejiuyuan')||ctx.p(seat).hp<=ctx.p(lord).hp)continue;
    const choice=yield* ctx.choose(seat,'救援 · 将桃的目标改为'+ctx.name(lord)+'并摸一张牌？',[yes,pass]);
    if(choice==='yes'){
      ctx.voice?.(lord,'救援');
      data.targets[0]=lord;
      ctx.draw(seat,1);
      ctx.log(ctx.name(seat)+'响应救援，将桃的目标改为'+ctx.name(lord)+'。');
      break;
    }
  }
}
function* qinxue(ctx,seat) {
  const p=ctx.p(seat),need=ctx.g.players.length>=7?2:3;
  if(p.marks.qinxue || p.hand.length-p.hp<need)return;
  ctx.voice?.(seat,'勤学');
  p.marks.qinxue=true;
  yield* ctx.loseMaxHp(seat,1);
  if(!p.alive)return;
  p.extraSkills??=[];
  if(!p.extraSkills.includes('gongxin'))p.extraSkills.push('gongxin');
  if(p.disabledSkills)p.disabledSkills=p.disabledSkills.filter(id=>id!=='gongxin');
  ctx.log(ctx.name(seat)+'发动勤学，获得攻心。');
}
function* qianxun(ctx,seat,data) {
  const p=ctx.p(seat);
  if(data.targets.length!==1||data.targets[0]!==seat||!p.hand.length)return;
  const type=cardInfo(data.card.kind)?.type;
  if(type!=='delay' && (type!=='trick'||data.source===seat))return;
  if((yield* ctx.choose(seat,'谦逊 · 暂存全部手牌至本回合结束？',[yes,pass]))!=='yes')return;
  ctx.voice?.(seat,'谦逊');
  const held=p.piles.qianxun??=[];
  const cards=[...p.hand];
  if(ctx.toPile) ctx.toPile(seat,held,cards);
  else for(const c of cards){ctx.remove(c);held.push(c);}
  ctx.log(ctx.name(seat)+'发动谦逊，将全部手牌暂存于武将牌上。');
  yield* ctx.flush();
}
export function* heroHook(ctx,event,seat,data={}) {
  const p=ctx.p(seat);
  if(event==='turnEnd'){
    for(const owner of ctx.order(seat)){
      const held=ctx.p(owner).piles?.qianxun;
      if(!held?.length)continue;
      if(ctx.toPile){
        const cards=[...held];
        for(const c of cards)ctx.remove(c);
        ctx.gain(owner,...cards);
      } else ctx.gain(owner,...held.splice(0));
      ctx.log(ctx.name(owner)+'收回谦逊暂存的牌。');
    }
  }
  if(event==='targetsSpecified')yield* fenwei(ctx,seat,data);
  if(!p?.alive)return;
  if(event==='playPhase'){
    for(const id of activeIDs)delete p.turnMarks[id];
    delete p.turnMarks.zhajiang;
  }
  if(event==='preparePhase'&&ctx.has(seat,'qinxue'))yield* qinxue(ctx,seat);
  if(event==='targetsSpecified')yield* jiuyuan(ctx,seat,data);
  if(event==='trickEffective'&&ctx.has(seat,'jieqianxun'))yield* qianxun(ctx,seat,data);
  if(event==='lostHand'&&ctx.has(seat,'jielianying')){
    const targets=yield* chooseSeats(ctx,seat,ctx.alive(),data.count,'连营 · 选择摸牌的角色');
    if (targets.length) ctx.voice?.(seat,'连营');
    for(const target of ctx.order(ctx.g.turn??seat).filter(i=>targets.includes(i)))ctx.draw(target,1);
  }
  if(event==='hpLost'&&ctx.has(seat,'zhajiang')){
    ctx.voice?.(seat,'诈降');
    for(let i=0;i<data.amount&&p.alive;i++){
      ctx.draw(seat,3);
      if(ctx.g.turn===seat&&ctx.g.inPlay)p.turnMarks.zhajiang=(p.turnMarks.zhajiang||0)+1;
      ctx.log(ctx.name(seat)+'发动诈降，摸三张牌。');
      yield* ctx.flush();
    }
  }
  if(event==='slashTarget'&&ignoreSlashRange(ctx,seat,data.target,data.card))data.unavoidable=true;
}
