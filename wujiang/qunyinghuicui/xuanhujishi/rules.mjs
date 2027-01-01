import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,gainSkill,give,loseSkill,many,noResponse,others,own,owners,pick,requestSlash,seat,serial,show,turn,virtual,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
export const extraSkillTexts={qyTaji:'踏寂：当你失去手牌时，若失去方式为：使用，你弃置一名其他角色的一张牌；打出，你摸一张牌；弃置，你回复1点体力；其他，你下一次对其他角色造成的伤害+1。',qyQinghuang:'青荒：出牌阶段开始时，你可以减1点体力上限，令你本阶段触发“踏寂”时随机额外执行一种效果。'};
function* minze(c,s){const p=c.p(s),ts=others(c,s).filter(t=>!p.turnMarks.qyMinze?.includes(t)&&c.p(t).hand.length<p.hand.length),t=yield* seat(c,s,ts,'悯泽 · 可交给手牌更少者至多两张牌',true);if(t==null)return;const ks=yield* c.chooseCards(s,'悯泽 · 选择至多两张牌名不同的牌',own(p),{min:1,max:Math.min(2,own(p).length),compatible:(a,b)=>face(c,s,a).kind!==face(c,s,b).kind,cancelLabel:'取消'});if(!ks.length)return;(p.turnMarks.qyMinze??=[]).push(t);const names=turn(c,s).qyMinzeNames??=[];for(const k of ks)if(!names.includes(face(c,s,k).kind))names.push(face(c,s,k).kind);c.voice(s,'qyMinze');give(c,s,t,ks);yield* c.flush();}
function* jini(c,s,d){const p=c.p(s),m=turn(c,s),max=Math.min(p.hand.length,p.maxHp-(m.qyJini||0));if(max<=0)return;const ks=yield* many(c,s,p.hand,'击逆 · 可重铸手牌',0,max);if(!ks.length)return;m.qyJini=(m.qyJini||0)+ks.length;c.voice(s,'qyJini');for(const k of ks)c.remove(k);for(const k of ks)c.discard(k);const got=c.draw(s,ks.length);yield* c.flush();if(p.alive&&d.source!=null&&d.source!==s&&c.p(d.source).alive&&got.some(k=>face(c,s,k).kind==='sha'))yield* requestSlash(c,s,d.source,'击逆 · 可对伤害来源使用不能响应的杀',{decorate:k=>noResponse(k,[d.source])});}
function* xunliSwap(c,s){const p=c.p(s),pile=p.piles.qyLi||[],hand=p.hand.filter(k=>color(face(c,s,k))==='black');if(!pile.length||!hand.length)return;const ks=yield* many(c,s,hand,'询疠 · 可用黑色手牌交换疠',0,Math.min(pile.length,hand.length));if(!ks.length)return;const got=yield* many(c,s,pile,'询疠 · 选择等量疠',ks.length,ks.length);c.voice(s,'qyXunli');for(const k of [...ks,...got])c.remove(k);c.toPile(s,'qyLi',ks);c.gain(s,...got);yield* c.flush();}
function* zhishi(c,o,t){const pile=c.p(o).piles.qyLi||[];if(!pile.length||!c.p(t).alive)return;const ks=yield* many(c,o,pile,'指誓 · 可移去疠令其摸等量牌',0,pile.length);if(!ks.length)return;c.voice(o,'qyZhishi');for(const k of ks){c.remove(k);c.discard(k);}c.draw(t,ks.length);yield* c.flush();}
function* lieyi(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s),'烈医 · 可选择一名其他角色',true);if(t==null)return;p.turnMarks.qyLieyi=true;c.voice(s,'qyLieyi');const ks=[...(p.piles.qyLi||[])];show(c,s,ks);const state={target:t,dying:false},previous=c.g.qyLieyi;c.g.qyLieyi=state;
 try{for(const k of ks){if(!p.alive||!c.p(t).alive)break;if(!(p.piles.qyLi||[]).some(x=>x.id===k.id)||['shan','jiu','wuxie','wuzhong','shandian'].includes(k.kind)||cardInfo(k.kind)?.type==='equip')continue;const opts={fromPile:p.piles.qyLi,target:t,healTarget:k.kind==='tao'?t:undefined,noLimit:true,singleTarget:true};if(playable(c,s,k,opts))yield* useCard(c,s,k,opts);}
  for(const k of ks)if((p.piles.qyLi||[]).some(x=>x.id===k.id)){c.remove(k);c.discard(k);}yield* c.flush();if(p.alive&&!state.dying)yield* c.loseHp(s,1);
 }finally{c.g.qyLieyi=previous;}
}
function* shicao(c,s){const type=yield* c.choose(s,'识草 · 声明一种类别',['basic','trick','equip'].map(value=>({value,label:{basic:'基本牌',trick:'锦囊牌',equip:'装备牌'}[value]}))),end=yield* c.choose(s,'识草 · 选择摸牌端',[{value:'top',label:'牌堆顶'},{value:'bottom',label:'牌堆底'}]);c.voice(s,'qyShicao');const ks=c.draw(s,1,{fromBottom:end==='bottom'});yield* c.flush();if(ks.length&&category(ks[0])!==type&&c.p(s).alive){turn(c,s).qyShicaoBan=true;const seen=end==='top'?c.g.deck.slice(0,2):c.g.deck.slice(-2).reverse();yield* c.choose(s,'识草 · 另一端两张牌：'+seen.map(k=>c.label(k)).join('、'),[{value:'done',label:'已查看'}]);}}
function* huiling(c,s,k){const red=c.g.discard.filter(x=>color(x)==='red').length,black=c.g.discard.filter(x=>color(x)==='black').length;if(red===black)return;const lower=red<black?'red':'black';c.voice(s,'qyHuiling');if(lower==='black')yield* c.recover(s,1);else{const ts=others(c,s).filter(t=>own(c.p(t)).length+c.p(t).judges.length),t=yield* seat(c,s,ts,'汇灵 · 可弃置一名其他角色区域牌',true);if(t!=null){const x=yield* zone(c,s,t,'汇灵 · 弃置一张牌',{judge:true});if(x){c.discard(x,s);yield* c.flush();}}}if(lower===color(k))c.p(s).marks.qyLing=(c.p(s).marks.qyLing||0)+1;}
function* chongxu(c,s){const p=c.p(s);p.marks.qyChongxu=true;c.voice(s,'qyChongxu');loseSkill(c,s,'qyHuiling');p.maxHp+=Math.min(p.marks.qyLing||0,c.g.players.length);gainSkill(c,s,'qyTaji');gainSkill(c,s,'qyQinghuang');yield* c.flush();}
function* tajiEffect(c,s,kind){if(!c.p(s).alive)return;if(kind==='use'){const ts=others(c,s).filter(t=>own(c.p(t)).some(k=>c.canDiscard(s,t,k))),t=yield* seat(c,s,ts,'踏寂 · 弃置一名其他角色一张牌');if(t!=null){const k=yield* zone(c,s,t,'踏寂 · 选择弃置牌');if(k)c.discard(k,s);}}else if(kind==='respond')c.draw(s,1);else if(kind==='discard')yield* c.recover(s,1);else c.p(s).marks.qyTajiDamage=(c.p(s).marks.qyTajiDamage||0)+1;yield* c.flush();}
function* qiangzhi(c,s){const p=c.p(s),ts=others(c,s).filter(t=>own(p).filter(k=>c.canDiscard(s,s,k)).length+own(c.p(t)).filter(k=>c.canDiscard(s,t,k)).length>=3),t=yield* seat(c,s,ts,'强峙 · 可选择共同弃置三张牌的角色',true);if(t==null)return;p.turnMarks.qyQiangzhi=true;c.voice(s,'qyQiangzhi');const counts={[s]:0,[t]:0};for(let n=0;n<3;n++){
 const mine=own(p).filter(k=>c.canDiscard(s,s,k)),theirs=c.p(t).equip.filter(k=>c.canDiscard(s,t,k)),hidden=c.p(t).hand.filter(k=>c.canDiscard(s,t,k)),opts=[...mine.map(k=>({value:'self:'+k.id,card:k.id,label:'自己：'+c.label(k)})),...theirs.map(k=>({value:'other:'+k.id,card:k.id,label:'对方：'+c.label(k)}))];if(hidden.length)opts.push({value:'hidden',label:'对方随机手牌'});
 const a=yield* c.choose(s,'强峙 · 选择第'+(n+1)+'张弃牌',opts);let owner=s,k;if(a==='hidden'){owner=t;k=hidden[c.random(hidden.length)];}else{owner=a.startsWith('self:')?s:t;k=own(c.p(owner)).find(k=>k.id===a.slice(a.indexOf(':')+1));}counts[owner]++;c.discard(k,s);
 }yield* c.flush();if(p.alive&&c.p(t).alive){if(counts[s]===3)yield* damage(c,s,t,1);if(counts[t]===3)yield* damage(c,t,s,1);}}
export const handLimitBonus=(c,s)=>c.p(s).marks.qyPitian||0;
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'qyMinze')&&own(p).length&&others(c,s).some(t=>!p.turnMarks.qyMinze?.includes(t)&&c.p(t).hand.length<p.hand.length))a.push(active('qyMinze','悯泽'));if(c.has(s,'qyLieyi')&&!p.turnMarks.qyLieyi&&p.piles.qyLi?.length&&others(c,s).length)a.push(active('qyLieyi','烈医'));if(c.has(s,'qyShicao')&&!turn(c,s).qyShicaoBan)a.push(active('qyShicao','识草'));if(c.has(s,'qyChongxu')&&!p.marks.qyChongxu&&(p.marks.qyLing||0)>=4)a.push(active('qyChongxu','冲虚'));if(c.has(s,'qyQiangzhi')&&!p.turnMarks.qyQiangzhi&&others(c,s).some(t=>own(p).length+own(c.p(t)).length>=3))a.push(active('qyQiangzhi','强峙'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;yield* ({qyMinze:minze,qyLieyi:lieyi,qyShicao:shicao,qyChongxu:chongxu,qyQiangzhi:qiangzhi}[id])(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='turnBeginning')delete p.marks.qyZhishiTarget;
 if(e==='enterPlayPhase'){
  for(const k of ['qyMinze','qyLieyi','qyQiangzhi','qyQinghuang'])delete p.turnMarks[k];
  if(c.has(s,'qyXunli'))yield* xunliSwap(c,s);
  if(c.has(s,'qyQinghuang')&&(yield* ask(c,s,'青荒 · 是否减1点上限强化本阶段踏寂？'))){c.voice(s,'qyQinghuang');yield* c.loseMaxHp(s,1);p.turnMarks.qyQinghuang=true;}
 }
 if(e==='cardsDiscarded'){
  if(c.has(s,'qyPitian')&&(d.cards||[]).length)p.marks.qyPitian=(p.marks.qyPitian||0)+1;
  for(const o of owners(c,'qyXunli')){const pile=c.p(o).piles.qyLi||[],black=(d.cards||[]).filter(k=>color(k)==='black'&&c.g.discard.some(x=>x.id===k.id)),n=Math.min(9-pile.length,black.length);if(n>0){const ks=black.length>n?yield* many(c,o,black,'询疠 · 选择置入上限内的黑色弃牌',n,n):black;c.voice(o,'qyXunli');c.toPile(o,'qyLi',ks);yield* c.flush();}}
 }
 if(e==='targetsSpecified'&&d.card?.kind==='sha')for(const o of owners(c,'qyZhishi'))if(d.targets.includes(c.p(o).marks.qyZhishiTarget)){const seen=d.card.qyZhishi??=[];if(!seen.includes(o)){seen.push(o);yield* zhishi(c,o,c.p(o).marks.qyZhishiTarget);}}
 if(e==='dying'){if(c.g.qyLieyi?.target===s)c.g.qyLieyi.dying=true;for(const o of owners(c,'qyZhishi'))if(c.p(o).marks.qyZhishiTarget===s)yield* zhishi(c,o,s);}
 if(e==='useCard'||e==='respondCard'){
  if(c.has(s,'qyDuanti')){p.marks.qyDuanti=(p.marks.qyDuanti||0)+1;if(p.marks.qyDuanti%5===0){c.voice(s,'qyDuanti');yield* c.recover(s,1);if((p.marks.qyDuantiGrowth||0)<5){p.marks.qyDuantiGrowth=(p.marks.qyDuantiGrowth||0)+1;p.maxHp++;yield* c.flush();}}}
  if(e==='useCard'&&c.has(s,'qyHuiling'))yield* huiling(c,s,d.card);
 }
 if(e==='loseCards'&&c.has(s,'qyTaji')){const reasons=[...new Set((d.cards||[]).map((k,i)=>d.zones[i]==='hand'?(d.reasons?.[i]||'other'):null).filter(Boolean))];for(const reason of reasons){c.voice(s,'qyTaji');yield* tajiEffect(c,s,reason);if(p.alive&&p.turnMarks.qyQinghuang)yield* tajiEffect(c,s,['use','respond','discard','other'][c.random(4)]);}}
 if(e==='beforeDealDamage'&&s!==d.target&&p.marks.qyTajiDamage){d.amount+=p.marks.qyTajiDamage;delete p.marks.qyTajiDamage;}
 if(e==='afterDamage'){if(c.has(s,'qyJini'))yield* jini(c,s,d);if(c.has(s,'qyPitian'))p.marks.qyPitian=(p.marks.qyPitian||0)+1;}
 if(e==='endPhase'){
  if(c.has(s,'qyMinze')){const n=Math.min(5,turn(c,s).qyMinzeNames?.length||0);if(p.hand.length<n){c.draw(s,n-p.hand.length);yield* c.flush();}}
  if(c.has(s,'qyZhishi')){const t=yield* seat(c,s,c.alive(),'指誓 · 可选择一名角色',true);if(t!=null){c.voice(s,'qyZhishi');p.marks.qyZhishiTarget=t;}}
  if(c.has(s,'qyPitian')&&p.hand.length<c.handLimit(s)&&(yield* ask(c,s,'辟田 · 是否补充至手牌上限并清除加值？'))){c.voice(s,'qyPitian');c.draw(s,Math.min(5,c.handLimit(s)-p.hand.length));yield* c.flush();delete p.marks.qyPitian;}
 }
 if(e==='afterPlayPhase')delete p.turnMarks.qyQinghuang;
}
export function publicState(g,p){return {marks:[...(p.piles.qyLi?.length?['疠×'+p.piles.qyLi.length]:[]),...(p.marks.qyLing?['灵×'+p.marks.qyLing]:[]),...(p.marks.qyChongxu?['冲虚已用']:[]),...(p.marks.qyPitian?['辟田手牌上限+'+p.marks.qyPitian]:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyMinze": [
    "marks.qyExpansionTurn.qyMinzeNames"
  ],
  "qyJini": [
    "marks.qyExpansionTurn.qyJini"
  ],
  "qyXunli": [],
  "qyZhishi": [
    "marks.qyZhishiTarget"
  ],
  "qyLieyi": [],
  "qyDuanti": [
    "marks.qyDuanti",
    "marks.qyDuantiGrowth"
  ],
  "qyShicao": [
    "marks.qyExpansionTurn.qyShicaoBan"
  ],
  "qyHuiling": [
    "marks.qyLing"
  ],
  "qyChongxu": [
    "marks.qyChongxu"
  ],
  "qyQiangzhi": [],
  "qyPitian": [
    "marks.qyPitian"
  ],
  "qyTaji": [
    "marks.qyTajiDamage"
  ]
};
