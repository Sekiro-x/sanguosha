import {cardInfo,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,smallest,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const black=k=>k?.suit==='spade'||k?.suit==='club'||k?.color==='black';
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
const slot=(c,k)=>c.equipmentSlot(k);
const wounded=c=>c.alive().filter(t=>c.p(t).hp<c.p(t).maxHp).length;
const discardable=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const fieldCards=(c)=>c.alive().flatMap(t=>[...c.p(t).equip,...c.p(t).judges].map(card=>({seat:t,card})));
function* adjust(c,s,n){const p=c.p(s),delta=n-p.hand.length;if(delta>0)c.draw(s,delta);else if(delta<0){const available=p.hand.filter(k=>c.canDiscard(s,s,k)),count=Math.min(-delta,available.length);discard(c,yield* many(c,s,available,'调整手牌至'+n+'张',count,count),s);}yield* c.flush();return delta;}
function* reset(c,s){c.setLinked(s,false);if(c.p(s).flipped)yield* c.turnOver(s);}
function* jianshu(c,s){
 const p=c.p(s),possible=others(c,s);const a=yield* seat(c,s,possible.filter(a=>possible.some(b=>a!==b&&c.p(b).hand.length&&c.canPindian(a,b))),'间书 · 选择获得黑色手牌并拼点的角色');
 const k=yield* pick(c,s,p.hand.filter(k=>black(face(c,s,k))),'间书 · 交给其一张黑色手牌');const b=yield* seat(c,s,possible.filter(b=>b!==a&&c.p(b).hand.length&&c.canPindian(a,b)),'间书 · 选择另一名拼点角色');
 p.turnMarks.spjiaxuJianshu=true;c.voice(s,'spjiaxuJianshu');give(c,s,a,[k]);yield* c.flush();const result=yield* c.pindian(a,b,'间书');const winner=result.fromRank>result.toRank?a:result.toRank>result.fromRank?b:null;
 for(const t of c.order(c.g.turn).filter(t=>[a,b].includes(t))){if(t===winner){const ks=discardable(c,t);if(ks.length)c.discard(ks[c.random(ks.length)],t);yield* c.flush();}else yield* c.loseHp(t);}
 if(!c.p(a).alive||!c.p(b).alive)delete p.turnMarks.spjiaxuJianshu;
}
function* yongdi(c,s){const t=yield* seat(c,s,c.alive().filter(t=>c.gender(t)==='male'),'拥嫡 · 选择一名男性角色'),p=c.p(t);c.voice(s,'spjiaxuYongdi');c.p(s).marks.yongdiUsed=true;const checks=[smallest(c,t,p=>p.maxHp),smallest(c,t,p=>p.hp),smallest(c,t,p=>p.hand.length)];if(checks[0])p.maxHp++;if(checks[1])yield* c.recover(t);if(checks[2])c.draw(t,Math.min(5,p.maxHp));yield* c.flush();}
function* xiaoguo(c,s,t){const k=yield* pick(c,s,c.p(s).hand.filter(k=>c.canDiscard(s,s,k)),'骁果 · 可弃置一张手牌令'+c.name(t)+'选择效果',true);if(!k)return;c.voice(s,'yuejinXiaoguo');c.discard(k,s);yield* c.flush();const ks=discardable(c,t).filter(k=>cardInfo(face(c,t,k).kind)?.type==='equip'),paid=yield* pick(c,t,ks,'骁果 · 可弃置一张装备牌，否则受到1点伤害',true);if(paid){c.discard(paid,t);c.draw(s,1);yield* c.flush();}else yield* damage(c,s,t);}
function roundState(c,s){const p=c.p(s);if(!p.marks.xianniang||p.marks.xianniang.round!==c.g.round)p.marks.xianniang={round:c.g.round,gained:0};return p.marks.xianniang;}
function wine(c,s,cards){const ids=c.p(s).marks.xianniangWine??=[];for(const k of cards)if(cardInfo(k.kind)?.type==='basic'&&!ids.includes(k.id))ids.push(k.id);}
function* xianniang(c,s,event){const state=roundState(c,s),possible=c.alive().filter(t=>t!==s&&c.p(t).hand.length>=c.p(s).hand.length&&own(c.p(t)).length);if(state[event]||!possible.length)return;const t=yield* seat(c,s,possible,'献酿 · 可获得手牌数不小于你的一名角色的至多两张牌',true);if(t==null)return;
 state[event]=true;c.voice(s,'houchengXianniang');const gained=[];for(let i=0;i<2&&own(c.p(t)).length;i++){if(i&&!(yield* ask(c,s,'献酿 · 再获得一张牌？')))break;const k=yield* zone(c,s,t,'献酿 · 获得一张牌',{gain:true});if(k){wine(c,s,[k]);give(c,t,s,[k],s);gained.push(k);yield* c.flush();}}
 state.gained+=gained.length;if(gained.length){const recipient=yield* seat(c,s,others(c,s).filter(v=>v!==t),'献酿 · 可将至多等量张牌交给另一名角色',true);if(recipient!=null){const ks=yield* many(c,s,own(c.p(s)),'献酿 · 选择交出的牌',0,gained.length);wine(c,recipient,ks);give(c,s,recipient,ks);yield* c.flush();}}
 if(state.gained>2&&c.p(s).alive)yield* c.loseHp(s);
}
function* shuhe(c,s){const p=c.p(s),k=yield* pick(c,s,p.hand,'数合 · 展示一张手牌');p.turnMarks.lvkuanglvxiangShuhe=true;p.marks.shuheTimes=(p.marks.shuheTimes||0)+1;c.voice(s,'lvkuanglvxiangShuhe');show(c,s,[k]);const matches=fieldCards(c).filter(e=>rank(face(c,e.seat,e.card))===rank(face(c,s,k))).map(e=>e.card);if(matches.length){for(const card of matches)c.remove(card,s);c.gain(s,...matches);}else{const t=yield* seat(c,s,others(c,s),'数合 · 未获得牌，将展示牌交给其他角色');if(t!=null)give(c,s,t,[k]);}yield* c.flush();}
function* yingyu(c,s){const possible=c.alive().filter(t=>c.p(t).hand.length);if(possible.length<2)return;const selected=yield* manySeats(c,s,possible,'媵予 · 可选择两名角色展示手牌',2);if(selected.length<2)return;c.voice(s,'yinfurenYingyu');const cards=[];for(const t of selected){const k=yield* zone(c,s,t,'媵予 · 展示一张手牌',{gain:true,equip:false});cards.push(k);show(c,t,[k]);}if(face(c,selected[0],cards[0]).suit===face(c,selected[1],cards[1]).suit)return;const to=yield* seat(c,s,selected,'媵予 · 选择获得另一张展示牌的角色'),index=selected.findIndex(t=>t!==to);give(c,selected[index],to,[cards[index]],s);yield* c.flush();}
function* yongbi(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s).filter(t=>c.gender(t)==='male'),'拥嬖 · 将所有手牌交给一名男性角色'),cards=[...p.hand],n=new Set(cards.map(k=>face(c,s,k).suit)).size;p.marks.yongbiUsed=true;c.voice(s,'yinfurenYongbi');if(n>=2)for(const who of [s,t])c.p(who).marks.yongbiLimit=(c.p(who).marks.yongbiLimit||0)+2;if(n>=3)for(const who of [s,t])c.p(who).marks.yongbiGuard=true;give(c,s,t,cards);yield* c.flush();}
function* huyuan(c,s){const ks=own(c.p(s)).filter(k=>cardInfo(k.kind)?.type==='equip'&&c.alive().some(t=>c.canEquip(t,k)));const k=yield* pick(c,s,ks,'护援 · 可将一张装备牌置入一名角色的装备区',true);if(!k)return;const t=yield* seat(c,s,c.alive().filter(t=>c.canEquip(t,k)),'护援 · 选择放入角色');c.voice(s,'caohongHuyuan');c.remove(k);const type=slot(c,k),old=c.p(t).equip.find(v=>slot(c,v)===type);if(old){c.remove(old);c.discard(old);}c.placeFieldCard(t,'equip',k);yield* c.flush();
 if(type==='weapon'){const target=yield* seat(c,s,c.alive().filter(v=>c.distance(t,v)===1&&field(c,s,v,{judge:true}).length),'护援 · 弃置其距离为1的一名角色区域内的一张牌');if(target!=null){const discardCard=yield* zone(c,s,target,'护援 · 选择弃置牌',{judge:true});if(discardCard)c.discard(discardCard,s);yield* c.flush();}}
 else if(type==='armor'){c.draw(t,1);yield* c.flush();}else if(type==='offhorse'||type==='defhorse')yield* c.recover(t);
}
function* haochong(c,s){const p=c.p(s),limit=Math.max(0,c.handLimit(s));if(p.hand.length===limit||!(yield* ask(c,s,'昊宠 · 将手牌调整至上限，并改变手牌上限？')))return;c.voice(s,'qinlangHaochong');if(p.hand.length<limit){c.draw(s,Math.min(5,limit-p.hand.length));p.marks.qinlangLimit=(p.marks.qinlangLimit||0)-1;}else{yield* adjust(c,s,limit);p.marks.qinlangLimit=(p.marks.qinlangLimit||0)+1;}yield* c.flush();}
function* jinjin(c,s,d){const p=c.p(s),state=perTurn(c,s);if((state.jinjin||0)>=2||!(yield* ask(c,s,'矜谨 · 将手牌上限调整至体力值，令伤害来源弃牌或自己摸牌？')))return;state.jinjin=(state.jinjin||0)+1;c.voice(s,'qinlangJinjin');const before=c.handLimit(s),x=Math.max(1,Math.abs(before-p.hp));p.marks.qinlangLimit=(p.marks.qinlangLimit||0)+p.hp-before;let paid=0;if(d.source!=null&&c.p(d.source).alive){const ks=yield* many(c,d.source,discardable(c,d.source),'矜谨 · 可弃置至多'+x+'张牌',0,x);paid=ks.length;discard(c,ks,d.source);yield* c.flush();}c.draw(s,x-paid);yield* c.flush();}
function* yijia(c,s,t){if(c.distance(s,t)>1)return;const possible=c.alive().filter(v=>v!==t).flatMap(from=>c.p(from).equip.filter(k=>c.canEquip(t,k)).map(card=>({from,card})));const k=yield* pick(c,s,possible.map(e=>e.card),'移驾 · 可将场上一张装备牌移至受伤角色的装备区',true);if(!k)return;c.voice(s,'dongzhaoYijia');const attacks=others(c,t).filter(v=>inRange(c,v,t));c.remove(k,s);const old=c.p(t).equip.find(v=>slot(c,v)===slot(c,k));if(old){c.remove(old);c.discard(old);}c.placeFieldCard(t,'equip',k);const escaped=attacks.some(v=>!inRange(c,v,t));yield* c.flush();if(escaped){c.draw(s,1);yield* c.flush();}}
function* dingji(c,s){const t=yield* seat(c,s,c.alive(),'定基 · 可令一名角色将手牌调整至五张',true);if(t==null)return;c.voice(s,'dongzhaoDingji');yield* adjust(c,t,5);show(c,t,c.p(t).hand);const cards=c.p(t).hand.map(k=>face(c,t,k));if(new Set(cards.map(k=>k.kind)).size!==cards.length)return;const choices=cards.filter(k=>['basic','trick'].includes(cardInfo(k.kind)?.type)&&playable(c,t,virtual(k.kind,[],k.nature)));const selected=yield* pick(c,t,choices,'定基 · 可视为使用其中一张基本牌或普通锦囊牌',true);if(selected)yield* useCard(c,t,virtual(selected.kind,[],selected.nature));}
function* lianzhou(c,s){c.voice(s,'caimaozhangyunLianzhou');c.setLinked(s,true);const chosen=yield* manySeats(c,s,others(c,s).filter(t=>c.p(t).hp===c.p(s).hp&&c.canLink(t)),'连舟 · 可横置任意名体力值相等的角色',c.alive().length);for(const t of chosen)c.setLinked(t,true);yield* c.flush();}
function* jinglan(c,s){const p=c.p(s);c.voice(s,'caimaozhangyunJinglan');if(p.hand.length>p.hp){const eligible=p.hand.filter(k=>c.canDiscard(s,s,k)),n=Math.min(4,eligible.length);discard(c,yield* many(c,s,eligible,'惊澜 · 弃置四张手牌',n,n),s);yield* c.flush();}else if(p.hand.length===p.hp){const k=yield* pick(c,s,discardable(c,s),'惊澜 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();yield* c.recover(s);}else{yield* damage(c,null,s,1,'fire');if(p.alive){c.draw(s,5);yield* c.flush();}}}
function* xiashu(c,s){const p=c.p(s);if(!p.hand.length)return;const t=yield* seat(c,s,others(c,s),'下书 · 可将所有手牌交给一名其他角色',true);if(t==null)return;c.voice(s,'kanzeXiashu');give(c,s,t,[...p.hand]);yield* c.flush();const shown=yield* many(c,t,c.p(t).hand,'下书 · 展示任意张手牌',0);show(c,t,shown);const which=yield* c.choose(s,'下书 · 选择获得的手牌',[{value:'shown',label:'获得展示的手牌'},{value:'hidden',label:'获得未展示的手牌'}]);const ks=c.p(t).hand.filter(k=>shown.includes(k)===(which==='shown'));give(c,t,s,ks,s);yield* c.flush();}
function* yingtu(c,s,from){if(perTurn(c,s).yingtu)return;const order=c.order(s),next=order[1],previous=order.at(-1);if(from!==next&&from!==previous||!own(c.p(from)).length)return;const to=from===previous?next:previous;if(to==null||!(yield* ask(c,s,'营图 · 获得邻位的一张牌，再交给另一邻位一张牌？')))return;perTurn(c,s).yingtu=true;c.voice(s,'chenguiYingtu');const k=yield* zone(c,s,from,'营图 · 获得一张牌',{gain:true});if(k)give(c,from,s,[k],s);yield* c.flush();const gift=yield* pick(c,s,own(c.p(s)),'营图 · 交给'+c.name(to)+'一张牌');if(!gift)return;give(c,s,to,[gift]);yield* c.flush();if(cardInfo(gift.kind)?.type==='equip'&&playable(c,to,gift))yield* useCard(c,to,gift);}
function largestCamp(c,s){const camp=t=>['主公','忠臣','lord','loyalist'].includes(c.p(t).role)?'loyal':['内奸','renegade'].includes(c.p(t).role)?'spy'+t:c.p(t).role;const counts={};for(const t of c.alive())counts[camp(t)]=(counts[camp(t)]||0)+1;return counts[camp(s)]===Math.max(...Object.values(counts));}
function* wangzu(c,s,d){if(d.source==null||d.source===s||perTurn(c,s).wangzu)return;const hand=c.p(s).hand.filter(k=>c.canDiscard(s,s,k));if(!hand.length||!(yield* ask(c,s,'望族 · 弃置一张手牌令此伤害-1？')))return;perTurn(c,s).wangzu=true;c.voice(s,'chendengWangzu');const k=largestCamp(c,s)?yield* pick(c,s,hand,'望族 · 选择弃置的手牌'):hand[c.random(hand.length)];c.discard(k,s);d.amount--;yield* c.flush();}
function* yingshuo(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>inRange(c,s,t)),'营说 · 选择攻击范围内的其他角色'),k=yield* pick(c,s,own(c.p(s)),'营说 · 交给其一张牌');c.p(s).turnMarks.chendengYingshuo=true;c.voice(s,'chendengYingshuo');give(c,s,t,[k]);yield* c.flush();const equipment=own(c.p(t)).filter(k=>cardInfo(face(c,t,k).kind)?.type==='equip');const opts=[{value:'damage',label:'受到1点伤害'}];if(equipment.length>=2)opts.push({value:'give',label:'交给其至少两张装备牌'});const choice=yield* c.choose(t,'营说 · 请选择',opts);if(choice==='damage')yield* damage(c,s,t);else{const ks=yield* many(c,t,equipment,'营说 · 交出至少两张装备牌',2);give(c,t,s,ks);yield* c.flush();}}
function* xieshou(c,s,t){if(perTurn(c,s).xieshou||c.distance(s,t)>2||!(yield* ask(c,s,'协守 · 手牌上限-1，帮助受伤角色？')))return;perTurn(c,s).xieshou=true;c.p(s).marks.chenjiaoLimit=(c.p(s).marks.chenjiaoLimit||0)-1;c.voice(s,'chenjiaoXieshou');const choice=yield* c.choose(t,'协守 · 选择效果',[{value:'heal',label:'回复1点体力'},{value:'reset',label:'复原武将牌并摸两张牌'}]);if(choice==='heal')yield* c.recover(t);else{yield* reset(c,t);c.draw(t,2);yield* c.flush();}}
function* qingyan(c,s){const p=c.p(s),state=perTurn(c,s);if((state.qingyan||0)>=2)return;if(p.hand.length<p.hp){if(!(yield* ask(c,s,'清严 · 将手牌摸至体力上限？')))return;state.qingyan=(state.qingyan||0)+1;c.voice(s,'chenjiaoQingyan');c.draw(s,Math.max(0,p.maxHp-p.hand.length));yield* c.flush();}else{const k=yield* pick(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'清严 · 可弃置一张手牌令手牌上限+1',true);if(!k)return;state.qingyan=(state.qingyan||0)+1;c.voice(s,'chenjiaoQingyan');c.discard(k,s);p.marks.chenjiaoLimit=(p.marks.chenjiaoLimit||0)+1;yield* c.flush();}}
function* zhangguan(c,s,t){if(!(yield* ask(c,s,'仗关 · 将手牌数调整至体力值？')))return;c.voice(s,'mamiaoZhangguan');const delta=yield* adjust(c,s,Math.max(0,c.p(s).hp));if(delta<=0){yield* c.recover(s);const k=yield* zone(c,s,t,'仗关 · 获得当前回合角色的一张牌',{gain:true});if(k)give(c,t,s,[k],s);yield* c.flush();}}
function* congfeng(c,to,d){if(c.g.congfengResolving)return;for(const from of [...new Set(d.origins||[d.from])].filter(v=>v!=null&&v!==to)){
 if(!c.p(from).alive||!own(c.p(from)).length||!(c.has(to,'mamiaoCongfeng')||c.has(from,'mamiaoCongfeng')))continue;if(!(yield* ask(c,to,'从风 · 随机获得失去牌的角色一张牌？')))continue;c.voice(c.has(to,'mamiaoCongfeng')?to:from,'mamiaoCongfeng');const ks=own(c.p(from)),k=ks[c.random(ks.length)];c.g.congfengResolving=true;try{give(c,from,to,[k],to);yield* c.flush();}finally{c.g.congfengResolving=false;}}
}
function* xizhen(c,s){const possible=others(c,s).filter(t=>['sha','juedou'].some(kind=>playable(c,s,virtual(kind),{target:t,noLimit:true,ignoreRange:true})));const t=yield* seat(c,s,possible,'袭阵 · 可选择一名其他角色',true);if(t==null)return;c.voice(s,'gaolanXizhen');const kinds=['sha','juedou'].filter(kind=>playable(c,s,virtual(kind),{target:t,noLimit:true,ignoreRange:true}));const kind=yield* c.choose(s,'袭阵 · 选择视为使用的牌',kinds.map(value=>({value,label:value==='sha'?'杀':'决斗'})));yield* useCard(c,s,virtual(kind),{target:t,noLimit:true,ignoreRange:true});if(c.p(s).alive)c.p(s).turnMarks.xizhenTarget=t;}
export function activeSkills(c,s){const p=c.p(s),out=[];if(ready(c,s,'spjiaxuJianshu')&&p.hand.some(k=>black(face(c,s,k)))&&others(c,s).some(a=>others(c,s).some(b=>a!==b&&c.p(b).hand.length&&c.canPindian(a,b))))out.push(active('spjiaxuJianshu','间书'));if(c.has(s,'spjiaxuYongdi')&&!p.marks.yongdiUsed&&c.alive().some(t=>c.gender(t)==='male'))out.push(active('spjiaxuYongdi','拥嫡'));if(ready(c,s,'lvkuanglvxiangShuhe')&&p.hand.length)out.push(active('lvkuanglvxiangShuhe','数合'));if(c.has(s,'yinfurenYongbi')&&!p.marks.yongbiUsed&&p.hand.length&&others(c,s).some(t=>c.gender(t)==='male'))out.push(active('yinfurenYongbi','拥嬖'));if(ready(c,s,'chendengYingshuo')&&own(p).length&&others(c,s).some(t=>inRange(c,s,t)))out.push(active('chendengYingshuo','营说'));return out;}
const actions={spjiaxuJianshu:jianshu,spjiaxuYongdi:yongdi,lvkuanglvxiangShuhe:shuhe,yinfurenYongbi:yongbi,chendengYingshuo:yingshuo};
export function* useSkill(c,s,id){if(!actions[id])return false;yield* actions[id](c,s);return true;}
export function grantsSkill(c,s,id){return id==='恂恂'&&c.has(s,'tangziXingzhao')&&wounded(c)>=1;}
export function cardTargetAllowed(c,from,to,k){if(c.has(to,'spjiaxuZhenlue')&&cardInfo(k?.kind)?.type==='delay')return false;if(c.has(from,'chenjiaoQizi')&&k?.kind==='tao'&&from!==to&&c.p(to).hp<=0&&c.distance(from,to)>2)return false;return true;}
export function effectiveCard(c,s,k,area){if(area==='hand'&&c.p(s).marks.xianniangWine?.includes(k.id)&&cardInfo(k.kind)?.type==='basic')return {...k,kind:'jiu',name:'酒',originalKind:k.originalKind||k.kind,originalNature:k.nature,nature:undefined};return k;}
export function cardAllowed(c,s,k){const materials=k.subcards||(k.id?[k]:[]);return k.kind==='jiu'||!materials.some(m=>c.p(s).marks.xianniangWine?.includes(m.id));}
export function handLimitBonus(c,s){const p=c.p(s);return (p.marks.yongbiLimit||0)+(p.marks.qinlangLimit||0)+(p.marks.chenjiaoLimit||0)-(p.turnMarks.hengjiangLimit||0);}
export function publicState(game,p){return {marks:[...(p.marks.yongdiUsed?['拥嫡已用']:[]),...(p.marks.yongbiUsed?['拥嬖已用']:[]),...(p.marks.yongbiGuard?['拥嬖 · 高额伤害-1']:[]),...(p.marks.xianniangWine?.length?['献酿酒 '+p.marks.xianniangWine.length]:[]),...(p.marks.qinlangLimit?['秦朗手牌上限修正 '+p.marks.qinlangLimit]:[]),...(p.marks.chenjiaoLimit?['陈矫手牌上限修正 '+p.marks.chenjiaoLimit]:[])]};}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s),card=d.card;
 if(event==='enterPlayPhase'){
  for(const key of ['spjiaxuJianshu','lvkuanglvxiangShuhe','chendengYingshuo'])delete p.turnMarks[key];
  if(c.has(s,'kanzeXiashu'))yield* xiashu(c,s);
  if(c.has(s,'gaolanXizhen'))yield* xizhen(c,s);
 }
 if(event==='afterPlayPhase')delete p.turnMarks.xizhenTarget;
 if(event==='turnStart'){
  for(const t of c.alive())if(c.p(t).marks.kuanshiSources)delete c.p(t).marks.kuanshiSources[s];
  for(const owner of owners(c,'mamiaoZhangguan'))yield* zhangguan(c,owner,s);
 }
 if(event==='preparePhase'){
  if(c.has(s,'yinfurenYingyu'))yield* yingyu(c,s);
  if(c.has(s,'dongzhaoDingji'))yield* dingji(c,s);
  if(c.has(s,'caimaozhangyunLianzhou'))yield* lianzhou(c,s);
 }
 if(event==='drawPhase'&&c.has(s,'lvkuanglvxiangLiehou')){c.voice(s,'lvkuanglvxiangLiehou');const n=Math.min(6,(p.marks.shuheTimes||0)+1);d.count+=n;p.turnMarks.liehouExtra=n;}
 if(event==='afterDrawPhase'&&p.turnMarks.liehouExtra){const n=p.turnMarks.liehouExtra;delete p.turnMarks.liehouExtra;const opts=[{value:'hp',label:'失去1点体力'}],available=discardable(c,s);if(available.length>=n)opts.unshift({value:'discard',label:'弃置'+n+'张牌'});const choice=yield* c.choose(s,'列侯 · 选择代价',opts);if(choice==='hp')yield* c.loseHp(s);else{discard(c,yield* many(c,s,available,'列侯 · 弃置牌',n,n),s);yield* c.flush();}}
 if(event==='beforePhase'&&['judge','discard'].includes(d.phase)&&c.has(s,'tangziXingzhao')&&wounded(c)>=3){c.voice(s,'tangziXingzhao');d.skip=true;}
 if(event==='useCard'&&card&&c.has(s,'spjiaxuZhenlue')&&cardInfo(card.kind)?.type==='trick'){card.spZhenlue=true;card.noWuxie=true;}
 if(event==='loseCards'&&p.marks.xianniangWine)p.marks.xianniangWine=p.marks.xianniangWine.filter(id=>p.hand.some(k=>k.id===id));
 if(event==='cardsDiscarded'&&d.source!=null&&d.source!==s&&c.has(s,'houchengXianniang'))yield* xianniang(c,s,'discard');
 if(['lostEquipment','equipmentPlaced'].includes(event)&&c.has(s,'tangziXingzhao')&&wounded(c)>=2){c.voice(s,'tangziXingzhao');c.draw(s,1);yield* c.flush();}
 if(event==='beforeDealDamage'&&c.has(s,'tangziXingzhao')&&(wounded(c)===0||wounded(c)>=4)){c.voice(s,'tangziXingzhao');d.amount++;}
 if(event==='beforeDamage'){
  if(p.marks.yongbiGuard&&d.amount>1)d.amount--;
  if(c.has(s,'chendengWangzu'))yield* wangzu(c,s,d);
 }
 if(event==='afterDamage'){
  if(c.has(s,'houchengXianniang'))yield* xianniang(c,s,'damage');
  if(c.has(s,'qinlangJinjin'))yield* jinjin(c,s,d);
  if(c.has(s,'zangbaHengjiang')&&c.g.turn!=null)for(let n=0;n<d.amount&&p.alive;n++)if(yield* ask(c,s,'横江 · 当前回合角色手牌上限-1，并在回合结束时摸牌？')){c.voice(s,'zangbaHengjiang');const current=c.p(c.g.turn);current.turnMarks.hengjiangLimit=(current.turnMarks.hengjiangLimit||0)+1;perTurn(c,s).hengjiang=(perTurn(c,s).hengjiang||0)+1;}
  for(const owner of owners(c,'dongzhaoYijia'))yield* yijia(c,owner,s);
  for(const owner of owners(c,'chenjiaoXieshou'))yield* xieshou(c,owner,s);
  const marks=perTurn(c,s),before=marks.kuanshiDamage||0;marks.kuanshiDamage=before+d.amount;
  if(before<2&&marks.kuanshiDamage>=2)for(const owner of Object.keys(p.marks.kuanshiSources||{}).map(Number))if(c.p(owner)?.alive){c.voice(owner,'kanzeKuanshi');yield* c.recover(s);}
 }
 if(event==='afterDealDamage'){
  if(c.has(s,'qinlangJinjin'))yield* jinjin(c,s,d);
  if(c.has(s,'caimaozhangyunJinglan'))yield* jinglan(c,s);
 }
 if(event==='afterGainCards'){
  yield* congfeng(c,s,d);
  if(!d.drawPhase)for(const owner of owners(c,'chenguiYingtu'))if(owner!==s)yield* yingtu(c,owner,s);
 }
 if(event==='targetsSpecified'&&card){
  for(const t of [...d.targets]){
   if(t!==s&&black(card)&&c.has(t,'chenjiaoQingyan'))yield* qingyan(c,t);
   if(card.kind==='sha'&&!perTurn(c,t).fuyuanWasRed)for(const owner of owners(c,'chendengFuyuan'))if(yield* ask(c,owner,'扶援 · 令此前未成为红色牌目标的'+c.name(t)+'摸一张牌？')){c.voice(owner,'chendengFuyuan');c.draw(t,1);yield* c.flush();}
  }
  if(isRed(card))for(const t of d.targets)perTurn(c,t).fuyuanWasRed=true;
 }
 if(event==='cardRespondedTo'&&c.g.turn===s&&c.g.inPlay&&p.turnMarks.xizhenTarget!=null){const t=p.turnMarks.xizhenTarget;if(c.p(t).alive){c.voice(s,'gaolanXizhen');yield* c.recover(t);if(p.alive){c.draw(s,c.p(t).hp<c.p(t).maxHp?1:2);yield* c.flush();}}}
 if(event==='cardFinished'){
  if(card?.spZhenlue){delete card.spZhenlue;delete card.noWuxie;}
  if(c.has(s,'qinlangHaochong'))yield* haochong(c,s);
  if(cardInfo(card?.kind)?.type==='equip'&&c.alive().every(t=>p.equip.length>=c.p(t).equip.length))for(const owner of owners(c,'chenguiCongshi')){c.voice(owner,'chenguiCongshi');c.draw(owner,1);yield* c.flush();}
 }
 if(event==='afterDiscardPhase'&&d.discarded)perTurn(c,s).hengjiangDiscarded=true;
 if(event==='endPhase'){
  for(const owner of owners(c,'yuejinXiaoguo'))if(owner!==s)yield* xiaoguo(c,owner,s);
  if(c.has(s,'yinfurenYingyu')&&p.marks.yongbiUsed)yield* yingyu(c,s);
  if(c.has(s,'caohongHuyuan'))yield* huyuan(c,s);
  if(c.has(s,'kanzeKuanshi')){const t=yield* seat(c,s,c.alive(),'宽释 · 可保护一名角色直到下个回合开始',true);if(t!=null){c.voice(s,'kanzeKuanshi');(c.p(t).marks.kuanshiSources??={})[s]=true;}}
 }
 if(event==='turnEnd')for(const owner of owners(c,'zangbaHengjiang')){const n=perTurn(c,owner).hengjiang||0;if(n){c.draw(owner,perTurn(c,s).hengjiangDiscarded?n:n*n);yield* c.flush();}}
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "spjiaxuZhenlue": [],
  "spjiaxuJianshu": [],
  "spjiaxuYongdi": [
    "marks.yongdiUsed"
  ],
  "yuejinXiaoguo": [],
  "houchengXianniang": [
    "marks.xianniang",
    "marks.xianniangWine"
  ],
  "lvkuanglvxiangShuhe": [
    "marks.shuheTimes"
  ],
  "lvkuanglvxiangLiehou": [
    "turnMarks.liehouExtra"
  ],
  "tangziXingzhao": [],
  "yinfurenYingyu": [],
  "yinfurenYongbi": [
    "marks.yongbiUsed"
  ],
  "caohongHuyuan": [],
  "qinlangHaochong": [
    "marks.qinlangLimit"
  ],
  "qinlangJinjin": [
    "marks.annualTurn.jinjin"
  ],
  "zangbaHengjiang": [
    "marks.annualTurn.hengjiang"
  ],
  "dongzhaoYijia": [],
  "dongzhaoDingji": [],
  "caimaozhangyunLianzhou": [],
  "caimaozhangyunJinglan": [],
  "kanzeXiashu": [],
  "kanzeKuanshi": [],
  "chenguiYingtu": [
    "marks.annualTurn.yingtu"
  ],
  "chenguiCongshi": [],
  "chendengWangzu": [
    "marks.annualTurn.wangzu"
  ],
  "chendengYingshuo": [],
  "chendengFuyuan": [],
  "chenjiaoXieshou": [
    "marks.annualTurn.xieshou",
    "marks.chenjiaoLimit"
  ],
  "chenjiaoQingyan": [
    "marks.annualTurn.qingyan"
  ],
  "chenjiaoQizi": [],
  "mamiaoZhangguan": [],
  "mamiaoCongfeng": [],
  "gaolanXizhen": [
    "turnMarks.xizhenTarget"
  ]
};
