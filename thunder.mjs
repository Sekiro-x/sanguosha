import {randomInt} from 'node:crypto';
import {cardInfo, useCard} from './cards.mjs';

const hero=(hp,kingdom,gender,skills)=>({hp,kingdom,gender,skills});
export const heroes={
  郝昭:hero(4,'魏','male',{zhengu:'镇骨：结束阶段，可选择一名其他角色。你的回合结束时和其下个回合结束时，其将手牌摸至（至多五张）或弃置至与你手牌数相同。'}),
  毌丘俭:hero(4,'魏','male',{zhengrong:'征荣：对一名手牌数大于你的其他角色造成伤害后，可将其一张手牌或装备置于你的武将牌上，称为“荣”。',hongju:'鸿举：觉醒技。准备阶段，若有至少三张荣且有角色已死亡，可用任意张手牌交换等量的荣，然后减一点体力上限并获得清侧。'}),
  陈到:hero(4,'蜀','male',{wanglie:'往烈：出牌阶段使用的前两张牌无距离限制。出牌阶段使用一张牌时，可令此牌不能被响应，然后本阶段不能再对其他角色使用牌。'}),
  诸葛瞻:hero(3,'蜀','male',{zuilun:'罪论：结束阶段，可观看牌堆顶三张牌。你本回合造成过伤害、未弃置过牌、当前手牌数为全场最少，每满足一项获得其中一张，再以任意顺序将其余牌放回牌堆顶。若均不满足，你与一名其他角色各失去一点体力。',fuyin:'父荫：锁定技。每回合第一次成为杀或决斗的目标后，若你的手牌数不大于使用者，此牌对你无效。'}),
  陆抗:hero(4,'吴','male',{qianjie:'谦节：锁定技。你不能被横置，不能成为延时锦囊或其他角色拼点的目标。',jueyan:'决堰：出牌阶段限一次，可废除一种装备栏。武器栏令本阶段使用杀次数上限加三。防具栏令你摸三张牌且本回合手牌上限加三。坐骑栏令本回合使用牌无距离限制。宝物栏令你获得集智直到回合结束。',poshi:'破势：觉醒技。准备阶段，若你的装备栏均已废除或体力值为一，你减一点体力上限，手牌摸至体力上限，然后失去决堰，获得怀柔。'}),
  周妃:hero(3,'吴','female',{liangyin:'良姻：当有牌移出游戏时，可令一名手牌数大于你的其他角色摸一张牌。当有牌从游戏外加入任意角色手牌时，可令一名手牌数小于你的其他角色弃置一张牌。',kongsheng:'箜声：准备阶段，可将任意张手牌或装备置于你的武将牌上。本回合结束阶段，使用其中的装备牌并获得其余牌。'}),
  袁术:hero(4,'群','male',{yongsi:'庸肆：锁定技。摸牌阶段改为摸存活势力数张牌。出牌阶段结束时，若本阶段未造成伤害则将手牌摸至体力值；若造成超过一点伤害，本回合手牌上限改为已损失的体力值。',weidi:'伪帝：主公技。可将你于弃牌阶段内弃置的牌分配给任意名其他群势力角色，每名一张。'}),
  张绣:hero(4,'群','male',{xiongluan:'雄乱：限定技。出牌阶段，可废除自己的判定区及全部装备栏并选择一名其他角色。本回合你对其使用牌无距离和次数限制，其不能使用或打出手牌。',congjian:'从谏：成为目标数大于一的普通锦囊牌的目标时，可交给一名其他目标角色一张牌。若给出装备牌，你摸两张牌，否则摸一张。'}),
};
export const extraSkillTexts={
  qingce:'清侧：出牌阶段，可移去一张荣，弃置场上的一张装备牌或判定牌。',
  huairou:'怀柔：出牌阶段，可重铸一张装备牌。',
};
const allSlots=['weapon','armor','offhorse','defhorse','treasure'];
const slotNames={weapon:'武器',armor:'防具',offhorse:'进攻坐骑',defhorse:'防御坐骑',treasure:'宝物'};
const slotGroups={weapon:['weapon'],armor:['armor'],horses:['offhorse','defhorse'],treasure:['treasure']};
const pass={value:'pass',label:'放弃'}, yes={value:'yes',label:'发动'};
const own=p=>[...p.hand,...p.equip];
const others=(ctx,seat)=>ctx.alive().filter(i=>i!==seat);
const equip=c=>cardInfo[c.kind]?.type==='equip';
const choice=(ctx,c)=>({value:c.id,card:c.id,label:ctx.label(c)});
const optionSeat=(ctx,i)=>({value:String(i),target:i,label:ctx.name(i)});
const pile=(p,id)=>p.piles?.[id] || [];
const skillName=id=>extraSkillTexts[id]?.split('：')[0] || Object.values(heroes).find(p=>p.skills[id])?.skills[id]?.split('：')[0];
function* ask(ctx,seat,prompt){return (yield* ctx.choose(seat,prompt,[yes,pass]))==='yes';}
function* person(ctx,seat,targets,prompt,optional=false){
  if(!targets.length)return null;
  if(!optional&&targets.length===1)return targets[0];
  const pick=yield* ctx.choose(seat,prompt,[...targets.map(i=>optionSeat(ctx,i)),...(optional?[pass]:[])]);
  return pick==='pass'?null:Number(pick);
}
function* chooseCards(ctx,seat,cards,min,max,prompt){
  const chosen=[];
  const limit=Math.min(cards.length,max);
  while(chosen.length<limit){
    const rest=cards.filter(c=>!chosen.includes(c));
    if(rest.length===1&&chosen.length<min){chosen.push(rest[0]);break;}
    const opts=rest.map(c=>choice(ctx,c));
    if(chosen.length>=min)opts.push({value:'done',label:chosen.length?'完成选择':'放弃'});
    const value=yield* ctx.choose(seat,prompt+'（已选'+chosen.length+'张）',opts);
    if(value==='done')break;
    chosen.push(rest.find(c=>c.id===value));
  }
  return chosen;
}
function* one(ctx,seat,cards,prompt){return (yield* chooseCards(ctx,seat,cards,1,1,prompt))[0];}
function grant(p,id){
  if(!(p.extraSkills ||= []).includes(id))p.extraSkills.push(id);
}
function equalize(ctx,seat,n){if(ctx.p(seat).hand.length<n)ctx.draw(seat,n-ctx.p(seat).hand.length);}
function* dismiss(ctx,seat,count,prompt,handOnly=false){
  const p=ctx.p(seat);
  const cards=handOnly ? p.hand : own(p);
  const selected=count>=cards.length ? [...cards] : yield* chooseCards(ctx,seat,cards,count,count,prompt);
  for(const c of selected)ctx.discard(c);
  yield* ctx.flush();
}
function* zhenguEnd(ctx,ended){
  const list=ctx.g.thunderZhengu || [];
  for(const pending of [...list]){
    const {from,to}=pending;
    if(!ctx.p(from).alive||!ctx.p(to).alive){list.splice(list.indexOf(pending),1);continue;}
    if(pending.initial ? ended!==from : ended!==to)continue;
    if(pending.initial)pending.initial=false;
    else list.splice(list.indexOf(pending),1);
    const want=ctx.p(from).hand.length,has=ctx.p(to).hand.length;
    if(has>want)yield* dismiss(ctx,to,has-want,'镇骨 · 弃置手牌',true);
    else if(has<Math.min(want,5))ctx.draw(to,Math.min(want,5)-has);
    yield* ctx.flush();
  }
}
function publicBoard(ctx,seat){
  return ctx.alive().flatMap(i=>[...ctx.p(i).equip,...ctx.p(i).judges].filter(c=>ctx.canDiscard(seat,i,c)).map(c=>({i,c})));
}
function* zhengrong(ctx,seat,target){
  const other=ctx.p(target);
  if(target===seat||!other.alive||other.hand.length<=ctx.p(seat).hand.length)return;
  const options=other.equip.map(c=>choice(ctx,c));
  options.push({value:'hand',label:'随机一张手牌'},pass);
  const pick=yield* ctx.choose(seat,'征荣 · 将'+ctx.name(target)+'的一张牌置为荣',options);
  if(pick==='pass')return;
  const c=pick==='hand'?other.hand[randomInt(other.hand.length)]:other.equip.find(c=>c.id===pick);
  ctx.voice(seat,'zhengrong');
  ctx.toPile(seat,'rong',[c],seat);
  yield* ctx.flush();
}
function* hongju(ctx,seat){
  const p=ctx.p(seat),rong=pile(p,'rong');
  if(p.marks.hongju||rong.length<3||!ctx.g.players.some(o=>!o.alive))return;
  p.marks.hongju=true;ctx.voice(seat,'hongju');
  const offer=yield* chooseCards(ctx,seat,p.hand,0,Math.min(rong.length,p.hand.length),'鸿举 · 选择要与荣交换的手牌');
  if(offer.length){
    const take=yield* chooseCards(ctx,seat,rong,offer.length,offer.length,'鸿举 · 选择要获得的荣');
    for(const c of take)ctx.remove(c);
    ctx.gain(seat,...take);
    ctx.toPile(seat,'rong',offer);
    yield* ctx.flush();
  }
  yield* ctx.loseMaxHp(seat,1);if(p.alive)grant(p,'qingce');
}
function* zuilun(ctx,seat){
  const p=ctx.p(seat);
  if(!(yield* ask(ctx,seat,'罪论 · 观看并处理牌堆顶三张牌？')))return;
  ctx.voice(seat,'zuilun');
  const values=[p.turnMarks.thunderDealtDamage,!p.turnMarks.thunderDiscarded,ctx.alive().every(i=>ctx.p(i).hand.length>=p.hand.length)];
  const count=values.filter(Boolean).length;
  const top=Array.from({length:3},()=>ctx.takeTop());
  const take=yield* chooseCards(ctx,seat,top,count,count,'罪论 · 选择要获得的牌');
  const rest=top.filter(c=>!take.includes(c));
  const order=yield* chooseCards(ctx,seat,rest,rest.length,rest.length,'罪论 · 按从牌堆顶到下方的顺序选择');
  ctx.g.deck.push(...order.reverse());
  ctx.gain(seat,...take);yield* ctx.flush();
  if(!count){
    const to=yield* person(ctx,seat,others(ctx,seat),'罪论 · 令谁与你各失去一点体力？');
    if(to==null)return;
    yield* ctx.loseHp(seat,1);if(ctx.p(to).alive)yield* ctx.loseHp(to,1);
  }
}
function fuyin(ctx,owner,source,card){
  if(!ctx.has(owner,'fuyin') || !['sha','juedou'].includes(card?.kind))return false;
  const p=ctx.p(owner),serial=ctx.g.turnSerial ?? String(ctx.g.round)+'/'+ctx.g.turn;
  if(p.marks.fuyinSeen===serial)return false;
  p.marks.fuyinSeen=serial;
  if(p.hand.length>ctx.p(source).hand.length)return false;
  ctx.voice(owner,'fuyin');return true;
}
function availableTypes(ctx,seat){
  return Object.keys(slotGroups).filter(id=>slotGroups[id].some(slot=>ctx.slotAvailable(seat,slot)));
}
function* abolish(ctx,seat,slots,judges=false){
  const p=ctx.p(seat);
  p.disabledSlots=[...new Set([...(p.disabledSlots||[]),...slots])];
  if(judges)p.judgeDisabled=true;
  const cards=[...p.equip.filter(c=>slots.includes(cardInfo[c.kind]?.slot)),...(judges?p.judges:[])];
  for(const c of cards){ctx.remove(c);ctx.discard(c);}
  yield* ctx.flush();
}
function* jueyan(ctx,seat){
  const p=ctx.p(seat),opts=availableTypes(ctx,seat).map(value=>({value,label:(value==='horses'?'两种坐骑':slotNames[value])+'栏'}));
  const id=yield* ctx.choose(seat,'决堰 · 废除哪一种装备栏？',opts);
  p.turnMarks.jueyan=true;ctx.voice(seat,'jueyan');
  yield* abolish(ctx,seat,slotGroups[id]);if(!p.alive)return;
  if(id==='weapon')p.turnMarks.jueyanSlash=3;
  if(id==='armor'){p.turnMarks.jueyanHand=3;ctx.draw(seat,3);}
  if(id==='horses')p.turnMarks.jueyanRange=true;
  if(id==='treasure'&&!ctx.has(seat,'jieJizhi')){p.turnMarks.jueyanGranted=true;grant(p,'jieJizhi');}
}
function* poshi(ctx,seat){
  const p=ctx.p(seat);
  if(p.marks.poshi || p.hp!==1&&availableTypes(ctx,seat).length)return;
  p.marks.poshi=true;ctx.voice(seat,'poshi');
  yield* ctx.loseMaxHp(seat,1);
  if(!p.alive)return;
  equalize(ctx,seat,p.maxHp);
  if(!(p.disabledSkills ||= []).includes('jueyan'))p.disabledSkills.push('jueyan');
  grant(p,'huairou');
}
function* liangyin(ctx,event){
  for(const i of ctx.order(ctx.g.turn??0)){
    if(!ctx.has(i,'liangyin'))continue;
    const draw=event==='toOutside',n=ctx.p(i).hand.length;
    const targets=others(ctx,i).filter(t=>draw?ctx.p(t).hand.length>n:ctx.p(t).hand.length<n&&own(ctx.p(t)).length);
    const target=yield* person(ctx,i,targets,'良姻 · 令哪位角色'+(draw?'摸一张牌？':'弃置一张牌？'),true);
    if(target===null)continue;
    ctx.voice(i,'liangyin');
    if(draw)ctx.draw(target,1);else yield* dismiss(ctx,target,1,'良姻 · 弃置一张牌');
    yield* ctx.flush();
  }
}
function* kongsheng(ctx,seat){
  const p=ctx.p(seat),out=pile(p,'kongsheng');
  const available=()=>out.filter(c=>equip(c)&&ctx.canEquip(seat,c));
  while(p.alive&&available().length){
    const card=yield* one(ctx,seat,available(),'箜声 · 选择要使用的装备');
    yield* useCard(ctx,seat,card,{fromPile:out});
  }
  if(!p.alive || !out.length)return;
  const rest=out.map(c=>ctx.printed(c));
  for(const c of rest)ctx.remove(c);
  ctx.gain(seat,...rest);yield* ctx.flush();
}
function* weidi(ctx,seat,cards){
  const recipients=ctx.p(seat).turnMarks.weidiRecipients ||= [];
  const targets=others(ctx,seat).filter(i=>ctx.kingdom(i)==='群'&&!recipients.includes(i));
  const rest=cards.filter(c=>ctx.g.discard.some(d=>d.id===c.id));
  let used=false;
  while(rest.length&&targets.length){
    const target=yield* person(ctx,seat,targets,'伪帝 · 可分配一张弃牌给一名群势力角色',true);
    if(target===null)break;
    const card=yield* one(ctx,seat,rest,'伪帝 · 选择交给'+ctx.name(target)+'的牌');
    if(!used){ctx.voice(seat,'weidi');used=true;}
    recipients.push(target);
    ctx.remove(card);ctx.gain(target,card);rest.splice(rest.indexOf(card),1);targets.splice(targets.indexOf(target),1);
    yield* ctx.flush();
    for(let i=rest.length-1;i>=0;i--)if(!ctx.g.discard.some(c=>c.id===rest[i].id))rest.splice(i,1);
    for(let i=targets.length-1;i>=0;i--)if(!ctx.p(targets[i]).alive)targets.splice(i,1);
  }
}
function* congjian(ctx,data){
  if(cardInfo[data.card?.kind]?.type!=='trick'||data.targets.length<2)return;
  for(const seat of ctx.order(ctx.g.turn??0).filter(i=>data.targets.includes(i))){
    if(!ctx.has(seat,'congjian'))continue;
    const cards=own(ctx.p(seat)),targets=data.targets.filter(i=>i!==seat&&ctx.p(i).alive);
    if(!cards.length||!targets.length)continue;
    const to=yield* person(ctx,seat,targets,'从谏 · 交给其他目标角色一张牌？',true);
    if(to===null)continue;
    const card=yield* one(ctx,seat,cards,'从谏 · 选择要交出的牌');
    ctx.voice(seat,'congjian');ctx.remove(card);ctx.gain(to,card);
    yield* ctx.flush();
    if(ctx.p(seat).alive)ctx.draw(seat,equip(card)?2:1);
    yield* ctx.flush();
  }
}
export function activeSkills(ctx,seat){
  const p=ctx.p(seat);
  if(!ctx.g.inPlay||ctx.g.turn!==seat||!p.alive)return [];
  const ids=[];
  if(ctx.has(seat,'jueyan')&&!p.turnMarks.jueyan&&availableTypes(ctx,seat).length)ids.push('jueyan');
  if(ctx.has(seat,'huairou')&&own(p).some(equip))ids.push('huairou');
  if(ctx.has(seat,'qingce')&&pile(p,'rong').length&&publicBoard(ctx,seat).length)ids.push('qingce');
  if(ctx.has(seat,'xiongluan')&&!p.marks.xiongluan&&others(ctx,seat).length)ids.push('xiongluan');
  return ids.map(id=>({value:'skill:'+id,label:skillName(id)}));
}
export function* useSkill(ctx,seat,id){
  const p=ctx.p(seat);
  if(!activeSkills(ctx,seat).some(o=>o.value==='skill:'+id))throw new Error('当前不能发动雷包技能。');
  if(id==='jueyan')return yield* jueyan(ctx,seat);
  if(id==='huairou'){
    const card=yield* one(ctx,seat,own(p).filter(equip),'怀柔 · 重铸一张装备牌');
    ctx.voice(seat,id);ctx.remove(card);ctx.discard(card);ctx.draw(seat,1);yield* ctx.flush();return;
  }
  if(id==='qingce'){
    const material=yield* one(ctx,seat,pile(p,'rong'),'清侧 · 移去一张荣');
    const board=publicBoard(ctx,seat);
    const picked=yield* ctx.choose(seat,'清侧 · 弃置场上的一张牌',board.map(({i,c})=>({...choice(ctx,c),label:ctx.name(i)+' · '+ctx.label(c)})));
    const {c}=board.find(row=>row.c.id===picked);
    ctx.voice(seat,id);ctx.discard(material);ctx.discard(c,seat);yield* ctx.flush();return;
  }
  const target=yield* person(ctx,seat,others(ctx,seat),'雄乱 · 选择一名其他角色');
  ctx.voice(seat,id);p.marks.xiongluan=true;
  p.turnMarks.xiongluanTarget=target;
  yield* abolish(ctx,seat,allSlots,true);
}
export function cardTargetAllowed(ctx,from,to){
  return !ctx.p(from)?.turnMarks.wanglieNoUse || to===from;
}
export function ignoresCardDistance(ctx,from,to){
  const p=ctx.p(from);
  return !!p && (p.turnMarks.jueyanRange||p.turnMarks.xiongluanTarget===to ||
    ctx.g.inPlay&&ctx.g.turn===from&&ctx.has(from,'wanglie')&&(p.turnMarks.thunderUsedPlayCard||0)<2);
}
export function ignoresCardLimit(ctx,from,to){return ctx.p(from)?.turnMarks.xiongluanTarget===to && to!=null;}
export function* heroHook(ctx,event,seat,data={}){
  const p=ctx.p(seat);if(!p)return;
  if(event==='toOutside'||event==='gainOutside'){if(data.cards?.length)yield* liangyin(ctx,event);return;}
  if(event==='turnEnd'){
    if(p.turnMarks.jueyanGranted){p.extraSkills=p.extraSkills.filter(id=>id!=='jieJizhi');delete p.turnMarks.jueyanGranted;}
    yield* zhenguEnd(ctx,seat);return;
  }
  if(!p.alive)return;
  const has=id=>ctx.has(seat,id),m=p.turnMarks;
  if(event==='preparePhase'){
    if(has('hongju'))yield* hongju(ctx,seat);
    if(has('poshi'))yield* poshi(ctx,seat);
    if(has('kongsheng')){
      const cards=yield* chooseCards(ctx,seat,own(p),0,own(p).length,'箜声 · 选择置于武将牌上的牌');
      if(cards.length){ctx.voice(seat,'kongsheng');ctx.toPile(seat,'kongsheng',cards);yield* ctx.flush();}
    }
  }
  if(event==='enterPlayPhase'){
    delete m.thunderUsedPlayCard;
    delete m.thunderPlayDamage;
  }
  if(event==='playPhase'){
    for(const id of ['jueyan','jueyanSlash','wanglieNoUse'])delete m[id];
  }
  if(event==='useCard'&&ctx.g.inPlay&&ctx.g.turn===seat){
    m.thunderUsedPlayCard=(m.thunderUsedPlayCard||0)+1;
    if(has('wanglie') && (yield* ask(ctx,seat,'往烈 · 令此牌不能被响应，本阶段不能再对其他角色使用牌？'))){
      ctx.voice(seat,'wanglie');m.wanglieNoUse=true;data.noResponse=true;
    }
  }
  if(event==='targetsSpecified'){
    if(data.card?.kind==='juedou'){
      for(const target of data.targets)if(fuyin(ctx,target,seat,data.card))(data.ineffectiveTargets||=[]).push(target);
    }
    yield* congjian(ctx,data);
  }
  if(event==='afterSlashTarget'&&!data.cancelled&&fuyin(ctx,seat,data.source,data.card))data.cancelled=true;
  if(event==='damageLanded'&&data.source!=null&&ctx.g.turn===data.source){
    const marks=ctx.p(data.source).turnMarks;
    marks.thunderDealtDamage=true;
    if(ctx.g.inPlay)marks.thunderPlayDamage=(marks.thunderPlayDamage||0)+data.amount;
  }
  if(event==='afterDealDamage'&&has('zhengrong'))yield* zhengrong(ctx,seat,data.target);
  if(event==='drawPhase'&&!data.skip&&has('yongsi')){
    ctx.voice(seat,'yongsi');data.overrideCount=new Set(ctx.alive().map(i=>ctx.kingdom(i))).size;
  }
  if(event==='afterPlayPhase'){
    delete m.wanglieNoUse;delete m.jueyanSlash;
    if(has('yongsi')){
      if(!m.thunderPlayDamage&&p.hand.length<p.hp){ctx.voice(seat,'yongsi');equalize(ctx,seat,p.hp);}
      if(m.thunderPlayDamage>1){ctx.voice(seat,'yongsi');m.yongsiLimit=true;}
    }
  }
  if(event==='discardPhase'){
    delete m.weidiRecipients;
    if(m.yongsiLimit)data.overrideBaseLimit=p.maxHp-p.hp;
    data.limit+=m.jueyanHand||0;
  }
  if(event==='loseCards'&&ctx.g.discarding===seat&&has('weidi')){
    const discarded=new Set(ctx.g.phaseDiscards.map(c=>c.id));
    yield* weidi(ctx,seat,data.cards.filter(c=>discarded.has(c.id)));
  }
  if(event==='endPhase'){
    if(has('zuilun'))yield* zuilun(ctx,seat);
    if(pile(p,'kongsheng').length)yield* kongsheng(ctx,seat);
    if(has('zhengu')){
      const to=yield* person(ctx,seat,others(ctx,seat),'镇骨 · 令哪位角色在回合结束时调整手牌？',true);
      if(to!==null){ctx.voice(seat,'zhengu');(ctx.g.thunderZhengu||=[]).push({from:seat,to,initial:true});}
    }
  }
}
export function publicState(g,player,viewer){
  const marks=[],piles=[],m=player.marks||{};
  if(player.disabledSlots?.length)marks.push('已废除 · '+player.disabledSlots.map(id=>slotNames[id]).join('、'));
  if(player.judgeDisabled)marks.push('判定区已废除');
  if(m.hongju)marks.push('鸿举已觉醒');
  if(m.poshi)marks.push('破势已觉醒');
  if(m.xiongluan)marks.push('雄乱已发动');
  if(g.players[g.turn]?.turnMarks?.xiongluanTarget===player.seat)marks.push('雄乱 · 本回合不能使用或打出手牌');
  if(player.turnMarks?.wanglieNoUse)marks.push('往烈 · 本阶段只能对自己使用牌');
  for(const [id,label] of [['rong','荣'],['kongsheng','箜声']]){
    const cards=pile(player,id);
    if(cards.length){marks.push(label+' × '+cards.length);piles.push({label,cards});}
  }
  return {marks,piles};
}
