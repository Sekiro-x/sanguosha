import {cardInfo,damage,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,gainSkill,loseSkill,many,manySeats,materials,noResponse,nonlocked,others,own,owners,pick,rank,seat,serial,turn,virtual} from '../shared.mjs';
export const extraSkillTexts={swCuixin:'摧心：当你对上家/下家使用牌结算结束后，若此牌不为以此法视为使用的牌，你可以视为对下家/上家使用一张与此牌牌名相同的牌。',swLishi:'立世：锁定技，结束阶段，若你没有“凛”，你受到1点雷电伤害；若你有“凛”，你失去任意个“凛”并选择等量选项令所有其他角色执行：1.下个准备和结束阶段非锁定技失效；2.下个判定阶段在【闪电】、【乐不思蜀】和【兵粮寸断】中选择两个并依次进行判定；3.下个摸牌阶段摸到的牌若颜色相同，则全部弃置；4.下个出牌阶段每种类型的牌仅能使用一张；5.下个弃牌阶段弃置的牌改为被你获得。'};
export const skillState={swTuoyu:['marks.swAreas','marks.swAreaCards'],swXianjin:['marks.swXianjin','marks.swAreas'],swQijing:['marks.swQijing'],swCuixin:[],swLinjie:[],swDuzhang:['marks.qyExpansionTurn.swDuzhang'],swJianghuo:['marks.swJianghuo'],swLishi:[]};
const areaNames={fertile:'丰田',canal:'清渠',mountain:'峻山'};
const zones=(c,s,k)=>[...new Set(materials(k).flatMap(k=>Object.keys(c.p(s).marks.swAreaCards||{}).filter(a=>c.p(s).marks.swAreaCards[a]?.includes(k.id))))];
export const ignoresCardDistance=(c,s,t,k)=>!!k?.swCanal||c.has(s,'swTuoyu')&&zones(c,s,k).includes('canal');
export const ignoresCardLimit=ignoresCardDistance;
export const ignoreSlashRange=ignoresCardDistance;
export const handLimitBonus=(c,s)=>c.has(s,'swDuzhang')?c.p(s).marks.swLin||0:0;
export function skillDisabled(c,s,id){const m=c.p(s).marks.swLishi;return !!m&&c.g.turn===s&&((m.sealPrep&&c.g.phase==='准备阶段')||(m.sealEnd&&c.g.phase==='结束阶段'))&&nonlocked(c,id);}
export function cardAllowed(c,s,k,mode){const m=c.p(s).marks.swLishi;return !(mode==='use'&&c.g.turn===s&&c.g.inPlay&&m?.playActive?.includes(category(k)));}
function* distribute(c,s){const p=c.p(s),areas=p.marks.swAreas||[];p.marks.swAreaCards={};let available=[...p.hand];for(const a of areas){if(!available.length)break;const ks=yield* many(c,s,available,'拓域 · 分配至'+areaNames[a]+'（至多五张）',0,Math.min(5,available.length));p.marks.swAreaCards[a]=ks.map(k=>k.id);available=available.filter(k=>!ks.includes(k));}c.voice(s,'swTuoyu');}
function* develop(c,s){const p=c.p(s);p.marks.swXianjin=(p.marks.swXianjin||0)+1;if(p.marks.swXianjin<2)return;p.marks.swXianjin-=2;const left=Object.keys(areaNames).filter(a=>!p.marks.swAreas?.includes(a));if(!left.length)return;const a=yield* c.choose(s,'险进 · 开发一个手牌副区域',left.map(value=>({value,label:areaNames[value]})));(p.marks.swAreas??=[]).push(a);const most=c.alive().every(t=>p.hand.length>=c.p(t).hand.length);c.voice(s,'swXianjin');c.draw(s,most?1:p.marks.swAreas.length);yield* c.flush();}
function neighbours(c,s){const order=c.order(s),prev=order.at(-1),next=order[1];return {prev,next};}
function* lishi(c,s){const p=c.p(s),n=p.marks.swLin||0;c.voice(s,'swLishi');if(!n){yield* damage(c,null,s,1,'thunder');return;}const choices=[['seal','下个准备和结束阶段非锁定技失效'],['judge','下个判定阶段执行两个延时判定'],['draw','下个摸牌阶段同色牌全部弃置'],['play','下个出牌阶段每种类别仅一张'],['discard','下个弃牌阶段弃牌由你获得']],max=Math.min(5,n),picked=[];for(let i=0;i<max;i++){const a=yield* c.choose(s,'立世 · 选择要消耗凛的效果（已选'+picked.length+'）',[...choices.filter(([k])=>!picked.includes(k)).map(([value,label])=>({value,label})),{value:'pass',label:'完成选择'}]);if(a==='pass')break;picked.push(a);}p.marks.swLin-=picked.length;for(const t of others(c,s)){const m=c.p(t).marks.swLishi??={};for(const a of picked){if(a==='seal'){m.sealPrep=true;m.sealEnd=true;}else if(a==='discard')m.discard=s;else m[a]=true;}}}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='gameStart'&&c.has(s,'swTuoyu')){p.marks.swAreas=[];p.marks.swAreaCards={};c.voice(s,'swTuoyu');}
 if((e==='enterPlayPhase'||e==='afterPlayPhase')&&c.has(s,'swTuoyu'))yield* distribute(c,s);
 if(e==='beforeUseCommit'&&c.has(s,'swTuoyu')){const a=zones(c,s,d.card);if(a.includes('fertile'))d.card.swFertile=true;if(a.includes('canal'))d.card.swCanal=true;if(a.includes('mountain'))noResponse(d.card,c.alive());}
 if(e==='beforeDealDamage'&&d.card?.swFertile)d.amount++;
 if(e==='beforeRecover'&&d.card?.swFertile)d.amount++;
 if(e==='damageFinished'){
  p.marks.swEverDamaged=true;
  const both=[s,...(d.source!=null&&d.source!==s?[d.source]:[])];for(const o of both)if(c.has(o,'swXianjin'))yield* develop(c,o);
  for(const o of owners(c,'swLinjie'))if(o!==s&&(p.marks.swLin||0)>0&&p.hand.length){const k=p.hand[c.random(p.hand.length)];if(!c.canDiscard(s,s,k))continue;c.voice(o,'swLinjie');c.discard(k,s);yield* c.flush();if(!p.hand.length&&p.alive){p.marks.swLin=0;yield* damage(c,o,s,1);}}
 }
 if(e==='turnEnd')for(const o of owners(c,'swQijing')){const q=c.p(o);if(!q.marks.swQijing&&q.marks.swAreas?.length===3){q.marks.swQijing=true;c.voice(o,'swQijing');yield* c.loseMaxHp(o,1);if(!q.alive)continue;gainSkill(c,o,'swCuixin');const ts=c.tableOrder().filter(t=>t!==o&&c.p(t).alive);if(ts.length>=2){const t=yield* seat(c,o,ts,'奇径 · 移至此角色之前的两名相邻其他角色之间');c.reseat(o,t);}c.extraTurn(o);}}
 if(e==='cardFinished'&&c.has(s,'swCuixin')&&!d.card?.swCuixin){const {prev,next}=neighbours(c,s),targets=[];if(d.targets?.includes(prev)&&next!=null)targets.push(next);if(d.targets?.includes(next)&&prev!=null)targets.push(prev);for(const t of [...new Set(targets)]){const k={...virtual(d.card.kind,[],d.card.nature),swCuixin:true};if(c.p(t).alive&&playable(c,s,k,{target:t,healTarget:k.kind==='tao'?t:undefined,noLimit:true,singleTarget:true})&&(yield* ask(c,s,'摧心 · 是否对'+c.name(t)+'视为使用同名牌？')))yield* useCard(c,s,k,{target:t,healTarget:k.kind==='tao'?t:undefined,noLimit:true,singleTarget:true});}}
 if(e==='roundStart')for(const o of owners(c,'swLinjie')){const t=yield* seat(c,o,c.alive().filter(t=>!c.p(t).marks.swLin),'凛界 · 可伤害一名没有凛的角色',true);if(t!=null){c.voice(o,'swLinjie');yield* damage(c,o,t,1);if(c.p(t).alive)c.p(t).marks.swLin=(c.p(t).marks.swLin||0)+1;}}
 if(e==='targetsSpecified'&&color(d.card)==='black'&&d.targets?.length===1)for(const o of [...new Set([s,d.targets[0]])])if(c.has(o,'swDuzhang')&&!turn(c,o).swDuzhang){turn(c,o).swDuzhang=true;c.voice(o,'swDuzhang');c.p(o).marks.swLin=(c.p(o).marks.swLin||0)+1;c.draw(o,1);yield* c.flush();}
 if(e==='turnBeginning'&&c.has(s,'swJianghuo')&&!p.marks.swJianghuo&&c.g.players.every(q=>q.marks.swEverDamaged)){p.marks.swJianghuo=true;c.voice(s,'swJianghuo');let total=0;for(const q of c.g.players){total+=q.marks.swLin||0;q.marks.swLin=0;}p.marks.swLin=total;c.draw(s,total);p.maxHp++;loseSkill(c,s,'swLinjie');gainSkill(c,s,'swLishi');yield* c.flush();}
 if(e==='endPhase'&&c.has(s,'swLishi'))yield* lishi(c,s);
 const m=p.marks.swLishi;if(!m)return;
 if(e==='beforePhase'){
  if(d.phase==='judge')delete m.sealPrep;
  if(d.phase==='draw'&&m.skipDraw){delete m.skipDraw;d.skip=true;}
  if(d.phase==='play'){if(m.skipPlay){delete m.skipPlay;d.skip=true;}if(m.play){delete m.play;m.playActive=[];}}
  if(d.phase==='draw'&&m.draw){delete m.draw;m.drawActive=[];}
 }
 if(e==='judgePhaseStart'&&m.judge){delete m.judge;const choices=['shandian','lebu','bingliang'],selected=[];for(let i=0;i<2;i++){const a=yield* c.choose(s,'立世 · 选择第'+(i+1)+'项判定',choices.filter(k=>!selected.includes(k)).map(value=>({value,label:cardInfo(value).name})));selected.push(a);const r=yield* judge(c,s,cardInfo(a).name);if(a==='shandian'&&(r?.suit==='spade'&&rank(r)>=2&&rank(r)<=9||c.lightningEffective(s,r,{kind:a})))yield* damage(c,null,s,3,'thunder',{kind:a});if(a==='lebu'&&r?.suit!=='heart')m.skipPlay=true;if(a==='bingliang'&&r?.suit!=='club')m.skipDraw=true;if(!p.alive)break;}}
 if(e==='cardsDrawn'&&c.g.drawing===s&&m.drawActive)m.drawActive.push(...d.cards);
 if(e==='afterDrawPhase'&&m.drawActive){const ks=m.drawActive;delete m.drawActive;if(ks.length&&new Set(ks.map(color)).size===1){discard(c,ks.filter(k=>p.hand.some(x=>x.id===k.id)),s);yield* c.flush();}}
 if(e==='useCard'&&c.g.turn===s&&c.g.inPlay&&m.playActive)m.playActive.push(category(d.card));
 if(e==='afterPlayPhase'||e==='phaseSkipped'&&d.phase==='play')delete m.playActive;
 if(e==='cardsDiscarded'&&m.discard!=null&&c.g.discarding===s&&c.p(m.discard)?.alive){const ks=(d.cards||[]).filter(k=>c.g.discard.some(q=>q.id===k.id));for(const k of ks)c.remove(k);if(ks.length)c.gain(m.discard,...ks);yield* c.flush();}
 if(e==='afterDiscardPhase'||e==='phaseSkipped'&&d.phase==='discard')delete m.discard;
 if(e==='afterEndPhase')delete m.sealEnd;
}
