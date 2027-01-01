import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,damageCard,discard,face,gainRandom,gainSkill,many,materials,noResponse,others,own,owners,pick,rank,rawHas,seat,turn,virtual} from './shared.mjs';
export const extraSkillTexts={qyJige:'击格：①当你需要使用【闪】响应【杀】时，你可以弃置一张点数大于此【杀】的【杀】，视为使用一张【闪】；②当你对其他角色使用【杀】造成伤害时，你可以弃置你与其手牌中所有的【杀】，令伤害增加你比其多弃置的牌数。'};
export const skillState={qyLiren:['marks.qyExpansionTurn.qyLiren'],qyJianchu:['marks.qyJianchu','marks.qyJianchuGained'],qyShifeng:['marks.qyExpansionTurn.qyShifeng1','marks.qyExpansionTurn.qyShifeng2'],qyJiandao:['marks.qyJiandaoCount','marks.qyJiandaoBonus','marks.qyJiandaoNext','marks.qyJiandaoFree']};
export const fixedRange=(c,s)=>c.has(s,'qyLiren')?2:undefined;
export function effectiveCard(c,s,k,area){if(area!=='hand')return k;if(c.p(s).marks.qyJianchu&&k.kind==='shan')return {...k,kind:'sha',originalKind:k.originalKind||k.kind,originalNature:k.nature,nature:undefined};if(c.has(s,'qyJiandao')&&category(k)==='trick'&&damageCard(k)&&k.kind!=='juedou')return {...k,kind:'juedou',originalKind:k.originalKind||k.kind,originalNature:k.nature,nature:undefined};return k;}
export const ignoresCardLimit=(c,s,t,k)=>!!k&&!!c.p(s).marks.qyJiandaoFree?.includes(k.id);
const jigeCards=(c,s,opts)=>c.p(s).hand.filter(k=>face(c,s,k).kind==='sha'&&rank(face(c,s,k))>rank(opts.againstCard));
export function respondOptions(c,s,kind,opts={}){return kind==='shan'&&opts.useDodge&&opts.againstCard?.kind==='sha'&&c.has(s,'qyJige')&&jigeCards(c,s,opts).length?[active('qyJige','击格')]:[];}
export function* respondSkill(c,s,kind,value,opts={}){if(value!=='skill:qyJige')return null;const k=yield* pick(c,s,jigeCards(c,s,opts),'击格 · 弃置点数大于来杀的杀');c.voice(s,'qyJige');c.discard(k,s);yield* c.flush();return virtual('shan');}
function* liren(c,s,card,draw){const state=turn(c,s),room=3-(state.qyLiren||0);if(room<=0)return;c.voice(s,'qyLiren');let got=[];if(draw)got=c.draw(s,1);else{const available=materials(card).filter(k=>!c.isDestroyed(k.id)&&!c.g.players.some(p=>[...p.hand,...p.equip,...p.judges,...Object.values(p.piles||{}).flat()].some(x=>x.id===k.id)));const ks=available.slice(0,room);for(const k of ks)c.remove(k);if(ks.length)c.gain(s,...ks);got=ks;}state.qyLiren=(state.qyLiren||0)+got.length;yield* c.flush();}
function* jiandaoGain(c,s){const ks=yield* gainRandom(c,s,damageCard);(c.p(s).marks.qyJiandaoFree??=[]).push(...ks.map(k=>k.id));}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='cardCountered'&&d.card?.kind==='sha')for(const o of owners(c,'qyLiren'))yield* liren(c,o,d.card,true);
 if(e==='afterDealDamage'&&d.card?.kind==='sha')for(const o of owners(c,'qyLiren'))yield* liren(c,o,d.card,false);
 if(e==='afterGainCards'&&c.has(s,'qyJianchu')&&!p.marks.qyJianchu&&!d.drawPhase){p.marks.qyJianchuGained=(p.marks.qyJianchuGained||0)+(d.cards||[]).length;if(p.marks.qyJianchuGained>=5){p.marks.qyJianchu=true;c.voice(s,'qyJianchu');yield* c.recover(s,1);gainSkill(c,s,'qyJige');}}
 if(e==='death'&&p.marks.qyJianchu&&rawHas(c,s,'qyJianchu')){const t=yield* seat(c,s,others(c,s),'剑出 · 可令另一名角色获得砺刃',true);if(t!=null)gainSkill(c,t,'qyLiren');}
 if(e==='beforeDealDamage'&&d.card?.kind==='sha'){
  if(c.has(s,'qyJige')&&s!==d.target&&(yield* ask(c,s,'击格 · 是否弃置双方手牌中的全部杀？'))){const mine=p.hand.filter(k=>face(c,s,k).kind==='sha'),theirs=c.p(d.target).hand.filter(k=>face(c,d.target,k).kind==='sha');c.voice(s,'qyJige');discard(c,mine,s);discard(c,theirs,s);d.amount+=Math.max(0,mine.length-theirs.length);yield* c.flush();}
  if(c.has(s,'qyJiandao'))d.amount+=p.marks.qyJiandaoBonus||0;
 }
 if(e==='targetsSpecified'){
  if(d.card?.kind==='juedou')for(const o of owners(c,'qyShifeng'))if(o!==s&&!d.targets.includes(o)&&!turn(c,o).qyShifeng2&&(yield* ask(c,o,'试锋 · 是否获得此决斗并将目标改为自己？'))){turn(c,o).qyShifeng2=true;c.voice(o,'qyShifeng');const ks=materials(d.card).filter(k=>!c.isDestroyed(k.id));for(const k of ks)c.remove(k);c.gain(o,...ks);d.targets=[o];yield* c.flush();break;}
  if(d.card?.kind==='sha'&&c.has(s,'qyJiandao')&&p.marks.qyJiandaoNext){delete p.marks.qyJiandaoNext;c.voice(s,'qyJiandao');for(const t of d.targets){const k=yield* pick(c,t,own(c.p(t)).filter(k=>category(face(c,t,k))==='basic'),'剑道 · 可弃一张基本牌，否则不能响应此杀',true);if(k){c.discard(k,t);yield* c.flush();}else noResponse(d.card,[t]);}}
 }
 if(e==='cardFinished'){
  for(const o of owners(c,'qyShifeng'))if(o!==s&&damageCard(d.card)&&d.targets?.includes(o)&&!turn(c,o).qyShifeng1&&p.alive&&playable(c,o,virtual('juedou'),{target:s,noLimit:true})&&(yield* ask(c,o,'试锋 · 是否视为对来源使用决斗？'))){turn(c,o).qyShifeng1=true;c.voice(o,'qyShifeng');yield* useCard(c,o,virtual('juedou'),{target:s,noLimit:true,singleTarget:true});}
  for(const o of owners(c,'qyJiandao'))if(s===o&&d.card?.kind==='juedou'||damageCard(d.card)&&d.targets?.includes(o)){c.voice(o,'qyJiandao');yield* jiandaoGain(c,o);}
 }
 if(e==='afterDealDamage'&&c.has(s,'qyJiandao')){p.marks.qyJiandaoCount=(p.marks.qyJiandaoCount||0)+1;if(d.card?.kind==='juedou')p.marks.qyJiandaoNext=true;if(p.marks.qyJiandaoCount%2===0){p.marks.qyJiandaoBonus=(p.marks.qyJiandaoBonus||0)+1;c.voice(s,'qyJiandao');const k=yield* pick(c,s,p.hand.filter(k=>!damageCard(face(c,s,k))),'剑道 · 将一张非伤害手牌置入弃牌堆');if(k){c.remove(k);c.discard(k);yield* c.flush();}if(p.alive)yield* jiandaoGain(c,s);}}
}
