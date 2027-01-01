import { randomInt } from 'node:crypto';
import { cardInfo, damage, isRed, judge, playable, useCard } from '../../../src/game/cards/index.mjs';
import { active, ask, discard, drawOne, field, give, inRange, many, manySeats, others, own, owners, perTurn, pick, seat, show, smallest, top, virtual, zone } from '../shared.mjs';

const choices = list => list.map(value=>({value,label:value}));
const shaKinds = {sha:['sha','normal'],firesha:['sha','fire'],thundersha:['sha','thunder'],tao:['tao'],jiu:['jiu'],shan:['shan']};
const basicNames = {sha:'杀',firesha:'火杀',thundersha:'雷杀',tao:'桃',jiu:'酒',shan:'闪'};
const weapon = card => cardInfo(card.kind)?.slot==='weapon';
const basicCard = name => virtual(shaKinds[name][0],[],shaKinds[name][1]);
const faced = (c,s,k) => c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const ink = (c,s) => own(c.p(s)).filter(k=>{const f=faced(c,s,k);return !isRed(f) && cardInfo(f.kind)?.type!=='basic';});
const shaHand = (c,s) => c.p(s).hand.filter(k=>faced(c,s,k).kind==='sha');
const ready = (c,s,id) => c.has(s,id) && !c.p(s).turnMarks[id];
const battleCards = (c,s) => c.p(s).hand.filter(k=>!perTurn(c,s).qinwangCards?.includes(k.id));
const hasOther = (c,s) => others(c,s).length>0;
const needInk = (c,s,name) => !perTurn(c,s).huomo?.includes(shaKinds[name][0]);
function inkPlayable(c,s,name,material,opts={}){
  const p=c.p(s),equipment=p.equip;
  if(!equipment.includes(material))return playable(c,s,basicCard(name),opts);
  p.equip=equipment.filter(k=>k!==material);
  try{return playable(c,s,basicCard(name),opts);}finally{p.equip=equipment;}
}
function* payInk(c,s,name,card){
  c.voice(s,'活墨');top(c,[card]);(perTurn(c,s).huomo??=[]).push(shaKinds[name][0]);
  yield* c.flush();
}
function* useInk(c,s,name,active=false){
  const candidates=ink(c,s).filter(k=>!active||inkPlayable(c,s,name,k));
  const material=yield* pick(c,s,candidates,'活墨 · 选择置于牌堆顶的黑色非基本牌');
  if(!material)return null;
  const card=basicCard(name);
  if(active){
    return yield* useCard(c,s,card,{cancellable:true,targetFilter:t=>inkPlayable(c,s,name,material,{target:t}),
      confirmUse:function*(){yield* payInk(c,s,name,material);return true;}
    });
  }
  yield* payInk(c,s,name,material);
  return card;
}
export function activeSkills(c,s){
  const p=c.p(s), out=[];
  const add=(id,when)=>{if(ready(c,s,id)&&when)out.push(active(id));};
  add('明鉴',p.hand.length&&hasOther(c,s));add('怃戎',p.hand.length&&others(c,s).some(t=>c.p(t).hand.length));
  add('勤王',others(c,s).some(t=>c.kingdom(t)==='蜀'));add('宴诛',hasOther(c,s));add('安国',hasOther(c,s));
  if(c.has(s,'怀异')&&p.hand.length&&(p.turnMarks.huaiyiUses||0)<(p.turnMarks.huaiyiTwice?2:1))out.push(active('怀异'));
  if(c.has(s,'战绝')&&(p.turnMarks.zhanjueDraw||0)<3&&battleCards(c,s).length&&playable(c,s,virtual('juedou',battleCards(c,s))))out.push(active('战绝'));
  if(c.has(s,'燕语')&&shaHand(c,s).length)out.push(active('燕语','燕语 · 重铸一张杀'));
  if(c.has(s,'活墨'))for(const k of ['sha','firesha','thundersha','tao','jiu'])if(needInk(c,s,k)&&ink(c,s).some(material=>inkPlayable(c,s,k,material)))out.push(active('活墨/'+k,'活墨 · '+basicNames[k]));
  return out;
}
export function respondOptions(c,s,kind,opts={}){
  const result=[];
  if(kind==='shan'&&c.has(s,'饰非')&&!opts.shifeiFailed)result.push(active('饰非'));
  if((!opts.forUse&&!opts.useDodge)||!c.has(s,'活墨')||!ink(c,s).length) return result;
  const names=kind==='sha'?['sha','firesha','thundersha']:kind==='tao'&&opts.selfWine?['tao','jiu']:[kind];
  for(const name of names)if(shaKinds[name]&&needInk(c,s,name)&&c.cardAllowed(s,basicCard(name),opts.forUse||opts.useDodge?'use':'respond'))result.push(active('活墨/'+name,'活墨 · '+basicNames[name]));
  return result;
}
export function* respondSkill(c,s,kind,val,opts={}){
  if(val.startsWith('skill:活墨/'))return yield* useInk(c,s,val.split('/')[1]);
  if(val!=='skill:饰非')return null;
  c.voice(s,'饰非');const current=c.g.turn;c.draw(current,1);yield* c.flush();
  const max=Math.max(...c.alive().map(t=>c.p(t).hand.length));const leaders=c.alive().filter(t=>c.p(t).hand.length===max);
  if(leaders.length===1&&leaders[0]===current){opts.shifeiFailed=true;return null;}
  const t=yield* seat(c,s,leaders.filter(t=>field(c,s,t).length),'饰非 · 弃置手牌数最多者的一张牌');
  if(t==null){opts.shifeiFailed=true;return null;}
  const k=yield* zone(c,s,t,'饰非 · 选择弃置的牌');c.discard(k,s);yield* c.flush();return virtual('shan');
}
function* mingjian(c,s){
  const target=yield* seat(c,s,others(c,s),'明鉴 · 将所有手牌交给一名其他角色');
  give(c,s,target,[...c.p(s).hand]);(c.p(target).marks.mingjianPending??=[]).push(s);yield* c.flush();
}
function* huiTuo(c,s,amount){
  const t=yield* seat(c,s,c.alive(),'恢拓 · 可选择一名角色进行判定',true);if(t==null)return;
  c.voice(s,'恢拓');const result=yield* judge(c,t,'恢拓');if(!result||!c.p(t).alive)return;
  if(isRed(result))yield* c.recover(t);else c.draw(t,amount);yield* c.flush();
}
function* xingshuai(c,s){
  const allies=c.order(s).filter(t=>t!==s&&c.kingdom(t)==='魏');const p=c.p(s);
  if(!allies.length||p.marks.xingshuaiUsed||!(yield* ask(c,s,'兴衰 · 是否请求魏势力角色救援？')))return;
  c.voice(s,'兴衰');p.marks.xingshuaiUsed=true;p.marks.xingshuaiAllies=[];
  for(const t of allies)if(c.p(t).alive&&(yield* ask(c,t,'兴衰 · 令主公回复1点体力，并于濒死结算后承担1点伤害？'))){p.marks.xingshuaiAllies.push(t);yield* c.recover(s);}
}
function* qingxi(c,s,d){
  for(const t of [...d.targets]){
    if(t===s||!c.p(t).alive||!(yield* ask(c,s,'倾袭 · 是否对'+c.name(t)+'发动？')))continue;
    c.voice(s,'倾袭');const blade=c.p(s).equip.find(weapon);const n=Math.min(blade?4:2,others(c,s).filter(to=>inRange(c,s,to)).length);
    const may=c.p(t).hand.length>=n;
    const pay=may&&(yield* c.choose(t,'倾袭 · 弃置'+n+'张手牌并弃置武器，或令此牌伤害增加',choices(['弃牌','加伤'])))==='弃牌';
    if(pay){const materials=yield* many(c,t,c.p(t).hand,'倾袭 · 选择要弃置的手牌',n,n);discard(c,materials,t);if(blade&&c.canDiscard(t,s,blade))c.discard(blade,t);yield* c.flush();continue;}
    (d.card.qingxiTargets??=[]).push(t);const card=yield* judge(c,t,'倾袭');if(card&&isRed(card))(d.card.annualNoResponse??=[]).push(t);
  }
}
function* qinwang(c,s){
  const allies=[];for(const t of c.order(s).filter(t=>t!==s&&c.kingdom(t)==='蜀')){
    const k=yield* pick(c,t,shaHand(c,t),'勤王 · 可以交给主公一张杀',true);if(!k)continue;
    give(c,t,s,[k]);(perTurn(c,s).qinwangCards??=[]).push(k.id);allies.push(t);yield* c.flush();
  }
  if(allies.length&&(yield* ask(c,s,'勤王 · 令所有响应的角色各摸一张牌？'))){for(const t of allies)if(c.p(t).alive)c.draw(t,1);yield* c.flush();}
}
function* zhanjue(c,s){
  const cards=battleCards(c,s);if(!cards.length)return;
  const duel=virtual('juedou',cards);duel.zhanjueOwner=s;duel.zhanjueVictims=[];
  yield* useCard(c,s,duel,{cancellable:true,confirmUse:function*(){
    c.voice(s,'战绝');
    for(const k of cards)c.remove(k);
    return true;
  }});
}
function* wuro(c,s){
  const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'怃戎 · 选择同时展示手牌的角色');
  const a=yield* pick(c,s,c.p(s).hand,'怃戎 · 选择自己的手牌');const b=yield* pick(c,t,c.p(t).hand,'怃戎 · 选择自己的手牌');if(!a||!b)return;
  show(c,s,[a]);show(c,t,[b]);const slash=faced(c,s,a).kind==='sha',dodge=faced(c,t,b).kind==='shan';
  if(slash&&!dodge)yield* damage(c,s,t);else if(!slash&&dodge){const k=yield* zone(c,s,t,'怃戎 · 获得一张牌',{gain:true});if(k)give(c,t,s,[k],s);yield* c.flush();}
}
function* yanzhu(c,s){
  const t=yield* seat(c,s,others(c,s),'宴诛 · 选择一名其他角色'),p=c.p(t);const options=[];
  if(!c.p(s).marks.yanzhuChanged){if(own(p).length)options.push('弃牌得诛');if(p.equip.length)options.push('交出装备');}
  if(options.length){const answer=options.length===1?options[0]:yield* c.choose(t,'宴诛 · 请选择',choices(options));
    if(answer==='交出装备'){give(c,t,s,[...p.equip]);c.p(s).marks.yanzhuChanged=true;yield* c.flush();return;}
    const k=yield* pick(c,t,own(p),'宴诛 · 弃一张牌');c.discard(k,t);yield* c.flush();
  } else if(!c.p(s).marks.yanzhuChanged)return;
  p.marks.yanzhuMark=true;
}
function* xingxue(c,s){
  const p=c.p(s),n=(c.has(s,'宴诛')&&!p.marks.yanzhuChanged)?p.hp:p.maxHp;
  const chosen=yield* manySeats(c,s,c.alive(),'兴学 · 选择依次摸牌者',Math.max(0,n));if(!chosen.length)return;
  c.voice(s,'兴学');const ordered=c.order(c.g.turn).filter(t=>chosen.includes(t));for(const t of ordered)if(c.p(t).alive){c.draw(t,1);yield* c.flush();}
  for(const t of ordered){const to=c.p(t);if(to.alive&&to.hand.length>to.hp){const k=yield* pick(c,t,own(to),'兴学 · 将一张牌置于牌堆顶');if(k)top(c,[k]);yield* c.flush();}}
}
function* anguoPart(c,t,n){
  const p=c.p(t);if(!p.alive)return false;
  const count=[q=>q.hand.length,q=>q.hp,q=>q.equip.length][n];if(!smallest(c,t,count))return false;
  if(n===0)c.draw(t,1);
  else if(n===1){if(p.hp>=p.maxHp)return false;yield* c.recover(t);}
  else {
    const eligible=c.g.deck.filter(k=>cardInfo(k.kind)?.type==='equip'&&c.canEquip(t,k)&&playable(c,t,k));
    if(!eligible.length)return false;
    const k=eligible[randomInt(eligible.length)];yield* useCard(c,t,k,{fromPile:[k]});
  }
  yield* c.flush();return true;
}
function* anguo(c,s){
  const target=yield* seat(c,s,others(c,s),'安国 · 选择一名其他角色'),applied=[];
  for(let n=0;n<3;n++)applied.push(yield* anguoPart(c,target,n));
  for(let n=0;n<3;n++)if(!applied[n])applied[n]=yield* anguoPart(c,s,n);
  if(applied.every(Boolean)&&c.p(s).alive){const ks=yield* many(c,s,own(c.p(s)),'安国 · 可重铸任意张牌',0);discard(c,ks,s);if(ks.length)c.draw(s,ks.length);yield* c.flush();}
}
function* yaoming(c,s){
  const used=perTurn(c,s).yaoming??=[];const opts=[];
  if(others(c,s).some(t=>c.p(t).hand.length)&&!used.includes('弃手牌'))opts.push('弃手牌');
  if(hasOther(c,s)&&!used.includes('摸牌'))opts.push('摸牌');
  if(c.alive().some(t=>own(c.p(t)).length)&&!used.includes('弃后摸牌'))opts.push('弃后摸牌');
  if(!opts.length)return;const choice=yield* c.choose(s,'邀名 · 可选择一项',[...choices(opts),{value:'pass',label:'不发动'}]);if(choice==='pass')return;
  used.push(choice);c.voice(s,'邀名');
  if(choice==='弃手牌'){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'邀名 · 弃置谁的手牌？');const k=yield* zone(c,s,t,'邀名 · 弃置一张手牌',{equip:false});if(k)c.discard(k,s);}
  if(choice==='摸牌'){const t=yield* seat(c,s,others(c,s),'邀名 · 令谁摸牌？');c.draw(t,1);}
  if(choice==='弃后摸牌'){const t=yield* seat(c,s,c.alive().filter(t=>own(c.p(t)).length),'邀名 · 选择弃牌并摸牌的角色');const ks=yield* many(c,t,own(c.p(t)),'邀名 · 选择至多两张牌',0,2);discard(c,ks,t);if(ks.length)c.draw(t,ks.length);}
  yield* c.flush();
}
function* huaiyi(c,s){
  const p=c.p(s);p.turnMarks.huaiyiUses=(p.turnMarks.huaiyiUses||0)+1;show(c,s,p.hand);
  const red=p.hand.filter(k=>isRed(faced(c,s,k)));
  if(!red.length||red.length===p.hand.length){p.turnMarks.huaiyiTwice=true;c.draw(s,1);yield* c.flush();return;}
  const choice=yield* c.choose(s,'怀异 · 选择弃置的颜色',choices(['红色','黑色']));const ks=p.hand.filter(k=>isRed(faced(c,s,k))===(choice==='红色'));
  discard(c,ks,s);yield* c.flush();let count=0;
  const targets=yield* manySeats(c,s,others(c,s).filter(t=>own(c.p(t)).length),'怀异 · 选择要获得牌的角色',ks.length);
  for(const t of c.order(c.g.turn).filter(t=>targets.includes(t))){const k=yield* zone(c,s,t,'怀异 · 获得一张牌',{gain:true});if(k){give(c,t,s,[k],s);count++;yield* c.flush();}}
  if(count>1&&p.alive)yield* c.loseHp(s);
}
const actions={明鉴:mingjian,勤王:qinwang,怃戎:wuro,宴诛:yanzhu,安国:anguo,怀异:huaiyi,战绝:zhanjue};
export function* useSkill(c,s,id){
  if(id.startsWith('活墨/')){yield* useInk(c,s,id.split('/')[1],true);return true;}
  if(id==='燕语'){const k=yield* pick(c,s,shaHand(c,s),'燕语 · 选择重铸的杀');if(k){c.voice(s,id);c.discard(k,s);c.draw(s,1);c.p(s).turnMarks.yanyuRecast=(c.p(s).turnMarks.yanyuRecast||0)+1;yield* c.flush();}return true;}
  if(!actions[id])return false;
  if(id!=='战绝'&&id!=='怀异')c.p(s).turnMarks[id]=true;
  if(id!=='战绝')c.voice(s,id);
  yield* actions[id](c,s);return true;
}
export function effectiveCard(c,s,k,area){
  if(area==='hand'&&k?.kind==='shan'&&c.has(s,'矢志')&&c.p(s).hp===1)return {...k,kind:'sha',name:'杀',originalKind:k.originalKind||'shan',shizhiOwner:s};
  return k;
}
export const distanceBonus=(c,s)=>c.has(s,'千驹')?-Math.max(0,c.p(s).maxHp-c.p(s).hp):0;
export const attackRangeIncludes=(c,s,t)=>s!==t&&c.kingdom(s)==='吴'&&owners(c,'诏缚').some(owner=>owner!==s&&c.distance(owner,t)===1);
const boosted=(c,s)=>c.g.turn===s?(c.p(s).turnMarks.mingjianGivers?.length||0):0;
export function handLimitBonus(c,s){
  const p=c.p(s), base=p.turnMarks.jigong?.damage ?? p.turnMarks.jigongLimit;
  return boosted(c,s)+(c.g.turn===s&&base!=null?base-Math.max(p.hp,0):0);
}
export const shaLimitBonus=(c,s)=>c.g.inPlay?boosted(c,s):0;
export function publicState(game,p){return {marks:[...(p.marks.yanzhuMark?['诛']:[]),...(p.marks.yanzhuChanged?['宴诛已修改']:[]),...(p.marks.mingjianPending?.length?['明鉴 · 下回合']:[])]};}
function* afterPlay(c,s){
  const p=c.p(s),j=p.turnMarks.jigong;
  if(j){
    p.turnMarks.jigongLimit=j.damage;delete p.turnMarks.jigong;
    if(j.damage>=j.draw&&p.alive)yield* c.recover(s);
  }
  const n=Math.min(3,p.turnMarks.yanyuRecast||0);if(!n||!c.has(s,'燕语'))return;
  const t=yield* seat(c,s,c.alive().filter(t=>c.gender(t)==='male'),'燕语 · 可令一名男性角色摸'+n+'张牌',true);if(t!=null){c.voice(s,'燕语');c.draw(t,n);yield* c.flush();}
}
function* afterEnd(c,s){
  if(c.has(s,'兴学'))yield* xingxue(c,s);
  for(const x of owners(c,'樵拾')){
    if(x===s||c.p(s).hand.length!==c.p(x).hand.length)continue;
    while(c.p(s).alive&&c.p(x).alive&&(yield* ask(c,x,'樵拾 · 与'+c.name(s)+'各摸一张牌？'))){
      c.voice(x,'樵拾');const a=drawOne(c,x),b=drawOne(c,s);yield* c.flush();
      if(!a||!b||c.cardFace(x,a).suit!==c.cardFace(s,b).suit)break;
    }
  }
}
function* targets(c,s,d){
  if(c.has(s,'倾袭')&&['sha','juedou'].includes(d.card.kind))yield* qingxi(c,s,d);
  if(!c.g.inPlay||c.g.turn!==s||c.p(s).turnMarks.zuodingHurt||d.card.suit!=='spade'||!d.targets.length)return;
  for(const x of owners(c,'佐定')){
    if(x===s)continue;
    const t=yield* seat(c,x,d.targets.filter(t=>c.p(t).alive),'佐定 · 可令此牌的一名目标摸一张牌',true);
    if(t!=null){c.voice(x,'佐定');c.draw(t,1);yield* c.flush();}
  }
}
export function* heroHook(c,event,s,d={}){
  const p=c.p(s),m=p.turnMarks,card=d.card;
  if(event==='turnBeginning'){delete p.marks.yanzhuMark;m.mingjianGivers=p.marks.mingjianPending||[];delete p.marks.mingjianPending;return;}
  if(event==='enterPlayPhase'){
    for(const k of ['明鉴','勤王','怃戎','宴诛','安国','huaiyiUses','huaiyiTwice','yanyuRecast','zhanjueDraw','zuodingHurt'])delete m[k];
    if(c.has(s,'急攻')){const n=Number(yield* c.choose(s,'急攻 · 选择摸牌数量',[{value:'0',label:'不发动'},...['1','2','3'].map(v=>({value:v,label:'摸'+v+'张'}))]));if(n){c.voice(s,'急攻');m.jigong={draw:n,damage:0};c.draw(s,n);yield* c.flush();}}
  }
  if(event==='afterPlayPhase')yield* afterPlay(c,s);
  if(event==='endPhase')yield* afterEnd(c,s);
  if(event==='dying'&&c.has(s,'兴衰'))yield* xingshuai(c,s);
  if((event==='quitDying'||event==='death')&&p.marks.xingshuaiAllies){const pay=p.marks.xingshuaiAllies;delete p.marks.xingshuaiAllies;for(const t of pay)if(c.p(t).alive)yield* damage(c,null,t);}
  if(event==='targetsSpecified')yield* targets(c,s,d);
  if(event==='slashTarget'&&card?.annualNoResponse?.includes(d.target))d.unavoidable=true;
  if(event==='beforeDealDamage'&&!d.chain&&card?.qingxiTargets?.includes(d.target))d.amount++;
  if(event==='beforeDamage'&&p.marks.yanzhuMark){delete p.marks.yanzhuMark;d.amount++;}
  if(event==='damageLanded'){
    if(c.g.inPlay){const current=c.p(c.g.turn);current.turnMarks.zuodingHurt=true;if(d.source===c.g.turn&&current.turnMarks.jigong)current.turnMarks.jigong.damage+=d.amount;}
    if(card?.zhanjueOwner!=null&&!card.zhanjueVictims.includes(s))card.zhanjueVictims.push(s);
  }
  if(event==='afterDamage'){
    if(c.has(s,'恢拓'))yield* huiTuo(c,s,d.amount);
    if(c.has(s,'邀名'))yield* yaoming(c,s);
  }
  if(event==='afterDealDamage'){
    if(card?.shizhiOwner===s&&c.has(s,'矢志')){c.voice(s,'矢志');yield* c.recover(s);}
    if(c.has(s,'邀名'))yield* yaoming(c,s);
    if(c.g.turn===s&&m.mingjianGivers?.length&&!m.mingjianTriggered){m.mingjianTriggered=true;for(const owner of m.mingjianGivers)if(c.p(owner).alive)yield* huiTuo(c,owner,d.amount);}
  }
  if(event==='cardFinished'&&card){
    delete card.qingxiTargets;
    if(card.zhanjueOwner===s&&p.alive){const draws=[s,...card.zhanjueVictims];for(const t of draws)if(c.p(t).alive){c.draw(t,1);if(t===s)m.zhanjueDraw=(m.zhanjueDraw||0)+1;yield* c.flush();}}
  }
}
