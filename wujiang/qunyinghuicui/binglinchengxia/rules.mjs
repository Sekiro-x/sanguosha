import {cardInfo,damage,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,equipmentFromDeck,face,gainSkill,give,loseSkill,many,manySeats,materials,others,own,owners,pick,rank,rawHas,seat,serial,show,turn,virtual,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
export const extraSkillTexts={qyZuojian:'佐谏：出牌阶段结束时，若你本阶段使用的牌数不小于体力值，你可以选择一项：1.令所有装备区里牌数大于你的角色摸一张牌；2.弃置所有装备区里牌数小于你的角色一张手牌。'};
function* niji(c,s,k){
 const seen=k.qyNiji??=[];if(seen.includes(s)||!['basic','trick','delay'].includes(cardInfo(k.kind)?.type))return;seen.push(s);if(!(yield* ask(c,s,'逆击 · 是否摸一张牌？')))return;c.voice(s,'qyNiji');const ks=c.draw(s,1);(turn(c,s).qyNiji??=[]).push(...ks.map(k=>k.id));yield* c.flush();
}
function* nijiEnd(c,s){
 const p=c.p(s),ids=[...(turn(c,s).qyNiji||[])],ks=p.hand.filter(k=>ids.includes(k.id));if(!ks.length)return;
 const usable=ks.filter(k=>playable(c,s,k,{noLimit:true})),chosen=yield* pick(c,s,usable,'逆击 · 可使用其中一张牌，再弃置其余逆击牌',true);
 if(chosen&&p.hand.includes(chosen))yield* useCard(c,s,chosen,{noLimit:true,cancellable:true});
 const remaining=p.hand.filter(k=>ids.includes(k.id));discard(c,remaining,s);turn(c,s).qyNiji=(turn(c,s).qyNiji||[]).filter(id=>!ids.includes(id));yield* c.flush();
}
function* tingxian(c,s,d){const m=turn(c,s);if(m.qyTingxian||!(yield* ask(c,s,'铤险 · 是否摸牌并令部分目标无效？')))return;m.qyTingxian=true;c.voice(s,'qyTingxian');const n=c.p(s).equip.length+1;c.draw(s,n);yield* c.flush();if(!c.p(s).alive)return;const ts=yield* manySeats(c,s,d.targets.filter(t=>c.p(t).alive),'铤险 · 可选择无效目标',Math.min(n,d.targets.length),0);(d.ineffectiveTargets??=[]).push(...ts);}
function* libang(c,s){
 const p=c.p(s),cost=yield* pick(c,s,own(p),'利傍 · 可弃置一张牌',true);if(!cost)return;const ts=others(c,s).filter(t=>own(c.p(t)).length),chosen=yield* manySeats(c,s,ts,'利傍 · 选择两名角色',2,2);if(chosen.length!==2)return;
 p.turnMarks.qyLibang=true;c.voice(s,'qyLibang');c.discard(cost,s);yield* c.flush();const got=[],colors=[];
 for(const t of chosen)if(p.alive&&c.p(t).alive){const k=yield* zone(c,s,t,'利傍 · 获得一张牌',{gain:true});if(k){colors.push(color(face(c,t,k)));c.remove(k,s);c.gain(s,k);got.push(k);yield* c.flush();}}
 if(!p.alive)return;show(c,s,got);const result=yield* judge(c,s,'利傍');if(!p.alive)return;
 if(colors.some(col=>col===color(result))){if(c.g.discard.some(k=>k.id===result.id)){c.remove(result);c.gain(s,result);yield* c.flush();}const valid=chosen.filter(t=>c.p(t).alive&&playable(c,s,virtual('sha'),{target:t,noLimit:true})),t=yield* seat(c,s,valid,'利傍 · 视为对其中一名角色使用杀');if(t!=null)yield* useCard(c,s,virtual('sha'),{target:t,noLimit:true,singleTarget:true});}
 else{const valid=chosen.filter(t=>c.p(t).alive),a=yield* c.choose(s,'利傍 · 交出两张牌或失去体力',[...(own(p).length>=2&&valid.length?[{value:'give',label:'交给其中一名角色两张牌'}]:[]),{value:'hp',label:'失去1点体力'}]);if(a==='give'){const t=yield* seat(c,s,valid,'利傍 · 选择交牌角色'),ks=yield* many(c,s,own(p),'利傍 · 交给两张牌',2,2);give(c,s,t,ks);yield* c.flush();}else yield* c.loseHp(s,1);}
}
function* cuichuan(c,s){const p=c.p(s),k=yield* pick(c,s,p.hand,'榱椽 · 可弃置一张手牌',true);if(!k)return;const t=yield* seat(c,s,c.alive(),'榱椽 · 令一名角色使用随机装备');if(t==null)return;p.turnMarks.qyCuichuan=true;c.voice(s,'qyCuichuan');c.discard(k,s);yield* c.flush();if(!p.alive||!c.p(t).alive)return;const before=c.p(t).equip.length,used=yield* equipmentFromDeck(c,t);if(p.alive){c.draw(s,c.p(t).equip.length);yield* c.flush();}if(used&&c.p(t).equip.length===4&&before!==4&&p.alive){loseSkill(c,s,'qyCuichuan');gainSkill(c,s,'qyZuojian');c.extraTurn(t);}}
function* zuojian(c,s){const p=c.p(s);if((p.turnMarks.qyZuojianCount||0)<p.hp)return;const a=yield* c.choose(s,'佐谏 · 可选择一项',[{value:'draw',label:'令装备数更多者各摸一张牌'},{value:'discard',label:'弃置装备数更少者各一张手牌'},{value:'pass',label:'不发动'}]);if(a==='pass')return;c.voice(s,'qyZuojian');for(const t of c.order(s)){if(a==='draw'&&c.p(t).equip.length>p.equip.length)c.draw(t,1);if(a==='discard'&&c.p(t).equip.length<p.equip.length&&c.p(t).hand.length){const k=yield* zone(c,s,t,'佐谏 · 弃置一张手牌',{equip:false});if(k)c.discard(k,s);}yield* c.flush();}}
function* yijiao(c,s){const t=yield* seat(c,s,others(c,s),'异教 · 可选择一名角色',true);if(t==null)return;const n=Number(yield* c.choose(s,'异教 · 选择一至四',[1,2,3,4].map(n=>({value:String(n),label:String(n)}))));c.p(s).turnMarks.qyYijiao=true;c.voice(s,'qyYijiao');(c.p(t).marks.qyYi??=[]).push({owner:s,count:n*10,active:false});}
function* settleYi(c,s){
 const p=c.p(s),marks=p.marks.qyYi||[];if(!marks.length)return;const sum=turn(c,s).qyYijiaoSum||0,total=marks.reduce((n,a)=>n+a.count,0);
 if(sum<total){const n=Math.min(p.hand.length,1+c.random(3));for(let i=0;i<n;i++){const k=p.hand[c.random(p.hand.length)];c.discard(k,s);}yield* c.flush();}
 else{for(const o of [...new Set(marks.map(a=>a.owner))])if(c.p(o).alive)c.draw(o,sum===total?2:3);yield* c.flush();if(sum===total&&p.alive)c.extraTurn(s);}
}
function* cuirui(c,s){const p=c.p(s),ts=others(c,s).filter(t=>c.p(t).hand.length),chosen=yield* manySeats(c,s,ts,'摧锐 · 可获得至多体力值名角色的手牌',Math.min(p.hp,ts.length),0);if(!chosen.length)return;p.marks.qyCuirui=true;c.voice(s,'qyCuirui');for(const t of chosen)if(p.alive&&c.p(t).hand.length){const k=c.p(t).hand[c.random(c.p(t).hand.length)];c.remove(k,s);c.gain(s,k);yield* c.flush();}}
function* ruizhan(c,o,t){
 if(c.p(t).hand.length<c.p(t).hp||!c.p(t).hand.length||!c.p(o).hand.length||!c.canPindian(o,t)||!(yield* ask(c,o,'锐战 · 是否与其拼点？')))return;c.voice(o,'qyRuizhan');const r=yield* c.pindian(o,t,'锐战'),sha=r.fromCard.kind==='sha'||r.toCard.kind==='sha';if(!c.p(o).alive||!c.p(t).alive||!r.won&&!sha)return;
 const k={...virtual('sha'),qyRuizhan:{owner:o,target:t,both:r.won&&sha,done:false}};if(playable(c,o,k,{target:t,noLimit:true}))yield* useCard(c,o,k,{target:t,noLimit:true,singleTarget:true});
}
function* shilie(c,s){const p=c.p(s),pile=p.piles.qyShilie??=[],opts=[];if(own(p).length>=2)opts.push({value:'store',label:'回复1点体力，将两张牌置于武将牌上'});if(pile.length>=2)opts.push({value:'take',label:'失去1点体力，获得武将牌上两张牌'});const a=yield* c.choose(s,'示烈 · 可选择一项',[...opts,{value:'pass',label:'不发动'}]);if(a==='pass')return;p.turnMarks.qyShilie=true;c.voice(s,'qyShilie');if(a==='store'){yield* c.recover(s,1);if(!p.alive)return;const n=Math.min(2,own(p).length),ks=yield* many(c,s,own(p),'示烈 · 选择放置的两张牌',n,n);c.toPile(s,'qyShilie',ks);while(pile.length>c.g.players.length){const k=pile[0];c.remove(k);c.discard(k);}yield* c.flush();}else{yield* c.loseHp(s,1);if(!p.alive)return;const ks=yield* many(c,s,pile,'示烈 · 选择获得两张牌',2,2);for(const k of ks)c.remove(k);c.gain(s,...ks);yield* c.flush();}}
function* fengshi(c,o,other,k,target){if(!own(c.p(o)).length||!own(c.p(other)).length||!(yield* ask(c,o,'锋势 · 是否弃置双方各一张牌令伤害+1？')))return;const cost=yield* pick(c,o,own(c.p(o)),'锋势 · 弃置自己一张牌'),theirs=yield* zone(c,o,other,'锋势 · 弃置对方一张牌');if(!theirs)return;c.voice(o,'qyFengshi');c.discard(cost,o);c.discard(theirs,o);const mark=k.qyFengshi??={};mark[target]=(mark[target]||0)+1;yield* c.flush();}
function* funing(c,s){if(!(yield* ask(c,s,'抚宁 · 是否摸两张牌并按次数弃牌？')))return;const p=c.p(s),m=turn(c,s),n=m.qyFuning=(m.qyFuning||0)+1;c.voice(s,'qyFuning');c.draw(s,2);yield* c.flush();if(!p.alive)return;const count=Math.min(n,own(p).length);if(count){const ks=yield* many(c,s,own(p),'抚宁 · 弃置'+count+'张牌',count,count);discard(c,ks,s);yield* c.flush();}}
function bingjiSuit(c,s){const hand=c.p(s).hand;if(!hand.length)return null;const suits=[...new Set(hand.map(k=>face(c,s,k).suit))];return suits.length===1&&!c.p(s).turnMarks.qyBingji?.includes(suits[0])?suits[0]:null;}
function* bingji(c,s){const suit=bingjiSuit(c,s);if(!suit)return;const pairs=['tao','sha'].flatMap(kind=>others(c,s).filter(t=>playable(c,s,virtual(kind),{target:t,healTarget:kind==='tao'?t:undefined,noLimit:true})).map(t=>({kind,t})));const kind=yield* c.choose(s,'秉纪 · 可选择视为使用的牌',[...['tao','sha'].filter(k=>pairs.some(a=>a.kind===k)).map(value=>({value,label:cardInfo(value).name})),{value:'pass',label:'不发动'}]);if(kind==='pass')return;const t=yield* seat(c,s,pairs.filter(a=>a.kind===kind).map(a=>a.t),'秉纪 · 选择其他目标');if(t==null)return;const card=virtual(kind);yield* useCard(c,s,card,{target:t,healTarget:kind==='tao'?t:undefined,noLimit:true,singleTarget:true,confirmUse:function*(){c.voice(s,'qyBingji');(c.p(s).turnMarks.qyBingji??=[]).push(suit);show(c,s,c.p(s).hand);return true;}});}
export const rangeBonus=(c,s)=>c.has(s,'qyBenshi')?1:0;
export const ignoresCardDistance=(c,s,t,k)=>!!k&&c.has(s,'qyWujie')&&color(k)==null;
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=(c,s,t,k)=>ignoresCardDistance(c,s,t,k)||k?.qyDouzhen==='yin';
export function effectiveCard(c,s,k,area){if(area!=='hand'||c.g.turn!==s||!c.has(s,'qyDouzhen')||category(k)!=='basic')return k;const yin=!!c.p(s).marks.qyDouzhen;if(color(k)===(yin?'red':'black'))return {...k,kind:yin?'sha':'juedou',originalKind:k.originalKind||k.kind,originalNature:k.nature,nature:undefined,qyDouzhen:yin?'yin':'yang'};return k;}
export function cardAllowed(c,s,k,mode){if(c.g.turn!==s||!c.has(s,'qyDouzhen'))return true;const yin=!!c.p(s).marks.qyDouzhen;return !materials(k).some(x=>category(c.printed(x))==='basic'&&color(c.printed(x))===(yin?'red':'black')&&k.kind!==(yin?'sha':'juedou'));}
export function activeSkills(c,s){const p=c.p(s),a=[];
 if(c.has(s,'qyLibang')&&!p.turnMarks.qyLibang&&own(p).length&&others(c,s).filter(t=>own(c.p(t)).length).length>=2)a.push(active('qyLibang','利傍'));
 if(c.has(s,'qyCuichuan')&&!p.turnMarks.qyCuichuan&&p.hand.length)a.push(active('qyCuichuan','榱椽'));
 if(c.has(s,'qyYijiao')&&!p.turnMarks.qyYijiao&&others(c,s).length)a.push(active('qyYijiao','异教'));
 if(c.has(s,'qyCuirui')&&!p.marks.qyCuirui&&p.hp>0&&others(c,s).some(t=>c.p(t).hand.length))a.push(active('qyCuirui','摧锐'));
 if(c.has(s,'qyShilie')&&!p.turnMarks.qyShilie&&(own(p).length>=2||p.piles.qyShilie?.length>=2))a.push(active('qyShilie','示烈'));
 if(c.has(s,'qyBingji')&&bingjiSuit(c,s)&&['sha','tao'].some(kind=>others(c,s).some(t=>playable(c,s,virtual(kind),{target:t,healTarget:kind==='tao'?t:undefined,noLimit:true}))))a.push(active('qyBingji','秉纪'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;yield* ({qyLibang:libang,qyCuichuan:cuichuan,qyYijiao:yijiao,qyCuirui:cuirui,qyShilie:shilie,qyBingji:bingji}[id])(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='turnBeginning')for(const a of p.marks.qyYi||[])a.active=true;
 if(e==='enterPlayPhase')for(const k of ['qyLibang','qyCuichuan','qyYijiao','qyShilie','qyBingji','qyZuojianCount'])delete p.turnMarks[k];
 if(e==='preparePhase')for(const o of owners(c,'qyRuizhan').filter(o=>o!==s))yield* ruizhan(c,o,s);
 if(e==='useCard'){
  turn(c,s).qyYijiaoSum=(turn(c,s).qyYijiaoSum||0)+rank(d.card);if(c.g.inPlay&&c.g.turn===s)p.turnMarks.qyZuojianCount=(p.turnMarks.qyZuojianCount||0)+1;
  if(d.card?.qyDouzhen){p.marks.qyDouzhen=d.card.qyDouzhen==='yang';c.voice(s,'qyDouzhen');}
  if(c.has(s,'qyFuning'))yield* funing(c,s);
 }
 if(e==='respondCard'&&d.card?.qyDouzhen){p.marks.qyDouzhen=d.card.qyDouzhen==='yang';c.voice(s,'qyDouzhen');}
 if(e==='targetsSpecified'){
  if(c.has(s,'qyBenshi')&&d.card?.kind==='sha'){const all=others(c,s).filter(t=>c.inAttackRange(s,t)&&(d.targets.includes(t)||c.canAddTarget(s,t,d.card,d.targets)));d.targets=[...new Set([...d.targets,...all])];}
  if(c.has(s,'qyTingxian')&&d.card?.kind==='sha')yield* tingxian(c,s,d);
  if(d.card?.qyDouzhen==='yang')for(const t of d.targets)if(c.p(t).alive){const k=yield* zone(c,s,t,'斗阵 · 获得目标一张牌',{gain:true});if(k){c.remove(k,s);c.gain(s,k);yield* c.flush();}}
  if(cardInfo(d.card?.kind)?.type!=='equip'){
   if(c.has(s,'qyFengshi')){const ts=d.targets.filter(t=>t!==s&&c.p(t).alive&&c.p(t).hand.length<p.hand.length&&own(c.p(t)).length);const t=yield* seat(c,s,ts,'锋势 · 可选择一名目标',true);if(t!=null)yield* fengshi(c,s,t,d.card,t);}
   for(const t of d.targets)if(t!==s&&c.has(t,'qyFengshi')&&c.p(t).hand.length<p.hand.length)yield* fengshi(c,t,s,d.card,t);
  }
  for(const t of d.targets||[])if(c.has(t,'qyNiji'))yield* niji(c,t,d.card);
 }
 if(e==='beforeCardEffect'&&c.has(s,'qyNiji'))yield* niji(c,s,d.card);
 if(e==='beforeDealDamage'&&d.card?.qyFengshi?.[d.target])d.amount+=d.card.qyFengshi[d.target];
 if(e==='beforeDamage'&&c.has(s,'qyZhengxu')&&turn(c,s).qyZhengxuLost&&!turn(c,s).qyZhengxuPrevent&&(yield* ask(c,s,'正序 · 是否防止此次伤害？'))){turn(c,s).qyZhengxuPrevent=true;d.cancelled=true;c.voice(s,'qyZhengxu');}
 if(e==='damageLanded')turn(c,s).qyZhengxuDamaged=true;
 if(e==='damageFinished'&&d.card?.qyRuizhan){const a=d.card.qyRuizhan;if(a.both&&!a.done&&d.target===a.target&&c.p(a.owner).alive&&p.alive){a.done=true;const k=yield* zone(c,a.owner,s,'锐战 · 获得一张牌',{gain:true});if(k){c.remove(k,a.owner);c.gain(a.owner,k);yield* c.flush();}}}
 if(e==='loseCards'){
  const m=turn(c,s);m.qyZhengxuLost=true;
  if(c.has(s,'qyZhengxu')&&m.qyZhengxuDamaged&&!m.qyZhengxuDraw&&(d.cards||[]).length&&(yield* ask(c,s,'正序 · 是否摸等量的牌？'))){m.qyZhengxuDraw=true;c.voice(s,'qyZhengxu');c.draw(s,d.cards.length);yield* c.flush();}
  if(m.qyNiji){const lost=new Set((d.cards||[]).filter((k,i)=>d.zones[i]==='hand').map(k=>k.id));m.qyNiji=m.qyNiji.filter(id=>!lost.has(id));}
 }
 if(e==='dying')for(const o of owners(c,'qyLiewei'))if(c.g.turn===o||(turn(c,o).qyLiewei||0)<c.p(o).hp)if(yield* ask(c,o,'裂围 · 是否摸一张牌？')){turn(c,o).qyLiewei=(turn(c,o).qyLiewei||0)+1;c.voice(o,'qyLiewei');c.draw(o,1);yield* c.flush();}
 if(e==='afterPlayPhase'&&c.has(s,'qyZuojian'))yield* zuojian(c,s);
 if(e==='endPhase'){for(const o of owners(c,'qyNiji'))yield* nijiEnd(c,o);yield* settleYi(c,s);}
 if(e==='deathReward'&&d.source!=null&&d.source!==d.target&&rawHas(c,d.target,'qyWujie'))d.cancelled=true;
 if(e==='beforeDeathCleanup'&&rawHas(c,s,'qyShilie')&&p.piles.qyShilie?.length){const t=yield* seat(c,s,others(c,s).filter(t=>t!==d.source),'示烈 · 可交出武将牌上的所有牌',true);if(t!=null){c.voice(s,'qyShilie');give(c,s,t,[...p.piles.qyShilie]);yield* c.flush();}}
 if(e==='death')for(const o of owners(c,'qyQibie'))if(c.p(o).hand.length&&(yield* ask(c,o,'泣别 · 是否弃置所有手牌回复并摸牌？'))){const ks=[...c.p(o).hand];c.voice(o,'qyQibie');discard(c,ks,o);yield* c.flush();if(c.p(o).alive){yield* c.recover(o,1);c.draw(o,ks.length+2);yield* c.flush();}}
 if(e==='turnFinished')if(p.marks.qyYi)p.marks.qyYi=p.marks.qyYi.filter(a=>!a.active);
}
export function publicState(g,p){return {marks:[...(p.marks.qyYi?.length?['异×'+p.marks.qyYi.reduce((n,a)=>n+a.count,0)]:[]),...(p.piles.qyShilie?.length?['示烈×'+p.piles.qyShilie.length]:[]),...((p.hero==='李异谢旌'||p.extraSkills?.includes('qyDouzhen'))?['斗阵 · '+(p.marks.qyDouzhen?'阴':'阳')]:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyNiji": [
    "marks.qyExpansionTurn.qyNiji"
  ],
  "qyTingxian": [
    "marks.qyExpansionTurn.qyTingxian"
  ],
  "qyBenshi": [],
  "qyLibang": [],
  "qyWujie": [],
  "qyCuichuan": [],
  "qyZhengxu": [
    "marks.qyExpansionTurn.qyZhengxuDamaged",
    "marks.qyExpansionTurn.qyZhengxuDraw",
    "marks.qyExpansionTurn.qyZhengxuLost",
    "marks.qyExpansionTurn.qyZhengxuPrevent"
  ],
  "qyDouzhen": [
    "marks.qyDouzhen"
  ],
  "qyYijiao": [],
  "qyQibie": [],
  "qyCuirui": [
    "marks.qyCuirui"
  ],
  "qyLiewei": [
    "marks.qyExpansionTurn.qyLiewei"
  ],
  "qyRuizhan": [],
  "qyShilie": [],
  "qyFengshi": [],
  "qyFuning": [
    "marks.qyExpansionTurn.qyFuning"
  ],
  "qyBingji": [],
  "qyZuojian": [
    "turnMarks.qyZuojianCount"
  ]
};
