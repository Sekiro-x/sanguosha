import {cardInfo,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const state=c=>{if(c.g.rtTurn?.serial!==(c.g.turnSerial||0))c.g.rtTurn={serial:c.g.turnSerial||0,suits:[]};return c.g.rtTurn;};
const unseen=c=>4-state(c).suits.filter(s=>['spade','heart','club','diamond'].includes(s)).length;
const basics=['sha','tao','jiu'];
const beizhuOrder=p=>p.marks.rtBeizhuOrder??=['hurt','discard','draw'];
const names={hurt:'受到伤害',discard:'弃置牌',draw:'摸牌'};
function shizongTargets(c,s){const n=(perTurn(c,s).rtShizong||0)+1;return perTurn(c,s).rtShizongBan||own(c.p(s)).length<n?[]:others(c,s);}
export function activeSkills(c,s){const p=c.p(s),out=[];
 if(ready(c,s,'rtZigu')&&costs(c,s).length)out.push(active('rtZigu','自固'));
 if(c.has(s,'rtJishe')&&c.handLimit(s)>0)out.push(active('rtJishe','极奢'));
 if(ready(c,s,'rtBeini')&&c.alive().length>=2)out.push(active('rtBeini','悖逆'));
 if(c.has(s,'rtShizong')&&shizongTargets(c,s).length)for(const kind of basics)if(playable(c,s,virtual(kind)))out.push(active('rtShizong/'+kind,'恃纵 · '+cardInfo(kind).name));
 if(c.has(s,'rtHuozhong')&&(p.turnMarks.rtHuozhong||0)<2&&p.hand.length&&others(c,s).some(t=>inRange(c,s,t)))out.push(active('rtHuozhong','惑众'));
 return out;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;const[key,arg]=id.split('/'),p=c.p(s);
 if(key==='rtShizong'){let supplied=false;yield* useCard(c,s,virtual(arg),{cancellable:true,confirmUse:function*(){supplied=yield* shizong(c,s,arg);return supplied;}});return true;}
 c.voice(s,key);
 if(key==='rtZigu'){p.turnMarks.rtZigu=true;const k=yield* pick(c,s,costs(c,s),'自固 · 弃置一张牌');c.discard(k,s);yield* c.flush();const t=yield* seat(c,s,[s,...others(c,s).filter(t=>c.p(t).equip.length)],'自固 · 获得自己或其他角色装备区的一张牌'),got=yield* pick(c,s,c.p(t).equip,'自固 · 选择获得的装备');if(got)give(c,t,s,[got],s);yield* c.flush();if(t===s||!got||!p.hand.some(k=>k.id===got.id)){c.draw(s,1);yield* c.flush();}}
 if(key==='rtJishe'){perTurn(c,s).rtJishe=(perTurn(c,s).rtJishe||0)+1;c.draw(s,1);yield* c.flush();}
 if(key==='rtBeini'){p.turnMarks.rtBeini=true;yield* beini(c,s);}
 if(key==='rtHuozhong'){p.turnMarks.rtHuozhong=(p.turnMarks.rtHuozhong||0)+1;yield* huozhong(c,s);}
 return true;
}
function* beini(c,s){const p=c.p(s);if(p.hand.length<p.maxHp)c.draw(s,p.maxHp-p.hand.length);else{const ks=p.hand.filter(k=>c.canDiscard(s,s,k)),n=Math.min(ks.length,p.hand.length-p.maxHp);discard(c,yield* many(c,s,ks,'悖逆 · 弃置手牌至体力上限',n,n),s);}yield* c.flush();
 const from=yield* seat(c,s,c.alive(),'悖逆 · 选择使用杀的角色'),to=yield* seat(c,s,c.alive().filter(t=>t!==from),'悖逆 · 选择杀的目标');c.p(from).marks.jieNonLockedBan=true;c.p(to).marks.jieNonLockedBan=true;
 const k=virtual('sha'),opts={target:to,singleTarget:true,noLimit:true};if(playable(c,from,k,opts))yield* useCard(c,from,k,opts);
}
function* shizong(c,s,kind){const candidates=shizongTargets(c,s);if(!candidates.length)return false;const n=(perTurn(c,s).rtShizong||0)+1,t=yield* seat(c,s,candidates,'恃纵 · 交给一名其他角色'+n+'张牌'),cards=yield* many(c,s,own(c.p(s)),'恃纵 · 选择交出的牌',n,n);
 perTurn(c,s).rtShizong=n;if(t!==c.g.turn)perTurn(c,s).rtShizongBan=true;c.voice(s,'rtShizong');give(c,s,t,cards);yield* c.flush();const cost=yield* pick(c,t,own(c.p(t)),'恃纵 · 可将一张牌置底，令其视为使用'+cardInfo(kind).name,true);if(!cost)return false;c.remove(cost,t);c.g.deck.unshift(c.printed(cost));yield* c.flush();return true;
}
function* huozhong(c,s){const k=yield* pick(c,s,c.p(s).hand,'惑众 · 展示一张手牌'),type=category(face(c,s,k));show(c,s,[face(c,s,k)]);const targets=yield* manySeats(c,s,others(c,s).filter(t=>inRange(c,s,t)),'惑众 · 选择攻击范围内角色',others(c,s).length);
 for(const t of c.order(c.g.turn).filter(t=>targets.includes(t))){const victims=c.alive().filter(v=>v!==s&&v!==t&&own(c.p(v)).length),options=[];if(victims.length)options.push({value:'gain',label:'获得第三方一张牌'});if(own(c.p(t)).length)options.push({value:'give',label:'交给魏讽一张牌'});if(!options.length)continue;const choice=yield* c.choose(t,'惑众 · 选择一项',options);
  if(choice==='give'){const a=yield* pick(c,t,own(c.p(t)),'惑众 · 交出一张牌');give(c,t,s,[a]);}else{const v=yield* seat(c,t,victims,'惑众 · 选择获得牌的角色'),a=yield* zone(c,t,v,'惑众 · 获得其一张牌',{gain:true});give(c,v,t,[a],t);}yield* c.flush();
 }
 const other=others(c,s),max=Math.max(...other.map(t=>c.p(t).hand.length));for(const t of c.order(c.g.turn).filter(t=>other.includes(t)&&c.p(t).hand.length===max)){show(c,t,c.p(t).hand.map(k=>face(c,t,k)));const cards=c.p(t).hand.filter(k=>category(face(c,t,k))===type),ordered=[];
  while(cards.length){const a=yield* pick(c,t,cards,'惑众 · 依次选择放到牌堆顶的牌（先选者在顶）');cards.splice(cards.indexOf(a),1);ordered.push(a);c.remove(a,t);}c.g.deck.push(...ordered.reverse().map(c.printed));yield* c.flush();
 }
}
function* executeBeizhu(c,owner,target,index){const type=beizhuOrder(c.p(owner))[index],n=index+1;
 if(type==='hurt')yield* damage(c,null,target,n);else if(type==='draw'){c.draw(target,n);yield* c.flush();}else{const ks=costs(c,target),count=Math.min(n,ks.length);discard(c,yield* many(c,target,ks,'备诛 · 弃置'+n+'张牌',count,count),target);yield* c.flush();}
}
function* beizhu(c,s){const p=c.p(s),turn=perTurn(c,s),order=beizhuOrder(p),met=order.map((type,i)=>(turn['rtBeizhu'+type]||0)>=i+1?i:null).filter(i=>i!=null),options=[];
 for(const anchor of met)for(const chosen of [anchor-1,anchor+1].filter(i=>i>=0&&i<3))options.push({value:anchor+'/'+chosen,label:'已满足第'+(anchor+1)+'项 → 你执行第'+(chosen+1)+'项：'+names[order[chosen]]+' '+(chosen+1)});
 if(!options.length)return;const v=yield* c.choose(s,'备诛 · 可执行相邻项，再令一名角色执行剩余项',[...options,{value:'pass',label:'不发动'}]);if(v==='pass')return;const[anchor,chosen]=v.split('/').map(Number),remaining=[0,1,2].find(i=>i!==anchor&&i!==chosen);c.voice(s,'rtBeizhu');yield* executeBeizhu(c,s,s,chosen);if(!p.alive)return;const target=yield* seat(c,s,c.alive(),'备诛 · 令一名角色执行第'+(remaining+1)+'项');yield* executeBeizhu(c,s,target,remaining);
}
function* weidang(c,s,owner){const n=unseen(c),ks=own(c.p(s)).filter(k=>cardInfo(face(c,s,k).kind)?.name.length===n),cost=yield* pick(c,s,ks,'伪谠 · 可将一张'+n+'字牌置底，获得同字数牌并使用',true);if(!cost)return;c.voice(s,'rtWeidang');c.remove(cost,s);c.g.deck.unshift(c.printed(cost));yield* c.flush();const pool=c.g.deck.filter(k=>cardInfo(k.kind)?.name.length===n);if(!pool.length)return;const k=pool[c.random(pool.length)];give(c,s,s,[k]);yield* c.flush();if(c.p(s).hand.includes(k)&&playable(c,s,k,{noLimit:true}))yield* useCard(c,s,k,{noLimit:true});}
function* zuowei(c,s,d){const p=c.p(s),x=Math.max(1,p.equip.length),hand=p.hand.length;if(hand>x){if(yield* ask(c,s,'作威 · 令此牌不能被响应？')){c.voice(s,'rtZuowei');d.noResponse=true;d.card.cannotRespondSeats=c.alive();}}
 else if(hand===x){const t=yield* seat(c,s,others(c,s),'作威 · 可对其他角色造成1点伤害',true);if(t!=null){c.voice(s,'rtZuowei');yield* damage(c,s,t);}}
 else if(!perTurn(c,s).rtZuoweiDraw&&(yield* ask(c,s,'作威 · 摸两张牌，本回合不再发动此项？'))){perTurn(c,s).rtZuoweiDraw=true;c.voice(s,'rtZuowei');c.draw(s,2);yield* c.flush();}
}
function* huisheng(c,s,d){if(d.source==null||d.source===s||!c.p(d.source).alive||c.p(s).marks.rtHuisheng?.includes(d.source)||!own(c.p(s)).length||!(yield* ask(c,s,'贿生 · 展示任意牌，令来源获得一张并防伤或弃等量牌？')))return;
 const cards=yield* many(c,s,own(c.p(s)),'贿生 · 选择给来源观看的牌',1,own(c.p(s)).length);c.voice(s,'rtHuisheng');const chosen=yield* pick(c,d.source,cards,'贿生 · 可获得其中一张防止伤害，或弃置'+cards.length+'张牌',true);
 if(chosen){(c.p(s).marks.rtHuisheng??=[]).push(d.source);give(c,s,d.source,[chosen],d.source);d.cancelled=true;yield* c.flush();}
 else{const ks=costs(c,d.source),n=Math.min(cards.length,ks.length);discard(c,yield* many(c,d.source,ks,'贿生 · 弃置等量牌',n,n),d.source);yield* c.flush();}
}
export function respondOptions(c,s,kind,opts={}){return c.has(s,'rtShizong')&&(opts.forUse||kind==='shan'&&opts.useDodge)&&['sha','shan','tao','jiu'].includes(kind)&&shizongTargets(c,s).length?[{value:'skill:rtShizong',label:'恃纵 · 请求协助使用'+cardInfo(kind).name}]:[];}
export function* respondSkill(c,s,kind,value,opts={}){if(value!=='skill:rtShizong'||!respondOptions(c,s,kind,opts).length)return null;return(yield* shizong(c,s,kind))?virtual(kind):null;}
export const handLimitBonus=(c,s)=>-(perTurn(c,s).rtJishe||0);
export function* heroHook(c,event,s,d={}){const p=c.p(s),turn=perTurn(c,s);
 if(event==='enterPlayPhase')for(const k of ['rtZigu','rtBeini','rtHuozhong'])delete p.turnMarks[k];
 if(event==='turnStart'&&c.has(s,'rtBeizhu')){const order=beizhuOrder(p),choice=yield* c.choose(s,'备诛 · 可交换相邻两项，数字按新位置重设',[{value:'0',label:'交换第1、2项'},{value:'1',label:'交换第2、3项'},{value:'pass',label:'不交换'}]);if(choice!=='pass'){const i=Number(choice);[order[i],order[i+1]]=[order[i+1],order[i]];c.voice(s,'rtBeizhu');}}
 if(event==='damageLanded')turn.rtBeizhuhurt=(turn.rtBeizhuhurt||0)+d.amount;
 if(event==='cardsDiscarded')turn.rtBeizhudiscard=(turn.rtBeizhudiscard||0)+d.cards.length;
 if(event==='cardsDrawn')turn.rtBeizhudraw=(turn.rtBeizhudraw||0)+d.cards.length;
 if(event==='cardsEnteredDiscard')for(const k of d.cards)if(k.suit&&!state(c).suits.includes(k.suit))state(c).suits.push(k.suit);
 if(event==='useCard'&&c.g.turn===s&&c.has(s,'rtZuowei'))yield* zuowei(c,s,d);
 if(event==='beforeDamage'&&!d.cancelled){if(c.has(s,'rtLianhuo')&&p.linked&&d.nature==='fire'&&!d.chain){c.voice(s,'rtLianhuo');d.amount++;}if(c.has(s,'rtHuisheng'))yield* huisheng(c,s,d);}
 if(event==='targetsSpecified'&&['trick','delay'].includes(cardInfo(d.card.kind)?.type)&&d.card.kind!=='wuxie')for(const owner of owners(c,'rtCunwei'))if(d.targets.includes(owner)){c.voice(owner,'rtCunwei');if(d.targets.length===1)c.draw(owner,1);else{const k=yield* pick(c,owner,costs(c,owner),'存畏 · 多目标锦囊，弃置一张牌');if(k)c.discard(k,owner);}yield* c.flush();}
 if(event==='afterDiscardPhase'&&c.has(s,'rtQinshen')&&unseen(c)>0&&(yield* ask(c,s,'勤慎 · 摸'+unseen(c)+'张牌？'))){c.voice(s,'rtQinshen');c.draw(s,unseen(c));yield* c.flush();}
 if(event==='endPhase'){
  if(c.has(s,'rtJishe')&&!p.hand.length){const targets=yield* manySeats(c,s,c.alive().filter(t=>!c.p(t).linked&&c.canLink(t)),'极奢 · 可横置至多体力值名角色',Math.max(0,p.hp));if(targets.length)c.voice(s,'rtJishe');for(const t of targets)c.setLinked(t,true);yield* c.flush();}
  if(c.has(s,'rtQinqing')){const first=c.g.first??0,t=yield* seat(c,s,others(c,s).filter(t=>inRange(c,t,first)&&field(c,s,t).length),'寝情 · 可弃置攻击范围包含一号位的其他角色一张牌',true);if(t!=null){c.voice(s,'rtQinqing');const k=yield* zone(c,s,t,'寝情 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();if(c.p(t).hand.length>c.p(first).hand.length){c.draw(s,1);yield* c.flush();}}}
  for(const owner of owners(c,'rtWeidang'))if(owner!==s)yield* weidang(c,owner,s);
 }
 if(event==='turnEnd'||event==='turnFinished'&&d.skipped)for(const owner of owners(c,'rtBeizhu'))yield* beizhu(c,owner);
 if(event==='deckIncreased')for(const owner of owners(c,'rtZhuguo'))if((perTurn(c,owner).rtZhuguo||0)<3){perTurn(c,owner).rtZhuguo=(perTurn(c,owner).rtZhuguo||0)+1;c.voice(owner,'rtZhuguo');c.draw(owner,2,{fromBottom:true});yield* c.flush();}
}
export function publicState(g,p){return{marks:p.marks.rtBeizhuOrder?['备诛 · '+p.marks.rtBeizhuOrder.map((v,i)=>(i+1)+names[v]).join(' / ')]:[]};}

// Reset only the owner's skill counters and rewritten skill state.
export const skillState = {
  "rtBeizhu": [
    "marks.rtBeizhuOrder"
  ],
  "rtZuowei": [
    "marks.annualTurn.rtZuoweiDraw"
  ],
  "rtJishe": [
    "marks.annualTurn.rtJishe"
  ],
  "rtShizong": [
    "marks.annualTurn.rtShizong",
    "marks.annualTurn.rtShizongBan"
  ],
  "rtZhuguo": [
    "marks.annualTurn.rtZhuguo"
  ],
  "rtHuisheng": [
    "marks.rtHuisheng"
  ]
};
