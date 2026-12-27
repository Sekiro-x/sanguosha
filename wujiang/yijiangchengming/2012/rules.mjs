import {randomInt} from 'node:crypto';
import {cardInfo,cardNames,isRed,damage,playable,useCard} from '../../../cards.mjs';

const pass={value:'pass',label:'放弃'};
const yes={value:'yes',label:'发动'};
const held=p=>[...p.hand,...p.equip];
const other=(c,i)=>c.alive().filter(t=>t!==i);
const face=(c,i,k)=>c.cardFace(i,k,c.p(i).equip.includes(k)?'equip':'hand');
const color=k=>isRed(k)?'red':k?.suit==='club'||k?.suit==='spade'||k?.color==='black'?'black':null;
const nations=c=>new Set(c.alive().map(i=>c.kingdom(i))).size;
const pile=(p,k)=>(p.piles??={})[k]??=[];
const cardOpt=(c,k)=>({value:k.id,card:k.id,label:c.label(k)});
const personOpt=(c,i)=>({value:String(i),target:i,label:c.name(i)});
const playTurn=(c,i)=>c.g.turn===i&&c.g.inPlay;
const shown=(c,i)=>c.p(i).hand.map(k=>c.label(face(c,i,k))).join('、')||'无';
const turn=c=>c.g.turnSerial??(c.g.round+'/'+c.g.turn);
function* option(c,i,p,options){return options.length===1?options[0].value:yield* c.choose(i,p,options);}
function* offer(c,i,p){return (yield* c.choose(i,p,[yes,pass]))==='yes';}
function* person(c,i,seats,p,optional=false){
  if(!seats.length)return null;
  const choices=seats.map(t=>personOpt(c,t));
  if(optional)choices.push(pass);
  const s=yield* option(c,i,p,choices);
  return s==='pass'?null:Number(s);
}
function* pick(c,i,cards,p,optional=false){
  if(!cards.length)return null;
  const choices=cards.map(k=>cardOpt(c,k));
  if(optional)choices.push(pass);
  const s=yield* option(c,i,p,choices);
  return cards.find(k=>k.id===s)||null;
}
function* select(c,i,items,min,max,opts,prompt){
  const remaining=[...items],selected=[];
  while(selected.length<max && remaining.length){
    const choices=remaining.map(opts);
    if(selected.length>=min)choices.push({value:'done',label:selected.length?'完成选择':'放弃'});
    const choice=yield* option(c,i,prompt,choices);
    if(choice==='done')break;
    const index=remaining.findIndex(v=>opts(v).value===choice);
    selected.push(remaining.splice(index,1)[0]);
  }
  return selected;
}
function* strip(c,actor,owner,prompt){
  const p=c.p(owner),visible=p.equip.filter(k=>c.canDiscard(actor,owner,k));
  const hidden=p.hand.filter(k=>c.canDiscard(actor,owner,k));
  const choices=visible.map(k=>cardOpt(c,k));
  if(hidden.length)choices.unshift({value:'hidden',label:'一张随机手牌'});
  if(!choices.length)return;
  const id=yield* option(c,actor,prompt,choices);
  const k=id==='hidden'?hidden[randomInt(hidden.length)]:visible.find(k=>k.id===id);
  c.discard(k,actor);c.log(c.name(owner)+'的'+c.label(k)+'被弃置。');
  yield* c.flush();
}
const canStrip=(c,i,j)=>held(c.p(j)).some(k=>c.canDiscard(i,j,k));
function virtual(kind,cards,fields={}){
  const sole=cards.length===1?cards[0]:null;
  const colors=new Set(cards.map(color));
  return {virtual:true,kind,subcards:[...cards],suit:sole?.suit??null,rank:sole?.rank??null,color:colors.size===1?colors.values().next().value:null,...fields};
}
function fuHand(c,i){
  const p=c.p(i);
  return c.handBlocked(i)?[]:p.hand;
}
function shaPairs(c,i,{forUse=false,target=null,provider=false,response=false}={}){
  const hand=fuHand(c,i),pairs=[];
  for(let a=0;a<hand.length;a++)for(let b=a+1;b<hand.length;b++){
    const costs=[hand[a],hand[b]];
    const k=virtual('sha',costs.map(v=>face(c,i,v)),{fuhun:true});
    if(cardAllowed(c,i,k,response&&!forUse?'respond':'use')===false || c.cardAllowed?.(i,k,response&&!forUse?'respond':'use')===false)continue;
    if(!response && !playable(c,i,k))continue;
    if(response&&forUse&&!provider&&target!=null&&!playable(c,i,k,{target,noLimit:true}))continue;
    pairs.push(costs);
  }
  return pairs;
}
function* fuCard(c,i,pairs){
  const partners=new Map();
  for(const [a,b] of pairs){
    if(!partners.has(a))partners.set(a,new Set());
    if(!partners.has(b))partners.set(b,new Set());
    partners.get(a).add(b);
    partners.get(b).add(a);
  }
  const materials=yield* c.chooseCards(i,'父魂 · 选择两张手牌当杀',[...partners.keys()],{
    min:2,max:2,compatible:(a,b)=>partners.get(a).has(b)
  });
  const v=virtual('sha',materials.map(k=>face(c,i,k)),{fuhun:true});
  if(c.p(i).hand.length===2)v.lastHandFrom=i;
  return v;
}
function payFuhun(c,i,card){
  c.voice(i,'父魂');
  for(const part of card.subcards)c.remove(part);
}
export function respondOptions(c,i,kind,opts={}){
  return kind==='sha'&&c.has(i,'父魂')&&shaPairs(c,i,{...opts,response:true}).length?[{value:'skill:父魂',label:'父魂 · 两张手牌当杀'}]:[];
}
export function* respondSkill(c,i,kind,value,opts={}){
  if(value==='skill:父魂'&&kind==='sha'){
    const card=yield* fuCard(c,i,shaPairs(c,i,{...opts,response:true}));
    payFuhun(c,i,card);
    return card;
  }
  return null;
}
function handBan(c,i,k){
  const ban=c.p(i).marks.annualQianxi;
  if(!ban||ban.by!==c.g.turn||ban.turn!==turn(c)||!k)return false;
  const materials=k.subcards||(k.id?[k]:[]);
  return materials.some(v=>(c.p(i).hand.some(h=>h.id===v.id)||(!c.isPlaced(v.id)&&c.removedFromHand(i,v.id)))&&color(face(c,i,v))===ban.color);
}
export function cardAllowed(c,i,k,mode){
  if(c.p(i)?.turnMarks.jiangchiBan&&playTurn(c,i)&&k?.kind==='sha')return false;
  if(handBan(c,i,k))return false;
  return true;
}
export function armorIgnored(c,i,to){
  const ban=c.p(to)?.marks.annualQianxi;
  return !!(ban&&ban.by===i&&ban.turn===turn(c)&&c.g.turn===i&&c.p(to).equip.some(k=>cardInfo(k.kind)?.slot==='armor'&&color(k)===ban.color));
}
export function rangeBonus(c,i){return c.p(i).turnMarks.gongqi&&playTurn(c,i)?Infinity:c.has(i,'同心')?2:0;}
export function extraSlashTargets(c,i,k){return Number(c.has(i,'疠火')&&k?.kind==='sha'&&k.nature==='fire');}
export function shaLimitBonus(c,i){return Number(playTurn(c,i)&&!!c.p(i).turnMarks.jiangchiBoost);}
export function ignoresCardDistance(c,i,t,k){return playTurn(c,i)&&!!c.p(i).turnMarks.jiangchiBoost&&k?.kind==='sha';}
export function ignoresCardLimit(c,i,t,k){return k?.kind==='sha'&&playTurn(c,i)&&!!c.p(i).turnMarks.gongqi&&c.p(i).turnMarks.gongqi===k.suit;}
export function handLimitBonus(c,i){return (c.has(i,'宗室')?nations(c):0)+(c.has(i,'权计')?pile(c.p(i),'quan').length:0);}
function* fuli(c,i){
  const p=c.p(i);
  if(p.marks.fuli||p.hp>0||!(yield* offer(c,i,'伏枥 · 回复体力并将手牌补至势力数？')))return;
  const x=nations(c);p.marks.fuli=true;c.voice(i,'伏枥');
  yield* c.recover(i,Math.max(0,x-p.hp));
  if(x>p.hand.length)c.draw(i,x-p.hand.length);
  yield* c.flush();if(p.alive&&x>=3)yield* c.turnOver(i);
}
function* dangxian(c,i){
  const p=c.p(i);c.voice(i,'当先');
  yield* c.playPhase(i,{reason:'当先'});
}
function* qianxi(c,i){
  if(!(yield* offer(c,i,'潜袭 · 摸一张牌，再弃置一张牌？')))return;
  c.voice(i,'潜袭');c.draw(i,1);yield* c.flush();
  const k=yield* pick(c,i,held(c.p(i)),'潜袭 · 选择弃置的牌');
  if(!k)return;
  const hue=color(face(c,i,k));c.discard(k,i);yield* c.flush();
  const target=yield* person(c,i,other(c,i).filter(t=>c.distance(i,t)===1),'潜袭 · 选择距离为一的目标');
  if(target!==null)c.p(target).marks.annualQianxi={by:i,turn:turn(c),color:hue};
}
function partners(c,i){
  const rest=other(c,i);
  return rest.filter(t=>rest.some(s=>c.p(s).hand.length!==c.p(t).hand.length));
}
function* anxu(c,i){
  const first=yield* person(c,i,partners(c,i),'安恤 · 选择一名其他角色');
  const second=yield* person(c,i,other(c,i).filter(s=>c.p(s).hand.length!==c.p(first).hand.length),'安恤 · 选择手牌数不同的另一名其他角色');
  const [rich,poor]=[first,second].sort((a,b)=>c.p(b).hand.length-c.p(a).hand.length);
  c.p(i).turnMarks.anxu=true;c.voice(i,'安恤');
  const h=c.p(rich).hand,k=h[randomInt(h.length)];
  c.remove(k,poor);c.gain(poor,k);
  const equal=c.p(rich).hand.length===c.p(poor).hand.length;
  c.log(c.name(poor)+'以安恤获得并展示'+c.label(k)+'。');
  yield* c.flush();if(!c.p(i).alive)return;
  if(face(c,poor,k).suit!=='spade')c.draw(i,1);
  if(equal)yield* c.recover(i,1);
}
function* zhuiyi(c,i,data){
  const p=c.p(i);
  const text=c.heroes[p.hero]?.skills?.追忆;
  if(!(text||p.extraSkills?.includes('追忆'))||p.disabledSkills?.includes('追忆')||p.marks.jieNonLockedBan)return;
  const t=yield* person(c,i,c.alive().filter(s=>s!==data.source),'追忆 · 可令一名角色摸牌并回复一点体力',true);
  if(t===null)return;
  c.voice(i,'追忆');c.draw(t,c.alive().length);yield* c.flush();yield* c.recover(t,1);
}
const firstRecords=new WeakMap();
function usedFirst(c,i,k){
  const record=firstRecords.get(c.g);
  if(!record||record.turn!==turn(c))firstRecords.set(c.g,{turn:turn(c),seen:new Set(),cards:new WeakSet()});
  const current=firstRecords.get(c.g);
  if(!current.seen.has(i)){current.seen.add(i);current.cards.add(k);}
}
function* storeKills(c,i){
  const p=c.p(i);if(pile(p,'chun').length)return;
  const kills=p.hand.filter(k=>face(c,i,k).kind==='sha');
  const take=yield* c.chooseCards(i,'醇醪 · 将任意张杀置为醇',kills,{min:0});
  if(!take.length)return;
  c.voice(i,'醇醪');c.toPile(i,'chun',take);yield* c.flush();
}
function* wineAid(c,dying){
  for(const i of c.order(c.g.turn)){
    const p=c.p(i),target=c.p(dying);
    while(c.has(i,'醇醪')&&target.alive&&target.hp<=0&&pile(p,'chun').length){
      const wine=virtual('jiu',[]);
      if(c.cardAllowed(dying,wine,'use')===false||c.cardTargetAllowed(dying,dying,wine)===false)break;
      const k=yield* pick(c,i,p.piles.chun,'醇醪 · 可移去一张醇，令'+c.name(dying)+'视为使用酒',true);
      if(!k)break;
      c.voice(i,'醇醪');c.discard(k);
      const decl={card:wine,targets:[dying],ineffectiveTargets:[]};
      yield* c.hook('useCard',dying,decl);yield* c.hook('targetsSpecified',dying,decl);
      if(!decl.ineffectiveTargets.includes(dying))yield* c.recover(dying,1);
      yield* c.hook('cardFinished',dying,{card:wine,targets:[dying],discardedMaterials:[]});
      if(k.nature==='thunder')c.draw(i,2);
      if(k.nature==='fire')yield* c.recover(i,1);
      yield* c.flush();
    }
  }
}
function* gongqi(c,i){
  const k=yield* pick(c,i,held(c.p(i)),'弓骑 · 选择弃置的牌');
  c.voice(i,'弓骑');c.p(i).turnMarks.gongqi=face(c,i,k).suit;
  const equip=cardInfo(face(c,i,k).kind)?.type==='equip';
  c.discard(k,i);yield* c.flush();
  if(!equip)return;
  const t=yield* person(c,i,other(c,i).filter(t=>canStrip(c,i,t)),'弓骑 · 可弃置一名其他角色的一张牌',true);
  if(t!==null)yield* strip(c,i,t,'弓骑 · 选择弃置的牌');
}
function* jiefan(c,i){
  const p=c.p(i),t=yield* person(c,i,c.alive(),'解烦 · 选择要援助的角色');
  const attackers=c.order(c.g.turn).filter(s=>s!==t&&c.distance(s,t)<=c.range(s));
  p.marks.jiefan=true;if(c.g.round===1)p.turnMarks.jiefanRenew=true;
  c.voice(i,'解烦');
  for(const a of attackers){
    if(!c.p(a).alive||!c.p(t).alive)continue;
    const weapons=held(c.p(a)).filter(k=>cardInfo(face(c,a,k).kind)?.slot==='weapon');
    const k=yield* pick(c,a,weapons,'解烦 · 可弃置一张武器，否则令'+c.name(t)+'摸牌',true);
    if(k)c.discard(k,a);else c.draw(t,1);
    yield* c.flush();
  }
}
const tricks=Object.keys(cardNames).filter(kind=>cardInfo(kind).type==='trick'&&kind!=='wuxie');
function qiceOptions(c,i){
  const p=c.p(i);
  if(!p.hand.length||c.handBlocked(i)||(p.turnMarks.qiceCount||0)>=1+(p.marks.qiceBonus||0))return [];
  return tricks.filter(kind=>{
    const v=virtual(kind,p.hand.map(k=>face(c,i,k)));
    // 奇策支付全部手牌，火攻不能再以发动者自己的这些手牌为展示目标。
    if(kind==='huogong')return other(c,i).some(t=>playable(c,i,v,{target:t}));
    if(kind==='tiesuo')return playable(c,i,v)&&c.alive().some(t=>c.canAddTarget(i,t,v,[]));
    return playable(c,i,v);
  });
}
function* qice(c,i,kind){
  const p=c.p(i),materials=[...p.hand];
  const v=virtual(kind,materials.map(k=>face(c,i,k)));
  yield* useCard(c,i,v,{cancellable:true,confirmUse:function*(){
    c.voice(i,'奇策');p.turnMarks.qiceCount=(p.turnMarks.qiceCount||0)+1;
    for(const k of materials)c.remove(k);
    return true;
  }});
}
function* zhiyu(c,i,data){
  if(!(yield* offer(c,i,'智愚 · 摸一张牌并展示全部手牌？')))return;
  const p=c.p(i),s=data.source;c.voice(i,'智愚');c.draw(i,1);yield* c.flush();
  c.log(c.name(i)+'以智愚展示'+shown(c,i)+'。');
  const same=p.hand.length>0&&new Set(p.hand.map(k=>color(face(c,i,k)))).size===1;
  let card=null;
  if(s!=null&&c.p(s).alive){
    card=yield* pick(c,s,c.p(s).hand,'智愚 · 弃置一张手牌');
    if(card)c.discard(card,s);
  }
  yield* c.flush();
  if(!same||!p.alive)return;
  p.marks.qiceBonus=(p.marks.qiceBonus||0)+1;
  if(card&&c.g.discard.some(k=>k.id===card.id)){c.remove(card);c.gain(i,card);}
}
function* zhenlie(c,t,source,data){
  if(!(yield* offer(c,t,'贞烈 · 失去一点体力，令此牌对你无效并弃置来源的一张牌？')))return;
  c.voice(t,'贞烈');(data.ineffectiveTargets??=[]).push(t);yield* c.loseHp(t,1);
  if(c.p(t).alive&&c.p(source).alive)yield* strip(c,t,source,'贞烈 · 选择弃置的牌');
}
function* miji(c,i){
  const p=c.p(i),x=p.maxHp-p.hp;
  if(x<=0||!(yield* offer(c,i,'秘计 · 摸'+x+'张牌，然后可将等量手牌分给其他角色？')))return;
  c.voice(i,'秘计');c.draw(i,x);yield* c.flush();
  if(!p.alive||other(c,i).length===0||p.hand.length<x||!(yield* offer(c,i,'秘计 · 将'+x+'张手牌分给其他角色？')))return;
  const selected=x===1?[yield* pick(c,i,p.hand,'秘计 · 选择赠出的手牌')]:
    yield* c.chooseCards(i,'秘计 · 选择赠出的手牌',p.hand,{min:x,max:x});
  const gifts=new Map();
  for(const k of selected){
    const t=yield* person(c,i,other(c,i),'秘计 · 选择'+c.label(k)+'的受领者');
    if(!gifts.has(t))gifts.set(t,[]);gifts.get(t).push(k);
  }
  for(const list of gifts.values())for(const k of list)c.remove(k);
  for(const [t,list] of gifts)c.gain(t,...list);
  yield* c.flush();
}
function* jiangchi(c,i){
  const p=c.p(i),options=[{value:'two',label:'摸两张，本阶段不能使用或打出杀'},{value:'one',label:'摸一张'}];
  if(held(p).length)options.push({value:'boost',label:'弃置一张，本阶段杀无距离且可多用一张杀'});
  const choice=yield* c.choose(i,'将驰 · 选择效果',[...options,pass]);if(choice==='pass')return;
  c.voice(i,'将驰');
  if(choice==='boost'){
    const k=yield* pick(c,i,held(p),'将驰 · 选择弃置的牌');c.discard(k,i);p.turnMarks.jiangchiBoost=true;
  }else {p.turnMarks.jiangchiBan=choice==='two';c.draw(i,choice==='two'?2:1);}
  yield* c.flush();
}
function* quanji(c,i,n){
  const p=c.p(i);
  for(let j=0;j<n&&p.alive;j++){
    if(!(yield* offer(c,i,'权计 · 摸一张牌并将一张手牌置为权？')))continue;
    c.voice(i,'权计');c.draw(i,1);yield* c.flush();
    const k=yield* pick(c,i,p.hand,'权计 · 选择一张手牌置为权');if(k)c.toPile(i,'quan',[k]);
    yield* c.flush();
  }
}
function* paiyi(c,i,which){
  const p=c.p(i),k=yield* pick(c,i,pile(p,'quan'),'排异 · 选择要移去的权');
  p.turnMarks['paiyi'+which]=true;
  c.voice(i,'排异');c.discard(k);
  const x=Math.max(1,p.piles.quan.length);
  if(which==='draw'){
    const t=yield* person(c,i,c.alive(),'排异 · 令一名角色摸'+x+'张牌');c.draw(t,x);yield* c.flush();
  }else{
    const targets=yield* select(c,i,c.alive(),1,x,t=>personOpt(c,t),'排异 · 选择受伤角色');
    for(const t of c.order(c.g.turn).filter(s=>targets.includes(s)))yield* damage(c,i,t,1);
  }
}
function* zishouEnd(c,i){
  const p=c.p(i);if(p.turnMarks.zishouTargeted||!p.hand.length)return;
  const selected=yield* c.chooseCards(i,'自守 · 选择花色各异的手牌',p.hand,{
    min:0,max:4,compatible:(a,b)=>face(c,i,a).suit!==face(c,i,b).suit
  });
  if(selected.length){c.voice(i,'自守');for(const k of selected)c.discard(k,i);c.draw(i,selected.length);yield* c.flush();}
}
function shields(c,i,k){
  const t=cardInfo(k?.kind)?.type;
  return !!(c.has(i,'宗室')&&c.g.turn!==i&&c.p(i).hand.length>=c.handLimit(i)&&(t==='delay'||!color(k)));
}
export function activeSkills(c,i){
  const p=c.p(i),out=[];
  if(!p.alive||!playTurn(c,i))return out;
  const add=(id,label=id)=>out.push({value:'skill:'+id,label});
  if(c.has(i,'父魂')&&shaPairs(c,i).length)add('父魂','父魂 · 两张手牌当杀');
  if(c.has(i,'安恤')&&!p.turnMarks.anxu&&partners(c,i).length)add('安恤');
  if(c.has(i,'弓骑')&&!p.turnMarks.gongqi&&held(p).length)add('弓骑');
  if(c.has(i,'解烦')&&!p.marks.jiefan)add('解烦');
  if(c.has(i,'奇策'))for(const kind of qiceOptions(c,i))add('奇策:'+kind,'奇策 · '+cardNames[kind]);
  if(c.has(i,'排异')&&pile(p,'quan').length){
    if(!p.turnMarks.paiyidraw)add('排异:draw','排异 · 令一人摸牌');
    if(!p.turnMarks.paiyihit)add('排异:hit','排异 · 造成伤害');
  }
  return out;
}
export function* useSkill(c,i,id){
  if(!activeSkills(c,i).some(o=>o.value==='skill:'+id))throw new Error('当前不能发动该技能。');
  if(id==='父魂'){
    const card=yield* fuCard(c,i,shaPairs(c,i));
    yield* useCard(c,i,card,{cancellable:true,confirmUse:function*(){payFuhun(c,i,card);return true;}});
  }
  else if(id==='安恤')yield* anxu(c,i);
  else if(id==='弓骑')yield* gongqi(c,i);
  else if(id==='解烦')yield* jiefan(c,i);
  else if(id.startsWith('奇策:'))yield* qice(c,i,id.slice(3));
  else if(id.startsWith('排异:'))yield* paiyi(c,i,id.slice(3));
}
export function* heroHook(c,event,i,d={}){
  const p=c.p(i);if(!p)return;
  if(event==='beforeDeathCleanup'){yield* zhuiyi(c,i,d);return;}
  if(event==='turnEnd'){
    delete p.marks.qiceBonus;
    for(const s of p.turnMarks.fuhunGranted||[])p.extraSkills=p.extraSkills.filter(x=>x!==s);
    delete p.turnMarks.fuhunGranted;
    if(p.turnMarks.jiefanRenew){delete p.marks.jiefan;delete p.turnMarks.jiefanRenew;}
    for(const player of c.g.players)if(player.marks.annualQianxi?.by===i)delete player.marks.annualQianxi;
    return;
  }
  if(!p.alive)return;
  const has=id=>c.has(i,id),m=p.turnMarks;
  if(event==='turnStart'&&has('当先'))yield* dangxian(c,i);
  if(event==='preparePhase'){
    if(has('潜袭'))yield* qianxi(c,i);
    if(has('自立')&&!p.marks.zili&&pile(p,'quan').length>=3){
      p.marks.zili=true;c.voice(i,'自立');yield* c.recover(i,1);c.draw(i,2);yield* c.flush();yield* c.loseMaxHp(i,1);
      if(p.alive&&!p.extraSkills.includes('排异'))p.extraSkills.push('排异');
    }
  }
  if(event==='enterPlayPhase'){
    for(const key of ['anxu','gongqi','jiangchiBan','jiangchiBoost','qiceCount','paiyidraw','paiyihit'])delete m[key];
  }
  if(event==='playPhase'){
    if(d.reason==='当先'&&has('当先')&&(!p.marks.fuli||(yield* offer(c,i,'当先 · 是否失去一点体力并从弃牌堆获得杀？')))){
      yield* c.loseHp(i,1);
      const kills=c.g.discard.filter(k=>k.kind==='sha');
      if(p.alive&&kills.length){const k=kills[randomInt(kills.length)];c.remove(k);c.gain(i,k);yield* c.flush();}
    }
    if(p.alive&&has('将驰'))yield* jiangchi(c,i);
  }
  if(event==='afterPlayPhase'){
    if(has('醇醪'))yield* storeKills(c,i);
    delete m.jiangchiBan;delete m.jiangchiBoost;delete m.gongqi;
  }
  if(event==='drawPhase'&&!d.skip&&has('自守')&&(yield* offer(c,i,'自守 · 按势力数多摸牌，本回合防止你对他人造成的伤害？'))){
    c.voice(i,'自守');d.count+=nations(c);m.zishou=true;
  }
  if(event==='beforeUseTargets'&&has('疠火')&&d.card?.kind==='sha'&&(!d.card.nature||d.card.nature==='normal')){
    const options=[yes,pass];
    if(d.cancellable) options.push({value:'cancel',label:'取消用牌'});
    const pick=yield* c.choose(i,'疠火 · 将普通杀改为火杀？',options,{timeoutValue:d.cancellable?'cancel':'pass'});
    if(pick==='cancel') d.cancelled=true;
    if(pick==='yes') d.card={...d.card,nature:'fire',annualLihuo:true};
  }
  if(event==='useCard'){
    if(d.card?.annualLihuo) c.voice(i,'疠火');
    usedFirst(c,i,d.card);
  }
  if(event==='targetsSpecified'){
    if(c.g.turn===i&&d.targets?.some(t=>t!==i))m.zishouTargeted=true;
    const type=cardInfo(d.card?.kind)?.type;
    for(const t of [...new Set(d.targets||[])]){
      if(shields(c,t,d.card)){c.voice(t,'宗室');(d.ineffectiveTargets??=[]).push(t);continue;}
      if(t!==i&&c.has(t,'贞烈')&&(type==='trick'||d.card?.kind==='sha'))yield* zhenlie(c,t,i,d);
    }
  }
  if(event==='beforeTrickTarget'&&shields(c,i,d.card)){d.cancelled=true;c.voice(i,'宗室');}
  if(event==='beforeDealDamage'&&m.zishou&&i===c.g.turn&&i!==d.target)d.cancelled=true;
  if(event==='damageLanded'&&d.card?.annualLihuo)d.card.annualLihuoHit=true;
  if(event==='afterDealDamage'&&has('父魂')&&d.card?.fuhun&&playTurn(c,i)){
    const given=m.fuhunGranted??=[];
    for(const s of ['wusheng','jiePaoxiao'])if(!c.has(i,s)&&!p.extraSkills.includes(s)){p.extraSkills.push(s);given.push(s);}
  }
  if(event==='cardFinished'){
    const first=firstRecords.get(c.g)?.cards.delete(d.card);
    if(d.card?.annualLihuoHit)yield* c.loseHp(i,1);
    const remains=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(x=>x.id===k.id));
    if(first&&p.alive&&has('疠火')&&d.card?.kind==='sha'&&remains.length&&(yield* offer(c,i,'疠火 · 将本回合使用的首张杀置为醇？'))){
      c.voice(i,'疠火');c.toPile(i,'chun',remains);yield* c.flush();
    }
  }
  if(event==='recovered'){
    const ban=p.marks.annualQianxi;
    if(ban&&ban.turn===turn(c)&&ban.by===c.g.turn&&c.p(ban.by).alive){c.voice(ban.by,'潜袭');c.draw(ban.by,2);}
  }
  if(event==='dying'){if(has('伏枥'))yield* fuli(c,i);if(p.hp<=0)yield* wineAid(c,i);}
  if(event==='afterDamage'){
    if(has('智愚'))yield* zhiyu(c,i,d);
    if(has('权计'))yield* quanji(c,i,d.amount);
  }
  if(event==='afterGainCards'){
    for(const s of new Set(d.origins||[]))if(s!=null&&s!==i&&c.has(s,'权计'))yield* quanji(c,s,1);
  }
  if(event==='endPhase'){
    if(has('秘计'))yield* miji(c,i);
    if(has('自守'))yield* zishouEnd(c,i);
  }
}
export const extraSkillTexts={排异:'排异：出牌阶段两项各限一次，移去一张权，令一名角色摸X张牌，或对至多X名角色各造成一点伤害。X为剩余权数，至少为一。'};
export function publicState(g,p,viewer){
  const marks=[],piles=[];
  if(p.marks.fuli)marks.push('伏枥已发动');
  if(p.marks.jiefan)marks.push('解烦已发动');
  if(p.marks.zili)marks.push('自立已觉醒');
  if(p.marks.annualQianxi)marks.push('潜袭 · '+(p.marks.annualQianxi.color==='red'?'红色':'黑色')+'手牌受限');
  if(p.piles?.quan?.length){marks.push('权 ×'+p.piles.quan.length);if(viewer===p.seat)piles.push({label:'权',cards:p.piles.quan});}
  if(p.piles?.chun?.length){marks.push('醇 ×'+p.piles.chun.length);piles.push({label:'醇',cards:p.piles.chun});}
  return {marks,piles};
}
