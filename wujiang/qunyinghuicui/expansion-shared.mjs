import {cardInfo,isRed,playable,respond,useCard,useProvidedSlash} from '../../src/game/cards/index.mjs';
export * from '../yijiangchengming/shared.mjs';
export const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':c.p(s).judges.includes(k)?'judge':'hand');
export const color=k=>isRed(k)?'red':['spade','club'].includes(k?.suit)||k?.color==='black'?'black':null;
export const ordinary=k=>k?.kind==='sha'||cardInfo(k?.kind)?.type==='trick';
export const serial=c=>c.g.turnSerial||0;
export const rawHas=(c,s,id)=>c.has(s,id,{allowDead:true});
export const materials=k=>k?.subcards||(k?.id?[k]:[]);
export const slots={weapon:'武器栏',armor:'防具栏',offhorse:'进攻坐骑栏',defhorse:'防御坐骑栏',treasure:'宝物栏'};
export function turn(c,s){const p=c.p(s),n=serial(c);if(p.marks.qyExpansionTurn?.serial!==n)p.marks.qyExpansionTurn={serial:n};return p.marks.qyExpansionTurn;}
export function noResponse(k,seats){k.cannotRespondSeats=[...new Set([...(k.cannotRespondSeats||[]),...seats])];}
export function* gainRandom(c,s,predicate,n=1){const out=[];for(let i=0;i<n;i++){const pool=c.g.deck.filter(predicate);if(!pool.length)break;const k=pool[c.random(pool.length)];c.remove(k);out.push(k);}if(out.length)c.gain(s,...out);yield* c.flush();return out;}
export function* equipmentFromDeck(c,s,slot){
 const ks=c.g.deck.filter(k=>cardInfo(k.kind)?.type==='equip'&&(!slot||cardInfo(k.kind).slot===slot)&&c.canEquip(s,k)&&!c.p(s).equip.some(x=>(c.equipmentSlot?.(x)||cardInfo(x.kind)?.slot)===(cardInfo(k.kind)?.slot)));
 if(!ks.length)return false;const k=ks[c.random(ks.length)];yield* useCard(c,s,k,{fromPile:c.g.deck,noLimit:true});return true;
}
export function* requestSlash(c,s,t,label,extra={}){
 const opts={target:t,noLimit:true,singleTarget:true,...extra};
 if(!c.p(s).alive||!c.p(t).alive||!playable(c,s,{kind:'sha',virtual:true,subcards:[]},opts))return null;
 const k=yield* respond(c,s,'sha',label,{forUse:true,target:t});if(!k)return null;
 if(!k.subcards)k.subcards=[{...k}];if(extra.decorate)extra.decorate(k);
 yield* useProvidedSlash(c,s,t,k,opts);return k;
}
export function* recast(c,owner,card,actor=owner){c.remove(card,actor);c.discard(card);yield* c.flush();if(c.p(owner).alive)c.draw(owner,1);yield* c.flush();}
export function gainSkill(c,s,id){const p=c.p(s);p.disabledSkills=(p.disabledSkills||[]).filter(x=>x!==id);if(!p.extraSkills?.includes(id))(p.extraSkills??=[]).push(id);}
export function loseSkill(c,s,id){const p=c.p(s);p.extraSkills=(p.extraSkills||[]).filter(x=>x!==id);if(c.heroes[p.hero]?.skills?.[id]&&!p.disabledSkills?.includes(id))(p.disabledSkills??=[]).push(id);}
