import {cardInfo,cardNames,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const suits=['spade','heart','club','diamond'];
const slots={weapon:'武器栏',armor:'防具栏',defhorse:'防御坐骑栏',offhorse:'进攻坐骑栏',treasure:'宝物栏'};
const black=k=>k?.color==='black'||['spade','club'].includes(k?.suit);
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
const harmful=k=>['sha','juedou','huogong','nanman','wanjian','shandian'].includes(k.kind);
const trick=k=>cardInfo(k.kind)?.type==='trick';
function round(c,s,key){const p=c.p(s);if(!p.marks[key]||p.marks[key].round!==c.g.round)p.marks[key]={round:c.g.round,used:[]};return p.marks[key];}
function* yachai(c,s,source){if(source==null||!c.p(source).alive||!(yield* ask(c,s,'崖柴 · 令伤害来源选择弃牌、停用手牌或交出同花色牌？')))return;c.voice(s,'heyanYachai');const p=c.p(source),count=Math.max(1,Math.ceil(p.hand.length/2)),opts=[{value:'ban',label:'本回合不能使用手牌，令何晏摸两张'}];if(p.hand.filter(k=>c.canDiscard(source,source,k)).length>=count)opts.unshift({value:'discard',label:'弃置'+count+'张手牌'});if(p.hand.length)opts.push({value:'give',label:'展示所有手牌并交出一种花色'});const value=yield* c.choose(source,'崖柴 · 选择一项',opts);if(value==='discard'){discard(c,yield* many(c,source,p.hand.filter(k=>c.canDiscard(source,source,k)),'崖柴 · 弃置一半手牌',count,count),source);yield* c.flush();}else if(value==='ban'){perTurn(c,source).yachaiHandBan=true;c.draw(s,2);yield* c.flush();}else{show(c,source,p.hand);yield* c.flush();const names=[...new Set(p.hand.map(k=>face(c,source,k).suit))],suit=yield* c.choose(source,'崖柴 · 选择交出的花色',names.map(value=>({value,label:{spade:'黑桃',heart:'红桃',club:'梅花',diamond:'方块'}[value]||'无花色'})));give(c,source,s,p.hand.filter(k=>face(c,source,k).suit===suit));yield* c.flush();}}
function* qingtan(c,s){c.p(s).turnMarks.heyanQingtan=true;c.voice(s,'heyanQingtan');const selected=[];for(const t of c.order(s))if(c.p(t).hand.length){const k=yield* pick(c,t,c.p(t).hand,'清谈 · 选择同时展示的一张手牌');selected.push({seat:t,card:k,suit:face(c,t,k).suit});}for(const {seat:t,card:k} of selected)show(c,t,[k]);yield* c.flush();const available=selected.filter(e=>c.p(e.seat).hand.some(k=>k.id===e.card.id)),names=[...new Set(available.map(e=>e.suit))];if(!names.length)return;const suit=yield* c.choose(s,'清谈 · 可获得一种花色的牌',[...names.map(value=>({value,label:{spade:'黑桃',heart:'红桃',club:'梅花',diamond:'方块'}[value]||'无花色'})),{value:'pass',label:'全部弃置'}]);for(const entry of available)if(entry.suit===suit){give(c,entry.seat,s,[entry.card],s);c.draw(entry.seat,1);}else c.discard(entry.card,entry.seat);yield* c.flush();}
function fupingCost(c,s){return own(c.p(s)).filter(k=>category(face(c,s,k))!=='basic');}
function* fupingRecord(c,s,kind){const p=c.p(s),available=Object.keys(slots).filter(slot=>c.slotAvailable(s,slot));if(!available.length||p.marks.fupingNames?.includes(kind))return;const slot=yield* c.choose(s,'浮萍 · 可废除装备栏并记录'+cardNames[kind],[...available.map(value=>({value,label:slots[value]})),{value:'pass',label:'不发动'}]);if(slot==='pass')return;c.voice(s,'xiahoulingnvFuping');(p.disabledSlots??=[]).push(slot);(p.marks.fupingEver??=[]).push(slot);(p.marks.fupingNames??=[]).push(kind);for(const k of [...p.equip].filter(k=>c.equipmentSlot(k)===slot))c.discard(k,s);yield* c.flush();}
function* fuping(c,s,kind,response=false){const material=yield* pick(c,s,fupingCost(c,s),'浮萍 · 选择一张非基本牌'),k=virtual(kind,[material]);const confirm=function*(){(perTurn(c,s).fupingUsed??=[]).push(kind);c.voice(s,'xiahoulingnvFuping');c.remove(material);return true;};if(response){yield* confirm();return k;}yield* useCard(c,s,k,{cancellable:true,confirmUse:confirm});}
function* weilie(c,s){const k=yield* pick(c,s,costs(c,s),'炜烈 · 弃置一张牌'),t=yield* seat(c,s,c.alive(),'炜烈 · 选择回复体力的角色');c.p(s).marks.weilieUses=(c.p(s).marks.weilieUses||0)+1;c.voice(s,'xiahoulingnvWeilie');c.discard(k,s);yield* c.flush();yield* c.recover(t);if(c.p(t).hp<c.p(t).maxHp){c.draw(t,1);yield* c.flush();}}
function* boxuan(c,s,card){if(!(yield* ask(c,s,'博玄 · 展示牌堆底三张牌并按匹配项获得效果？')))return;c.voice(s,'xiahouxuanBoxuan');const cards=Array.from({length:3},()=>c.takeTop(true));c.g.deck.unshift(...cards);show(c,s,cards);yield* c.flush();if(cards.some(k=>(cardNames[k.kind]||'').length===(cardNames[card.kind]||'').length)){c.draw(s,1);yield* c.flush();}if(cards.some(k=>k.suit===card.suit)){const t=yield* seat(c,s,others(c,s).filter(t=>field(c,s,t).length),'博玄 · 可弃置其他角色一张牌',true);if(t!=null){const k=yield* zone(c,s,t,'博玄 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();}}if(cards.some(k=>category(k)===category(card))){const pool=cards.filter(k=>c.g.deck.some(v=>v.id===k.id)&&playable(c,s,k)),k=yield* pick(c,s,pool,'博玄 · 可使用一张展示牌',true);if(k)yield* useCard(c,s,k,{fromPile:[k],cancellable:true});}}
function* yizheng(c,s){if(!c.p(s).hand.length||!(yield* ask(c,s,'议政 · 与至多体力上限名角色各展示一张手牌？')))return;c.voice(s,'xiahouxuanYizheng');const targets=yield* manySeats(c,s,others(c,s).filter(t=>c.p(t).hand.length),'议政 · 选择共同展示牌的角色',c.p(s).maxHp),records=[];for(const t of [s,...targets]){const k=yield* pick(c,t,c.p(t).hand,'议政 · 选择展示的手牌');records.push({seat:t,card:k,type:category(face(c,t,k))});}for(const e of records)show(c,e.seat,[e.card]);yield* c.flush();if(new Set(records.map(e=>e.type)).size===1){const t=yield* seat(c,s,c.alive(),'议政 · 可将展示的牌交给一名角色',true);if(t!=null)for(const e of records)if(c.p(e.seat).hand.some(k=>k.id===e.card.id))give(c,e.seat,t,[e.card],s);}else for(const e of records)if(c.p(e.seat).hand.some(k=>k.id===e.card.id))c.discard(e.card,e.seat);yield* c.flush();}
function* guilin(c,s){const p=c.p(s);p.marks.guilinUsed=true;c.voice(s,'xiahouxuanGuilin');yield* c.recover(s,p.maxHp-p.hp);(p.disabledSkills??=[]).push('xiahouxuanYizheng');p.marks.boxuanChanged=true;}
function* lirang(c,s,cards){let left=cards.filter(k=>c.g.discard.some(v=>v.id===k.id));while(left.length){const t=yield* seat(c,s,others(c,s),'礼让 · 可将弃牌交给其他角色',true);if(t==null)break;const chosen=yield* many(c,s,left,'礼让 · 选择交出的弃牌',1);c.voice(s,'kongrongLirang');for(const k of chosen)c.remove(k);c.gain(t,...chosen);left=left.filter(k=>!chosen.includes(k));yield* c.flush();}}
function* youxu(c,s,current){if(c.p(current).hand.length<=c.p(current).hp)return;const options=c.alive().filter(t=>t!==current);if(!options.length||!(yield* ask(c,s,'忧恤 · 展示当前角色一张手牌并交给另一名角色？')))return;c.voice(s,'sunruYouxu');const k=yield* zone(c,s,current,'忧恤 · 选择展示的手牌',{equip:false,gain:true}),to=yield* seat(c,s,options,'忧恤 · 选择获得此牌的角色');show(c,current,[k]);give(c,current,to,[k],s);yield* c.flush();if(c.alive().every(t=>c.p(to).hp<=c.p(t).hp))yield* c.recover(to);}
function* meibu(c,s,current){if(!inRange(c,current,s)||!costs(c,s).length)return;const k=yield* pick(c,s,costs(c,s),'魅步 · 可弃置一张牌令当前角色获得止息',true);if(!k)return;c.voice(s,'sunluyuMeibu');const suit=face(c,s,k).suit;c.discard(k,s);(c.p(current).turnMarks.meibuSources??=[]).push({owner:s,suit});yield* c.flush();}
function* mumu(c,s){const options=[];for(const t of others(c,s))for(const k of c.p(t).equip){options.push({value:'gain:'+t+':'+k.id,label:'获得 '+c.name(t)+'的'+c.label(k)});if(c.canDiscard(s,t,k))options.push({value:'discard:'+t+':'+k.id,label:'弃置 '+c.name(t)+'的'+c.label(k)});}if(!options.length)return;const answer=yield* c.choose(s,'穆穆 · 可弃置或获得其他角色装备',[...options,{value:'pass',label:'不发动'}]);if(answer==='pass')return;const [mode,raw,id]=answer.split(':'),t=Number(raw),k=c.p(t).equip.find(k=>k.id===id);c.voice(s,'sunluyuMumu');c.p(s).turnMarks.mumuSha=mode==='discard'?1:-1;if(mode==='discard')c.discard(k,s);else give(c,t,s,[k],s);yield* c.flush();}
function* caisi(c,s){const state=perTurn(c,s);if(state.caisiDisabled||!(yield* ask(c,s,'才思 · 随机获得非基本牌？')))return;state.caisiUses=(state.caisiUses||0)+1;const n=2**(state.caisiUses-1),pool=(c.g.turn===s?c.g.deck:c.g.discard).filter(k=>category(k)!=='basic'),cards=[];while(cards.length<n&&pool.length)cards.push(pool.splice(c.random(pool.length),1)[0]);c.voice(s,'pangshanminCaisi');for(const k of cards)c.remove(k);c.gain(s,...cards);if(state.caisiUses>c.p(s).maxHp)state.caisiDisabled=true;yield* c.flush();}
function* yuanyu(c,s){const p=c.p(s);p.turnMarks.zhangyaoYuanyu=true;c.voice(s,'zhangyaoYuanyu');c.draw(s,1);yield* c.flush();const k=yield* pick(c,s,p.hand,'怨语 · 将一张手牌置为怨');c.toPile(s,'yuan',[k],s);yield* c.flush();const t=yield* seat(c,s,others(c,s),'怨语 · 选择获得标记的其他角色');(c.p(t).marks.yuanyuSources??=[]).push(s);}
function* yuanAdd(c,owner,source,count=1){for(let i=0;i<count&&c.p(source).alive&&c.p(source).hand.length;i++){const k=yield* pick(c,source,c.p(source).hand,'怨语 · 将一张手牌置入'+c.name(owner)+'的怨');c.toPile(owner,'yuan',[k],source);yield* c.flush();}}
function* xiyan(c,s){const p=c.p(s),pile=[...(p.piles?.yuan||[])];if(new Set(pile.map(k=>k.suit).filter(Boolean)).size<4||!(yield* ask(c,s,'夕颜 · 移去怨语标记并获得所有怨？')))return;c.voice(s,'zhangyaoXiyan');for(const t of c.alive())delete c.p(t).marks.yuanyuSources;for(const k of [...pile])c.remove(k);c.gain(s,...pile);yield* c.flush();if(c.g.turn===s){delete p.turnMarks.zhangyaoYuanyu;p.turnMarks.xiyanHand=(p.turnMarks.xiyanHand||0)+4;p.turnMarks.xiyanUnlimited=true;}else if(c.p(c.g.turn)?.alive&&(yield* ask(c,s,'夕颜 · 令当前角色本回合手牌上限-4且不能使用基本牌？'))){c.p(c.g.turn).turnMarks.xiyanHand=(c.p(c.g.turn).turnMarks.xiyanHand||0)-4;c.p(c.g.turn).turnMarks.xiyanNoBasic=true;}}
function* shezang(c,s){const state=round(c,s,'shezangRound');if(state.used.length||!(yield* ask(c,s,'奢葬 · 从牌堆底依次获得每种花色各一张牌？')))return;state.used.push(true);c.voice(s,'zhangxuanShezang');const seen=new Set(),cards=[];for(const k of c.g.deck)if(k.suit&&!seen.has(k.suit)){seen.add(k.suit);cards.push(k);}for(const k of cards)c.remove(k);c.gain(s,...cards);yield* c.flush();}
function* chenjian(c,s){if(!(yield* ask(c,s,'陈见 · 亮出牌堆顶的牌并选择赠牌或使用？')))return;const p=c.p(s),cards=Array.from({length:p.marks.chenjianCount||3},()=>c.takeTop()),used=[];c.voice(s,'tengyinChenjian');show(c,s,cards);yield* c.flush();while(used.length<2&&p.alive){const options=[];if(!used.includes('give')&&costs(c,s).length)options.push({value:'give',label:'弃一张牌并赠送同花色展示牌'});if(!used.includes('use')&&cards.some(k=>!c.isPlaced(k.id)&&playable(c,s,k)))options.push({value:'use',label:'使用一张展示牌'});if(!options.length)break;const value=yield* c.choose(s,'陈见 · 可执行尚未执行的一项',[...options,{value:'done',label:'结束'}]);if(value==='done')break;if(value==='give'){const material=yield* pick(c,s,costs(c,s),'陈见 · 弃置一张牌'),suit=face(c,s,material).suit;c.discard(material,s);yield* c.flush();const target=yield* seat(c,s,c.alive(),'陈见 · 选择获得同花色展示牌的角色'),given=cards.filter(k=>k.suit===suit&&!c.isPlaced(k.id));c.gain(target,...given);yield* c.flush();used.push('give');}else{const k=yield* pick(c,s,cards.filter(k=>!c.isPlaced(k.id)&&playable(c,s,k)),'陈见 · 选择使用的展示牌');let committed=false;yield* useCard(c,s,k,{fromPile:[k],cancellable:true,confirmUse:function*(){committed=true;return true;}});if(committed)used.push('use');else break;}}for(const k of cards)if(!c.isPlaced(k.id))c.discard(k);yield* c.flush();if(used.length===2){p.marks.chenjianCount=Math.min(5,(p.marks.chenjianCount||3)+1);const hand=[...p.hand];for(const k of hand)c.discard(k,s);c.draw(s,hand.length);yield* c.flush();}}
function* huguan(c,s,current,id){const suit=yield* c.choose(s,'护关 · 可声明不计入其本回合手牌上限的花色',[...suits.map(value=>({value,label:{spade:'黑桃',heart:'红桃',club:'梅花',diamond:'方块'}[value]})),{value:'pass',label:'不发动'}]);if(suit==='pass')return;c.voice(s,id);perTurn(c,s).huguanUsed=true;(c.p(current).turnMarks.huguanSuits??=[]).push(suit);}
function* mingluan(c,s,current){if(!c.g.caiziRecovered||c.g.caiziRecovered!==c.g.turnSerial||!(yield* ask(c,s,'鸣鸾 · 弃置任意张牌后按其手牌数摸牌（至多摸至五张）？')))return;c.voice(s,'wangyueMingluan');const cards=yield* many(c,s,costs(c,s),'鸣鸾 · 可弃置任意张牌',0);discard(c,cards,s);yield* c.flush();c.draw(s,Math.max(0,Math.min(c.p(current).hand.length,5-c.p(s).hand.length)));yield* c.flush();}
function* yaopei(c,s,current,cards){if(!perTurn(c,s).huguanUsed)return;const omitted=new Set(cards.map(k=>k.suit)),pool=costs(c,s).filter(k=>!omitted.has(face(c,s,k).suit));const k=yield* pick(c,s,pool,'摇佩 · 可弃置一张其弃牌阶段未弃置花色的牌',true);if(!k)return;c.voice(s,'wangtaoYaopei');c.discard(k,s);yield* c.flush();const t=yield* seat(c,s,[s,current],'摇佩 · 选择回复体力的角色（另一人摸两张）');yield* c.recover(t);c.draw(t===s?current:s,2);yield* c.flush();}
function* lianzhu(c,s){const p=c.p(s),k=yield* pick(c,s,own(p),'连诛 · 选择展示并交出的牌'),t=yield* seat(c,s,others(c,s),'连诛 · 选择获得牌的角色'),red=isRed(face(c,s,k));p.turnMarks.dongbaiLianzhu=true;c.voice(s,'dongbaiLianzhu');show(c,s,[k]);give(c,s,t,[k]);yield* c.flush();if(red)c.draw(s,1);else{const pool=costs(c,t);let cards=[];if(pool.length>=2)cards=yield* many(c,t,pool,'连诛 · 可弃置两张牌，否则令其摸两张',0,2);if(cards.length===2)discard(c,cards,t);else c.draw(s,2);}yield* c.flush();}
function liangxiuTypes(c,s){const types=[...new Set(costs(c,s).map(k=>category(face(c,s,k))))];return ['basic','trick','equip'].filter(type=>!c.p(s).turnMarks.liangxiuTypes?.includes(type)&&types.filter(t=>t!==type).length===2);}
function* liangxiu(c,s){const p=c.p(s),type=yield* c.choose(s,'良秀 · 选择本阶段未分配过的类别',liangxiuTypes(c,s).map(value=>({value,label:{basic:'基本牌',trick:'锦囊牌',equip:'装备牌'}[value]}))),first=yield* pick(c,s,costs(c,s).filter(k=>category(face(c,s,k))!==type),'良秀 · 选择第一张弃牌'),second=yield* pick(c,s,costs(c,s).filter(k=>category(face(c,s,k))!==type&&category(face(c,s,k))!==category(face(c,s,first))),'良秀 · 选择另一类别弃牌');(p.turnMarks.liangxiuTypes??=[]).push(type);c.voice(s,'kuaiqiLiangxiu');discard(c,[first,second],s);yield* c.flush();const pool=c.g.deck.filter(k=>category(k)===type),cards=[];while(cards.length<2&&pool.length){const k=pool.splice(c.random(pool.length),1)[0];c.remove(k);cards.push(k);}for(const k of cards){yield* many(c,s,[k],'良秀 · 观看待分配的牌',0,0);const t=yield* seat(c,s,c.alive(),'良秀 · 选择获得此牌的角色');c.gain(t,k);yield* c.flush();}}
function* xunjie(c,s){if(!perTurn(c,s).xunjieGained)return;const state=round(c,s,'xunjieRound'),options=[];if(!state.used.includes('hand'))options.push({value:'hand',label:'令一名角色手牌数调整至体力值'});if(!state.used.includes('hp'))options.push({value:'hp',label:'令一名角色体力值调整至手牌数'});if(!options.length)return;const mode=yield* c.choose(s,'殉节 · 可选择本轮未使用的一项',[...options,{value:'pass',label:'不发动'}]);if(mode==='pass')return;const t=yield* seat(c,s,c.alive(),'殉节 · 选择调整的角色'),p=c.p(t);state.used.push(mode);c.voice(s,'kuaiqiXunjie');if(mode==='hand'){const n=Math.max(0,p.hp-p.hand.length);if(n)c.draw(t,n);else{const pool=p.hand.filter(k=>c.canDiscard(t,t,k)),count=Math.min(pool.length,p.hand.length-Math.max(0,p.hp));discard(c,yield* many(c,t,pool,'殉节 · 弃置多余手牌',count,count),t);}yield* c.flush();}else if(p.hp>p.hand.length)yield* c.loseHp(t,p.hp-p.hand.length);else yield* c.recover(t,p.hand.length-p.hp);}
const selfDefault=k=>['tao','jiu','wuzhong'].includes(k.kind)||cardInfo(k.kind)?.type==='equip';
const jinhuiEligible=k=>!harmful(k)&&!['shan','wuxie','tiesuo','taoyuan','wugu'].includes(k.kind);
function jinhuiOpts(c,s,t,k){return {fromPile:[k],noLimit:true,ignoreRange:true,target:selfDefault(k)?s:t,healTarget:k.kind==='tao'?s:undefined};}
function* jinhui(c,s){const p=c.p(s);p.turnMarks.zhaoyanJinhui=true;c.voice(s,'zhaoyanJinhui');let pool=c.g.deck.filter(jinhuiEligible),cards=[];while(cards.length<3&&pool.length){const k=pool[c.random(pool.length)];cards.push(k);c.remove(k);pool=pool.filter(v=>v.kind!==k.kind);}show(c,s,cards);yield* c.flush();const t=yield* seat(c,s,others(c,s),'锦绘 · 选择先使用一张牌的其他角色'),options=cards.filter(k=>!c.isPlaced(k.id)&&playable(c,t,k,jinhuiOpts(c,t,s,k)));if(options.length){const k=yield* pick(c,t,options,'锦绘 · 选择使用的一张牌');yield* useCard(c,t,k,jinhuiOpts(c,t,s,k));}while(p.alive){const left=cards.filter(k=>!c.isPlaced(k.id)&&playable(c,s,k,jinhuiOpts(c,s,t,k))),k=yield* pick(c,s,left,'锦绘 · 可继续使用剩余展示牌',true);if(!k)break;yield* useCard(c,s,k,jinhuiOpts(c,s,t,k));}for(const k of cards)if(!c.isPlaced(k.id))c.discard(k);yield* c.flush();}
export const extraSkillTexts={sunluyuZhixi:'止息：锁定技，当你于出牌阶段使用【杀】或普通锦囊牌时，弃置一张手牌。'};
export function activeSkills(c,s){const p=c.p(s),out=[];if(ready(c,s,'heyanQingtan')&&c.alive().some(t=>c.p(t).hand.length))out.push(active('heyanQingtan','清谈'));if(c.has(s,'xiahoulingnvFuping')&&fupingCost(c,s).length)for(const kind of p.marks.fupingNames||[])if(!perTurn(c,s).fupingUsed?.includes(kind)&&playable(c,s,virtual(kind,[fupingCost(c,s)[0]])))out.push(active('xiahoulingnvFuping/'+kind,'浮萍 · '+cardNames[kind]));if(c.has(s,'xiahoulingnvWeilie')&&(p.marks.weilieUses||0)<(p.marks.fupingNames?.length||0)+1&&costs(c,s).length)out.push(active('xiahoulingnvWeilie','炜烈'));if(c.has(s,'xiahouxuanGuilin')&&!p.marks.guilinUsed)out.push(active('xiahouxuanGuilin','归林'));if(ready(c,s,'zhangyaoYuanyu')&&others(c,s).length)out.push(active('zhangyaoYuanyu','怨语'));if(ready(c,s,'dongbaiLianzhu')&&own(p).length&&others(c,s).length)out.push(active('dongbaiLianzhu','连诛'));if(c.has(s,'kuaiqiLiangxiu')&&liangxiuTypes(c,s).length)out.push(active('kuaiqiLiangxiu','良秀'));if(ready(c,s,'zhaoyanJinhui')&&others(c,s).length&&c.g.deck.some(jinhuiEligible))out.push(active('zhaoyanJinhui','锦绘'));return out;}
export function* useSkill(c,s,id){if(id.startsWith('xiahoulingnvFuping/')){yield* fuping(c,s,id.split('/')[1]);return true;}const action={heyanQingtan:qingtan,xiahoulingnvWeilie:weilie,xiahouxuanGuilin:guilin,zhangyaoYuanyu:yuanyu,dongbaiLianzhu:lianzhu,kuaiqiLiangxiu:liangxiu,zhaoyanJinhui:jinhui}[id];if(!action)return false;yield* action(c,s);return true;}
export function respondOptions(c,s,kind,opts={}){if(!c.has(s,'xiahoulingnvFuping')||!fupingCost(c,s).length)return [];const names=kind==='tao'&&opts.selfWine?['tao','jiu']:[kind];return names.filter(k=>c.p(s).marks.fupingNames?.includes(k)&&!perTurn(c,s).fupingUsed?.includes(k)).map(k=>active('xiahoulingnvFuping/'+k,'浮萍 · '+cardNames[k]));}
export function* respondSkill(c,s,kind,value){if(value.startsWith('skill:xiahoulingnvFuping/'))return yield* fuping(c,s,value.split('/')[1],true);return null;}
export function grantsSkill(c,s,id){return id==='sunluyuZhixi'&&!!c.p(s).turnMarks.meibuSources?.length&&c.g.inPlay&&c.g.turn===s;}
export function canDiscard(c,source,owner,k){if(source===owner&&c.p(owner).marks.xiahuiCards?.includes(k?.id))return false;if(source!=null&&source!==owner&&c.has(owner,'tengyinXixiu')&&c.p(owner).equip.length===1&&c.p(owner).equip.some(e=>e.id===k?.id))return false;return true;}
export function cardAllowed(c,s,k,mode){const p=c.p(s);if(p.marks.xiahuiCards?.some(id=>mats(k).some(m=>m.id===id)))return false;if(mode==='use'&&(p.turnMarks.xiyanNoBasic&&category(k)==='basic'||perTurn(c,s).yachaiHandBan&&mats(k).some(m=>p.hand.some(v=>v.id===m.id)||c.removedFromHand(s,m.id))))return false;return true;}
export function ignoresCardDistance(c,s){return c.has(s,'xiahoulingnvFuping')&&Object.keys(slots).every(slot=>c.p(s).marks.fupingEver?.includes(slot));}
export function ignoreSlashRange(c,s){return ignoresCardDistance(c,s);}
export function ignoresCardLimit(c,s){return !!c.p(s).turnMarks.xiyanUnlimited;}
export function freeSlash(c,s){return ignoresCardLimit(c,s);}
export function handLimitBonus(c,s){return (c.p(s).turnMarks.xiyanHand||0)+(c.p(s).turnMarks.xiecuiHand||0);}
export function shaLimitBonus(c,s){return c.p(s).turnMarks.mumuSha||0;}
export function publicState(game,p){return {marks:[...(p.marks.fupingNames?.length?['浮萍 '+p.marks.fupingNames.map(k=>cardNames[k]).join('、')]:[]),...(p.marks.guilinUsed?['归林已用']:[]),...(p.marks.chenjianCount?['陈见 '+p.marks.chenjianCount]:[]),...(p.marks.xiahuiCards?.length?['黠慧牌 '+p.hand.filter(k=>p.marks.xiahuiCards.includes(k.id)).length]:[])],piles:p.piles?.yuan?.length?[{name:'怨',cards:p.piles.yuan}]:[]};}
export function* heroHook(c,event,s,d={}){const p=c.p(s),card=d.card;
 for(const owner of owners(c,'xiahoulingnvFuping')){const seen=c.p(owner).marks.fupingEver??=[];for(const slot of c.p(owner).disabledSlots||[])if(!seen.includes(slot))seen.push(slot);}
 if(event==='turnStart'&&c.has(s,'xiahouxuanYizheng'))yield* yizheng(c,s);
 if(event==='preparePhase'&&c.has(s,'tengyinChenjian'))yield* chenjian(c,s);
 if(event==='enterPlayPhase'){for(const id of ['heyanQingtan','zhangyaoYuanyu','dongbaiLianzhu','zhaoyanJinhui'])delete p.turnMarks[id];delete p.turnMarks.liangxiuTypes;p.turnMarks.caiziPlayUses=0;for(const owner of owners(c,'sunluyuMeibu'))if(owner!==s)yield* meibu(c,owner,s);if(c.has(s,'sunluyuMumu'))yield* mumu(c,s);}
 if(event==='afterPlayPhase'){delete p.turnMarks.meibuSources;delete p.turnMarks.mumuSha;}
 if(event==='beforeDamage'&&c.has(s,'kongrongMingshi')&&d.source!=null&&c.p(d.source).hand.length>p.hand.length){c.voice(s,'kongrongMingshi');const k=yield* pick(c,d.source,c.p(d.source).hand.filter(k=>c.canDiscard(d.source,d.source,k)),'名士 · 可弃置一张手牌避免此伤害-1',true);if(k){c.discard(k,d.source);yield* c.flush();}else d.amount--;}
 if(event==='beforeDealDamage'&&card&&c.g.turn===s&&!perTurn(c,s).xiecuiFirstDamage){perTurn(c,s).xiecuiFirstDamage=true;for(const owner of owners(c,'sunruXiecui'))if(yield* ask(c,owner,'撷翠 · 令当前角色本回合首次用牌伤害+1？')){c.voice(owner,'sunruXiecui');d.amount++;if(c.kingdom(s)==='吴')card.xiecuiReturn=true;}}
 if(event==='damageLanded'||event==='hpLost'||event==='dying'&&d.reason==='loseHp')delete p.marks.xiahuiCards;
 if(event==='afterDamage'&&c.has(s,'heyanYachai'))yield* yachai(c,s,d.source);
 if(event==='afterDealDamage')for(const owner of owners(c,'zhangyaoYuanyu'))if(owner===s||p.marks.yuanyuSources?.includes(owner))yield* yuanAdd(c,owner,s,d.amount);
 if(event==='recovered')c.g.caiziRecovered=c.g.turnSerial;
 if(event==='useCard'&&card){card.caiziFromHand=!!d.fromHand;perTurn(c,s).zhuoliCount=(perTurn(c,s).zhuoliCount||0)+1;if(c.g.inPlay&&c.g.turn===s){p.turnMarks.caiziPlayUses=(p.turnMarks.caiziPlayUses||0)+1;if(p.turnMarks.caiziPlayUses===1&&isRed(card))for(const [id,skill] of [['wangyueHuguan','wangyueHuguan'],['wangtaoHuguan','wangtaoHuguan']])for(const owner of owners(c,id))yield* huguan(c,owner,s,skill);if(c.has(s,'sunluyuZhixi')&&(card.kind==='sha'||trick(card))){const k=yield* pick(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'止息 · 弃置一张手牌');if(k){const suit=face(c,s,k).suit;c.discard(k,s);yield* c.flush();for(const rec of p.turnMarks.meibuSources||[])if(c.p(rec.owner).alive&&rec.suit===suit&&c.g.discard.some(v=>v.id===k.id)){c.remove(k);c.gain(rec.owner,k);yield* c.flush();}}}}
 }
 if(event==='targetsSpecified'&&card){if(c.has(s,'zhangxuanTongli')&&c.g.turn===s&&c.g.inPlay){const n=new Set(p.hand.map(k=>face(c,s,k).suit).filter(Boolean)).size;if(n>0&&p.turnMarks.caiziPlayUses===n&&(yield* ask(c,s,'同礼 · 令此牌效果额外执行'+n+'次？'))){c.voice(s,'zhangxuanTongli');d.effectCount=(d.effectCount||1)+n;}}for(const t of d.targets)if(t!==s&&c.has(t,'tengyinXixiu')&&c.p(t).equip.some(k=>face(c,t,k).suit===card.suit)){c.voice(t,'tengyinXixiu');c.draw(t,1);yield* c.flush();}}
 if(event==='cardsDiscarded'&&c.has(s,'kongrongLirang'))yield* lirang(c,s,d.cards);
 if(event==='afterGainCards'){perTurn(c,s).zhuoliCount=(perTurn(c,s).zhuoliCount||0)+d.cards.length;if(!d.drawPhase)perTurn(c,s).xunjieGained=true;for(const owner of owners(c,'dongbaiXiahui'))if(owner!==s){const cards=d.cards.filter((k,i)=>d.origins?.[i]===owner&&black(k));if(cards.length)(p.marks.xiahuiCards??=[]).push(...cards.map(k=>k.id));}}
 if(event==='loseCards'&&p.marks.xiahuiCards?.length&&d.cards.some(k=>p.marks.xiahuiCards.includes(k.id))&&!p.hand.some(k=>p.marks.xiahuiCards.includes(k.id)))perTurn(c,s).xiahuiLostAll=true;
 if(event==='toOutside'&&c.has(s,'zhangyaoXiyan')&&d.cards.some(k=>p.piles?.yuan?.some(v=>v.id===k.id)))yield* xiyan(c,s);
 if(event==='discardPhase'){for(const owner of owners(c,'zhangyaoYuanyu'))if(owner===s||p.marks.yuanyuSources?.includes(owner))yield* yuanAdd(c,owner,s);for(const k of p.hand)if(p.turnMarks.huguanSuits?.includes(face(c,s,k).suit)||c.has(s,'dongbaiXiahui')&&black(face(c,s,k)))d.exemptHandIds.add(k.id);}
 if(event==='afterDiscardPhase')for(const owner of owners(c,'wangtaoYaopei'))if(owner!==s)yield* yaopei(c,owner,s,d.cards||[]);
 if(event==='dying'){if(c.has(s,'xiahouxuanGuilin')&&!p.marks.guilinUsed&&(yield* ask(c,s,'归林 · 回复所有已损失体力并修改技能？')))yield* guilin(c,s);for(const owner of owners(c,'zhangxuanShezang'))if(owner===s||c.g.turn===owner)yield* shezang(c,owner);}
 if(event==='cardFinished'&&card){if(card.xiecuiReturn&&p.alive){delete card.xiecuiReturn;const materials=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(v=>v.id===k.id));for(const k of materials)c.remove(k);c.gain(s,...materials);p.turnMarks.xiecuiHand=(p.turnMarks.xiecuiHand||0)+1;yield* c.flush();}if(card.caiziFromHand&&c.has(s,'xiahouxuanBoxuan')&&(p.marks.boxuanChanged?d.targets.length:d.targets.some(t=>t!==s)))yield* boxuan(c,s,card);for(const owner of owners(c,'xiahoulingnvFuping'))if(owner!==s&&d.targets.includes(owner))yield* fupingRecord(c,owner,card.kind);if(c.has(s,'pangshanminCaisi')&&cardInfo(card.kind)?.type==='basic')yield* caisi(c,s);delete card.caiziFromHand;}
 if(event==='endPhase')for(const owner of owners(c,'wangyueMingluan'))if(owner!==s)yield* mingluan(c,owner,s);
 if(event==='turnEnd'){for(const owner of owners(c,'sunruYouxu'))yield* youxu(c,owner,s);for(const owner of owners(c,'pangshanminZhuoli'))if((perTurn(c,owner).zhuoliCount||0)>c.p(owner).hp){c.voice(owner,'pangshanminZhuoli');if(c.p(owner).maxHp<c.g.players.length)c.p(owner).maxHp++;yield* c.recover(owner);}for(const owner of owners(c,'kuaiqiXunjie'))yield* xunjie(c,owner);for(const owner of owners(c,'zhaoyanQingman')){const q=c.p(owner),n=Object.keys(slots).filter(slot=>c.slotAvailable(s,slot)&&!p.equip.some(k=>c.equipmentSlot(k)===slot)).length;if(q.hand.length<n){c.voice(owner,'zhaoyanQingman');c.draw(owner,n-q.hand.length);yield* c.flush();}}if(perTurn(c,s).xiahuiLostAll)yield* c.loseHp(s);}
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "heyanYachai": [],
  "heyanQingtan": [],
  "xiahoulingnvFuping": [
    "marks.fupingNames",
    "marks.annualTurn.fupingUsed"
  ],
  "xiahoulingnvWeilie": [
    "marks.weilieUses"
  ],
  "xiahouxuanBoxuan": [
    "marks.boxuanChanged"
  ],
  "xiahouxuanYizheng": [],
  "xiahouxuanGuilin": [
    "marks.guilinUsed"
  ],
  "kongrongMingshi": [],
  "kongrongLirang": [],
  "sunruXiecui": [],
  "sunruYouxu": [],
  "sunluyuMeibu": [],
  "sunluyuMumu": [
    "turnMarks.mumuSha"
  ],
  "pangshanminCaisi": [
    "marks.annualTurn.caisiUses",
    "marks.annualTurn.caisiDisabled"
  ],
  "pangshanminZhuoli": [],
  "zhangyaoYuanyu": [],
  "zhangyaoXiyan": [
    "turnMarks.xiyanUnlimited"
  ],
  "zhangxuanTongli": [],
  "zhangxuanShezang": [
    "marks.shezangRound"
  ],
  "tengyinChenjian": [
    "marks.chenjianCount"
  ],
  "tengyinXixiu": [],
  "wangyueHuguan": [
    "marks.annualTurn.huguanUsed"
  ],
  "wangyueMingluan": [],
  "wangtaoHuguan": [
    "marks.annualTurn.huguanUsed"
  ],
  "wangtaoYaopei": [],
  "dongbaiLianzhu": [],
  "dongbaiXiahui": [],
  "kuaiqiLiangxiu": [
    "turnMarks.liangxiuTypes"
  ],
  "kuaiqiXunjie": [
    "marks.xunjieRound"
  ],
  "zhaoyanJinhui": [],
  "zhaoyanQingman": [],
  "sunluyuZhixi": []
};
