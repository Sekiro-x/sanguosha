import {cardInfo,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,many,manySeats,others,own,owners,perTurn,pick,rank,seat,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const color=k=>isRed(k)?'red':['spade','club'].includes(k.suit)||k.color==='black'?'black':null;
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
const pile=p=>p.piles?.zhMingfa||[];
export function activeSkills(c,s){const p=c.p(s),out=[];
 if(ready(c,s,'zhBoyan')&&others(c,s).length)out.push(active('zhBoyan','驳言'));
 if(ready(c,s,'zhFenglue')&&p.hand.length&&others(c,s).some(t=>c.p(t).hand.length&&c.canPindian(s,t)))out.push(active('zhFenglue','锋略'));
 if(ready(c,s,'zhWeimeng')&&p.hp>0&&others(c,s).some(t=>c.p(t).hand.length))out.push(active('zhWeimeng','危盟'));
 return out;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(v=>v.value==='skill:'+id))return false;c.voice(s,id);c.p(s).turnMarks[id]=true;
 if(id==='zhBoyan'){const t=yield* seat(c,s,others(c,s),'驳言 · 令一名其他角色补手牌并禁用手牌');c.draw(t,Math.max(0,Math.min(5,c.p(t).maxHp)-c.p(t).hand.length));perTurn(c,t).zhBoyan=true;yield* c.flush();}
 if(id==='zhFenglue')yield* fenglue(c,s);
 if(id==='zhWeimeng')yield* weimeng(c,s);
 return true;
}
function* fenglue(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length&&c.canPindian(s,t)),'锋略 · 选择拼点角色'),r=yield* c.pindian(s,t,'锋略');
 if(r.won){const cards=field(c,s,t,{gain:true,judge:true}),n=Math.min(2,cards.length),chosen=yield* c.chooseCards(s,'锋略 · 获得其区域内两张牌',cards,{min:n,max:n,hidden:c.p(t).hand});give(c,t,s,chosen,s);}
 else{if(r.fromRank===r.toRank)delete c.p(s).turnMarks.zhFenglue;const to=r.fromRank===r.toRank?s:t;if(c.g.discard.some(k=>k.id===r.fromCard.id))give(c,s,to,[r.fromCard]);}yield* c.flush();
}
function* weimeng(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'危盟 · 选择获得手牌的角色'),max=Math.min(c.p(s).hp,c.p(t).hand.length),taken=yield* c.chooseCards(s,'危盟 · 获得至多体力值张手牌',c.p(t).hand,{min:1,max,hidden:c.p(t).hand}),sum=taken.reduce((n,k)=>n+rank(face(c,t,k)),0);
 give(c,t,s,taken,s);yield* c.flush();if(!c.p(s).alive||!c.p(t).alive)return;
 const cards=yield* many(c,s,own(c.p(s)),'危盟 · 交给其等量牌',taken.length,taken.length),returned=cards.reduce((n,k)=>n+rank(face(c,s,k)),0);give(c,s,t,cards);yield* c.flush();
 if(returned>sum)c.draw(s,1);else if(returned<sum){const k=yield* zone(c,s,t,'危盟 · 弃置其区域内一张牌',{judge:true});if(k)c.discard(k,s);}yield* c.flush();
}
function* yusui(c,s,source){if(perTurn(c,s).zhYusui||!(yield* ask(c,s,'玉碎 · 失去1点体力，令使用者弃手牌或失去体力至与你相同？')))return;perTurn(c,s).zhYusui=true;c.voice(s,'zhYusui');yield* c.loseHp(s);if(!c.p(s).alive||!c.p(source).alive)return;
 const choice=yield* c.choose(s,'玉碎 · 令使用者执行哪项？',[{value:'hand',label:'弃手牌至与你相同'},{value:'hp',label:'失去体力至与你相同'}]);
 if(choice==='hp')yield* c.loseHp(source,Math.max(0,c.p(source).hp-c.p(s).hp));else{const ks=c.p(source).hand.filter(k=>c.canDiscard(source,source,k)),n=Math.min(ks.length,Math.max(0,c.p(source).hand.length-c.p(s).hand.length));discard(c,yield* many(c,source,ks,'玉碎 · 弃置多出的手牌',n,n),source);yield* c.flush();}
}
function* qiao(c,s,source){if((perTurn(c,s).zhQiao||0)>=2||!field(c,s,source).length||!(yield* ask(c,s,'气傲 · 弃置使用者一张牌，然后弃置自己一张牌？')))return;perTurn(c,s).zhQiao=(perTurn(c,s).zhQiao||0)+1;c.voice(s,'zhQiao');const a=yield* zone(c,s,source,'气傲 · 弃置使用者一张牌');if(a)c.discard(a,s);yield* c.flush();const b=yield* pick(c,s,costs(c,s),'气傲 · 弃置自己一张牌');if(b)c.discard(b,s);yield* c.flush();}
function* shejian(c,s,source){const ks=c.p(s).hand.filter(k=>c.canDiscard(s,s,k));if((perTurn(c,s).zhShejian||0)>=2||ks.length<2||!(yield* ask(c,s,'舌剑 · 弃至少两张手牌，令对方弃等量牌或受到伤害？')))return;
 const cards=yield* many(c,s,ks,'舌剑 · 弃置至少两张手牌',2,ks.length);perTurn(c,s).zhShejian=(perTurn(c,s).zhShejian||0)+1;c.voice(s,'zhShejian');discard(c,cards,s);yield* c.flush();if(!c.p(source).alive)return;
 const choice=yield* c.choose(s,'舌剑 · 选择效果',[{value:'discard',label:'弃置对方等量牌'},{value:'hurt',label:'对其造成1点伤害'}]);if(choice==='hurt')yield* damage(c,s,source);else{const pool=field(c,s,source),n=Math.min(cards.length,pool.length),chosen=yield* c.chooseCards(s,'舌剑 · 弃置使用者的牌',pool,{min:n,max:n,hidden:c.p(source).hand});discard(c,chosen,s);yield* c.flush();}
}
function* zhiwei(c,s){const t=yield* seat(c,s,others(c,s),'至微 · 选择关系角色');if(t!=null){c.voice(s,'zhZhiwei');c.p(s).marks.zhZhiwei=t;}}
function* mingfa(c,s,d){const p=c.p(s);if(!c.g.inPlay||c.g.turn!==s||p.turnMarks.zhMingfa||pile(p).length||d.card.kind!=='sha'&&cardInfo(d.card.kind)?.type!=='trick')return;
 const materials=mats(d.card).filter(k=>c.g.discard.some(v=>v.id===k.id));if(!materials.length)return;const t=yield* seat(c,s,others(c,s),'明伐 · 可将使用后的牌置为明伐，指定下回合结束的目标',true);if(t==null)return;c.voice(s,'zhMingfa');p.turnMarks.zhMingfa=true;p.marks.zhMingfa={target:t,kind:d.card.kind,nature:d.card.nature,suit:d.card.suit,rank:d.card.rank};c.toPile(s,'zhMingfa',materials);yield* c.flush();
}
function* resolveMingfa(c,s,t){const p=c.p(s),mark=p.marks.zhMingfa;if(mark?.target!==t)return;delete p.marks.zhMingfa;const n=Math.max(1,Math.min(5,c.p(t).hand.length));
 for(let i=0;i<n&&p.alive&&c.p(t).alive;i++){const k={...virtual(mark.kind,[],mark.nature),suit:mark.suit,rank:mark.rank},opts={target:t,noLimit:true,singleTarget:true,noRecast:true};if(playable(c,s,k,opts))yield* useCard(c,s,k,opts);}
 discard(c,[...pile(p)],s);yield* c.flush();
}
export function cardAllowed(c,s,k,mode){const p=c.p(s);if(perTurn(c,s).zhBoyan&&mats(k).some(v=>p.hand.some(h=>h.id===v.id)||c.removedFromHand?.(s,v.id)))return false;if(mode==='use'&&perTurn(c,s).zhXibingBan)return false;return mode!=='use'||!perTurn(c,s).zhZhenteColors?.includes(color(k));}
export const ignoresCardDistance=(c,s)=>c.g.turn===s&&c.has(s,'zhKuangcai');
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=ignoresCardDistance;
export const handLimitBonus=(c,s)=>c.p(s).marks.zhKuangcaiLimit||0;
export function* heroHook(c,event,s,d={}){const p=c.p(s),turn=perTurn(c,s),m=p.turnMarks;
 if(event==='enterPlayPhase'){delete m.zhFenglue;delete m.zhWeimeng;delete m.zhBoyan;delete m.zhChengshang;delete m.zhMingfa;}
 if(event==='gameStart'&&c.has(s,'zhZhiwei'))yield* zhiwei(c,s);
 if(event==='turnStart'&&c.has(s,'zhZhiwei')&&p.marks.zhZhiwei!=null&&!c.p(p.marks.zhZhiwei).alive)yield* zhiwei(c,s);
 if(event==='drawPhase'&&!d.skip&&c.has(s,'zhJianliang')&&c.alive().some(t=>c.p(t).hand.length>p.hand.length)){
  const targets=yield* manySeats(c,s,c.alive(),'简亮 · 可令至多两名角色各摸一张牌',2);if(targets.length)c.voice(s,'zhJianliang');for(const t of targets){c.draw(t,1);yield* c.flush();}
 }
 if(event==='useCard')turn.zhUses=(turn.zhUses||0)+1;
 if(event==='targetsSpecified'&&d.card.kind!=='wuxie'){
  if(c.g.inPlay&&c.g.turn===s&&color(d.card)==='black'&&(d.card.kind==='sha'||cardInfo(d.card.kind)?.type==='trick')&&d.targets.length===1)for(const owner of owners(c,'zhXibing'))if(owner!==s&&!perTurn(c,owner).zhXibing&&(yield* ask(c,owner,'息兵 · 令使用者补手牌至体力值并本回合禁用牌？'))){perTurn(c,owner).zhXibing=true;c.voice(owner,'zhXibing');const n=Math.max(0,Math.min(5,p.hp)-p.hand.length);if(n){perTurn(c,s).zhXibingBan=true;c.draw(s,n);yield* c.flush();}}
  for(const target of [...d.targets])if(target!==s&&c.p(target).alive){
   if(color(d.card)==='black'&&c.has(target,'zhYusui'))yield* yusui(c,target,s);
   if(c.has(target,'zhQiao'))yield* qiao(c,target,s);
   if(d.targets.length===1&&c.has(target,'zhShejian'))yield* shejian(c,target,s);
   if(color(d.card)==='black'&&c.has(target,'zhDeshao')&&(perTurn(c,target).zhDeshao||0)<2&&(yield* ask(c,target,'德劭 · 摸一张牌，若使用者手牌不少于你则弃其一张牌？'))){perTurn(c,target).zhDeshao=(perTurn(c,target).zhDeshao||0)+1;c.voice(target,'zhDeshao');c.draw(target,1);yield* c.flush();if(p.hand.length>=c.p(target).hand.length){const k=yield* zone(c,target,s,'德劭 · 弃置使用者一张牌');if(k)c.discard(k,target);yield* c.flush();}}
   if(c.has(target,'zhZhente')&&!perTurn(c,target).zhZhente&&['basic','trick'].includes(cardInfo(d.card.kind)?.type)&&(yield* ask(c,target,'贞特 · 令使用者禁用此颜色的牌或令此牌对你无效？'))){perTurn(c,target).zhZhente=true;c.voice(target,'zhZhente');const choices=[{value:'null',label:'此牌对目标无效'}];if(color(d.card))choices.unshift({value:'ban',label:'本回合不再使用此颜色牌'});const choice=yield* c.choose(s,'贞特 · 请选择',choices);if(choice==='ban')(perTurn(c,s).zhZhenteColors??=[]).push(color(d.card));else(d.card.zhNullTargets??=[]).push(target);}
  }
 }
 if(event==='beforeCardEffect'&&d.card.zhNullTargets?.includes(s))d.cancelled=true;
 if(event==='damageLanded'){
  if(d.source!=null){const source=perTurn(c,d.source);source.zhDamage=(source.zhDamage||0)+d.amount;}
  if(d.source!=null&&c.g.turn===d.source&&!perTurn(c,d.source).zhFirstDamage){perTurn(c,d.source).zhFirstDamage=true;d.zhFirstOwnDamage=true;}
  if(d.card)d.card.zhHurt=true;
 }
 if(event==='afterDealDamage'){
  for(const owner of owners(c,'zhZhiwei'))if(c.p(owner).marks.zhZhiwei===s){c.voice(owner,'zhZhiwei');c.draw(owner,1);yield* c.flush();}
  if(c.has(s,'zhWanggui')&&!turn.zhWanggui){const t=yield* seat(c,s,others(c,s).filter(t=>c.kingdom(t)!==c.kingdom(s)),'望归 · 可对一名不同势力角色造成1点伤害',true);if(t!=null){turn.zhWanggui=true;c.voice(s,'zhWanggui');yield* damage(c,s,t);}}
 }
 if(event==='afterDamage'){
  for(const owner of owners(c,'zhZhiwei'))if(c.p(owner).marks.zhZhiwei===s){const ks=c.p(owner).hand.filter(k=>c.canDiscard(owner,owner,k));if(ks.length){c.voice(owner,'zhZhiwei');c.discard(ks[c.random(ks.length)],owner);yield* c.flush();}}
  if(c.has(s,'zhWanggui')){const t=yield* seat(c,s,c.alive().filter(t=>c.kingdom(t)===c.kingdom(s)),'望归 · 可令同势力角色摸一张牌',true);if(t!=null){c.voice(s,'zhWanggui');c.draw(t,1);if(t!==s)c.draw(s,1);yield* c.flush();}}
 }
 if(event==='damageFinished'&&d.zhFirstOwnDamage&&d.amount===1&&p.alive)for(const owner of owners(c,'zhAnyong')){const k=yield* pick(c,owner,costs(c,owner),'暗涌 · 可弃置一张牌对受伤角色追加1点伤害',true);if(k){c.voice(owner,'zhAnyong');c.discard(k,owner);yield* c.flush();if(p.alive)yield* damage(c,owner,s);}}
 if(event==='discardPhase'&&c.has(s,'zhKuangcai')){let delta=0;if(!turn.zhUses)delta=1;else if(!turn.zhDamage)delta=-1;if(delta){c.voice(s,'zhKuangcai');p.marks.zhKuangcaiLimit=(p.marks.zhKuangcaiLimit||0)+delta;d.limit+=delta;}}
 if(event==='endPhase'&&c.has(s,'zhKuangcai')&&turn.zhDamage){c.voice(s,'zhKuangcai');c.draw(s,Math.min(5,turn.zhDamage));yield* c.flush();}
 if(event==='afterDiscardPhase'&&c.has(s,'zhZhiwei')&&p.marks.zhZhiwei!=null&&c.p(p.marks.zhZhiwei).alive){const ks=d.cards.filter(k=>c.g.discard.some(v=>v.id===k.id));if(ks.length){c.voice(s,'zhZhiwei');give(c,s,p.marks.zhZhiwei,ks);yield* c.flush();}}
 if(event==='turnEnd'||event==='turnFinished'&&d.skipped)for(const owner of owners(c,'zhMingfa'))yield* resolveMingfa(c,owner,s);
 if(event==='death')for(const owner of owners(c,'zhMingfa'))if(c.p(owner).marks.zhMingfa?.target===s){delete c.p(owner).marks.zhMingfa;discard(c,[...pile(c.p(owner))],owner);yield* c.flush();}
 if(event==='cardFinished'){
  if(c.has(s,'zhChengshang')&&c.g.inPlay&&c.g.turn===s&&!m.zhChengshang&&!d.card.zhHurt&&d.targets?.some(t=>t!==s)&&d.card.suit&&rank(d.card)){
   const ks=c.g.deck.filter(k=>k.suit===d.card.suit&&rank(k)===rank(d.card));if(yield* ask(c,s,'承赏 · 获得牌堆中所有同花色点数的牌？')){c.voice(s,'zhChengshang');if(ks.length){m.zhChengshang=true;give(c,s,s,ks);yield* c.flush();}}
  }
  if(c.has(s,'zhMingfa'))yield* mingfa(c,s,d);
  delete d.card.zhNullTargets;delete d.card.zhHurt;
 }
}
export function publicState(g,p){return{marks:[...(p.marks.zhKuangcaiLimit?['狂才 · 手牌上限'+(p.marks.zhKuangcaiLimit>0?'+':'')+p.marks.zhKuangcaiLimit]:[])],piles:pile(p).length?[{label:'明伐',cards:pile(p)}]:[]};}

// Reset only the owner's skill counters and rewritten skill state.
export const skillState = {
  "zhYusui": [
    "marks.annualTurn.zhYusui"
  ],
  "zhWanggui": [
    "marks.annualTurn.zhWanggui"
  ],
  "zhXibing": [
    "marks.annualTurn.zhXibing"
  ],
  "zhQiao": [
    "marks.annualTurn.zhQiao"
  ],
  "zhKuangcai": [
    "marks.zhKuangcaiLimit"
  ],
  "zhShejian": [
    "marks.annualTurn.zhShejian"
  ],
  "zhDeshao": [
    "marks.annualTurn.zhDeshao"
  ],
  "zhZhente": [
    "marks.annualTurn.zhZhente"
  ]
};
