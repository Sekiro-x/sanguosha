import {cardInfo,damage,equipmentSlot,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {printedCardText} from '../../xianding/shenwu/card-texts.mjs';
import {active,ask,category,discard,give,many,manySeats,others,own,owners,perTurn,pick,seat,virtual,zone} from '../../yijiangchengming/shared.mjs';
const damageNames=['sha','juedou','nanman','wanjian','huogong','shandian'];
const damageCard=k=>damageNames.includes(k.kind);
const black=k=>k?.color==='black'||['spade','club'].includes(k?.suit);
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const cardName=k=>k.weaponName||(k.kind==='sha'&&k.nature?({fire:'火',thunder:'雷'}[k.nature]||''):'')+(cardInfo(k.kind)?.name||k.name||k.kind);
const free=(c,s,k)=>mats(k).length>0&&mats(k).every(v=>c.p(s).marks.wzFreeCards?.includes(v.id));
const juxiKinds=(c,s)=>damageNames.filter(kind=>!perTurn(c,s).wzJuxi?.includes(kind)&&playable(c,s,virtual(kind),{noLimit:true}));
const juxiAvailable=(c,s)=>!(c.p(s).marks.wzJuxiBlocked?.phase===(c.g.phaseId||0))&&!c.p(s).hand.some(k=>damageCard(face(c,s,k))&&playable(c,s,face(c,s,k)))&&juxiKinds(c,s).length;
export function activeSkills(c,s){const p=c.p(s),out=[];if(c.has(s,'wzJuxi')&&juxiAvailable(c,s))out.push(active('wzJuxi','举袭'));if(c.has(s,'wzXiaowu')&&!p.turnMarks.wzXiaowu&&costs(c,s).length)out.push(active('wzXiaowu','骁武'));if(c.has(s,'wzZhongtao')&&!p.turnMarks.wzZhongtao)out.push(active('wzZhongtao','众讨'));if(c.has(s,'wzNingpao')&&!p.turnMarks.wzNingpao&&costs(c,s).length)out.push(active('wzNingpao','凝袍'));return out;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;const p=c.p(s);if(id==='wzJuxi'){const kind=yield* c.choose(s,'举袭 · 选择本回合未使用过的伤害牌',juxiKinds(c,s).map(value=>({value,label:cardInfo(value).name})));let nature;if(kind==='sha')nature=yield* c.choose(s,'举袭 · 选择杀的属性',[{value:'normal',label:'普通杀'},{value:'fire',label:'火杀'},{value:'thunder',label:'雷杀'}]);let confirmed=false;yield* useCard(c,s,virtual(kind,[],nature==='normal'?undefined:nature),{noLimit:true,cancellable:true,confirmUse:function*(){c.voice(s,id);(perTurn(c,s).wzJuxi??=[]).push(kind);confirmed=true;return true;}});if(confirmed)p.marks.wzJuxiBlocked={phase:c.g.phaseId||0,kind};}if(id==='wzXiaowu'){p.turnMarks.wzXiaowu=true;p.marks.wzXiaowuPending=true;c.voice(s,id);const k=yield* pick(c,s,costs(c,s),'骁武 · 弃置一张牌');c.discard(k,s);yield* c.flush();const n=perTurn(c,s).wzXiaowuTwo?2:1,pool=c.g.deck.filter(k=>k.kind==='sha'||printedCardText[k.kind]?.includes('【杀】')),got=[];for(let i=0;i<n&&pool.length;i++){const k=pool.splice(c.random(pool.length),1)[0];c.remove(k);got.push(k);}c.gain(s,...got);(p.marks.wzFreeCards??=[]).push(...got.map(k=>k.id));yield* c.flush();}if(id==='wzZhongtao'){p.turnMarks.wzZhongtao=true;c.voice(s,id);yield* zhongtao(c,s);}if(id==='wzNingpao')yield* ningpao(c,s);return true;}
// Wiki 连招技: B targets specified; the immediately preceding used card A must not itself have activated this same combo. Responses do not advance the history, and history crosses turns.
function combo(c,s,d,id,a,b){const frame=d.card.wzCombo;return c.has(s,id)&&frame?.owner===s&&frame.previous&&!frame.previous.triggered.includes(id)&&a(frame.previous)&&b(d.card)&&!frame.current.triggered.includes(id);}
function markCombo(c,s,d,id){d.card.wzCombo.current.triggered.push(id);c.voice(s,id);}
function* zhuitao(c,s,d){const target=yield* seat(c,s,others(c,s).filter(t=>!perTurn(c,s).wzZhuitao?.includes(t)),'追讨 · 可选本回合未选角色，摸二并追讨',true);if(target==null)return;markCombo(c,s,d,'wzZhuitao');(perTurn(c,s).wzZhuitao??=[]).push(target);c.draw(s,2);yield* c.flush();}
function* baguan(c,s,d){const n=Math.max(0,...c.p(s).equip.filter(k=>equipmentSlot(k)==='weapon').map(k=>[...cardName(k)].length)),pool=c.p(s).hand;if(!n||!pool.length||!playable(c,s,virtual('sha')))return;const ks=yield* many(c,s,pool,'霸关 · 可将至多'+n+'张手牌当伤害等于张数的杀',0,Math.min(n,pool.length));if(!ks.length)return;const card={...virtual('sha',ks),wzBaguanDamage:ks.length};yield* useCard(c,s,card,{cancellable:true,confirmUse:function*(){markCombo(c,s,d,'wzBaguan');for(const k of ks)c.remove(k,s);yield* c.flush();return true;}});}
function* porong(c,s,d){if(!(yield* ask(c,s,'破戎 · 获得目标及其相邻角色各一张手牌，并对此杀目标额外结算一次？')))return;markCombo(c,s,d,'wzPorong');for(const target of [...d.targets])if(c.p(target).alive){const alive=c.alive(),index=alive.indexOf(target),ts=[...new Set([target,alive[(index+alive.length-1)%alive.length],alive[(index+1)%alive.length]])];for(const t of ts){if(t===s)continue;const pool=c.p(t).hand;if(pool.length){const k=pool[c.random(pool.length)];give(c,t,s,[k]);yield* c.flush();}}(d.extraTargetEffects??={})[target]=(d.extraTargetEffects[target]||0)+1;}}

function* zhongtao(c,s){const p=c.p(s),names={spade:'黑桃',heart:'红桃',club:'梅花',diamond:'方块'},chosen=[],max=Math.min(4,Math.max(0,p.maxHp-p.hp)+1);while(chosen.length<max){const suit=yield* c.choose(s,'众讨 · 选择至多'+max+'种花色',[...Object.keys(names).filter(v=>!chosen.includes(v)).map(value=>({value,label:names[value]})),{value:'done',label:'完成选择'}]);if(suit==='done')break;chosen.push(suit);}for(const suit of chosen){const pool=[...c.alive().flatMap(t=>[...c.p(t).equip,...c.p(t).judges]),...c.g.discard,...c.g.deck].filter(k=>k.suit===suit);if(pool.length){const k=pool[c.random(pool.length)];give(c,s,s,[k]);yield* c.flush();}}}
function* jizhan(c,s,d){const m=perTurn(c,s);if(m.wzJizhanDisabled||!(yield* ask(c,s,'极斩 · 可弃置其他角色的牌或造成伤害？')))return;markCombo(c,s,d,'wzJizhan');const n=m.wzJizhan=(m.wzJizhan||0)+1,choice=yield* c.choose(s,'极斩 · 选择效果（X='+n+'）',[{value:'discard',label:'弃置其他角色共计至多'+n+'张牌'},{value:'damage',label:'对另一角色造成'+n+'点伤害，本回合极斩失效'}]);if(choice==='damage'){m.wzJizhanDisabled=true;const t=yield* seat(c,s,others(c,s),'极斩 · 选择伤害目标');if(t!=null)yield* damage(c,s,t,n);}else for(let i=0;i<n;i++){const ts=others(c,s).filter(t=>own(c.p(t)).some(k=>c.canDiscard(s,t,k))),t=yield* seat(c,s,ts,'极斩 · 可选择角色弃置第'+(i+1)+'张牌',true);if(t==null)break;const k=yield* zone(c,s,t,'极斩 · 弃置其一张牌');if(k)c.discard(k,s);yield* c.flush();}}
function* guangyong(c,s,d){const p=c.p(s);c.voice(s,'wzGuangyong');if(d.targets.includes(s)){c.draw(s,1);if(p.maxHp<8)p.maxHp++;yield* c.flush();}if(d.targets.some(t=>t!==s)){const pool=d.targets.filter(t=>t!==s&&c.p(t).alive&&own(c.p(t)).length),target=yield* seat(c,s,pool,'犷勇 · 获得其中一名其他目标的一张牌');if(target!=null){const k=yield* zone(c,s,target,'犷勇 · 获得其一张牌',{gain:true});if(k){give(c,target,s,[k]);yield* c.flush();}}if(p.alive&&p.hp<p.maxHp&&p.maxHp>1){yield* c.loseMaxHp(s,1);yield* c.flush();}}}
function* juchui(c,s,d){const target=yield* seat(c,s,d.targets.filter(t=>c.p(t).alive),'据陲 · 可选择一名此锦囊目标',true);if(target==null)return;markCombo(c,s,d,'wzJuchui');if(c.p(target).maxHp<=c.p(s).maxHp){const choice=yield* c.choose(s,'据陲 · 令目标失去或回复一点体力',[{value:'lose',label:'失去一点体力'},{value:'heal',label:'回复一点体力'}]);if(choice==='lose')yield* c.loseHp(target);else yield* c.recover(target);}else{const kinds=[...new Set(c.g.deck.map(category))].filter(Boolean);if(!kinds.length)return;const kind=yield* c.choose(s,'据陲 · 选择从牌堆获得并禁止其本回合使用的类别',kinds.map(value=>({value,label:{basic:'基本牌',trick:'锦囊牌',equip:'装备牌'}[value]}))),k=yield* pick(c,s,c.g.deck.filter(k=>category(k)===kind),'据陲 · 选择获得的牌');give(c,s,s,[k]);(perTurn(c,target).wzJuchuiBan??=[]).push(kind);yield* c.flush();}}
export function cardAllowed(c,s,k,mode){return mode!=='use'||!perTurn(c,s).wzJuchuiBan?.includes(category(k));}


function* ningpao(c,s){const p=c.p(s),pool=costs(c,s);if(!pool.length)return;p.turnMarks.wzNingpao=true;c.voice(s,'wzNingpao');const ks=yield* many(c,s,pool,'凝袍 · 弃置至多两张牌',1,Math.min(2,pool.length));discard(c,ks,s);yield* c.flush();const ts=yield* manySeats(c,s,c.alive(),'凝袍 · 选择各摸'+ks.length+'张并获得庇护的角色',c.alive().length);p.marks.wzNingpaoTargets=[...new Set([...(p.marks.wzNingpaoTargets||[]),...ts])];for(const t of ts)c.draw(t,ks.length);yield* c.flush();}
function* kuipan(c,s,d){if(!(yield* ask(c,s,'溃叛 · 可令自己及目标失去体力、按损失体力摸牌，并在结算后邀请其他人用牌？')))return;markCombo(c,s,d,'wzKuipan');d.card.wzKuipan=true;if(yield* ask(c,s,'溃叛 · 令自己与所有目标各失去一点体力？'))for(const t of [...new Set([s,...d.targets])])if(c.p(t).alive)yield* c.loseHp(t);if(c.p(s).alive&&(yield* ask(c,s,'溃叛 · 摸已损失体力值数张牌（至多五）？'))){c.draw(s,Math.min(5,Math.max(0,c.p(s).maxHp-c.p(s).hp)));yield* c.flush();}}
function* finishKuipan(c,s,d){delete d.card.wzKuipan;const target=yield* seat(c,s,d.targets.filter(t=>c.p(t).alive),'溃叛 · 可选择一名原目标，邀请本回合获得过牌的角色依次使用此牌',true);if(target==null)return;const actors=c.order(s).filter(t=>t!==target&&perTurn(c,t).wzGained);for(const actor of actors)if(c.p(actor).alive&&c.p(target).alive){const card=virtual(d.card.kind,[],d.card.nature),opts={target,singleTarget:true,noLimit:true};if(playable(c,actor,card,opts)&&(yield* ask(c,actor,'溃叛 · 是否视为对指定目标使用'+cardName(card)+'？')))yield* useCard(c,actor,card,opts);}}
function* transferQi(c,s,label,optional=false){const from=yield* seat(c,s,c.alive().filter(t=>c.p(t).marks.wzQi>0),label+' · 选择移出骑标记的角色',optional);if(from==null)return false;const to=yield* seat(c,s,c.alive().filter(t=>t!==from),label+' · 选择获得骑标记的另一名角色');if(to==null)return false;c.p(from).marks.wzQi--;c.p(to).marks.wzQi=(c.p(to).marks.wzQi||0)+1;return true;}
function* huirui(c,s){const choices=[{value:'gain',label:'获得两个骑标记'},...(c.alive().some(t=>c.p(t).marks.wzQi>0)?[{value:'move',label:'将一名角色的一个骑交给另一名角色'}]:[]),...(playable(c,s,virtual('sha'),{noLimit:true})?[{value:'sha',label:'视为使用无次数限制的杀'}]:[]),{value:'pass',label:'不发动'}],choice=yield* c.choose(s,'挥锐 · 可选择一项',choices);if(choice==='pass')return;c.voice(s,'wzHuirui');if(choice==='gain')c.p(s).marks.wzQi=(c.p(s).marks.wzQi||0)+2;if(choice==='move')yield* transferQi(c,s,'挥锐');if(choice==='sha')yield* useCard(c,s,virtual('sha'),{noLimit:true});}
function* xiaoben(c,s,d){if(!(yield* transferQi(c,s,'骁贲',true)))return;markCombo(c,s,d,'wzXiaoben');const targets=others(c,s).filter(t=>c.p(t).marks.wzQi>0);if(targets.length&&(yield* ask(c,s,'骁贲 · 移去所有其他角色的骑标记并造成等量伤害？'))){const values=targets.map(t=>[t,c.p(t).marks.wzQi]);for(const t of targets)c.p(t).marks.wzQi=0;for(const [t,n]of values)if(c.p(t).alive)yield* damage(c,s,t,n);}}
function* heqi(c,s,d){const targets=others(c,s).filter(t=>c.p(t).marks.wzQi>0);if(!targets.length||!(yield* ask(c,s,'合骑 · 对所有拥有骑的其他角色使用与标记数相等的无来源杀？')))return;c.voice(s,'wzHeqi');const values=targets.map(t=>[t,c.p(t).marks.wzQi]);for(const [target,n]of values)for(let i=0;i<n&&c.p(s).alive&&c.p(target).alive;i++){const card={...virtual('sha'),wzHeqi:true},opts={target,noLimit:true};if(playable(c,s,card,opts))yield* useCard(c,s,card,opts);}}
export const ignoresCardDistance=(c,s,t)=>c.has(s,'wzHeqi')&&(c.p(t)?.marks.wzQi||0)>0;
export const ignoreSlashRange=ignoresCardDistance;

export const ignoresCardLimit=(c,s,t,k)=>free(c,s,k);
export const fixedDistance=(c,s,t)=>perTurn(c,s).wzZhuitao?.includes(t)?1:undefined;
export function* heroHook(c,event,s,d={}){const p=c.p(s),m=perTurn(c,s);
 if(event==='gameStart'&&c.has(s,'wzHeqi'))p.marks.wzQi=(p.marks.wzQi||0)+3;
 if(event==='turnBeginning')delete p.marks.wzNingpaoTargets;
 if(event==='enterPlayPhase'){delete p.turnMarks.wzNingpao;if(c.has(s,'wzHuirui'))yield* huirui(c,s);delete p.turnMarks.wzXiaowu;delete p.turnMarks.wzZhongtao;}
 if(event==='useCard'){const type=category(d.card);if(type&&!(m.wzTypes??=[]).includes(type)){m.wzTypes.push(type);if(m.wzTypes.length===3&&c.has(s,'wzZhongtao'))delete p.turnMarks.wzZhongtao;}const current={card:{kind:d.card.kind,suit:d.card.suit,color:d.card.color,nature:d.card.nature},targets:[...(d.targets||[])],triggered:[]};d.card.wzCombo={owner:s,previous:p.marks.wzPreviousCard,current};p.marks.wzPreviousCard=current;if(free(c,s,d.card)){d.noShaCount=true;d.noJiuCount=true;}}
 if(event==='targetsSpecified'){
  if(d.card.wzCombo)d.card.wzCombo.current.targets=[...(d.targets||[])];
  if(combo(c,s,d,'wzKuipan',v=>category(v.card)==='equip',damageCard))yield* kuipan(c,s,d);
  if(combo(c,s,d,'wzXiaoben',v=>damageCard(v.card),k=>category(k)!=='basic'))yield* xiaoben(c,s,d);if(c.has(s,'wzGuangyong'))yield* guangyong(c,s,d);
  if(combo(c,s,d,'wzJizhan',v=>category(v.card)==='equip',black))yield* jizhan(c,s,d);
  if(combo(c,s,d,'wzJuchui',v=>category(v.card)==='equip',k=>category(k)==='trick'))yield* juchui(c,s,d);
  if(combo(c,s,d,'wzZhuitao',v=>black(v.card),damageCard))yield* zhuitao(c,s,d);
  if(combo(c,s,d,'wzBaguan',v=>v.targets.length===1,k=>category(k)==='equip'&&equipmentSlot(k)==='weapon'))yield* baguan(c,s,d);
  if(combo(c,s,d,'wzPorong',v=>damageCard(v.card),k=>k.kind==='sha'))yield* porong(c,s,d);
 }
 if(event==='cardFinished'){
  const n=Number(damageCard(d.card))+Number(black(d.card));if(n)for(const t of d.targets||[])if(p.alive&&c.p(t).alive&&m.wzZhuitao?.includes(t))for(let i=0;i<n;i++){const k=yield* zone(c,s,t,'追讨 · 弃置目标一张牌');if(!k)break;c.discard(k,s);yield* c.flush();}
  if(d.card.wzKuipan&&p.alive)yield* finishKuipan(c,s,d);
  if(d.card.kind==='sha'&&!d.card.wzHeqi&&c.has(s,'wzHeqi'))yield* heqi(c,s,d);
  delete d.card.wzCombo;
 }
 if(event==='cardsEnteredDiscard')for(const owner of c.alive())if(c.p(owner).marks.wzJuxiBlocked&&d.cards.some(k=>k.kind===c.p(owner).marks.wzJuxiBlocked.kind))delete c.p(owner).marks.wzJuxiBlocked;
 if(event==='afterDealDamage'&&p.marks.wzXiaowuPending){delete p.marks.wzXiaowuPending;delete p.turnMarks.wzXiaowu;m.wzXiaowuTwo=true;}
 if((event==='beforeDealDamage'||event==='beforeDamage')&&c.has(s,'wzYuxi')&&(yield* ask(c,s,'驭袭 · 摸一张牌且使用此牌无次数限制？'))){c.voice(s,'wzYuxi');const got=c.draw(s,1);(p.marks.wzFreeCards??=[]).push(...got.map(k=>k.id));yield* c.flush();}

 if(event==='afterGainCards'&&d.cards.length)m.wzGained=true;
 if(event==='damageLanded')m.wzDamageCount=(m.wzDamageCount||0)+1;
 if(event==='beforeDamage'&&!d.cancelled&&d.amount>0&&!m.wzDamageCount)for(const owner of owners(c,'wzNingpao'))if(!d.cancelled&&c.p(owner).marks.wzNingpaoTargets?.includes(s)&&!m.wzNingpaoSeen?.includes(owner)){(m.wzNingpaoSeen??=[]).push(owner);if(yield* ask(c,owner,'凝袍 · 失去一点体力，防止受保护角色本回合首次伤害？')){c.voice(owner,'wzNingpao');d.cancelled=true;yield* c.loseHp(owner);if(c.p(owner).alive&&costs(c,owner).length&&(yield* ask(c,owner,'凝袍 · 可再次发动凝袍？')))yield* ningpao(c,owner);}}
 if(event==='afterDamage'&&c.has(s,'wzHuirui'))yield* huirui(c,s);
 if(event==='beforeDealDamage'&&d.card?.wzHeqi)d.source=null;

 if(event==='beforeDealDamage'&&d.card?.wzBaguanDamage!=null)d.amount=d.card.wzBaguanDamage;
}
export function publicState(g,p){return{marks:p.marks.wzQi?['骑 '+p.marks.wzQi]:[],piles:[]};}
export const skillState={wzJuxi:['marks.wzJuxiBlocked','marks.annualTurn.wzJuxi'],wzZhuitao:['marks.annualTurn.wzZhuitao'],wzXiaowu:['marks.annualTurn.wzXiaowuTwo'],wzJizhan:['marks.annualTurn.wzJizhan','marks.annualTurn.wzJizhanDisabled']};
