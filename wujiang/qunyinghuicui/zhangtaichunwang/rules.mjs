import { active, ask, category, discard, field, give, many, manySeats, others, own, owners, perTurn, pick, rank, seat, show, virtual, zone } from '../../yijiangchengming/shared.mjs';

const pile = p => p.piles?.qyZunhou || [];

function baseActiveSkills(c, s) {
  return c.has(s, 'qyGuqing') && !c.p(s).turnMarks.qyGuqing && others(c, s).length
    ? [active('qyGuqing', '固请')]
    : [];
}

function* baseUseSkill(c, s, id) {
  if (id !== 'qyGuqing') return false;
  if (!baseActiveSkills(c, s).length) return false;
  const target = yield* seat(c, s, others(c, s), '固请 · 选择交出手牌的角色');
  const receiver = yield* seat(c, s, c.alive().filter(t => t !== target), '固请 · 选择接收手牌的另一名角色');
  c.p(s).turnMarks.qyGuqing = true;
  c.voice(s, id);
  const cards = yield* many(c, target, c.p(target).hand, '固请 · 可交给' + c.name(receiver) + '至多两张手牌', 0, Math.min(2, c.p(target).hand.length));
  give(c, target, receiver, cards);
  yield* c.flush();
  const missing = 2 - cards.length;
  if (missing) {
    yield* c.loseHp(target, missing);
    yield* c.recover(s, missing);
  }
  if (!cards.length && c.p(target).alive) {
    const previous = c.p(target).marks.qyGuqingCards || [];
    c.p(target).marks.qyGuqingCards = [...new Set([...previous, ...c.p(target).hand.map(k => k.id)])];
  }
  yield* c.flush();
  return true;
}

export function effectiveCard(c, s, card, area) {
  if (area !== 'hand' || !c.p(s).marks.qyGuqingCards?.includes(card?.id)) return card;
  return { ...card, kind: 'wuxie', name: '无懈可击', originalKind: card.originalKind || card.kind, originalNature: card.originalNature || card.nature, nature: undefined };
}

function* gather(c, s, card) {
  const number = rank(card);
  if (!number || pile(c.p(s)).some(k => rank(k) === number)) return;
  const found = [...c.g.deck].reverse().find(k => rank(k) === number);
  if (!found) return;
  c.voice(s, 'qyZunhou');
  c.toPile(s, 'qyZunhou', [found]);
  yield* c.flush();
}

function* distribute(c, s) {
  const cards = [...pile(c.p(s))];
  if (!cards.length) return;
  const target = yield* seat(c, s, c.alive(), '尊后 · 令一名角色获得武将牌上的所有牌');
  if (target == null) return;
  c.voice(s, 'qyZunhou');
  give(c, s, target, cards);
  yield* c.flush();
}

function* baseHeroHook(c, event, s, d = {}) {
  if (event === 'enterPlayPhase') delete c.p(s).turnMarks.qyGuqing;
  if (event === 'targetsSpecified' && d.card) {
    for (const target of owners(c, 'qyZunhou')) {
      if (d.targets?.includes(target)) yield* gather(c, target, d.card);
    }
  }
  if (event === 'beforeDamage' && !d.cancelled && d.amount > 0 && c.has(s, 'qyZunhou')) yield* distribute(c, s);
  if (event === 'turnEnd' && c.has(s, 'qyZunhou')) yield* distribute(c, s);
  if (event === 'turnFinished') {
    delete c.p(s).marks.qyGuqingCards;
    // A face-down character still reaches the end of their skipped turn.
    if (d.skipped && c.has(s, 'qyZunhou')) yield* distribute(c, s);
  }
}

function basePublicState(g, p) {
  const cards = pile(p), converted = p.hand.filter(k => p.marks?.qyGuqingCards?.includes(k.id)).length;
  return {
    marks: [...(converted ? ['固请 · ' + converted + '张手牌视为无懈可击'] : [])],
    piles: cards.length ? [{ label: '尊后', cards }] : [],
  };
}

import {cardInfo,cardNames,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
const chapterSuits=['spade','heart','club','diamond'];
const chapterTricks=Object.keys(cardNames).filter(k=>cardInfo(k)?.type==='trick');
const chBlack=k=>k?.color==='black'||['spade','club'].includes(k?.suit);
const chColor=k=>isRed(k)?'red':chBlack(k)?'black':null;
const chFace=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const chCosts=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const chMaterials=k=>k?.subcards||(k?.id?[k]:[]);
const chReady=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
function* chRestore(c,s){c.setLinked(s,false);if(c.p(s).flipped)yield* c.turnOver(s);yield* c.flush();}
function chRound(c,s){const p=c.p(s);if(!p.marks.shiyuRound||p.marks.shiyuRound.round!==c.g.round)p.marks.shiyuRound={round:c.g.round,uses:0,limit:1};return p.marks.shiyuRound;}
function* youyan(c,s,cards){const p=c.p(s);if(c.g.turn!==s||p.turnMarks.youyanUsed||!(yield* ask(c,s,'诱言 · 获得牌堆中本次弃牌没有的每种花色各一张？')))return;p.turnMarks.youyanUsed=true;c.voice(s,'yangwanYouyan');const omitted=new Set(cards.map(k=>k.suit)),gained=[];for(const suit of chapterSuits.filter(x=>!omitted.has(x))){const candidates=c.g.deck.filter(k=>k.suit===suit);if(candidates.length){const k=candidates[c.random(candidates.length)];c.remove(k);gained.push(k);}}c.gain(s,...gained);yield* c.flush();}
function* zhuihuan(c,s){const t=yield* seat(c,s,c.alive(),'追还 · 可选择下个准备阶段追究伤害来源的角色',true);if(t==null)return;c.voice(s,'yangwanZhuihuan');(c.p(t).marks.zhuihuanPending??=[]).push({owner:s,sources:[]});}
function* zhuihuanSettle(c,s){const records=c.p(s).marks.zhuihuanPending||[];delete c.p(s).marks.zhuihuanPending;for(const rec of records)for(const t of c.order(s).filter(t=>rec.sources.includes(t))){if(!c.p(s).alive)break;if(c.p(t).hp>c.p(s).hp)yield* damage(c,s,t,2);else{const pool=c.p(t).hand.filter(k=>c.canDiscard(t,t,k));for(let n=0;n<2&&pool.length;n++)c.discard(pool.splice(c.random(pool.length),1)[0],t);yield* c.flush();}}}
function* bazhan(c,s){const p=c.p(s),yang=p.marks.bazhanState!=='yin',choices=others(c,s).filter(t=>yang?p.hand.length:c.p(t).hand.length),t=yield* seat(c,s,choices,'把盏 · 选择'+(yang?'获得':'交出')+'手牌的角色');let cards=[];if(yang){cards=yield* many(c,s,p.hand,'把盏 · 选择交出的至多两张手牌',1,2);}else{const target=c.p(t),n=Number(yield* c.choose(s,'把盏 · 选择获得手牌数',Array.from({length:Math.min(2,target.hand.length)},(_,i)=>({value:String(i+1),label:'获得'+(i+1)+'张'}))));const pool=[...target.hand];for(let i=0;i<n;i++)cards.push(pool.splice(c.random(pool.length),1)[0]);}const from=yang?s:t,to=yang?t:s,enhance=cards.some(k=>chFace(c,from,k).kind==='jiu'||chFace(c,from,k).suit==='heart');p.turnMarks.fanyufengBazhan=true;p.marks.bazhanState=yang?'yin':'yang';c.voice(s,'fanyufengBazhan');give(c,from,to,cards);yield* c.flush();if(enhance){const options=[{value:'reset',label:'复原武将牌'},{value:'pass',label:'不发动'}];if(c.p(to).hp<c.p(to).maxHp)options.unshift({value:'heal',label:'回复1点体力'});const value=yield* c.choose(s,'把盏 · 可令获得牌的角色回复或复原',options);if(value==='heal')yield* c.recover(to);if(value==='reset')yield* chRestore(c,to);}}
function* zhiren(c,s,card){if(!(yield* ask(c,s,'织纴 · 按此牌名字数执行对应效果？')))return;c.voice(s,'panshuZhiren');const n=(cardNames[card.kind]||'').length;if(n>=1){const cards=Array.from({length:n},()=>c.takeTop()),top=[];let left=[...cards];while(left.length){const k=yield* pick(c,s,left,'织纴 · 排列观看的牌'),where=yield* c.choose(s,'织纴 · 选择牌堆位置',[{value:'top',label:'置顶'},{value:'bottom',label:'置底'}]);left=left.filter(v=>v.id!==k.id);if(where==='top')top.push(k);else c.g.deck.unshift(k);}c.g.deck.push(...top.reverse());}if(n>=2){for(const area of ['equip','judges']){const targets=c.alive().filter(t=>c.p(t)[area].some(k=>c.canDiscard(s,t,k))),t=yield* seat(c,s,targets,'织纴 · 可弃置一张'+(area==='equip'?'装备牌':'延时锦囊牌'),true);if(t!=null){const k=yield* pick(c,s,c.p(t)[area].filter(k=>c.canDiscard(s,t,k)),'织纴 · 选择弃置的牌');if(k)c.discard(k,s);yield* c.flush();}}}if(n>=3)yield* c.recover(s);if(n>=4){c.draw(s,3);yield* c.flush();}}
function* yaner(c,s,target){if(perTurn(c,s).yanerUsed||!(yield* ask(c,s,'燕尔 · 与失去最后手牌的角色各摸两张牌？')))return;perTurn(c,s).yanerUsed=true;c.voice(s,'panshuYaner');const a=c.draw(s,2),b=c.draw(target,2);yield* c.flush();if(a.length===2&&category(chFace(c,s,a[0]))===category(chFace(c,s,a[1])))c.p(s).marks.zhirenOutside=true;if(b.length===2&&category(chFace(c,target,b[0]))===category(chFace(c,target,b[1])))yield* c.recover(target);}
function* shiyu(c,s,current){const state=chRound(c,s);if(state.uses>=state.limit||!(yield* ask(c,s,'识预 · 猜测当前角色本回合使用牌的类别？')))return;state.uses++;c.voice(s,'wangyuanjiShiyu');const guesses={};for(const kind of ['basic','trick','equip'])guesses[kind]=(yield* c.choose(s,'识预 · 是否使用'+{basic:'基本牌',trick:'锦囊牌',equip:'装备牌'}[kind],[{value:'yes',label:'会使用'},{value:'no',label:'不使用'}]))==='yes';(c.p(current).turnMarks.shiyuGuesses??=[]).push({owner:s,guesses});}
function* shiyuSettle(c,current){const records=c.p(current).turnMarks.shiyuGuesses||[],used=c.p(current).turnMarks.shiyuCategories||[];delete c.p(current).turnMarks.shiyuGuesses;for(const rec of records){const s=rec.owner;if(!c.p(s).alive)continue;const correct=Object.entries(rec.guesses).filter(([kind,v])=>used.includes(kind)===v).length,wrong=3-correct;if(correct===3)chRound(c,s).limit++;for(let n=0;n<correct&&own(c.p(current)).length;n++){const k=yield* zone(c,s,current,'识预 · 获得其一张牌',{gain:true});if(k){give(c,current,s,[k],s);yield* c.flush();}}(c.p(s).marks.shiyuProtection??=[]).push({source:current,round:c.g.round});for(let n=0;n<wrong&&c.p(s).alive&&c.p(current).alive;n++){yield* damage(c,s,current);if(c.p(s).alive&&c.p(current).alive)yield* damage(c,current,s);}}}
function* shuaijian(c,s){const options=[];for(const area of ['hand','equip']){const max=Math.max(...c.alive().map(t=>c.p(t)[area].length));if(max>0)for(const t of c.alive())if(c.p(t)[area].length===max&&c.p(t)[area].some(k=>c.canDiscard(t,t,k)))options.push({value:area+':'+t,label:c.name(t)+' · '+(area==='hand'?'弃手牌并令一人摸牌':'弃装备并令一人回复')});}if(!options.length)return;const value=yield* c.choose(s,'率俭 · 可令牌数最多的角色弃置到不再最多',[...options,{value:'pass',label:'不发动'}]);if(value==='pass')return;const [area,raw]=value.split(':'),t=Number(raw);let discarded=0;c.voice(s,'wangyuanjiShuaijian');while(c.p(t).alive&&c.p(t)[area].length>=Math.max(...others(c,t).map(v=>c.p(v)[area].length))){const pool=c.p(t)[area].filter(k=>c.canDiscard(t,t,k));if(!pool.length)break;const k=yield* pick(c,t,pool,'率俭 · 弃置一张'+(area==='hand'?'手牌':'装备牌'));c.discard(k,t);discarded++;yield* c.flush();}if(discarded){const to=yield* seat(c,s,c.alive(),'率俭 · 选择'+(area==='hand'?'摸牌':'回复体力')+'的角色');if(area==='hand'){c.draw(to,discarded);yield* c.flush();}else yield* c.recover(to,discarded);}}
function* pianchong(c,s,d){if(!(yield* ask(c,s,'偏宠 · 改为获得红黑牌各一张并记录颜色？')))return;d.count=0;c.voice(s,'guozhaoPianchong');const gained=[];for(const color of ['red','black']){const pool=c.g.deck.filter(k=>chColor(k)===color);if(pool.length){const k=pool[c.random(pool.length)];c.remove(k);gained.push(k);}}c.gain(s,...gained);yield* c.flush();c.p(s).marks.pianchongColor=yield* c.choose(s,'偏宠 · 选择失去后补充另一颜色的颜色',[{value:'red',label:'红色'},{value:'black',label:'黑色'}]);}
function zunweiOptions(c,s,t){const p=c.p(s),q=c.p(t),used=p.marks.zunweiUsed||[];return ['hand','equip','hp'].filter(v=>!used.includes(v)&&(v==='hp'?q.hp>p.hp&&p.hp<p.maxHp:v==='hand'?q.hand.length>p.hand.length:q.equip.length>p.equip.length&&c.g.deck.some(k=>cardInfo(k.kind)?.type==='equip'&&c.canEquip(s,k)&&!p.equip.some(e=>c.equipmentSlot(e)===c.equipmentSlot(k)))));}
function* zunwei(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s).filter(t=>zunweiOptions(c,s,t).length),'尊位 · 选择参照的其他角色'),choice=yield* c.choose(s,'尊位 · 选择本局未使用的选项',zunweiOptions(c,s,t).map(value=>({value,label:{hand:'将手牌摸至相同（至多五张）',equip:'随机补充装备至相同',hp:'将体力回复至相同'}[value]})));p.turnMarks.guozhaoZunwei=true;(p.marks.zunweiUsed??=[]).push(choice);c.voice(s,'guozhaoZunwei');if(choice==='hand'){c.draw(s,Math.min(5,c.p(t).hand.length-p.hand.length));yield* c.flush();}else if(choice==='hp')yield* c.recover(s,c.p(t).hp-p.hp);else while(p.alive&&p.equip.length<c.p(t).equip.length){const pool=c.g.deck.filter(k=>cardInfo(k.kind)?.type==='equip'&&c.canEquip(s,k)&&!p.equip.some(e=>c.equipmentSlot(e)===c.equipmentSlot(k))&&playable(c,s,k));if(!pool.length)break;const k=pool[c.random(pool.length)];yield* useCard(c,s,k,{fromPile:[k]});}}
function bottomThree(c){const result=[];for(let n=0;n<3;n++)result.push(c.takeTop(true));c.g.deck.unshift(...result);return result;}
function* xingzuo(c,s){if(!(yield* ask(c,s,'兴作 · 观看牌堆底三张牌并交换任意张手牌？')))return;c.voice(s,'ruanyuXingzuo');c.p(s).turnMarks.xingzuoPending=true;const bottom=bottomThree(c),given=yield* many(c,s,c.p(s).hand,'兴作 · 选择交换的手牌',0,3);if(!given.length){yield* many(c,s,bottom,'兴作 · 观看牌堆底的牌',0,0);return;}const selected=yield* many(c,s,bottom,'兴作 · 选择换入手牌的牌',given.length,given.length),replacement=[...bottom];selected.forEach((k,i)=>replacement[replacement.findIndex(x=>x.id===k.id)]=given[i]);for(const k of [...given,...bottom])c.remove(k,s);c.g.deck.unshift(...replacement.map(k=>c.printed(k)));c.gain(s,...selected);yield* c.flush();}
function* xingzuoEnd(c,s){delete c.p(s).turnMarks.xingzuoPending;const t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hand.length),'兴作 · 可令一名角色用所有手牌交换牌堆底三张牌',true);if(t==null)return;const bottom=bottomThree(c),hand=[...c.p(t).hand];for(const k of [...hand,...bottom])c.remove(k,s);c.g.deck.unshift(...hand.map(k=>c.printed(k)));c.gain(t,...bottom);yield* c.flush();if(hand.length>3)yield* c.loseHp(s);}
function miaoxianCard(c,s){const black=c.p(s).hand.filter(k=>chBlack(chFace(c,s,k)));return black.length===1?black[0]:null;}
function* miaoxian(c,s,kind,response=false){const material=miaoxianCard(c,s),k=virtual(kind,[material]);const confirm=function*(){perTurn(c,s).miaoxianUsed=true;c.voice(s,'ruanyuMiaoxian');c.remove(material);return true;};if(response){yield* confirm();return k;}yield* useCard(c,s,k,{cancellable:true,confirmUse:confirm});}
export function activeSkills(c,s){const p=c.p(s),out=baseActiveSkills(c,s);if(chReady(c,s,'fanyufengBazhan')&&others(c,s).some(t=>p.marks.bazhanState==='yin'?c.p(t).hand.length:p.hand.length))out.push(active('fanyufengBazhan','把盏'));if(chReady(c,s,'guozhaoZunwei')&&others(c,s).some(t=>zunweiOptions(c,s,t).length))out.push(active('guozhaoZunwei','尊位'));if(c.has(s,'ruanyuMiaoxian')&&!perTurn(c,s).miaoxianUsed&&miaoxianCard(c,s))for(const kind of chapterTricks)if(playable(c,s,virtual(kind,[miaoxianCard(c,s)])))out.push(active('ruanyuMiaoxian/'+kind,'妙弦 · '+cardNames[kind]));return out;}
export function* useSkill(c,s,id){if(id==='fanyufengBazhan'){yield* bazhan(c,s);return true;}if(id==='guozhaoZunwei'){yield* zunwei(c,s);return true;}if(id.startsWith('ruanyuMiaoxian/')){yield* miaoxian(c,s,id.split('/')[1]);return true;}return yield* baseUseSkill(c,s,id);}
export function respondOptions(c,s,kind,opts={}){return kind==='wuxie'&&(opts.forUse||opts.useDodge)&&!opts.provider&&c.has(s,'ruanyuMiaoxian')&&!perTurn(c,s).miaoxianUsed&&miaoxianCard(c,s)?[active('ruanyuMiaoxian/wuxie','妙弦 · 无懈可击')]:[];}
export function* respondSkill(c,s,kind,value){if(value==='skill:ruanyuMiaoxian/wuxie')return yield* miaoxian(c,s,'wuxie',true);return null;}
export function cardAllowed(c,s,k){return !perTurn(c,s).jiaoyingColors?.includes(chColor(k));}
export function publicState(g,p){const state=basePublicState(g,p);state.marks.push(...(p.marks.bazhanState?['把盏 · '+(p.marks.bazhanState==='yin'?'阴':'阳')]:[]),...(p.marks.pianchongColor?['偏宠 · '+(p.marks.pianchongColor==='red'?'红色':'黑色')]:[]),...(p.marks.zunweiUsed?.length?['尊位已用 '+p.marks.zunweiUsed.length+'/3']:[]));return state;}
export function* heroHook(c,event,s,d={}){yield* baseHeroHook(c,event,s,d);const p=c.p(s),card=d.card;
 if(event==='turnBeginning'){delete p.marks.zhirenOutside;delete p.marks.pianchongColor;}
 if(event==='turnStart'){for(const owner of owners(c,'wangyuanjiShiyu'))if(owner!==s)yield* shiyu(c,owner,s);if(c.has(s,'wangyuanjiShuaijian'))yield* shuaijian(c,s);}
 if(event==='preparePhase')yield* zhuihuanSettle(c,s);
 if(event==='drawPhase'&&c.has(s,'guozhaoPianchong'))yield* pianchong(c,s,d);
 if(event==='enterPlayPhase'){delete p.turnMarks.fanyufengBazhan;delete p.turnMarks.guozhaoZunwei;if(c.has(s,'ruanyuXingzuo'))yield* xingzuo(c,s);}
 if(event==='beforePhase'&&d.phase==='discard')delete p.turnMarks.youyanUsed;
 if(event==='cardsDiscarded'&&c.has(s,'yangwanYouyan'))yield* youyan(c,s,d.cards);
 if(event==='afterDamage'&&d.source!=null)for(const rec of p.marks.zhuihuanPending||[])if(!rec.sources.includes(d.source))rec.sources.push(d.source);
 if(event==='beforeDamage'){const records=p.marks.shiyuProtection||[],found=records.find(r=>r.round===c.g.round&&r.source===d.source);if(found){p.marks.shiyuProtection=records.filter(r=>r!==found);d.cancelled=true;c.voice(s,'wangyuanjiShiyu');}}
 if(event==='beforeUseCommit'&&card&&c.has(s,'ruanyuMiaoxian')){const red=p.hand.filter(k=>isRed(chFace(c,s,k)));if(red.length===1&&chMaterials(card).some(k=>k.id===red[0].id))card.miaoxianLastRed=true;}
 if(event==='useCard'&&card){const state=perTurn(c,s);delete state.jiaoyingMarks;const types=p.turnMarks.shiyuCategories??=[];const type=category(card);if(type&&!types.includes(type))types.push(type);if(!card.virtual&&!card.originalKind){const first=!state.zhirenNonConverted;state.zhirenNonConverted=true;if(first&&c.has(s,'panshuZhiren')&&(c.g.turn===s||p.marks.zhirenOutside))yield* zhiren(c,s,card);}if(card.miaoxianLastRed){delete card.miaoxianLastRed;c.voice(s,'ruanyuMiaoxian');c.draw(s,1);yield* c.flush();}}
 if(event==='lostHand'&&s===c.g.turn&&c.g.inPlay)for(const owner of owners(c,'panshuYaner'))if(owner!==s)yield* yaner(c,owner,s);
 if(event==='loseCards'&&c.has(s,'guozhaoPianchong')&&p.marks.pianchongColor){const selected=p.marks.pianchongColor,n=d.cards.filter(k=>chColor(k)===selected).length,gained=[];for(let j=0;j<n;j++){const pool=c.g.deck.filter(k=>chColor(k)!==selected&&chColor(k));if(!pool.length)break;const k=pool[c.random(pool.length)];c.remove(k);gained.push(k);}if(gained.length){c.voice(s,'guozhaoPianchong');c.gain(s,...gained);yield* c.flush();}}
 if(event==='afterGainCards')for(const owner of owners(c,'fanyufengJiaoying'))if(owner!==s){const gained=d.cards.filter((k,i)=>d.origins?.[i]===owner&&c.removedFromHand(owner,k.id));if(!gained.length)continue;const state=perTurn(c,s),colors=state.jiaoyingColors??=[];for(const k of gained){const color=chColor(k);if(color&&!colors.includes(color))colors.push(color);}const sources=state.jiaoyingGranted??=[];if(!sources.includes(owner)){sources.push(owner);(state.jiaoyingMarks??=[]).push(owner);}c.voice(owner,'fanyufengJiaoying');}
 if(event==='endPhase'){if(c.has(s,'yangwanZhuihuan'))yield* zhuihuan(c,s);if(c.has(s,'ruanyuXingzuo')&&p.turnMarks.xingzuoPending)yield* xingzuoEnd(c,s);}
 if(event==='turnEnd'){yield* shiyuSettle(c,s);if(c.has(s,'wangyuanjiShuaijian'))yield* shuaijian(c,s);for(const owner of owners(c,'fanyufengJiaoying')){const count=c.alive().reduce((n,t)=>n+(perTurn(c,t).jiaoyingMarks?.filter(x=>x===owner).length||0),0);if(!count)continue;const targets=yield* manySeats(c,owner,c.alive().filter(t=>c.p(t).hand.length<5),'醮影 · 选择至多'+count+'名角色将手牌摸至五张',count);for(const t of targets)c.draw(t,5-c.p(t).hand.length);yield* c.flush();}}
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "qyGuqing": [],
  "qyZunhou": [],
  "yangwanYouyan": [
    "turnMarks.youyanUsed"
  ],
  "yangwanZhuihuan": [],
  "fanyufengBazhan": [
    "marks.bazhanState"
  ],
  "fanyufengJiaoying": [],
  "panshuZhiren": [
    "marks.zhirenOutside"
  ],
  "panshuYaner": [
    "marks.annualTurn.yanerUsed"
  ],
  "wangyuanjiShiyu": [
    "marks.shiyuRound"
  ],
  "wangyuanjiShuaijian": [],
  "guozhaoPianchong": [
    "marks.pianchongColor"
  ],
  "guozhaoZunwei": [
    "marks.zunweiUsed"
  ],
  "ruanyuXingzuo": [
    "turnMarks.xingzuoPending"
  ],
  "ruanyuMiaoxian": [
    "marks.annualTurn.miaoxianUsed"
  ]
};
