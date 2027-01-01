import {cardInfo,damage,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,equipmentFromDeck,face,gainRandom,give,many,materials,ordinary,others,own,owners,pick,rank,seat,serial,show,slots,turn,virtual,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
function* kanggeStart(c,s){const p=c.p(s);if(p.marks.qyKanggeStarted)return;p.marks.qyKanggeStarted=true;const t=yield* seat(c,s,others(c,s),'抗歌 · 选择守护的角色');if(t!=null){c.voice(s,'qyKangge');p.marks.qyKangge=t;}}
function* jielie(c,s,d){
 const p=c.p(s),t=p.marks.qyKangge;if(d.source==null||d.source===s||d.source===t||!(yield* ask(c,s,'节烈 · 是否改为失去体力并令抗歌角色获得牌？')))return;
 const suit=yield* c.choose(s,'节烈 · 选择一种花色',['spade','heart','club','diamond'].map((value,i)=>({value,label:['黑桃','红桃','梅花','方块'][i]})));d.cancelled=true;c.voice(s,'qyJielie');yield* c.loseHp(s,d.amount);
 if(t!=null&&c.p(t).alive){const got=[];for(let n=0;n<d.amount;n++){const ks=c.g.discard.filter(k=>k.suit===suit);if(!ks.length)break;const k=ks[c.random(ks.length)];c.remove(k);got.push(k);}c.gain(t,...got);yield* c.flush();}
}
function* scanLiangjue(c){
 const state=c.g.qyLiangjueZones??={},pending=[];
 for(const p of c.g.players){const now=[...p.equip.map(k=>({card:k,zone:'equip'})),...p.judges.map(k=>({card:k,zone:'judge'}))],before=state[p.seat];state[p.seat]=now;
  if(!before)continue;
  for(const x of before)if(!now.some(y=>y.card.id===x.card.id&&y.zone===x.zone)&&color(c.cardFace(p.seat,x.card,x.zone))==='black')pending.push(p.seat);
  for(const x of now)if(!before.some(y=>y.card.id===x.card.id&&y.zone===x.zone)&&color(c.cardFace(p.seat,x.card,x.zone))==='black')pending.push(p.seat);
 }
 for(const s of pending)if(c.has(s,'qyLiangjue')){c.voice(s,'qyLiangjue');c.draw(s,2);yield* c.flush();if(c.p(s).alive&&c.p(s).hp>1)yield* c.loseHp(s,1);}
}
function* dangzai(c,s){
 const ts=others(c,s).filter(t=>c.p(t).judges.some(k=>c.canReceiveDelay(s,k)&&!c.p(s).judges.some(x=>x.kind===k.kind))),t=yield* seat(c,s,ts,'挡灾 · 可移动一名角色的判定牌',true);if(t==null)return;
 const options=c.p(t).judges.filter(k=>c.canReceiveDelay(s,k)&&!c.p(s).judges.some(x=>x.kind===k.kind)),ks=yield* many(c,s,options,'挡灾 · 选择移动的判定牌',0,options.length);if(!ks.length)return;c.voice(s,'qyDangzai');
 for(const k of ks){c.remove(k,s);c.p(s).judges.push(k);}yield* c.flush();yield* scanLiangjue(c);
}
function* lueming(c,s){
 const p=c.p(s),t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).equip.length<p.equip.length),'掠命 · 可选择装备较少的角色',true);if(t==null)return;p.turnMarks.qyLueming=true;p.marks.qyLueming=(p.marks.qyLueming||0)+1;c.voice(s,'qyLueming');
 const value=yield* c.choose(t,'掠命 · 选择一个点数',Array.from({length:13},(_,i)=>({value:String(i+1),label:String(i+1)}))),k=yield* judge(c,s,'掠命');if(!p.alive||!c.p(t).alive)return;
 if(rank(k)===Number(value))yield* damage(c,s,t,2);
 else{const ks=[...own(c.p(t)),...c.p(t).judges];if(ks.length){const got=ks[c.random(ks.length)];c.remove(got,s);c.gain(s,got);yield* c.flush();}}
}
function* tunjun(c,s){
 const t=yield* seat(c,s,c.alive(),'屯军 · 可令一名角色随机使用装备',true);if(t==null)return;c.p(s).marks.qyTunjun=true;c.voice(s,'qyTunjun');const used=[];
 for(let n=0;n<(c.p(s).marks.qyLueming||0)&&c.p(t).alive;n++){
  const ks=c.g.deck.filter(k=>cardInfo(k.kind)?.type==='equip'&&!used.includes(cardInfo(k.kind).slot)&&c.canEquip(t,k)&&!c.p(t).equip.some(x=>(c.equipmentSlot?.(x)||cardInfo(x.kind)?.slot)===cardInfo(k.kind).slot));if(!ks.length)break;
  const k=ks[c.random(ks.length)];used.push(cardInfo(k.kind).slot);yield* useCard(c,t,k,{fromPile:c.g.deck,noLimit:true});
 }
}
function* langxi(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hp<=c.p(s).hp),'狼袭 · 可造成随机伤害',true);if(t==null)return;c.voice(s,'qyLangxi');const n=c.random(3);c.log('狼袭随机伤害为'+n+'。');if(n)yield* damage(c,s,t,n);}
function* yisuan(c,s,d){
 if(!c.g.inPlay||c.g.turn!==s||c.p(s).turnMarks.qyYisuan||category(d.card)!=='trick')return;const ks=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(x=>x.id===k.id));if(!ks.length||!(yield* ask(c,s,'亦算 · 是否减1点上限收回此锦囊？')))return;
 c.p(s).turnMarks.qyYisuan=true;c.voice(s,'qyYisuan');yield* c.loseMaxHp(s,1);if(!c.p(s).alive)return;const got=ks.filter(k=>c.g.discard.some(x=>x.id===k.id));for(const k of got)c.remove(k);c.gain(s,...got);yield* c.flush();
}
function* xiongsuan(c,s){
 const p=c.p(s),k=yield* pick(c,s,p.hand,'凶算 · 可弃置一张手牌',true);if(!k)return;const t=yield* seat(c,s,c.alive(),'凶算 · 选择伤害目标');if(t==null)return;p.turnMarks.qyXiongsuan=true;c.voice(s,'qyXiongsuan');c.discard(k,s);yield* c.flush();if(c.p(t).alive)yield* damage(c,s,t,1);if(p.alive){c.draw(s,3);yield* c.flush();if(t!==s&&p.alive)yield* c.loseHp(s,1);}
}
function* lulue(c,s){const p=c.p(s),ts=others(c,s).filter(t=>c.p(t).hand.length&&c.p(t).hand.length<p.hand.length),t=yield* seat(c,s,ts,'掳掠 · 可令手牌较少者选择',true);if(t==null)return;c.voice(s,'qyLulue');const a=yield* c.choose(t,'掳掠 · 选择一项',[{value:'give',label:'交出全部手牌，令其翻面'},{value:'slash',label:'自己翻面，视为对其使用杀'}]);if(a==='give'){give(c,t,s,[...c.p(t).hand]);yield* c.flush();if(p.alive)yield* c.turnOver(s);}else{yield* c.turnOver(t);const v=virtual('sha');if(c.p(t).alive&&p.alive&&playable(c,t,v,{target:s,noLimit:true}))yield* useCard(c,t,v,{target:s,noLimit:true,singleTarget:true});}}
function* xingluan(c,s,d){if(!c.g.inPlay||c.g.turn!==s||c.p(s).turnMarks.qyXingluan||d.targets?.length!==1||!(yield* ask(c,s,'兴乱 · 是否获得一张点数6的牌？')))return;c.p(s).turnMarks.qyXingluan=true;c.voice(s,'qyXingluan');const ks=c.g.deck.filter(k=>rank(k)===6);if(ks.length){const k=ks[c.random(ks.length)];c.remove(k);c.gain(s,k);}else c.draw(s,6);yield* c.flush();}
function* langmie(c,o,t){
 const m=turn(c,t),opts=[];if(Object.values(m.qyLangmieTypes||{}).some(n=>n>=2))opts.push({value:'draw',label:'弃一张牌并摸两张'});if((m.qyLangmieDamage||0)>=2)opts.push({value:'damage',label:'弃一张牌，对其造成1点伤害'});if(!opts.length||!own(c.p(o)).length)return;
 const a=yield* c.choose(o,'狼灭 · 可执行一项',[...opts,{value:'pass',label:'不发动'}]);if(a==='pass')return;const k=yield* pick(c,o,own(c.p(o)),'狼灭 · 弃置一张牌');c.voice(o,'qyLangmie');c.discard(k,o);yield* c.flush();if(a==='draw'){c.draw(o,2);yield* c.flush();}else if(c.p(t).alive)yield* damage(c,o,t,1);
}
function* xiaoxi(c,s){
 const p=c.p(s),max=Math.min(2,p.maxHp-1);if(max<=0)return;c.voice(s,'qyXiaoxi');const n=max===1?1:Number(yield* c.choose(s,'宵袭 · 选择减少的体力上限',[{value:'1',label:'1点'},{value:'2',label:'2点'}]));yield* c.loseMaxHp(s,n);if(!p.alive)return;
 const t=yield* seat(c,s,others(c,s).filter(t=>c.inAttackRange(s,t)),'宵袭 · 选择攻击范围内角色');if(t==null)return;const a=yield* c.choose(s,'宵袭 · 选择一项',[{value:'gain',label:'获得其'+n+'张牌'},{value:'sha',label:'视为对其使用'+n+'张杀'}]);
 for(let i=0;i<n&&p.alive&&c.p(t).alive;i++){if(a==='gain'){const k=yield* zone(c,s,t,'宵袭 · 获得牌',{gain:true});if(!k)break;c.remove(k,s);c.gain(s,k);yield* c.flush();}else{const k=virtual('sha');if(playable(c,s,k,{target:t,noLimit:true}))yield* useCard(c,s,k,{target:t,noLimit:true,singleTarget:true});}}
}
function* xiongrao(c,s){const p=c.p(s);if(p.marks.qyXiongraoUsed||!(yield* ask(c,s,'熊扰 · 是否令其他角色技能失效并恢复上限至7？')))return;p.marks.qyXiongraoUsed=true;c.voice(s,'qyXiongrao');for(const t of others(c,s))c.p(t).marks.qyXiongrao=serial(c);const n=Math.max(0,7-p.maxHp);p.maxHp+=n;if(n)c.draw(s,n);yield* c.flush();}
function* humei(c,s){
 const p=c.p(s),x=p.turnMarks.qyHumeiDamage||0,t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hp<=x),'狐魅 · 可选择体力不大于伤害值的角色',true);if(t==null)return;
 const used=p.turnMarks.qyHumei??=[],opts=[{value:'draw',label:'令其摸一张牌'},{value:'give',label:'令其交给你一张牌'},{value:'heal',label:'令其回复1点体力'}].filter(a=>!used.includes(a.value)&&(a.value!=='give'||own(c.p(t)).length)&&(a.value!=='heal'||c.p(t).hp<c.p(t).maxHp));if(!opts.length)return;
 const a=yield* c.choose(s,'狐魅 · 选择本阶段未用项',opts);used.push(a);c.voice(s,'qyHumei');if(a==='draw')c.draw(t,1);if(a==='heal')yield* c.recover(t,1);if(a==='give'){const k=yield* pick(c,t,own(c.p(t)),'狐魅 · 交给一张牌');give(c,t,s,[k]);}yield* c.flush();
}
function* sidao(c,s,d){
 const p=c.p(s),prev=d.card?.qySidaoPrevious||[],ts=(d.targets||[]).filter(t=>prev.includes(t)&&p.hand.some(k=>playable(c,s,virtual('shunshou',[k]),{target:t})));
 if(!c.g.inPlay||c.g.turn!==s||p.turnMarks.qySidao||!ts.length)return;
 const t=yield* seat(c,s,ts,'伺盗 · 可将手牌当顺手牵羊使用',true);if(t==null)return;const k=yield* pick(c,s,p.hand.filter(k=>playable(c,s,virtual('shunshou',[k]),{target:t})),'伺盗 · 选择手牌材料');
 const v={...virtual('shunshou',[k]),suit:face(c,s,k).suit,rank:face(c,s,k).rank};yield* useCard(c,s,v,{target:t,virtual:true,confirmUse:function*(){p.turnMarks.qySidao=true;c.voice(s,'qySidao');c.remove(k);return true;}});
}
function* tanbei(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s),'贪狈 · 可选择一名角色',true);if(t==null)return;p.turnMarks.qyTanbei=true;c.voice(s,'qyTanbei');const ks=[...own(c.p(t)),...c.p(t).judges],opts=[...(ks.length?[{value:'gain',label:'令其随机获得一张区域牌，然后其不能对你用牌'}]:[]),{value:'free',label:'令其本阶段对你用牌无距离与次数限制'}],a=yield* c.choose(t,'贪狈 · 选择一项',opts);if(a==='gain'){const k=ks[c.random(ks.length)];c.remove(k,s);c.gain(s,k);(p.turnMarks.qyTanbeiBan??=[]).push(t);yield* c.flush();}else(p.turnMarks.qyTanbeiFree??=[]).push(t);}
export function effectiveCard(c,s,k,area){if(area==='hand'&&c.p(s).turnMarks.qyJiaoxiaTransform&&k?.kind!=='sha')return {...k,kind:'sha',originalKind:k.originalKind||k.kind,originalNature:k.nature,nature:undefined,qyJiaoxiaOriginal:{...k}};return k;}
export function skillDisabled(c,s,id){return c.p(s).marks.qyXiongrao===serial(c)&&!/：(主公技[。，、]\s*)?(锁定技|觉醒技|限定技)/.test(c.skillTexts[id]||'');}
export function ignoresCardDistance(c,s,t,k){return !!c.p(s).turnMarks.qyTanbeiFree?.includes(t)||c.has(s,'qyJiaoxia')&&c.g.inPlay&&c.g.turn===s&&k?.kind==='sha'&&!c.p(s).turnMarks.qyJiaoxiaTargets?.includes(t);}
export const ignoreSlashRange=ignoresCardDistance;
export function ignoresCardLimit(c,s,t,k){return !!c.p(s).turnMarks.qyTanbeiFree?.includes(t)||k?.qyJiaoxiaFree?.includes(t)||ignoresCardDistance(c,s,t,k);}
export const cardTargetAllowed=(c,s,t,k)=>!c.p(s).turnMarks.qyTanbeiBan?.includes(t);
export function activeSkills(c,s){const p=c.p(s),a=[];
 if(c.has(s,'qyLueming')&&!p.turnMarks.qyLueming&&others(c,s).some(t=>c.p(t).equip.length<p.equip.length))a.push(active('qyLueming','掠命'));
 if(c.has(s,'qyTunjun')&&!p.marks.qyTunjun&&(p.marks.qyLueming||0)>0)a.push(active('qyTunjun','屯军'));
 if(c.has(s,'qyXiongsuan')&&!p.turnMarks.qyXiongsuan&&p.hand.length)a.push(active('qyXiongsuan','凶算'));
 if(c.has(s,'qyHumei')&&(p.turnMarks.qyHumei?.length||0)<3&&c.alive().some(t=>c.p(t).hp<=(p.turnMarks.qyHumeiDamage||0)))a.push(active('qyHumei','狐魅'));
 if(c.has(s,'qyTanbei')&&!p.turnMarks.qyTanbei&&others(c,s).length)a.push(active('qyTanbei','贪狈'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(a=>a.value==='skill:'+id))return false;yield* ({qyLueming:lueming,qyTunjun:tunjun,qyXiongsuan:xiongsuan,qyHumei:humei,qyTanbei:tanbei}[id])(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;yield* scanLiangjue(c);
 if(e==='turnStart'&&c.has(s,'qyKangge'))yield* kanggeStart(c,s);
 if(e==='preparePhase'){if(c.has(s,'qyLangxi'))yield* langxi(c,s);if(c.has(s,'qyXiongrao'))yield* xiongrao(c,s);}
 if(e==='enterPlayPhase'){
  for(const k of ['qyLueming','qyYisuan','qyXiongsuan','qyXingluan','qyJiaoxiaTargets','qyJiaoxiaTransform','qyHumei','qyHumeiDamage','qySidao','qyTanbei','qyTanbeiBan','qyTanbeiFree'])delete p.turnMarks[k];
  if(c.has(s,'qyDangzai'))yield* dangzai(c,s);if(c.has(s,'qyLulue'))yield* lulue(c,s);if(c.has(s,'qyXiaoxi'))yield* xiaoxi(c,s);
  if(c.has(s,'qyJiaoxia')&&(yield* ask(c,s,'狡黠 · 是否令本阶段手牌均视为杀？'))){c.voice(s,'qyJiaoxia');p.turnMarks.qyJiaoxiaTransform=true;}
 }
 if(e==='afterGainCards'&&c.g.turn!==s&&(d.cards||[]).length)for(const o of owners(c,'qyKangge'))if(c.p(o).marks.qyKangge===s){const m=turn(c,o),n=Math.min(d.cards.length,3-(m.qyKanggeDraw||0));if(n>0){m.qyKanggeDraw=(m.qyKanggeDraw||0)+n;c.draw(o,n);yield* c.flush();}}
 if(e==='dying')for(const o of owners(c,'qyKangge'))if(c.p(o).marks.qyKangge===s&&c.p(o).marks.qyKanggeRound!==c.g.round&&(yield* ask(c,o,'抗歌 · 是否将守护角色回复至1点体力？'))){c.p(o).marks.qyKanggeRound=c.g.round;c.voice(o,'qyKangge');yield* c.recover(s,Math.max(0,1-p.hp));}
 if(e==='death')for(const o of owners(c,'qyKangge'))if(c.p(o).marks.qyKangge===s){discard(c,own(c.p(o)),o);yield* c.flush();if(c.p(o).alive)yield* c.loseHp(o,1);}
 if(e==='beforeDamage'){
  if(c.has(s,'qyJielie'))yield* jielie(c,s,d);
  if(c.has(s,'qyZhuixi')&&d.source!=null&&d.source!==s&&!!p.flipped!==!!c.p(d.source).flipped){c.voice(s,'qyZhuixi');d.amount++;}
 }
 if(e==='beforeDealDamage'&&c.has(s,'qyZhuixi')&&d.target!==s&&!!p.flipped!==!!c.p(d.target).flipped){c.voice(s,'qyZhuixi');d.amount++;}
 if(e==='useCard'){
  const m=turn(c,s),type=category(d.card);(m.qyLangmieTypes??={})[type]=(m.qyLangmieTypes?.[type]||0)+1;d.card.qySidaoPrevious=m.qySidaoLastTargets||[];m.qySidaoLastTargets=[...(d.targets||[])];
 }
 if(e==='targetsSpecified'){
  if(c.has(s,'qyJiaoxia')&&c.g.inPlay&&c.g.turn===s&&d.card?.kind==='sha'){const used=p.turnMarks.qyJiaoxiaTargets??=[],fresh=d.targets.filter(t=>t!==s&&!used.includes(t));d.card.qyJiaoxiaFree=fresh;if(d.targets.every(t=>fresh.includes(t)))d.noShaCount=true;for(const t of d.targets)if(!used.includes(t))used.push(t);}
  turn(c,s).qySidaoLastTargets=[...(d.targets||[])];
 }
 if(e==='damageLanded'&&d.source!=null){const m=turn(c,d.source);m.qyLangmieDamage=(m.qyLangmieDamage||0)+d.amount;if(c.g.inPlay&&c.g.turn===d.source)c.p(d.source).turnMarks.qyHumeiDamage=(c.p(d.source).turnMarks.qyHumeiDamage||0)+d.amount;if(d.card?.qyJiaoxiaOriginal)d.card.qyJiaoxiaHit=true;}
 if(e==='cardFinished'){
  if(c.has(s,'qyYisuan'))yield* yisuan(c,s,d);if(c.has(s,'qyXingluan'))yield* xingluan(c,s,d);
  if(d.card?.qyJiaoxiaOriginal&&d.card.qyJiaoxiaHit&&p.alive){const original={...d.card.qyJiaoxiaOriginal};delete original.qyJiaoxiaOriginal;const physical=c.g.discard.find(k=>k.id===original.id);if(physical&&playable(c,s,original,{fromPile:c.g.discard})&&(yield* ask(c,s,'狡黠 · 是否使用转化前的牌？')))yield* useCard(c,s,original,{fromPile:c.g.discard,cancellable:true});}
  if(c.has(s,'qySidao'))yield* sidao(c,s,d);
 }
 if(e==='endPhase')for(const o of owners(c,'qyLangmie').filter(o=>o!==s))yield* langmie(c,o,s);
 if(e==='afterPlayPhase')for(const k of ['qyJiaoxiaTransform','qyTanbeiBan','qyTanbeiFree'])delete p.turnMarks[k];
 if(e==='turnFinished')for(const q of c.g.players)delete q.marks.qyXiongrao;
}
export function publicState(g,p){return {marks:[...(p.marks.qyKangge!=null?['抗歌 · '+(p.marks.qyKangge+1)+'号位']:[]),...(p.marks.qyLueming?['掠命×'+p.marks.qyLueming]:[]),...(p.marks.qyXiongraoUsed?['熊扰已用']:[]),...(p.turnMarks.qyJiaoxiaTransform?['狡黠 · 手牌均为杀']:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyKangge": [
    "marks.qyKangge",
    "marks.qyKanggeRound",
    "marks.qyKanggeStarted",
    "marks.qyExpansionTurn.qyKanggeDraw"
  ],
  "qyJielie": [],
  "qyLiangjue": [],
  "qyDangzai": [],
  "qyLueming": [
    "marks.qyLueming"
  ],
  "qyTunjun": [
    "marks.qyTunjun"
  ],
  "qyLangxi": [],
  "qyYisuan": [],
  "qyXiongsuan": [],
  "qyLulue": [],
  "qyZhuixi": [],
  "qyXingluan": [],
  "qyLangmie": [
    "marks.qyExpansionTurn.qyLangmieDamage",
    "marks.qyExpansionTurn.qyLangmieTypes"
  ],
  "qyXiaoxi": [],
  "qyXiongrao": [
    "marks.qyXiongraoUsed"
  ],
  "qyJiaoxia": [
    "turnMarks.qyJiaoxiaTransform",
    "turnMarks.qyJiaoxiaTargets"
  ],
  "qyHumei": [
    "turnMarks.qyHumeiDamage"
  ],
  "qySidao": [
    "marks.qyExpansionTurn.qySidaoLastTargets"
  ],
  "qyTanbei": [
    "turnMarks.qyTanbeiFree"
  ]
};
