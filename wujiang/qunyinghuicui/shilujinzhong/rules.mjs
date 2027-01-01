import {cardInfo,damage} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,face,give,many,materials,others,own,owners,pick,rank,rawHas,seat,serial,show,turn,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
function* zijue(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s),'赀爵 · 可令一名角色声明数字',true);if(t==null)return;p.turnMarks.qyZijue=true;c.voice(s,'qyZijue');const n=Number(yield* c.choose(t,'赀爵 · 声明2至4',[2,3,4].map(n=>({value:String(n),label:String(n)}))));if(own(p).length>=n&&(yield* ask(c,s,'赀爵 · 是否交给'+n+'张牌并获得加成？'))){const ks=yield* many(c,s,own(p),'赀爵 · 选择交给的牌',n,n);give(c,s,t,ks);p.marks.qyZijue=n;yield* c.flush();if(p.alive)yield* c.recover(s,1);}else{c.draw(s,n);yield* c.flush();}}
function* chibi(c,o,s,d){if(turn(c,o).qyChibiBan||!c.p(o).hand.length||!c.p(s).hand.length||!c.canPindian(o,s)||!d.targets.some(t=>c.distance(s,t)>1)||!(yield* ask(c,o,'斥避 · 是否与用牌者拼点？')))return;c.voice(o,'qyChibi');const r=yield* c.pindian(o,s,'斥避');if(r.won){(d.ineffectiveTargets??=[]).push(...d.targets);d.card.qyChibiOwner=o;}else{if(!d.targets.includes(o))d.targets.push(o);turn(c,o).qyChibiBan=true;}}
export function equalPartitions(ks){const sums=new Map(),out=[];for(let mask=1;mask<(1<<ks.length);mask++){let sum=0;for(let i=0;i<ks.length;i++)if(mask&(1<<i))sum+=rank(ks[i]);const peers=sums.get(sum)||[];for(const other of peers)if(!(mask&other))out.push([other,mask]);peers.push(mask);sums.set(sum,peers);}return out;}
function* selectMask(c,s,ks,masks,label){let selected=0;while(true){const candidates=[...new Set(masks.filter(m=>(m&selected)===selected))],complete=candidates.includes(selected),opts=ks.filter((k,i)=>!(selected&(1<<i))&&candidates.some(m=>m&(1<<i))).map(k=>({value:k.id,card:k.id,label:c.label(k)}));if(complete)opts.push({value:'done',label:'此组选择完毕'});if(selected===0)opts.push({value:'pass',label:'不分组'});const v=yield* c.choose(s,label,opts);if(v==='pass')return 0;if(v==='done')return selected;selected|=1<<ks.findIndex(k=>k.id===v);}}
function* yanjiao(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s),'严教 · 可令一名角色分组',true);if(t==null)return;p.turnMarks.qyYanjiao=true;c.voice(s,'qyYanjiao');const ks=[];for(let n=0;n<4+(p.marks.qyYanjiaoExtra||0);n++){const k=c.takeTop();if(k)ks.push(k);}delete p.marks.qyYanjiaoExtra;show(c,s,ks);const pairs=equalPartitions(ks);let a=0,b=0;if(pairs.length){a=yield* selectMask(c,t,ks,pairs.flat(),'严教 · 选择点数相等的第一组');if(a){const bs=pairs.flatMap(([x,y])=>x===a?[y]:y===a?[x]:[]);b=yield* selectMask(c,t,ks,bs,'严教 · 选择第二组');}}
 if(!b)a=0;let first=s,second=t;if(a){const which=yield* c.choose(t,'严教 · 选择交给自己的组',[{value:'first',label:'第一组'},{value:'second',label:'第二组'}]);if(which==='first'){first=t;second=s;}}
 const one=ks.filter((k,i)=>a&(1<<i)),two=ks.filter((k,i)=>b&(1<<i)),rest=ks.filter((k,i)=>!((a|b)&(1<<i)));if(one.length)c.gain(first,...one);if(two.length)c.gain(second,...two);for(const k of rest)c.discard(k);if(rest.length>1)turn(c,s).qyYanjiaoLimit=(turn(c,s).qyYanjiaoLimit||0)-1;yield* c.flush();
}
function* biaozhao(c,s){const k=yield* pick(c,s,own(c.p(s)),'表召 · 可将一张牌置于武将牌上',true);if(k){c.voice(s,'qyBiaozhao');c.toPile(s,'qyBiao',[k]);yield* c.flush();}}
function* biaoPrepare(c,s){const p=c.p(s),pile=[...(p.piles.qyBiao||[])];if(!pile.length)return;c.voice(s,'qyBiaozhao');for(const k of pile){c.remove(k);c.discard(k);}yield* c.flush();if(!p.alive)return;const t=yield* seat(c,s,c.alive(),'表召 · 选择回复并补充手牌的角色');if(t==null)return;yield* c.recover(t,1);if(c.p(t).alive){const maximum=Math.max(...c.alive().map(t=>c.p(t).hand.length));c.draw(t,Math.min(5,Math.max(0,maximum-c.p(t).hand.length)));yield* c.flush();}}
export const distanceBonus=(c,s,t)=>c.p(t).marks.qyZijue||0;
export const handLimitBonus=(c,s)=>turn(c,s).qyYanjiaoLimit||0;
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'qyZijue')&&!p.turnMarks.qyZijue&&others(c,s).length)a.push(active('qyZijue','赀爵'));if(c.has(s,'qyYanjiao')&&!p.turnMarks.qyYanjiao&&others(c,s).length)a.push(active('qyYanjiao','严教'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;if(id==='qyZijue')yield* zijue(c,s);else yield* yanjiao(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='turnBeginning'){delete p.marks.qyZijue;delete p.marks.qyYechou;}
 if(e==='enterPlayPhase'){delete p.turnMarks.qyZijue;delete p.turnMarks.qyYanjiao;}
 if(e==='pindianCard'&&p.marks.qyZijue){c.draw(s,1);yield* c.flush();}
 if(e==='pindianRevealed'){if(c.p(d.from).marks.qyZijue)d.fromRank=Math.min(13,d.fromRank+c.p(d.from).marks.qyZijue);if(c.p(d.to).marks.qyZijue)d.toRank=Math.min(13,d.toRank+c.p(d.to).marks.qyZijue);}
 if(e==='targetsSpecified')for(const o of owners(c,'qyChibi').filter(o=>o!==s))if(p.alive&&c.p(o).alive)yield* chibi(c,o,s,d);
 if(e==='beforeCardPlacement'&&d.card?.qyChibiOwner!=null){const o=d.card.qyChibiOwner;if(c.p(o).alive){d.cancelled=true;for(const k of d.materials||[])c.remove(k);c.gain(o,...(d.materials||[]));yield* c.flush();}}
 if(e==='afterDamage'&&c.has(s,'qyXingshen')&&(yield* ask(c,s,'省身 · 是否摸牌并增加下次严教亮牌数？'))){const handMin=c.alive().every(t=>p.hand.length<=c.p(t).hand.length),hpMin=c.alive().every(t=>p.hp<=c.p(t).hp);c.voice(s,'qyXingshen');c.draw(s,handMin?2:1);p.marks.qyYanjiaoExtra=Math.min(4,(p.marks.qyYanjiaoExtra||0)+(hpMin?2:1));yield* c.flush();}
 if(e==='beforeDealDamage'&&c.has(s,'qyJiedao')&&!turn(c,s).qyJiedao){turn(c,s).qyJiedao=true;const max=p.maxHp-p.hp;if(max>0){const n=Number(yield* c.choose(s,'截刀 · 可增加至多已损失体力值的伤害',Array.from({length:max+1},(_,n)=>({value:String(n),label:n?'增加'+n:'不增加'}))));if(n){c.voice(s,'qyJiedao');d.amount+=n;d.qyJiedao={owner:s,count:n};}}}
 if(e==='damageFinished'&&d.qyJiedao&&p.alive&&c.p(d.qyJiedao.owner).alive){const o=d.qyJiedao.owner,n=Math.min(d.qyJiedao.count,own(c.p(o)).length);if(n){const ks=yield* many(c,o,own(c.p(o)),'截刀 · 目标存活，弃置增加值张牌',n,n);discard(c,ks,o);yield* c.flush();}}
 if(e==='useCard'||e==='respondCard'){const m=turn(c,s);m.qyShamokeCards=(m.qyShamokeCards||0)+1;if(c.has(s,'qyShamokeJili')&&m.qyShamokeCards===c.range(s)&&(yield* ask(c,s,'蒺藜 · 是否摸攻击范围张牌？'))){c.voice(s,'qyShamokeJili');c.draw(s,c.range(s));yield* c.flush();}}
 if(e==='afterGainCards'||e==='useCard'||e==='respondCard')for(const k of e==='afterGainCards'?(d.cards||[]):materials(d.card))if(c.g.qyBiaoDiscardOwners)delete c.g.qyBiaoDiscardOwners[k.id];
 if(e==='cardsDiscarded'){const m=c.g.qyBiaoDiscardOwners??={};for(const k of d.cards||[])m[k.id]={owner:s,serial:serial(c)};}
 if(e==='cardsEnteredDiscard')for(const o of owners(c,'qyBiaozhao'))for(const b of [...(c.p(o).piles.qyBiao||[])]){const match=(d.cards||[]).find(k=>k.id!==b.id&&k.suit===b.suit&&rank(k)===rank(b));if(!match)continue;c.voice(o,'qyBiaozhao');c.remove(b);const a=c.g.qyBiaoDiscardOwners?.[match.id];if(a?.serial===serial(c)&&a.owner!==o&&c.p(a.owner).alive)c.gain(a.owner,b);else c.discard(b);yield* c.flush();if(c.p(o).alive)yield* c.loseHp(o,1);}
 if(e==='cardsEnteredDiscard')for(const k of d.cards||[])if(c.g.qyBiaoDiscardOwners)delete c.g.qyBiaoDiscardOwners[k.id];
 if(e==='preparePhase'&&c.has(s,'qyBiaozhao'))yield* biaoPrepare(c,s);
 if(e==='endPhase'&&c.has(s,'qyBiaozhao'))yield* biaozhao(c,s);
 if(e==='beforeDeathCleanup'&&rawHas(c,s,'qyYechou')){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).maxHp-c.p(t).hp>1),'业仇 · 可诅咒一名角色',true);if(t!=null){c.voice(s,'qyYechou');c.p(t).marks.qyYechou=(c.p(t).marks.qyYechou||0)+1;}}
 if(e==='turnEnd')for(const t of c.alive())if(c.p(t).marks.qyYechou)yield* c.loseHp(t,c.p(t).marks.qyYechou);
}
export function publicState(g,p){return {marks:[...(p.marks.qyZijue?['赀爵×'+p.marks.qyZijue]:[]),...(p.marks.qyYanjiaoExtra?['严教额外亮牌+'+p.marks.qyYanjiaoExtra]:[]),...(p.marks.qyYechou?['业仇']:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyZijue": [
    "marks.qyZijue"
  ],
  "qyChibi": [
    "marks.qyExpansionTurn.qyChibiBan"
  ],
  "qyYanjiao": [
    "marks.qyYanjiaoExtra",
    "marks.qyExpansionTurn.qyYanjiaoLimit"
  ],
  "qyXingshen": [
    "marks.qyYanjiaoExtra"
  ],
  "qyJiedao": [
    "marks.qyExpansionTurn.qyJiedao"
  ],
  "qyShamokeJili": [
    "marks.qyExpansionTurn.qyShamokeCards"
  ],
  "qyBiaozhao": [],
  "qyYechou": []
};
