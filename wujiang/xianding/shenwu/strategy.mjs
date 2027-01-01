import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,gainRandom,give,loseSkill,many,manySeats,materials,others,own,owners,pick,rank,seat,serial,show,shuffle,turn,virtual} from '../shared.mjs';
export const skillState={swTianren:['marks.swTianren'],swJiufa:['marks.swJiufa'],swPingxiang:['marks.swPingxiang'],swCangming:[],swChouxi:['marks.qyExpansionTurn.swChouxi'],swJichao:['marks.swJichaoDamage'],swLuansuo:[],swFengliao:['marks.swFengliaoYin'],swKunyu:[],swYizhao:['marks.swHuang'],swSanshou:[],swSijun:[],swTianjie:[]};
const mingNames=c=>[...new Set(c.g.players.flatMap(p=>p.piles.swMing||[]).filter(k=>['basic','trick'].includes(cardInfo(k.kind)?.type)).map(k=>k.kind))];
export const fixedMaxHp=(c,s)=>c.has(s,'swKunyu')?1:undefined;
export const handLimitBonus=(c,s)=>c.p(s).marks.swPingxiang?c.p(s).maxHp-Math.max(0,c.p(s).hp):0;
export function effectiveCard(c,s,k,z){const m=c.g.swLuansuo;return z==='hand'&&m?.serial===serial(c)&&k.suit&&!m.released.includes(k.suit)?{...k,kind:'tiesuo',originalKind:k.originalKind??k.kind}:k;}
export function canDiscard(c,s,t,k){return !(c.g.swLuansuo?.serial===serial(c)&&c.p(t).hand.some(q=>q.id===k.id));}
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'swPingxiang')&&!p.marks.swPingxiang&&p.maxHp>9)a.push(active('swPingxiang','平襄'));if(c.has(s,'swChouxi')&&own(p).length)for(const kind of mingNames(c))if(!turn(c,s).swChouxi?.includes(kind)&&playable(c,s,virtual(kind),{noLimit:true,ignoreRange:true}))a.push(active('swChouxi:'+kind,'筹汐 · '+cardInfo(kind).name));if(c.has(s,'swJichao')&&!p.turnMarks.swJichao&&others(c,s).length)a.push(active('swJichao','激潮'));return a;}
function* addMing(c,t,ks,actor){if(!ks.length)return;c.toPile(t,'swMing',ks,actor);const colors=new Set(ks.map(color).filter(Boolean));for(const o of owners(c,'swCangming')){c.voice(o,'swCangming');c.draw(o,colors.size);}yield* c.flush();}
function* takeMing(c,s){const ks=[...(c.p(s).piles.swMing||[])];if(ks.length){for(const k of ks)c.remove(k);c.gain(s,...ks);yield* c.flush();}}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;const p=c.p(s);
 if(id==='swPingxiang'){p.marks.swPingxiang=true;c.voice(s,id);yield* c.loseMaxHp(s,9);loseSkill(c,s,'swJiufa');for(let i=0;i<9&&p.alive;i++){const k=virtual('sha',[],'fire'),ts=others(c,s).filter(t=>playable(c,s,k,{target:t,noLimit:true})),t=yield* seat(c,s,ts,'平襄 · 可使用第'+(i+1)+'张火杀',true);if(t==null)break;yield* useCard(c,s,k,{target:t,noLimit:true,singleTarget:true});}}
 if(id.startsWith('swChouxi:')){const kind=id.split(':')[1],natures=kind==='sha'?[...new Set(c.g.players.flatMap(q=>q.piles.swMing||[]).filter(k=>k.kind===kind).map(k=>k.nature||'normal'))]:[],nature=natures.length>1?yield* c.choose(s,'筹汐 · 选择溟中杀的属性',natures.map(value=>({value,label:({normal:'普通杀',fire:'火杀',thunder:'雷杀'})[value]}))):natures[0],k=yield* pick(c,s,own(p),'筹汐 · 选择转化牌');yield* useCard(c,s,virtual(kind,[face(c,s,k)],nature),{noLimit:true,ignoreRange:true,cancellable:true,confirmUse:function*(){c.voice(s,'swChouxi');(turn(c,s).swChouxi??=[]).push(kind);c.remove(k,s);return true;}});}
 if(id==='swJichao'){const a=yield* c.choose(s,'激潮 · 选择入溟效果',[{value:'one',label:'一名其他角色一半手牌及全部装备'},{...(p.marks.swJichaoDamage==null?{value:'all',label:'所有其他角色所有牌'}:{value:'pass',label:'取消'})}]);if(a==='pass')return false;p.turnMarks.swJichao=true;c.voice(s,id);if(a==='one'){const t=yield* seat(c,s,others(c,s),'激潮 · 选择另一名角色'),q=c.p(t),ks=shuffle(c,[...q.hand]).slice(0,Math.ceil(q.hand.length/2)).concat(q.equip);yield* addMing(c,t,ks,s);}else{p.marks.swJichaoDamage=0;for(const t of others(c,s))yield* addMing(c,t,[...own(c.p(t)),...c.p(t).judges],s);}}
 return true;
}
function* jiufa(c,s){const p=c.p(s);p.marks.swJiufa=[];if(!(yield* ask(c,s,'九伐 · 是否亮出九张牌并取得各重复点数的一张？')))return;c.voice(s,'swJiufa');const ks=Array.from({length:9},()=>c.takeTop()).filter(Boolean);show(c,s,ks);const got=[];for(const n of new Set(ks.map(rank))){const pool=ks.filter(k=>rank(k)===n);if(pool.length>1)got.push(yield* pick(c,s,pool,'九伐 · 获得点数'+n+'的一张牌'));}if(got.length)c.gain(s,...got);discard(c,ks.filter(k=>!got.includes(k)));yield* c.flush();}
function* yizhao(c,s,n){if(!n)return;const p=c.p(s),old=p.marks.swHuang||0,next=old+n;p.marks.swHuang=next;c.voice(s,'swYizhao');const digit=Math.floor(next/10)%10;if(Math.floor(old/10)%10!==digit)yield* gainRandom(c,s,k=>rank(k)===digit);}
function sum36(c){const shuffled=shuffle(c,[...c.g.deck,...c.g.discard]),paths=new Map([[0,[]]]);for(const k of shuffled){const n=rank(k);if(!n)continue;for(const [total,list]of [...paths.entries()].sort((a,b)=>b[0]-a[0]))if(total+n<=36&&!paths.has(total+n))paths.set(total+n,[...list,k]);if(paths.has(36))return paths.get(36);}return [];}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='gameStart'&&c.has(s,'swCangming')){c.voice(s,'swCangming');for(const t of c.alive())yield* addMing(c,t,[...c.p(t).hand],t);}
 if(e==='turnBeginning'){yield* takeMing(c,s);if(c.has(s,'swLuansuo')){c.voice(s,'swLuansuo');c.g.swLuansuo={serial:serial(c),released:[]};}}
 if(e==='damageFinished'){
  yield* takeMing(c,s);
  if(d.source!=null&&c.p(d.source).marks.swJichaoDamage!=null){const q=c.p(d.source);q.marks.swJichaoDamage+=d.amount;if(q.marks.swJichaoDamage>=3)delete q.marks.swJichaoDamage;}
 }
 if(e==='cardsEnteredDiscard'){
  if(c.g.swLuansuo?.serial===serial(c))for(const k of d.cards||[])if(k.suit&&!c.g.swLuansuo.released.includes(k.suit))c.g.swLuansuo.released.push(k.suit);
  const n=(d.cards||[]).filter((k,i)=>d.reasons?.[i]!=='use'&&['basic','trick'].includes(cardInfo(k.kind)?.type)).length;
  if(n)for(const o of owners(c,'swTianren')){const q=c.p(o);c.voice(o,'swTianren');q.marks.swTianren=(q.marks.swTianren||0)+n;while(q.alive&&q.maxHp>0&&q.marks.swTianren>=q.maxHp){q.marks.swTianren-=q.maxHp;q.maxHp++;c.draw(o,2);yield* c.flush();}}
 }
 if(e==='useCard'||e==='respondCard'&&!d.forUse){
  if(e==='useCard'){if(c.g.swUsedTypes?.serial!==serial(c))c.g.swUsedTypes={serial:serial(c),types:[]};const type=category(d.card);if(!c.g.swUsedTypes.types.includes(type))c.g.swUsedTypes.types.push(type);}
  if(c.has(s,'swJiufa')){const m=p.marks.swJiufa??=[];if(!m.includes(d.card.kind))m.push(d.card.kind);if(m.length>=9)yield* jiufa(c,s);}
  if(c.has(s,'swYizhao'))yield* yizhao(c,s,rank(d.card));
 }
 if(e==='cardsDiscarded'&&c.has(s,'swYizhao'))for(const k of d.cards||[])yield* yizhao(c,s,rank(face(c,s,k)));
 if(e==='targetsSpecified'&&c.has(s,'swFengliao')&&d.targets.length===1){c.voice(s,'swFengliao');const t=d.targets[0],yin=!!p.marks.swFengliaoYin;p.marks.swFengliaoYin=!yin;if(yin)yield* damage(c,s,t,1,'fire');else{c.draw(t,1);yield* c.flush();}}
 if(e==='dyingRescueFinished'&&c.has(s,'swKunyu')){const ks=c.g.deck.filter(k=>k.kind==='huogong'||k.kind==='sha'&&k.nature==='fire');if(ks.length){c.voice(s,'swKunyu');const k=ks[c.random(ks.length)];c.remove(k);c.g.destroyedCardIds.add(k.id);p.hp=1;c.log(c.name(s)+'永久移除了'+c.label(k)+'，体力调整为1。');yield* c.flush();}}
 if(e==='beforeDamage'&&c.has(s,'swSanshou')&&(yield* ask(c,s,'三首 · 是否亮出三张牌尝试防止伤害？'))){c.voice(s,'swSanshou');const ks=Array.from({length:3},()=>c.takeTop()).filter(Boolean),used=c.g.swUsedTypes?.serial===serial(c)?c.g.swUsedTypes.types:[];show(c,s,ks);if(ks.some(k=>!used.includes(category(k))))d.cancelled=true;discard(c,ks);yield* c.flush();}
 if(e==='preparePhase'&&c.has(s,'swSijun')&&(p.marks.swHuang||0)>c.g.deck.length&&(yield* ask(c,s,'肆军 · 是否清空黄标记并取得点数和36的牌？'))){p.marks.swHuang=0;c.voice(s,'swSijun');const ks=sum36(c);for(const k of ks)c.remove(k);if(ks.length)c.gain(s,...ks);c.shuffleDeck();yield* c.hook('deckShuffled',s,{count:c.g.deckShuffleCount=(c.g.deckShuffleCount||0)+1});yield* c.flush();}
 if(e==='deckShuffled')c.g.swShuffled=serial(c);
 if(e==='turnEnd'&&c.g.swShuffled===serial(c))for(const o of owners(c,'swTianjie')){const ts=yield* manySeats(c,o,others(c,o),'天劫 · 可选择至多三名角色',3);if(ts.length){c.voice(o,'swTianjie');for(const t of ts)if(c.p(t).alive)yield* damage(c,o,t,Math.max(1,c.p(t).hand.filter(k=>face(c,t,k).kind==='shan').length),'thunder');}}
}
