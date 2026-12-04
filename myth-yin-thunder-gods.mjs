import { randomInt } from 'node:crypto';
import { cardInfo, damage, isRed } from './cards.mjs';

export const yinHeroes = {
  神刘备: {hp:6,kingdom:'神',gender:'male',skills:{
    longnu:'龙怒：锁定技，转换技。出牌阶段开始时，阳：失去1点体力，摸已损失体力值数张牌，本阶段红色手牌均视为火杀，火杀无距离限制。阴：减1点体力上限，摸体力值数张牌，本阶段锦囊牌均视为雷杀，雷杀无次数限制。',
    shenJieying:'结营：锁定技。游戏开始时横置自己。你不能被重置。已横置角色的手牌上限加二。结束阶段，你横置一名其他角色，并令任意名已横置角色各摸一张牌。',
  }},
  神陆逊: {hp:4,kingdom:'神',gender:'male',skills:{
    junlve:'军略：锁定技。每造成或受到1点伤害后，你获得1枚军略。',
    cuike:'摧克：出牌阶段开始时，军略为奇数可对一名角色造成1点伤害，为偶数可横置一名角色并弃置其区域内一张牌。然后若军略至少为7，可移去全部军略，对所有其他角色各造成1点伤害。',
    zhanhuo:'绽火：限定技。出牌阶段，你可以移去所有军略，选择至多等量的已横置角色，令其弃置所有装备，再对其中一名角色造成1点火焰伤害。',
  }},
};
export const thunderHeroes = {
  神甘宁: {hp:6,startHp:3,kingdom:'神',gender:'male',skills:{
    poxi:'魄袭：出牌阶段限一次，观看一名其他角色的手牌，可弃置你与其手牌中共计四张不同花色的牌。你被弃置的牌数为0，减1点体力上限；为1，结束出牌阶段，本回合手牌上限减一；为3，回复1点体力；为4，摸四张牌。',
    raidCamp:'劫营：回合开始时，若无人有营，你获得营。结束阶段，可把营交给一名其他角色。该角色回合结束时，移去营并获得其全部手牌。有营的角色摸牌阶段多摸一张牌、出牌阶段可多用一张杀、手牌上限加一。',
  }},
  神张辽: {hp:5,kingdom:'神',gender:'male',skills:{
    cuxi:'猝袭：其他角色回合开始时，你可弃一张牌。其选择跳过本回合下个摸牌阶段并令你摸两张牌，或受到你造成的1点伤害。',
    duorui:'夺锐：锁定技。当你对其他角色造成伤害时，废除其一个装备栏，直到你的下个出牌阶段开始。',
    zhiti:'止啼：锁定技。摸牌阶段额外摸场上已废除装备栏数张牌，至多五张。其他角色的弃牌阶段结束时，若其有废除的装备栏，你弃置其区域内等量张牌。',
  }},
};

const slots = {weapon:'武器栏',armor:'防具栏',offhorse:'进攻坐骑栏',defhorse:'防御坐骑栏',treasure:'宝物栏'};
const pass = {value:'pass',label:'不发动'};
const done = {value:'done',label:'完成选择'};
const targetOption = (ctx,i) => ({value:String(i),target:i,label:ctx.name(i)});
const cardOption = (ctx,c) => ({value:c.id,card:c.id,label:ctx.label(c)});
const linked = ctx => ctx.alive().filter(i=>ctx.p(i).linked);
const rageMode = (ctx,seat) => ctx.g.players[seat]?.turnMarks?.longnu;
const nMarks = p => p.marks.junlve || 0;
const disabledCount = (ctx,seat) => Object.keys(slots).filter(slot=>!ctx.canEquip(seat,slot)).length;
const discardable = (ctx,source,p) => [...p.hand,...p.equip,...p.judges].some(c=>ctx.canDiscard(source,p.seat,c));

function* target(ctx, seat, seats, prompt, optional=false) {
  if (!seats.length) return null;
  if (!optional && seats.length===1) return seats[0];
  const options=seats.map(i=>targetOption(ctx,i));
  if (optional) options.push(pass);
  const value=yield* ctx.choose(seat,prompt,options);
  return value==='pass' ? null : Number(value);
}

function* targets(ctx,seat,seats,max,prompt,min=0) {
  const picked=[];
  while (picked.length<max && picked.length<seats.length) {
    const options=seats.filter(i=>!picked.includes(i)).map(i=>targetOption(ctx,i));
    if (picked.length>=min) options.push(done);
    const value=yield* ctx.choose(seat,prompt+'（已选'+picked.length+'）',options);
    if (value==='done') break;
    picked.push(Number(value));
  }
  return picked;
}

function* discardFrom(ctx,source,to,count,skill) {
  // Choose zones without revealing another player's hand. Batch the discards.
  const p=ctx.p(to), picked=[];
  for (let i=0;i<count;i++) {
    const hand=p.hand.filter(c=>!picked.includes(c)&&ctx.canDiscard(source,to,c));
    const known=[...(source===to?hand:[]),...p.equip,...p.judges].filter(c=>!picked.includes(c)&&ctx.canDiscard(source,to,c));
    const options=known.map(c=>cardOption(ctx,c));
    if (source!==to && hand.length) options.unshift({value:'hidden',label:'随机一张手牌'});
    if (!options.length) break;
    const value=options.length===1?options[0].value:yield* ctx.choose(source,skill+' · 弃置'+ctx.name(to)+'的牌（'+(i+1)+'/'+count+'）',options);
    picked.push(value==='hidden'?hand[randomInt(hand.length)]:known.find(c=>c.id===value));
  }
  for (const c of picked) { ctx.discard(c,source); ctx.log(ctx.name(to)+'的'+ctx.label(c)+'被弃置。'); }
  yield* ctx.flush();
}

export function effectiveCard(ctx,seat,card,zone) {
  if (!card || zone!=='hand' || ctx.g.turn!==seat || !ctx.g.inPlay || !ctx.has(seat,'longnu')) return card;
  const mode=rageMode(ctx,seat), type=cardInfo(card.kind)?.type;
  const nature=mode==='yang'&&isRed(card)?'fire':mode==='yin'&&['trick','delay'].includes(type)?'thunder':null;
  if (!nature || (card.kind==='sha'&&card.nature===nature)) return card;
  return {...card,originalKind:card.originalKind||card.kind,originalNature:card.originalNature??card.nature,kind:'sha',nature};
}
export function freeSlash(ctx,seat,c) {
  return c?.kind==='sha'&&c.nature==='thunder'&&ctx.g.turn===seat&&ctx.g.inPlay&&ctx.has(seat,'longnu')&&rageMode(ctx,seat)==='yin';
}
export function ignoreSlashRange(ctx,seat,target,c) {
  return c?.kind==='sha'&&c.nature==='fire'&&ctx.g.turn===seat&&ctx.g.inPlay&&ctx.has(seat,'longnu')&&rageMode(ctx,seat)==='yang';
}

function* rage(ctx,seat) {
  const p=ctx.p(seat),mode=p.marks.longnuNext||'yang';
  ctx.voice(seat,'longnu');
  p.marks.longnuNext=mode==='yang'?'yin':'yang';
  if (mode==='yang') yield* ctx.loseHp(seat,1); else yield* ctx.loseMaxHp(seat,1);
  if (!p.alive) return;
  const count=mode==='yang'?p.maxHp-p.hp:p.hp;
  if (count>0) ctx.draw(seat,count);
  p.turnMarks.longnu=mode;
  ctx.log(ctx.name(seat)+'发动龙怒（'+(mode==='yang'?'阳':'阴')+'），摸'+count+'张牌。');
}

function* linkedCamp(ctx,seat) {
  const next=yield* target(ctx,seat,ctx.alive().filter(i=>i!==seat&&!ctx.p(i).linked&&ctx.canLink(i)),'结营 · 横置一名其他角色');
  if (next!=null) {ctx.setLinked(next,true);ctx.voice(seat,'shenJieying');}
  const options=linked(ctx);
  const list=yield* targets(ctx,seat,options,options.length,'结营 · 可令任意名已横置角色各摸一张牌');
  if (next==null && list.length) ctx.voice(seat,'shenJieying');
  for (const i of ctx.order(seat)) if (list.includes(i)) ctx.draw(i,1);
}

function* breakRanks(ctx,seat) {
  const p=ctx.p(seat), odd=nMarks(p)%2, message=odd?'摧克 · 可对一名角色造成1点伤害':'摧克 · 可横置一名角色并弃置其区域里一张牌';
  const canAffect=ctx.alive().filter(i=>odd || (!ctx.p(i).linked && ctx.canLink(i)) || discardable(ctx,seat,ctx.p(i)));
  const chosen=yield* target(ctx,seat,canAffect,message,true);
  if (chosen!=null) {
    ctx.voice(seat,'cuike');
    if (odd) yield* damage(ctx,seat,chosen,1);
    else { ctx.setLinked(chosen,true);yield* discardFrom(ctx,seat,chosen,1,'摧克'); }
  }
  if (!p.alive || nMarks(p)<7) return;
  if ((yield* ctx.choose(seat,'摧克 · 移去全部军略，对所有其他角色各造成1点伤害？',[{value:'yes',label:'移去军略'},pass]))!=='yes') return;
  if (chosen==null) ctx.voice(seat,'cuike');
  p.marks.junlve=0;
  for (const i of ctx.order(seat)) if (i!==seat&&ctx.p(i).alive) yield* damage(ctx,seat,i,1);
}

function* ignite(ctx,seat) {
  const p=ctx.p(seat), limit=nMarks(p);
  const chosen=yield* targets(ctx,seat,linked(ctx),limit,'绽火 · 选择已横置的角色',1);
  p.marks.zhanhuoUsed=true;p.marks.junlve=0;ctx.voice(seat,'zhanhuo');
  for(const i of ctx.order(ctx.g.turn)) if(chosen.includes(i)&&ctx.p(i).alive) {
    for (const c of [...ctx.p(i).equip]) ctx.discard(c,i);
    yield* ctx.flush();
  }
  if (!p.alive) return;
  const burned=yield* target(ctx,seat,chosen.filter(i=>ctx.p(i).alive),'绽火 · 对其中一名角色造成1点火焰伤害');
  if (burned!=null) yield* damage(ctx,seat,burned,1,'fire');
}

function* raidHand(ctx,seat) {
  const p=ctx.p(seat),others=ctx.alive().filter(i=>i!==seat&&ctx.p(i).hand.length);
  const to=yield* target(ctx,seat,others,'魄袭 · 观看一名其他角色的手牌',true);
  if (to==null) return;
  p.turnMarks.poxi=true;ctx.voice(seat,'poxi');
  const enemy=ctx.p(to),mine=[...p.hand],pool=[...mine,...enemy.hand],picked=[];
  const shown=enemy.hand.map(c=>ctx.label(c)).join('、');
  const suitOf=c=>ctx.cardFace(mine.includes(c)?seat:to,c,'hand').suit;
  const enough=new Set(pool.map(suitOf)).size>=4;
  while (picked.length<4) {
    const suits=new Set(picked.map(suitOf));
    const choices=enough?pool.filter(c=>!suits.has(suitOf(c))).map(c=>({...cardOption(ctx,c),label:(mine.includes(c)?'你':ctx.name(to))+' · '+ctx.label(c)})):[];
    const value=yield* ctx.choose(seat,'魄袭 · '+ctx.name(to)+'的手牌：'+shown+'。选择四种花色（'+picked.length+'/4）',[...choices,{value:'pass',label:'仅观看，不弃牌'}]);
    if (value==='pass') return;
    picked.push(pool.find(c=>c.id===value));
  }
  for(const c of picked) ctx.discard(c,seat);
  yield* ctx.flush();
  if(!p.alive) return;
  const own=picked.filter(c=>mine.includes(c)).length;
  if (own===0) yield* ctx.loseMaxHp(seat,1);
  else if (own===1) p.turnMarks.poxiEndPlay=true;
  else if (own===3) yield* ctx.recover(seat,1);
  else if (own===4) ctx.draw(seat,4);
}

function* moveCamp(ctx,seat) {
  const to=yield* target(ctx,seat,ctx.alive().filter(i=>i!==seat),'劫营 · 将营交给一名其他角色',true);
  if (to==null) return;
  delete ctx.p(seat).marks.raidCamp;ctx.p(to).marks.raidCamp=seat;ctx.voice(seat,'raidCamp');
  ctx.log(ctx.name(seat)+'将营交给了'+ctx.name(to)+'。');
}

function* ambush(ctx,source,to) {
  const p=ctx.p(source),pool=[...p.hand,...p.equip];
  if (!pool.length) return;
  const value=yield* ctx.choose(source,'猝袭 · 弃一张牌，令'+ctx.name(to)+'选择跳过摸牌或受到伤害',[...pool.map(c=>cardOption(ctx,c)),pass]);
  if(value==='pass') return;
  ctx.voice(source,'cuxi');ctx.discard(pool.find(c=>c.id===value),source);yield* ctx.flush();
  if (!ctx.p(to).alive) return;
  const choice=yield* ctx.choose(to,'猝袭 · 选择效果',[{value:'skip',label:'跳过本回合下个摸牌阶段，令'+ctx.name(source)+'摸两张'},{value:'damage',label:'受到1点伤害'}]);
  if (choice==='skip') {
    ctx.p(to).turnMarks.cuxiSkip=true;
    if(p.alive) ctx.draw(source,2);
  } else yield* damage(ctx,source,to,1);
}

function* disableSlot(ctx,source,to) {
  const p=ctx.p(to),disabled=p.marks.duoruiSlots??=[];
  const available=Object.keys(slots).filter(slot=>ctx.canEquip(to,slot));
  if (!available.length) return;
  const slot=available.length===1?available[0]:yield* ctx.choose(source,'夺锐 · 废除'+ctx.name(to)+'的一个装备栏',available.map(value=>({value,label:slots[value]})));
  ctx.voice(source,'duorui');
  disabled.push({source,slot});
  const equipped=p.equip.find(c=>cardInfo(c.kind)?.slot===slot);
  if (equipped) {ctx.discard(equipped);yield* ctx.flush();}
  ctx.log(ctx.name(to)+'的'+slots[slot]+'被废除。');
}

export function activeSkills(ctx,seat) {
  const p=ctx.p(seat),options=[];
  if (!p?.alive || !ctx.g.inPlay || ctx.g.turn!==seat) return options;
  if (ctx.has(seat,'poxi')&&!p.turnMarks.poxi&&ctx.alive().some(i=>i!==seat&&ctx.p(i).hand.length)) options.push({value:'skill:poxi',label:'魄袭 · 观看手牌'});
  if (ctx.has(seat,'zhanhuo')&&!p.marks.zhanhuoUsed&&nMarks(p)>0&&linked(ctx).length) options.push({value:'skill:zhanhuo',label:'绽火 · 弃装备并造成火焰伤害'});
  return options;
}
export function* useSkill(ctx,seat,id) {
  if (!['poxi','zhanhuo'].includes(id)||!activeSkills(ctx,seat).some(o=>o.value==='skill:'+id)) return false;
  if (id==='poxi') yield* raidHand(ctx,seat); else yield* ignite(ctx,seat);
  return true;
}

function restoreSlots(ctx,source) {
  for (const p of ctx.g.players) if (p.marks.duoruiSlots?.some(s=>s.source===source)) {
    p.marks.duoruiSlots=p.marks.duoruiSlots.filter(s=>s.source!==source);
  }
}
export function* heroHook(ctx,event,seat,data={}) {
  const p=ctx.p(seat),has=id=>ctx.has(seat,id);
  switch(event) {
    case 'gameStart':
      if (has('shenJieying')&&ctx.setLinked(seat,true)) ctx.voice(seat,'shenJieying');
      break;
    case 'turnStart':
      if (has('raidCamp')&&!ctx.alive().some(i=>ctx.p(i).marks.raidCamp!=null)) {p.marks.raidCamp=seat;ctx.voice(seat,'raidCamp');}
      for (const i of ctx.order(seat)) if (i!==seat&&ctx.has(i,'cuxi')&&p.alive) yield* ambush(ctx,i,seat);
      break;
    case 'beforePhase':
      if (data.phase==='draw'&&p.turnMarks.cuxiSkip) {data.skip=true;delete p.turnMarks.cuxiSkip;}
      break;
    case 'drawPhase': {
      if (p.marks.raidCamp!=null) data.count++;
      if (has('zhiti')) {
        const amount=Math.min(5,ctx.alive().reduce((n,i)=>n+disabledCount(ctx,i),0));
        if (amount) {data.count+=amount;ctx.voice(seat,'zhiti');}
      }
      break;
    }
    case 'discardPhase':
      data.limit+= Number(p.marks.raidCamp!=null)-Number(!!p.turnMarks.poxiEndPlay);
      if (p.linked && ctx.alive().some(i=>ctx.has(i,'shenJieying'))) data.limit+=2;
      break;
    case 'playPhase':
      restoreSlots(ctx,seat);
      if(has('longnu')) yield* rage(ctx,seat);
      if(p.alive&&has('cuike')) yield* breakRanks(ctx,seat);
      break;
    case 'endPhase':
      if(has('shenJieying')) yield* linkedCamp(ctx,seat);
      if(p.alive&&has('raidCamp')&&p.marks.raidCamp!=null) yield* moveCamp(ctx,seat);
      break;
    case 'turnEnd': {
      const owner=p.marks.raidCamp;
      if (owner!=null && owner!==seat) {
        delete p.marks.raidCamp;
        if (ctx.has(owner,'raidCamp')) {
          ctx.voice(owner,'raidCamp');
          const loot=[...p.hand];
          for (const c of loot) ctx.remove(c,owner);
          if (loot.length) ctx.gain(owner,...loot);
          ctx.log(ctx.name(owner)+'劫营，获得'+ctx.name(seat)+'的'+loot.length+'张手牌。');
        }
      }
      break;
    }
    case 'beforeDealDamage':
      if (has('duorui') && seat!==data.target && ctx.p(data.target)?.alive) yield* disableSlot(ctx,seat,data.target);
      break;
    case 'afterDealDamage':
    case 'afterDamage':
      if (has('junlve') && data.amount>0) {p.marks.junlve=nMarks(p)+data.amount;ctx.voice(seat,'junlve');}
      break;
    case 'afterDiscardPhase': {
      const owners=ctx.order(seat).filter(i=>i!==seat&&ctx.has(i,'zhiti'));
      if (!owners.length) break;
      const count=disabledCount(ctx,seat);
      for (const i of owners) if(count&&ctx.p(i).alive&&p.alive&&discardable(ctx,i,p)) {
        ctx.voice(i,'zhiti');yield* discardFrom(ctx,i,seat,count,'止啼');
      }
      break;
    }
    case 'death':
      restoreSlots(ctx,seat);
      for(const who of ctx.g.players) if(who.seat===seat||who.marks.raidCamp===seat) delete who.marks.raidCamp;
      break;
  }
}
export function publicState(g,player,viewer) {
  const marks=[];
  if(player.marks.junlve) marks.push('军略 × '+player.marks.junlve);
  if(player.marks.raidCamp!=null) marks.push('营');
  if(player.hero==='神刘备'||player.marks.longnuNext) marks.push('龙怒 · '+((player.turnMarks.longnu||player.marks.longnuNext||'yang')==='yang'?'阳':'阴'));
  if(player.marks.zhanhuoUsed) marks.push('绽火已用');
  if(player.marks.duoruiSlots?.length) marks.push('废除 '+player.marks.duoruiSlots.map(s=>slots[s.slot]).join('、'));
  return {marks,piles:[]};
}
