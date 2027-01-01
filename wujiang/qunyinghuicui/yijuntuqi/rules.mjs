import {cardInfo,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,give,many,others,own,owners,pick,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
export {heroes} from './roster.mjs';
export const extraSkillTexts={
 qyPanqin:'叛侵：出牌阶段或弃牌阶段结束时，你可以将弃牌堆中你本阶段弃置的牌当【南蛮入侵】使用。当此牌指定目标后，若目标数不小于转化此牌的牌数，你执行并移除“蛮王”的最后一项，然后加1点体力上限并回复1点体力。',
 qyYuxiang:'驭象：锁定技，①你计算与其他角色的距离-2；②当你使用【杀】指定距离2以内的角色为目标后，其不能响应此【杀】。'
};
const serial=c=>c.g.turnSerial||0;
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const damageOptions=[['sha','杀'],['juedou','决斗'],['nanman','南蛮入侵'],['wanjian','万箭齐发'],['huogong','火攻'],['shandian','闪电']];
const relation=p=>Math.sign(p.hand.length-p.hp);
function add(c,s,id){const p=c.p(s);p.disabledSkills=(p.disabledSkills||[]).filter(x=>x!==id);if(!p.extraSkills?.includes(id))(p.extraSkills??=[]).push(id);}
function lose(c,s,id){const p=c.p(s);p.extraSkills=(p.extraSkills||[]).filter(x=>x!==id);if(c.heroes[p.hero]?.skills?.[id]&&!p.disabledSkills?.includes(id))(p.disabledSkills??=[]).push(id);}
function turnDiscard(c){if(!c.g.qyDiscardTurn||c.g.qyDiscardTurn.serial!==serial(c))c.g.qyDiscardTurn={serial:serial(c),ids:[]};return c.g.qyDiscardTurn;}
function tanluanUsed(c,s){const p=c.p(s);if(!p.marks.qyTanluanUsed||p.marks.qyTanluanUsed.serial!==serial(c))p.marks.qyTanluanUsed={serial:serial(c),ids:[]};return p.marks.qyTanluanUsed.ids;}
const manwangCount=(c,s)=>c.p(s).marks.qyManwangCount??4;
function* manwangStep(c,s,step){
 if(!c.p(s).alive)return;
 if(step===1)add(c,s,'qyPanqin');
 if(step===2)c.draw(s,1);
 if(step===3)yield* c.recover(s,1);
 if(step===4){c.draw(s,2);lose(c,s,'qyPanqin');}
 yield* c.flush();
}
function* manwang(c,s){
 const ks=yield* many(c,s,own(c.p(s)),'蛮王 · 选择弃置的牌',1,own(c.p(s)).length);if(!ks.length)return;
 c.voice(s,'qyManwang');discard(c,ks,s);yield* c.flush();
 for(let n=1;n<=Math.min(ks.length,manwangCount(c,s))&&c.p(s).alive;n++)yield* manwangStep(c,s,n);
}
function* panqin(c,s){
 const m=c.p(s).marks.qyPanqinPhase,ks=(m?.serial===serial(c)?m.ids:[]).map(id=>c.g.discard.find(k=>k.id===id)).filter(Boolean);
 if(!ks.length||!(yield* ask(c,s,'叛侵 · 是否将本阶段弃牌当南蛮入侵使用？')))return;
 const card=virtual('nanman',ks);card.qyPanqin=s;
 if(playable(c,s,card,{noLimit:true}))yield* useCard(c,s,card,{virtual:true,noLimit:true,confirmUse:function*(){c.voice(s,'qyPanqin');for(const k of ks)c.remove(k);return true;}});
}
function* manhou(c,s){
 const v=yield* c.choose(s,'蛮后 · 选择摸牌数并执行前等量项',[1,2,3,4].map(n=>({value:String(n),label:String(n)+'张'}))),n=Number(v),p=c.p(s);
 p.turnMarks.qyManhou=true;c.voice(s,'qyManhou');c.draw(s,n);yield* c.flush();if(!p.alive)return;
 lose(c,s,'qyTanluan');
 if(n>=2&&p.hand.length){const k=yield* pick(c,s,p.hand,'蛮后 · 弃置一张手牌');c.discard(k,s);yield* c.flush();}
 if(n>=3&&p.alive){
  const ts=c.alive().filter(t=>[...c.p(t).equip,...c.p(t).judges].some(k=>c.canDiscard(s,t,k)));
  const t=yield* seat(c,s,ts,'蛮后 · 选择有场上牌的角色');if(t!=null){const k=yield* zone(c,s,t,'蛮后 · 弃置场上一张牌',{hand:false,equip:true,judge:true});if(k)c.discard(k,s);yield* c.flush();}
 }
 if(n>=4&&p.alive){yield* c.loseHp(s,1);if(p.alive){add(c,s,'qyTanluan');delete p.turnMarks.qyTanluan;}}
}
function tanluanCards(c,s){const ids=turnDiscard(c).ids,used=tanluanUsed(c,s);return c.g.discard.filter(k=>ids.includes(k.id)&&!used.includes(k.id)&&playable(c,s,k,{fromPile:c.g.discard}));}
function* tanluan(c,s){
 const ks=tanluanCards(c,s),k=yield* pick(c,s,ks,'探乱 · 可使用本回合弃置的牌',true);if(!k)return;
 const card={...k,qyTanluan:s};
 yield* useCard(c,s,card,{fromPile:c.g.discard,cancellable:true,confirmUse:function*(){c.voice(s,'qyTanluan');c.p(s).turnMarks.qyTanluan=true;tanluanUsed(c,s).push(k.id);return true;}});
}
function* gangu(c,o){
 const p=c.p(o);if(p.marks.qyGangu===serial(c))return;p.marks.qyGangu=serial(c);c.voice(o,'qyGangu');c.draw(o,3);yield* c.flush();
 if(p.alive&&c.alive().some(t=>c.p(t).hp<p.hp))yield* c.loseHp(o,1);
}
function* kuizhen(c,s){
 const p=c.p(s),t=yield* seat(c,s,others(c,s),'溃阵 · 可与一名角色交换手牌',true);if(t==null)return;
 const ks=yield* many(c,s,p.hand,'溃阵 · 选择交给的手牌',1,p.hand.length);if(!ks.length)return;p.turnMarks.qyKuizhen=true;c.voice(s,'qyKuizhen');
 give(c,s,t,ks);yield* c.flush();if(!p.alive||!c.p(t).alive)return;
 const got=[];for(let n=0;n<ks.length&&c.p(t).hand.length;n++){const hand=c.p(t).hand,k=hand[c.random(hand.length)];c.remove(k,s);got.push(k);}c.gain(s,...got);yield* c.flush();
 const tagged=ks.filter(k=>c.p(t).hand.some(x=>x.id===k.id));if(!tagged.length)return;
 const map=c.g.qyKuizhenCards??={};for(const k of tagged)map[k.id]={owner:s,holder:t};
 (c.p(t).marks.qyKuizhen??=[]).push({owner:s,ids:tagged.map(k=>k.id),due:null});
}
function* anliao(c,s){
 const ts=c.alive().filter(t=>own(c.p(t)).length),t=yield* seat(c,s,ts,'安辽 · 可重铸一名角色的一张牌',true);if(t==null)return;
 const k=yield* zone(c,s,t,'安辽 · 选择重铸牌',{gain:true});if(!k)return;c.p(s).turnMarks.qyAnliao=(c.p(s).turnMarks.qyAnliao||0)+1;c.voice(s,'qyAnliao');
 c.remove(k,s);c.discard(k);yield* c.flush();if(c.p(t).alive)c.draw(t,1);yield* c.flush();
}
function* zhenze(c,s){
 const v=yield* c.choose(s,'震泽 · 可选择失去体力或回复体力',[{value:'lose',label:'大小关系不同者各失去1点体力'},{value:'heal',label:'大小关系相同者各回复1点体力'},{value:'pass',label:'不发动'}]);if(v==='pass')return;
 c.voice(s,'qyZhenze');const same=relation(c.p(s)),ts=c.order(s).filter(t=>(relation(c.p(t))===same)===(v==='heal'));
 for(const t of ts)if(c.p(t).alive){if(v==='heal')yield* c.recover(t,1);else yield* c.loseHp(t,1);}
}
function* manzhi(c,s){
 const p=c.p(s),used=p.turnMarks.qyManzhi??=[];if(p.hp!==p.turnMarks.qyManzhiHp||used.length>=2)return;
 const t=yield* seat(c,s,others(c,s),'蛮智 · 可选择一名其他角色',true);if(t==null)return;
 const v=yield* c.choose(s,'蛮智 · 选择本回合未选的一项',[{value:'slash',label:'令其交给两张牌，然后其视为使用无距离限制的杀'},{value:'exchange',label:'获得其至多两张区域牌，交还等量牌并摸牌'}].filter(x=>!used.includes(x.value)));
 used.push(v);c.voice(s,'qyManzhi');
 if(v==='slash'){
  const n=Math.min(2,own(c.p(t)).length),ks=n?yield* many(c,t,own(c.p(t)),'蛮智 · 交给两张牌',n,n):[];give(c,t,s,ks);yield* c.flush();
  const card=virtual('sha');if(c.p(t).alive&&playable(c,t,card,{noLimit:true,ignoreRange:true}))yield* useCard(c,t,card,{virtual:true,noLimit:true,ignoreRange:true});
 }else{
  const max=Math.min(2,own(c.p(t)).length+c.p(t).judges.length),v=yield* c.choose(s,'蛮智 · 选择获得的牌数',Array.from({length:max+1},(_,n)=>({value:String(n),label:n+'张'}))),got=[];
  for(let n=0;n<Number(v)&&p.alive&&c.p(t).alive;n++){const k=yield* zone(c,s,t,'蛮智 · 获得区域内的牌',{judge:true,gain:true});if(!k)break;c.remove(k,s);c.gain(s,k);got.push(k);yield* c.flush();}
  if(p.alive&&c.p(t).alive&&got.length){const n=Math.min(got.length,own(p).length),ks=n?yield* many(c,s,own(p),'蛮智 · 交还等量牌',n,n):[];give(c,s,t,ks);yield* c.flush();}
  if(p.alive)c.draw(s,1);yield* c.flush();
 }
}
function zhoufaMaterials(c,s){return own(c.p(s)).filter(k=>category(face(c,s,k))!=='basic');}
function* zhoufa(c,s){
 const k=yield* pick(c,s,zhoufaMaterials(c,s),'咒法 · 选择一张非基本牌',true);if(!k)return;
 const opts=damageOptions.filter(([kind])=>playable(c,s,virtual(kind,[k],kind==='sha'?'thunder':undefined)));
 if(!opts.length)return;const kind=yield* c.choose(s,'咒法 · 选择一种伤害牌',opts.map(([value,label])=>({value,label})));
 const card=kind==='shandian'?{...face(c,s,k),kind,originalKind:k.originalKind||k.kind,qyZhoufa:true}:{...virtual(kind,[k],kind==='sha'?'thunder':undefined),suit:face(c,s,k).suit,rank:face(c,s,k).rank,qyZhoufa:true};
 yield* useCard(c,s,card,{virtual:kind!=='shandian',cancellable:true,confirmUse:function*(){c.voice(s,'qyZhoufa');c.p(s).turnMarks.qyZhoufa=true;if(kind!=='shandian')c.remove(k);return true;}});
}
function* shouqun(c,s,d){
 if(!(yield* ask(c,s,'兽群 · 是否改为展示体力上限张牌？')))return;c.voice(s,'qyShouqun');d.skip=true;
 const p=c.p(s),ks=[];for(let n=0;n<p.maxHp;n++){const k=c.takeTop();if(k)ks.push(k);}show(c,s,ks);
 const v=yield* c.choose(s,'兽群 · 选择获得牌的方式',[{value:'select',label:'获得杀、酒、锦囊与坐骑，恢复一点体力上限'},{value:'all',label:'获得全部并拥有驭象；受火伤害后降低上限'}]);
 const gained=v==='all'?ks:ks.filter(k=>['sha','jiu'].includes(k.kind)||category(k)==='trick'||['offhorse','defhorse'].includes(cardInfo(k.kind)?.slot));
 c.gain(s,...gained);for(const k of ks)if(!gained.includes(k))c.discard(k);
 if(v==='select'){const initial=c.heroes[p.hero]?.hp||5;if(p.maxHp<initial)p.maxHp++;}
 else{p.marks.qyShouqun=true;add(c,s,'qyYuxiang');}
 yield* c.flush();
}
function* xiongyi(c,s){
 const t=yield* seat(c,s,others(c,s),'雄异 · 可与一名角色各摸三张牌',true);if(t==null)return;
 const p=c.p(s);p.marks.qyXiongyiUsed=true;p.marks.qyXiongyiEver=true;c.voice(s,'qyXiongyi');
 for(const i of c.order(s).filter(i=>i===s||i===t)){if(c.p(i).alive)c.draw(i,3);yield* c.flush();}
 if(p.alive&&!p.marks.qyXiongyiNoHeal&&others(c,s).every(i=>p.hp<c.p(i).hp))yield* c.recover(s,1);
}
export const grantsSkill=(c,s,id)=>id==='qyYuxiang'&&!!c.p(s).marks.qyShouqun;
export const distanceBonus=(c,s,t)=>c.has(s,'qyYuxiang')?-2:0;
export function activeSkills(c,s){
 const p=c.p(s),out=[];
 if(c.has(s,'qyManwang')&&own(p).length)out.push(active('qyManwang','蛮王'));
 if(c.has(s,'qyManhou')&&!p.turnMarks.qyManhou)out.push(active('qyManhou','蛮后'));
 if(c.has(s,'qyTanluan')&&!p.turnMarks.qyTanluan&&tanluanCards(c,s).length)out.push(active('qyTanluan','探乱'));
 if(c.has(s,'qyKuizhen')&&!p.turnMarks.qyKuizhen&&p.hand.length&&others(c,s).length)out.push(active('qyKuizhen','溃阵'));
 if(c.has(s,'qyAnliao')&&(p.turnMarks.qyAnliao||0)<c.alive().filter(t=>['群','qun'].includes(c.kingdom(t))).length&&c.alive().some(t=>own(c.p(t)).length))out.push(active('qyAnliao','安辽'));
 if(c.has(s,'qyZhoufa')&&!p.turnMarks.qyZhoufa&&zhoufaMaterials(c,s).some(k=>damageOptions.some(([kind])=>playable(c,s,virtual(kind,[k])))))out.push(active('qyZhoufa','咒法'));
 if(c.has(s,'qyXiongyi')&&!p.marks.qyXiongyiUsed&&others(c,s).length)out.push(active('qyXiongyi','雄异'));
 return out;
}
export function* useSkill(c,s,id){
 if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;
 const methods={qyManwang:manwang,qyManhou:manhou,qyTanluan:tanluan,qyKuizhen:kuizhen,qyAnliao:anliao,qyZhoufa:zhoufa,qyXiongyi:xiongyi};if(!methods[id])return false;yield* methods[id](c,s);return true;
}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='turnBeginning'){
  delete p.turnMarks.qyManzhi;delete p.turnMarks.qyManzhiHp;
  if(p.marks.qyShouqun){delete p.marks.qyShouqun;lose(c,s,'qyYuxiang');}
 }
 if(e==='enterPlayPhase'){
  for(const key of ['qyManhou','qyTanluan','qyKuizhen','qyAnliao','qyZhoufa'])delete p.turnMarks[key];
  p.marks.qyPanqinPhase={serial:serial(c),phase:'play',ids:[]};
 }
 if(e==='discardPhase'){
  p.marks.qyPanqinPhase={serial:serial(c),phase:'discard',ids:[]};
  if(c.has(s,'qyZhenze'))yield* zhenze(c,s);
 }
 if(e==='cardsDiscarded'){
  const ids=(d.cards||[]).map(k=>k.id),m=turnDiscard(c);m.ids=[...new Set([...m.ids,...ids])];
  const phase=p.marks.qyPanqinPhase;
  if(phase?.serial===serial(c)&&c.g.turn===s&&(c.g.inPlay&&phase.phase==='play'||c.g.discarding===s&&phase.phase==='discard'))phase.ids=[...new Set([...phase.ids,...ids])];
 }
 if((e==='afterPlayPhase'||e==='afterDiscardPhase')&&c.has(s,'qyPanqin'))yield* panqin(c,s);
 if(e==='targetsSpecified'){
  if(d.card?.qyPanqin===s&&(d.targets?.length||0)>=d.card.subcards.length){const n=manwangCount(c,s);c.p(s).marks.qyManwangCount=Math.max(0,n-1);if(n)yield* manwangStep(c,s,n);if(p.alive){p.maxHp++;yield* c.recover(s,1);yield* c.flush();}}
  if(c.has(s,'qyYuxiang')&&d.card?.kind==='sha'){const ts=d.targets.filter(t=>c.distance(s,t)<=2);if(ts.length){c.voice(s,'qyYuxiang');d.card.cannotRespondSeats=[...new Set([...(d.card.cannotRespondSeats||[]),...ts])];}}
 }
 if(e==='cardCountered'&&d.card?.qyTanluan!=null)delete c.p(d.card.qyTanluan).turnMarks.qyManhou;
 if(e==='damageFinished'&&d.card?.qyTanluan!=null&&d.source===d.card.qyTanluan&&d.target!==d.source)delete c.p(d.source).turnMarks.qyManhou;
 if(e==='hpLostFinished')for(const o of owners(c,'qyGangu').filter(o=>o!==s))yield* gangu(c,o);
 if(e==='useCard'){
  const materials=d.card.subcards||(d.card.id?[d.card]:[]),os=new Set(materials.map(k=>c.g.qyKuizhenCards?.[k.id]?.owner).filter(o=>o!=null&&o!==s&&c.has(o,'qyKuizhen')));
  for(const o of os){c.voice(o,'qyKuizhen');c.draw(o,1);yield* c.flush();}
 }
 if(e==='loseCards')for(const mark of p.marks.qyKuizhen||[])if(mark.due==null){mark.ids=mark.ids.filter(id=>p.hand.some(k=>k.id===id));if(!mark.ids.length)mark.due=serial(c);}
 if(e==='afterGainCards')for(const k of d.cards||[]){const a=c.g.qyKuizhenCards?.[k.id];if(a&&a.holder!==s)delete c.g.qyKuizhenCards[k.id];}
 if(e==='cardsEnteredDiscard')for(const k of d.cards||[])if(c.g.qyKuizhenCards)delete c.g.qyKuizhenCards[k.id];
 if(e==='turnFinished')for(const q of c.g.players){
  const due=(q.marks.qyKuizhen||[]).filter(m=>m.due===serial(c));q.marks.qyKuizhen=(q.marks.qyKuizhen||[]).filter(m=>m.due!==serial(c));
  for(const mark of due)if(q.alive)yield* c.loseHp(q.seat,1);
 }
 if(e==='beforeTrickTarget'&&d.card?.kind==='nanman'&&c.has(s,'qyManyi')){c.voice(s,'qyManyi');d.cancelled=true;}
 if(e==='preparePhase'&&c.has(s,'qyManzhi')){p.turnMarks.qyManzhiHp=p.hp;yield* manzhi(c,s);}
 if(e==='endPhase'&&c.has(s,'qyManzhi'))yield* manzhi(c,s);
 if(e==='beforeDealDamage'&&d.card?.qyZhoufa)d.nature='thunder';
 if(e==='drawPhase'&&c.has(s,'qyShouqun'))yield* shouqun(c,s,d);
 if(e==='afterDamage'&&p.marks.qyShouqun&&d.nature==='fire')yield* c.loseMaxHp(s,1);
 if(e==='quitDying'&&c.has(s,'qyXiongyi')&&p.marks.qyXiongyiEver){p.marks.qyXiongyiUsed=false;p.marks.qyXiongyiNoHeal=true;}
}
export function publicState(g,p){return {marks:[...(p.marks.qyManwangCount!=null?['蛮王 · 剩余'+p.marks.qyManwangCount+'项']:[]),...(p.marks.qyShouqun?['兽群 · 驭象']:[]),...(p.marks.qyXiongyiUsed?['雄异已用']:[]),...(p.marks.qyXiongyiNoHeal?['雄异 · 已删回复']:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyManwang": [
    "marks.qyManwangCount"
  ],
  "qyManhou": [],
  "qyTanluan": [
    "marks.qyTanluanUsed"
  ],
  "qyGangu": [
    "marks.qyGangu"
  ],
  "qyKuizhen": [],
  "qyZhenze": [],
  "qyAnliao": [],
  "qyManyi": [],
  "qyManzhi": [
    "turnMarks.qyManzhiHp"
  ],
  "qyZhoufa": [],
  "qyShouqun": [
    "marks.qyShouqun"
  ],
  "mashu": [],
  "qyXiongyi": [
    "marks.qyXiongyiUsed",
    "marks.qyXiongyiEver",
    "marks.qyXiongyiNoHeal"
  ],
  "qyPanqin": [
    "marks.qyPanqinPhase"
  ],
  "qyYuxiang": [
    "marks.qyShouqun"
  ]
};
