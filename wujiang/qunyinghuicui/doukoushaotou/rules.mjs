import {cardInfo,cardNames,damage,isRed,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const suits=['spade','heart','club','diamond'],slots=['weapon','armor','defhorse','offhorse','treasure'];
const black=k=>k?.color==='black'||['spade','club'].includes(k?.suit),color=k=>isRed(k)?'red':black(k)?'black':'none';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand'),mats=k=>k?.subcards||(k?.id?[k]:[]),costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id],pile=(c,s,key)=>c.p(s).piles?.[key]||[];
const basicTrick=k=>['basic','trick'].includes(cardInfo(k?.kind)?.type),harmful=k=>['sha','juedou','huogong','nanman','wanjian','shandian'].includes(k?.kind);
const names=Object.keys(cardNames).filter(kind=>basicTrick({kind}));
function round(c,s,key){const p=c.p(s);if(!p.marks[key]||p.marks[key].round!==c.g.round)p.marks[key]={round:c.g.round,used:false};return p.marks[key];}
function phase(c,s){const states=perTurn(c,s).caoyuanPhases??={},key=c.g.phaseId??c.g.phase;return states[key]??={};}
function grant(c,s,id){const p=c.p(s);if(!(p.extraSkills??=[]).includes(id))p.extraSkills.push(id);p.disabledSkills=p.disabledSkills?.filter(k=>k!==id);}
function neighbors(c,s){const a=c.order(s);return [...new Set([a[1],a.at(-1)])].filter(t=>t!=null&&t!==s);}
function randomCards(c,n,filter){const pool=c.g.deck.filter(filter),out=[];while(out.length<n&&pool.length){const k=pool.splice(c.random(pool.length),1)[0];c.remove(k);out.push(k);}return out;}
function* wangzi(c,s,t){if(round(c,s,'wangziRound').used)return;const cards=yield* many(c,s,costs(c,s),'望资 · 可弃置至多五张牌',0,5);if(!cards.length)return;round(c,s,'wangziRound').used=true;c.voice(s,'houzhaoningWangzi');discard(c,cards,s);yield* c.flush();const got=randomCards(c,cards.length,black);(c.p(t).turnMarks.wangziGifts??=[]).push({owner:s,ids:got.map(k=>k.id)});c.gain(t,...got);yield* c.flush();}
function* herong(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'和戎 · 展示一名角色的手牌'),a=yield* zone(c,s,t,'和戎 · 展示的牌',{equip:false,gain:true});show(c,t,[a]);yield* c.flush();if(!p.hand.length||!c.p(t).hand.some(k=>k.id===a.id))return;const b=yield* pick(c,s,p.hand,'和戎 · 选择交换的手牌'),same=category(face(c,s,b))===category(face(c,t,a));p.turnMarks.houzhaoningHerong=true;c.voice(s,'houzhaoningHerong');c.remove(a,s);c.remove(b,s);c.gain(s,a);c.gain(t,b);yield* c.flush();if(same){p.marks.herongPrevent=true;for(const u of [s,t])c.gain(u,...randomCards(c,1,k=>cardInfo(k.kind)?.type==='equip'));yield* c.flush();}else{for(let n=0;n<2&&field(c,s,t).length;n++){const k=yield* zone(c,s,t,'和戎 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();}if(c.p(t).alive)yield* damage(c,s,t);}}
function huashangCount(c,s){return new Set(c.p(s).equip.map(k=>face(c,s,k).suit).filter(Boolean)).size;}
function* huashangFill(c,s){const n=huashangCount(c,s)-c.p(s).hand.length;if(n>0){c.voice(s,'cuilingyiHuashang');c.draw(s,n);yield* c.flush();}}
function* putClothes(c,s,k){const available=slots.filter(v=>c.slotAvailable(s,v));if(!available.length)return;const natural=cardInfo(k.kind)?.slot,slot=natural&&available.includes(natural)?natural:yield* c.choose(s,'华裳 · 选择放置的装备栏',available.map(value=>({value,label:{weapon:'武器',armor:'防具',defhorse:'防御坐骑',offhorse:'进攻坐骑',treasure:'宝物'}[value]})));const old=c.p(s).equip.filter(v=>c.equipmentSlot(v)===slot);if(old.length>=(c.equipmentCapacity?.(s,slot)||1)){const replacement=yield* pick(c,s,old,'华裳 · 选择替换的装备');c.discard(replacement,s);}c.remove(k);c.placeFieldCard(s,'equip',{...c.printed(k),slotOverride:slot});yield* c.flush();}
function* huashangPlace(c,s,card){const pool=c.p(s).hand.filter(k=>face(c,s,k).suit===card.suit&&cardInfo(k.kind)?.type!=='equip');if(!slots.some(v=>c.slotAvailable(s,v)))return;const k=yield* pick(c,s,pool,'华裳 · 可将同花色非装备手牌置入装备区',true);if(k){c.voice(s,'cuilingyiHuashang');yield* putClothes(c,s,k);}}
function* yuzhi(c,s,card){const p=c.p(s),pool=p.equip.filter(k=>c.canDiscard(s,s,k)),opts=[{value:'boost',label:'令此杀伤害+1'}];if(!p.marks.yuzhiUsed&&pool.length)opts.unshift({value:'dodge',label:'弃一张装备，于此杀结算中视为使用一张闪'});const choice=yield* c.choose(s,'逾制 · 选择一项',opts);c.voice(s,'cuilingyiYuzhi');if(choice==='boost')(card.yuzhiBoost??={})[s]=((card.yuzhiBoost||{})[s]||0)+1;else{p.marks.yuzhiUsed=true;const k=yield* pick(c,s,pool,'逾制 · 弃置的装备');c.discard(k,s);(card.yuzhiDodges??={})[s]=((card.yuzhiDodges||{})[s]||0)+1;yield* c.flush();}}
function* fuhui(c,s,kind,response=false){const pool=c.p(s).hand;if(pool.length<2)return null;const chosen=yield* many(c,s,pool,'赋绘 · 选择两张手牌',2,2),key=chosen.map(k=>face(c,s,k).suit||'none').sort().join('/'),state=perTurn(c,s),k=virtual(kind,chosen);const confirm=function*(){(state.fuhuiNames??=[]).push(kind);const pairs=state.fuhuiPairs??=[],fresh=!pairs.includes(key);if(fresh)pairs.push(key);k.fuhuiDraw=fresh;k.fuhuiOwner=s;c.voice(s,'xuwenFuhui');for(const m of chosen)c.remove(m);return true;};if(response){yield* confirm();return k;}yield* useCard(c,s,k,{cancellable:true,confirmUse:confirm});}
function* fuhuiDraw(c,s,card){if(card.fuhuiDraw&&card.fuhuiOwner===s){delete card.fuhuiDraw;if(yield* ask(c,s,'赋绘 · 本回合首次花色组合，可摸一张牌？')){c.draw(s,1);yield* c.flush();}}}
function* mohua(c,s,t){const records=perTurn(c,t).mohuaRecords||[];if(round(c,s,'mohuaRound').used||!records.length||!(yield* ask(c,s,'摹画 · 依次视为该角色使用其出牌阶段的牌？')))return;round(c,s,'mohuaRound').used=true;c.voice(s,'xuwenMohua');for(const rec of [...records]){if(!c.p(s).alive||!c.p(t).alive)break;const k=virtual(rec.kind,[],rec.nature);if(!playable(c,t,k,{noLimit:true}))continue;if(!(yield* ask(c,s,'摹画 · 可使用【'+cardNames[k.kind]+'】？')))continue;let overlap=0;yield* useCard(c,s,k,{user:t,controller:s,noLimit:true,cancellable:true,confirmUse:function*(targets){overlap=targets.filter(u=>rec.targets.includes(u)).length;return true;}});if(overlap&&c.p(s).alive){c.draw(s,overlap);yield* c.flush();}}}
function wuyanTargets(c,s){return c.alive().filter(t=>c.gender(t)==='male'&&others(c,s).some(u=>u!==t));}
function* wuyan(c,s){if(phase(c,s).disabled)return;const male=yield* seat(c,s,wuyanTargets(c,s),'妩艳 · 选择男性角色',true);if(male==null)return;const t=yield* seat(c,s,others(c,s).filter(t=>t!==male),'妩艳 · 选择其用牌的目标');c.voice(s,'caoyuanWuyan');const opts={target:t,noLimit:true,ignoreRange:true,cancellable:true},pool=c.p(male).hand.filter(k=>!['tao','jiu','wuzhong','shan','wuxie'].includes(face(c,male,k).kind)&&cardInfo(k.kind)?.type!=='equip'&&playable(c,male,face(c,male,k),opts)),k=yield* pick(c,male,pool,'妩艳 · 可对指定角色使用一张手牌',true);let used=false,hurt=false;if(k){const shown=face(c,male,k);shown.wuyanTrack={damaged:false};yield* useCard(c,male,shown,{...opts,confirmUse:function*(targets){if(!targets.includes(t))return false;used=true;return true;}});hurt=shown.wuyanTrack.damaged;delete shown.wuyanTrack;}if(used&&c.p(s).alive){c.draw(s,2);yield* c.flush();}if((!used||!hurt)&&c.p(male).alive&&(yield* ask(c,s,'妩艳 · 令其失去1点体力，并使此技能本阶段失效？'))){phase(c,s).disabled=true;yield* c.loseHp(male);}}
function* zhanyu(c,s){const k=yield* pick(c,s,c.p(s).hand,'占欲 · 可展示一张手牌',true);if(!k)return;c.voice(s,'caoyuanZhanyu');const suit=face(c,s,k).suit;show(c,s,[k]);yield* c.flush();const dropped=[];for(const t of others(c,s)){const pool=c.p(t).hand.filter(k=>face(c,t,k).suit===suit&&c.canDiscard(t,t,k));if(pool.length){const m=pool[c.random(pool.length)];c.discard(m,t);dropped.push(m);yield* c.flush();}}const got=yield* pick(c,s,dropped.filter(k=>c.g.discard.some(m=>m.id===k.id)),'占欲 · 可获得其中一张弃牌',true);if(got){c.remove(got);c.gain(s,got);yield* c.flush();}}
function* linghui(c,s){if(!(yield* ask(c,s,'灵慧 · 观看牌堆顶三张牌？')))return;c.voice(s,'bailingyunLinghui');const cards=Array.from({length:3},()=>c.takeTop()).filter(Boolean),k=yield* pick(c,s,cards.filter(k=>playable(c,s,k,{fromPile:cards,noLimit:true})),'灵慧 · 可使用其中一张牌',true);if(k)yield* useCard(c,s,k,{fromPile:cards,noLimit:true,cancellable:true});const left=cards.filter(k=>!c.isPlaced(k.id)),gain=left.length?left.splice(c.random(left.length),1)[0]:null;if(gain)c.gain(s,gain);c.g.deck.push(...left.reverse());yield* c.flush();}
function* xiace(c,s,damaged){const state=perTurn(c,s);if(damaged){if(state.xiaceBan)return;const t=yield* seat(c,s,others(c,s),'黠策 · 可令一名其他角色非锁定技本回合失效',true);if(t==null)return;state.xiaceBan=true;c.p(t).turnMarks.xiaceBanned=true;c.voice(s,'bailingyunXiace');}else if(!state.xiaceHeal&&costs(c,s).length){const k=yield* pick(c,s,costs(c,s),'黠策 · 可弃一张牌回复1点体力',true);if(k){state.xiaceHeal=true;c.voice(s,'bailingyunXiace');c.discard(k,s);yield* c.flush();yield* c.recover(s);}}}
function* yuxin(c,s,t){const p=c.p(s);if(p.marks.yuxinUsed||t!==s&&p.hp<=c.p(t).hp||!(yield* ask(c,s,'御心 · 将濒死角色体力回复至'+(s===t?1:p.hp)+'？')))return;p.marks.yuxinUsed=true;c.voice(s,'bailingyunYuxin');yield* c.recover(t,(s===t?1:p.hp)-c.p(t).hp);}
function* caizhuang(c,s){const cards=yield* many(c,s,costs(c,s),'彩妆 · 弃置任意张牌',1);if(!cards.length)return;c.p(s).turnMarks.duanqiaoxiaoCaizhuang=true;c.voice(s,'duanqiaoxiaoCaizhuang');const n=new Set(cards.map(k=>face(c,s,k).suit).filter(Boolean)).size;discard(c,cards,s);yield* c.flush();while(c.p(s).alive&&new Set(c.p(s).hand.map(k=>face(c,s,k).suit).filter(Boolean)).size<n){if(!c.draw(s,1).length)break;yield* c.flush();}}
function* huayi(c,s){if(!(yield* ask(c,s,'华衣 · 判定并获得直到下回合的效果？')))return;c.voice(s,'duanqiaoxiaoHuayi');const k=yield* judge(c,s,'华衣');c.p(s).marks.huayiColor=color(k);yield* c.flush();}
function* jieyuan(c,s,d,offense){const other=offense?d.target:d.source;if(other==null||other===s||!c.p(other)?.alive)return;const mods=c.p(s).marks.fenxinMods||[];if(!mods.includes(offense?'rebel':'loyalist')&&c.p(other).hp<c.p(s).hp)return;const pool=(mods.includes('spy')?own(c.p(s)):c.p(s).hand).filter(k=>c.canDiscard(s,s,k)&&(mods.includes('spy')||(offense?black(face(c,s,k)):isRed(face(c,s,k))))),k=yield* pick(c,s,pool,'竭缘 · 可弃牌令此伤害'+(offense?'+1':'-1'),true);if(k){c.voice(s,'lingjuJieyuan');c.discard(k,s);d.amount+=offense?1:-1;yield* c.flush();}}
function* fenxin(c,s,role){const mods=c.p(s).marks.fenxinMods??=[];let key=({忠臣:'loyalist',反贼:'rebel',内奸:'spy',loyalist:'loyalist',rebel:'rebel',spy:'spy',renegade:'spy'})[role];if(!role){const choices=['loyalist','rebel','spy'].filter(v=>!mods.includes(v));if(!choices.length)return;key=yield* c.choose(s,'焚心 · 修改竭缘',choices.map(value=>({value,label:{loyalist:'减伤不受体力限制',rebel:'增伤不受体力限制',spy:'弃牌无颜色限制且可弃装备'}[value]})));}if(key&&!mods.includes(key)){mods.push(key);c.voice(s,'lingjuFenxin');}}
function posuoRecords(c,s){return c.p(s).marks.posuoCards||[];}
function* posuo(c,s,index){const rec=posuoRecords(c,s)[Number(index)],pool=c.p(s).hand.filter(k=>face(c,s,k).suit===rec.suit),k=yield* pick(c,s,pool,'婆娑 · 选择相同花色的手牌');yield* useCard(c,s,virtual(rec.kind,[k],rec.nature),{cancellable:true,confirmUse:function*(){(c.p(s).turnMarks.posuoSuits??=[]).push(rec.suit);c.voice(s,'tianshangyiPosuo');c.remove(k);return true;}});}
function* xiaoren(c,s,target){const state=perTurn(c,s);if(state.xiaorenUsed||!(yield* ask(c,s,'绡刃 · 判定并执行对应效果？')))return;state.xiaorenUsed=true;const serial=c.g.doukouDyingSerial||0;while(c.p(s).alive){c.voice(s,'tianshangyiXiaoren');const k=yield* judge(c,s,'绡刃');yield* c.flush();if(isRed(k)){const t=yield* seat(c,s,c.alive(),'绡刃 · 可令一名角色回复体力',true);if(t!=null){yield* c.recover(t);if(c.p(t).hp>=c.p(t).maxHp){c.draw(t,1);yield* c.flush();}}break;}if(!black(k)||!c.p(target)?.alive)break;const t=yield* seat(c,s,neighbors(c,target),'绡刃 · 选择受伤角色的相邻角色');if(t==null)break;yield* damage(c,s,t);target=t;if((c.g.doukouDyingSerial||0)!==serial||!(yield* ask(c,s,'绡刃 · 再次判定？')))break;}}
function* addWang(c,s){const existing=pile(c,s,'wang');if(existing.length>=c.g.players.length)return;const cards=randomCards(c,1,k=>cardInfo(k.kind)?.type!=='equip'&&!existing.some(v=>v.kind===k.kind));if(cards.length){c.toPile(s,'wang',cards);yield* c.flush();}}
function* liying(c,s,d){if(perTurn(c,s).liyingUsed||d.drawPhase)return;const pool=d.cards.filter(k=>c.p(s).hand.some(m=>m.id===k.id)),cards=yield* many(c,s,pool,'俐影 · 可交出本次获得的任意张牌',0);if(!cards.length||!others(c,s).length)return;const t=yield* seat(c,s,others(c,s),'俐影 · 选择获得牌的角色');perTurn(c,s).liyingUsed=true;c.voice(s,'ruijiLiying');give(c,s,t,cards);c.draw(s,1);yield* c.flush();if(c.g.turn===s)yield* addWang(c,s);}
function* lingyin(c,s){const all=pile(c,s,'wang');if(!all.length)return;const cards=yield* many(c,s,all,'铃音 · 可获得至多轮数张妄',0,Math.min(c.g.round||1,all.length));c.voice(s,'ruijiLingyin');for(const k of cards)c.remove(k);c.gain(s,...cards);const colors=new Set(pile(c,s,'wang').map(color));if(colors.size<=1)c.p(s).turnMarks.lingyinBoost=true;yield* c.flush();}
function lingyinCosts(c,s){return own(c.p(s)).filter(k=>['weapon','armor'].includes(cardInfo(face(c,s,k).kind)?.slot));}
function* lingyinDuel(c,s){const k=yield* pick(c,s,lingyinCosts(c,s),'铃音 · 武器或防具当决斗');yield* useCard(c,s,virtual('juedou',[k]),{cancellable:true,confirmUse:function*(){c.voice(s,'ruijiLingyin');c.remove(k);return true;}});}
function* mansi(c,s){const cards=[...c.p(s).hand];yield* useCard(c,s,virtual('nanman',cards),{cancellable:true,confirmUse:function*(){c.p(s).turnMarks.huamanMansi=true;c.voice(s,'huamanMansi');for(const k of cards)c.remove(k);return true;}});}
function* souying(c,s,source,d,offense){if(perTurn(c,s).souyingUsed||!costs(c,s).length)return;const materials=mats(d.card).filter(k=>!c.isPlaced(k.id));if(offense&&!materials.length)return;const k=yield* pick(c,s,costs(c,s),'薮影 · 可弃牌'+(offense?'收回此牌':'令此牌对你无效'),true);if(!k)return;perTurn(c,s).souyingUsed=true;c.voice(s,'huamanSouying');c.discard(k,s);d.ineffectiveTargets??=[];d.ineffectiveTargets.push(...(offense?d.targets:[s]));if(offense)c.gain(s,...materials);yield* c.flush();}
function* zhanyuan(c,s){const p=c.p(s);p.marks.zhanyuanAwake=true;c.voice(s,'huamanZhanyuan');p.maxHp++;yield* c.recover(s);const t=yield* seat(c,s,others(c,s).filter(t=>c.gender(t)==='male'),'战缘 · 可与一名男性共同获得系力',true);if(t!=null){grant(c,s,'huamanXili');grant(c,t,'huamanXili');(p.disabledSkills??=[]).push('huamanMansi');}}
function* xili(c,s,d){if(perTurn(c,s).xiliUsed)return;const k=yield* pick(c,s,costs(c,s),'系力 · 可弃牌增加伤害并与使用者各摸两张',true);if(!k)return;perTurn(c,s).xiliUsed=true;c.voice(s,'huamanXili');c.discard(k,s);d.amount++;c.draw(s,2);c.draw(d.source,2);yield* c.flush();}
function* wanchan(c,s){const t=yield* seat(c,s,c.alive(),'宛蝉 · 选择摸牌并可使用牌的角色');c.p(s).turnMarks.moqiongshuWanchan=true;c.voice(s,'moqiongshuWanchan');c.draw(t,Math.min(3,c.distance(s,t)));yield* c.flush();const opts={noLimit:true,ignoreRange:true,cancellable:true},pool=c.p(t).hand.filter(k=>basicTrick(face(c,t,k))&&playable(c,t,face(c,t,k),opts)),k=yield* pick(c,t,pool,'宛蝉 · 可使用一张基本或普通锦囊牌',true);if(!k)return;const shown=face(c,t,k);shown.wanchanExtra=true;try{yield* useCard(c,t,shown,opts);}finally{delete shown.wanchanExtra;}}
function* jiangzhi(c,s){if(!(yield* ask(c,s,'绛脂 · 判定并执行对应效果？')))return;c.voice(s,'moqiongshuJiangzhi');const k=yield* judge(c,s,'绛脂');yield* c.flush();if(isRed(k)){c.draw(s,3);yield* c.flush();}else if(black(k)){const t=yield* seat(c,s,others(c,s).filter(t=>field(c,s,t).length),'绛脂 · 选择弃牌角色',true);if(t==null)return;for(let n=0;n<2&&field(c,s,t).length;n++){const m=yield* zone(c,s,t,'绛脂 · 弃置一张牌');if(m)c.discard(m,s);yield* c.flush();}}}
function* xialei(c,s){const state=perTurn(c,s),n=3-(state.xialeiUses||0);if(n<=0||!(yield* ask(c,s,'霞泪 · 观看牌堆顶'+n+'张并获得一张？')))return;state.xialeiUses=(state.xialeiUses||0)+1;c.voice(s,'xuelingyunXialei');const cards=Array.from({length:n},()=>c.takeTop()).filter(Boolean);if(!cards.length)return;const k=yield* pick(c,s,cards,'霞泪 · 选择获得的牌');c.gain(s,k);const rest=cards.filter(v=>v.id!==k.id),bottom=yield* many(c,s,rest,'霞泪 · 可置于牌堆底的牌',0);c.g.deck.unshift(...bottom);c.g.deck.push(...rest.filter(v=>!bottom.includes(v)).reverse());yield* c.flush();}
function* anzhi(c,s){if(perTurn(c,s).anzhiDisabled||!(yield* ask(c,s,'暗织 · 进行判定？')))return;c.voice(s,'xuelingyunAnzhi');const k=yield* judge(c,s,'暗织');yield* c.flush();if(isRed(k))perTurn(c,s).xialeiUses=0;else if(black(k)){perTurn(c,s).anzhiDisabled=true;const pool=c.g.discard.filter(k=>c.g.doukouDiscard?.ids.includes(k.id));if(pool.length<2)return;const t=yield* seat(c,s,c.alive().filter(t=>t!==c.g.turn),'暗织 · 可令一名非当前回合角色获得两张弃牌',true);if(t==null)return;const cards=yield* many(c,s,pool,'暗织 · 选择本回合进入弃牌堆的两张牌',2,2);for(const k of cards)c.remove(k);c.gain(t,...cards);yield* c.flush();}}
function* qirang(c,s){if(!(yield* ask(c,s,'祈禳 · 获得牌堆中的一张锦囊牌？')))return;c.voice(s,'zhugeguoQirang');const cards=randomCards(c,1,k=>category(k)==='trick');(perTurn(c,s).qirangCards??=[]).push(...cards.filter(k=>cardInfo(k.kind)?.type==='trick').map(k=>k.id));c.gain(s,...cards);yield* c.flush();}
function* zhongjian(c,s){const p=c.p(s),limit=p.turnMarks.caishiDouble?2:1,t=yield* seat(c,s,c.alive().filter(t=>!p.turnMarks.caishiDouble||!p.turnMarks.zhongjianTargets?.includes(t)),'忠鉴 · 选择角色'),which=yield* c.choose(s,'忠鉴 · 选择下一次触发条件',[{value:'deal',label:'造成伤害后弃两张牌'},{value:'take',label:'受到伤害后摸两张牌'}]);p.turnMarks.xinxianyingZhongjian=(p.turnMarks.xinxianyingZhongjian||0)+1;(p.turnMarks.zhongjianTargets??=[]).push(t);(c.p(t).marks.zhongjianEffects??=[]).push({owner:s,which});c.voice(s,'xinxianyingZhongjian');}
function* zhongjianResolve(c,s,which){const list=c.p(s).marks.zhongjianEffects||[],matching=list.filter(v=>v.which===which);c.p(s).marks.zhongjianEffects=list.filter(v=>v.which!==which);for(const {owner}of matching){if(!c.p(owner)?.alive)continue;if(which==='deal'){const pool=costs(c,s),n=Math.min(2,pool.length);discard(c,yield* many(c,s,pool,'忠鉴 · 弃置两张牌',n,n),s);}else c.draw(s,2);c.draw(owner,1);yield* c.flush();}}
function* caiyun(c,s){const t=yield* seat(c,s,others(c,s),'才韵 · 选择一名其他角色'),type=yield* c.choose(s,'才韵 · 指定牌的类别',['basic','trick','equip'].map(value=>({value,label:{basic:'基本牌',trick:'锦囊牌',equip:'装备牌'}[value]})));c.p(s).turnMarks.luwenyiCaiyun=true;c.voice(s,'luwenyiCaiyun');for(const u of [s,t]){(c.p(u).marks.caiyunEffects??=[]).push({owner:s,type,used:0});c.gain(u,...randomCards(c,1,k=>category(k)===type));}yield* c.flush();}
function* xiaoyin(c,s){if(!(yield* ask(c,s,'硝引 · 亮出牌堆顶并分配黑色牌？')))return;c.voice(s,'malingliXiaoyin');const n=c.alive().filter(t=>c.distance(s,t)<=1).length,cards=Array.from({length:n},()=>c.takeTop()).filter(Boolean);show(c,s,cards);const red=cards.filter(isRed);c.gain(s,...red);yield* c.flush();let rest=cards.filter(k=>!red.includes(k)),selected=yield* many(c,s,rest.filter(black),'硝引 · 选择分配的黑色牌',0,Math.min(rest.filter(black).length,others(c,s).length));if(selected.length){const targets=[],first=yield* seat(c,s,others(c,s),'硝引 · 选择连续角色的起点');targets.push(first);while(targets.length<selected.length){const available=[...new Set(targets.flatMap(t=>neighbors(c,t)))].filter(t=>t!==s&&!targets.includes(t));if(!available.length)break;targets.push(yield* seat(c,s,available,'硝引 · 继续选择相邻角色'));}for(const t of targets){const k=yield* pick(c,s,selected,'硝引 · 放在'+c.name(t)+'武将牌上的牌');selected=selected.filter(v=>v.id!==k.id);rest=rest.filter(v=>v.id!==k.id);c.toPile(t,'xiaoyin',[k]);yield* c.flush();}}for(const k of rest)c.discard(k);yield* c.flush();}
function* xiaoyinDamage(c,target,d){const source=d.source,all=pile(c,target,'xiaoyin');if(source==null||!c.p(source)?.alive||!all.length)return;if(d.nature==='fire'){const pool=costs(c,source).filter(k=>all.some(v=>category(v)===category(face(c,source,k)))),k=yield* pick(c,source,pool,'硝引 · 可弃同类别牌增伤并随机移去一张硝引',true);if(!k)return;const type=category(face(c,source,k));c.discard(k,source);const matching=all.filter(k=>category(k)===type),removed=matching[c.random(matching.length)];c.remove(removed);c.discard(removed);d.amount++;yield* c.flush();}else{const k=yield* pick(c,source,all,'硝引 · 可获得一张硝引并改为火焰伤害',true);if(k){c.remove(k);c.gain(source,k);d.nature='fire';yield* c.flush();}}}
function* huahuo(c,s){const k=yield* pick(c,s,c.p(s).hand.filter(k=>isRed(face(c,s,k))),'花火 · 选择红色手牌当火杀');const card=virtual('sha',[k],'fire');card.huahuo=true;yield* useCard(c,s,card,{noLimit:true,cancellable:true,confirmUse:function*(){c.p(s).turnMarks.malingliHuahuo=true;c.voice(s,'malingliHuahuo');c.remove(k);return true;}});}
export const extraSkillTexts={huamanXili:'系力：每回合限一次，当拥有此技能的其他角色于其回合内对另一名其他角色造成伤害时，你可以弃置一张牌，令此伤害+1，然后你与其各摸两张牌。'};
export function activeSkills(c,s){const p=c.p(s),out=[];if(ready(c,s,'houzhaoningHerong')&&p.hand.length&&others(c,s).some(t=>c.p(t).hand.length))out.push(active('houzhaoningHerong','和戎'));if(c.has(s,'xuwenFuhui')&&p.hand.length>=2)for(const kind of names)if(!perTurn(c,s).fuhuiNames?.includes(kind)&&playable(c,s,virtual(kind)))out.push(active('xuwenFuhui/'+kind,'赋绘 · '+cardNames[kind]));if(c.has(s,'caoyuanWuyan')&&!phase(c,s).disabled&&wuyanTargets(c,s).length)out.push(active('caoyuanWuyan','妩艳'));if(ready(c,s,'duanqiaoxiaoCaizhuang')&&costs(c,s).length)out.push(active('duanqiaoxiaoCaizhuang','彩妆'));if(c.has(s,'tianshangyiPosuo')&&!p.turnMarks.posuoDamaged)for(const [i,rec]of posuoRecords(c,s).entries())if(!p.turnMarks.posuoSuits?.includes(rec.suit)&&p.hand.some(k=>face(c,s,k).suit===rec.suit)&&playable(c,s,virtual(rec.kind,[],rec.nature)))out.push(active('tianshangyiPosuo/'+i,'婆娑 · '+rec.suit+' '+cardNames[rec.kind]));if(c.has(s,'ruijiLingyin')&&p.turnMarks.lingyinBoost&&lingyinCosts(c,s).length&&playable(c,s,virtual('juedou')))out.push(active('ruijiLingyin','铃音 · 决斗'));if(ready(c,s,'huamanMansi')&&p.hand.length&&playable(c,s,virtual('nanman',p.hand)))out.push(active('huamanMansi','蛮嗣'));if(ready(c,s,'moqiongshuWanchan'))out.push(active('moqiongshuWanchan','宛蝉'));if(c.has(s,'xuelingyunAnzhi')&&!perTurn(c,s).anzhiDisabled)out.push(active('xuelingyunAnzhi','暗织'));if(c.has(s,'xinxianyingZhongjian')&&(p.turnMarks.xinxianyingZhongjian||0)<(p.turnMarks.caishiDouble?2:1)&&c.alive().some(t=>!p.turnMarks.caishiDouble||!p.turnMarks.zhongjianTargets?.includes(t)))out.push(active('xinxianyingZhongjian','忠鉴'));if(ready(c,s,'luwenyiCaiyun')&&others(c,s).length)out.push(active('luwenyiCaiyun','才韵'));if(ready(c,s,'malingliHuahuo')&&p.hand.some(k=>isRed(face(c,s,k)))&&playable(c,s,virtual('sha',[],'fire'),{noLimit:true}))out.push(active('malingliHuahuo','花火'));return out;}
export function* useSkill(c,s,id){if(id.startsWith('xuwenFuhui/')){yield* fuhui(c,s,id.split('/')[1]);return true;}if(id.startsWith('tianshangyiPosuo/')){yield* posuo(c,s,id.split('/')[1]);return true;}const fn={houzhaoningHerong:herong,caoyuanWuyan:wuyan,duanqiaoxiaoCaizhuang:caizhuang,ruijiLingyin:lingyinDuel,huamanMansi:mansi,moqiongshuWanchan:wanchan,xuelingyunAnzhi:anzhi,xinxianyingZhongjian:zhongjian,luwenyiCaiyun:caiyun,malingliHuahuo:huahuo}[id];if(!fn)return false;yield* fn(c,s);return true;}
export function respondOptions(c,s,kind,opts={}){if(!c.has(s,'xuwenFuhui')||c.p(s).hand.length<2)return [];return(kind==='tao'&&opts.selfWine?['tao','jiu']:[kind]).filter(k=>!perTurn(c,s).fuhuiNames?.includes(k)).map(k=>active('xuwenFuhui/'+k,'赋绘 · '+cardNames[k]));}
export function* respondSkill(c,s,kind,value){if(value.startsWith('skill:xuwenFuhui/'))return yield* fuhui(c,s,value.split('/')[1],true);return null;}
export function skillDisabled(c,s,id){if(!c.p(s)?.turnMarks.xiaceBanned)return false;const text=c.skillTexts[id]||c.heroes[c.p(s).hero]?.skills[id]||'';return !/：(主公技[。，、]\s*)?(锁定技|觉醒技)/.test(text);}
export function ignoresCardDistance(c,s){return c.has(s,'cuilingyiHuashang')&&new Set(c.p(s).equip.map(k=>color(face(c,s,k))).filter(k=>k!=='none')).size===2;}
export function ignoreSlashRange(c,s){return ignoresCardDistance(c,s);}
export function distanceBonus(c,from,to){return (perTurn(c,from).qieyanDistances?.[to]||0)-(c.has(from,'malingliLima')?Math.max(1,c.alive().reduce((n,t)=>n+c.p(t).equip.filter(k=>['offhorse','defhorse'].includes(cardInfo(k.kind)?.slot)).length,0)):0);}
export function cardTargetAllowed(c,s,t){return !(c.p(s).turnMarks.caishiNoSelf&&s===t);}
export function publicState(g,p){return {marks:[...(p.marks.fenxinMods?.length?['焚心 '+p.marks.fenxinMods.length]:[]),...(p.marks.zhanyuanAwake?['战缘已觉醒']:[]),...(p.marks.mansiDraws?['蛮嗣 '+p.marks.mansiDraws]:[]),...(p.turnMarks.xiaceBanned?['黠策 · 非锁定技失效']:[])],piles:['wang','xiaoyin'].flatMap(key=>p.piles?.[key]?.length?[{name:key==='wang'?'妄':'硝引',cards:p.piles[key]}]:[])};}
export function* heroHook(c,event,s,d={}){const p=c.p(s),card=d.card;
 if(event==='gameStart'){if(c.has(s,'cuilingyiHuashang'))for(const test of [isRed,black]){const pool=c.g.deck.filter(test);if(pool.length)yield* putClothes(c,s,pool[c.random(pool.length)]);}if(c.has(s,'tianshangyiPosuo')){const all=[...c.g.deck,...c.g.discard,...c.g.players.flatMap(p=>[...own(p),...p.judges])],seen=new Set();p.marks.posuoCards=all.filter(k=>{const key=[k.suit,k.kind,k.nature||'normal'].join('/');if(!harmful(k)||seen.has(key))return false;seen.add(key);return true;}).map(k=>({kind:k.kind,suit:k.suit,nature:k.nature}));}}
 if(event==='turnStart'){delete p.marks.yuzhiUsed;delete p.marks.huayiColor;for(const q of c.g.players){if(q.marks.zhongjianEffects)q.marks.zhongjianEffects=q.marks.zhongjianEffects.filter(v=>v.owner!==s);if(q.marks.caiyunEffects)q.marks.caiyunEffects=q.marks.caiyunEffects.filter(v=>v.owner!==s);}if(c.has(s,'caoyuanZhanyu'))yield* zhanyu(c,s);}
 if(event==='preparePhase'){if(c.has(s,'huamanZhanyuan')&&!p.marks.zhanyuanAwake&&(p.marks.mansiDraws||0)>=7)yield* zhanyuan(c,s);if(c.has(s,'malingliXiaoyin'))yield* xiaoyin(c,s);}
 if(event==='enterPlayPhase'){for(const key of ['houzhaoningHerong','duanqiaoxiaoCaizhuang','huamanMansi','moqiongshuWanchan','xinxianyingZhongjian','luwenyiCaiyun','malingliHuahuo','posuoSuits','posuoDamaged','zhongjianTargets'])delete p.turnMarks[key];for(const owner of owners(c,'houzhaoningWangzi'))if(owner!==s)yield* wangzi(c,owner,s);if(c.has(s,'ruijiLingyin'))yield* lingyin(c,s);}
 if(event==='afterPlayPhase')delete p.turnMarks.wangziGifts;
 if(event==='cardsDrawn'&&c.g.drawing===s)(p.turnMarks.caishiSuits??=[]).push(...d.cards.map(k=>k.suit).filter(Boolean));
 if(event==='afterDrawPhase'&&c.has(s,'xinxianyingCaishi')){const n=new Set(p.turnMarks.caishiSuits||[]).size;if(n===1)p.turnMarks.caishiDouble=true;else if(n>1&&(yield* ask(c,s,'才识 · 回复1点体力且本回合不能对自己使用牌？'))){p.turnMarks.caishiNoSelf=true;c.voice(s,'xinxianyingCaishi');yield* c.recover(s);}}
 if(event==='drawPhase')delete p.turnMarks.caishiSuits;
 if(event==='loseCards'){if(c.has(s,'xuelingyunXialei'))for(const k of d.cards)if(isRed(face(c,s,k)))(c.g.xialeiOwners??={})[k.id]=s;if(c.has(s,'ruijiWangyuan')&&c.g.turn!==s&&pile(c,s,'wang').length<c.g.players.length&&(yield* ask(c,s,'妄缘 · 随机将一张不同名非装备牌置为妄？'))){c.voice(s,'ruijiWangyuan');yield* addWang(c,s);}if(c.has(s,'cuilingyiHuashang'))yield* huashangFill(c,s);}
 if(event==='afterGainCards'){for(const k of d.cards)if(c.g.xialeiOwners)delete c.g.xialeiOwners[k.id];if(c.has(s,'ruijiLiying'))yield* liying(c,s,d);if(c.has(s,'cuilingyiHuashang'))yield* huashangFill(c,s);}
 if(event==='equipmentPlaced'){if(c.has(s,'cuilingyiHuashang'))yield* huashangFill(c,s);if(c.has(s,'zhugeguoQirang')&&cardInfo(card.kind)?.type==='equip')yield* qirang(c,s);}
 if(event==='equipmentCountChanged'&&c.has(s,'cuilingyiHuashang'))yield* huashangFill(c,s);
 if(event==='cardsEnteredDiscard'){if(!c.g.doukouDiscard||c.g.doukouDiscard.serial!==c.g.turnSerial)c.g.doukouDiscard={serial:c.g.turnSerial,ids:[]};c.g.doukouDiscard.ids.push(...d.cards.map(k=>k.id));const triggered=[...new Set(d.cards.map(k=>c.g.xialeiOwners?.[k.id]).filter(t=>t!=null))];for(const k of d.cards)if(c.g.xialeiOwners)delete c.g.xialeiOwners[k.id];for(const owner of triggered)if(c.has(owner,'xuelingyunXialei'))yield* xialei(c,owner);}
 if(event==='beforeRespond'){if(d.againstCard&&c.has(s,'luwenyiQieyan')&&d.againstSeat!=null&&d.againstSeat!==s&&c.distance(d.againstSeat,s)===1){d.cancelled=true;c.voice(s,'luwenyiQieyan');}if(!d.cancelled&&d.kind==='shan'&&d.useDodge&&d.againstCard?.yuzhiDodges?.[s]>0){d.againstCard.yuzhiDodges[s]--;d.card=virtual('shan');}}
 if(event==='useCard'||event==='respondCard'){if(card)yield* fuhuiDraw(c,s,card);}
 if(event==='useCard'&&card){for(const rec of p.marks.caiyunEffects||[])if(rec.used<2&&rec.type===category(card)){rec.used++;c.gain(s,...randomCards(c,2,k=>category(k)!==rec.type));yield* c.flush();}}
 if(event==='targetsSpecified'&&card){if(c.g.inPlay&&c.g.turn===s&&basicTrick(card))(perTurn(c,s).mohuaRecords??=[]).push({kind:card.kind,nature:card.nature,targets:[...d.targets]});if(card.wanchanExtra){const extra=[...new Set(d.targets.flatMap(t=>neighbors(c,t)))].filter(t=>!d.targets.includes(t)&&c.cardTargetAllowed(s,t,card));d.targets.push(...extra);}if(card.huahuo&&d.targets.some(t=>pile(c,t,'xiaoyin').length)&&(yield* ask(c,s,'花火 · 改为以所有拥有硝引的其他角色为目标？')))d.targets=others(c,s).filter(t=>pile(c,t,'xiaoyin').length&&c.cardTargetAllowed(s,t,card));if(c.has(s,'zhugeguoQirang')&&cardInfo(card.kind)?.type==='trick'&&mats(card).some(k=>perTurn(c,s).qirangCards?.includes(k.id))){const t=yield* seat(c,s,c.alive().filter(t=>!d.targets.includes(t)&&c.canAddTarget(s,t,card,d.targets)),'祈禳 · 可额外指定一名目标',true);if(t!=null)d.targets.push(t);}const history=perTurn(c,s).souyingTargets??={};for(const t of d.targets)if(t!==s)history[t]=(history[t]||0)+1;if(d.targets.length===1&&d.targets[0]!==s){const t=d.targets[0];if(history[t]>1&&c.has(s,'huamanSouying'))yield* souying(c,s,s,d,true);if(history[t]>1&&c.has(t,'huamanSouying'))yield* souying(c,t,s,d,false);}for(const t of [...d.targets]){if(card.kind==='sha'&&c.has(t,'cuilingyiYuzhi'))yield* yuzhi(c,t,card);if(basicTrick(card)&&d.targets.length>1&&c.has(t,'moqiongshuJiangzhi'))yield* jiangzhi(c,t);}}
 if(event==='beforeTrickTarget'&&card?.kind==='nanman'&&c.has(s,'huamanManyi')){d.cancelled=true;c.voice(s,'huamanManyi');}
 if(event==='beforeDealDamage'){if(c.has(s,'lingjuJieyuan'))yield* jieyuan(c,s,d,true);if(c.has(s,'ruijiLingyin')&&p.turnMarks.lingyinBoost&&d.target!==s)d.amount++;if(c.has(s,'huamanXili')&&c.g.turn===s)for(const owner of owners(c,'huamanXili'))if(owner!==s&&owner!==d.target)yield* xili(c,owner,d);}
 if(event==='beforeDamage'){if(p.marks.herongPrevent){delete p.marks.herongPrevent;d.cancelled=true;return;}if(card?.yuzhiBoost?.[s])d.amount+=card.yuzhiBoost[s];if(c.has(s,'lingjuJieyuan'))yield* jieyuan(c,s,d,false);if(pile(c,s,'xiaoyin').length)yield* xiaoyinDamage(c,s,d);}
 if(event==='damageLanded'){if(card?.wuyanTrack)card.wuyanTrack.damaged=true;if(d.source!=null&&d.source!==s)c.p(d.source).turnMarks.posuoDamaged=true;}
 if(event==='afterDealDamage'){yield* zhongjianResolve(c,s,'deal');if(c.has(s,'bailingyunXiace'))yield* xiace(c,s,false);if(c.has(s,'tianshangyiXiaoren'))yield* xiaoren(c,s,d.target);}
 if(event==='afterDamage'){yield* zhongjianResolve(c,s,'take');if(c.has(s,'caoyuanWuyan')&&!phase(c,s).disabled)yield* wuyan(c,s);if(c.has(s,'bailingyunXiace'))yield* xiace(c,s,true);if(p.marks.huayiColor==='black'){c.draw(s,2);yield* c.flush();}if(c.has(s,'xuelingyunAnzhi'))yield* anzhi(c,s);if(card?.kind==='nanman')for(const owner of owners(c,'huamanMansi')){c.p(owner).marks.mansiDraws=(c.p(owner).marks.mansiDraws||0)+1;c.voice(owner,'huamanMansi');c.draw(owner,1);yield* c.flush();}if(c.g.mode!=='identity'){const seen=c.g.fenxinDamaged??=[];if(!seen.includes(s)){seen.push(s);for(const owner of owners(c,'lingjuFenxin'))if(owner!==s)yield* fenxin(c,owner);}}}
 if(event==='dying'){c.g.doukouDyingSerial=(c.g.doukouDyingSerial||0)+1;c.g.doukouDyingTurn=c.g.turnSerial;for(const owner of owners(c,'bailingyunYuxin'))yield* yuxin(c,owner,s);}
 if(event==='death'&&c.g.mode==='identity')for(const owner of owners(c,'lingjuFenxin'))if(owner!==s)yield* fenxin(c,owner,p.role);
 if(event==='cardFinished'&&card){for(const rec of p.turnMarks.wangziGifts||[])if(mats(card).some(k=>rec.ids.includes(k.id))&&c.p(rec.owner)?.alive){c.draw(s,1);c.draw(rec.owner,1);yield* c.flush();}if(c.has(s,'cuilingyiHuashang'))yield* huashangPlace(c,s,card);for(const owner of owners(c,'luwenyiQieyan'))if(owner!==s&&d.targets?.includes(owner)){const before=inRange(c,s,owner);(perTurn(c,s).qieyanDistances??={})[owner]=(perTurn(c,s).qieyanDistances?.[owner]||0)+1;if(before&&!inRange(c,s,owner)&&!perTurn(c,owner).qieyanReward){perTurn(c,owner).qieyanReward=true;yield* c.recover(owner);c.draw(owner,2);yield* c.flush();}}delete card.yuzhiBoost;delete card.yuzhiDodges;}
 if(event==='endPhase'){for(const owner of owners(c,'bailingyunLinghui'))if(owner===s||c.g.doukouDyingTurn===c.g.turnSerial)yield* linghui(c,owner);if(c.has(s,'duanqiaoxiaoHuayi'))yield* huayi(c,s);if(c.has(s,'zhugeguoYuhua')&&p.hand.length>p.maxHp){const k=c.takeTop();if(k){const where=yield* c.choose(s,'羽化 · 观看牌堆顶的牌',[{value:'top',label:c.label(k)+'置于牌堆顶'},{value:'bottom',label:c.label(k)+'置于牌堆底'}]);if(where==='top')c.g.deck.push(k);else c.g.deck.unshift(k);}}}
 if(event==='turnEnd'){for(const owner of owners(c,'xuwenMohua'))if(owner!==s)yield* mohua(c,owner,s);for(const q of c.g.players)if(q.alive&&q.marks.huayiColor==='red'){c.draw(q.seat,1);yield* c.flush();}}
 if(event==='discardPhase'&&c.has(s,'zhugeguoYuhua'))for(const k of p.hand)if(category(face(c,s,k))!=='basic')d.exemptHandIds.add(k.id);
}
// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "houzhaoningWangzi": [
    "marks.wangziRound"
  ],
  "houzhaoningHerong": [
    "marks.herongPrevent"
  ],
  "cuilingyiHuashang": [],
  "cuilingyiYuzhi": [
    "marks.yuzhiUsed"
  ],
  "xuwenFuhui": [
    "marks.annualTurn.fuhuiNames",
    "marks.annualTurn.fuhuiPairs"
  ],
  "xuwenMohua": [
    "marks.mohuaRound"
  ],
  "caoyuanWuyan": [
    "marks.annualTurn.caoyuanPhases"
  ],
  "caoyuanZhanyu": [],
  "bailingyunLinghui": [],
  "bailingyunXiace": [
    "marks.annualTurn.xiaceBan",
    "marks.annualTurn.xiaceHeal"
  ],
  "bailingyunYuxin": [
    "marks.yuxinUsed"
  ],
  "duanqiaoxiaoCaizhuang": [],
  "duanqiaoxiaoHuayi": [
    "marks.huayiColor"
  ],
  "lingjuJieyuan": [],
  "lingjuFenxin": [
    "marks.fenxinMods"
  ],
  "tianshangyiPosuo": [
    "turnMarks.posuoSuits"
  ],
  "tianshangyiXiaoren": [
    "marks.annualTurn.xiaorenUsed"
  ],
  "ruijiWangyuan": [],
  "ruijiLiying": [
    "marks.annualTurn.liyingUsed"
  ],
  "ruijiLingyin": [],
  "huamanManyi": [],
  "huamanMansi": [
    "marks.mansiDraws"
  ],
  "huamanSouying": [
    "marks.annualTurn.souyingUsed"
  ],
  "huamanZhanyuan": [
    "marks.zhanyuanAwake"
  ],
  "moqiongshuWanchan": [],
  "moqiongshuJiangzhi": [],
  "xuelingyunXialei": [
    "marks.annualTurn.xialeiUses"
  ],
  "xuelingyunAnzhi": [
    "marks.annualTurn.anzhiDisabled"
  ],
  "zhugeguoQirang": [],
  "zhugeguoYuhua": [],
  "xinxianyingZhongjian": [
    "turnMarks.zhongjianTargets"
  ],
  "xinxianyingCaishi": [
    "turnMarks.caishiDouble",
    "turnMarks.caishiNoSelf"
  ],
  "luwenyiCaiyun": [],
  "luwenyiQieyan": [
    "marks.annualTurn.qieyanReward"
  ],
  "malingliLima": [],
  "malingliXiaoyin": [],
  "malingliHuahuo": [],
  "huamanXili": [
    "marks.annualTurn.xiliUsed"
  ]
};
