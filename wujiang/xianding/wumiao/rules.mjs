import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,damageCard,discard,face,gainRandom,give,loseSkill,many,manySeats,materials,names,others,own,owners,pick,rank,reorder,seat,serial,show,shuffle,turn,virtual} from '../shared.mjs';
export {heroes} from './roster.mjs';
export const skillState={wmJuewu:['marks.wmJuewu','marks.qyExpansionTurn.wmJuewu'],wmWuyou:[],wmYixian:['marks.wmYixian'],wmZisheng:[],wmXianlue:['marks.wmXianlue','marks.wmXianlueLimit','marks.wmXianlueThresholds'],wmHaoxian:['marks.wmHaoxian'],wmChaozhen:['marks.qyExpansionTurn.wmChaozhen'],wmLianjie:['marks.qyExpansionTurn.wmLianjie','marks.qyExpansionTurn.wmLianjieCards'],wmJiangxian:['marks.wmJiangxian','turnMarks.wmJiangxian'],wmJincui:[],wmQingshi:['marks.qyExpansionTurn.wmQingshi','marks.qyExpansionTurn.wmQingshiOff'],wmZhizhe:['marks.wmZhizhe','marks.wmZhizheCopy','marks.qyExpansionTurn.wmZhizheBlocked'],wmShenduan:[],wmKegou:[],wmDixian:['marks.wmDixian','marks.wmDixianRank'],wmXiongmu:['marks.wmXiongmuCards','marks.wmXiongmuRound','marks.qyExpansionTurn.wmXiongmu'],wmZhangcai:[],wmRuxian:['marks.wmRuxian','marks.wmRuxianActive']};
const damageNames=['sha','juedou','huogong','nanman','wanjian','shandian'];
const eq=k=>cardInfo(k.kind)?.type==='equip';
const minCards=ks=>{const n=Math.min(...ks.map(rank));return ks.filter(k=>rank(k)===n);};
const twoCards=(c,s)=>own(c.p(s)).filter(k=>rank(face(c,s,k))===2);
const juewuCard=(c,s,kind,k,nature)=>virtual(kind,[face(c,s,k)],nature);
function* slashNature(c,s){return yield* c.choose(s,'绝武 · 选择杀的属性',[{value:'normal',label:'普通杀'},{value:'fire',label:'火杀'},{value:'thunder',label:'雷杀'}]);}
function playableCost(c,s,k,opts={}){const p=c.p(s),eq=p.equip,ids=materials(k).map(k=>k.id);p.equip=eq.filter(k=>!ids.includes(k.id));try{return playable(c,s,k,opts);}finally{p.equip=eq;}}
const touched=(c,t)=>turn(c,t).wmTouched;
const wuyouOwners=(c,s)=>owners(c,'wmWuyou').filter(o=>o!==s&&!c.p(s).turnMarks.wmWuyou?.includes(o));
export function effectiveCard(c,s,k,z){if(!k)return k;const p=c.p(s),w=p.marks.wmWuyouCards?.[k.id];let f=k;if(c.has(s,'wmJuewu')&&p.marks.wmJuewu?.includes(k.id))f={...f,rank:2,originalRank:k.originalRank??k.rank};if(z==='hand'&&w)f={...f,kind:w,originalKind:k.originalKind??k.kind,wmWuyou:true};return f;}
export const ignoresCardDistance=(c,s,t,k)=>!!k?.wmWuyou||!!turn(c,s).wmLianjieCards?.some(id=>materials(k).some(q=>q.id===id))||c.has(s,'wmDixian')&&!!c.p(s).marks.wmDixianRank&&rank(k)>0&&rank(k)<=c.p(s).marks.wmDixianRank;
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=ignoresCardDistance;
export function cardAllowed(c,s,k){return !materials(k).some(q=>turn(c,s).wmZhizheBlocked?.includes(q.id));}
export function activeSkills(c,s){const p=c.p(s),a=[];
 if(c.has(s,'wmJuewu')&&twoCards(c,s).length)for(const kind of damageNames)if(!turn(c,s).wmJuewu?.includes(kind)&&twoCards(c,s).some(k=>playableCost(c,s,juewuCard(c,s,kind,k))))a.push(active('wmJuewu:'+kind,'绝武 · '+cardInfo(kind).name));
 if(p.hand.length&&wuyouOwners(c,s).length)a.push(active('wmWuyou','武佑 · 交给武关羽手牌'));
 if(c.has(s,'wmYixian')&&!p.marks.wmYixian)a.push(active('wmYixian','义贤'));
 if(c.has(s,'wmXianlue')&&others(c,s).some(t=>touched(c,t)&&!p.turnMarks.wmXianlue?.includes(t)))a.push(active('wmXianlue','显略'));
 for(const id of ['wmHaoxian','wmJiangxian','wmDixian','wmRuxian'])if(c.has(s,id)&&!p.marks[id])a.push(active(id,{wmHaoxian:'豪贤',wmJiangxian:'将贤',wmDixian:'砥贤',wmRuxian:'儒贤'}[id]));
 if(c.has(s,'wmZhizhe')&&!p.marks.wmZhizhe&&p.hand.length)a.push(active('wmZhizhe','智哲'));return a;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;const p=c.p(s);
 if(id.startsWith('wmJuewu:')){const kind=id.split(':')[1],nature=kind==='sha'?yield* slashNature(c,s):undefined,k=yield* pick(c,s,twoCards(c,s).filter(k=>playableCost(c,s,juewuCard(c,s,kind,k,nature))),'绝武 · 选择点数2的牌'),v=juewuCard(c,s,kind,k,nature);yield* useCard(c,s,v,{cancellable:true,targetFilter:t=>playableCost(c,s,v,{target:t}),confirmUse:function*(){(turn(c,s).wmJuewu??=[]).push(kind);c.voice(s,'wmJuewu');c.remove(k,s);return true;}});return true;}
 c.voice(s,id);
 if(id==='wmWuyou'){const o=yield* seat(c,s,wuyouOwners(c,s),'武佑 · 选择武关羽'),k=yield* pick(c,s,p.hand,'武佑 · 交给其一张手牌');(p.turnMarks.wmWuyou??=[]).push(o);give(c,s,o,[k]);yield* c.flush();if(!c.p(o).hand.length)return true;const ns=shuffle(c,Object.keys(cardInfo).filter(k=>typeof cardInfo[k]==='object'&&cardInfo[k].type!=='equip')).slice(0,5),a=yield* c.choose(o,'武佑 · 可选择随机牌名',[...ns.map(value=>({value,label:cardInfo(value).name})),{value:'pass',label:'不交牌'}]);if(a==='pass')return true;const gift=yield* pick(c,o,c.p(o).hand,'武佑 · 交回一张手牌');(p.marks.wmWuyouCards??={})[gift.id]=a;give(c,o,s,[gift]);yield* c.flush();}
 if(id==='wmYixian'){p.marks[id]=true;const a=yield* c.choose(s,'义贤 · 获得哪一处的全部装备牌？',[{value:'field',label:'场上装备区'},{value:'discard',label:'弃牌堆'}]);if(a==='discard'){const ks=c.g.discard.filter(eq);for(const k of ks)c.remove(k,s);c.gain(s,...ks);yield* c.flush();}else{const counts=[];for(const t of c.alive()){const ks=[...c.p(t).equip];if(ks.length){counts.push([t,ks.length]);for(const k of ks)c.remove(k,s);c.gain(s,...ks);}}yield* c.flush();for(const[t,n]of counts)if(c.p(t).alive&&(yield* ask(c,s,'义贤 · 是否令'+c.name(t)+'摸'+n+'张牌并回复1点体力？'))){c.draw(t,n);yield* c.flush();yield* c.recover(t,1,{source:s});}}}
 if(id==='wmXianlue'){const t=yield* seat(c,s,others(c,s).filter(t=>touched(c,t)&&!p.turnMarks.wmXianlue?.includes(t)),'显略 · 观看受伤或失牌角色的手牌');(p.turnMarks.wmXianlue??=[]).push(t);const ks=c.p(t).hand;yield* c.choose(s,'显略 · 所见手牌：'+ks.map(k=>c.label(face(c,t,k))).join('、'),[{value:'ok',label:'确认'}]);const m=p.marks.wmXianlue??=[],old=m.length;for(const k of ks){const n=rank(face(c,t,k));if(n&&!m.includes(n))m.push(n);}if(m.length>old){for(const n of [3,6,9])if(m.length>n&&!p.marks.wmXianlueThresholds?.includes(n)){(p.marks.wmXianlueThresholds??=[]).push(n);c.draw(s,3);}if(m.length>=(p.marks.wmXianlueLimit??13)){p.marks.wmXianlue=[];p.marks.wmXianlueThresholds=[];p.marks.wmXianlueLimit=13;p.marks.wmHaoxian=false;}yield* c.flush();}}
 if(id==='wmHaoxian'){p.marks[id]=true;const ks=c.g.discard.filter(k=>rank(k)===3);for(const k of ks){c.remove(k);c.g.deck.splice(c.random(c.g.deck.length+1),0,c.printed(k));}for(const t of others(c,s)){const got=c.p(t).hand.filter(k=>rank(face(c,t,k))===3);for(const k of got)c.remove(k,s);c.gain(s,...got);}yield* c.flush();}
 if(id==='wmJiangxian'){p.marks[id]=true;p.turnMarks[id]=true;}
 if(id==='wmZhizhe'){p.marks[id]=true;const k=yield* pick(c,s,p.hand,'智哲 · 选择复制的手牌'),f=face(c,s,k),copy={...c.printed(f),kind:f.kind,suit:f.suit,rank:f.rank,id:'wmZhizhe-'+s+'-'+(c.g.wmCopySerial=(c.g.wmCopySerial||0)+1)};delete copy.originalKind;delete copy.originalRank;c.g.originals.set(copy.id,{...copy});p.marks.wmZhizheCopy=copy.id;c.gain(s,copy);yield* c.flush();}
 if(id==='wmDixian'){p.marks[id]=true;const n=Number(yield* c.choose(s,'砥贤 · 选择点数',Array.from({length:13},(_,i)=>({value:String(i+1),label:String(i+1)}))));if(c.g.deck.every(k=>rank(k)>=n)){p.marks.wmDixianRank=n;c.draw(s,n);}else{const ks=[...c.g.deck,...c.g.discard,...c.g.players.flatMap(q=>[...q.equip,...q.judges])].filter(k=>rank(k)===13);for(const k of ks)c.remove(k,s);c.gain(s,...ks);}yield* c.flush();}
 if(id==='wmRuxian'){p.marks[id]=true;p.marks.wmRuxianActive=true;}
 return true;
}
export function respondOptions(c,s,kind,opts={}){return kind==='sha'&&opts.forUse&&!opts.provider&&c.has(s,'wmJuewu')&&!turn(c,s).wmJuewu?.includes(kind)&&twoCards(c,s).some(k=>c.cardAllowed(s,juewuCard(c,s,kind,k),'use'))?[active('wmJuewu','绝武 · 点数2的牌当杀使用')]:[];}
export function* respondSkill(c,s,kind,value,opts={}){if(value!=='skill:wmJuewu'||!respondOptions(c,s,kind,opts).length)return null;const nature=yield* slashNature(c,s),k=yield* pick(c,s,twoCards(c,s).filter(k=>c.cardAllowed(s,juewuCard(c,s,kind,k,nature),'use')),'绝武 · 选择点数2的牌'),v=juewuCard(c,s,kind,k,nature);(turn(c,s).wmJuewu??=[]).push(kind);c.voice(s,'wmJuewu');c.remove(k,s,'use');yield* c.flush();return v;}
function* chaozhen(c,s){if(turn(c,s).wmChaozhen||!(yield* ask(c,s,'朝镇 · 是否随机获得点数最小的牌？')))return;const a=yield* c.choose(s,'朝镇 · 选择牌所在位置',[{value:'field',label:'场上牌'},{value:'deck',label:'牌堆'}]),pool=a==='field'?c.g.players.flatMap(p=>[...p.equip,...p.judges]):c.g.deck;if(!pool.length)return;const ks=minCards(pool),k=ks[c.random(ks.length)];c.voice(s,'wmChaozhen');c.remove(k,s);c.gain(s,k);yield* c.flush();if(rank(k)===1){turn(c,s).wmChaozhen=true;yield* c.recover(s,1);}}
function* kegou(c,s){while(c.p(s).alive&&c.p(s).hand.length){const ts=others(c,s).filter(t=>c.p(t).hand.length&&c.canPindian(s,t));const t=yield* seat(c,s,ts,'克构 · 可选择拼点角色',true);if(t==null)return;c.voice(s,'wmKegou');const r=yield* c.pindian(s,t,'克构');if(r.won){const ns=[...new Set(c.g.deck.map(rank))].sort((a,b)=>a-b).slice(0,2);for(const n of ns)yield* gainRandom(c,s,k=>rank(k)===n);return;}if(c.p(t).alive&&c.p(s).alive){const k=virtual('sha');if(playable(c,t,k,{target:s,noLimit:true,ignoreRange:true}))yield* useCard(c,t,k,{target:s,noLimit:true,ignoreRange:true,singleTarget:true});}if(!c.has(s,'wmKegou'))return;}}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='loseCards'){turn(c,s).wmTouched=true;if(p.marks.wmJuewu)p.marks.wmJuewu=p.marks.wmJuewu.filter(id=>own(p).some(k=>k.id===id));if(p.marks.wmWuyouCards)for(const k of d.cards||[])delete p.marks.wmWuyouCards[k.id];}
 if(e==='afterGainCards'){
  if(c.has(s,'wmJuewu'))for(let i=0;i<(d.cards||[]).length;i++)if(d.origins?.[i]!=null&&d.origins[i]!==s)(p.marks.wmJuewu??=[]).push(d.cards[i].id);
  if(c.has(s,'wmZisheng'))for(const t of [...new Set(d.origins||[])].filter(t=>t!=null&&t!==s&&c.p(t).alive)){const n=d.origins.filter(x=>x===t).length;if(n&&(yield* ask(c,s,'恣胜 · 是否对失牌角色造成'+Math.min(n,c.p(t).hp)+'点伤害？'))){c.voice(s,'wmZisheng');yield* damage(c,s,t,Math.max(0,Math.min(n,c.p(t).hp)));}}
 }
 if(e==='cardsDiscarded'&&d.source!=null&&d.source!==s&&c.has(d.source,'wmZisheng')&&p.alive&&(yield* ask(c,d.source,'恣胜 · 是否对弃牌角色造成等量伤害？'))){c.voice(d.source,'wmZisheng');yield* damage(c,d.source,s,Math.max(0,Math.min(d.cards.length,p.hp)));}
 if(e==='useCard'||e==='respondCard'&&!d.forUse){turn(c,s).wmUsed=true;
  if(c.has(s,'wmZhangcai')&&(rank(d.card)===8||p.marks.wmRuxianActive)&&(yield* ask(c,s,'彰才 · 是否按剩余同点数手牌摸牌？'))){c.voice(s,'wmZhangcai');c.draw(s,Math.max(1,p.hand.filter(k=>rank(face(c,s,k))===rank(d.card)).length));yield* c.flush();}
  if(e==='useCard'&&c.has(s,'wmZisheng')){const n=materials(d.card).length>1?materials(d.card).reduce((a,k)=>a+rank(k),0):rank(d.card);if(n>3&&n%3===0&&(yield* ask(c,s,'恣胜 · 是否观看点数3的牌？'))){const ks=shuffle(c,c.g.deck.filter(k=>rank(k)===3)).slice(0,3);if(ks.length){c.voice(s,'wmZisheng');const k=yield* pick(c,s,ks,'恣胜 · 获得一张点数3牌');c.remove(k);c.gain(s,k);yield* c.flush();}}}
 }
 if(e==='useCard'&&c.has(s,'wmQingshi')&&c.g.inPlay&&c.g.turn===s&&!turn(c,s).wmQingshiOff&&!turn(c,s).wmQingshi?.includes(d.card.kind)&&p.hand.some(k=>face(c,s,k).kind===d.card.kind)){
  const a=yield* c.choose(s,'情势 · 可选择效果',[...(d.targets.length?[{value:'damage',label:'此牌对一个目标伤害+1'}]:[]),{value:'others',label:'任意名其他角色各摸一张'},{value:'self',label:'摸三张且本回合情势失效'},{value:'pass',label:'不发动'}]);if(a!=='pass'){(turn(c,s).wmQingshi??=[]).push(d.card.kind);c.voice(s,'wmQingshi');if(a==='damage')d.card.wmQingshiTarget=yield* seat(c,s,d.targets,'情势 · 选择增伤目标');if(a==='others'){const ts=yield* manySeats(c,s,others(c,s),'情势 · 选择摸牌角色',others(c,s).length);for(const t of ts)c.draw(t,1);}if(a==='self'){turn(c,s).wmQingshiOff=true;c.draw(s,3);}yield* c.flush();}
 }
 if(e==='targetsSpecified'&&c.has(s,'wmLianjie')&&d.fromHand&&rank(d.card)<=Math.min(Infinity,...p.hand.map(k=>rank(face(c,s,k))))){const ts=c.alive().filter(t=>c.p(t).hand.length&&!turn(c,s).wmLianjie?.includes(t)),t=yield* seat(c,s,ts,'连捷 · 可将一名角色最小点手牌置底',true);if(t!=null){(turn(c,s).wmLianjie??=[]).push(t);c.voice(s,'wmLianjie');const ks=c.p(t).hand,n=Math.min(...ks.map(k=>rank(face(c,t,k)))),k=yield* pick(c,t,ks.filter(k=>rank(face(c,t,k))===n),'连捷 · 选择最小点手牌');c.remove(k,s);c.g.deck.unshift(c.printed(k));const drawn=c.draw(s,Math.max(0,p.maxHp-p.hand.length));(turn(c,s).wmLianjieCards??=[]).push(...drawn.map(k=>k.id));yield* c.flush();}}
 if(e==='beforeDealDamage'){if(d.card?.wmQingshiTarget===d.target)d.amount++;if(p.turnMarks.wmJiangxian&&materials(d.card).some(k=>turn(c,s).wmLianjieCards?.includes(k.id)))d.amount+=Math.min(5,turn(c,s).wmDamageInstances||0);}
 if(e==='damageFinished'){turn(c,s).wmTouched=true;if(d.source!=null)turn(c,d.source).wmDamageInstances=(turn(c,d.source).wmDamageInstances||0)+1;}
 if(e==='dying'&&d.source!=null&&d.source!==s&&d.reason==='damage'&&c.has(d.source,'wmXianlue')){const q=c.p(d.source);q.marks.wmXianlueLimit=Math.max(0,(q.marks.wmXianlueLimit??13)-3);}
 if(e==='gameStart'&&c.has(s,'wmJincui')){c.voice(s,'wmJincui');c.draw(s,Math.max(0,7-p.hand.length));yield* c.flush();}
 if(e==='preparePhase'){
  if(c.has(s,'wmChaozhen'))yield* chaozhen(c,s);
  if(c.has(s,'wmJincui')){c.voice(s,'wmJincui');p.hp=Math.min(p.maxHp,Math.max(1,c.g.deck.filter(k=>rank(k)===7).length));yield* reorder(c,s,p.hp,'尽瘁');}
 }
 if(e==='dying'&&c.has(s,'wmChaozhen'))yield* chaozhen(c,s);
 if(e==='pindianCard'&&c.has(s,'wmShenduan')&&own(p).some(k=>c.canDiscard(s,s,k))){const k=yield* pick(c,s,own(p).filter(k=>c.canDiscard(s,s,k)),'审断 · 可弃牌改用牌堆最大点数拼点',true);if(k&&c.g.deck.length){c.voice(s,'wmShenduan');c.discard(k,s);yield* c.flush();const max=Math.max(...c.g.deck.map(rank)),pool=c.g.deck.filter(k=>rank(k)===max);d.card=pool[c.random(pool.length)];}}
 if(e==='afterPindian'&&owners(c,'wmShenduan').length){const winner=d.fromRank>d.toRank?d.from:d.toRank>d.fromRank?d.to:null,k=winner===d.from?d.fromCard:winner===d.to?d.toCard:null;if(k&&c.g.discard.some(x=>x.id===k.id)){c.remove(k);c.g.deck.unshift(c.printed(k));}for(const[t,k]of[[d.from,d.fromCard],[d.to,d.toCard]])if(rank(k)===13&&c.p(t).alive&&c.g.deck.length){const ks=minCards(c.g.deck),q=ks[c.random(ks.length)];c.remove(q);c.gain(t,q);}yield* c.flush();}
 if(e==='enterPlayPhase'&&c.has(s,'wmKegou'))yield* kegou(c,s);
 if(e==='turnEnd'){
  if(c.has(s,'wmKegou')&&turn(c,s).wmUsed)yield* kegou(c,s);
  for(const o of c.alive())if(o!==s&&c.has(o,'wmKegou')&&turn(c,o).wmUsed)yield* kegou(c,o);
  if(p.turnMarks.wmJiangxian){delete p.turnMarks.wmJiangxian;const ids=['wmChaozhen','wmLianjie'].filter(id=>c.has(s,id));if(ids.length){const id=yield* c.choose(s,'将贤 · 失去一项技能',ids.map(value=>({value,label:value==='wmChaozhen'?'朝镇':'连捷'})));loseSkill(c,s,id);}}
 }
 if(e==='cardsEnteredDiscard')for(const o of owners(c,'wmZhizhe')){const q=c.p(o),k=(d.cards||[]).find((k,i)=>k.id===q.marks.wmZhizheCopy&&['use','respond'].includes(d.reasons?.[i])&&d.sources?.[i]===o&&c.g.discard.some(x=>x.id===k.id));if(k){c.voice(o,'wmZhizhe');c.remove(k);c.gain(o,k);(turn(c,o).wmZhizheBlocked??=[]).push(k.id);yield* c.flush();}}
 if(e==='roundStart')for(const o of owners(c,'wmXiongmu'))if(yield* ask(c,o,'雄幕 · 是否整理手牌并换点数8牌？')){const q=c.p(o);c.voice(o,'wmXiongmu');c.draw(o,Math.max(0,q.maxHp-q.hand.length));yield* c.flush();const ks=yield* many(c,o,own(q),'雄幕 · 将任意张牌随机置入牌堆',0);for(const k of ks){c.remove(k,o);c.g.deck.splice(c.random(c.g.deck.length+1),0,c.printed(k));}q.marks.wmXiongmuCards=[];q.marks.wmXiongmuRound=c.g.round;for(let i=0;i<ks.length;i++){const pool=[...c.g.deck,...c.g.discard].filter(k=>rank(k)===8);if(!pool.length)break;const k=pool[c.random(pool.length)];c.remove(k);c.gain(o,k);q.marks.wmXiongmuCards.push(k.id);}yield* c.flush();}
 if(e==='beforeDamage'&&c.has(s,'wmXiongmu')&&!turn(c,s).wmXiongmu){turn(c,s).wmXiongmu=true;if(p.hand.length<=p.hp){c.voice(s,'wmXiongmu');d.amount--;}}
 if(e==='discardPhase'&&p.marks.wmXiongmuRound===c.g.round)for(const id of p.marks.wmXiongmuCards||[])(d.exemptHandIds??=new Set()).add(id);
 if(e==='turnBeginning')delete p.marks.wmRuxianActive;
}
