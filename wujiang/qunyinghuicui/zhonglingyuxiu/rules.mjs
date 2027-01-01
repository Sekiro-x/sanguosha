import {cardInfo,cardNames,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const basic=['sha','tao','jiu'];
const tricks=Object.keys(cardNames).filter(k=>cardInfo(k)?.type==='trick');
const black=k=>k?.color==='black'||['spade','club'].includes(k?.suit);
const cost=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const pile=(c,s,name)=>c.p(s).piles?.[name]||[];
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
function grant(c,s,id){const p=c.p(s);if(!(p.extraSkills??=[]).includes(id))p.extraSkills.push(id);p.disabledSkills=p.disabledSkills?.filter(k=>k!==id);}
function* restore(c,s){c.setLinked(s,false);if(c.p(s).flipped)yield* c.turnOver(s);yield* c.flush();}
function round(c,s,key){const p=c.p(s);if(!p.marks[key]||p.marks[key].round!==c.g.round)p.marks[key]={round:c.g.round,used:[]};return p.marks[key];}
function* juanji(c,s,choice){const p=c.p(s);(p.turnMarks.juanjiOptions??=[]).push(choice);const n=p.turnMarks.juanjiOptions.length;c.voice(s,'renwanJuanji');if(choice==='heal'){const t=yield* seat(c,s,others(c,s),'狷急 · 选择共同回复并受到伤害的角色');yield* c.recover(s,n);yield* c.recover(t,n);if(p.alive)yield* damage(c,s,s,n);if(c.p(t).alive)yield* damage(c,s,t,n);}else if(choice==='discard'){const targets=yield* manySeats(c,s,others(c,s).filter(t=>field(c,s,t).length),'狷急 · 弃置至多'+n+'名其他角色各一张牌',n);for(const t of targets){const k=yield* zone(c,s,t,'狷急 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();}if(p.alive)yield* c.turnOver(s);}else{c.draw(s,n);yield* c.flush();const pool=cost(c,s),count=Math.min(n,pool.length);discard(c,yield* many(c,s,pool,'狷急 · 弃置'+count+'张牌',count,count),s);yield* c.flush();}}
function* renshuang(c,s){c.voice(s,'renwanRenshuang');yield* restore(c,s);const state=round(c,s,'renshuangRound'),names=tricks.filter(kind=>!state.used.includes(kind)&&playable(c,s,virtual(kind)));if(!names.length)return;const name=yield* c.choose(s,'纫霜 · 可视为使用本轮未使用的普通锦囊',[...names.map(value=>({value,label:cardNames[value]})),{value:'pass',label:'不使用'}]);if(name==='pass')return;yield* useCard(c,s,virtual(name),{cancellable:true,confirmUse:function*(){state.used.push(name);return true;}});}
function* shouzhi(c,s){const p=c.p(s),start=perTurn(c,s).shouzhiStart??p.hand.length;if(start===p.hand.length)return;if(p.marks.shouzhiOptional&&!(yield* ask(c,s,'守执 · 按本回合手牌数变化摸牌或弃牌？')))return;c.voice(s,'guanyueShouzhi');if(p.hand.length<start){c.draw(s,2);yield* c.flush();}else{const k=yield* pick(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'守执 · 弃置一张手牌');if(k){c.discard(k,s);yield* c.flush();if(c.has(s,'guanyueXingmen')&&(yield* ask(c,s,'兴门 · 回复1点体力？')))yield* c.recover(s);}}}
function* fenhui(c,s){const p=c.p(s),uses=p.marks.fenhuiTargetCounts||{},t=yield* seat(c,s,c.alive(),'奋恚 · 选择获得恨标记的角色'),n=Math.min(5,uses[t]||0);p.marks.fenhuiUsed=true;c.voice(s,'guanyueFenhui');if(n)(c.p(t).marks.henSources??={})[s]=((c.p(t).marks.henSources||{})[s]||0)+n;c.draw(s,n);yield* c.flush();}
function* henAwake(c,s){for(const [source,n] of Object.entries(c.p(s).marks.henSources||{})){const owner=Number(source);if(n<=0||!c.p(owner)?.alive)continue;c.voice(owner,'guanyueFenhui');yield* c.loseMaxHp(owner);c.p(owner).marks.shouzhiOptional=true;grant(c,owner,'guanyueXingmen');yield* c.flush();}}
function* qixinDraw(c,s){const state=perTurn(c,s);if((state.qixinUses||0)>=2||!(yield* ask(c,s,'契心 · 摸两张牌？')))return;state.qixinUses=(state.qixinUses||0)+1;c.voice(s,'liujinliupeiQixin');c.p(s).turnMarks.qixinDrawing=true;try{c.draw(s,2);yield* c.flush();}finally{delete c.p(s).turnMarks.qixinDrawing;}}
function* qixinUse(c,s){const state=perTurn(c,s),pool=c.p(s).hand.filter(k=>cardInfo(face(c,s,k).kind)?.type==='basic'&&playable(c,s,face(c,s,k)));if((state.qixinUses||0)>=2||!pool.length)return;const k=yield* pick(c,s,pool,'契心 · 可使用一张基本牌',true);if(!k)return;const actual={...face(c,s,k),qixinGenerated:true};yield* useCard(c,s,actual,{cancellable:true,confirmUse:function*(){state.qixinUses=(state.qixinUses||0)+1;c.voice(s,'liujinliupeiQixin');return true;}});}
function* jiusi(c,s,kind,response=false){const k=virtual(kind);const confirm=function*(){perTurn(c,s).jiusiUsed=true;c.voice(s,'liujinliupeiJiusi');yield* c.turnOver(s);return true;};if(response){yield* confirm();return k;}yield* useCard(c,s,k,{cancellable:true,confirmUse:confirm});}
function shijiNames(c,s,current){return tricks.filter(k=>!['wuxie','wuzhong','taoyuan','wugu'].includes(k)&&!round(c,s,'shijiRound').used.includes(k)&&playable(c,current,virtual(k),{targetFilter:t=>t!==current}));}
function* shiji(c,s,current){const names=shijiNames(c,s,current);if(!names.length||!own(c.p(current)).length)return;const kind=yield* c.choose(s,'十计 · 可声明本轮未声明的普通锦囊',[...names.map(value=>({value,label:cardNames[value]})),{value:'pass',label:'不发动'}]);if(kind==='pass')return;round(c,s,'shijiRound').used.push(kind);c.voice(s,'zhoubuyiShiji');const k=yield* pick(c,current,own(c.p(current)),'十计 · 可将一张牌当'+cardNames[kind]+'使用',true);if(!k)return;yield* useCard(c,current,virtual(kind,[k]),{targetFilter:t=>t!==current,cancellable:true,confirmUse:function*(){c.remove(k);return true;}});}
function fieldTargets(c,k){const info=cardInfo(k.kind);if(info?.type==='equip')return c.alive().filter(t=>c.canEquip(t,k)&&!c.p(t).equip.some(e=>c.equipmentSlot(e)===c.equipmentSlot(k)));if(info?.type==='delay')return c.alive().filter(t=>c.canReceiveDelay(t,k)&&!c.p(t).judges.some(e=>e.kind===k.kind));return [];}
function* silun(c,s){if(!(yield* ask(c,s,'四论 · 摸四张牌，再依次将四张牌置于场上或牌堆？')))return;c.voice(s,'zhoubuyiSilun');c.draw(s,4);yield* c.flush();for(let n=0;n<4&&c.p(s).alive&&own(c.p(s)).length;n++){const k=yield* pick(c,s,own(c.p(s)),'四论 · 第'+(n+1)+'张牌'),targets=fieldTargets(c,k),opts=[{value:'top',label:'置于牌堆顶'},{value:'bottom',label:'置于牌堆底'},...targets.map(t=>({value:'field:'+t,label:'置于'+c.name(t)+'场上'}))],dest=yield* c.choose(s,'四论 · 选择放置区域',opts),before=c.p(s).equip.length;c.remove(k,s);if(dest==='top')c.g.deck.push(c.printed(k));else if(dest==='bottom')c.g.deck.unshift(c.printed(k));else{const t=Number(dest.split(':')[1]),zone=cardInfo(k.kind)?.type==='equip'?'equip':'judges';c.placeFieldCard(t,zone,k);if(zone==='equip')yield* restore(c,t);}if(c.p(s).equip.length!==before)yield* restore(c,s);yield* c.flush();}}
function* huizhi(c,s){if(!(yield* ask(c,s,'蕙质 · 弃置任意张手牌后按手牌差摸牌？')))return;c.voice(s,'zhangjinyunHuizhi');const ks=yield* many(c,s,c.p(s).hand.filter(k=>c.canDiscard(s,s,k)),'蕙质 · 可弃置任意张手牌',0);discard(c,ks,s);yield* c.flush();const n=Math.max(1,Math.min(5,Math.max(...c.alive().map(t=>c.p(t).hand.length))-c.p(s).hand.length));c.draw(s,n);yield* c.flush();}
function* jijiao(c,s){const p=c.p(s),t=yield* seat(c,s,c.alive(),'继椒 · 选择获得你使用或弃置的普通锦囊的角色'),ids=p.marks.jijiaoCards||[],cards=c.g.discard.filter(k=>ids.includes(k.id)&&cardInfo(k.kind)?.type==='trick');p.marks.jijiaoUsed=true;c.voice(s,'zhangjinyunJijiao');for(const k of cards)c.remove(k);(c.p(t).marks.jijiaoNoWuxie??=[]).push(...cards.map(k=>k.id));c.gain(t,...cards);yield* c.flush();}
function* luochong(c,s){const p=c.p(s),cap=p.marks.luochongCap??4;if(cap<=0)return;const counts={},firstSelf={done:false};let used=0;while(used<cap){const targets=c.alive().filter(t=>field(c,s,t,{judge:true}).length),t=yield* seat(c,s,targets,'落宠 · 可选择弃牌角色（剩余'+(cap-used)+'张）',true);if(t==null)break;c.voice(s,'tengfanglanLuochong');const cards=field(c,s,t,{judge:true}),known=cards.filter(k=>t===s||!c.p(t).hand.includes(k));let selected=[];if(t===s)selected=yield* many(c,s,cards,'落宠 · 选择弃置的牌',1,cap-used);else{let remaining=cap-used;while(remaining--&&field(c,s,t,{judge:true}).length){const k=yield* zone(c,s,t,'落宠 · 选择弃置的牌',{judge:true});if(!k)break;selected.push(k);c.discard(k,s);if(remaining&&!(yield* ask(c,s,'落宠 · 继续弃置此角色的牌？')))break;}}if(t===s)discard(c,selected,s);counts[t]=(counts[t]||0)+selected.length;used+=selected.length;yield* c.flush();if(t===s&&selected.length&&!firstSelf.done){firstSelf.done=true;if(c.has(s,'tengfanglanAichen')&&c.g.deck.length>80){c.draw(s,2);yield* c.flush();}}}if(Object.values(counts).some(n=>n>=3))p.marks.luochongCap=cap-1;}
function* lianzhi(c,s){const t=yield* seat(c,s,others(c,s),'连枝 · 选择相系角色');c.voice(s,'dongguirenLianzhi');c.p(s).marks.lianzhiTarget=t;}
function fengyingNames(c,s){return (c.g.fengyingSnapshot||[]).filter(k=>!perTurn(c,s).fengyingUsed?.includes(k));}
function fengyingCost(c,s){return c.p(s).hand.filter(k=>rank(face(c,s,k))<=(c.p(s).marks.jiao||0));}
function* fengying(c,s,name,response=false){const k=yield* pick(c,s,fengyingCost(c,s),'风影 · 选择点数不大于绞标记的手牌'),v=virtual(name,[k]);const confirm=function*(){(perTurn(c,s).fengyingUsed??=[]).push(name);c.voice(s,'dongguirenFengying');c.remove(k);return true;};if(response){yield* confirm();v.fengyingUnlimited=true;return v;}yield* useCard(c,s,v,{noLimit:true,ignoreRange:true,cancellable:true,confirmUse:confirm});}
function* shangyu(c,s){const cards=c.g.deck.filter(k=>k.kind==='sha');if(!cards.length)return;const k=cards[c.random(cards.length)];c.remove(k);c.gain(s,k);c.p(s).marks.shangyuCard=k.id;c.voice(s,'xujingShangyu');yield* c.flush();const t=yield* seat(c,s,c.alive(),'赏誉 · 将标记的杀交给一名角色');if(t!==s)give(c,s,t,[k]);yield* c.flush();}
function* caixia(c,s){const p=c.p(s);if(p.marks.caixiaDebt>0)return;const max=Math.min(5,c.g.players.length),choice=yield* c.choose(s,'才瑕 · 可摸至多'+max+'张牌并暂时停用此技能',[...Array.from({length:max},(_,i)=>({value:String(i+1),label:'摸'+(i+1)+'张'})),{value:'pass',label:'不发动'}]);if(choice==='pass')return;c.voice(s,'xujingCaixia');p.marks.caixiaDebt=Number(choice);c.draw(s,Number(choice));yield* c.flush();}
function* yanzuo(c,s){const p=c.p(s),k=yield* pick(c,s,own(p),'研作 · 将一张牌置于武将牌上');p.turnMarks.yanzuoUses=(p.turnMarks.yanzuoUses||0)+1;c.voice(s,'zhugejingYanzuo');c.toPile(s,'yanzuo',[k],s);yield* c.flush();const names=[...new Set(pile(c,s,'yanzuo').map(k=>k.kind))].filter(kind=>['basic','trick'].includes(cardInfo(kind)?.type)&&playable(c,s,virtual(kind),{noLimit:true}));if(!names.length)return;const kind=yield* c.choose(s,'研作 · 视为使用一种研作牌',names.map(value=>({value,label:cardNames[value]})));yield* useCard(c,s,virtual(kind),{noLimit:true});}
export const extraSkillTexts={guanyueXingmen:'兴门：①当你因“守执”弃置牌时，你可以回复1点体力；②当你摸牌时，若摸的牌数多于一张，你使用这些牌不计入次数且不能被响应。',dongguirenShouze:'受责：锁定技，结束阶段，你移去1个“绞”标记，随机获得弃牌堆中的一张黑色牌，失去1点体力。'};
export function activeSkills(c,s){const p=c.p(s),out=[];if(c.has(s,'renwanJuanji'))for(const option of ['heal','discard','draw'])if(!p.turnMarks.juanjiOptions?.includes(option)&&(option!=='heal'||others(c,s).length))out.push(active('renwanJuanji/'+option,'狷急 · '+{heal:'回复与伤害',discard:'弃牌与翻面',draw:'摸牌与弃牌'}[option]));if(c.has(s,'guanyueFenhui')&&!p.marks.fenhuiUsed)out.push(active('guanyueFenhui','奋恚'));if(c.has(s,'liujinliupeiJiusi')&&!perTurn(c,s).jiusiUsed)for(const kind of basic)if(playable(c,s,virtual(kind)))out.push(active('liujinliupeiJiusi/'+kind,'纠思 · '+cardNames[kind]));if(c.has(s,'zhangjinyunJijiao')&&!p.marks.jijiaoUsed)out.push(active('zhangjinyunJijiao','继椒'));if(c.has(s,'dongguirenFengying')&&fengyingCost(c,s).length)for(const kind of fengyingNames(c,s))if(playable(c,s,virtual(kind),{noLimit:true,ignoreRange:true}))out.push(active('dongguirenFengying/'+kind,'风影 · '+cardNames[kind]));if(c.has(s,'zhugejingYanzuo')&&own(p).length&&(p.turnMarks.yanzuoUses||0)<(p.marks.yanzuoLimit||1))out.push(active('zhugejingYanzuo','研作'));return out;}
export function* useSkill(c,s,id){if(id.startsWith('renwanJuanji/')){yield* juanji(c,s,id.split('/')[1]);return true;}if(id.startsWith('liujinliupeiJiusi/')){yield* jiusi(c,s,id.split('/')[1]);return true;}if(id.startsWith('dongguirenFengying/')){yield* fengying(c,s,id.split('/')[1]);return true;}const action={guanyueFenhui:fenhui,zhangjinyunJijiao:jijiao,zhugejingYanzuo:yanzuo}[id];if(!action)return false;yield* action(c,s);return true;}
export function respondOptions(c,s,kind,opts={}){const out=[],mode=opts.forUse||opts.useDodge?'use':'respond',names=kind==='tao'&&opts.selfWine?['tao','jiu']:[kind];if(mode==='use'&&!opts.provider&&c.has(s,'liujinliupeiJiusi')&&!perTurn(c,s).jiusiUsed)for(const k of names)if(['sha','shan','tao','jiu'].includes(k))out.push(active('liujinliupeiJiusi/'+k,'纠思 · '+cardNames[k]));if(mode==='use'&&!opts.provider&&c.has(s,'dongguirenFengying')&&fengyingCost(c,s).length)for(const k of names)if(fengyingNames(c,s).includes(k))out.push(active('dongguirenFengying/'+k,'风影 · '+cardNames[k]));return out;}
export function* respondSkill(c,s,kind,value){if(value.startsWith('skill:liujinliupeiJiusi/'))return yield* jiusi(c,s,value.split('/')[1],true);if(value.startsWith('skill:dongguirenFengying/'))return yield* fengying(c,s,value.split('/')[1],true);return null;}
export function ignoresCardLimit(c,s,t,k){return !!k?.fengyingUnlimited||mats(k).some(m=>c.p(s).marks.xingmenCards?.includes(m.id));}
export function freeSlash(c,s,k){return ignoresCardLimit(c,s,null,k);}
export function ignoreSlashRange(c,s,t,k){return !!k?.fengyingUnlimited;}
export function publicState(game,p){return {marks:[...(p.marks.fenhuiUsed?['奋恚已用']:[]),...(p.marks.jiao?['绞 '+p.marks.jiao]:[]),...(p.marks.caixiaDebt?['才瑕待用牌 '+p.marks.caixiaDebt]:[]),...(p.marks.yanzuoLimit?['研作次数 '+p.marks.yanzuoLimit]:[]),...(p.marks.luochongCap!=null?['落宠上限 '+p.marks.luochongCap]:[])],piles:p.piles?.yanzuo?.length?[{name:'研作',cards:p.piles.yanzuo}]:[]};}
export function* heroHook(c,event,s,d={}){const p=c.p(s),card=d.card;
 if(event==='gameStart'){if(c.has(s,'dongguirenLianzhi'))yield* lianzhi(c,s);if(c.has(s,'xujingShangyu'))yield* shangyu(c,s);}
 if(event==='turnBeginning'){c.g.fengyingSnapshot=[...new Set(c.g.discard.filter(k=>black(k)&&['basic','trick'].includes(cardInfo(k.kind)?.type)).map(k=>k.kind))];for(const t of owners(c,'guanyueShouzhi'))perTurn(c,t).shouzhiStart=c.p(t).hand.length;if(c.g.zhonglingRound!==c.g.round){c.g.zhonglingRound=c.g.round;for(const t of owners(c,'tengfanglanLuochong'))yield* luochong(c,t);}}
 if(event==='preparePhase'){if(c.has(s,'zhoubuyiSilun'))yield* silun(c,s);if(c.has(s,'zhangjinyunHuizhi'))yield* huizhi(c,s);if(c.has(s,'dongguirenLingfang')){c.voice(s,'dongguirenLingfang');p.marks.jiao=(p.marks.jiao||0)+1;}}
 if(event==='enterPlayPhase'){delete p.turnMarks.juanjiOptions;delete p.turnMarks.yanzuoUses;}
 if(event==='beforePhase'&&d.phase==='discard'&&c.has(s,'tengfanglanAichen')&&c.g.deck.length>40)d.skip=true;
 if(['damageLanded','recovered','hpLost','maxHpChanged'].includes(event)&&c.has(s,'renwanRenshuang')){const previous=p.marks.renshuangHp;p.marks.renshuangHp=p.hp;if(p.hp===1&&previous!==1)yield* renshuang(c,s);}
 if(event==='beforeUseCommit'&&card){if(mats(card).some(k=>p.marks.xingmenCards?.includes(k.id)))card.xingmenNoResponse=true;if(mats(card).some(k=>p.marks.jijiaoNoWuxie?.includes(k.id))){card.jijiaoPreviousNoWuxie=card.noWuxie;card.jijiaoApplied=true;card.noWuxie=true;}}
 if(event==='useCard'&&card){if(p.marks.caixiaDebt>0)p.marks.caixiaDebt--;if(card.xingmenNoResponse){d.noResponse=true;d.noShaCount=true;}if(c.has(s,'liujinliupeiQixin')&&cardInfo(card.kind)?.type==='basic'&&!card.qixinGenerated)yield* qixinDraw(c,s);if(c.has(s,'zhangjinyunJijiao')&&cardInfo(card.kind)?.type==='trick')(p.marks.jijiaoCards??=[]).push(...mats(card).map(k=>k.id));}
 if(event==='targetsSpecified'&&card){if(c.has(s,'guanyueFenhui')){const counts=p.marks.fenhuiTargetCounts??={};for(const t of d.targets)counts[t]=(counts[t]||0)+1;}for(const t of d.targets){if(c.has(t,'tengfanglanAichen')&&c.g.deck.length<40&&card.suit==='spade'){if(!card.aichenBlocked){card.aichenBlocked=true;card.aichenPrevious=card.cannotRespondSeats;}card.cannotRespondSeats=[...new Set([...(card.cannotRespondSeats||[]),t])];}if(t!==s&&c.has(t,'zhugejingZuyin')&&(card.kind==='sha'||cardInfo(card.kind)?.type==='trick')){const matched=pile(c,t,'yanzuo').filter(k=>k.kind===card.kind);c.voice(t,'zhugejingZuyin');if(matched.length){d.ineffectiveTargets??=[];d.ineffectiveTargets.push(...d.targets);for(const k of matched){c.remove(k);c.discard(k);}yield* c.flush();}else{c.p(t).marks.yanzuoLimit=Math.min(3,(c.p(t).marks.yanzuoLimit||1)+1);const pool=[...c.g.deck,...c.g.discard].filter(k=>k.kind===card.kind);if(pool.length){c.toPile(t,'yanzuo',[pool[c.random(pool.length)]]);yield* c.flush();}}}}}
 if(event==='beforeDamage'){for(const owner of Object.keys(p.marks.henSources||{})){if(p.marks.henSources[owner]>0&&c.p(Number(owner)).alive){p.marks.henSources[owner]--;d.amount++;}}}
 if(event==='damageLanded'&&d.source!=null)perTurn(c,d.source).zhonglingDamage=(perTurn(c,d.source).zhonglingDamage||0)+d.amount;
 if(event==='afterDealDamage'||event==='afterDamage')if(c.has(s,'xujingCaixia'))yield* caixia(c,s);
 if(event==='afterDealDamage'&&card?.kind==='sha')for(const owner of owners(c,'xujingShangyu'))if(mats(card).some(k=>k.id===c.p(owner).marks.shangyuCard)){c.voice(owner,'xujingShangyu');c.draw(owner,1);c.draw(s,1);yield* c.flush();}
 if(event==='afterDamage'&&c.has(s,'zhoubuyiSilun'))yield* silun(c,s);
 if(event==='cardsDrawn'){if(c.has(s,'guanyueXingmen')&&d.cards.length>1)(p.marks.xingmenCards??=[]).push(...d.cards.map(k=>k.id));if(c.has(s,'liujinliupeiQixin')&&d.cards.length===2&&!p.turnMarks.qixinDrawing)yield* qixinUse(c,s);}
 if(event==='loseCards'){if(p.marks.xingmenCards)p.marks.xingmenCards=p.marks.xingmenCards.filter(id=>!d.cards.some(k=>k.id===id));if(p.marks.jijiaoNoWuxie)p.marks.jijiaoNoWuxie=p.marks.jijiaoNoWuxie.filter(id=>!d.cards.some(k=>k.id===id));}
 if(event==='cardsDiscarded'&&c.has(s,'zhangjinyunJijiao'))(p.marks.jijiaoCards??=[]).push(...d.cards.filter(k=>cardInfo(k.kind)?.type==='trick').map(k=>k.id));
 if(event==='cardsEnteredDiscard')for(const owner of owners(c,'xujingShangyu')){const k=d.cards.find(k=>k.id===c.p(owner).marks.shangyuCard&&c.g.discard.some(v=>v.id===k.id));if(!k)continue;const taken=perTurn(c,owner).shangyuRecipients??=[],choices=c.alive().filter(t=>!taken.includes(t));if(!choices.length)continue;const t=yield* seat(c,owner,choices,'赏誉 · 将入弃牌堆的杀交给本回合未获得过的角色');taken.push(t);c.voice(owner,'xujingShangyu');c.remove(k);c.gain(t,k);yield* c.flush();}
 if(event==='dying'&&c.has(s,'dongguirenLianzhi')&&c.p(p.marks.lianzhiTarget)?.alive&&!perTurn(c,s).lianzhi){perTurn(c,s).lianzhi=true;c.voice(s,'dongguirenLianzhi');yield* c.recover(s);c.draw(s,1);c.draw(p.marks.lianzhiTarget,1);yield* c.flush();}
 if(event==='quitDying'||event==='death')yield* henAwake(c,s);
 if(event==='death'){for(const owner of owners(c,'dongguirenLianzhi'))if(c.p(owner).marks.lianzhiTarget===s){const t=yield* seat(c,owner,others(c,owner),'连枝 · 可与你共同获得受责的角色',true);if(t!=null){grant(c,owner,'dongguirenShouze');grant(c,t,'dongguirenShouze');c.p(t).marks.jiao=(c.p(t).marks.jiao||0)+Math.max(1,c.p(owner).marks.jiao||0);}}}
 if(event==='death'||event==='deckShuffled')for(const owner of owners(c,'zhangjinyunJijiao'))c.p(owner).turnMarks.jijiaoReset=true;
 if(event==='cardFinished'&&card){if(card.aichenBlocked){card.cannotRespondSeats=card.aichenPrevious;delete card.aichenPrevious;delete card.aichenBlocked;}if(card.jijiaoApplied){card.noWuxie=card.jijiaoPreviousNoWuxie;delete card.jijiaoPreviousNoWuxie;delete card.jijiaoApplied;}delete card.xingmenNoResponse;delete card.qixinGenerated;for(const owner of owners(c,'dongguirenLingfang'))if(black(card)&&(s===owner?d.targets.some(t=>t!==owner):d.targets.includes(owner))){c.voice(owner,'dongguirenLingfang');c.p(owner).marks.jiao=(c.p(owner).marks.jiao||0)+1;}}
 if(event==='endPhase'){if(!perTurn(c,s).zhonglingDamage)for(const owner of owners(c,'zhoubuyiShiji'))yield* shiji(c,owner,s);if(c.has(s,'dongguirenShouze')){c.voice(s,'dongguirenShouze');p.marks.jiao=Math.max(0,(p.marks.jiao||0)-1);const pool=c.g.discard.filter(black);if(pool.length){const k=pool[c.random(pool.length)];c.remove(k);c.gain(s,k);yield* c.flush();}yield* c.loseHp(s);}if(c.has(s,'zhugejingBijian')&&pile(c,s,'yanzuo').length>=c.alive().length){c.voice(s,'zhugejingBijian');for(const k of [...pile(c,s,'yanzuo')]){c.remove(k);c.discard(k);}yield* c.flush();const t=yield* seat(c,s,c.alive(),'辟剑 · 造成2点伤害');yield* damage(c,s,t,2);}}
 if(event==='turnEnd'){for(const owner of owners(c,'guanyueShouzhi'))yield* shouzhi(c,owner);for(const owner of owners(c,'zhangjinyunJijiao'))if(c.p(owner).turnMarks.jijiaoReset){delete c.p(owner).turnMarks.jijiaoReset;delete c.p(owner).marks.jijiaoUsed;}}
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "renwanJuanji": [
    "turnMarks.juanjiOptions"
  ],
  "renwanRenshuang": [
    "marks.renshuangRound"
  ],
  "guanyueShouzhi": [
    "marks.shouzhiOptional"
  ],
  "guanyueFenhui": [
    "marks.fenhuiUsed"
  ],
  "liujinliupeiQixin": [
    "marks.annualTurn.qixinUses"
  ],
  "liujinliupeiJiusi": [
    "marks.annualTurn.jiusiUsed"
  ],
  "zhoubuyiShiji": [
    "marks.shijiRound"
  ],
  "zhoubuyiSilun": [],
  "zhangjinyunHuizhi": [],
  "zhangjinyunJijiao": [
    "marks.jijiaoUsed",
    "marks.jijiaoCards",
    "turnMarks.jijiaoReset"
  ],
  "tengfanglanLuochong": [
    "marks.luochongCap"
  ],
  "tengfanglanAichen": [],
  "dongguirenLianzhi": [
    "marks.lianzhiTarget",
    "marks.annualTurn.lianzhi"
  ],
  "dongguirenLingfang": [
    "marks.jiao"
  ],
  "dongguirenFengying": [
    "marks.annualTurn.fengyingUsed"
  ],
  "xujingShangyu": [
    "marks.shangyuCard",
    "marks.annualTurn.shangyuRecipients"
  ],
  "xujingCaixia": [
    "marks.caixiaDebt"
  ],
  "zhugejingYanzuo": [
    "marks.yanzuoLimit",
    "turnMarks.yanzuoUses"
  ],
  "zhugejingZuyin": [],
  "zhugejingBijian": [],
  "guanyueXingmen": [
    "marks.xingmenCards"
  ],
  "dongguirenShouze": []
};
