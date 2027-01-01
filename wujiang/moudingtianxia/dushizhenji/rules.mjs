import {cardInfo,equipmentSlot,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,many,others,own,owners,perTurn,pick,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const damageCard=k=>['sha','juedou','nanman','wanjian','huogong','shandian'].includes(k.kind);
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
function history(c){if(c.g.mdHistory?.serial!==(c.g.turnSerial||0))c.g.mdHistory={serial:c.g.turnSerial||0,discard:[],hurt:[],winners:[]};return c.g.mdHistory;}
function* fixedSlash(c,s,t,extra={}){const k={...virtual('sha'),...extra},opts={target:t,noLimit:true,ignoreRange:true};if(c.p(s).alive&&c.p(t).alive&&playable(c,s,k,opts))yield* useCard(c,s,k,opts);}
export function activeSkills(c,s){return [
 ...(ready(c,s,'mdKuangzhan')?[active('mdKuangzhan','狂战')]:[]),
 ...(ready(c,s,'mdKongwu')&&others(c,s).some(t=>c.p(t).hand.length)?[active('mdKongwu','孔武')]:[])
];}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;c.p(s).turnMarks[id]=true;c.voice(s,id);if(id==='mdKuangzhan')yield* kuangzhan(c,s);if(id==='mdKongwu')yield* kongwu(c,s);yield* c.flush();return true;}
function* kuangzhan(c,s){const before=c.p(s).hand.length;c.draw(s,Math.max(0,c.p(s).maxHp-before));const n=c.p(s).hand.length-before;yield* c.flush();for(let i=0;i<n&&c.p(s).alive;i++){
 const targets=others(c,s).filter(t=>c.p(t).hand.length);if(!c.p(s).hand.length||!targets.length)break;const t=yield* seat(c,s,targets,'狂战 · 选择第'+(i+1)+'次拼点的角色'),r=yield* c.pindian(s,t,'狂战');
 if(r.won){const targets=others(c,s).filter(t=>!history(c).winners.includes(t));if(targets.length)yield* fixedSlash(c,s,targets[0],{mdTargets:targets});}else yield* fixedSlash(c,t,s);
}}
function* fuxi(c,s,t){const options=[];if(own(c.p(s)).length)options.push({value:'give',label:'交给其一张牌，你摸两张牌'});if(field(c,s,t).length)options.push({value:'slash',label:'弃置其一张牌，视为对其使用杀'});if(!options.length)return;const v=yield* c.choose(s,'附袭 · 可选择一项',[...options,{value:'pass',label:'不发动'}]);if(v==='pass')return;c.voice(s,'mdFuxi');if(v==='give'){give(c,s,t,[yield* pick(c,s,own(c.p(s)),'附袭 · 交给其一张牌')]);c.draw(s,2);yield* c.flush();}else{const k=yield* zone(c,s,t,'附袭 · 弃置其一张牌');if(k)c.discard(k,s);yield* c.flush();yield* fixedSlash(c,s,t);}}
function* haoyi(c,s){const h=history(c),cards=c.g.discard.filter(k=>h.discard.includes(k.id)&&!h.hurt.includes(k.id)&&damageCard(k));if(!cards.length||!(yield* ask(c,s,'豪义 · 获得本回合未造成伤害的弃牌堆伤害牌？')))return;c.voice(s,'mdHaoyi');give(c,s,s,cards);yield* c.flush();let rest=cards.filter(k=>c.p(s).hand.includes(k));while(rest.length&&others(c,s).length){const t=yield* seat(c,s,others(c,s),'豪义 · 可将获得的牌分给其他角色',true);if(t==null)break;const chosen=yield* many(c,s,rest,'豪义 · 选择分配给其的牌',1,rest.length);give(c,s,t,chosen);yield* c.flush();rest=rest.filter(k=>!chosen.includes(k)&&c.p(s).hand.includes(k));}}
function* zhiwang(c,s){const cards=c.p(s).equip.filter(k=>c.canDiscard(s,s,k));if(!cards.length)return;c.voice(s,'mdZhiwang');discard(c,cards,s);yield* c.flush();const pool=c.g.discard.filter(k=>damageCard(k)&&others(c,s).some(t=>playable(c,t,k,{noLimit:true})));if(!pool.length)return;const k=yield* pick(c,s,pool,'质亡 · 选择弃牌堆伤害牌'),t=yield* seat(c,s,others(c,s).filter(t=>playable(c,t,k,{noLimit:true})),'质亡 · 令一名其他角色使用此牌');c.remove(k,s);k.mdZhiwang=s;try{yield* useCard(c,t,k,{noLimit:true,fromPile:[k]});}finally{delete k.mdZhiwang;if(!c.isPlaced(k.id))c.discard(k);yield* c.flush();}}
function* kongwu(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'孔武 · 选择展示手牌的其他角色'),k=c.p(t).hand[c.random(c.p(t).hand.length)],f=face(c,t,k);show(c,t,[f]);discard(c,c.p(t).hand.filter(v=>face(c,t,v).suit===f.suit&&c.canDiscard(t,t,v)),t);yield* c.flush();const n=own(c.p(t)).filter(v=>category(face(c,t,v))===category(f)).length,frame={target:t,hurt:false};
 for(let i=0;i<n&&c.p(s).alive&&c.p(t).alive;i++)yield* fixedSlash(c,s,t,{mdKongwu:frame});if(!frame.hurt){c.draw(s,Math.max(0,c.p(s).maxHp-c.p(s).hand.length));yield* c.flush();}(c.p(s).turnMarks.mdKongwuTargets??=[]).push(t);
}
export const equipmentDisabled=(c,s)=>!!c.p(s).marks.mdKongwuDebuff;
export function* heroHook(c,event,s,d={}){const p=c.p(s),h=history(c);
 if(event==='enterPlayPhase'){delete p.turnMarks.mdKuangzhan;delete p.turnMarks.mdKongwu;delete p.turnMarks.mdKongwuTargets;for(const owner of owners(c,'mdFuxi'))if(owner!==s&&c.alive().every(t=>p.hand.length>=c.p(t).hand.length))yield* fuxi(c,owner,s);}
 if(event==='afterPindian'){const winner=d.fromRank>d.toRank?d.from:d.toRank>d.fromRank?d.to:null;if(winner!=null&&!h.winners.includes(winner))h.winners.push(winner);}
 if(event==='useCard'&&d.card.mdTargets)d.targets.splice(0,d.targets.length,...d.card.mdTargets.filter(t=>c.p(t).alive&&c.cardTargetAllowed(s,t,d.card)));
 if(event==='cardsEnteredDiscard')for(const k of d.cards)if(!h.discard.includes(k.id))h.discard.push(k.id);
 if(event==='damageLanded'){for(const k of mats(d.card))if(!h.hurt.includes(k.id))h.hurt.push(k.id);if(d.card?.mdKongwu&&d.card.mdKongwu.target===s)d.card.mdKongwu.hurt=true;}
 if(event==='beforeDealDamage'&&d.card?.mdZhiwang===d.target)d.source=null;
 if(event==='beforeDamage'&&d.card?.mdZhiwang===s)d.source=null;
 if(event==='turnBeginning'){
  if(p.marks.mdKongwuDebuff)p.marks.mdKongwuDebuff.begun=true;
  if(c.has(s,'mdKangyong')){c.voice(s,'mdKangyong');const before=p.hp;yield* c.recover(s,Math.max(0,p.maxHp-p.hp));p.turnMarks.mdKangyongDebt=Math.max(0,p.hp-before);}
 }
 if(event==='turnEnd'&&p.turnMarks.mdKangyongDebt){const n=Math.min(p.turnMarks.mdKangyongDebt,Math.max(0,p.hp-1));delete p.turnMarks.mdKangyongDebt;if(n)yield* c.loseHp(s,n);}
 if(event==='lostEquipment')for(const owner of owners(c,'mdFengmin'))if(!perTurn(c,owner).mdFengmin){perTurn(c,owner).mdFengmin=true;c.voice(owner,'mdFengmin');const n=['weapon','armor','offhorse','defhorse','treasure'].filter(slot=>!p.disabledSlots?.includes(slot)&&!p.equip.some(k=>equipmentSlot(k)===slot)).length;c.draw(owner,n);yield* c.flush();}
 if(event==='endPhase'){if(c.has(s,'mdHaoyi'))yield* haoyi(c,s);if(c.has(s,'mdZhiwang'))yield* zhiwang(c,s);}
 if(event==='afterPlayPhase')for(const t of p.turnMarks.mdKongwuTargets||[])if(c.p(t).alive&&c.p(t).hand.length<=p.hand.length&&c.p(t).hp<=p.hp)c.p(t).marks.mdKongwuDebuff={begun:false,drawPending:true};
 if(event==='drawPhase'&&p.marks.mdKongwuDebuff?.begun&&p.marks.mdKongwuDebuff.drawPending){d.count=Math.max(0,d.count-1);p.marks.mdKongwuDebuff.drawPending=false;}
 if(event==='turnFinished'&&p.marks.mdKongwuDebuff?.begun)delete p.marks.mdKongwuDebuff;
}
export const skillState={mdFengmin:['marks.annualTurn.mdFengmin']};
