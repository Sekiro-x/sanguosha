import {cardInfo,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,face,gainRandom,gainSkill,give,many,manySeats,materials,noResponse,others,own,owners,pick,seat,virtual,zone} from '../../qunyinghuicui/expansion-shared.mjs';
import {fuhanPool} from './fuhan-pool.mjs';

const suits=['spade','heart','club','diamond'];
const damaging=k=>['sha','juedou','huogong','nanman','wanjian'].includes(k?.kind);
const turn=(c,s)=>{const p=c.p(s);if(p.marks.qfTurn?.serial!==(c.g.turnSerial||0))p.marks.qfTurn={serial:c.g.turnSerial||0};return p.marks.qfTurn;};
const hasMark=(c,s)=>Math.max(0,c.p(s).marks.qfBaoli||0);
const addBaoli=(c,s,n=1)=>c.p(s).marks.qfBaoli=Math.min(3,hasMark(c,s)+n);
const gained=(p,id)=>p.extraSkills?.includes(id);
const freeWushuo=(c,s,k)=>materials(k).some(x=>c.p(s).marks.qfWushuoCards?.includes(x.id));

export const extraSkillTexts={
 qfDangxian:'当先：锁定技，回合开始时，你执行一个额外的出牌阶段，然后此阶段开始时，你可以失去1点体力并从弃牌堆中获得一张【杀】。',
};
export const skillState={
 qfZhengnan:['marks.qfZhengnanSeen'],qfXiefang:[],
 qfFalu:['marks.qfFalu'],qfZhenyi:['marks.qfZhenyiSuits','marks.qfDianhuaCount'],qfDianhua:[],
 qfXionghuo:['marks.qfBaoli'],qfShajue:[],
 qfLingren:['marks.qfTurn.lingren','marks.qfLingrenLoans'],qfFujian:[],
 qfShanjia:['marks.qfEquipmentLost','turnMarks.qfShanjiaSlash','turnMarks.qfShanjiaDistance'],
 qfFanghun:['marks.qfMeiying'],qfFuhan:['marks.qfFuhan'],
 qfWushuo:['marks.qfTurn.wushuoDisabled'],qfHeming:['marks.qfHemingPartner','marks.qfHemingRound'],
 qfDangxian:[],
};

function* zhengnan(c,s,target){
 const p=c.p(s),seen=p.marks.qfZhengnanSeen??=[];
 if(seen.includes(target)||!(yield* ask(c,s,'征南 · 回复体力、摸牌并获得技能？')))return;
 seen.push(target);c.voice(s,'qfZhengnan');yield* c.recover(s);
 const choices=['wusheng','qfDangxian','制蛮'].filter(id=>!c.has(s,id));
 c.draw(s,choices.length?1:3);yield* c.flush();
 if(choices.length&&p.alive){const id=choices.length===1?choices[0]:yield* c.choose(s,'征南 · 选择获得的技能',choices.map(value=>({value,label:{wusheng:'武圣',qfDangxian:'当先','制蛮':'制蛮'}[value]})));gainSkill(c,s,id);}
}

function* falu(c,s,cards){
 const p=c.p(s);
 for(const k of cards){
  if(!p.alive)break;
  const history=p.marks.qfFalu??=[];history.push(face(c,s,k).suit);if(history.length>3)history.shift();
  if(history.length!==3||history.some(v=>!suits.includes(v)))continue;
  const n=new Set(history).size;if(n!==1&&n!==3)continue;
  c.voice(s,'qfFalu');const same=history[0];p.marks.qfFalu=[];
  if(c.has(s,'qfZhenyi')){c.voice(s,'qfZhenyi');if(n===1){const unlocked=p.marks.qfZhenyiSuits??=[];if(!unlocked.includes(same))unlocked.push(same);}else p.marks.qfDianhuaCount=Math.min(5,(p.marks.qfDianhuaCount||0)+1);}
  if(n===1){for(const suit of suits.filter(v=>v!==same))yield* gainRandom(c,s,k=>k.suit===suit);}
  else {const target=yield* seat(c,s,c.alive(),'法箓 · 可令一名角色回复或失去体力',true);if(target!=null){const mode=yield* c.choose(s,'法箓 · 选择效果',[{value:'recover',label:'回复1点体力'},{value:'lose',label:'失去1点体力'}]);if(mode==='recover')yield* c.recover(target);else yield* c.loseHp(target);}}
 }
}
function* dianhua(c,s){
 if(!(yield* ask(c,s,'点化 · 观看牌堆顶并获得一张牌？')))return;
 c.voice(s,'qfDianhua');const cards=[];
 for(let n=0;n<1+(c.p(s).marks.qfDianhuaCount||0);n++){const k=c.takeTop();if(k)cards.push(k);}
 if(!cards.length)return;
 const chosen=yield* pick(c,s,cards,'点化 · 选择获得的牌');c.gain(s,chosen);cards.splice(cards.indexOf(chosen),1);
 const ordered=[];while(cards.length){const k=yield* pick(c,s,cards,'点化 · 按从顶到底顺序排列剩余牌');ordered.push(k);cards.splice(cards.indexOf(k),1);}
 c.g.deck.push(...ordered.reverse());yield* c.flush();
}

function* xionghuo(c,s){
 const target=yield* seat(c,s,others(c,s).filter(t=>!hasMark(c,t)),'凶镬 · 交给一名其他角色一个暴戾标记');
 if(target==null)return;c.p(s).marks.qfBaoli--;addBaoli(c,target);c.voice(s,'qfXionghuo');
}
function* punishBaoli(c,target){
 if(!hasMark(c,target))return;
 const sources=owners(c,'qfXionghuo').filter(s=>s!==target);if(!sources.length)return;
 c.p(target).marks.qfBaoli=0;
 for(const source of sources){
  if(!c.p(target).alive)break;c.voice(source,'qfXionghuo');
  const effect=c.random(3);
  if(effect===0){(turn(c,target).baoliSlashBan??=[]).push(source);yield* damage(c,source,target,1,'fire');}
  else if(effect===1){turn(c,target).baoliHandMinus=(turn(c,target).baoliHandMinus||0)+1;yield* c.loseHp(target);}
  else for(let i=0;i<2&&own(c.p(target)).length;i++){const cards=own(c.p(target));give(c,target,source,[cards[c.random(cards.length)]],source);yield* c.flush();}
 }
}
function* shajue(c,s,target,d){
 c.voice(s,'qfShajue');addBaoli(c,s);
 if(c.p(target).hp>-1||!d.card)return;
 const cards=materials(d.card).filter(k=>!c.isPlaced(k.id)||c.g.discard.some(x=>x.id===k.id));
 for(const k of cards)c.remove(k,s);if(cards.length)c.gain(s,...cards);yield* c.flush();
}

function* lingren(c,s,d){
 if(turn(c,s).lingren||!damaging(d.card))return;
 const target=yield* seat(c,s,d.targets.filter(t=>t!==s&&c.p(t).alive),'凌人 · 可猜测一名目标的手牌类别',true);if(target==null)return;
 turn(c,s).lingren=true;c.voice(s,'qfLingren');let correct=0;
 const present=new Set(c.p(target).hand.map(k=>category(face(c,target,k))));
 for(const [type,label]of [['basic','基本牌'],['trick','锦囊牌'],['equip','装备牌']]){
  const value=yield* c.choose(s,'凌人 · 其手牌中是否有'+label+'？',[{value:'yes',label:'有'+label},{value:'no',label:'没有'+label}]);
  if((value==='yes')===present.has(type))correct++;
 }
 c.log(c.name(s)+'的凌人猜对了'+correct+'项。');
 if(correct>=1)(d.card.qfLingrenTargets??=[]).push(target);
 if(correct>=2){c.draw(s,2);yield* c.flush();}
 if(correct===3){const loans=c.p(s).marks.qfLingrenLoans??=[];for(const id of ['jieJianxiong','xingshang'])if(!c.has(s,id)){gainSkill(c,s,id);loans.push(id);}}
}
function* fujian(c,s){
 let targets=others(c,s).filter(t=>c.p(t).hand.length);if(!targets.length)return;
 const sizes=targets.map(t=>c.p(t).hand.length);
 if(new Set(sizes).size>1){const max=Math.max(...c.alive().map(t=>c.p(t).hand.length));targets=targets.filter(t=>c.p(t).hand.length<max);}
 if(!targets.length)return;const target=targets[c.random(targets.length)];c.voice(s,'qfFujian');
 yield* c.choose(s,'伏间 · '+c.name(target)+'的手牌：'+c.p(target).hand.map(k=>c.label(face(c,target,k))).join('、'),[{value:'ok',label:'已查看'}]);
}
function* shanjia(c,s){
 if(!(yield* ask(c,s,'缮甲 · 摸三张牌并弃牌？')))return;c.voice(s,'qfShanjia');c.draw(s,3);yield* c.flush();
 const pool=own(c.p(s)).filter(k=>c.canDiscard(s,s,k)),n=Math.min(pool.length,Math.max(0,3-(c.p(s).marks.qfEquipmentLost||0)));
 const chosen=n?yield* many(c,s,pool,'缮甲 · 选择弃置的牌',n,n):[],types=chosen.map(k=>category(face(c,s,k)));
 discard(c,chosen,s);yield* c.flush();
 if(!types.includes('basic'))c.p(s).turnMarks.qfShanjiaSlash=true;
 if(!types.includes('trick'))c.p(s).turnMarks.qfShanjiaDistance=true;
 if(types.every(v=>v==='equip')){const k=virtual('sha');if(playable(c,s,k,{noLimit:true}))yield* useCard(c,s,k,{noLimit:true,cancellable:true});}
}

function fanghunMaterials(c,s,kind,opts={}){
 if(!c.has(s,'qfFanghun')||!(c.p(s).marks.qfMeiying>0))return [];
 const original=kind==='sha'?'shan':'sha';
 return c.p(s).hand.filter(k=>face(c,s,k).kind===original&&c.cardAllowed(s,virtual(kind,[face(c,s,k)]),opts.forUse?'use':'respond'));
}
function* fanghun(c,s,kind,opts={}){
 const list=fanghunMaterials(c,s,kind,opts),k=yield* pick(c,s,list,'芳魂 · 将'+(kind==='sha'?'闪当杀':'杀当闪'));if(!k)return null;
 const result=virtual(kind,[face(c,s,k)]);
 if(opts.play){
  yield* useCard(c,s,result,{cancellable:true,conversionSkill:'qfFanghun',confirmUse:function*(){c.p(s).marks.qfMeiying--;c.remove(k);c.draw(s,1);yield* c.flush();return true;}});return result;
 }
 c.p(s).marks.qfMeiying--;c.voice(s,'qfFanghun');c.remove(k);c.draw(s,1);yield* c.flush();return result;
}
export function fuhanCandidates(c){
 const aliases={'卧龙诸葛':'卧龙诸葛亮'};
 return fuhanPool.map(name=>({name,hero:c.heroes[name]||c.heroes[aliases[name]]})).filter(x=>x.hero);
}
function* fuhan(c,s){
 const p=c.p(s);if(p.marks.qfFuhan||!(p.marks.qfMeiying>0)||!(yield* ask(c,s,'扶汉 · 消耗所有梅影，摸牌并获得蜀将技能？')))return;
 p.marks.qfFuhan=true;c.voice(s,'qfFuhan');const n=p.marks.qfMeiying;p.marks.qfMeiying=0;c.draw(s,n);yield* c.flush();
 const pool=fuhanCandidates(c),offered=[];
 for(let i=0,n=Math.max(4,c.alive().length);i<n&&pool.length;i++)offered.push(...pool.splice(c.random(pool.length),1));
 const options=new Map();
 for(const {name,hero}of offered)for(const [id,text]of Object.entries(hero.skills))if(!/限定技|主公技|觉醒技/.test(text)&&!c.has(s,id)&&!options.has(id))options.set(id,{value:id,label:name+' · '+text.split('：')[0]});
 for(let i=0;i<2&&options.size;i++){const id=yield* c.choose(s,'扶汉 · 可获得技能（'+(i+1)+'/2）',[...options.values(),{value:'pass',label:'不再获得'}]);if(id==='pass')break;gainSkill(c,s,id);options.delete(id);}
 if(p.alive&&c.alive().every(t=>c.p(t).hp>=p.hp))yield* c.recover(s);
}

function fieldMoves(c){
 const options=[];
 for(const from of c.alive())for(const card of [...c.p(from).equip,...c.p(from).judges])for(const to of others(c,from)){
  const equip=c.p(from).equip.includes(card),slot=c.equipmentSlot(card);
  if(equip?c.canEquip(to,card)&&c.p(to).equip.filter(k=>c.equipmentSlot(k)===slot).length<c.equipmentCapacity(to,slot):c.canReceiveDelay(to)&&!c.p(to).judges.some(k=>k.kind===card.kind))options.push({from,to,card,equip});
 }
 return options;
}
function* moveField(c,s){
 const choices=fieldMoves(c);if(!choices.length)return;
 const index=yield* c.choose(s,'舞槊 · 可移动场上一张牌',[...choices.map((m,i)=>({value:String(i),label:c.name(m.from)+'的'+c.label(m.card)+'移给'+c.name(m.to)})),{value:'pass',label:'不移动'}]);if(index==='pass')return;
 const m=choices[Number(index)];c.remove(m.card,s);c.p(m.to)[m.equip?'equip':'judges'].push(m.card);yield* c.flush();
}
function* wushuoEffect(c,s,range){
 if(!c.p(s).alive)return;
 if(range<1){yield* c.recover(s);turn(c,s).wushuoDisabled=true;}
 else if(range===1){c.draw(s,2);yield* c.flush();}
 else if(range===2){const pool=c.g.deck.filter(k=>k.kind==='sha');if(pool.length){const card=pool[c.random(pool.length)];c.remove(card);(c.p(s).marks.qfWushuoCards??=[]).push(card.id);c.gain(s,card);yield* c.flush();}}
 else if(range===3)yield* moveField(c,s);
 else {turn(c,s).wushuoDisabled=true;const target=yield* seat(c,s,c.alive(),'舞槊 · 对一名角色造成火焰伤害');if(target!=null)yield* damage(c,s,target,1,'fire');}
}
function* wushuo(c,s,user){
 if(turn(c,s).wushuoDisabled||!(yield* ask(c,s,'舞槊 · 调整使用者本回合攻击范围并执行效果？')))return;
 c.voice(s,'qfWushuo');const change=yield* c.choose(s,'舞槊 · 调整'+c.name(user)+'的攻击范围',[{value:'1',label:'攻击范围+1'},{value:'-1',label:'攻击范围-1'}]);
 turn(c,user).wushuoRange=(turn(c,user).wushuoRange||0)+Number(change);yield* wushuoEffect(c,s,c.range(user));
 const p=c.p(s),partner=p.marks.qfHemingPartner;
 if(c.has(s,'qfHeming')&&p.alive&&Number.isInteger(partner)&&c.p(partner)?.alive&&p.marks.qfHemingRound!==c.g.round&&c.range(partner)===c.range(s)){
  p.marks.qfHemingRound=c.g.round;c.voice(s,'qfHeming');c.draw(s,2);c.draw(partner,2);yield* c.flush();yield* wushuoEffect(c,partner,c.range(partner));
 }
}

export function activeSkills(c,s){
 const out=[];
 if(c.has(s,'qfXionghuo')&&hasMark(c,s)&&others(c,s).some(t=>!hasMark(c,t)))out.push(active('qfXionghuo','凶镬'));
 if(fanghunMaterials(c,s,'sha',{forUse:true}).some(k=>playable(c,s,virtual('sha',[face(c,s,k)]))))out.push(active('qfFanghun','芳魂 · 闪当杀'));
 return out;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;if(id==='qfXionghuo')yield* xionghuo(c,s);else yield* fanghun(c,s,'sha',{play:true,forUse:true});return true;}
export const respondOptions=(c,s,kind,opts={})=>['sha','shan'].includes(kind)&&fanghunMaterials(c,s,kind,opts).length?[active('qfFanghun','芳魂 · 发动龙胆')]:[];
export function* respondSkill(c,s,kind,value,opts={}){if(value!=='skill:qfFanghun'||!respondOptions(c,s,kind,opts).length)return null;return yield* fanghun(c,s,kind,opts);}
export const distanceBonus=(c,from,to)=>c.has(from,'qfXiefang')?-c.alive().filter(t=>c.gender(t)==='female').length:0;
export const rangeBonus=(c,s)=>turn(c,s).wushuoRange||0;
export const shaLimitBonus=(c,s)=>c.g.inPlay&&c.p(s).turnMarks.qfShanjiaSlash?1:0;
export const handLimitBonus=(c,s)=>-(turn(c,s).baoliHandMinus||0);
export const ignoresCardDistance=(c,s,t,k)=>!!(c.g.inPlay&&c.p(s).turnMarks.qfShanjiaDistance)||!!(c.has(s,'qfZhenyi')&&c.p(s).marks.qfZhenyiSuits?.includes(k?.suit));
export const ignoreSlashRange=ignoresCardDistance;
export const freeSlash=freeWushuo;
export const ignoresCardLimit=(c,s,t,k)=>freeWushuo(c,s,k);
export const cardTargetAllowed=(c,from,to,k)=>!(k?.kind==='sha'&&turn(c,from).baoliSlashBan?.includes(to));
export function publicState(g,p){return {marks:[...(p.marks.qfBaoli?['暴戾 '+p.marks.qfBaoli]:[]),...(p.marks.qfMeiying?['梅影 '+p.marks.qfMeiying]:[]),...(p.marks.qfFalu?.length?['法箓 '+p.marks.qfFalu.map(s=>({spade:'♠',heart:'♥',club:'♣',diamond:'♦'}[s]||'无')).join('')]:[])]};}

export function* heroHook(c,event,s,d={}){
 const p=c.p(s);if(!p)return;
 if(event==='gameStart'){
  for(const t of owners(c,'qfXionghuo'))c.p(t).marks.qfBaoli=3;
  for(const t of owners(c,'qfHeming')){const partner=yield* seat(c,t,others(c,t).filter(i=>c.gender(i)==='male'),'和鸣 · 选择一名男性角色');if(partner!=null)c.p(t).marks.qfHemingPartner=partner;}
 }
 if(event==='dying')for(const owner of c.alive()){
  if(c.has(owner,'qfZhengnan'))yield* zhengnan(c,owner,s);
  if(owner!==s&&c.has(owner,'qfShajue'))yield* shajue(c,owner,s,d);
 }
 if(event==='turnStart'){
  if(p.marks.qfLingrenLoans){p.extraSkills=(p.extraSkills||[]).filter(id=>!p.marks.qfLingrenLoans.includes(id));delete p.marks.qfLingrenLoans;}
  if(c.has(s,'qfDangxian')){c.voice(s,'qfDangxian');yield* c.playPhase(s,{reason:'qfDangxian'});}
 }
 if(event==='preparePhase'||event==='endPhase'){
  if(c.has(s,'qfDianhua'))yield* dianhua(c,s);
  if(c.has(s,'qfFujian'))yield* fujian(c,s);
  if(event==='preparePhase'&&c.has(s,'qfFuhan'))yield* fuhan(c,s);
 }
 if(event==='enterPlayPhase'){delete p.turnMarks.qfShanjiaSlash;delete p.turnMarks.qfShanjiaDistance;yield* punishBaoli(c,s);}
 if(event==='playPhase'){
  if(d.reason==='qfDangxian'&&c.has(s,'qfDangxian')&&(yield* ask(c,s,'当先 · 失去1点体力并从弃牌堆获得一张杀？'))){yield* c.loseHp(s);if(p.alive){const k=yield* pick(c,s,c.g.discard.filter(k=>k.kind==='sha'),'当先 · 获得一张杀');if(k){c.remove(k);c.gain(s,k);yield* c.flush();}}}
  if(c.has(s,'qfShanjia'))yield* shanjia(c,s);
 }
 if(event==='beforeUseCommit'&&cardInfo[d.card?.kind]?.type==='equip')p.marks.qfEquipping=materials(d.card).map(k=>k.id);
 if(event==='cardFinished'){delete p.marks.qfEquipping;if(d.card)delete d.card.qfLingrenTargets;}
 if(event==='loseCards'){
  if(c.has(s,'qfShanjia'))p.marks.qfEquipmentLost=Math.min(3,(p.marks.qfEquipmentLost||0)+d.cards.filter(k=>cardInfo[k.kind]?.type==='equip'&&!p.marks.qfEquipping?.includes(k.id)).length);
  if(c.has(s,'qfFalu'))yield* falu(c,s,d.cards.filter((k,i)=>d.zones[i]==='hand'));
 }
 if(event==='targetsSpecified'&&d.card){
  if(c.has(s,'qfLingren'))yield* lingren(c,s,d);
  if(c.has(s,'qfZhenyi')&&p.marks.qfZhenyiSuits?.includes(d.card.suit))d.noResponse=true;
  if(d.card.kind==='sha'){
   if(c.has(s,'qfFanghun'))p.marks.qfMeiying=(p.marks.qfMeiying||0)+1;
   if(c.has(s,'qfWushuo'))yield* wushuo(c,s,s);
   for(const t of d.targets.filter(t=>t!==s)){
    if(c.has(t,'qfFanghun'))c.p(t).marks.qfMeiying=(c.p(t).marks.qfMeiying||0)+1;
    if(c.has(t,'qfWushuo'))yield* wushuo(c,t,s);
   }
  }
 }
 if(event==='beforeDealDamage'){
  if(d.source!==d.target&&c.has(s,'qfXionghuo')&&hasMark(c,d.target))d.amount++;
  if(d.card?.qfLingrenTargets?.includes(d.target))d.amount++;
 }
 if(event==='beforePhase'&&d.phase==='discard')for(const k of p.hand)if(freeWushuo(c,s,k))d.exemptHandIds.add(k.id);
}
