import {cardInfo,damage,isRed,playable,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,largest,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,smallest,top,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const phaseKey=c=>String(c.g.phaseId??((c.g.turnSerial||0)+':'+c.g.phase));
const phaseCount=(c,s,id)=>perTurn(c,s)[id]?.[phaseKey(c)]||0;
function addPhase(c,s,id,n=1){const m=perTurn(c,s)[id]??={};m[phaseKey(c)]=(m[phaseKey(c)]||0)+n;}
const ready=(c,s,id)=>c.has(s,id)&&!phaseCount(c,s,id);
const allies=(c,s)=>c.order(s).filter(t=>t!==s&&c.p(t).alive&&c.kingdom(t)==='蜀');
function history(c,s){if(!c.g.swClassicAnnualHistory||c.g.swClassicAnnualHistory.serial!==c.g.turnSerial)c.g.swClassicAnnualHistory={serial:c.g.turnSerial,players:{}};return c.g.swClassicAnnualHistory.players[s]??={uses:{},skips:0};}
function* zhenjun(c,s){const possible=c.alive().filter(t=>c.p(t).hand.length>c.p(t).hp&&field(c,s,t).length),t=yield* seat(c,s,possible,'镇军（经典）· 可弃置一名角色的牌',true);if(t==null)return;c.voice(s,'swClassicZhenjun');const n=Math.max(0,c.p(t).hand.length-c.p(t).hp);let nonEquip=0;for(let i=0;i<n&&field(c,s,t).length;i++){const k=yield* zone(c,s,t,'镇军（经典）· 选择弃置的牌');if(!k)break;const eq=category(face(c,t,k))==='equip';if(c.discard(k,s)!==false&&!eq)nonEquip++;yield* c.flush();}if(!nonEquip)return;const pool=costs(c,s),value=yield* c.choose(s,'镇军（经典）· 选择后续效果',[...(pool.length>=nonEquip?[{value:'discard',label:'弃置'+nonEquip+'张牌'}]:[]),{value:'draw',label:'令其摸'+nonEquip+'张牌'}]);if(value==='discard')discard(c,yield* many(c,s,pool,'镇军（经典）· 弃置牌',nonEquip,nonEquip),s);else c.draw(t,nonEquip);yield* c.flush();}
function* yaoming(c,s){if(perTurn(c,s).swClassicYaoming)return;const large=others(c,s).filter(t=>c.p(t).hand.length>c.p(s).hand.length&&field(c,s,t,{equip:false}).length),small=others(c,s).filter(t=>c.p(t).hand.length<c.p(s).hand.length),options=[...large.map(t=>({value:'discard:'+t,target:t,label:'弃置'+c.name(t)+'的一张手牌'})),...small.map(t=>({value:'draw:'+t,target:t,label:'令'+c.name(t)+'摸一张牌'}))];if(!options.length)return;const val=yield* c.choose(s,'邀名（经典）· 每回合限一次',[...options,{value:'pass',label:'不发动'}]);if(val==='pass')return;perTurn(c,s).swClassicYaoming=true;c.voice(s,'swClassicYaoming');const [which,to]=val.split(':'),t=Number(to);if(which==='draw')c.draw(t,1);else{const k=yield* zone(c,s,t,'邀名（经典）· 弃置手牌',{equip:false});if(k)c.discard(k,s);}yield* c.flush();}
function* huaiyi(c,s){addPhase(c,s,'swClassicHuaiyi');c.voice(s,'swClassicHuaiyi');show(c,s,c.p(s).hand);yield* c.flush();const hand=[...c.p(s).hand],colors=[...new Set(hand.filter(k=>face(c,s,k).suit||face(c,s,k).color).map(k=>isRed(face(c,s,k))?'red':'black'))];if(colors.length<2)return;const color=yield* c.choose(s,'怀异（经典）· 弃置一种颜色的全部手牌',[{value:'red',label:'红色'},{value:'black',label:'黑色'}]),drops=hand.filter(k=>(isRed(face(c,s,k))?'red':'black')===color&&c.canDiscard(s,s,k));discard(c,drops,s);yield* c.flush();const targets=yield* manySeats(c,s,others(c,s).filter(t=>own(c.p(t)).length),'怀异（经典）· 可选择获得牌的角色',drops.length);let n=0;for(const t of c.order(s).filter(t=>targets.includes(t))){const k=yield* zone(c,s,t,'怀异（经典）· 获得一张牌',{gain:true});if(k){give(c,t,s,[k],s);if(c.p(s).hand.some(v=>v.id===k.id))n++;yield* c.flush();}}if(n>1)yield* c.loseHp(s);}
function* xuanfeng(c,s){for(let n=0;n<2&&c.p(s).alive;n++){const t=yield* seat(c,s,others(c,s).filter(t=>field(c,s,t).length),'旋风（经典）· 可弃置一名其他角色的一张牌（'+(n+1)+'/2）',true);if(t==null)break;if(!n)c.voice(s,'swClassicXuanfeng');const k=yield* zone(c,s,t,'旋风（经典）· 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();}}
function* zhanjue(c,s){const k={...virtual('juedou',[...c.p(s).hand]),swClassicZhanjueOwner:s,swClassicZhanjueVictims:[],swClassicZhanjuePhase:phaseKey(c)};yield* useCard(c,s,k,{cancellable:true,confirmUse:function*(){c.voice(s,'swClassicZhanjue');for(const material of k.subcards)c.remove(material,s);return true;}});}
function* qinwangProvide(c,s,forUse){const k=yield* pick(c,s,costs(c,s),'勤王（经典）· 弃置一张牌');if(!k)return null;c.voice(s,'swClassicQinwang');c.discard(k,s);yield* c.flush();for(const t of allies(c,s)){const supplied=yield* respond(c,t,'sha','勤王（经典）· 可为'+c.name(s)+'提供一张杀',{allowLord:false,source:s,forUse,provider:true});if(supplied){c.draw(t,1);yield* c.flush();return supplied;}}return null;}
function* qinwang(c,s){const t=yield* seat(c,s,c.alive().filter(t=>playable(c,s,virtual('sha'),{target:t})),'勤王（经典）· 选择杀的目标');if(t==null)return;const k=yield* qinwangProvide(c,s,true);if(k)yield* useProvidedSlash(c,s,t,k);}
function ganluPairs(c,s){const n=c.p(s).maxHp-c.p(s).hp,ps=c.alive(),out=[];for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const a=ps[i],b=ps[j];if((c.p(a).equip.length||c.p(b).equip.length)&&Math.abs(c.p(a).equip.length-c.p(b).equip.length)<=n)out.push([a,b]);}return out;}
function* ganlu(c,s){const pairs=ganluPairs(c,s),val=yield* c.choose(s,'甘露（经典）· 选择交换装备的两名角色',pairs.map(([a,b],i)=>({value:String(i),label:c.name(a)+' ↔ '+c.name(b)}))),[a,b]=pairs[Number(val)],ea=[...c.p(a).equip],eb=[...c.p(b).equip];addPhase(c,s,'swClassicGanlu');c.voice(s,'swClassicGanlu');for(const k of [...ea,...eb])c.remove(k,s);for(const [t,cards]of[[a,eb],[b,ea]])for(const k of cards){const slot=c.equipmentSlot(k);if(c.canEquip(t,k)&&c.p(t).equip.filter(e=>c.equipmentSlot(e)===slot).length<c.equipmentCapacity(t,slot))c.placeFieldCard(t,'equip',k);else c.discard(k,s);}yield* c.flush();}
function* buyi(c,s,t){if(!c.p(t).hand.length||!(yield* ask(c,s,'补益（经典）· 展示濒死角色一张手牌？')))return;const k=yield* zone(c,s,t,'补益（经典）· 选择展示牌',{gain:true,equip:false});if(!k)return;c.voice(s,'swClassicBuyi');show(c,t,[k]);yield* c.flush();if(category(face(c,t,k))!=='basic'){c.discard(k,t);yield* c.flush();if(c.p(t).alive)yield* c.recover(t);}}
function* yanzhu(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>own(c.p(t)).length),'宴诛（经典）· 选择一名有牌的角色'),p=c.p(t),opts=[...(costs(c,t).length?[{value:'discard',label:'弃置一张牌'}]:[]),...(p.equip.length?[{value:'equip',label:'交出装备区所有牌，令其失去宴诛'}]:[])];addPhase(c,s,'swClassicYanzhu');c.voice(s,'swClassicYanzhu');if(!opts.length)return;const choice=yield* c.choose(t,'宴诛（经典）· 选择',opts);if(choice==='equip'){give(c,t,s,[...p.equip]);(c.p(s).disabledSkills??=[]).push('swClassicYanzhu');}else c.discard(yield* pick(c,t,costs(c,t),'宴诛（经典）· 弃置一张牌'),t);yield* c.flush();}
function* xingxue(c,s){const p=c.p(s),n=(c.has(s,'swClassicYanzhu')||c.has(s,'宴诛'))?p.hp:p.maxHp,ts=yield* manySeats(c,s,c.alive(),'兴学（经典）· 可选择依次摸牌并置顶的角色',Math.max(0,n));if(!ts.length)return;c.voice(s,'swClassicXingxue');for(const t of c.order(s).filter(t=>ts.includes(t))){if(!c.p(t).alive)continue;c.draw(t,1);yield* c.flush();const k=yield* pick(c,t,own(c.p(t)),'兴学（经典）· 将一张牌置于牌堆顶');if(k)top(c,[k]);yield* c.flush();}}
function* kuangbi(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>own(c.p(t)).length),'匡弼（经典）· 选择一名其他角色'),cards=yield* many(c,t,own(c.p(t)),'匡弼（经典）· 可放置至多三张牌',0,3);addPhase(c,s,'swClassicKuangbi');c.voice(s,'swClassicKuangbi');if(!cards.length)return;(c.p(s).marks.swClassicKuangbiRecords??=[]).push({from:t,ids:cards.map(k=>k.id)});c.toPile(s,'swClassicKuangbi',cards,t);yield* c.flush();}
function* fuli(c,s){if(c.p(s).marks.swClassicFuli||!(yield* ask(c,s,'伏枥（经典）· 回复体力并翻面？')))return;c.p(s).marks.swClassicFuli=true;c.voice(s,'swClassicFuli');const n=new Set(c.alive().map(t=>c.kingdom(t))).size;yield* c.recover(s,Math.max(0,n-c.p(s).hp));if(c.p(s).alive)yield* c.turnOver(s);}
function* chengxiang(c,s){if(!(yield* ask(c,s,'称象（经典）· 亮出四张牌并获得点数和至多13的牌？')))return;c.voice(s,'swClassicChengxiang');const cards=Array.from({length:4},()=>c.takeTop()),got=[];show(c,s,cards);yield* c.flush();let sum=0;while(cards.some(k=>!got.includes(k)&&rank(k)+sum<=13)){const k=yield* pick(c,s,cards.filter(k=>!got.includes(k)&&rank(k)+sum<=13),'称象（经典）· 可获得一张牌（点数和 '+sum+'/13）',true);if(!k)break;got.push(k);sum+=rank(k);}c.gain(s,...got);discard(c,cards.filter(k=>!got.includes(k)));yield* c.flush();}
function* fenli(c,s,d){const p=c.p(s),f={draw:q=>q.hand.length,play:q=>q.hp,discard:q=>q.equip.length}[d.phase];if(!d.skip&&f&&(d.phase!=='discard'||p.equip.length)&&largest(c,s,f)&&(yield* ask(c,s,'奋励（经典）· 跳过'+{draw:'摸牌',play:'出牌',discard:'弃牌'}[d.phase]+'阶段？'))){c.voice(s,'swClassicFenli');d.skip=true;}}
function* pingkou(c,s){const n=history(c,s).skips;if(!n)return;const ts=yield* manySeats(c,s,others(c,s),'平寇（经典）· 可造成伤害的角色',n);if(!ts.length)return;c.voice(s,'swClassicPingkou');for(const t of c.order(s).filter(t=>ts.includes(t)))if(c.p(t).alive)yield* damage(c,s,t);}
function* anguoPart(c,t,n){const p=c.p(t);if(!p.alive||!smallest(c,t,[q=>q.hand.length,q=>q.hp,q=>q.equip.length][n]))return false;if(n===0)c.draw(t,1);else if(n===1){if(p.hp>=p.maxHp)return false;yield* c.recover(t);}else{const cards=c.g.deck.filter(k=>cardInfo(k.kind)?.type==='equip'&&playable(c,t,k));if(!cards.length)return false;const k=cards[c.random(cards.length)];yield* useCard(c,t,k,{fromPile:[k]});}yield* c.flush();return true;}
function* anguo(c,s){const t=yield* seat(c,s,others(c,s),'安国（经典）· 选择一名其他角色');addPhase(c,s,'swClassicAnguo');c.voice(s,'swClassicAnguo');const used=[];for(let n=0;n<3;n++)used[n]=yield* anguoPart(c,t,n);for(let n=0;n<3;n++)if(!used[n])yield* anguoPart(c,s,n);}
function* jiefan(c,s){const t=yield* seat(c,s,c.alive(),'解烦（经典）· 选择受益角色');c.p(s).marks.swClassicJiefan=true;c.voice(s,'swClassicJiefan');const ts=c.order(s).filter(w=>inRange(c,w,t));for(const w of ts)if(c.p(w).alive&&c.p(t).alive){const k=yield* pick(c,w,costs(c,w).filter(k=>cardInfo(face(c,w,k).kind)?.slot==='weapon'),'解烦（经典）· 可弃置武器，否则令目标摸一张',true);if(k)c.discard(k,w);else c.draw(t,1);yield* c.flush();}}
function* shenxing(c,s){c.voice(s,'swClassicShenxing');discard(c,yield* many(c,s,costs(c,s),'慎行（经典）· 弃置两张牌',2,2),s);yield* c.flush();c.draw(s,1);yield* c.flush();}
function* sanyao(c,s){const t=yield* seat(c,s,c.alive().filter(t=>largest(c,t,p=>p.hp)),'散谣（经典）· 选择全场体力最多的一名角色'),k=yield* pick(c,s,costs(c,s),'散谣（经典）· 弃置一张牌');addPhase(c,s,'swClassicSanyao');c.voice(s,'swClassicSanyao');c.discard(k,s);yield* c.flush();if(c.p(t).alive)yield* damage(c,s,t);}
function* zhiman(c,s,d){if(d.target===s||d.cancelled||!(yield* ask(c,s,'制蛮（经典）· 防止伤害并获得其场上的一张牌？')))return;d.cancelled=true;c.voice(s,'swClassicZhiman');const k=yield* zone(c,s,d.target,'制蛮（经典）· 获得装备或判定区的一张牌',{gain:true,hand:false,judge:true});if(k){give(c,d.target,s,[k],s);yield* c.flush();}}
export function activeSkills(c,s){const p=c.p(s),out=[];const add=(id,label,ok=true)=>{if(ready(c,s,id)&&ok)out.push(active(id,label+'（经典）'));};add('swClassicHuaiyi','怀异',p.hand.length);add('swClassicGanlu','甘露',ganluPairs(c,s).length);add('swClassicYanzhu','宴诛',others(c,s).some(t=>own(c.p(t)).length));add('swClassicKuangbi','匡弼',others(c,s).some(t=>own(c.p(t)).length));add('swClassicAnguo','安国',others(c,s).length);add('swClassicSanyao','散谣',costs(c,s).length);if(c.has(s,'swClassicZhanjue')&&phaseCount(c,s,'swClassicZhanjueDraw')<2&&p.hand.length&&playable(c,s,virtual('juedou',p.hand)))out.push(active('swClassicZhanjue','战绝（经典）'));if(c.has(s,'swClassicQinwang')&&costs(c,s).length&&allies(c,s).length&&playable(c,s,virtual('sha')))out.push(active('swClassicQinwang','勤王（经典）'));if(c.has(s,'swClassicJiefan')&&!p.marks.swClassicJiefan)out.push(active('swClassicJiefan','解烦（经典）'));if(c.has(s,'swClassicShenxing')&&costs(c,s).length>=2)out.push(active('swClassicShenxing','慎行（经典）'));return out;}
const actions={swClassicHuaiyi:huaiyi,swClassicZhanjue:zhanjue,swClassicQinwang:qinwang,swClassicGanlu:ganlu,swClassicYanzhu:yanzhu,swClassicKuangbi:kuangbi,swClassicAnguo:anguo,swClassicJiefan:jiefan,swClassicShenxing:shenxing,swClassicSanyao:sanyao};
export function* useSkill(c,s,id){if(!actions[id])return false;yield* actions[id](c,s);return true;}
export function publicState(g,p){return {marks:[...(p.marks.swClassicFuli?['伏枥（经典）已用']:[]),...(p.marks.swClassicJiefan?['解烦（经典）已用']:[])],piles:p.piles?.swClassicKuangbi?.length?[{name:'匡弼（经典）',cards:p.piles.swClassicKuangbi}]:[]};}
export function* heroHook(c,event,s,d={}){const p=c.p(s),card=d.card;
 if(event==='preparePhase'&&c.has(s,'swClassicZhenjun'))yield* zhenjun(c,s);
 if((event==='afterDamage'||event==='afterDealDamage')&&c.has(s,'swClassicYaoming'))yield* yaoming(c,s);
 if(event==='loseCards'&&d.zones?.includes('equip')&&c.has(s,'swClassicXuanfeng'))yield* xuanfeng(c,s);
 if(event==='afterDiscardPhase'&&d.discarded>=2&&c.has(s,'swClassicXuanfeng'))yield* xuanfeng(c,s);
 if(event==='beforeRespond'&&d.kind==='sha'&&d.allowLord&&!d.card&&c.has(s,'swClassicQinwang')&&costs(c,s).length&&allies(c,s).length&&(yield* ask(c,s,'勤王（经典）· 弃牌请求蜀势力角色提供杀？')))d.card=yield* qinwangProvide(c,s,d.forUse);
 if(event==='damageLanded'&&card?.swClassicZhanjueOwner!=null&&!card.swClassicZhanjueVictims.includes(s))card.swClassicZhanjueVictims.push(s);
 if(event==='cardFinished'&&card?.swClassicZhanjueOwner===s){for(const t of [s,...card.swClassicZhanjueVictims])if(c.p(t).alive){c.draw(t,1);if(t===s){const map=perTurn(c,s).swClassicZhanjueDraw??={};map[card.swClassicZhanjuePhase]=(map[card.swClassicZhanjuePhase]||0)+1;}yield* c.flush();}}
 if(event==='dying'){for(const o of owners(c,'swClassicBuyi'))if(p.alive&&p.hp<=0)yield* buyi(c,o,s);if(p.alive&&p.hp<=0&&c.has(s,'swClassicFuli'))yield* fuli(c,s);}
 if(event==='endPhase'&&c.has(s,'swClassicXingxue'))yield* xingxue(c,s);
 if(event==='turnStart'&&p.marks.swClassicKuangbiRecords?.length){const records=p.marks.swClassicKuangbiRecords;delete p.marks.swClassicKuangbiRecords;for(const rec of records){const cards=(p.piles.swClassicKuangbi||[]).filter(k=>rec.ids.includes(k.id));for(const k of cards)c.remove(k);c.gain(s,...cards);if(c.p(rec.from)?.alive)c.draw(rec.from,cards.length);yield* c.flush();}}
 if(event==='afterDamage'&&c.has(s,'swClassicChengxiang'))yield* chengxiang(c,s);
 if(event==='beforePhase'&&c.has(s,'swClassicFenli'))yield* fenli(c,s,d);
 if(event==='phaseSkipped')history(c,s).skips++;
 if(event==='turnEnd'&&c.has(s,'swClassicPingkou'))yield* pingkou(c,s);
 if(event==='useCard'&&c.g.inPlay&&c.g.turn===s&&!d.supersededUse){const uses=history(c,s).uses;uses[phaseKey(c)]=(uses[phaseKey(c)]||0)+1;}
 if(event==='afterPlayPhase'&&c.has(s,'swClassicJingce')&&(history(c,s).uses[phaseKey(c)]||0)>=p.hp&&(yield* ask(c,s,'精策（经典）· 摸两张牌？'))){c.voice(s,'swClassicJingce');c.draw(s,2);yield* c.flush();}
 if(event==='beforeDealDamage'&&c.has(s,'swClassicZhiman'))yield* zhiman(c,s,d);
}
// Filled below from the audited BWIKI classic text, independently of current jie rules.
export const extraSkillTexts = {
  "swClassicZhenjun": "镇军：准备阶段，你可以弃置一名角色的X张牌（X为其手牌数减体力值），然后你选择一项：1.弃置等同于其中非装备牌数的牌；2.令其摸等量张牌。",
  "swClassicYaoming": "邀名：每回合限一次，当你造成或受到伤害后，你可以选择一项：1.弃置一名手牌数大于你的其他角色的一张手牌；2.令一名手牌数小于你的其他角色摸一张牌。",
  "swClassicHuaiyi": "怀异：出牌阶段限一次，你可以展示所有手牌，若包含两种颜色，你弃置其中一种颜色的所有牌，然后获得至多X名角色的各一张牌（X为你以此法弃置的手牌数）。若你获得的牌大于一张，你失去1点体力。",
  "swClassicXuanfeng": "旋风：当你于弃牌阶段弃置至少两张牌，或当你失去装备区里的牌后，你可以依次弃置任意名其他角色的共计至多两张牌。",
  "swClassicZhanjue": "战绝：出牌阶段，你可以将所有手牌当【决斗】使用，然后你和因此受伤的角色各摸一张牌。若你本阶段以此法摸过至少两张牌，本阶段此技能失效。",
  "swClassicQinwang": "勤王：主公技，当你需要使用或打出【杀】时，你可以弃置一张牌，令所有其他蜀势力角色依次选择是否打出一张【杀】，若有角色打出【杀】，视为你使用或打出此【杀】，然后打出【杀】的其他角色摸一张牌。",
  "swClassicGanlu": "甘露：出牌阶段限一次，你可以令两名装备区里的牌数之差不大于X的角色交换装备区里的牌（X为你已损失的体力值）。",
  "swClassicBuyi": "补益：当一名角色进入濒死状态时，你可以展示其一张手牌，然后若此牌不为基本牌，该角色弃置此牌并回复1点体力。",
  "swClassicYanzhu": "宴诛：出牌阶段限一次，你可以令一名有牌的其他角色选择一项：1.弃置一张牌；2.令你获得其装备区里的所有牌（至少一张），然后你失去此技能。",
  "swClassicXingxue": "兴学：结束阶段，你可以令至多X名角色依次摸一张牌并将一张牌置于牌堆顶（若你拥有技能“宴诛”，则X为你的体力值，否则X为你的体力上限）。",
  "swClassicKuangbi": "匡弼：出牌阶段限一次，你可以令一名其他角色将至多三张牌置于你的武将牌上。若如此做，你的下个回合开始时，你获得这些牌，然后该角色摸等量的牌。",
  "swClassicFuli": "伏枥：限定技，当你处于濒死状态时，你可以将体力回复至X点（X为全场势力数），然后你翻面。",
  "swClassicChengxiang": "称象：当你受到伤害后，你可以亮出牌堆顶的四张牌，获得其中任意张点数之和不大于13的牌。",
  "swClassicFenli": "奋励：若你的手牌数/体力值/装备区里的牌数（装备区里须有牌）为全场最大，你可以跳过摸牌阶段/出牌阶段/弃牌阶段。",
  "swClassicPingkou": "平寇：回合结束时，你可以对至多X名其他角色各造成1点伤害（X为你本回合跳过的阶段数）。",
  "swClassicAnguo": "安国：出牌阶段限一次，你可以选择一名其他角色，若其手牌数/体力值/装备区内的牌数为全场最少，其摸一张牌/回复1点体力/随机使用一张装备牌。若该角色有未执行的分支且你满足条件，你执行之。",
  "swClassicJingce": "精策：出牌阶段结束时，若你本阶段使用过的牌数不小于体力值，你可以摸两张牌。",
  "swClassicJiefan": "解烦：限定技，出牌阶段，你可以选择一名角色，令所有攻击范围内含有其的角色依次选择一项：1.弃置一张武器牌；2.令其摸一张牌。",
  "swClassicShenxing": "慎行：出牌阶段，你可以弃置两张牌，摸一张牌。",
  "swClassicSanyao": "散谣：出牌阶段限一次，你可以弃置一张牌，对全场体力值最大的一名角色造成1点伤害。",
  "swClassicZhiman": "制蛮：当你对其他角色造成伤害时，你可以防止此伤害，然后获得其场上的一张牌。"
};
export const skillState = {
  "swClassicZhenjun": [],
  "swClassicYaoming": [
    "marks.annualTurn.swClassicYaoming"
  ],
  "swClassicHuaiyi": [
    "marks.annualTurn.swClassicHuaiyi"
  ],
  "swClassicXuanfeng": [],
  "swClassicZhanjue": [
    "marks.annualTurn.swClassicZhanjueDraw"
  ],
  "swClassicQinwang": [],
  "swClassicGanlu": [
    "marks.annualTurn.swClassicGanlu"
  ],
  "swClassicBuyi": [],
  "swClassicYanzhu": [
    "marks.annualTurn.swClassicYanzhu"
  ],
  "swClassicXingxue": [],
  "swClassicKuangbi": [
    "marks.annualTurn.swClassicKuangbi"
  ],
  "swClassicFuli": [
    "marks.swClassicFuli"
  ],
  "swClassicChengxiang": [],
  "swClassicFenli": [],
  "swClassicPingkou": [],
  "swClassicAnguo": [
    "marks.annualTurn.swClassicAnguo"
  ],
  "swClassicJingce": [],
  "swClassicJiefan": [
    "marks.swClassicJiefan"
  ],
  "swClassicShenxing": [],
  "swClassicSanyao": [
    "marks.annualTurn.swClassicSanyao"
  ],
  "swClassicZhiman": []
};
