import {cardInfo,isRed,playable,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {active,ask,give,inRange,many,others,own,owners,perTurn,pick,seat,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const phaseKey=c=>c.g.phaseId??((c.g.turnSerial||0)+':'+c.g.phase);
const phases=(c,s,key)=>perTurn(c,s)[key]??=[];
const phaseUsed=(c,s,key)=>phases(c,s,key).includes(phaseKey(c));
const markPhase=(c,s,key)=>phases(c,s,key).push(phaseKey(c));
const playTurn=(c,s)=>c.g.inPlay&&c.g.turn===s;
const canWine=(c,s)=>c.has(s,'swClassicJiushi')&&!c.p(s).flipped&&c.cardAllowed(s,virtual('jiu'),'use')!==false;
function* zhuhai(c,s,t){if(!playable(c,s,virtual('sha'),{target:t,noLimit:true}))return;const k=yield* respond(c,s,'sha','诛害 · 可对本回合造成过伤害的角色使用杀',{forUse:true,target:t,source:t});if(!k)return;c.voice(s,'swClassicZhuhai');yield* useProvidedSlash(c,s,t,k,{noLimit:true});}
function* pojun(c,s,t){if(!c.p(t)?.alive||c.p(t).hp<=0||!own(c.p(t)).length)return;let n=0;const max=Math.min(c.p(t).hp,own(c.p(t)).length);while(n<max&&own(c.p(t)).length){if(!(yield* ask(c,s,'破军 · '+(n?'继续':'可')+'将'+c.name(t)+'的一张牌置于武将牌上？')))break;const k=yield* zone(c,s,t,'破军 · 选择暂时移出的牌',{gain:true});if(!k)break;if(!n)c.voice(s,'swClassicPojun');n++;c.toPile(t,'swClassicPojun',[k],s);yield* c.flush();}}
function* jiushi(c,s){yield* useCard(c,s,virtual('jiu'),{cancellable:true,confirmUse:function*(){c.voice(s,'swClassicJiushi');yield* c.turnOver(s);return true;}});}
function* gongqi(c,s){const k=yield* pick(c,s,costs(c,s),'弓骑 · 弃置一张牌'),equip=cardInfo(face(c,s,k).kind)?.type==='equip';markPhase(c,s,'swClassicGongqiPhases');c.voice(s,'swClassicGongqi');c.discard(k,s);yield* c.flush();if(equip){const t=yield* seat(c,s,others(c,s).filter(t=>own(c.p(t)).some(v=>c.canDiscard(s,t,v))),'弓骑 · 可弃置一名其他角色的一张牌',true);if(t!=null){const card=yield* zone(c,s,t,'弓骑 · 弃置的牌');if(card)c.discard(card,s);yield* c.flush();}}}
function* jiangchi(c,s,d){const value=yield* c.choose(s,'将驰 · 可调整摸牌数',[{value:'more',label:'多摸一张，本回合不能使用或打出杀'},{value:'less',label:'少摸一张，本回合出牌阶段杀无距离限制且次数+1'},{value:'pass',label:'不发动'}]);if(value==='pass')return;c.voice(s,'swClassicJiangchi');if(value==='more'){d.count++;c.p(s).turnMarks.swClassicJiangchiBan=true;}else{d.count=Math.max(0,d.count-1);c.p(s).turnMarks.swClassicJiangchiBoost=true;}}
function* longyin(c,s,d){const k=yield* pick(c,s,costs(c,s),'龙吟 · 可弃置一张牌令此杀不计次数',true);if(!k)return;c.voice(s,'swClassicLongyin');c.discard(k,s);d.noShaCount=true;if(isRed(d.card))c.draw(s,1);yield* c.flush();}
function* duodao(c,s,from){if(from==null)return;const weapons=c.p(from)?.equip.filter(k=>cardInfo(k.kind)?.slot==='weapon')||[];if(!weapons.length)return;const k=yield* pick(c,s,costs(c,s),'夺刀 · 可弃置一张牌获得伤害来源的武器',true);if(!k)return;c.voice(s,'swClassicDuodao');c.discard(k,s);yield* c.flush();const remaining=weapons.filter(k=>c.p(from).equip.some(v=>v.id===k.id));give(c,from,s,remaining,s);yield* c.flush();}
function* mingjian(c,s){const t=yield* seat(c,s,others(c,s),'明鉴 · 将全部手牌交给一名其他角色');markPhase(c,s,'swClassicMingjianPhases');c.voice(s,'swClassicMingjian');give(c,s,t,[...c.p(s).hand]);c.p(t).marks.swClassicMingjianPending=(c.p(t).marks.swClassicMingjianPending||0)+1;yield* c.flush();}
export function activeSkills(c,s){const out=[];if(canWine(c,s)&&playable(c,s,virtual('jiu')))out.push(active('swClassicJiushi','酒诗（经典）'));if(c.has(s,'swClassicGongqi')&&!phaseUsed(c,s,'swClassicGongqiPhases')&&costs(c,s).length)out.push(active('swClassicGongqi','弓骑（经典）'));if(c.has(s,'swClassicMingjian')&&!phaseUsed(c,s,'swClassicMingjianPhases')&&c.p(s).hand.length&&others(c,s).length)out.push(active('swClassicMingjian','明鉴（经典）'));return out;}
export function* useSkill(c,s,id){const fn={swClassicJiushi:jiushi,swClassicGongqi:gongqi,swClassicMingjian:mingjian}[id];if(!fn)return false;yield* fn(c,s);return true;}
export function respondOptions(c,s,kind,opts={}){return ((kind==='tao'&&opts.selfWine)||kind==='jiu')&&canWine(c,s)?[active('swClassicJiushi','酒诗（经典）· 翻面视为使用酒')]:[];}
export function* respondSkill(c,s,kind,value,opts={}){if(value!=='skill:swClassicJiushi'||!respondOptions(c,s,kind,opts).length)return null;c.voice(s,'swClassicJiushi');yield* c.turnOver(s);return virtual('jiu');}
export function cardAllowed(c,s,k){return !(c.p(s).turnMarks.swClassicJiangchiBan&&k?.kind==='sha');}
export function rangeBonus(c,s){return playTurn(c,s)&&phaseUsed(c,s,'swClassicGongqiPhases')?Infinity:0;}
export function shaLimitBonus(c,s){return Number(playTurn(c,s)&&!!c.p(s).turnMarks.swClassicJiangchiBoost)+(c.g.turn===s?c.p(s).turnMarks.swClassicMingjianBuff||0:0);}
export function ignoreSlashRange(c,s){return playTurn(c,s)&&!!c.p(s).turnMarks.swClassicJiangchiBoost;}
export function ignoresCardDistance(c,s,t,k){return k?.kind==='sha'&&ignoreSlashRange(c,s);}
export function handLimitBonus(c,s){return c.g.turn===s?c.p(s).turnMarks.swClassicMingjianBuff||0:0;}
export function publicState(g,p){return {piles:p.piles?.swClassicPojun?.length?[{name:'破军（经典）',cards:p.piles.swClassicPojun}]:[],marks:[...(p.marks.swClassicMingjianPending?['明鉴（经典）· 下回合']:[]),...(p.turnMarks.swClassicMingjianBuff?['明鉴（经典）+'+p.turnMarks.swClassicMingjianBuff]:[])]};}
export function* heroHook(c,event,s,d={}){const p=c.p(s),card=d.card;
 if(event==='turnBeginning'){p.turnMarks.swClassicMingjianBuff=p.marks.swClassicMingjianPending||0;delete p.marks.swClassicMingjianPending;}
 if(event==='turnStart'&&c.has(s,'swClassicDangxian')){c.voice(s,'swClassicDangxian');yield* c.playPhase(s,{reason:'经典当先'});}
 if(event==='drawPhase'&&c.has(s,'swClassicJiangchi'))yield* jiangchi(c,s,d);
 if(event==='damageLanded'&&d.source!=null)perTurn(c,d.source).swClassicDealtDamage=true;
 if(event==='endPhase'&&perTurn(c,s).swClassicDealtDamage)for(const owner of owners(c,'swClassicZhuhai'))if(owner!==s&&p.alive)yield* zhuhai(c,owner,s);
 if(event==='targetsSpecified'&&card?.kind==='sha'&&playTurn(c,s)&&c.has(s,'swClassicPojun'))for(const t of [...d.targets])yield* pojun(c,s,t);
 if(event==='useCard'&&card?.kind==='sha'&&playTurn(c,s))for(const owner of owners(c,'swClassicLongyin'))yield* longyin(c,owner,d);
 if(event==='beforeDamage'&&c.has(s,'swClassicJiushi'))d.swClassicJiushiWasFlipped=!!p.flipped;
 if(event==='beforeDealDamage'&&card?.kind==='sha'&&!d.chain&&d.target!==s&&c.has(s,'swClassicAnjian')&&!inRange(c,d.target,s)){c.voice(s,'swClassicAnjian');d.amount++;}
 if(event==='afterDamage'){if(c.has(s,'swClassicJiushi')&&(d.swClassicJiushiWasFlipped??d.targetFlipped)&&p.flipped&&(yield* ask(c,s,'酒诗 · 可翻回正面？'))){c.voice(s,'swClassicJiushi');yield* c.turnOver(s);}if(card?.kind==='sha'&&c.has(s,'swClassicDuodao'))yield* duodao(c,s,d.source);}
 if(event==='turnEnd')for(const q of c.g.players){const cards=[...(q.piles?.swClassicPojun||[])];if(!q.alive||!cards.length)continue;for(const k of cards)c.remove(k);c.gain(q.seat,...cards);yield* c.flush();}
}
export const skillState={swClassicZhuhai:[],swClassicPojun:[],swClassicJiushi:[],swClassicDangxian:[],swClassicGongqi:['marks.annualTurn.swClassicGongqiPhases'],swClassicJiangchi:['turnMarks.swClassicJiangchiBan','turnMarks.swClassicJiangchiBoost'],swClassicLongyin:[],swClassicDuodao:[],swClassicAnjian:[],swClassicMingjian:['marks.annualTurn.swClassicMingjianPhases']};
export const extraSkillTexts = {
  "swClassicZhuhai": "诛害：其他角色的结束阶段，若该角色本回合造成过伤害，你可以对其使用一张【杀】。",
  "swClassicPojun": "破军：出牌阶段，当你使用【杀】指定一名角色为目标后，你可以将该角色的至多X张牌（X为该角色的体力值）置于其武将牌上，然后当前回合结束时，其获得武将牌上的牌。",
  "swClassicJiushi": "酒诗：①当你需要使用【酒】时，若你的武将牌正面朝上，你可以翻面，视为使用一张【酒】；\n\n②当你受到伤害后，若此时与你受到此伤害时你的武将牌均背面朝上，你可以翻面。",
  "swClassicDangxian": "当先：锁定技，回合开始时，你执行一个额外的出牌阶段。",
  "swClassicGongqi": "弓骑：出牌阶段限一次，你可以弃置一张牌，令你本阶段攻击范围无限，然后若此牌为装备牌，你可以弃置一名其他角色的一张牌。",
  "swClassicJiangchi": "将驰：摸牌阶段，你可以选择一项：1.多摸一张牌，然后本回合不能使用或打出【杀】；2.少摸一张牌，然后本回合的出牌阶段使用【杀】无距离限制且使用【杀】的次数上限+1。",
  "swClassicLongyin": "龙吟：当一名角色于其出牌阶段内使用【杀】时，你可以弃置一张牌，令此【杀】不计入次数，然后若此【杀】为红色，你摸一张牌。",
  "swClassicDuodao": "夺刀：当你受到【杀】造成的伤害后，你可以弃置一张牌，获得伤害来源装备区里的武器牌。",
  "swClassicAnjian": "暗箭：锁定技，当你使用【杀】对目标角色造成伤害时，若你不在其攻击范围内，此伤害+1。",
  "swClassicMingjian": "明鉴：出牌阶段限一次，你可以将所有手牌交给一名其他角色，该角色于其下个回合内：手牌上限+1、出牌阶段内使用【杀】的次数上限+1。"
};
