export const extraSkillTexts = {
  "swClassicXianzhen": "陷阵：出牌阶段限一次，你可以与一名角色拼点，然后你本阶段根据拼点结果获得对应效果：若你赢，则你无视该角色的防具且对其使用牌无距离和次数限制，否则你不能使用【杀】。",
  "swClassicLihuo": "疠火：①当你使用火【杀】时，你可以多选择一个目标；\n\n②当你使用普通【杀】时，你可以将此【杀】改为火【杀】，然后此【杀】结算结束后，若此【杀】造成过伤害，你失去1点体力。",
  "swClassicChunlao": "醇醪：结束阶段，若你的武将牌上没有“醇”，你可以将任意张【杀】置于你的武将牌上，称为“醇”（当一名角色处于濒死状态时，你可以移去一张“醇”，令该角色视为使用一张【酒】）。",
  "swClassicXiansi": "陷嗣：准备阶段，你可以将至多两名角色的各一张牌置于你的武将牌上，称为“逆”（当一名角色需要对你使用【杀】时，其可以移去两张“逆”，视为对你使用一张【杀】）。",
  "swClassicZhuikong": "惴恐：其他角色的回合开始时，若你已受伤，你可以与其拼点。若你赢，则其本回合使用牌只能指定自己为目标，否则其本回合计算与你的距离视为1。",
  "swClassicQiuyuan": "求援：当你成为其他角色使用【杀】的目标时，你可以选择另一名其他角色，除非其交给你一张【闪】，否则其也成为此【杀】的目标。",
  "swClassicSidi": "司敌：其他角色的出牌阶段开始时，你可以选择一张非基本牌（须与你装备区里已有的牌颜色相同），你弃置此牌，令该角色本阶段不能使用或打出与此牌颜色相同的牌，然后此阶段结束时，若其本阶段未使用过【杀】，你视为对其使用一张【杀】。",
  "swClassicYonglue": "勇略：其他角色的判定阶段开始时，若其在你的攻击范围内，你可以弃置其判定区内的一张牌，你视为对其使用一张【杀】。若此【杀】未造成伤害，你摸一张牌。",
  "swClassicBenxi": "奔袭：锁定技，①当你于回合内使用牌时，本回合你计算与其他角色的距离-1；\n\n②你的回合内，若你计算与所有其他角色的距离均为1，你无视其他角色的防具且使用【杀】时可以多选择一个目标。",
  "swClassicZhongyong": "忠勇：当你对其他角色使用【杀】结算结束后，你可以将此【杀】或目标角色使用的【闪】交给另一名其他角色，然后若你交给其的牌为红色，其可以对你攻击范围内的一名角色使用一张【杀】。",
  "swClassicYanyu": "燕语：①出牌阶段，你可以重铸一张【杀】；\n\n②出牌阶段结束时，若你本阶段以此法重铸过至少两张【杀】，你可以令一名男性角色摸两张牌。",
  "swClassicWurong": "怃戎：出牌阶段限一次，你可以与一名其他角色同时展示一张手牌，若你与其展示的牌为【杀】与非【闪】/非【杀】与【闪】，你弃置你展示的牌，对其造成1点伤害/获得其一张牌。",
  "swClassicYingshi": "应势：出牌阶段开始时，若没有有“酬”的角色，你可以将你的所有♥️牌置于一名其他角色的武将牌上，称为“酬”：1.当有“酬”的角色死亡时，你获得所有“酬”；2.当一名角色使用【杀】对有“酬”的角色造成伤害后，其可以获得一张“酬”。",
  "swClassicLinglong": "玲珑：锁定技，若你的装备区里没有：防具牌，你视为装备着【八卦阵】；坐骑牌，你的手牌上限+1；宝物牌，你拥有技能“奇才”。",
  "swClassicFuman": "抚蛮：出牌阶段每名角色限一次，你可以将一张【杀】交给一名其他角色，然后其于其下个回合结束前使用此【杀】时，你摸一张牌。",
  "swClassicZhenwei": "镇卫：当一名体力值小于你的其他角色成为另一名其他角色使用【杀】或黑色锦囊牌的唯一目标时，你可以弃置一张牌并选择一项：1.摸一张牌，将此牌转移给你；2.令此牌无效，然后使用者于当前回合结束时重新获得之。"
};
import {cardInfo,damage,isRed,playable,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,give,many,manySeats,materials,others,own,owners,pick,recast,seat,serial,show,turn,virtual,zone} from '../shared.mjs';
export const skillState={swClassicXianzhen:['turnMarks.swClassicXianzhenResult'],swClassicLihuo:[],swClassicChunlao:[],swClassicXiansi:[],swClassicZhuikong:[],swClassicQiuyuan:[],swClassicSidi:[],swClassicYonglue:[],swClassicBenxi:['turnMarks.swClassicBenxi'],swClassicZhongyong:[],swClassicYanyu:['turnMarks.swClassicYanyuCount'],swClassicWurong:[],swClassicYingshi:[],swClassicLinglong:[],swClassicFuman:['turnMarks.swClassicFumanTargets'],swClassicZhenwei:[]};
const wins=(c,s,t)=>c.p(s).turnMarks.swClassicXianzhenResult?.win&&c.p(s).turnMarks.swClassicXianzhenResult.target===t;
const nearAll=(c,s)=>c.has(s,'swClassicBenxi')&&c.g.turn===s&&others(c,s).every(t=>c.distance(s,t)===1);
const niOwners=(c,s,target)=>owners(c,'swClassicXiansi').filter(t=>t!==s&&(target==null||target===t)&&(c.p(t).piles.swClassicNi?.length||0)>=2&&playable(c,s,virtual('sha'),{target:t}));
const slashCards=(c,s)=>c.p(s).hand.filter(k=>face(c,s,k).kind==='sha');
export const distanceBonus=(c,s,t)=>c.has(s,'swClassicBenxi')&&c.g.turn===s?-(c.p(s).turnMarks.swClassicBenxi||0):0;
export const fixedDistance=(c,s,t)=>c.p(s).turnMarks.swClassicZhuikongDistance?.includes(t)?1:undefined;
export const ignoresCardDistance=(c,s,t,k)=>wins(c,s,t);
export const ignoreSlashRange=ignoresCardDistance;
export const ignoresCardLimit=ignoresCardDistance;
export const armorIgnored=(c,s,t,k)=>s!=null&&(wins(c,s,t)||nearAll(c,s));
export const extraSlashTargets=(c,s,k)=>Number(c.has(s,'swClassicLihuo')&&k?.kind==='sha'&&k.nature==='fire')+Number(nearAll(c,s)&&k?.kind==='sha');
export const handLimitBonus=(c,s)=>c.has(s,'swClassicLinglong')&&!c.p(s).equip.some(k=>['offhorse','defhorse'].includes(cardInfo(k.kind)?.slot))?1:0;
export function grantsSkill(c,s,id){return (id==='bazhen'&&!c.p(s).equip.some(k=>cardInfo(k.kind)?.slot==='armor')||id==='qicai'&&!c.p(s).equip.some(k=>cardInfo(k.kind)?.slot==='treasure'))&&c.has(s,'swClassicLinglong');}
export function cardAllowed(c,s,k,mode){const p=c.p(s),m=p.turnMarks.swClassicXianzhenResult;return !(m&&!m.win&&k?.kind==='sha')&&!p.turnMarks.swClassicSidi?.some(x=>x.color===color(k));}
export const cardTargetAllowed=(c,s,t)=>!c.p(s).turnMarks.swClassicZhuikongSelf||s===t;
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'swClassicXianzhen')&&!p.turnMarks.swClassicXianzhen&&p.hand.length&&others(c,s).some(t=>c.p(t).hand.length&&c.canPindian(s,t)))a.push(active('swClassicXianzhen','陷阵'));
 if(c.has(s,'swClassicYanyu')&&slashCards(c,s).length)a.push(active('swClassicYanyu','燕语'));
 if(c.has(s,'swClassicWurong')&&!p.turnMarks.swClassicWurong&&p.hand.length&&others(c,s).some(t=>c.p(t).hand.length))a.push(active('swClassicWurong','怃戎'));
 if(c.has(s,'swClassicFuman')&&slashCards(c,s).length&&others(c,s).some(t=>!p.turnMarks.swClassicFumanTargets?.includes(t)))a.push(active('swClassicFuman','抚蛮'));
 for(const t of niOwners(c,s))a.push(active('swClassicXiansi:'+t,'陷嗣 · 移去'+c.name(t)+'两张逆使用杀'));return a;
}
function* xiansiSlash(c,s,t,opts){const ks=yield* many(c,s,c.p(t).piles.swClassicNi,'陷嗣 · 移去两张逆',2,2),k=virtual('sha');function* pay(){c.voice(t,'swClassicXiansi');for(const q of ks){c.remove(q,s);c.discard(q);}yield* c.flush();return true;}if(opts){yield* pay();return k;}yield* useCard(c,s,k,{target:t,singleTarget:true,confirmUse:pay});return k;}
export function respondOptions(c,s,kind,opts={}){return kind==='sha'&&opts.forUse&&opts.target!=null?niOwners(c,s,opts.target).map(t=>active('swClassicXiansi:'+t,'陷嗣')):[];}
export function* respondSkill(c,s,kind,value,opts){return value.startsWith('skill:swClassicXiansi:')?yield* xiansiSlash(c,s,Number(value.split(':').at(-1)),opts):null;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;const p=c.p(s);if(id.startsWith('swClassicXiansi:')){yield* xiansiSlash(c,s,Number(id.split(':').at(-1)));return true;}c.voice(s,id);
 if(id==='swClassicXianzhen'){p.turnMarks[id]=true;const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length&&c.canPindian(s,t)),'陷阵 · 选择拼点角色'),r=yield* c.pindian(s,t,'陷阵');p.turnMarks.swClassicXianzhenResult={target:t,win:r.won};}
 if(id==='swClassicYanyu'){const k=yield* pick(c,s,slashCards(c,s),'燕语 · 重铸一张杀');p.turnMarks.swClassicYanyuCount=(p.turnMarks.swClassicYanyuCount||0)+1;yield* recast(c,s,k);}
 if(id==='swClassicWurong'){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'怃戎 · 选择同时展示手牌角色');p.turnMarks[id]=true;const pairs=yield* c.chooseSimultaneous('怃戎 · 秘密选择展示手牌',new Map([s,t].map(x=>[x,c.p(x).hand.map(k=>({value:k.id,card:k.id,label:c.label(k)}))]))),a=p.hand.find(k=>k.id===pairs.find(x=>x.seat===s).value),b=c.p(t).hand.find(k=>k.id===pairs.find(x=>x.seat===t).value),sha=face(c,s,a).kind==='sha',shan=face(c,t,b).kind==='shan';show(c,s,[a]);show(c,t,[b]);if(sha&&!shan||!sha&&shan){c.discard(a,s);yield* c.flush();if(sha)yield* damage(c,s,t,1);else{const k=yield* zone(c,s,t,'怃戎 · 获得一张牌',{gain:true});if(k){c.remove(k,s);c.gain(s,k);yield* c.flush();}}}}
 if(id==='swClassicFuman'){const t=yield* seat(c,s,others(c,s).filter(t=>!p.turnMarks.swClassicFumanTargets?.includes(t)),'抚蛮 · 选择获得杀的角色'),k=yield* pick(c,s,slashCards(c,s),'抚蛮 · 交给其一张杀');(p.turnMarks.swClassicFumanTargets??=[]).push(t);(c.p(t).marks.swClassicFuman??=[]).push({owner:s,id:k.id,turn:null});give(c,s,t,[k]);yield* c.flush();}
 return true;
}
function* askSlash(c,s,t,prompt){if(!c.p(s).alive||!c.p(t).alive)return;const k=yield* respond(c,s,'sha',prompt,{forUse:true,target:t});if(k)yield* useProvidedSlash(c,s,t,k,{noLimit:true,ignoreRange:true,singleTarget:true});}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='beforeUseTargets'&&c.has(s,'swClassicLihuo')&&d.card?.kind==='sha'&&(!d.card.nature||d.card.nature==='normal')&&(yield* ask(c,s,'疠火 · 是否将普通杀改为火杀？'))){d.card.nature='fire';d.card.swClassicLihuo=s;c.voice(s,'swClassicLihuo');}
 if(e==='useCard'){
  if(c.has(s,'swClassicBenxi')&&c.g.turn===s){p.turnMarks.swClassicBenxi=(p.turnMarks.swClassicBenxi||0)+1;c.voice(s,'swClassicBenxi');}
  if(p.turnMarks.swClassicSidi&&d.card?.kind==='sha')for(const x of p.turnMarks.swClassicSidi)x.usedSha=true;
  for(const x of p.marks.swClassicFuman||[])if(materials(d.card).some(k=>k.id===x.id)&&c.p(x.owner)?.alive){c.voice(x.owner,'swClassicFuman');c.draw(x.owner,1);yield* c.flush();}
 }
 if(e==='damageFinished'&&d.card){d.card.swClassicHit=true;if(d.card.swClassicLihuo!=null)d.card.swClassicLihuoHit=true;if(d.card.kind==='sha'&&p.piles.swClassicChou?.length&&d.source!=null&&c.p(d.source).alive){const k=yield* pick(c,d.source,p.piles.swClassicChou,'应势 · 可获得一张酬',true);if(k){c.remove(k,d.source);c.gain(d.source,k);yield* c.flush();}}}
 if(e==='respondCard'&&d.card?.kind==='shan'&&d.againstCard)(d.againstCard.swClassicDodges??=[]).push(...materials(d.card));
 if(e==='cardFinished'){
  if(d.card?.swClassicLihuo===s&&d.card.swClassicLihuoHit&&p.alive)yield* c.loseHp(s,1);
  if(c.has(s,'swClassicZhongyong')&&d.card?.kind==='sha'&&d.targets?.some(t=>t!==s)){
   const sha=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(x=>x.id===k.id)),shan=(d.card.swClassicDodges||[]).filter(k=>c.g.discard.some(x=>x.id===k.id)),opts=[...(sha.length?[{value:'sha',label:'交给此杀'}]:[]),...(shan.length?[{value:'shan',label:'交给目标使用的闪'}]:[]),{value:'pass',label:'不发动'}];if(opts.length>1){const a=yield* c.choose(s,'忠勇 · 可选择一类牌交出',opts);if(a!=='pass'){const t=yield* seat(c,s,others(c,s).filter(t=>!d.targets.includes(t)),'忠勇 · 选择另一名其他角色');if(t!=null){const ks=a==='sha'?sha:shan;c.voice(s,'swClassicZhongyong');for(const k of ks)c.remove(k,s);c.gain(t,...ks);yield* c.flush();if(ks.some(isRed)&&c.p(t).alive){const to=yield* seat(c,t,others(c,t).filter(x=>c.inAttackRange(s,x)),'忠勇 · 可对其攻击范围内一人使用杀',true);if(to!=null)yield* askSlash(c,t,to,'忠勇 · 可使用一张杀');}}}}
  }
  if(d.card?.swClassicZhenwei){const ks=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(x=>x.id===k.id));if(ks.length){const owner=d.card.swClassicZhenwei;c.toPile(owner,'swClassicZhenweiCards',ks);yield* c.flush();}}
 }
 if(e==='preparePhase'&&c.has(s,'swClassicXiansi')){const ts=yield* manySeats(c,s,c.alive().filter(t=>own(c.p(t)).length),'陷嗣 · 可选择至多两名角色',2);if(ts.length)c.voice(s,'swClassicXiansi');for(const t of ts){const k=yield* zone(c,s,t,'陷嗣 · 选择置为逆的牌',{gain:true});if(k)c.toPile(s,'swClassicNi',[k],s);}yield* c.flush();}
 if(e==='turnStart'){
  for(const x of p.marks.swClassicFuman||[])if(x.turn==null)x.turn=serial(c);
  for(const o of owners(c,'swClassicZhuikong'))if(o!==s&&c.p(o).hp<c.p(o).maxHp&&c.p(o).hand.length&&p.hand.length&&c.canPindian(o,s)&&(yield* ask(c,o,'惴恐 · 是否与当前角色拼点？'))){c.voice(o,'swClassicZhuikong');const r=yield* c.pindian(o,s,'惴恐');if(r.won)p.turnMarks.swClassicZhuikongSelf=true;else(p.turnMarks.swClassicZhuikongDistance??=[]).push(o);}
 }
 if(e==='targetsSpecified'){
  if(d.card?.kind==='sha')for(const t of [...d.targets])if(c.has(t,'swClassicQiuyuan')){const o=yield* seat(c,t,c.alive().filter(x=>x!==s&&x!==t&&!d.targets.includes(x)),'求援 · 可令另一名角色交闪否则成为目标',true);if(o!=null){c.voice(t,'swClassicQiuyuan');const k=yield* pick(c,o,c.p(o).hand.filter(k=>face(c,o,k).kind==='shan'),'求援 · 可交给其一张闪',true);if(k){give(c,o,t,[k]);yield* c.flush();}else if(c.p(o).alive)d.targets.push(o);}}
  if(d.targets?.length===1&&(d.card?.kind==='sha'||category(d.card)==='trick'&&color(d.card)==='black'))for(const o of owners(c,'swClassicZhenwei')){const t=d.targets[0];if(o===s||o===t||c.p(t).hp>=c.p(o).hp)continue;const k=yield* pick(c,o,own(c.p(o)).filter(k=>c.canDiscard(o,o,k)),'镇卫 · 可弃牌保护唯一目标',true);if(!k)continue;c.voice(o,'swClassicZhenwei');c.discard(k,o);yield* c.flush();const a=yield* c.choose(o,'镇卫 · 选择效果',[{value:'transfer',label:'摸一张并转移给自己'},{value:'cancel',label:'令此牌无效且回合结束归还'}]);if(a==='transfer'){c.draw(o,1);d.targets=[o];yield* c.flush();}else{d.ineffectiveTargets??=[];d.ineffectiveTargets.push(t);d.card.swClassicZhenwei=s;}break;}
 }
 if(e==='enterPlayPhase'){
  delete p.turnMarks.swClassicXianzhen;delete p.turnMarks.swClassicXianzhenResult;delete p.turnMarks.swClassicYanyuCount;delete p.turnMarks.swClassicWurong;delete p.turnMarks.swClassicFumanTargets;
  for(const o of owners(c,'swClassicSidi'))if(o!==s){const colors=c.p(o).equip.map(color),ks=own(c.p(o)).filter(k=>category(face(c,o,k))!=='basic'&&colors.includes(color(face(c,o,k)))&&c.canDiscard(o,o,k)),k=yield* pick(c,o,ks,'司敌 · 可弃置与装备同色的非基本牌',true);if(k){const co=color(face(c,o,k));c.voice(o,'swClassicSidi');c.discard(k,o);(p.turnMarks.swClassicSidi??=[]).push({owner:o,color:co,usedSha:false});yield* c.flush();}}
  if(c.has(s,'swClassicYingshi')&&!c.g.players.some(q=>q.piles.swClassicChou?.length)){const ks=own(p).filter(k=>face(c,s,k).suit==='heart'),t=ks.length?yield* seat(c,s,others(c,s),'应势 · 可将所有红桃牌置为其他角色的酬',true):null;if(t!=null){c.voice(s,'swClassicYingshi');c.p(t).marks.swClassicChouOwner=s;c.toPile(t,'swClassicChou',ks,s);yield* c.flush();}}
 }
 if(e==='afterPlayPhase'){
  delete p.turnMarks.swClassicXianzhenResult;
  if(c.has(s,'swClassicYanyu')&&(p.turnMarks.swClassicYanyuCount||0)>=2){const t=yield* seat(c,s,c.alive().filter(t=>c.gender(t)==='male'),'燕语 · 可令一名男性摸两张牌',true);if(t!=null){c.voice(s,'swClassicYanyu');c.draw(t,2);yield* c.flush();}}
  const marks=p.turnMarks.swClassicSidi||[];delete p.turnMarks.swClassicSidi;for(const x of marks)if(!x.usedSha&&c.p(x.owner)?.alive&&p.alive){const k=virtual('sha');if(playable(c,x.owner,k,{target:s,noLimit:true,ignoreRange:true}))yield* useCard(c,x.owner,k,{target:s,noLimit:true,ignoreRange:true,singleTarget:true});}
 }
 if(e==='judgePhaseStart')for(const o of owners(c,'swClassicYonglue'))if(o!==s&&c.inAttackRange(o,s)){const k=yield* pick(c,o,p.judges.filter(k=>c.canDiscard(o,s,k)),'勇略 · 可弃其判定牌并对其使用杀',true);if(k){c.voice(o,'swClassicYonglue');c.discard(k,o);yield* c.flush();const v=virtual('sha');if(playable(c,o,v,{target:s,noLimit:true,ignoreRange:true})){yield* useCard(c,o,v,{target:s,noLimit:true,ignoreRange:true,singleTarget:true});if(!v.swClassicHit&&c.p(o).alive){c.draw(o,1);yield* c.flush();}}}}
 if(e==='endPhase'&&c.has(s,'swClassicChunlao')&&!p.piles.swClassicChun?.length){const ks=yield* many(c,s,slashCards(c,s),'醇醪 · 可将任意杀置为醇',0);if(ks.length){c.voice(s,'swClassicChunlao');c.toPile(s,'swClassicChun',ks,s);yield* c.flush();}}
 if(e==='dying')for(const o of owners(c,'swClassicChunlao'))while(p.hp<=0&&p.alive&&c.p(o).piles.swClassicChun?.length){const k=yield* pick(c,o,c.p(o).piles.swClassicChun,'醇醪 · 可移去醇令濒死者使用酒',true);if(!k)break;c.voice(o,'swClassicChunlao');c.remove(k);c.discard(k);yield* c.flush();const v=virtual('jiu'),dec={card:v,targets:[s],ineffectiveTargets:[],fromHand:false};yield* c.hook('useCard',s,dec);yield* c.hook('targetsSpecified',s,dec);if(!dec.ineffectiveTargets.includes(s))yield* c.recover(s,1,{source:s,card:v});yield* c.hook('cardFinished',s,dec);}
 if(e==='beforeDeathCleanup'&&p.piles.swClassicChou?.length){const o=p.marks.swClassicChouOwner,ks=[...p.piles.swClassicChou];if(c.p(o)?.alive){for(const k of ks)c.remove(k);c.gain(o,...ks);yield* c.flush();}}
 if(e==='turnEnd')for(const q of c.g.players){if(q.alive&&q.piles.swClassicZhenweiCards?.length){const ks=[...q.piles.swClassicZhenweiCards];for(const k of ks)c.remove(k);c.gain(q.seat,...ks);yield* c.flush();}q.marks.swClassicFuman=(q.marks.swClassicFuman||[]).filter(x=>x.turn!==serial(c));}
}
