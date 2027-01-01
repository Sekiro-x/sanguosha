import {cardInfo,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,field,give,many,others,own,owners,perTurn,pick,rank,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const color=k=>isRed(k)?'red':['spade','club'].includes(k.suit)||k.color==='black'?'black':null;
const linkable=c=>c.alive().filter(t=>!c.p(t).linked&&c.canLink(t));
const zhenyuReady=(c,s)=>c.has(s,'mbZhenyu')&&(!c.p(s).marks.mbZhenyu||c.p(s).marks.mbZhenyu.round!==(c.g.round||1))&&linkable(c).length;
const suitable=k=>['basic','trick'].includes(cardInfo(k.kind)?.type);
const copy=k=>({...virtual(k.kind,[],k.nature),suit:k.suit,rank:k.rank});
export function activeSkills(c,s){const out=[];if(zhenyuReady(c,s))for(const kind of ['sha','tao','jiu'])if(playable(c,s,virtual(kind)))out.push(active('mbZhenyu/'+kind,'镇御 · 视为使用'+cardInfo(kind).name));if(c.has(s,'mbJielu')&&c.alive().some(t=>c.p(t).linked&&!c.has(t,'shenJieying')&&field(c,s,t).length))out.push(active('mbJielu','截路'));return out;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;const[key,arg]=id.split('/');if(key==='mbZhenyu')yield* useCard(c,s,virtual(arg),{cancellable:true,confirmUse:function*(){return yield* startZhenyu(c,s,arg);}});if(key==='mbJielu'){const t=yield* seat(c,s,c.alive().filter(t=>c.p(t).linked&&!c.has(t,'shenJieying')&&field(c,s,t).length),'截路 · 重置一名横置角色并弃其一张牌');c.voice(s,key);if(!c.setLinked(t,false))return false;const k=yield* zone(c,s,t,'截路 · 弃置其一张牌'),point=rank(face(c,t,k));c.discard(k,s);(c.g.mbJieluDebts??=[]).push({owner:s,target:t,rank:point,after:c.g.discardSerial||0,turn:c.g.turnSerial||0});yield* c.flush();}return true;}
function* startZhenyu(c,s,kind){const t=yield* seat(c,s,linkable(c),'镇御 · 横置一名未横置角色');if(t==null||!c.setLinked(t,true))return false;c.p(s).marks.mbZhenyu={kind,round:c.g.round||1};c.voice(s,'mbZhenyu');yield* c.flush();return true;}
export function respondOptions(c,s,kind,opts={}){return zhenyuReady(c,s)&&['sha','shan','tao','jiu'].includes(kind)&&(opts.forUse||opts.useDodge)?[{value:'skill:mbZhenyu',label:'镇御 · 视为使用'+cardInfo(kind).name}]:[];}
export function* respondSkill(c,s,kind,id,opts={}){if(id!=='skill:mbZhenyu'||!respondOptions(c,s,kind,opts).length)return null;return (yield* startZhenyu(c,s,kind))?virtual(kind):null;}
function* qinqiang(c,s,d,x){const m=perTurn(c,s),options=[];if(!m.mbQinqiangDamage)options.push({value:'damage',label:'此牌造成的伤害加'+x});if(!m.mbQinqiangDraw)options.push({value:'draw',label:'摸'+x+'张牌'});if(!options.length)return;const v=yield* c.choose(s,'勤强 · 可选择一项',[...options,{value:'pass',label:'不发动'}]);if(v==='pass')return;c.voice(s,'mbQinqiang');if(v==='damage'){m.mbQinqiangDamage=true;d.card.mbQinqiang=x;}else{m.mbQinqiangDraw=true;c.draw(s,x);yield* c.flush();}}
function* yizhen(c,s,t){if(t==null||t===s||!c.p(t).alive||!c.p(s).hand.length||!c.p(t).hand.length||!(yield* ask(c,s,'疑阵 · 与伤害来源互看手牌并同时弃对方一张牌？')))return;c.voice(s,'mbYizhen');const a=yield* pick(c,s,c.p(t).hand.filter(k=>c.canDiscard(s,t,k)),'疑阵 · 观看来源手牌并秘密选择弃置一张'),b=yield* pick(c,t,c.p(s).hand.filter(k=>c.canDiscard(t,s,k)),'疑阵 · 观看受伤者手牌并秘密选择弃置一张');if(!a||!b)return;const same=color(face(c,t,a))===color(face(c,s,b));c.discard(a,s);c.discard(b,t);yield* c.flush();if(same){const ks=[a,b].filter(k=>c.g.discard.some(v=>v.id===k.id));give(c,s,s,ks);yield* c.flush();}}
function* kangming(c,s,source){const p=c.p(s),mark=perTurn(c,s);c.voice(s,'mbKangming');c.draw(s,1);yield* c.flush();const opts={target:source,singleTarget:true,noLimit:true,noRecast:true},pool=p.hand.filter(k=>!mark.mbKangmingShown?.includes(k.id)&&(k.kind==='sha'||cardInfo(k.kind)?.type==='trick')&&c.p(source).alive&&playable(c,s,copy(face(c,s,k)),opts));const value=yield* c.choose(s,'抗明 · 选择一项',[...pool.map(k=>({value:k.id,card:k.id,label:'展示并视为使用 '+c.label(k)})),{value:'draw',label:'摸三张牌，技能失效至你的回合开始或结束'}]);if(value==='draw'){p.marks.mbKangmingDisabled=true;c.draw(s,3);yield* c.flush();}else{const k=pool.find(v=>v.id===value);(mark.mbKangmingShown??=[]).push(k.id);show(c,s,[face(c,s,k)]);yield* useCard(c,s,copy(face(c,s,k)),opts);}}
function* qiaodui(c,s,d,offensive){if(perTurn(c,s).mbQiaodui||!own(c.p(s)).length)return;const t=yield* seat(c,s,others(c,s),'巧对 · 可交给一名其他角色至多两张牌令当前牌'+(offensive?'额外结算一次':'无效'),true);if(t==null)return;const ks=yield* many(c,s,own(c.p(s)),'巧对 · 交出至多两张牌',1,Math.min(2,own(c.p(s)).length));if(!ks.length)return;perTurn(c,s).mbQiaodui=true;c.voice(s,'mbQiaodui');give(c,s,t,ks);if(offensive)d.effectCount=(d.effectCount||1)+1;else{d.card.mbQiaoduiNull=true;for(const target of d.targets)if(!(d.ineffectiveTargets??=[]).includes(target))d.ineffectiveTargets.push(target);}yield* c.flush();}
function* tuicheng(c,owner,t,ks){const m=perTurn(c,owner);(m.mbTuichengGiven??={})[t]??=[];m.mbTuichengGiven[t].push(...ks.map(k=>k.id));if(!c.has(owner,'mbTuicheng'))return;c.voice(owner,'mbTuicheng');const available=own(c.p(t)).filter(k=>!m.mbTuichengGiven[t].includes(k.id)),n=ks.length,options=[{value:'draw',label:'令其摸'+n+'张牌'}];if(available.length>=n)options.unshift({value:'give',label:'交还'+n+'张本回合未由其交来的牌'});const v=yield* c.choose(t,'推诚 · 选择一项',options);if(v==='give')give(c,t,owner,yield* many(c,t,available,'推诚 · 交还等量牌',n,n));else c.draw(owner,n);yield* c.flush();}
export function* heroHook(c,event,s,d={}){const p=c.p(s),turn=perTurn(c,s);
 if(event==='turnBeginning'){delete p.marks.mbKangmingDisabled;for(const mark of p.marks.mbJuceDebts||[])mark.active=true;}
 if(event==='turnEnd')delete p.marks.mbKangmingDisabled;
 if(event==='turnFinished'){p.marks.mbJuceDebts=(p.marks.mbJuceDebts||[]).filter(v=>!v.active);c.g.mbJieluDebts=(c.g.mbJieluDebts||[]).filter(v=>v.turn!==(c.g.turnSerial||0));}
 if(event==='roundEnd')for(const t of c.alive())delete c.p(t).marks.mbZhenyu;
 if(event==='useCard'){
  delete d.card.mbQinqiang;
  const col=color(d.card);turn.mbRunCount=col&&turn.mbRunColor===col?(turn.mbRunCount||0)+1:col?1:0;turn.mbRunColor=col;
  if(c.has(s,'mbQinqiang')&&d.fromHand)yield* qinqiang(c,s,d,Math.max(0,turn.mbRunCount-1));
  if(p.marks.mbZhenyu?.kind===d.card.kind&&d.fromHand)delete p.marks.mbZhenyu;
  if(suitable(d.card)&&c.g.turn===s){
   const debts=(p.marks.mbJuceDebts||[]).filter(v=>v.active);p.marks.mbJuceDebts=(p.marks.mbJuceDebts||[]).filter(v=>!v.active);for(const debt of debts)if(c.p(debt.owner).alive&&!d.targets.includes(debt.owner)&&c.canAddTarget(s,debt.owner,d.card,d.targets))d.targets.push(debt.owner);
   if(!turn.mbJuceFirst){turn.mbJuceFirst=true;if(c.has(s,'mbJuce')){const targets=c.alive().filter(t=>!d.targets.includes(t)&&c.canAddTarget(s,t,d.card,d.targets)),t=yield* seat(c,s,targets,'举策 · 可额外增加一名目标',true);if(t!=null){c.voice(s,'mbJuce');d.targets.push(t);(c.p(t).marks.mbJuceDebts??=[]).push({owner:s,active:false});}}}
  }
 }
 if(event==='beforeDamage'&&d.card?.mbQinqiang)d.amount+=d.card.mbQinqiang;
 if(event==='afterDamage'&&c.has(s,'mbYizhen'))yield* yizhen(c,s,d.source);
 if(event==='cardsEnteredDiscard')for(const debt of [...c.g.mbJieluDebts||[]]){if(debt.turn!==(c.g.turnSerial||0))continue;const start=d.serial-d.cards.length+1,index=Math.max(0,debt.after-start+1),k=d.cards[index];if(!k)continue;c.g.mbJieluDebts=c.g.mbJieluDebts.filter(v=>v!==debt);if(rank(k)>debt.rank&&c.p(debt.owner).alive&&c.p(debt.target).alive)yield* damage(c,debt.owner,debt.target);}
 if(event==='targetsSpecified')for(const owner of owners(c,'mbQiaodui')){if(owner===s&&d.targets.some(t=>t!==s))yield* qiaodui(c,owner,d,true);else if(owner!==s&&d.targets.includes(owner))yield* qiaodui(c,owner,d,false);}
 if(event==='beforeCardEffect'&&d.card.mbQiaoduiNull)d.cancelled=true;
 if(event==='afterGainCards'&&d.origins?.length){const grouped={};for(let i=0;i<d.cards.length;i++){const from=d.origins[i];if(from!=null&&from!==s&&d.actors?.[i]===from)(grouped[from]??=[]).push(d.cards[i]);}for(const[from,ks]of Object.entries(grouped))if(c.p(Number(from)).alive)yield* tuicheng(c,Number(from),s,ks);}
 if(event==='cardFinished'){
  for(const owner of owners(c,'mbKangming'))if(d.targets?.includes(owner)&&!c.p(owner).marks.mbKangmingDisabled)yield* kangming(c,owner,s);
  if(cardInfo(d.card.kind)?.type!=='delay')delete d.card.mbQinqiang;delete d.card.mbQiaoduiNull;
 }
}
export const skillState={mbQinqiang:['marks.annualTurn.mbQinqiangDamage','marks.annualTurn.mbQinqiangDraw'],mbZhenyu:['marks.mbZhenyu'],mbKangming:['marks.mbKangmingDisabled','marks.annualTurn.mbKangmingShown'],mbQiaodui:['marks.annualTurn.mbQiaodui']};
