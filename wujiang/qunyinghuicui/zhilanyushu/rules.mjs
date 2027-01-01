import {cardInfo,cardNames,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,slash,virtual,zone} from '../../yijiangchengming/shared.mjs';
const damageKinds=['sha','juedou','nanman','wanjian','huogong','shandian'];
const basicKinds=['sha','firesha','thundersha','shan','tao','jiu'];
const basicNames={sha:'杀',firesha:'火杀',thundersha:'雷杀',shan:'闪',tao:'桃',jiu:'酒'};
const makeBasic=(name,cards=[])=>virtual(['firesha','thundersha'].includes(name)?'sha':name,cards,name==='firesha'?'fire':name==='thundersha'?'thunder':undefined);
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
function* adjustTargets(c,s,d,n){const eligible=c.alive().filter(t=>!d.targets.includes(t)&&c.canAddTarget(s,t,d.card,d.targets));const chosen=yield* manySeats(c,s,eligible,'技能 · 可增加目标',n);d.targets.push(...chosen);}
function* zhenge(c,s){const t=yield* seat(c,s,c.alive().filter(t=>(c.p(t).marks.zhengeRange||0)<5),'枕戈 · 可令一名角色攻击范围+1',true);if(t==null)return;c.voice(s,'wanniangongzhuZhenge');c.p(t).marks.zhengeRange=(c.p(t).marks.zhengeRange||0)+1;(c.p(t).marks.zhengeOwners??={})[s]=true;if(others(c,t).every(v=>inRange(c,t,v))){const target=yield* seat(c,s,others(c,t),'枕戈 · 可令其视为对另一名角色使用杀',true);if(target!=null)yield* slash(c,t,target);}}
function roundPorui(c,s){const p=c.p(s);if(p.marks.poruiRound!==c.g.round){p.marks.poruiRound=c.g.round;p.marks.poruiUses=0;}return p.marks.poruiUses||0;}
function* porui(c,s,current){const p=c.p(s);if(roundPorui(c,s)>=(p.marks.gonghuCards?2:1)||!costs(c,s).length)return;const possible=others(c,s).filter(t=>t!==current&&(perTurn(c,t).zhilanLost||0)>0);const t=yield* seat(c,s,possible,'破锐 · 可选择本回合失去过牌的另一名其他角色',true);if(t==null)return;const k=yield* pick(c,s,costs(c,s),'破锐 · 弃置一张牌');p.marks.poruiUses++;c.voice(s,'yuechenPorui');const x=Math.min(5,perTurn(c,t).zhilanLost);c.discard(k,s);yield* c.flush();for(let n=0;n<x+1&&p.alive&&c.p(t).alive;n++)yield* slash(c,s,t);if(!p.marks.gonghuDamage&&p.alive&&c.p(t).alive){const count=Math.min(x,p.hand.length);if(count){const ks=yield* many(c,s,p.hand,'破锐 · 交给目标'+count+'张手牌',count,count);give(c,s,t,ks);yield* c.flush();}}}
function xiLeader(c,s){const ids=c.p(s).marks.xiCards||[];const counts=c.alive().map(t=>({seat:t,n:c.p(t).hand.filter(k=>ids.includes(k.id)).length})),max=Math.max(0,...counts.map(e=>e.n)),leaders=counts.filter(e=>e.n===max);return max>0&&leaders.length===1?leaders[0].seat:null;}
function* zhuning(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s),'诛佞 · 选择获得隙牌的角色'),cards=yield* many(c,s,own(p),'诛佞 · 选择交出的牌',1);p.turnMarks.zhuningUses=(p.turnMarks.zhuningUses||0)+1;c.voice(s,'liuyongZhuning');const ids=p.marks.xiCards??=[];for(const k of cards)if(!ids.includes(k.id))ids.push(k.id);give(c,s,t,cards);yield* c.flush();const kinds=damageKinds.filter(kind=>playable(c,s,virtual(kind),{noLimit:true}));if(!kinds.length){p.turnMarks.zhuningTwice=true;return;}const choice=yield* c.choose(s,'诛佞 · 可视为使用伤害牌',[...kinds.map(value=>({value,label:cardNames[value]})),{value:'pass',label:'不使用'}]);if(choice==='pass'){p.turnMarks.zhuningTwice=true;return;}const k=virtual(choice);k.zhuningOwner=s;k.zhilanDamaged=false;yield* useCard(c,s,k,{noLimit:true});if(!k.zhilanDamaged)p.turnMarks.zhuningTwice=true;}
function* fuli(c,s){const p=c.p(s);p.turnMarks.liuliFuli=true;c.voice(s,'liuliFuli');show(c,s,p.hand);const types=[...new Set(p.hand.map(k=>category(face(c,s,k))))],type=yield* c.choose(s,'抚黎 · 选择弃置的类别',types.map(value=>({value,label:{basic:'基本牌',trick:'锦囊牌',equip:'装备牌'}[value]})));const cards=p.hand.filter(k=>category(face(c,s,k))===type),n=cards.reduce((sum,k)=>sum+(cardNames[face(c,s,k).kind]||'').length,0),cap=Math.max(...c.alive().map(t=>c.p(t).hand.length)),harm=cards.some(k=>damageKinds.includes(face(c,s,k).kind));discard(c,cards,s);c.draw(s,Math.min(n,cap));yield* c.flush();const t=yield* seat(c,s,c.alive(),'抚黎 · 选择降低攻击范围的角色');(c.p(t).marks.fuliDebuffs??=[]).push({source:s,amount:harm?c.range(t):1});}
function* dehua(c,s){const p=c.p(s),used=p.marks.dehuaNames??=[],available=damageKinds.filter(kind=>!used.includes(kind)&&playable(c,s,virtual(kind)));if(!available.length)return;c.voice(s,'liuliDehua');const kind=yield* c.choose(s,'德化 · 选择本轮视为使用的伤害牌',available.map(value=>({value,label:cardNames[value]})));used.push(kind);yield* useCard(c,s,virtual(kind));if(damageKinds.every(k=>used.includes(k))){p.marks.dehuaCompleted=true;(p.disabledSkills??=[]).push('liuliDehua');}}
function* zouyi(c,s){const p=c.p(s),choices=yield* c.choose(s,'诹议 · 选择依次执行的项',[{value:'draw',label:'摸两张并可弃置其他角色一张牌'},{value:'discard',label:'弃一张并可令其他角色摸两张'},{value:'both',label:'依次执行两项'},{value:'pass',label:'不发动'}]);if(choices==='pass')return;p.turnMarks.jimiaojimuZouyi=true;c.voice(s,'jimiaojimuZouyi');if(['draw','both'].includes(choices)){c.draw(s,2);yield* c.flush();const t=yield* seat(c,s,others(c,s).filter(t=>field(c,s,t).length),'诹议 · 可弃置其他角色一张牌',true);if(t!=null){const k=yield* zone(c,s,t,'诹议 · 选择弃牌');if(k)c.discard(k,s);yield* c.flush();}}
 if(['discard','both'].includes(choices)){const k=yield* pick(c,s,costs(c,s),'诹议 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();const t=yield* seat(c,s,others(c,s),'诹议 · 可令其他角色摸两张牌',true);if(t!=null){c.draw(t,2);yield* c.flush();}}const x=c.alive().filter(t=>c.p(t).hand.length===p.hand.length).length;p.marks.xiMark=(p.marks.xiMark||0)+x;yield* c.recover(s,x);}
function* yanxi(c,s,t){const p=c.p(s);if(!(p.marks.xiMark>0)||!(yield* ask(c,s,'掩袭 · 移去袭标记，连续对当前角色使用杀？')))return;c.voice(s,'jimiaojimuYanxi');while(p.marks.xiMark>0&&p.alive&&c.p(t).alive){p.marks.xiMark--;const k=virtual('sha');k.yanxiLoss=true;yield* useCard(c,s,k,{target:t,noLimit:true,ignoreRange:true,singleTarget:true});}}
function* guowu(c,s){const p=c.p(s);if(!p.hand.length||!(yield* ask(c,s,'帼武 · 展示所有手牌并按类别获得效果？')))return;c.voice(s,'lvlingqiGuowu');show(c,s,p.hand);const n=new Set(p.hand.map(k=>category(face(c,s,k)))).size;if(n>=1){const k=yield* pick(c,s,c.g.discard.filter(k=>k.kind==='sha'),'帼武 · 从弃牌堆获得一张杀');if(k){c.remove(k);c.gain(s,k);yield* c.flush();}}if(n>=2)p.turnMarks.guowuRange=true;if(n>=3)p.turnMarks.guowuTargets=true;}
function* yiyong(c,s,d){const t=d.target;if(t===s||!c.p(t).alive||!(yield* ask(c,s,'异勇 · 与受伤角色同时弃置任意张牌并比较点数和？')))return;c.voice(s,'panghuiYiyong');const a=yield* many(c,s,costs(c,s),'异勇 · 暗选弃牌',0),b=yield* many(c,t,costs(c,t),'异勇 · 暗选弃牌',0),sumA=a.reduce((n,k)=>n+rank(face(c,s,k)),0),sumB=b.reduce((n,k)=>n+rank(face(c,t,k)),0);discard(c,a,s);discard(c,b,t);yield* c.flush();if(sumA<=sumB){c.draw(s,b.length+1);yield* c.flush();}if(sumA>=sumB)d.amount++;}
function* pingzhi(c,s){const p=c.p(s),t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hand.length),'评骘 · 观看一名角色的手牌');yield* c.choose(s,'评骘 · 手牌为：'+c.p(t).hand.map(k=>c.label(k)).join('、'),[{value:'ok',label:'已查看'}]);const k=yield* pick(c,s,c.p(t).hand,'评骘 · 选择展示的牌');show(c,t,[k]);c.voice(s,'panghongPingzhi');p.turnMarks.panghongPingzhi=true;const state=p.marks.pingzhiState||'yang';p.marks.pingzhiState=state==='yang'?'yin':'yang';const watch={card:null,damaged:false};(c.g.panghongWatches??=[]).push(watch);try{if(state==='yang'){c.discard(k,s);yield* c.flush();watch.card=virtual('huogong');if(playable(c,t,watch.card,{target:s}))yield* useCard(c,t,watch.card,{target:s});if(!watch.damaged)delete p.turnMarks.panghongPingzhi;}else{watch.card=k;if(playable(c,t,k))yield* useCard(c,t,k);if(watch.damaged)delete p.turnMarks.panghongPingzhi;}}finally{c.g.panghongWatches=c.g.panghongWatches.filter(x=>x!==watch);}}
function* cuijian(c,s){const p=c.p(s),t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hand.length),'摧坚 · 选择一名有手牌的角色'),q=c.p(t);p.turnMarks.zhanghuCuijian=true;c.voice(s,'zhanghuCuijian');if(!q.hand.some(k=>face(c,t,k).kind==='shan')){if(p.marks.tongyuanTrick){c.draw(s,2);yield* c.flush();}return;}const cards=own(q).filter(k=>face(c,t,k).kind==='shan'||cardInfo(face(c,t,k).kind)?.slot==='armor');give(c,t,s,cards,t);yield* c.flush();if(!p.marks.tongyuanBasic&&q.alive){const n=Math.min(cards.length,own(p).length),ks=yield* many(c,s,own(p),'摧坚 · 交回等量的牌',n,n);give(c,s,t,ks);yield* c.flush();}}
function* xingchong(c,s){const p=c.p(s),x=Math.min(5,p.maxHp);p.marks.xingchongShown=[];const value=yield* c.choose(s,'幸宠 · 可选择摸牌数',[...Array.from({length:x+1},(_,n)=>({value:String(n),label:'摸'+n+'张，可展示'+(x-n)+'张'})),{value:'pass',label:'不发动'}]);if(value==='pass')return;c.voice(s,'tenggongzhuXingchong');const n=Number(value);c.draw(s,n);yield* c.flush();const cards=yield* many(c,s,p.hand,'幸宠 · 可展示手牌',0,x-n);show(c,s,cards);p.marks.xingchongShown=cards.map(k=>k.id);}
function* neifa(c,s){if(!(yield* ask(c,s,'内伐 · 摸三张牌，然后弃置一张牌并获得本阶段效果？')))return;c.voice(s,'yuantanyuanshangyuanxiNeifa');c.draw(s,3);yield* c.flush();const k=yield* pick(c,s,costs(c,s),'内伐 · 弃置一张牌');if(!k)return;const type=category(face(c,s,k));c.discard(k,s);yield* c.flush();if(type==='basic'){c.p(s).turnMarks.neifa='basic';c.p(s).turnMarks.neifaSlash=Math.min(5,c.p(s).hand.filter(k=>category(face(c,s,k))==='trick').length);}else if(type==='trick')c.p(s).turnMarks.neifa='trick';}
const yizanCards=(c,s)=>own(c.p(s)).filter(k=>!c.handBlocked(s)||!c.p(s).hand.includes(k));
function yizanPairs(c,s){const cards=yizanCards(c,s);if(c.p(s).marks.longyuanAwake)return cards.filter(k=>category(face(c,s,k))==='basic').map(k=>[k]);const pairs=[];for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++)if([cards[i],cards[j]].some(k=>category(face(c,s,k))==='basic'))pairs.push([cards[i],cards[j]]);return pairs;}
function afterPay(c,s,cards,check){const p=c.p(s),equip=p.equip;p.equip=equip.filter(k=>!cards.includes(k));try{return check();}finally{p.equip=equip;}}
function* yizan(c,s,name,response=false){const p=c.p(s),cards=yizanCards(c,s),n=p.marks.longyuanAwake?1:2;const pool=n===1?cards.filter(k=>category(face(c,s,k))==='basic'):cards;const selected=yield* c.chooseCards(s,'翊赞 · 选择'+n+'张牌（至少一张基本牌）',pool,{min:n,max:n,compatible:(a,b)=>category(face(c,s,a))==='basic'||category(face(c,s,b))==='basic'});if(selected.length!==n)return null;const k=makeBasic(name,selected);const pay=function*(){c.voice(s,'zhaotongzhaoguangYizan');p.marks.yizanTotal=(p.marks.yizanTotal||0)+1;perTurn(c,s).yizanUses=(perTurn(c,s).yizanUses||0)+1;for(const material of selected)c.remove(material);yield* c.flush();return true;};if(response){yield* pay();return k;}if(!afterPay(c,s,selected,()=>playable(c,s,k)))return;yield* useCard(c,s,k,{cancellable:true,targetFilter:t=>afterPay(c,s,selected,()=>playable(c,s,k,{target:t})),confirmUse:pay});}
function* shuangrui(c,s){const k=virtual('sha');k.shuangruiOwner=s;if(!playable(c,s,k,{noLimit:true,ignoreRange:true})||!(yield* ask(c,s,'双锐 · 视为使用一张无距离限制的杀？')))return;c.voice(s,'huangwudieShuangrui');yield* useCard(c,s,k,{noLimit:true,ignoreRange:true,singleTarget:true});}
function* fuxie(c,s){const p=c.p(s),weapons=costs(c,s).filter(k=>cardInfo(face(c,s,k).kind)?.slot==='weapon'),skills=Object.keys(c.heroes[p.hero]?.skills||{}).concat(p.extraSkills||[],'huangwudieShouxing','huangwudieShaxue').filter(id=>id!=='huangwudieFuxie'&&c.has(s,id));const opts=[...weapons.map(k=>({value:'card:'+k.id,card:k.id,label:'弃置 '+c.label(k)})),...skills.map(id=>({value:'skill:'+id,label:'失去 '+(c.heroes[p.hero]?.skills[id]||extraSkillTexts[id]||id).split('：')[0]}))];const value=yield* c.choose(s,'伏械 · 选择代价',opts),t=yield* seat(c,s,others(c,s).filter(t=>costs(c,t).length),'伏械 · 令其他角色弃置两张牌');c.voice(s,'huangwudieFuxie');if(value.startsWith('card:'))c.discard(weapons.find(k=>k.id===value.slice(5)),s);else(p.disabledSkills??=[]).push(value.slice(6));yield* c.flush();const n=Math.min(2,costs(c,t).length);discard(c,yield* many(c,t,costs(c,t),'伏械 · 弃置两张牌',n,n),t);yield* c.flush();}
function* shouxing(c,s){const possible=others(c,s).filter(t=>!inRange(c,s,t)&&own(c.p(s)).length>=c.distance(s,t));const t=yield* seat(c,s,possible,'狩星 · 选择攻击范围外的角色'),n=c.distance(s,t),cards=yield* many(c,s,own(c.p(s)),'狩星 · 选择'+n+'张牌当杀',n,n),k=virtual('sha',cards);yield* useCard(c,s,k,{target:t,noLimit:true,ignoreRange:true,singleTarget:true,confirmUse:function*(){c.voice(s,'huangwudieShouxing');for(const card of cards)c.remove(card);return true;}});}
export const extraSkillTexts={lvlingqiShenwei:'神威：锁定技，摸牌阶段，你多摸两张牌；你的手牌上限+2。',huangwudieShouxing:'狩星：出牌阶段，你可以选择一名你攻击范围外的其他角色，将X张牌当一张不计入次数的【杀】对其使用（X为你计算与其的距离）。',huangwudieShaxue:'铩雪：当你对其他角色造成伤害后，你可以摸两张牌，然后弃置X张牌（X为你计算与其的距离）。'};
export function activeSkills(c,s){const p=c.p(s),out=[];if(c.has(s,'liuyongZhuning')&&own(p).length&&others(c,s).length&&(p.turnMarks.zhuningUses||0)<(p.turnMarks.zhuningTwice?2:1))out.push(active('liuyongZhuning','诛佞'));if(ready(c,s,'liuliFuli')&&p.hand.length)out.push(active('liuliFuli','抚黎'));if(ready(c,s,'jimiaojimuZouyi'))out.push(active('jimiaojimuZouyi','诹议'));if(ready(c,s,'panghongPingzhi')&&c.alive().some(t=>c.p(t).hand.length))out.push(active('panghongPingzhi','评骘'));if(ready(c,s,'zhanghuCuijian')&&c.alive().some(t=>c.p(t).hand.length))out.push(active('zhanghuCuijian','摧坚'));
 if(c.has(s,'zhaotongzhaoguangYizan'))for(const name of basicKinds)if(yizanPairs(c,s).some(cards=>afterPay(c,s,cards,()=>playable(c,s,makeBasic(name,cards)))))out.push(active('zhaotongzhaoguangYizan/'+name,'翊赞 · '+basicNames[name]));
 const otherSkills=[...Object.keys(c.heroes[p.hero]?.skills||{}),...(p.extraSkills||[]),'huangwudieShouxing','huangwudieShaxue'].filter(id=>id!=='huangwudieFuxie'&&c.has(s,id));if(c.has(s,'huangwudieFuxie')&&others(c,s).some(t=>costs(c,t).length)&&(costs(c,s).some(k=>cardInfo(face(c,s,k).kind)?.slot==='weapon')||otherSkills.length))out.push(active('huangwudieFuxie','伏械'));if(c.has(s,'huangwudieShouxing')&&others(c,s).some(t=>!inRange(c,s,t)&&own(p).length>=c.distance(s,t)))out.push(active('huangwudieShouxing','狩星'));return out;}
const actions={liuyongZhuning:zhuning,liuliFuli:fuli,jimiaojimuZouyi:zouyi,panghongPingzhi:pingzhi,zhanghuCuijian:cuijian,huangwudieFuxie:fuxie,huangwudieShouxing:shouxing};
export function* useSkill(c,s,id){if(id.startsWith('zhaotongzhaoguangYizan/')){yield* yizan(c,s,id.split('/')[1]);return true;}if(!actions[id])return false;yield* actions[id](c,s);return true;}
export function respondOptions(c,s,kind,opts={}){if(!c.has(s,'zhaotongzhaoguangYizan')||!yizanPairs(c,s).length)return [];const names=kind==='sha'?['sha','firesha','thundersha']:kind==='tao'&&opts.selfWine?['tao','jiu']:[kind];return names.filter(name=>basicKinds.includes(name)&&c.cardAllowed(s,makeBasic(name),opts.forUse||opts.useDodge?'use':'respond')).map(name=>active('zhaotongzhaoguangYizan/'+name,'翊赞 · '+basicNames[name]));}
export function* respondSkill(c,s,kind,value){if(value.startsWith('skill:zhaotongzhaoguangYizan/'))return yield* yizan(c,s,value.split('/')[1],true);return null;}
export function grantsSkill(c,s,id){return id==='huangwudieShouxing'&&!!c.p(s).turnMarks.huangShouxing||id==='huangwudieShaxue'&&!!c.p(s).turnMarks.huangShaxue;}
export function rangeBonus(c,s){return (c.p(s).marks.zhengeRange||0)-(c.p(s).marks.fuliDebuffs||[]).reduce((n,d)=>n+d.amount,0);}
export function handLimitBonus(c,s){return (c.p(s).marks.dehuaNames?.length||0)+(c.has(s,'lvlingqiShenwei')?2:0)+(c.p(s).marks.liunianLimit||0);}
export function extraSlashTargets(c,s){return (c.p(s).turnMarks.guowuTargets?2:0)+(c.p(s).turnMarks.neifa==='basic'?1:0);}
export function shaLimitBonus(c,s){return c.p(s).turnMarks.neifa==='basic'?(c.p(s).turnMarks.neifaSlash||0):0;}
export function ignoresCardDistance(c,s){return !!c.p(s).turnMarks.guowuRange;}
export function ignoreSlashRange(c,s){return ignoresCardDistance(c,s);}
export function cardAllowed(c,s,k,mode){if(mode!=='use')return true;const p=c.p(s),materials=k.subcards||(k.id?[k]:[]);if(p.marks.dehuaNames?.includes(k.kind)&&materials.some(m=>p.hand.some(v=>v.id===m.id)||c.removedFromHand(s,m.id)))return false;if(p.turnMarks.neifa==='basic'&&category(k)==='trick'||p.turnMarks.neifa==='trick'&&category(k)==='basic')return false;return true;}
export function publicState(game,p){return {marks:[...(p.marks.xiMark?['袭 '+p.marks.xiMark]:[]),...(p.marks.zhengeRange?['枕戈范围+'+p.marks.zhengeRange]:[]),...(p.marks.gonghuCards?['共护 · 破锐每轮两次']:[]),...(p.marks.gonghuDamage?['共护 · 破锐不交牌']:[]),...(p.marks.longyuanAwake?['龙渊已觉醒']:[]),...(p.marks.zhuangrongAwake?['妆戎已觉醒']:[]),...(p.marks.dehuaNames?.length?['德化禁用 '+p.marks.dehuaNames.map(k=>cardNames[k]).join('、')]:[])]};}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s),card=d.card;
 if(event==='turnBeginning'){
  if(c.g.zhilanRound!==c.g.round){c.g.zhilanRound=c.g.round;for(const owner of owners(c,'liuliDehua'))yield* dehua(c,owner);for(const owner of owners(c,'tenggongzhuXingchong'))yield* xingchong(c,owner);}
  for(const t of c.alive())if(c.p(t).marks.fuliDebuffs)c.p(t).marks.fuliDebuffs=c.p(t).marks.fuliDebuffs.filter(e=>e.source!==s);
 }
 if(event==='preparePhase'){if(c.has(s,'wanniangongzhuZhenge'))yield* zhenge(c,s);if(c.has(s,'huangwudieShuangrui'))yield* shuangrui(c,s);}
 if(event==='enterPlayPhase'){
  for(const k of ['zhuningUses','zhuningTwice','liuliFuli','jimiaojimuZouyi','panghongPingzhi','zhanghuCuijian'])delete p.turnMarks[k];
  if(c.has(s,'lvlingqiGuowu'))yield* guowu(c,s);
  if(c.has(s,'panghuiSuchou')){c.voice(s,'panghuiSuchou');const choice=yield* c.choose(s,'夙仇 · 选择一项',[{value:'hp',label:'失去1点体力，本阶段用牌不能被其他角色响应'},{value:'max',label:'减1点体力上限，本阶段用牌不能被其他角色响应'},{value:'lose',label:'失去夙仇'}]);if(choice==='lose')(p.disabledSkills??=[]).push('panghuiSuchou');else{p.turnMarks.suchouNoResponse=true;if(choice==='hp')yield* c.loseHp(s);else yield* c.loseMaxHp(s);}}
  if(c.has(s,'yuantanyuanshangyuanxiNeifa'))yield* neifa(c,s);
 }
 if(event==='afterPlayPhase')for(const k of ['guowuRange','guowuTargets','suchouNoResponse','neifa','neifaSlash'])delete p.turnMarks[k];
 if(event==='drawPhase'&&c.has(s,'lvlingqiShenwei'))d.count+=2;
 if(event==='useCard'&&card){
  if(card.kind==='sha'){const marks=c.g.zhilanFirstSha;if(!marks||marks.serial!==c.g.turnSerial){c.g.zhilanFirstSha={serial:c.g.turnSerial};card.xinghanFirst=true;}else card.xinghanFirst=false;}
  if(p.turnMarks.suchouNoResponse){card.suchouPrevious=card.cannotRespondSeats;card.suchouCard=true;card.cannotRespondSeats=[...new Set([...(card.cannotRespondSeats||[]),...others(c,s)])];}
  if(isRed(card)&&(c.has(s,'yuechenGonghu')&&p.marks.gonghuCards&&p.marks.gonghuDamage&&category(card)==='basic'||c.has(s,'zhanghuTongyuan')&&p.marks.tongyuanBasic&&p.marks.tongyuanTrick&&cardInfo(card.kind)?.type==='trick'))d.noResponse=true;
 }
 if(event==='targetsSpecified'&&card){
  if(card.shuangruiOwner===s)for(const t of d.targets){if(!inRange(c,s,t)){(card.cannotRespondSeats??=[]).push(t);p.turnMarks.huangShouxing=true;p.disabledSkills=p.disabledSkills?.filter(id=>id!=='huangwudieShouxing');}else{(card.shuangruiBonusTargets??=[]).push(t);p.turnMarks.huangShaxue=true;p.disabledSkills=p.disabledSkills?.filter(id=>id!=='huangwudieShaxue');}}
  if(c.has(s,'lvlingqiGuowu')&&p.turnMarks.guowuTargets&&cardInfo(card.kind)?.type==='trick')yield* adjustTargets(c,s,d,2);
  if(isRed(card)&&c.has(s,'yuechenGonghu')&&p.marks.gonghuCards&&p.marks.gonghuDamage&&cardInfo(card.kind)?.type==='trick')yield* adjustTargets(c,s,d,1);
  if(isRed(card)&&c.has(s,'zhanghuTongyuan')&&p.marks.tongyuanBasic&&p.marks.tongyuanTrick&&category(card)==='basic')yield* adjustTargets(c,s,d,1);
  if(p.turnMarks.neifa==='trick'&&cardInfo(card.kind)?.type==='trick'){const extra=c.alive().filter(t=>!d.targets.includes(t)&&c.canAddTarget(s,t,card,d.targets)),opts=[...extra.map(t=>({value:'add:'+t,label:'增加 '+c.name(t)})),...(d.targets.length>1?d.targets.map(t=>({value:'remove:'+t,label:'减少 '+c.name(t)})):[])];if(opts.length){opts.push({value:'pass',label:'不调整'});const value=yield* c.choose(s,'内伐 · 调整普通锦囊目标',opts);if(value.startsWith('add:'))d.targets.push(Number(value.slice(4)));else if(value.startsWith('remove:'))d.targets.splice(d.targets.indexOf(Number(value.slice(7))),1);}}
 }
 if(event==='beforeDealDamage'){
  if(card?.yanxiLoss){d.cancelled=true;yield* c.loseHp(d.target,d.amount);return;}
  if(!d.chain&&card?.shuangruiBonusTargets?.includes(d.target))d.amount++;
  if(c.has(s,'panghuiYiyong'))yield* yiyong(c,s,d);
 }
 if(event==='damageLanded'){
  perTurn(c,s).gangjianHurt=true;if(card){card.zhilanDamaged=true;for(const watch of c.g.panghongWatches||[])if(watch.card===card)watch.damaged=true;}
  for(const owner of [s,d.source].filter((v,i,a)=>v!=null&&a.indexOf(v)===i))if(c.has(owner,'yuechenGonghu')&&c.g.turn!==owner){const state=perTurn(c,owner);state.gonghuDamage=(state.gonghuDamage||0)+d.amount;if(state.gonghuDamage>=2)c.p(owner).marks.gonghuDamage=true;}
 }
 if(event==='afterDealDamage'){
  if(card?.xinghanFirst)for(const owner of owners(c,'wanniangongzhuXinghan'))if(p.marks.zhengeOwners?.[owner]){const q=c.p(owner),only=others(c,owner).every(t=>q.hand.length>c.p(t).hand.length);c.voice(owner,'wanniangongzhuXinghan');c.draw(owner,only?1:Math.min(5,c.range(s)));yield* c.flush();}
  if(c.has(s,'huangwudieShaxue')&&d.target!==s&&(yield* ask(c,s,'铩雪 · 摸两张牌，然后按距离弃牌？'))){c.voice(s,'huangwudieShaxue');c.draw(s,2);yield* c.flush();const n=Math.min(c.distance(s,d.target),costs(c,s).length);discard(c,yield* many(c,s,costs(c,s),'铩雪 · 弃置'+n+'张牌',n,n),s);yield* c.flush();}
 }
 if(event==='afterDamage'&&c.has(s,'liuyongFengxiang')){const t=xiLeader(c,s);c.voice(s,'liuyongFengxiang');if(t==null){c.draw(s,1);yield* c.flush();}else yield* c.recover(t);}
 if(event==='loseCards'){
  perTurn(c,s).zhilanLost=(perTurn(c,s).zhilanLost||0)+d.cards.length;
  if(c.has(s,'yuechenGonghu')&&c.g.turn!==s){const state=perTurn(c,s);state.gonghuBasic=(state.gonghuBasic||0)+d.cards.filter(k=>category(k)==='basic').length;if(state.gonghuBasic>=2)p.marks.gonghuCards=true;}
  if(c.has(s,'tenggongzhuXingchong')){const n=d.cards.filter(k=>p.marks.xingchongShown?.includes(k.id)).length;if(n){c.voice(s,'tenggongzhuXingchong');c.draw(s,n*2);yield* c.flush();}}
 }
 if(event==='loseCards'||event==='afterGainCards')for(const owner of owners(c,'liuyongFengxiang')){const q=c.p(owner),leader=xiLeader(c,owner);if((q.marks.fengxiangLeader??null)!==leader){q.marks.fengxiangLeader=leader;c.voice(owner,'liuyongFengxiang');c.draw(owner,1);yield* c.flush();}}
 if(event==='cardsShown'){if(!c.g.gangjianShown||c.g.gangjianShown.serial!==c.g.turnSerial)c.g.gangjianShown={serial:c.g.turnSerial,ids:[]};for(const k of d.cards)if(!c.g.gangjianShown.ids.includes(k.id))c.g.gangjianShown.ids.push(k.id);}
 if(event==='deckShuffled'){if(!c.g.liunianShuffles||c.g.liunianShuffles.serial!==c.g.turnSerial)c.g.liunianShuffles={serial:c.g.turnSerial,counts:[]};if(d.count<=2)c.g.liunianShuffles.counts.push(d.count);}
 if(['cardFinished','respondFinished'].includes(event)){
  if(card&&isRed(card)&&c.has(s,'zhanghuTongyuan')){if(category(card)==='trick')p.marks.tongyuanTrick=true;if(category(card)==='basic')p.marks.tongyuanBasic=true;}
  if(event==='cardFinished'&&card){delete card.xinghanFirst;if(card.suchouCard){card.cannotRespondSeats=card.suchouPrevious;delete card.suchouCard;delete card.suchouPrevious;}}
 }
 if(event==='discardPhase'&&p.marks.dehuaCompleted)for(const k of p.hand)if(damageKinds.includes(face(c,s,k).kind))d.exemptHandIds.add(k.id);
 if(event==='endPhase'){
  for(const owner of owners(c,'yuechenPorui'))if(owner!==s)yield* porui(c,owner,s);
  if(c.has(s,'zhaotongzhaoguangQingren')&&perTurn(c,s).yizanUses&&(yield* ask(c,s,'青刃 · 按本回合翊赞次数摸牌？'))){c.voice(s,'zhaotongzhaoguangQingren');c.draw(s,perTurn(c,s).yizanUses);yield* c.flush();}
  for(const owner of owners(c,'zhaotongzhaoguangLongyuan')){const q=c.p(owner);if(!q.marks.longyuanAwake&&(q.marks.yizanTotal||0)>=3){q.marks.longyuanAwake=true;c.voice(owner,'zhaotongzhaoguangLongyuan');c.draw(owner,2);yield* c.recover(owner);yield* c.flush();}}
 }
 if(event==='turnEnd'){
  for(const owner of owners(c,'jimiaojimuYanxi'))if(owner!==s)yield* yanxi(c,owner,s);
  for(const owner of owners(c,'lvlingqiZhuangrong')){const q=c.p(owner);if(!q.marks.zhuangrongAwake&&(q.hand.length===1||q.hp===1)){q.marks.zhuangrongAwake=true;c.voice(owner,'lvlingqiZhuangrong');yield* c.loseMaxHp(owner);if(q.alive){yield* c.recover(owner,q.maxHp-q.hp);if(q.hand.length<q.maxHp)c.draw(owner,q.maxHp-q.hand.length);q.extraSkills??=[];for(const id of ['lvlingqiShenwei','wushuang'])if(!q.extraSkills.includes(id))q.extraSkills.push(id);yield* c.flush();}}}
  const shown=c.g.gangjianShown?.serial===c.g.turnSerial?Math.min(5,c.g.gangjianShown.ids.length):0;
  if(shown)for(const owner of owners(c,'panghongGangjian'))if(!perTurn(c,owner).gangjianHurt){c.voice(owner,'panghongGangjian');c.draw(owner,shown);yield* c.flush();}
  if(c.g.liunianShuffles?.serial===c.g.turnSerial)for(const owner of owners(c,'tenggongzhuLiunian'))for(const count of c.g.liunianShuffles.counts){const q=c.p(owner),seen=q.marks.liunianHandled??=[];if(seen.includes(count))continue;seen.push(count);c.voice(owner,'tenggongzhuLiunian');if(count===1)q.maxHp++;else if(count===2){yield* c.recover(owner);q.marks.liunianLimit=(q.marks.liunianLimit||0)+10;}yield* c.flush();}
  delete p.turnMarks.huangShouxing;delete p.turnMarks.huangShaxue;
 }
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "wanniangongzhuZhenge": [],
  "wanniangongzhuXinghan": [],
  "yuechenPorui": [
    "marks.poruiRound",
    "marks.poruiUses"
  ],
  "yuechenGonghu": [
    "marks.gonghuCards",
    "marks.gonghuDamage",
    "marks.annualTurn.gonghuBasic",
    "marks.annualTurn.gonghuDamage"
  ],
  "liuyongZhuning": [
    "turnMarks.zhuningUses",
    "turnMarks.zhuningTwice",
    "marks.xiCards"
  ],
  "liuyongFengxiang": [],
  "liuliFuli": [],
  "liuliDehua": [
    "marks.dehuaNames",
    "marks.dehuaCompleted"
  ],
  "jimiaojimuZouyi": [
    "marks.xiMark"
  ],
  "jimiaojimuYanxi": [],
  "lvlingqiGuowu": [
    "turnMarks.guowuRange",
    "turnMarks.guowuTargets"
  ],
  "lvlingqiZhuangrong": [
    "marks.zhuangrongAwake"
  ],
  "panghuiYiyong": [],
  "panghuiSuchou": [
    "turnMarks.suchouNoResponse"
  ],
  "panghongPingzhi": [
    "marks.pingzhiState"
  ],
  "panghongGangjian": [],
  "zhanghuCuijian": [],
  "zhanghuTongyuan": [
    "marks.tongyuanBasic",
    "marks.tongyuanTrick"
  ],
  "tenggongzhuXingchong": [
    "marks.xingchongShown"
  ],
  "tenggongzhuLiunian": [
    "marks.liunianHandled",
    "marks.liunianLimit"
  ],
  "yuantanyuanshangyuanxiNeifa": [
    "turnMarks.neifa",
    "turnMarks.neifaSlash"
  ],
  "zhaotongzhaoguangYizan": [
    "marks.yizanTotal",
    "marks.annualTurn.yizanUses"
  ],
  "zhaotongzhaoguangQingren": [],
  "zhaotongzhaoguangLongyuan": [
    "marks.longyuanAwake"
  ],
  "huangwudieShuangrui": [
    "turnMarks.huangShouxing",
    "turnMarks.huangShaxue"
  ],
  "huangwudieFuxie": [],
  "lvlingqiShenwei": [],
  "huangwudieShouxing": [],
  "huangwudieShaxue": []
};
