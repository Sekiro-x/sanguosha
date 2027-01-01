import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,color,discard,face,gainRandom,gainSkill,give,loseSkill,many,manySeats,materials,others,own,owners,pick,rawHas,seat,serial,show,turn,virtual,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
const weapon=(c,s)=>c.p(s).equip.some(k=>(c.equipmentSlot?.(k)||cardInfo(k.kind)?.slot)==='weapon');
const anCards=(c,s)=>c.p(s).hand.filter(k=>c.p(s).marks.qyAn?.includes(k.id));
const damageCard=k=>['sha','juedou','nanman','wanjian','huogong','shandian'].includes(k.kind);
function* miyunStart(c,s){const ts=others(c,s).filter(t=>own(c.p(t)).length),t=yield* seat(c,s,ts,'密运 · 选择获得牌的角色');if(t==null)return;const k=yield* zone(c,s,t,'密运 · 获得并展示一张牌',{gain:true});if(!k)return;c.voice(s,'qyMiyun');show(c,t,[face(c,t,k)]);c.remove(k,s);c.gain(s,k);(c.p(s).marks.qyAn??=[]).push(k.id);yield* c.flush();}
function* miyunEnd(c,s){const p=c.p(s),required=anCards(c,s);if(required.length&&others(c,s).length){const optional=p.hand.filter(k=>!required.includes(k)),extra=yield* many(c,s,optional,'密运 · 可额外交出其他手牌',0,optional.length),ks=[...required,...extra],t=yield* seat(c,s,others(c,s),'密运 · 交给包含安的手牌');if(t!=null){p.marks.qyAnTransfer=required.map(k=>k.id);give(c,s,t,ks);yield* c.flush();delete p.marks.qyAnTransfer;}}if(p.alive){c.draw(s,Math.max(0,p.maxHp-p.hand.length));yield* c.flush();}}
function danyingPay(c,s){c.voice(s,'qyDanying');show(c,s,anCards(c,s));turn(c,s).qyDanying=true;turn(c,s).qyDanyingPending=true;}
function* danying(c,s){const k=virtual('sha');yield* useCard(c,s,k,{virtual:true,cancellable:true,confirmUse:function*(){danyingPay(c,s);return true;}});}
export function respondOptions(c,s,kind){return ['sha','shan'].includes(kind)&&c.has(s,'qyDanying')&&!turn(c,s).qyDanying&&anCards(c,s).length?[{value:'qyDanying',label:'胆迎 · 展示安，视为'+cardInfo(kind).name}]:[];}
export function* respondSkill(c,s,kind,value){if(value!=='qyDanying'||!respondOptions(c,s,kind).length)return null;danyingPay(c,s);return virtual(kind);}
function* shiwu(c,o,t){if(!playable(c,o,virtual('juedou'),{target:t,noLimit:true})||!(yield* ask(c,o,'恃武 · 是否视为对其使用决斗？')))return;c.voice(o,'qyShiwu');yield* useCard(c,o,{...virtual('juedou'),qyShiwu:{owner:o,actor:t}},{target:t,noLimit:true,singleTarget:true});}
function* liedan(c,o,t){const p=c.p(o),q=c.p(t),n=Number(p.hand.length>q.hand.length)+Number(p.hp>q.hp)+Number(p.equip.length>q.equip.length);c.voice(o,'qyLiedan');if(n){c.draw(o,n);if(n===3&&p.maxHp<8)p.maxHp++;yield* c.flush();}else{yield* c.loseHp(o,1);p.marks.qyLie=(p.marks.qyLie||0)+1;}}
function* liushi(c,s){const ks=own(c.p(s)).filter(k=>face(c,s,k).suit==='heart'),k=yield* pick(c,s,ks,'流矢 · 可将一张红桃牌置于牌堆顶',true);if(!k)return;const v={...virtual('sha'),qyLiushiOwner:s};yield* useCard(c,s,v,{virtual:true,noLimit:true,ignoreRange:true,cancellable:true,confirmUse:function*(){c.voice(s,'qyLiushi');c.remove(k);c.g.deck.push(c.printed(k));return true;}});}
function* liangying(c,s){const p=c.p(s),max=Math.min(p.marks.qyLiang||0,c.alive().length);if(!max)return;const n=Number(yield* c.choose(s,'粮营 · 选择摸牌并分配的张数',Array.from({length:max+1},(_,n)=>({value:String(n),label:n?'摸并分配'+n+'张':'不发动'}))));if(!n)return;c.voice(s,'qyLiangying');c.draw(s,n);yield* c.flush();const chosen=[];for(let i=0;i<n&&p.alive&&p.hand.length;i++){const t=yield* seat(c,s,c.alive().filter(t=>!chosen.includes(t)),'粮营 · 选择获得一张牌的角色');if(t==null)break;chosen.push(t);const k=yield* pick(c,s,p.hand,'粮营 · 选择交给的手牌');give(c,s,t,[k]);yield* c.flush();}}
function* kuangfu(c,s){const p=c.p(s),ts=c.alive().filter(t=>c.p(t).equip.some(k=>c.canDiscard(s,t,k))),t=yield* seat(c,s,ts,'狂斧 · 可弃置场上一张装备',true);if(t==null)return;const k=yield* zone(c,s,t,'狂斧 · 选择装备',{hand:false,equip:true}),v={...virtual('sha'),qyKuangfu:{owner:s,own:t===s,hit:false}};if(!k)return;yield* useCard(c,s,v,{virtual:true,noLimit:true,ignoreRange:true,cancellable:true,confirmUse:function*(){p.turnMarks.qyKuangfu=true;c.voice(s,'qyKuangfu');c.discard(k,s);return true;}});}
function* xunji(c,s){const t=yield* seat(c,s,others(c,s),'寻嫉 · 可选择一名其他角色',true);if(t==null)return;c.p(s).turnMarks.qyXunji=true;c.voice(s,'qyXunji');(c.p(t).marks.qyXunji??=[]).push({owner:s,active:false});}
function* xunjiEnd(c,t){if(!turn(c,t).qyXunjiBlack)return;for(const a of c.p(t).marks.qyXunji||[])if(a.active&&c.p(a.owner).alive&&c.p(t).alive){const o=a.owner,k={...virtual('juedou'),qyXunji:{owner:o,target:t,damage:0}};if(playable(c,o,k,{target:t,noLimit:true})){yield* useCard(c,o,k,{target:t,noLimit:true,singleTarget:true});if(k.qyXunji.damage&&c.p(t).alive&&c.p(o).alive)yield* damage(c,t,o,k.qyXunji.damage);}}}
function* xuheStart(c,s){if(!(yield* ask(c,s,'虚猲 · 是否减1点上限影响距离1以内角色？')))return;c.voice(s,'qyXuhe');yield* c.loseMaxHp(s,1);if(!c.p(s).alive)return;const ts=c.alive().filter(t=>c.distance(s,t)<=1),a=yield* c.choose(s,'虚猲 · 选择一项',[{value:'discard',label:'弃置这些角色各一张牌'},{value:'draw',label:'令这些角色各摸一张牌'}]);for(const t of ts)if(c.p(t).alive){if(a==='draw')c.draw(t,1);else{const k=yield* zone(c,s,t,'虚猲 · 弃置一张牌');if(k)c.discard(k,s);}yield* c.flush();}}
export function skillDisabled(c,s,id){return id==='qyLiedan'&&!!c.p(s).marks.qyLiedanDisabled;}
export const rangeBonus=(c,s)=>c.has(s,'qyChijian')&&!weapon(c,s)&&!c.equipmentDisabled?.(s)?1:0;
export const shaLimitBonus=(c,s)=>c.has(s,'qyChijian')&&c.g.inPlay&&c.g.turn===s?1:0;
export const armorIgnored=(c,s,t,k)=>s!=null&&c.has(s,'qyChijian')&&!weapon(c,s)&&!c.equipmentDisabled?.(s)&&k?.kind==='sha';
export function handLimitBonus(c,s){return (c.has(s,'qyCangchu')?(c.p(s).marks.qyLiang||0):0)-Object.values(c.p(s).marks.qyLiushiLimits||{}).reduce((a,b)=>a+b,0);}
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'qyDanying')&&!turn(c,s).qyDanying&&anCards(c,s).length&&playable(c,s,virtual('sha')))a.push(active('qyDanying','胆迎'));if(c.has(s,'qyLiushi')&&own(p).some(k=>face(c,s,k).suit==='heart')&&playable(c,s,virtual('sha'),{noLimit:true,ignoreRange:true}))a.push(active('qyLiushi','流矢'));if(c.has(s,'qyKuangfu')&&!p.turnMarks.qyKuangfu&&c.alive().some(t=>c.p(t).equip.some(k=>c.canDiscard(s,t,k))))a.push(active('qyKuangfu','狂斧'));if(c.has(s,'qyXunji')&&!p.turnMarks.qyXunji&&others(c,s).length)a.push(active('qyXunji','寻嫉'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;yield* ({qyDanying:danying,qyLiushi:liushi,qyKuangfu:kuangfu,qyXunji:xunji}[id])(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='gameStart'&&c.has(s,'qyCangchu'))p.marks.qyLiang=3;
 if(e==='roundStart')for(const o of owners(c,'qyMiyun'))yield* miyunStart(c,o);
 if(e==='roundEnd')for(const o of owners(c,'qyMiyun'))yield* miyunEnd(c,o);
 if(e==='turnBeginning')for(const a of p.marks.qyXunji||[])a.active=true;
 if(e==='turnStart')for(const o of owners(c,'qyShiwu').filter(o=>o!==s))if(p.alive)yield* shiwu(c,o,s);
 if(e==='preparePhase'){
  if(c.has(s,'qyLiedan')&&(p.marks.qyLie||0)>=5)yield* c.kill(s,null);
  for(const o of owners(c,'qyLiedan').filter(o=>o!==s))if(p.alive)yield* liedan(c,o,s);
  if(c.has(s,'qyShishou')&&!p.marks.qyLiang)yield* c.loseHp(s,1);
 }
 if(e==='enterPlayPhase'){delete p.turnMarks.qyKuangfu;delete p.turnMarks.qyXunji;if(c.has(s,'qyXuhe'))yield* xuheStart(c,s);}
 if(e==='targetsSpecified'){
  if(d.card?.qyLiushiOwner!=null)d.card.qyLiushiTargets=[...d.targets];
  for(const t of d.targets||[])if(c.p(t).alive&&turn(c,t).qyDanyingPending){turn(c,t).qyDanyingPending=false;if(p.alive){const k=yield* zone(c,s,t,'胆迎 · 弃置其一张牌');if(k){c.discard(k,s);yield* c.flush();}}}
 }
 if(e==='loseCards'&&p.marks.qyAn){const lost=(d.cards||[]).filter((k,i)=>d.zones[i]==='hand'&&p.marks.qyAn.includes(k.id));p.marks.qyAn=p.marks.qyAn.filter(id=>!lost.some(k=>k.id===id));for(const k of lost)if(!p.marks.qyAnTransfer?.includes(k.id)&&p.alive)yield* c.loseHp(s,1);}
 if(e==='afterGainCards'&&c.has(s,'qyCangchu')&&c.g.turn!==s&&(d.cards||[]).length&&!turn(c,s).qyCangchu){turn(c,s).qyCangchu=true;if((p.marks.qyLiang||0)<c.alive().length)p.marks.qyLiang=(p.marks.qyLiang||0)+1;}
 if(e==='useCard'){if(color(d.card)==='black')turn(c,s).qyXunjiBlack=true;if(c.has(s,'qyShishou')&&d.card?.kind==='jiu')p.marks.qyLiang=Math.max(0,(p.marks.qyLiang||0)-1);}
 if(e==='beforeDealDamage'&&c.has(s,'qyJiaofeng')&&!turn(c,s).qyJiaofeng){turn(c,s).qyJiaofeng=true;const lost=p.maxHp-p.hp;c.voice(s,'qyJiaofeng');if(lost>0)c.draw(s,1);if(lost>1)d.amount++;if(lost>2)yield* c.recover(s,1);yield* c.flush();}
 if(e==='damageLanded'){
  if(d.card?.qyLiushiTargets?.includes(s)){const limits=p.marks.qyLiushiLimits??={},o=d.card.qyLiushiOwner;limits[o]=(limits[o]||0)+1;}
  if(d.card?.qyKuangfu)d.card.qyKuangfu.hit=true;
  if(d.card?.qyXunji&&d.source===d.card.qyXunji.owner&&s===d.card.qyXunji.target)d.card.qyXunji.damage+=d.amount;
 }
 if(e==='damageFinished'&&d.card?.qyShiwu){const a=d.card.qyShiwu;if(d.source===a.owner&&s===a.actor&&c.p(a.owner).alive)yield* gainRandom(c,a.owner,damageCard);if(d.source===a.actor&&s===a.owner&&c.p(a.actor).alive){const had=c.has(a.actor,'qyChijian'),ownerHad=c.has(a.owner,'qyChijian');gainSkill(c,a.actor,'qyChijian');loseSkill(c,a.owner,'qyChijian');(c.g.qyShiwuLoans??=[]).push({owner:a.owner,actor:a.actor,had,ownerHad});}}
 if(e==='afterDamage'&&c.has(s,'qyShishou')&&d.nature==='fire')p.marks.qyLiang=Math.max(0,(p.marks.qyLiang||0)-d.amount);
 if(e==='cardFinished'&&d.card?.qyKuangfu){const a=d.card.qyKuangfu,o=a.owner;if(c.p(o).alive){if(a.own&&a.hit)c.draw(o,2);if(!a.own&&!a.hit){const n=Math.min(2,c.p(o).hand.length);if(n){const ks=yield* many(c,o,c.p(o).hand,'狂斧 · 弃置两张手牌',n,n);discard(c,ks,o);}}yield* c.flush();}}
 if(e==='discardPhase'&&c.has(s,'qyLiangying'))yield* liangying(c,s);
 if(e==='afterDiscardPhase'&&d.discarded>0)for(const o of owners(c,'qyZhanwan'))if(p.marks.qyLiushiLimits?.[o]){c.voice(o,'qyZhanwan');c.draw(o,d.discarded);delete p.marks.qyLiushiLimits[o];yield* c.flush();}
 if(e==='afterPlayPhase'&&c.has(s,'qyXuhe')&&others(c,s).some(t=>c.p(t).maxHp>p.maxHp)){p.maxHp++;const a=yield* c.choose(s,'虚猲 · 回复体力或摸两张牌',[{value:'heal',label:'回复1点体力'},{value:'draw',label:'摸两张牌'}]);if(a==='heal')yield* c.recover(s,1);else c.draw(s,2);yield* c.flush();}
 if(e==='endPhase')yield* xunjiEnd(c,s);
 if(e==='turnEnd')for(const o of owners(c,'qyZhuangdan').filter(o=>o!==s))if(others(c,o).every(t=>c.p(o).hand.length>c.p(t).hand.length)){c.voice(o,'qyZhuangdan');c.p(o).marks.qyLiedanDisabled=true;}
 if(e==='beforeDeathCleanup'&&rawHas(c,s,'qyShiwu')&&d.source!=null&&d.source!==s&&c.p(d.source).alive){gainSkill(c,d.source,'qyChijian');c.p(d.source).marks.qyChijianPermanent=true;}
 if(e==='turnFinished'){
  delete p.marks.qyLiedanDisabled;if(p.marks.qyXunji)p.marks.qyXunji=p.marks.qyXunji.filter(a=>!a.active);
  const loans=c.g.qyShiwuLoans||[],ending=loans.filter(a=>a.actor===s);c.g.qyShiwuLoans=loans.filter(a=>a.actor!==s);
  for(const a of ending){if(!a.had&&!c.p(a.actor).marks.qyChijianPermanent)loseSkill(c,a.actor,'qyChijian');if(a.ownerHad&&!c.g.qyShiwuLoans.some(b=>b.owner===a.owner))gainSkill(c,a.owner,'qyChijian');}
 }
}
export function publicState(g,p){return {marks:[...(p.marks.qyAn?.length?['安×'+p.marks.qyAn.length]:[]),...(p.marks.qyLie?['裂×'+p.marks.qyLie]:[]),...(p.marks.qyLiedanDisabled?['裂胆暂时失效']:[]),...(p.marks.qyLiang?['粮×'+p.marks.qyLiang]:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyMiyun": [
    "marks.qyAn",
    "marks.qyAnTransfer"
  ],
  "qyDanying": [
    "marks.qyExpansionTurn.qyDanying",
    "marks.qyExpansionTurn.qyDanyingPending"
  ],
  "qyChijian": [
    "marks.qyChijianPermanent"
  ],
  "qyShiwu": [],
  "qyLiedan": [
    "marks.qyLie",
    "marks.qyLiedanDisabled"
  ],
  "qyZhuangdan": [],
  "qyLiushi": [],
  "qyZhanwan": [],
  "qyCangchu": [
    "marks.qyLiang",
    "marks.qyExpansionTurn.qyCangchu"
  ],
  "qyLiangying": [],
  "qyShishou": [],
  "qyKuangfu": [],
  "qyXunji": [
    "marks.qyXunji",
    "marks.qyExpansionTurn.qyXunjiBlack"
  ],
  "qyJiaofeng": [
    "marks.qyExpansionTurn.qyJiaofeng"
  ],
  "qyXuhe": []
};
