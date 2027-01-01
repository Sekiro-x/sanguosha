import {cardInfo,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,face,gainSkill,give,loseSkill,many,manySeats,others,own,owners,pick,rank,recast,seat,serial,show,turn,virtual} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
export const extraSkillTexts={qyCanshi:'蚕食：①当一名其他角色使用基本牌或普通锦囊牌指定你为唯一目标时，若其有“傀”标记，你可以取消之，然后移去其的“傀”标记；②当你使用基本牌或普通锦囊牌指定一名角色为唯一目标时，你可以额外选择任意名有“傀”标记的其他角色为目标，然后移去这些角色的“傀”标记。'};
const eligible=k=>['basic','trick'].includes(cardInfo(k?.kind)?.type);
const neighbor=(c,s,dir)=>{const alive=c.alive(),at=alive.indexOf(s);return alive[(at+dir+alive.length)%alive.length];};
function* zongkui(c,s,round=false){let ts=others(c,s).filter(t=>!c.p(t).marks.qyKui);if(round){const hp=Math.min(...c.alive().map(t=>c.p(t).hp));ts=ts.filter(t=>c.p(t).hp===hp);}const t=yield* seat(c,s,ts,round?'纵傀 · 为最低体力者设置傀标记':'纵傀 · 可设置傀标记',!round);if(t!=null){c.voice(s,'qyZongkui');c.p(t).marks.qyKui=true;}}
function* canshi(c,s,d){if(!eligible(d.card)||d.targets?.length!==1)return;const t=d.targets[0];if(t!==s&&c.has(t,'qyCanshi')&&c.p(s).marks.qyKui&&(yield* ask(c,t,'蚕食 · 是否取消自己为目标并移去其傀？'))){c.voice(t,'qyCanshi');d.targets=[];delete c.p(s).marks.qyKui;return;}if(c.has(s,'qyCanshi')){const ts=others(c,s).filter(i=>!d.targets.includes(i)&&c.p(i).marks.qyKui&&c.canAddTarget(s,i,d.card,d.targets));const selected=yield* manySeats(c,s,ts,'蚕食 · 可额外选择有傀的角色',ts.length,0);if(selected.length){c.voice(s,'qyCanshi');d.targets.push(...selected);for(const i of selected)delete c.p(i).marks.qyKui;}}}
function* fuhai(c,s){
 const p=c.p(s),used=p.turnMarks.qyFuhaiVisited??=[],dirs=[-1,1].filter(dir=>{const t=neighbor(c,s,dir);return t!==s&&!used.includes(t)&&c.p(t).hand.length;});if(!dirs.length)return;
 const dir=Number(yield* c.choose(s,'浮海 · 选择上家或下家',dirs.map(n=>({value:String(n),label:n===1?'下家':'上家'}))));c.voice(s,'qyFuhai');let t=neighbor(c,s,dir);
 while(t!==s&&p.alive&&p.hand.length&&c.p(t).alive&&c.p(t).hand.length&&!used.includes(t)){
  used.push(t);const a=yield* pick(c,s,p.hand,'浮海 · 展示一张手牌'),b=yield* pick(c,t,c.p(t).hand,'浮海 · 展示一张手牌');show(c,s,[face(c,s,a)]);show(c,t,[face(c,t,b)]);
  if(rank(face(c,s,a))>=rank(face(c,t,b))){p.turnMarks.qyFuhaiDiscard=(p.turnMarks.qyFuhaiDiscard||0)+1;c.discard(a,s);yield* c.flush();t=neighbor(c,t,dir);}
  else{c.discard(b,t);const n=(p.turnMarks.qyFuhaiDiscard||0)+1;p.turnMarks.qyFuhaiBan=true;c.draw(s,n);c.draw(t,n);yield* c.flush();break;}
 }
}
function* tunan(c,s){
 const t=yield* seat(c,s,others(c,s),'图南 · 可令一名角色观看牌堆顶',true);if(t==null)return;c.p(s).turnMarks.qyTunan=true;c.voice(s,'qyTunan');const top=c.takeTop();if(!top)return;
 const sha=virtual('sha',[top]),opts=[];if(playable(c,t,top,{fromPile:[top],noLimit:true,ignoreRange:true}))opts.push({value:'original',label:'使用'+c.label(top)+'（无距离限制）'});if(playable(c,t,sha,{noLimit:true}))opts.push({value:'sha',label:'将'+c.label(top)+'当杀使用'});
 if(!opts.length){yield* c.choose(t,'图南 · '+c.label(top)+'，当前两种方式均不可使用',[{value:'done',label:'置入弃牌堆'}]);c.discard(top);yield* c.flush();return;}
 const a=yield* c.choose(t,'图南 · 选择使用方式',opts);if(a==='original')yield* useCard(c,t,top,{fromPile:[top],noLimit:true,ignoreRange:true});else yield* useCard(c,t,sha,{virtual:true,noLimit:true});
}
function* bijing(c,s){const p=c.p(s);if(!p.hand.length)return;const ks=yield* many(c,s,p.hand,'闭境 · 可标记至多两张手牌',0,Math.min(2,p.hand.length));if(ks.length){c.voice(s,'qyBijing');p.marks.qyBijing=[...new Set([...(p.marks.qyBijing||[]),...ks.map(k=>k.id)])];}}
function* qianxin(c,s){
 c.p(s).turnMarks.qyQianxin=true;c.voice(s,'qyQianxin');const ks=[];for(const t of c.order(s))if(c.p(t).hand.length){const k=yield* pick(c,t,c.p(t).hand,'遣信 · 选择一张手牌作为信');c.remove(k,t);ks.push(c.printed(k));}
 const ids=c.g.qyXin??=[];for(const k of ks){const start=Math.floor(c.g.deck.length/2),at=start+c.random(c.g.deck.length-start+1);c.g.deck.splice(at,0,k);if(!ids.includes(k.id))ids.push(k.id);}yield* c.flush();
}
function* zhenxing(c,s){
 if(!(yield* ask(c,s,'镇行 · 是否观看牌堆顶三张牌？')))return;c.voice(s,'qyZhenxing');const ks=[];for(let n=0;n<3;n++){const k=c.takeTop();if(k)ks.push(k);}if(!ks.length)return;
 const valid=ks.filter(k=>ks.filter(x=>x.suit===k.suit).length===1),v=yield* c.choose(s,'镇行 · 顶牌：'+ks.map(k=>c.label(k)).join('、'),valid.length?valid.map(k=>({value:k.id,card:k.id,label:'获得 '+c.label(k)})):[{value:'none',label:'无花色唯一的牌，全部放回'}]);
 const got=valid.find(k=>k.id===v),rest=ks.filter(k=>k!==got),ids=c.g.qyXin??=[];for(const k of rest)if(!ids.includes(k.id))ids.push(k.id);c.g.deck.push(...[...rest].reverse());if(got)c.gain(s,got);yield* c.flush();
}
export const handLimitBonus=(c,s)=>turn(c,s).qyQianxinLimit||0;
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'qyFuhai')&&!p.turnMarks.qyFuhaiBan&&p.hand.length&&[-1,1].some(dir=>{const t=neighbor(c,s,dir);return t!==s&&!p.turnMarks.qyFuhaiVisited?.includes(t)&&c.p(t).hand.length;}))a.push(active('qyFuhai','浮海'));if(c.has(s,'qyTunan')&&!p.turnMarks.qyTunan&&others(c,s).length)a.push(active('qyTunan','图南'));if(c.has(s,'qyQianxin')&&!p.turnMarks.qyQianxin&&!c.g.deck.some(k=>c.g.qyXin?.includes(k.id))&&c.alive().some(t=>c.p(t).hand.length))a.push(active('qyQianxin','遣信'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;yield* ({qyFuhai:fuhai,qyTunan:tunan,qyQianxin:qianxin}[id])(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='roundStart')for(const o of owners(c,'qyZongkui'))yield* zongkui(c,o,true);
 if(e==='turnStart'&&c.has(s,'qyZongkui'))yield* zongkui(c,s);
 if(e==='preparePhase'){
  if(c.has(s,'qyBaijia')&&!p.marks.qyBaijia&&(p.marks.qyGuju||0)>=7){p.marks.qyBaijia=true;c.voice(s,'qyBaijia');p.maxHp++;yield* c.recover(s,1);for(const t of others(c,s))c.p(t).marks.qyKui=true;loseSkill(c,s,'qyGuju');gainSkill(c,s,'qyCanshi');yield* c.flush();}
  if(c.has(s,'qyBijing')){const ks=p.hand.filter(k=>p.marks.qyBijing?.includes(k.id));for(const k of ks)c.remove(k);for(const k of ks)c.discard(k);if(ks.length)c.draw(s,ks.length);yield* c.flush();}
 }
 if(e==='enterPlayPhase')for(const key of ['qyFuhaiVisited','qyFuhaiDiscard','qyFuhaiBan','qyTunan','qyQianxin'])delete p.turnMarks[key];
 if(e==='targetsSpecified')yield* canshi(c,s,d);
 if(e==='damageFinished'&&p.marks.qyKui)for(const o of owners(c,'qyGuju')){c.voice(o,'qyGuju');c.p(o).marks.qyGuju=(c.p(o).marks.qyGuju||0)+1;c.draw(o,1);yield* c.flush();}
 if(e==='loseCards'&&p.marks.qyBijing){const lost=(d.cards||[]).filter((k,i)=>d.zones[i]==='hand'&&p.marks.qyBijing.includes(k.id));if(lost.length){turn(c,s).qyBijingLost=true;p.marks.qyBijing=p.marks.qyBijing.filter(id=>!lost.some(k=>k.id===id));}}
 if(e==='discardPhase')for(const o of owners(c,'qyBijing').filter(o=>o!==s))if(turn(c,o).qyBijingLost){const n=Math.min(2,own(p).length);if(n){c.voice(o,'qyBijing');const ks=yield* many(c,s,own(p),'闭境 · 弃置两张牌',n,n);discard(c,ks,s);yield* c.flush();}}
 if(e==='afterGainCards'){
  const letters=(d.cards||[]).filter(k=>c.g.qyXin?.includes(k.id));if(letters.length){c.g.qyXin=c.g.qyXin.filter(id=>!letters.some(k=>k.id===id));for(const o of owners(c,'qyQianxin'))for(const letter of letters)if(c.p(o).alive){if(o===s){c.draw(o,Math.max(0,4-c.p(o).hand.length));yield* c.flush();if(c.g.turn!=null&&c.p(c.g.turn).alive&&(yield* ask(c,o,'遣信 · 是否令当前回合角色手牌上限-2？')))turn(c,c.g.turn).qyQianxinLimit=(turn(c,c.g.turn).qyQianxinLimit||0)-2;}else{c.draw(o,1);yield* c.flush();}}}
 }
 if(e==='endPhase'){if(c.has(s,'qyBijing'))yield* bijing(c,s);if(c.has(s,'qyZhenxing'))yield* zhenxing(c,s);}
 if(e==='afterDamage'&&c.has(s,'qyZhenxing'))yield* zhenxing(c,s);
}
export function publicState(g,p){return {marks:[...(p.marks.qyKui?['傀']:[]),...(p.marks.qyGuju?['骨疽摸牌×'+p.marks.qyGuju]:[]),...(p.marks.qyBaijia?['拜假已觉醒']:[]),...(p.marks.qyBijing?.length?['闭境×'+p.marks.qyBijing.length]:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyZongkui": [],
  "qyGuju": [
    "marks.qyGuju"
  ],
  "qyBaijia": [
    "marks.qyBaijia"
  ],
  "qyFuhai": [
    "turnMarks.qyFuhaiBan",
    "turnMarks.qyFuhaiDiscard",
    "turnMarks.qyFuhaiVisited"
  ],
  "qyTunan": [],
  "qyBijing": [
    "marks.qyBijing",
    "marks.qyExpansionTurn.qyBijingLost"
  ],
  "qyQianxin": [],
  "qyZhenxing": []
};
