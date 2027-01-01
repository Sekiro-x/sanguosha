import { cardInfo, isRed, playable, respond, useCard, useProvidedSlash } from '../../../src/game/cards/index.mjs';
import { heroes } from './roster.mjs';
import { active, ask, category, discard, field, give, many, manySeats, others, own, owners, perTurn, pick, rank, seat, show, slash, virtual } from '../shared.mjs';

const suits=['spade','heart','club','diamond'];
const suitNames={spade:'♠ 黑桃',heart:'♥ 红桃',club:'♣ 梅花',diamond:'♦ 方块'};
const slots={weapon:'武器栏',armor:'防具栏',offhorse:'进攻坐骑栏',defhorse:'防御坐骑栏',treasure:'宝物栏'};
const damaging=new Set(['sha','juedou','nanman','wanjian','huogong','shandian']);
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const slotOf=(c,k)=>c.equipmentSlot?.(k)??k.slotOverride??cardInfo(k.kind)?.slot;
const equipped=(c,s,type)=>c.p(s).equip.some(k=>category(k)===type);
const fields=p=>[...p.equip,...p.judges];
const aliveSkill=(p,id)=>!p.disabledSkills?.includes(id)&&(heroes[p.hero]?.skills[id]||p.extraSkills?.includes(id));
function* adjust(c,s,n){const p=c.p(s),diff=n-p.hand.length;if(diff>0)c.draw(s,diff);else if(diff<0)discard(c,yield* many(c,s,p.hand,'调整手牌至'+n+'张',-diff,-diff),s);yield* c.flush();}
function* recast(c,s,cards){for(const k of cards){c.remove(k);c.discard(k);}const drawn=c.draw(s,cards.length);yield* c.flush();return drawn;}
function movable(c){
 const out=[];for(const from of c.alive())for(const k of fields(c.p(from))){const equip=c.p(from).equip.includes(k),slot=slotOf(c,k);const targets=c.alive().filter(to=>to!==from&&(equip?c.slotAvailable(to,slot)&&!c.p(to).equip.some(v=>slotOf(c,v)===slot):c.canReceiveDelay(to,k)&&!c.p(to).judges.some(v=>v.kind===k.kind)));
 if(targets.length)out.push({from,card:k,equip,targets});}return out;
}
function* xuzhi(c,s){
 const p=c.p(s),eligible=c.alive().filter(t=>c.p(t).hand.length&&!p.turnMarks.xuzhiTargets?.includes(t));
 const targets=yield* manySeats(c,s,eligible,'蓄志 · 选择两名有手牌的角色',2,2);if(targets.length!==2)return;
 c.voice(s,'linghuyuXuzhi');(p.turnMarks.xuzhiTargets??=[]).push(...targets);p.turnMarks.xuzhiUses=(p.turnMarks.xuzhiUses||0)+1;
 const [a,b]=targets,ka=yield* many(c,a,c.p(a).hand,'蓄志 · 暗选交换的任意张手牌',0),kb=yield* many(c,b,c.p(b).hand,'蓄志 · 暗选交换的任意张手牌',0);
 for(const k of [...ka,...kb])c.remove(k);c.gain(a,...kb);c.gain(b,...ka);yield* c.flush();
 if(ka.length===kb.length){c.draw(s,2);p.turnMarks.xuzhiBonus=(p.turnMarks.xuzhiBonus||0)+1;yield* c.flush();}
 else {const actor=ka.length>kb.length?a:b,k=virtual('sha'),opts={noLimit:true,ignoreRange:true};if(playable(c,actor,k,opts))yield* useCard(c,actor,k,opts);}
}
function* beiyu(c,s){
 c.p(s).turnMarks.simafuBeiyu=true;c.voice(s,'simafuBeiyu');if(c.p(s).hand.length<c.p(s).maxHp)c.draw(s,c.p(s).maxHp-c.p(s).hand.length);yield* c.flush();
 const available=suits.filter(suit=>c.p(s).hand.some(k=>face(c,s,k).suit===suit));if(!available.length)return;
 const suit=yield* c.choose(s,'备预 · 将一种花色的所有手牌置于牌堆底',available.map(value=>({value,label:suitNames[value]})));
 const cards=c.p(s).hand.filter(k=>face(c,s,k).suit===suit);const ordered=cards.length>1?yield* many(c,s,cards,'备预 · 按从上到下的顺序排列置底牌',cards.length,cards.length):cards;
 for(const k of ordered)c.remove(k);c.g.deck.unshift(...ordered.map(k=>c.printed(k)));yield* c.flush();
}
function* tongwei(c,s){
 c.p(s).turnMarks.xiahoumaoTongwei=true;c.voice(s,'xiahoumaoTongwei');const t=yield* seat(c,s,others(c,s),'统围 · 选择等待其下一张牌的角色');
 const ks=yield* many(c,s,own(c.p(s)),'统围 · 重铸两张牌',2,2),points=ks.map(k=>rank(face(c,s,k)));yield* recast(c,s,ks);
 (c.p(t).marks.tongweiPending??=[]).push({source:s,low:Math.min(...points),high:Math.max(...points)});
}
function* qimei(c,s){
 c.p(s).turnMarks.xuangongzhuQimei=true;c.voice(s,'xuangongzhuQimei');const t=yield* seat(c,s,others(c,s),'齐眉 · 选择一名其他角色');c.draw(s,2);c.draw(t,2);yield* c.flush();
 const a=yield* many(c,s,c.p(s).hand,'齐眉 · 展示至多三张手牌',0,3);show(c,s,a);const b=yield* many(c,t,c.p(t).hand,'齐眉 · 展示至多三张手牌',0,3);show(c,t,b);
 const cards=[...a,...b],n=new Set([...a.map(k=>face(c,s,k).suit),...b.map(k=>face(c,t,k).suit)].filter(Boolean)).size;
 if(n===1)for(const k of cards)if(c.p(s).alive&&c.isPlaced(k.id)&&playable(c,s,k))yield* useCard(c,s,k,{fromPile:[k]});
 if(n===2)for(const to of [s,t])if(c.p(to).alive){c.setLinked(to,false);if(c.p(to).flipped)yield* c.turnOver(to);yield* c.recover(to);}
 if(n===3){yield* recast(c,s,a);yield* recast(c,t,b);}
 if(n===4){c.draw(s,1);c.draw(t,1);yield* c.flush();}
}
function* zhuiji(c,s){
 const t=yield* seat(c,s,others(c,s),'追姬 · 可令一名角色随机使用各类未装备的装备牌',true);if(t==null)return;c.voice(s,'xuangongzhuZhuiji');
 while(c.p(t).alive){
  const eligible=[...c.g.deck,...c.g.discard].filter(k=>cardInfo(k.kind)?.type==='equip'&&c.canEquip(t,k)&&!c.p(t).equip.some(v=>slotOf(c,v)===slotOf(c,k))&&playable(c,t,k));if(!eligible.length)break;
  const k=eligible[c.random(eligible.length)];(c.p(t).marks.zhuijiEquipment??={})[k.id]=slotOf(c,k);yield* useCard(c,t,k,{fromPile:[k]});
 }
}
function* fazhu(c,s){
 const available=[...own(c.p(s)),...c.p(s).judges].filter(k=>!damaging.has(face(c,s,k).kind));const ks=yield* many(c,s,available,'筏铸 · 可重铸区域内任意张非伤害牌',0);if(!ks.length)return;
 c.voice(s,'xukunFazhu');let cards=yield* recast(c,s,ks);const targets=yield* manySeats(c,s,c.alive(),'筏铸 · 选择各获得一张牌的角色',cards.length);
 for(const t of targets){const remaining=cards.filter(k=>c.p(s).hand.some(v=>v.id===k.id));if(!remaining.length)break;const k=yield* pick(c,s,remaining,'筏铸 · 交给'+c.name(t)+'一张重铸获得的牌');if(t!==s)give(c,s,t,[k]);cards=cards.filter(v=>v.id!==k.id);yield* c.flush();}
 for(const t of c.order(c.g.turn).filter(t=>targets.includes(t))){
  if(!c.p(t).alive)continue;const possible=others(c,t).filter(to=>playable(c,t,virtual('sha'),{target:to,noLimit:true,ignoreRange:true}));if(!possible.length)continue;
  const target=yield* seat(c,t,possible,'筏铸 · 可选择一名角色使用无距离限制的杀',true);if(target==null)continue;
  const k=yield* respond(c,t,'sha','筏铸 · 使用一张杀',{forUse:true,target,source:s});if(k)yield* useProvidedSlash(c,t,target,k,{noLimit:true,ignoreRange:true});
 }
}
function* fujue(c,s){
 const p=c.p(s);p.turnMarks.peixiuFujue=true;c.voice(s,'peixiuFujue');const old=p.hand.length;let lost=old>5,gained=old<5;yield* adjust(c,s,5);
 const possible=movable(c);if(possible.length){
  const k=yield* pick(c,s,possible.map(e=>e.card),'复爵 · 移动场上一张牌');const item=possible.find(e=>e.card===k);const to=yield* seat(c,s,item.targets,'复爵 · 选择移入角色');
  c.remove(k,s);c.placeFieldCard(to,item.equip?'equip':'judges',k);lost||=item.from===s;gained||=to===s;yield* c.flush();
 }
 if(lost&&gained){p.turnMarks.fujueDistance=true;p.turnMarks.fujueNoResponse=true;}
}
function* zhitu(c,s,d){
 const type=cardInfo(d.card.kind)?.type;if(!(type==='basic'||(type==='trick'&&d.targets.length===1))||!d.targets.length)return;
 const eligible=c.alive().filter(t=>d.targets.includes(t)||c.canAddTarget(s,t,d.card,[]));const first=yield* seat(c,s,eligible,'制图 · 可重新选择等距的目标',true);if(first==null)return;
 c.voice(s,'peixiuZhitu');const distance=c.distance(s,first);const more=yield* manySeats(c,s,eligible.filter(t=>t!==first&&c.distance(s,t)===distance),'制图 · 可增加等距目标',eligible.length);
 d.targets=[first,...more];
}
function* zhenfeng(c,owner,s,card){
 const p=c.p(owner);if(perTurn(c,owner).zhenfeng)return;
 const answers=Array.from({length:c.p(s).hand.length+1},(_,n)=>({value:String(n),label:String(n)+'张'}));answers.push({value:'pass',label:'不发动'});
 const value=yield* c.choose(owner,'镇锋 · 猜测'+c.name(s)+'手中与此牌类别相同的牌数',answers);if(value==='pass')return;
 c.voice(owner,'feiyaoZhenfeng');perTurn(c,owner).zhenfeng=true;const answer=Number(value),actual=c.p(s).hand.filter(k=>category(face(c,s,k))===category(card)).length;
 if(answer===actual){p.marks.zhenfengStreak=(p.marks.zhenfengStreak||0)+1;c.draw(owner,Math.min(5,p.marks.zhenfengStreak));yield* c.flush();yield* slash(c,owner,s);}
 else {p.marks.zhenfengStreak=0;if(Math.abs(answer-actual)>1)yield* slash(c,s,owner);}
}
function* qingbei(c,s){
 c.voice(s,'chenshiQingbei');const selected=[];while(selected.length<4){const opts=suits.filter(k=>!selected.includes(k)).map(value=>({value,label:suitNames[value]}));opts.push({value:'done',label:'完成选择'});const value=yield* c.choose(s,'擎北 · 选择本轮不能使用的花色',opts);if(value==='done')break;selected.push(value);}c.p(s).marks.qingbeiSuits=selected;
}
function* gongqiao(c,s){
 const p=c.p(s),k=yield* pick(c,s,p.hand,'工巧 · 将一张手牌置入装备栏');if(!k)return;
 const available=Object.keys(slots).filter(slot=>c.slotAvailable(s,slot));const slot=yield* c.choose(s,'工巧 · 选择装备栏',available.map(value=>({value,label:slots[value]})));
 p.turnMarks.majunGongqiao=true;c.voice(s,'majunGongqiao');const old=p.equip.find(v=>slotOf(c,v)===slot);if(old){c.remove(old);c.discard(old);}c.remove(k);c.placeFieldCard(s,'equip',{...c.printed(k),slotOverride:slot});yield* c.flush();
}
export function activeSkills(c,s){
 const p=c.p(s),out=[];const add=(id,label,test=true)=>{if(ready(c,s,id)&&test)out.push(active(id,label));};
 if(c.has(s,'linghuyuXuzhi')&&(p.turnMarks.xuzhiUses||0)<1+(p.turnMarks.xuzhiBonus||0)&&c.alive().filter(t=>c.p(t).hand.length&&!p.turnMarks.xuzhiTargets?.includes(t)).length>=2)out.push(active('linghuyuXuzhi','蓄志'));
 add('simafuBeiyu','备预');add('xiahoumaoTongwei','统围',own(p).length>=2&&others(c,s).length);add('xuangongzhuQimei','齐眉',others(c,s).length);add('peixiuFujue','复爵');add('majunGongqiao','工巧',p.hand.length&&Object.keys(slots).some(slot=>c.slotAvailable(s,slot)));return out;
}
const actions={linghuyuXuzhi:xuzhi,simafuBeiyu:beiyu,xiahoumaoTongwei:tongwei,xuangongzhuQimei:qimei,peixiuFujue:fujue,majunGongqiao:gongqiao};
export function* useSkill(c,s,id){if(!actions[id])return false;yield* actions[id](c,s);return true;}
export function cardAllowed(c,s,k,mode){return !(mode==='use'&&c.has(s,'chenshiQingbei')&&c.p(s).marks.qingbeiSuits?.includes(k.suit));}
export function distanceBonus(c,s){return c.p(s).turnMarks.fujueDistance?-1:0;}
export function handLimitBonus(c,s){return c.has(s,'majunGongqiao')&&equipped(c,s,'equip')?3:0;}
export function publicState(game,p){return {marks:[...(p.marks.qingbeiSuits?.length?['擎北禁用 '+p.marks.qingbeiSuits.map(k=>suitNames[k][0]).join(' ')]:[]),...(p.marks.zhenfengStreak?['镇锋连中 '+p.marks.zhenfengStreak]:[]),...(p.turnMarks.fujueNoResponse?['复爵 · 下张牌不可响应']:[])]};}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s),card=d.card;
 if(event==='turnBeginning'&&c.g.annual2023Round!==c.g.round){c.g.annual2023Round=c.g.round;for(const owner of owners(c,'chenshiQingbei'))yield* qingbei(c,owner);}
 if(event==='enterPlayPhase')for(const key of ['xuzhiUses','xuzhiBonus','xuzhiTargets','simafuBeiyu','xiahoumaoTongwei','xuangongzhuQimei','peixiuFujue','majunGongqiao'])delete p.turnMarks[key];
 if(event==='preparePhase'&&c.has(s,'xukunFazhu'))yield* fazhu(c,s);
 if(event==='targetsSpecified'&&card){
  if(c.has(s,'peixiuZhitu'))yield* zhitu(c,s,d);
  for(const t of [...d.targets])if(t!==s&&c.has(t,'simafuDuchi')&&!perTurn(c,t).duchi&&(yield* ask(c,t,'督持 · 从牌堆底摸一张牌并展示全部手牌？'))){
   perTurn(c,t).duchi=true;c.voice(t,'simafuDuchi');c.draw(t,1,{fromBottom:true});yield* c.flush();show(c,t,c.p(t).hand);const colors=new Set(c.p(t).hand.map(k=>isRed(face(c,t,k))));if(colors.size===1)(d.ineffectiveTargets??=[]).push(t);
  }
 }
 if(event==='useCard'&&card){
  if(p.turnMarks.fujueNoResponse){delete p.turnMarks.fujueNoResponse;d.noResponse=true;card.fujuePreviousResponses=card.cannotRespondSeats;card.fujueNoResponse=true;card.cannotRespondSeats=c.alive();}
  if(c.has(s,'chenshiQingbei')&&d.fromHand&&card.suit)card.qingbeiDraw=(p.marks.qingbeiSuits||[]).length;
  if(c.has(s,'majunGongqiao')){
   if(equipped(c,s,'basic')&&category(card)==='basic'){card.majunBasicBonus=true;if(card.kind==='tao'||card.kind==='jiu')card.healBonus=(card.healBonus||0)+1;if(card.kind==='jiu')card.wineBonus=(card.wineBonus||0)+1;}
   const used=perTurn(c,s).majunTypes??=[];const type=category(card);if(!used.includes(type)){used.push(type);if(equipped(c,s,'trick')){c.voice(s,'majunGongqiao');c.draw(s,1);yield* c.flush();}}
  }
  if(c.g.turn===s&&p.hand.length<=p.hp)for(const owner of owners(c,'feiyaoZhenfeng'))if(owner!==s)yield* zhenfeng(c,owner,s,card);
 }
 if(event==='slashTarget'&&card?.majunBasicBonus)d.bonusDamage=(d.bonusDamage||0)+1;
 if(event==='cardFinished'&&card){
  if(card.qingbeiDraw&&p.alive){c.draw(s,card.qingbeiDraw);yield* c.flush();}delete card.qingbeiDraw;
  if(card.majunBasicBonus){delete card.majunBasicBonus;if(card.kind==='tao'||card.kind==='jiu')card.healBonus--;if(card.kind==='jiu')card.wineBonus--;}
  if(card.fujueNoResponse){card.cannotRespondSeats=card.fujuePreviousResponses;delete card.fujuePreviousResponses;delete card.fujueNoResponse;}
  if(p.marks.tongweiPending){const pending=p.marks.tongweiPending;delete p.marks.tongweiPending;for(const mark of pending){const owner=mark.source;if(!c.p(owner).alive||!p.alive||rank(card)<mark.low||rank(card)>mark.high)continue;
    const kinds=['sha','guohe'].filter(kind=>playable(c,owner,virtual(kind),{target:s,noLimit:true}));if(!kinds.length)continue;
    const kind=yield* c.choose(owner,'统围 · 视为对其使用一张牌',kinds.map(value=>({value,label:value==='sha'?'杀':'过河拆桥'})));yield* useCard(c,owner,virtual(kind),{target:s,noLimit:true});
  }}
 }
 if(event==='cardCountered'&&d.source!=null){
  const owner=d.source,q=c.p(owner),turn=perTurn(c,owner);
  if(turn.cuguoReplay?.card===d.card&&turn.cuguoReplay.target===d.target)turn.cuguoReplay.again=true;
  if(c.has(owner,'xiahoumaoCuguo')&&!turn.cuguo&&d.replay){turn.cuguo=true;c.voice(owner,'xiahoumaoCuguo');if(own(q).length){const k=yield* pick(c,owner,own(q),'蹙国 · 弃置一张牌');c.discard(k,owner);yield* c.flush();}
   const replay={card:d.card,target:d.target,again:false};turn.cuguoReplay=replay;try{yield* d.replay();}finally{delete turn.cuguoReplay;}if(replay.again&&q.alive)yield* c.loseHp(owner);
  }
 }
 if(event==='afterDealDamage'&&c.has(s,'sunliKangli')&&(yield* ask(c,s,'伉厉 · 摸两张牌，然后弃置这些牌？'))){c.voice(s,'sunliKangli');const ks=c.draw(s,2);yield* c.flush();discard(c,ks.filter(k=>own(p).some(v=>v.id===k.id)),s);yield* c.flush();}
 if(event==='afterDamage'&&c.has(s,'sunliKangli')&&(yield* ask(c,s,'伉厉 · 摸两张牌？'))){c.voice(s,'sunliKangli');c.draw(s,2);yield* c.flush();}
 if(event==='beforeDeathCleanup'&&aliveSkill(p,'xuangongzhuZhuiji'))yield* zhuiji(c,s);
 if(event==='lostEquipment'&&p.marks.zhuijiEquipment?.[card?.id]){const slot=p.marks.zhuijiEquipment[card.id];delete p.marks.zhuijiEquipment[card.id];p.disabledSlots??=[];if(!p.disabledSlots.includes(slot))p.disabledSlots.push(slot);}
 if(event==='equipmentPlaced'&&c.has(s,'majunJingyi')){
  const slot=d.slot||slotOf(c,card),used=perTurn(c,s).jingyiSlots??=[];if(!used.includes(slot)){used.push(slot);c.voice(s,'majunJingyi');c.draw(s,p.equip.length);yield* c.flush();const n=Math.min(2,own(p).length);if(n){discard(c,yield* many(c,s,own(p),'精益 · 弃置两张牌',n,n),s);yield* c.flush();}}
 }
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "linghuyuXuzhi": [
    "turnMarks.xuzhiUses",
    "turnMarks.xuzhiTargets",
    "turnMarks.xuzhiBonus"
  ],
  "simafuBeiyu": [],
  "simafuDuchi": [
    "marks.annualTurn.duchi"
  ],
  "xiahoumaoTongwei": [],
  "xiahoumaoCuguo": [
    "marks.annualTurn.cuguo"
  ],
  "sunliKangli": [],
  "xuangongzhuQimei": [],
  "xuangongzhuZhuiji": [],
  "xukunFazhu": [],
  "peixiuZhitu": [],
  "peixiuFujue": [
    "turnMarks.fujueDistance",
    "turnMarks.fujueNoResponse"
  ],
  "feiyaoZhenfeng": [
    "marks.zhenfengStreak",
    "marks.annualTurn.zhenfeng"
  ],
  "chenshiQingbei": [
    "marks.qingbeiSuits"
  ],
  "majunGongqiao": [
    "marks.annualTurn.majunTypes"
  ],
  "majunJingyi": [
    "marks.annualTurn.jingyiSlots"
  ]
};
