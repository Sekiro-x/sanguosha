import {cardInfo, damage, judge} from '../../../src/game/cards/index.mjs';
import {active, ask, discard, give, inRange, many, others, own, owners, perTurn, pick, rank, seat, show} from '../../yijiangchengming/shared.mjs';
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
function* jiyuan(c,s,t){if(t==null||!c.p(t).alive||!(yield* ask(c,s,'急援 · 令'+c.name(t)+'摸一张牌？')))return;c.voice(s,'yijiJiyuan');c.draw(t,1);yield* c.flush();}
function* jijie(c,s){c.p(s).turnMarks.yijiJijie=true;c.voice(s,'yijiJijie');const k=c.takeTop(true);if(!k)return;const t=yield* seat(c,s,c.alive(),'机捷 · 牌堆底为'+c.label(k)+'，选择交给的角色');c.gain(t,k);yield* c.flush();if(t!==s&&c.has(s,'yijiJiyuan'))yield* jiyuan(c,s,t);}
function* songshu(c,s){c.p(s).turnMarks.zhangwenSongshu=true;c.voice(s,'zhangwenSongshu');const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length&&c.canPindian(s,t)),'颂蜀 · 选择拼点角色');const result=yield* c.pindian(s,t,'颂蜀');if(result.won)delete c.p(s).turnMarks.zhangwenSongshu;else{c.draw(s,2);c.draw(t,2);yield* c.flush();}}
function* sibian(c,s,d){if(!(yield* ask(c,s,'思辩 · 放弃通常摸牌，亮出四张牌？')))return;c.voice(s,'zhangwenSibian');d.skip=true;const cards=Array.from({length:4},()=>c.takeTop());show(c,s,cards);const values=cards.map(rank),low=Math.min(...values),high=Math.max(...values),gain=cards.filter(k=>rank(k)===low||rank(k)===high),left=cards.filter(k=>!gain.includes(k));c.gain(s,...gain);yield* c.flush();
 if(left.length){const n=Math.min(...c.alive().map(t=>c.p(t).hand.length)),t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hand.length===n),'思辩 · 可将剩余牌交给手牌最少的一名角色',true);if(t==null)for(const k of left)c.discard(k);else c.gain(t,...left);yield* c.flush();}}
function* kuizhu(c,s){const other=others(c,s);if(!other.length)return;const max=Math.max(...other.map(t=>c.p(t).hp));const t=yield* seat(c,s,other.filter(t=>c.p(t).hp===max),'馈珠 · 可选择其他角色中体力值最大者',true);if(t==null)return;c.voice(s,'lisuKuizhu');const p=c.p(s),to=c.p(t),count=Math.min(5,to.hand.length)-p.hand.length;if(count>0)c.draw(s,count);yield* c.flush();
 const reveal=p.hand.map(k=>({value:k.id,card:k.id,label:c.label(k)}));if(reveal.length)yield* c.choose(t,'馈珠 · 观看'+c.name(s)+'的手牌：'+p.hand.map(k=>c.label(k)).join('、'),[{value:'ok',label:'已查看'}]);
 const ks=yield* many(c,t,to.hand,'馈珠 · 可弃置任意张手牌以获得等量对方手牌',0,Math.min(to.hand.length,p.hand.length));if(!ks.length)return;discard(c,ks,t);yield* c.flush();const n=Math.min(ks.length,p.hand.length);if(!n)return;const selected=yield* many(c,t,p.hand,'馈珠 · 选择获得的手牌',n,n);give(c,s,t,selected,t);yield* c.flush();
 if(selected.length>1&&p.alive){const targets=c.alive().filter(v=>inRange(c,t,v)),opts=[];if(p.marks.lisuPearls)opts.push({value:'pearl',label:'移去1个珠'});if(targets.length)opts.push({value:'damage',label:'令其对攻击范围内一名角色造成1点伤害'});if(!opts.length)return;const answer=yield* c.choose(s,'馈珠 · 选择后续效果',opts);if(answer==='pearl')p.marks.lisuPearls--;else{const target=yield* seat(c,s,targets,'馈珠 · 选择受到伤害的角色');yield* damage(c,t,target);}}
}
export function activeSkills(c,s){const out=[],p=c.p(s);if(ready(c,s,'yijiJijie'))out.push(active('yijiJijie','机捷'));if(ready(c,s,'zhangwenSongshu')&&p.hand.length&&others(c,s).some(t=>c.p(t).hand.length&&c.canPindian(s,t)))out.push(active('zhangwenSongshu','颂蜀'));if(c.has(s,'xinpiYinju')&&!p.marks.xinpiYinjuUsed&&others(c,s).length)out.push(active('xinpiYinju','引裾'));return out;}
export function* useSkill(c,s,id){if(id==='yijiJijie'){yield* jijie(c,s);return true;}if(id==='zhangwenSongshu'){yield* songshu(c,s);return true;}if(id==='xinpiYinju'){c.voice(s,id);c.p(s).marks.xinpiYinjuUsed=true;c.p(s).turnMarks.yinjuTarget=yield* seat(c,s,others(c,s),'引裾 · 选择一名其他角色');return true;}return false;}
export function publicState(game,p){return {marks:[...(p.marks.lisuPearls?['珠 '+p.marks.lisuPearls]:[]),...(p.marks.xinpiYinjuUsed?['引裾已用']:[])]};}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s),card=d.card;
 if(event==='enterPlayPhase'){
  delete p.turnMarks.yijiJijie;delete p.turnMarks.zhangwenSongshu;
  if(c.has(s,'lisuLixun')){c.voice(s,'lisuLixun');const k=yield* judge(c,s,'利熏');if(k&&rank(k)<(p.marks.lisuPearls||0)){const ks=yield* many(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'利熏 · 可弃置手牌抵扣失去体力',0,Math.min(p.hand.length,p.marks.lisuPearls));discard(c,ks,s);yield* c.flush();if(p.alive)yield* c.loseHp(s,p.marks.lisuPearls-ks.length);}}
 }
 if(event==='dying')for(const owner of owners(c,'yijiJiyuan'))yield* jiyuan(c,owner,s);
 if(event==='afterGainCards'&&d.from!=null&&d.from!==s&&c.has(d.from,'yijiJiyuan')&&d.actors?.every(actor=>actor===d.from))yield* jiyuan(c,d.from,s);
 if(event==='drawPhase'&&c.has(s,'zhangwenSibian'))yield* sibian(c,s,d);
 if(event==='beforeDamage'&&c.has(s,'lisuLixun')){c.voice(s,'lisuLixun');p.marks.lisuPearls=(p.marks.lisuPearls||0)+d.amount;d.cancelled=true;}
 if(event==='afterPlayPhase'&&c.has(s,'lisuKuizhu'))yield* kuizhu(c,s);
 if(event==='useCard'&&card)card.xinpiDealtDamage=false;
 if(event==='damageLanded'&&card)card.xinpiDealtDamage=true;
 if(event==='beforeDealDamage'&&p.turnMarks.yinjuTarget===d.target){d.cancelled=true;yield* c.recover(d.target,d.amount);}
 if(event==='targetsSpecified'&&p.turnMarks.yinjuTarget!=null&&d.targets.includes(p.turnMarks.yinjuTarget)){c.voice(s,'xinpiYinju');c.draw(s,1);c.draw(p.turnMarks.yinjuTarget,1);yield* c.flush();}
 if(event==='cardEffective'&&d.source!==s&&c.has(s,'xinpiChijie')&&!perTurn(c,s).chijieProtect&&(yield* ask(c,s,'持节 · 令此牌对其他角色无效？'))){c.voice(s,'xinpiChijie');perTurn(c,s).chijieProtect=true;card.xinpiOnlyTarget=s;}
 if(event==='beforeCardEffect'&&card?.xinpiOnlyTarget!=null&&card.xinpiOnlyTarget!==s)d.cancelled=true;
 if(event==='cardFinished'&&card){
  if(!card.xinpiDealtDamage)for(const owner of owners(c,'xinpiChijie'))if(owner!==s&&d.targets.includes(owner)&&!perTurn(c,owner).chijieGain){const ks=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(v=>v.id===k.id));if(ks.length&&(yield* ask(c,owner,'持节 · 获得这张未造成伤害的牌？'))){c.voice(owner,'xinpiChijie');perTurn(c,owner).chijieGain=true;for(const k of ks)c.remove(k);c.gain(owner,...ks);yield* c.flush();}}
  delete card.xinpiOnlyTarget;delete card.xinpiDealtDamage;
 }
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "yijiJijie": [],
  "yijiJiyuan": [],
  "zhangwenSongshu": [],
  "zhangwenSibian": [],
  "lisuLixun": [
    "marks.lisuPearls"
  ],
  "lisuKuizhu": [],
  "xinpiChijie": [
    "marks.annualTurn.chijieGain",
    "marks.annualTurn.chijieProtect"
  ],
  "xinpiYinju": [
    "marks.xinpiYinjuUsed",
    "turnMarks.yinjuTarget"
  ]
};
