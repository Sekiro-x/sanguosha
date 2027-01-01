import {cardInfo,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,give,many,others,own,owners,perTurn,pick,seat,virtual} from '../../yijiangchengming/shared.mjs';
const damageCard=k=>['sha','juedou','nanman','wanjian','huogong','shandian'].includes(k.kind);
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
function addCost(c,s,n){const p=c.p(s),before=p.marks.mhYouyiTotal||0;p.marks.mhYouyiTotal=before+n;if(Math.floor((before+n)/7)>Math.floor(before/7))p.marks.mhFangong=false;}
export const activeSkills=(c,s)=>c.has(s,'mhFangong')&&!c.p(s).marks.mhFangong?[active('mhFangong','返攻')]:[];
export function* useSkill(c,s,id){if(id!=='mhFangong'||!activeSkills(c,s).length)return false;c.p(s).marks.mhFangong=true;c.voice(s,id);yield* c.recover(s,Math.max(0,c.p(s).maxHp-c.p(s).hp));c.draw(s,5);yield* c.flush();return true;}
function* youyi(c,s,source){const p=c.p(s),m=perTurn(c,s),options=[];if(!m.mhYouyiDiscard)options.push({value:'discard',label:'弃任意张牌摸一，回合末摸弃牌数张'});if(!m.mhYouyiHp)options.push({value:'hp',label:'失去至多四点体力令角色摸等量，回合末回复'});if(!options.length)return;const choice=yield* c.choose(s,'诱夷 · 可令使用者本阶段杀次数上限加一并选择',[...options,{value:'pass',label:'不发动'}]);if(choice==='pass')return;c.voice(s,'mhYouyi');c.p(source).turnMarks.mhYouyiSha=(c.p(source).turnMarks.mhYouyiSha||0)+1;
 if(choice==='discard'){m.mhYouyiDiscard=true;const ks=yield* many(c,s,costs(c,s),'诱夷 · 弃置任意张牌',0,costs(c,s).length);discard(c,ks,s);addCost(c,s,ks.length);(m.mhYouyiDebts??=[]).push({type:'draw',count:ks.length});yield* c.flush();c.draw(s,1);yield* c.flush();}
 else{m.mhYouyiHp=true;const n=Number(yield* c.choose(s,'诱夷 · 失去几点体力',[1,2,3,4].map(n=>({value:String(n),label:String(n)}))));addCost(c,s,n);(m.mhYouyiDebts??=[]).push({type:'recover',count:n});yield* c.loseHp(s,n);if(p.alive){const t=yield* seat(c,s,c.alive(),'诱夷 · 令一名角色摸'+n+'张牌');c.draw(t,n);yield* c.flush();}}
}
function* chengce(c,s){if(!(yield* ask(c,s,'呈策 · 观看牌堆顶两张牌，可换牌后令其他角色选择一张？')))return;c.voice(s,'mhChengce');const top=Array.from({length:Math.min(2,c.g.deck.length+c.g.discard.length)},()=>c.takeTop()),used=[];if(!top.length)return;
 while(c.p(s).hand.length&&used.length<top.length){const options=top.map((k,i)=>({value:String(i),label:'替换 '+c.label(k)})).filter((_,i)=>!used.includes(i));const id=yield* c.choose(s,'呈策 · 可用手牌替换观看牌',[...options,{value:'pass',label:'不替换'}]);if(id==='pass')break;const i=Number(id),k=yield* pick(c,s,c.p(s).hand,'呈策 · 选择替换手牌');c.remove(k,s);c.gain(s,top[i]);top[i]=k;used.push(i);yield* c.flush();}
 const t=yield* seat(c,s,others(c,s),'呈策 · 令一名其他角色选一张牌');if(t==null){c.g.deck.push(...top.reverse());return;}const chosen=yield* pick(c,t,top,'呈策 · 选择获得的牌');give(c,s,t,[chosen]);c.g.deck.push(...top.filter(k=>k!==chosen).reverse());const hurting=damageCard(chosen),pool=c.g.deck.filter(k=>damageCard(k)===hurting),gained=[];for(let i=0;i<3&&pool.length;i++){const k=pool.splice(c.random(pool.length),1)[0];c.remove(k);gained.push(k);}c.gain(s,...gained);
 if(hurting){const candidates=c.p(t).hand.filter(k=>!damageCard(k)),ids=[];while(ids.length<3&&candidates.length)ids.push(candidates.splice(c.random(candidates.length),1)[0].id);(c.p(t).marks.mhChengceSha??=[]).push(...ids);}
 else{const added=!c.has(t,'mhXinzhan');if(added)(c.p(t).extraSkills??=[]).push('mhXinzhan');(c.g.mhXinzhanLeases??=[]).push({target:t,added});}yield* c.flush();
}
export const effectiveCard=(c,s,k,zone)=>zone==='hand'&&c.p(s).marks.mhChengceSha?.includes(k.id)?{...k,kind:'sha',originalKind:k.originalKind||k.kind}:k;
export const shaLimitBonus=(c,s)=>c.p(s).turnMarks.mhYouyiSha||0;
export function* heroHook(c,event,s,d={}){const p=c.p(s),m=perTurn(c,s);
 if(event==='enterPlayPhase')for(const t of c.alive())delete c.p(t).turnMarks.mhYouyiSha;
 if(event==='targetsSpecified'){
  for(const t of d.targets)if(t!==s&&c.has(t,'mhYouyi'))yield* youyi(c,t,s);
  if(c.has(s,'mhXinzhan')&&d.card.mhXinzhanFirst&&d.targets.length===1&&d.targets[0]!==s){const guess=yield* c.choose(s,'心战 · 可猜测此牌是否会被响应',[{value:'yes',label:'猜会被响应'},{value:'no',label:'猜不会被响应'},{value:'pass',label:'不发动'}]);if(guess!=='pass'){c.voice(s,'mhXinzhan');d.card.mhXinzhan={owner:s,target:d.targets[0],guess:guess==='yes',responded:false};}}
 }
 if(event==='useCard'){delete d.card.mhXinzhanFirst;delete d.card.mhXinzhan;const type=d.card.kind==='sha'?'sha':cardInfo(d.card.kind)?.type==='trick'?'trick':null;if(type&&!(m.mhXinzhanSeen??=[]).includes(type)){m.mhXinzhanSeen.push(type);d.card.mhXinzhanFirst=true;}}
 if(event==='cardRespondedTo'&&d.card?.mhXinzhan)d.card.mhXinzhan.responded=true;
 if(event==='cardFinished'&&d.card.mhXinzhan){const state=d.card.mhXinzhan;delete d.card.mhXinzhan;delete d.card.mhXinzhanFirst;if(c.p(state.owner).alive&&c.p(state.target).alive){if(state.guess===state.responded){const k=yield* pick(c,state.owner,c.p(state.target).hand,'心战 · 猜对，观看并获得目标一张手牌');if(k)give(c,state.target,state.owner,[k],state.owner);yield* c.flush();}else{const duel=virtual('juedou'),opts={target:state.owner,noLimit:true};if(playable(c,state.target,duel,opts))yield* useCard(c,state.target,duel,opts);}}}
 if(event==='turnEnd')for(const t of c.alive()){const debts=perTurn(c,t).mhYouyiDebts||[];delete perTurn(c,t).mhYouyiDebts;for(const debt of debts)if(c.p(t).alive){if(debt.type==='draw')c.draw(t,debt.count);else yield* c.recover(t,debt.count);yield* c.flush();}}
 if(event==='roundStart')for(const owner of owners(c,'mhChengce'))yield* chengce(c,owner);
 if(event==='roundEnd'){for(const t of c.alive())delete c.p(t).marks.mhChengceSha;for(const lease of c.g.mhXinzhanLeases||[])if(lease.added)c.p(lease.target).extraSkills=(c.p(lease.target).extraSkills||[]).filter(id=>id!=='mhXinzhan');c.g.mhXinzhanLeases=[];}
}
export const skillState={mhYouyi:['marks.annualTurn.mhYouyiDiscard','marks.annualTurn.mhYouyiHp','marks.mhYouyiTotal'],mhFangong:['marks.mhFangong']};
