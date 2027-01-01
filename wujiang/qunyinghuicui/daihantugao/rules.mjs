import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,gainRandom,give,many,materials,noResponse,ordinary,others,own,owners,pick,requestSlash,seat,serial,turn,virtual,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
function markShengdu(c,t,o,n=1){const m=c.p(t).marks.qyShengdu??={};m[o]=(m[o]||0)+n;}
function* cuijin(c,o,s,k){
 const cost=yield* pick(c,o,own(c.p(o)),'催进 · 可弃置一张牌强化此牌',true);if(!cost)return;c.voice(o,'qyCuijin');c.discard(cost,o);(k.qyCuijin??=[]).push({owner:o,hits:[],done:[]});k.qyCuijinSource=s;yield* c.flush();
}
function* suizheng(c,s){const t=yield* seat(c,s,c.alive(),'随征 · 可强化一名角色至其下个回合结束',true);if(t!=null){c.voice(s,'qySuizheng');const list=c.p(t).marks.qySuizheng??=[];const old=list.find(x=>x.owner===s);if(old)old.active=false;else list.push({owner:s,active:false});}}
function* aidSlash(c,s){for(const a of c.p(s).marks.qySuizheng||[]){const o=a.owner;if(!c.p(o).alive)continue;const ts=(turn(c,s).qySuizhengDamage||[]).filter(t=>t!==o&&c.p(t).alive&&playable(c,o,virtual('sha'),{target:t,noLimit:true,singleTarget:true}));const t=yield* seat(c,o,ts,'随征 · 可视为使用杀',true);if(t!=null){c.voice(o,'qySuizheng');yield* useCard(c,o,virtual('sha'),{target:t,noLimit:true,singleTarget:true});}}}
function* aishou(c,s){if(!(yield* ask(c,s,'隘守 · 是否摸体力上限张牌并标记？')))return;c.voice(s,'qyAishou');const ks=c.draw(s,c.p(s).maxHp);(c.p(s).marks.qyAi??=[]).push(...ks.map(k=>k.id));yield* c.flush();}
function* saowei(c,o,t){
 const p=c.p(o),ks=p.hand.filter(k=>p.marks.qyAi?.includes(k.id)&&playable(c,o,virtual('sha',[k]),{target:t,noLimit:true,singleTarget:true}));
 const k=yield* pick(c,o,ks,'扫围 · 可将一张隘当杀使用',true);if(!k)return;const card={...virtual('sha',[k]),suit:face(c,o,k).suit,rank:face(c,o,k).rank,qySaowei:{owner:o,hit:false}};
 c.voice(o,'qySaowei');c.remove(k);yield* useCard(c,o,card,{virtual:true,target:t,noLimit:true,singleTarget:true});
}
function* shuangren(c,s){
 const p=c.p(s);if(!p.hand.length)return;const ts=others(c,s).filter(t=>c.p(t).hand.length&&c.canPindian(s,t)),t=yield* seat(c,s,ts,'双刃 · 可与一名角色拼点',true);if(t==null)return;c.voice(s,'qyShuangren');
 const result=yield* c.pindian(s,t,'双刃');if(!p.alive)return;if(!result.won){p.turnMarks.qyShuangrenBan=true;return;}
 const valid=others(c,s).filter(i=>c.kingdom(i)===c.kingdom(t)&&playable(c,s,virtual('sha'),{target:i,noLimit:true}));const first=yield* seat(c,s,valid,'双刃 · 可选择首个杀目标',true);if(first==null)return;
 const seconds=first===t?valid.filter(i=>i!==first):valid.includes(t)?[t]:[],second=yield* seat(c,s,seconds,'双刃 · 可选择第二目标',true),targets=[first,...(second==null?[]:[second])];
 const card={...virtual('sha'),qyShuangrenTargets:targets};yield* useCard(c,s,card,{target:first,noLimit:true,singleTarget:true});
}
function jielingPool(c,s){const used=c.p(s).turnMarks.qyJieling||[];return c.p(s).hand.filter(k=>!used.includes(face(c,s,k).suit));}
function* jieling(c,s){
 const p=c.p(s),ks=yield* c.chooseCards(s,'介绫 · 选择两张不同且本阶段未用花色的手牌',jielingPool(c,s),{min:2,max:2,cancelLabel:'取消',compatible:(a,b)=>face(c,s,a).suit!==face(c,s,b).suit});if(!ks.length)return;
 const suits=ks.map(k=>face(c,s,k).suit),k={...virtual('sha',ks),qyJieling:{owner:s,hits:[]}};
 yield* useCard(c,s,k,{virtual:true,noLimit:true,ignoreRange:true,cancellable:true,confirmUse:function*(){c.voice(s,'qyJieling');(p.turnMarks.qyJieling??=[]).push(...suits);for(const x of ks)c.remove(x);return true;}});
}
function* moshou(c,s,k){const seen=k.qyMoshou??=[];if(seen.includes(s)||color(k)!=='black')return;seen.push(s);if(!(yield* ask(c,s,'墨守 · 是否摸记录值张牌？')))return;const p=c.p(s);if(!p.marks.qyMoshou||p.marks.qyMoshou<1)p.marks.qyMoshou=p.maxHp;c.voice(s,'qyMoshou');c.draw(s,p.marks.qyMoshou);p.marks.qyMoshou--;yield* c.flush();}
function* silue(c,o,d){
 const bound=c.p(o).marks.qySilue;if(bound==null)return;
 if(d.source===bound&&c.p(d.target)?.alive){const used=turn(c,o).qySilueHit??=[];if(!used.includes(d.target)&&own(c.p(d.target)).length&&(yield* ask(c,o,'私掠 · 是否获得受伤角色一张牌？'))){used.push(d.target);c.voice(o,'qySilue');const k=yield* zone(c,o,d.target,'私掠 · 获得一张牌',{gain:true});if(k){c.remove(k,o);c.gain(o,k);yield* c.flush();}}}
 if(d.target===bound&&d.source!=null&&d.source!==bound&&c.p(d.source).alive&&c.p(bound).alive){
  const can=playable(c,o,virtual('sha'),{target:d.source,noLimit:true,singleTarget:true}),opts=[{value:'discard',label:'弃置一张手牌'}];if(can)opts.unshift({value:'sha',label:'对伤害来源使用杀'});
  const answer=yield* c.choose(o,'私掠 · 选择一项',opts);let used=false;if(answer==='sha')used=!!(yield* requestSlash(c,o,d.source,'私掠 · 使用杀'));
  if(!used&&c.p(o).hand.length){const k=yield* pick(c,o,c.p(o).hand,'私掠 · 弃置一张手牌');c.discard(k,o);yield* c.flush();}
 }
}
function* shuaijie(c,s){
 const p=c.p(s),t=p.marks.qySilue;p.marks.qyShuaijie=true;c.voice(s,'qyShuaijie');yield* c.loseMaxHp(s,1);if(!p.alive)return;
 if(c.p(t).alive){for(let i=0;i<3&&own(c.p(t)).length;i++){if(!(yield* ask(c,s,'衰劫 · 是否继续获得一张牌？')))break;const k=yield* zone(c,s,t,'衰劫 · 获得一张牌',{gain:true});if(!k)break;c.remove(k,s);c.gain(s,k);yield* c.flush();}}
 else for(const type of ['basic','trick','equip'])yield* gainRandom(c,s,k=>category(k)===type);
 p.marks.qySilue=s;
}
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'qyJieling')&&new Set(jielingPool(c,s).map(k=>face(c,s,k).suit)).size>=2)a.push(active('qyJieling','介绫'));const t=p.marks.qySilue;if(c.has(s,'qyShuaijie')&&!p.marks.qyShuaijie&&t!=null&&(!c.p(t).alive||p.hp>c.p(t).hp&&p.equip.length>c.p(t).equip.length))a.push(active('qyShuaijie','衰劫'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(a=>a.value==='skill:'+id))return false;if(id==='qyJieling')yield* jieling(c,s);else yield* shuaijie(c,s);return true;}
export const ignoresCardDistance=(c,s,t,k)=>!!c.p(s).marks.qySuizheng?.length&&c.g.inPlay&&c.g.turn===s&&k?.kind==='sha';
export const ignoreSlashRange=ignoresCardDistance;
export const shaLimitBonus=(c,s)=>c.g.inPlay&&c.g.turn===s?(c.p(s).marks.qySuizheng?.length||0):0;
export function cardAllowed(c,s,k,mode){return !(mode==='use'&&c.g.inPlay&&c.g.turn===s&&c.p(s).turnMarks.qyShuangrenBan&&k?.kind==='sha');}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='gameStart'&&c.has(s,'qySilue')){const t=yield* seat(c,s,others(c,s),'私掠 · 选择一名角色');if(t!=null)p.marks.qySilue=t;}
 if(e==='turnBeginning')for(const a of p.marks.qySuizheng||[])a.active=true;
 if(e==='turnStart'&&c.has(s,'qyShengdu')){const t=yield* seat(c,s,others(c,s),'生妒 · 可令一名角色获得标记',true);if(t!=null){c.voice(s,'qyShengdu');markShengdu(c,t,s);}}
 if(e==='preparePhase'&&c.has(s,'qyAishou')){const ks=p.hand.filter(k=>p.marks.qyAi?.includes(k.id));if(ks.length){c.voice(s,'qyAishou');discard(c,ks,s);yield* c.flush();if(p.alive&&ks.length>p.hp){p.maxHp++;yield* c.flush();}}}
 if(e==='enterPlayPhase'){
  delete p.turnMarks.qyJieling;delete p.turnMarks.qyShuangrenBan;
  if(c.has(s,'qyShuangren'))yield* shuangren(c,s);
  if(c.has(s,'qyBingjie')&&(yield* ask(c,s,'秉节 · 是否减1点上限强化本回合用牌？'))){c.voice(s,'qyBingjie');yield* c.loseMaxHp(s,1);turn(c,s).qyBingjie=true;}
 }
 if(e==='useCard'&&['sha','juedou'].includes(d.card?.kind))for(const o of owners(c,'qyCuijin'))if(o===s||c.inAttackRange(o,s))yield* cuijin(c,o,s,d.card);
 if(e==='targetsSpecified'){
  if(d.card.qyCuijin)d.card.qyCuijinTargets=[...d.targets];
  if(d.card.qyShuangrenTargets)d.targets=[...d.card.qyShuangrenTargets];
  if(turn(c,s).qyBingjie&&ordinary(d.card))for(const t of d.targets.filter(t=>t!==s))if(c.p(t).alive&&own(c.p(t)).length){const k=yield* pick(c,t,own(c.p(t)),'秉节 · 弃置一张牌'),col=color(face(c,t,k));c.discard(k,t);if(col&&col===color(d.card))noResponse(d.card,[t]);yield* c.flush();}
  for(const t of d.targets||[])if(c.has(t,'qyMoshou'))yield* moshou(c,t,d.card);
 }
 if(e==='beforeCardEffect'&&c.has(s,'qyMoshou'))yield* moshou(c,s,d.card);
 if(e==='beforeDealDamage'&&d.card?.qyCuijinTargets?.includes(d.target))d.amount+=d.card.qyCuijin.length;
 if(e==='damageLanded'){
  if(d.source!=null){const a=turn(c,d.source).qySuizhengDamage??=[];if(!a.includes(s))a.push(s);}
  if(d.card?.qyCuijin){const t=d.card.kind==='juedou'&&s===d.card.qyCuijinSource?d.source:s;for(const a of d.card.qyCuijin)if(!a.hits.includes(t))a.hits.push(t);}
  if(d.card?.qySaowei)d.card.qySaowei.hit=true;
  if(d.card?.qyJieling&&!d.card.qyJieling.hits.includes(s))d.card.qyJieling.hits.push(s);
 }
 if(e==='damageFinished')for(const o of owners(c,'qySilue'))yield* silue(c,o,d);
 if(e==='cardTargetFinished'){
  for(const a of d.card?.qyCuijin||[])if(!a.done.includes(d.target)){a.done.push(d.target);if(!a.hits.includes(d.target)&&c.p(a.owner).alive){c.draw(a.owner,2);yield* c.flush();if(c.p(d.source).alive)yield* damage(c,a.owner,d.source,1);}}
  const j=d.card?.qyJieling;if(j&&c.p(d.target).alive){if(j.hits.includes(d.target))yield* c.loseHp(d.target,1);else markShengdu(c,d.target,j.owner);}
 }
 if(e==='cardFinished'){
  if(d.card?.qySaowei?.hit&&c.p(d.card.qySaowei.owner).alive){const ks=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(x=>x.id===k.id));for(const k of ks)c.remove(k);c.gain(d.card.qySaowei.owner,...ks);yield* c.flush();}
  if(d.card?.kind==='sha')for(const o of owners(c,'qySaowei').filter(o=>o!==s))for(const t of d.targets||[])if(c.p(o).alive&&c.p(t).alive&&c.inAttackRange(o,t))yield* saowei(c,o,t);
 }
 if(e==='cardsDrawn'&&c.g.drawing===s&&p.marks.qyShengdu){const marks=p.marks.qyShengdu;delete p.marks.qyShengdu;for(const [o,n]of Object.entries(marks))if(c.p(Number(o)).alive){c.draw(Number(o),(d.cards?.length||0)*n);yield* c.flush();}}
 if(e==='loseCards'&&p.marks.qyAi){const old=p.marks.qyAi.length;p.marks.qyAi=p.marks.qyAi.filter(id=>p.hand.some(k=>k.id===id));if(old&&!p.marks.qyAi.length&&c.g.turn!==s)yield* c.loseMaxHp(s,1);}
 if(e==='cardRespondedTo'&&d.other!==s&&c.g.turn!==d.other&&c.has(d.other,'qyZhengding')&&color(d.card)&&color(d.card)===color(d.response)){c.voice(d.other,'qyZhengding');c.p(d.other).maxHp++;yield* c.recover(d.other,1);yield* c.flush();}
 if(e==='afterPlayPhase')yield* aidSlash(c,s);
 if(e==='endPhase'){if(c.has(s,'qySuizheng'))yield* suizheng(c,s);if(c.has(s,'qyAishou'))yield* aishou(c,s);}
 if(e==='beforeDeathCleanup')p.marks.qyYunjiuCards=[...own(p),...p.judges,...Object.values(p.piles||{}).flat()].map(k=>k.id);
 if(e==='death')for(const o of owners(c,'qyYunjiu')){
  const ks=c.g.discard.filter(k=>p.marks.qyYunjiuCards?.includes(k.id));if(!ks.length)continue;const k=yield* pick(c,o,ks,'运柩 · 可将死者一张弃牌交给另一角色',true);if(!k)continue;const t=yield* seat(c,o,others(c,o),'运柩 · 选择获得牌的角色');if(t==null)continue;c.voice(o,'qyYunjiu');c.remove(k);c.gain(t,k);c.p(o).maxHp++;yield* c.recover(o,1);yield* c.flush();
 }
 if(e==='turnFinished'&&p.marks.qySuizheng)p.marks.qySuizheng=p.marks.qySuizheng.filter(a=>!a.active);
}
export function publicState(g,p){return {marks:[...(p.marks.qyAi?.length?['隘×'+p.marks.qyAi.length]:[]),...(p.marks.qyShengdu?['生妒×'+Object.values(p.marks.qyShengdu).reduce((a,b)=>a+b,0)]:[]),...(p.marks.qySilue!=null?['私掠 · '+(p.marks.qySilue+1)+'号位']:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyCuijin": [],
  "qySuizheng": [
    "marks.qySuizheng",
    "marks.qyExpansionTurn.qySuizhengDamage"
  ],
  "qyAishou": [
    "marks.qyAi"
  ],
  "qySaowei": [],
  "qyShuangren": [
    "turnMarks.qyShuangrenBan"
  ],
  "qyShengdu": [
    "marks.qyShengdu"
  ],
  "qyJieling": [],
  "qyMoshou": [
    "marks.qyMoshou"
  ],
  "qyYunjiu": [
    "marks.qyYunjiuCards"
  ],
  "qySilue": [
    "marks.qySilue",
    "marks.qyExpansionTurn.qySilueHit"
  ],
  "qyShuaijie": [
    "marks.qyShuaijie"
  ],
  "qyBingjie": [
    "marks.qyExpansionTurn.qyBingjie"
  ],
  "qyZhengding": []
};
