import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,give,many,manySeats,materials,ordinary,others,own,owners,pick,rawHas,seat,serial,turn,virtual,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
const names=['sha','shan','tao','jiu','juedou','nanman','wanjian','wugu','taoyuan','wuzhong','guohe','shunshou','jiedao','wuxie','huogong','tiesuo'];
function* moukui(c,s,d){
 const ts=d.targets.filter(t=>c.p(t).alive&&own(c.p(t)).some(k=>c.canDiscard(s,t,k))),opts=[{value:'draw',label:'摸一张牌'},...(ts.length?[{value:'discard',label:'弃置一名目标一张牌'},{value:'both',label:'摸牌并弃牌；被抵消时其反弃你一张牌'}]:[]),{value:'pass',label:'不发动'}];
 const a=yield* c.choose(s,'谋溃 · 选择一项',opts);if(a==='pass')return;c.voice(s,'qyMoukui');if(a!=='discard'){c.draw(s,1);yield* c.flush();}
 if(a!=='draw'&&c.p(s).alive){const t=yield* seat(c,s,ts.filter(t=>c.p(t).alive),'谋溃 · 选择弃牌目标');if(t!=null){const k=yield* zone(c,s,t,'谋溃 · 弃置目标一张牌');if(k)c.discard(k,s);if(a==='both')(d.card.qyMoukui??=[]).push({owner:s,target:t,done:false});yield* c.flush();}}
}
function* moukuiReturn(c,d){for(const a of d.card?.qyMoukui||[])if(!a.done&&a.target===d.target){a.done=true;if(c.p(a.owner).alive&&c.p(a.target).alive){const k=yield* zone(c,a.target,a.owner,'谋溃 · 弃置使用者一张牌');if(k){c.discard(k,a.target);yield* c.flush();}}}}
function* zhendu(c,o,t){const k=yield* pick(c,o,c.p(o).hand,'鸩毒 · 可弃置一张手牌',true);if(!k)return;c.voice(o,'qyZhendu');c.discard(k,o);yield* c.flush();if(!c.p(t).alive)return;const wine=virtual('jiu');if(playable(c,t,wine,{noLimit:true}))yield* useCard(c,t,wine,{virtual:true,noLimit:true});if(c.p(t).alive)yield* damage(c,o,t,1);}
function* mouzhu(c,s){
 const p=c.p(s),ts=others(c,s).filter(t=>c.distance(s,t)===1||c.p(t).hp===p.hp),chosen=yield* manySeats(c,s,ts,'谋诛 · 依次选择角色',ts.length,0);if(!chosen.length)return;p.turnMarks.qyMouzhu=true;c.voice(s,'qyMouzhu');
 for(const t of chosen)if(p.alive&&c.p(t).alive){
  if(c.p(t).hand.length){const k=yield* pick(c,t,c.p(t).hand,'谋诛 · 交给一张手牌');give(c,t,s,[k]);yield* c.flush();}
  if(c.p(t).alive&&p.alive&&c.p(t).hand.length<p.hand.length){const kinds=['sha','juedou'].filter(kind=>playable(c,t,virtual(kind),{target:s,noLimit:true,singleTarget:true}));if(!kinds.length)continue;const kind=yield* c.choose(t,'谋诛 · 视为对其使用杀或决斗',kinds.map(value=>({value,label:cardInfo(value).name})));yield* useCard(c,t,virtual(kind),{target:s,noLimit:true,singleTarget:true});}
 }
}
function* diting(c,o,t){
 const count=Math.min(Math.max(0,c.p(o).hp),c.p(t).hand.length);if(!count||!(yield* ask(c,o,'谛听 · 是否观看其'+count+'张手牌并秘密标记？')))return;c.voice(o,'qyDiting');
 const pool=[...c.p(t).hand],seen=[];while(seen.length<count)seen.push(pool.splice(c.random(pool.length),1)[0]);
 const k=yield* pick(c,o,seen,'谛听 · 秘密选择一张牌');if(k)(c.p(t).turnMarks.qyDiting??=[]).push({owner:o,id:k.id});
}
function* bihuo(c,o,delta){const t=yield* seat(c,o,c.alive(),'避祸 · 可令一名角色下回合额定摸牌'+(delta>0?'+1':'-1'),true);if(t!=null){c.voice(o,'qyBihuo');(c.p(t).marks.qyBihuo??=[]).push({delta,active:false});}}
function taoluanReady(c,s,kind){return c.has(s,'qyTaoluan')&&!turn(c,s).qyTaoluanBan&&!c.p(s).marks.qyTaoluanNames?.includes(kind);}
function taoluanMaterials(c,s){return own(c.p(s)).filter(k=>!turn(c,s).qyTaoluanSuits?.includes(face(c,s,k).suit));}
function converted(c,s,k,kind){return {...virtual(kind,[k]),suit:face(c,s,k).suit,rank:face(c,s,k).rank,qyTaoluan:s};}
function payTaoluan(c,s,k,kind){const p=c.p(s);(p.marks.qyTaoluanNames??=[]).push(kind);(turn(c,s).qyTaoluanSuits??=[]).push(face(c,s,k).suit);c.voice(s,'qyTaoluan');c.remove(k);}
function* taoluan(c,s){
 const kinds=names.filter(kind=>taoluanReady(c,s,kind)&&taoluanMaterials(c,s).some(k=>playable(c,s,converted(c,s,k,kind))));
 const kind=yield* c.choose(s,'滔乱 · 可选择尚未声明的牌名',[...kinds.map(value=>({value,label:cardInfo(value).name})),{value:'pass',label:'取消'}]);if(kind==='pass')return;
 const k=yield* pick(c,s,taoluanMaterials(c,s).filter(k=>playable(c,s,converted(c,s,k,kind))),'滔乱 · 选择本回合未用花色的材料',true);if(!k)return;const card=converted(c,s,k,kind);
 yield* useCard(c,s,card,{virtual:true,cancellable:true,confirmUse:function*(){payTaoluan(c,s,k,kind);return true;}});
}
function* settleTaoluan(c,s,k){
 if(k.qyTaoluanSettled||!c.p(s).alive)return;k.qyTaoluanSettled=true;const t=yield* seat(c,s,others(c,s),'滔乱 · 选择索取不同类别牌的角色');if(t==null)return;
 const ks=own(c.p(t)).filter(x=>category(face(c,t,x))!==category(k)),gift=yield* pick(c,t,ks,'滔乱 · 可交给不同类别的牌，否则其失效并于回合末失去体力',true);
 if(gift){give(c,t,s,[gift]);yield* c.flush();}else{turn(c,s).qyTaoluanBan=true;turn(c,s).qyTaoluanLose=true;}
}
export function respondOptions(c,s,kind,opts={}){
 if(!opts.forUse&&!opts.useDodge)return [];
 return [kind,...(kind==='tao'&&opts.selfWine?['jiu']:[])].filter(k=>names.includes(k)&&taoluanReady(c,s,k)&&taoluanMaterials(c,s).length).map(k=>({value:'qyTaoluan:'+k,label:'滔乱 · '+cardInfo(k).name}));
}
export function* respondSkill(c,s,kind,value,opts={}){
 if(!value.startsWith('qyTaoluan:'))return null;const name=value.split(':')[1];if(!respondOptions(c,s,kind,opts).some(x=>x.value===value))return null;
 const k=yield* pick(c,s,taoluanMaterials(c,s),'滔乱 · 选择转换材料',true);if(!k)return null;const card=converted(c,s,k,name);payTaoluan(c,s,k,name);return card;
}
function* jinjian(c,s,d){
 c.voice(s,'qyJinjian');c.p(s).marks.qyJin=(c.p(s).marks.qyJin||0)+1;
 if(d.target===s&&d.source!=null&&d.source!==s&&c.p(d.source).alive&&c.p(s).hand.length&&c.p(d.source).hand.length&&c.canPindian(s,d.source)&&(yield* ask(c,s,'劲坚 · 是否与伤害来源拼点？'))){const result=yield* c.pindian(s,d.source,'劲坚');if(result.won&&c.p(s).alive)yield* c.recover(s,1);}
}
function* huangkong(c,s,k){const seen=k.qyHuangkong??=[];if(seen.includes(s)||c.g.turn===s||c.p(s).hand.length||!ordinary(k))return;seen.push(s);c.voice(s,'qyHuangkong');c.draw(s,2);yield* c.flush();}
export const rangeBonus=(c,s)=>c.has(s,'qyJinjian')?(c.p(s).marks.qyJin||0):0;
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'qyMouzhu')&&!p.turnMarks.qyMouzhu&&others(c,s).some(t=>c.distance(s,t)===1||c.p(t).hp===p.hp))a.push(active('qyMouzhu','谋诛'));if(names.some(kind=>taoluanReady(c,s,kind)&&taoluanMaterials(c,s).some(k=>playable(c,s,converted(c,s,k,kind)))))a.push(active('qyTaoluan','滔乱'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(a=>a.value==='skill:'+id))return false;if(id==='qyMouzhu')yield* mouzhu(c,s);else yield* taoluan(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='turnBeginning')for(const a of p.marks.qyBihuo||[])a.active=true;
 if(e==='enterPlayPhase'){
  delete p.turnMarks.qyMouzhu;delete p.turnMarks.qyDiting;
  for(const o of owners(c,'qyZhendu').filter(o=>o!==s))if(p.alive)yield* zhendu(c,o,s);
  for(const o of owners(c,'qyDiting').filter(o=>o!==s))if(p.alive&&c.inAttackRange(s,o))yield* diting(c,o,s);
 }
 if(e==='targetsSpecified'){
  if(c.has(s,'qyMoukui')&&d.card?.kind==='sha')yield* moukui(c,s,d);
  for(const a of p.turnMarks.qyDiting||[])if(materials(d.card).some(k=>k.id===a.id)&&c.p(a.owner).alive){if(d.targets.includes(a.owner))(d.ineffectiveTargets??=[]).push(a.owner);else{c.draw(a.owner,2);yield* c.flush();}}
  for(const t of d.targets||[])if(c.has(t,'qyHuangkong'))yield* huangkong(c,t,d.card);
 }
 if(e==='beforeCardEffect'&&c.has(s,'qyHuangkong'))yield* huangkong(c,s,d.card);
 if(e==='cardCountered'||e==='cardNullified')yield* moukuiReturn(c,d);
 if(e==='beforeDealDamage'&&d.card?.kind==='sha')d.amount+=c.g.qyYanhuo||0;
 if(e==='beforeDamage'&&turn(c,s).qyShizhaoVulnerable){turn(c,s).qyShizhaoVulnerable=false;d.amount++;}
 if(e==='damageFinished'){
  for(const o of owners(c,'qyBihuo')){if(d.source===o&&s!==o)yield* bihuo(c,o,-1);if(s===o&&d.source!==o&&d.source!=null)yield* bihuo(c,o,1);}
  for(const o of owners(c,'qyJinjian'))if(d.source===o||s===o&&d.source!==o)yield* jinjian(c,o,d);
  for(const o of owners(c,'qyYangzhong'))if((d.source===o||s===o)&&d.source!=null&&c.p(d.source).alive&&p.alive&&own(c.p(d.source)).length>=2){if(yield* ask(c,d.source,'殃众 · 是否弃两张牌令受伤角色失去1体力？')){const ks=yield* many(c,d.source,own(c.p(d.source)),'殃众 · 弃置两张牌',2,2);c.voice(o,'qyYangzhong');discard(c,ks,d.source);yield* c.flush();if(p.alive)yield* c.loseHp(s,1);}}
 }
 if(e==='lostHand'&&c.has(s,'qyShizhao')&&c.g.turn!==s&&!turn(c,s).qyShizhao){const m=turn(c,s);m.qyShizhao=true;c.voice(s,'qyShizhao');if(p.marks.qyJin){p.marks.qyJin--;c.draw(s,2);yield* c.flush();}else m.qyShizhaoVulnerable=true;}
 if(e==='drawPhase'){const list=p.marks.qyBihuo||[];d.count=Math.max(0,d.count+list.filter(a=>a.active).reduce((n,a)=>n+a.delta,0));p.marks.qyBihuo=list.filter(a=>!a.active);}
 if(e==='afterPlayPhase'){for(const a of p.turnMarks.qyDiting||[])if(c.p(a.owner).alive){const k=p.hand.find(k=>k.id===a.id);if(k){give(c,s,a.owner,[k],a.owner);yield* c.flush();}}delete p.turnMarks.qyDiting;}
 if((e==='cardFinished'||e==='respondFinished')&&d.card?.qyTaoluan===s)yield* settleTaoluan(c,s,d.card);
 if(e==='beforeDeathCleanup'){
  if(!c.g.qyQiluan||c.g.qyQiluan.serial!==serial(c))c.g.qyQiluan={serial:serial(c),total:0,kills:{}};c.g.qyQiluan.total++;if(d.source!=null)c.g.qyQiluan.kills[d.source]=(c.g.qyQiluan.kills[d.source]||0)+1;
  if(rawHas(c,s,'qyYanhuo')&&(yield* ask(c,s,'延祸 · 是否令接下来所有杀伤害+1？'))){c.voice(s,'qyYanhuo');c.g.qyYanhuo=(c.g.qyYanhuo||0)+1;}
 }
 if(e==='turnEnd'){const a=c.g.qyQiluan;if(a?.serial===serial(c))for(const o of owners(c,'qyQiluan')){const n=a.total+2*(a.kills[o]||0);if(n&&(yield* ask(c,o,'戚乱 · 是否摸'+n+'张牌？'))){c.voice(o,'qyQiluan');c.draw(o,n);yield* c.flush();}}}
 if(e==='turnFinished'){
  if(p.marks.qyBihuo)p.marks.qyBihuo=p.marks.qyBihuo.filter(a=>!a.active);
  for(const q of c.g.players)if(q.alive&&turn(c,q.seat).qyTaoluanLose){turn(c,q.seat).qyTaoluanLose=false;yield* c.loseHp(q.seat,1);}
 }
}
export function publicState(g,p){return {marks:[...(p.marks.qyJin?['劲×'+p.marks.qyJin]:[]),...(p.marks.qyTaoluanNames?.length?['滔乱已用牌名：'+p.marks.qyTaoluanNames.map(x=>cardInfo(x).name).join('、')]:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyMoukui": [],
  "qyZhendu": [],
  "qyQiluan": [],
  "qyMouzhu": [],
  "qyYanhuo": [],
  "qyDiting": [],
  "qyBihuo": [
    "marks.qyBihuo"
  ],
  "qyTaoluan": [
    "marks.qyTaoluanNames",
    "marks.qyExpansionTurn.qyTaoluanBan",
    "marks.qyExpansionTurn.qyTaoluanLose",
    "marks.qyExpansionTurn.qyTaoluanSuits"
  ],
  "qyJinjian": [
    "marks.qyJin"
  ],
  "qyShizhao": [
    "marks.qyExpansionTurn.qyShizhao"
  ],
  "qyYangzhong": [],
  "qyHuangkong": []
};
