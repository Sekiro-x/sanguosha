import {canRescue,cardInfo,damage,isRed,judge,playable,useCard} from './cards.mjs';
import {held,others,face,target,seats,buttons,cardPick,selection,offer,voice,give,zoneChoice,clearPhase} from './stars-actions.mjs';
export {activeSkills,useSkill} from './stars-actions.mjs';
export const extraSkillTexts={
  展骥:'展骥：锁定技，出牌阶段内以其他方式摸牌后，摸一张牌。',
  短兵:'短兵：使用杀时，可额外选择一名距离为1的角色为目标。',
};
const kindsOf=c=>cardInfo[c?.kind]?.type;
const materials=c=>c?.subcards || (c?.id?[c]:[]);
const gainSkill=(p,id)=>{if(!p.extraSkills.includes(id))p.extraSkills.push(id);};
const deactivate=(p,id)=>{if(!p.disabledSkills.includes(id))p.disabledSkills.push(id);};
const suitCount=p=>new Set(p.equip.map(c=>c.suit)).size;
const hasSlot=(p,slots)=>p.equip.some(c=>slots.includes(cardInfo[c.kind]?.slot));
const armorAbsent=p=>!hasSlot(p,['armor']);
const horseAbsent=p=>!hasSlot(p,['offhorse','defhorse']);
const treasureAbsent=p=>!hasSlot(p,['treasure']);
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
export function shaLimitBonus(ctx,seat){return ctx.p(seat).turnMarks.击虚额外||0;}
export function distanceBonus(ctx,from,to){
  return -Number(ctx.has(from,'义从'))+Number(ctx.has(to,'义从')&&ctx.p(to).maxHp-ctx.p(to).hp>=2);
}
export function ignoresCardLimit(ctx,from,to){return ctx.p(from).turnMarks.虎啸?.includes(to);}
function* extraTargets(ctx,seat,d,ids,max,label){
  if(max<=0)return;
  const legal=ids.filter(i=>ctx.canAddTarget(seat,i,d.card,d.targets));
  const extra=yield* seats(ctx,seat,legal,max,label+' · 可追加目标',0);
  if(extra.length){voice(ctx,seat,label);d.targets.push(...extra);}
}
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
  if(ctx.has(seat,'乱战')&&(c.kind==='sha'||(t==='trick'&&['spade','club'].includes(c.suit)))){
    const n=p.marks.乱战||0;
    yield* extraTargets(ctx,seat,d,ctx.alive(),n,'乱战');
    if(d.targets.length<n)p.marks.乱战=0;
  }
  if(ctx.has(seat,'趫猛')&&!isRed(c)&&(c.color==='black'||c.suit==='spade'||c.suit==='club')){
    const to=yield* target(ctx,seat,d.targets.filter(i=>i!==seat&&held(ctx.p(i)).some(x=>ctx.canDiscard(seat,i,x))),'趫猛 · 可弃置目标一张牌',true);
    if(to!=null){
      voice(ctx,seat,'趫猛');const picked=yield* zoneChoice(ctx,seat,to,'趫猛 · 选择一张牌',true);
      if(picked){const type=kindsOf(face(ctx,to,picked));
        if(type==='equip')give(ctx,seat,[picked],seat);
        else {ctx.discard(picked,seat);if(type==='trick'||type==='delay')d.noResponse=true;}
      }
    }
  }
  if(ctx.has(seat,'凤魄')&&ctx.g.turn===seat&&['sha','juedou'].includes(c.kind)){
    const key='凤魄'+c.kind;
    const first=!p.turnMarks[key];p.turnMarks[key]=true;
    if(first&&d.targets.length===1){
      const n=held(ctx.p(d.targets[0])).filter(x=>face(ctx,d.targets[0],x).suit==='diamond').length;
      const mode=yield* buttons(ctx,seat,'凤魄 · 选择效果',[['one','摸X张，伤害+1'],['many','摸一张，伤害+X']],true);
      if(mode){voice(ctx,seat,'凤魄');ctx.draw(seat,mode==='one'?n:1);c.starFengpo=mode==='one'?1:n;}
    }
  }
  if(ctx.has(seat,'集军')&&ctx.g.inPlay&&ctx.g.turn===seat&&d.targets.includes(seat)&&(t!=='equip'||cardInfo[c.kind].slot==='weapon')&&(yield* offer(ctx,seat,'集军 · 进行判定，收为“方”？'))){
    voice(ctx,seat,'集军');const result=yield* judge(ctx,seat,'集军');
    if(result&&ctx.g.discard.some(x=>x.id===result.id)&&(yield* offer(ctx,seat,'集军 · 将'+ctx.label(result)+'置为方？')))ctx.toPile(seat,'方',[result]);
  }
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
function* activateEnd(ctx,seat){
  const p=ctx.p(seat), m=p.marks;
  if(ctx.has(seat,'困奋')&&(!m.逢亮|| (yield* offer(ctx,seat,'困奋 · 失去1点体力并摸两张？')))){
    voice(ctx,seat,'困奋');yield* ctx.loseHp(seat);if(p.alive)ctx.draw(seat,2);
  }
  if(!p.alive)return;
  if(ctx.has(seat,'举荐')){
    const cost=yield* cardPick(ctx,seat,held(p).filter(c=>kindsOf(face(ctx,seat,c))!=='basic'),'举荐 · 可弃一张非基本牌',true);
    if(cost){
      const to=yield* target(ctx,seat,others(ctx,seat),'举荐 · 选择一人');voice(ctx,seat,'举荐');ctx.discard(cost,seat);
      const q=ctx.p(to),options=[['draw','摸两张牌']];
      if(q.hp<q.maxHp)options.push(['heal','回复一点体力']);
      if(q.linked||q.flipped)options.push(['restore','复原武将牌']);
      const choice=yield* buttons(ctx,to,'举荐 · 选择效果',options);
      if(choice==='draw')ctx.draw(to,2);else if(choice==='heal')yield* ctx.recover(to);else {ctx.setLinked(to,false);if(q.flipped)yield* ctx.turnOver(to);}
    }
  }
  if(ctx.has(seat,'默识')){
    for(const original of p.turnMarks.默识||[]){
      const view=c=>({...original,virtual:true,subcards:[c],suit:c.suit,rank:c.rank,color:isRed(c)?'red':'black'});
      const options={noRecast:true,noLimit:original.kind==='sha'};
      const c=yield* cardPick(ctx,seat,p.hand.filter(c=>playable(ctx,seat,view(c),options)),'默识 · 可将手牌当'+cardInfo[original.kind].name+'使用',true);
      if(!c)break;
      voice(ctx,seat,'默识');ctx.remove(c);yield* useCard(ctx,seat,view(c),options);
    }
  }
  if(ctx.has(seat,'诱敌')&&p.hand.length){
    const i=yield* target(ctx,seat,others(ctx,seat),'诱敌 · 令谁弃你一张手牌？',true);
    if(i!=null){
      voice(ctx,seat,'诱敌');const c=p.hand[ctx.random(p.hand.length)],shown=face(ctx,seat,c);ctx.discard(c,i);
      if(shown.kind!=='sha'){const take=yield* zoneChoice(ctx,seat,i,'诱敌 · 获得对方一张牌');if(take)give(ctx,seat,[take],seat);}
      if(isRed(shown))ctx.draw(seat,1);
    }
  }
  if(ctx.has(seat,'引兵')){
    const picks=yield* selection(ctx,seat,held(p).filter(c=>kindsOf(face(ctx,seat,c))!=='basic'),Infinity,'引兵 · 可将非基本牌置于武将牌上',0);
    if(picks.length){voice(ctx,seat,'引兵');ctx.toPile(seat,'引兵',picks);}
  }
  if(ctx.has(seat,'武继')&&!m.武继&&(p.turnMarks.武继||0)>=3){
    voice(ctx,seat,'武继');m.武继=true;p.maxHp++;yield* ctx.recover(seat);deactivate(p,'虎啸');
    const found=[...ctx.g.deck,...ctx.g.discard,...ctx.g.players.flatMap(q=>q.equip)].find(c=>c.kind==='qinglong');
    if(found)give(ctx,seat,[found],seat);
  }
  if(ctx.has(seat,'方统')&&p.piles.方?.length){
    const c=yield* cardPick(ctx,seat,held(p),'方统 · 可弃一张牌，与“方”凑成36点',true);
    if(c){voice(ctx,seat,'方统');const n=face(ctx,seat,c).rank;ctx.discard(c,seat);
      const picks=yield* selection(ctx,seat,p.piles.方,Infinity,'方统 · 选择移去的“方”',0);
      for(const x of picks)ctx.discard(x);
      if(n+picks.reduce((s,x)=>s+x.rank,0)===36){const to=yield* target(ctx,seat,others(ctx,seat),'方统 · 对一人造成三点雷电伤害');if(to!=null)yield* damage(ctx,seat,to,3,'thunder');}
    }
  }
  if((ctx.gender?.(seat)??p.gender)==='male')for(const i of ctx.order(seat)){
    if(i===seat||!p.alive||!ctx.has(i,'伏诛')||ctx.g.deck.length>ctx.p(i).hp*10||!ctx.g.deck.some(c=>c.kind==='sha'))continue;
    if(!(yield* offer(ctx,i,'伏诛 · 依次对'+ctx.name(seat)+'使用牌堆中的杀？')))continue;
    voice(ctx,i,'伏诛');
    const slashes=ctx.g.deck.slice().reverse().filter(c=>c.kind==='sha').slice(0,ctx.g.players.length);
    for(const c of slashes){
      if(!p.alive||!ctx.p(i).alive)break;
      if(!ctx.g.deck.includes(c)||!playable(ctx,i,c,{target:seat,noLimit:true,ignoreRange:true}))continue;
      yield* useCard(ctx,i,c,{fromPile:ctx.g.deck,target:seat,noLimit:true,ignoreRange:true,singleTarget:true});
    }
    ctx.shuffleDeck();
  }
}
function* prepare(ctx,seat){
  const p=ctx.p(seat);
  if(ctx.has(seat,'返乡')&&!p.marks.返乡&&ctx.alive().some(i=>p.marks.良助?.includes(i)&&ctx.p(i).hp<ctx.p(i).maxHp)){
    voice(ctx,seat,'返乡');p.marks.返乡=true;p.maxHp++;deactivate(p,'良助');gainSkill(p,'xiaoji');yield* ctx.recover(seat);
  }
  const pile=p.piles?.引兵;
  if(ctx.has(seat,'绝地')&&pile?.length){
    voice(ctx,seat,'绝地');const to=yield* target(ctx,seat,[seat,...others(ctx,seat).filter(i=>ctx.p(i).hp<=p.hp)],'绝地 · 选自己移去引兵，或将牌交给他人');
    const n=pile.length;
    if(to===seat){for(const c of [...pile])ctx.discard(c);ctx.draw(seat,Math.max(0,p.maxHp-p.hand.length));}
    else {give(ctx,to,[...pile]);yield* ctx.recover(to);ctx.draw(to,n);}
  }
}
function* playStart(ctx,seat){
  const p=ctx.p(seat);
  clearPhase(p);
  if(ctx.has(seat,'机巧')){
    const cost=yield* selection(ctx,seat,held(p),Infinity,'机巧 · 可弃任意张牌',0);
    if(cost.length){voice(ctx,seat,'机巧');
      const count=cost.length+cost.filter(c=>kindsOf(face(ctx,seat,c))==='equip').length;
      for(const c of cost)ctx.discard(c,seat);
      const shown=Array.from({length:count},()=>ctx.takeTop());
      ctx.log('机巧亮出'+shown.map(ctx.label).join('、')+'。');
      ctx.gain(seat,...shown.filter(c=>kindsOf(c)!=='equip'));for(const c of shown.filter(c=>kindsOf(c)==='equip'))ctx.discard(c);
    }
  }
  const foes=p.marks.威虏;
  if(ctx.has(seat,'威虏')&&foes?.length){
    const victims=foes.splice(0);
    for(const i of victims){
      const q=ctx.p(i);if(!q.alive||q.hp<=1)continue;
      voice(ctx,seat,'威虏');const n=q.hp-1;(p.turnMarks.威虏??=[]).push([i,n]);yield* ctx.loseHp(i,n);
    }
  }
}
function* dying(ctx,seat,dyingState){
  const p=ctx.p(seat);
  if(ctx.has(seat,'逢亮')&&!p.marks.逢亮){
    p.marks.逢亮=true;voice(ctx,seat,'逢亮');yield* ctx.loseMaxHp(seat);
    if(p.alive){yield* ctx.recover(seat,2-p.hp);gainSkill(p,'tiaoxin');}
  }
  for(const i of ctx.order(seat)){
    if(!p.alive||p.hp>0)break;
    if(!ctx.has(i,'陈情')||ctx.p(i).marks.陈情轮===ctx.g.round)continue;
    const to=yield* target(ctx,i,others(ctx,i).filter(j=>j!==seat),'陈情 · 令一人摸四弃四',true);
    if(to==null)continue;
    voice(ctx,i,'陈情');ctx.p(i).marks.陈情轮=ctx.g.round;ctx.draw(to,4);yield* ctx.flush();
    const picks=yield* selection(ctx,to,held(ctx.p(to)),4,'陈情 · 弃置四张牌',4);
    const suits=new Set(picks.map(c=>face(ctx,to,c).suit));for(const c of picks)ctx.discard(c,to);
    const peach={kind:'tao',virtual:true},options={healTarget:seat};
    if(suits.size===4&&p.alive&&canRescue(ctx,to,seat,dyingState)&&playable(ctx,to,peach,options))yield* useCard(ctx,to,peach,options);
  }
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
    for(const i of ctx.order(seat))if(ctx.has(i,'送丧')&&!ctx.p(i).marks.送丧&&(yield* offer(ctx,i,'送丧 · 获得展骥？'))){
      const q=ctx.p(i);q.marks.送丧=true;voice(ctx,i,'送丧');if(q.hp<q.maxHp)yield* ctx.recover(i);else q.maxHp++;gainSkill(q,'展骥');
    }
    return;
  }
  if(!p?.alive)return;
  switch(event){
    case 'gameStart':if(ctx.has(seat,'巨贾')){voice(ctx,seat,'巨贾');ctx.draw(seat,p.maxHp);} break;
    case 'preparePhase': yield* prepare(ctx,seat);break;
    case 'playPhase':yield* playStart(ctx,seat);break;
    case 'endPhase':yield* activateEnd(ctx,seat);break;
    case 'dying':yield* dying(ctx,seat,d);break;
    case 'recovered':
      if(ctx.g.inPlay&&ctx.g.turn===seat)for(const i of ctx.order(seat)){
        if(!ctx.has(i,'良助'))continue;
        const mode=yield* buttons(ctx,i,'良助 · 选择摸牌角色',[['self','自己摸一张'],['target','令'+ctx.name(seat)+'摸两张']],true);
        if(!mode)continue;
        voice(ctx,i,'良助');if(mode==='self')ctx.draw(i,1);
        else {ctx.draw(seat,2);(ctx.p(i).marks.良助??=[]).push(seat);}
      }break;
    case 'turnBeginning':
      if(p.marks.督粮)p.turnMarks.督粮=p.marks.督粮;
      else delete p.turnMarks.督粮;
      delete p.marks.督粮;
      break;
    case 'skippedDraw':delete p.turnMarks.督粮;break;
    case 'drawPhase':
      if(p.turnMarks.督粮){d.count+=p.turnMarks.督粮;delete p.turnMarks.督粮;}
      if(ctx.has(seat,'绮胄')&&suitCount(p)>=2){voice(ctx,seat,'英姿');d.count++;}
      break;
    case 'afterGainCards':
      if(ctx.has(seat,'腹鳞')&&ctx.g.turn===seat)(p.turnMarks.腹鳞??=[]).push(...d.cards.map(c=>c.id));
      break;
    case 'cardsDrawn':
      if(ctx.has(seat,'展骥')&&ctx.g.turn===seat&&ctx.g.inPlay){
        if(p.marks.展骥跳过?.includes(d.cards[0]?.id)){p.marks.展骥跳过=p.marks.展骥跳过.filter(id=>id!==d.cards[0].id);}
        else {voice(ctx,seat,'展骥');const extra=ctx.draw(seat,1);if(extra.length)(p.marks.展骥跳过??=[]).push(extra[0].id);}
      }break;
    case 'discardPhase':
      if(ctx.has(seat,'腹鳞'))for(const id of p.turnMarks.腹鳞||[])d.exemptHandIds.add(id);
      if(ctx.has(seat,'绮胄')&&suitCount(p)>=2)d.overrideBaseLimit=p.maxHp;
      break;
    case 'targetsSpecified':yield* declaration(ctx,seat,d);break;
    case 'beforeDamage':case 'beforeDealDamage':
      if(ctx.has(seat,'无言')&&['trick','delay'].includes(kindsOf(c))){voice(ctx,seat,'无言');d.cancelled=true;break;}
      if(event==='beforeDealDamage'&&!d.cancelled){
        if(!d.chain)d.amount+=(c?.starFengpo||0)+(c?.starKannan||0);
        if(p.piles?.赠刀?.length){const paid=yield* cardPick(ctx,seat,p.piles.赠刀,'赠刀 · 移去一张牌，伤害+1');ctx.discard(paid);d.amount++;}
      }break;
    case 'afterDealDamage':
      if(ctx.has(seat,'乱战')){p.marks.乱战=(p.marks.乱战||0)+1;voice(ctx,seat,'乱战');}
      if(ctx.g.turn===seat)p.turnMarks.武继=(p.turnMarks.武继||0)+d.amount;
      if(d.nature==='fire'&&ctx.has(seat,'虎啸')&&ctx.p(d.target).alive){ctx.draw(d.target,1);(p.turnMarks.虎啸??=[]).push(d.target);voice(ctx,seat,'虎啸');}
      break;
    case 'afterDamage':
      if(ctx.has(seat,'威虏')&&d.source!=null&&d.source!==seat){const foes=p.marks.威虏??=[];if(!foes.includes(d.source))foes.push(d.source);voice(ctx,seat,'威虏');}
      if(ctx.has(seat,'引兵')&&p.piles.引兵?.length&&['sha','juedou'].includes(c?.kind))ctx.discard(yield* cardPick(ctx,seat,p.piles.引兵,'引兵 · 移去一张牌'));
      break;
    case 'useCard':case 'respondCard':{
      if(event==='useCard'&&ctx.has(seat,'默识')&&ctx.g.turn===seat&&ctx.g.inPlay&&['basic','trick'].includes(kindsOf(c))){
        const used=p.turnMarks.默识??=[];if(used.length<2)used.push({kind:c.kind,nature:c.nature});
      }
      const ids=new Set(materials(c).map(c=>c.id));
      for(const entry of p.marks.抚蛮待用||[])if(ids.has(entry.id)&&ctx.p(entry.owner).alive){ctx.draw(entry.owner,1);voice(ctx,entry.owner,'抚蛮');}
      p.marks.抚蛮待用=p.marks.抚蛮待用?.filter(e=>!ids.has(e.id));break;
    }
    case 'loseCards':{
      if(p.marks.抚蛮牌?.length){
        const ids=new Set(d.cards.map(c=>c.id));const lost=p.marks.抚蛮牌.filter(e=>ids.has(e.id));p.marks.抚蛮牌=p.marks.抚蛮牌.filter(e=>!ids.has(e.id));
        for(const e of lost){ctx.draw(seat,1);if(!ctx.isPlaced(e.id))(p.marks.抚蛮待用??=[]).push(e);}
      }break;
    }
    case 'equipmentCountChanged':
      if(ctx.has(seat,'勤国')&&d.count===p.hp&&p.hp<p.maxHp){voice(ctx,seat,'勤国');yield* ctx.recover(seat);}break;
    case 'beforeCardPlacement':
      if(c?.starZhenwei===seat&&d.destination==='discard'&&d.materials?.length){ctx.toPile(seat,'镇卫',d.materials);d.cancelled=true;}break;
    case 'cardFinished':
      delete c?.starFengpo;delete c?.starKannan;delete c?.starZhenwei;
      if(ctx.has(seat,'勤国')&&ctx.g.turn===seat&&kindsOf(c)==='equip'&&playable(ctx,seat,{kind:'sha',virtual:true},{noLimit:true})&&(yield* offer(ctx,seat,'勤国 · 视为使用一张杀？'))){
        voice(ctx,seat,'勤国');yield* useCard(ctx,seat,{kind:'sha',virtual:true},{noLimit:true});
      }break;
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
