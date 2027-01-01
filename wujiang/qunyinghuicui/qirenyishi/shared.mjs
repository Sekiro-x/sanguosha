import {cardInfo} from '../../../src/game/cards/index.mjs';
import {pick,seat} from '../expansion-shared.mjs';
export * from '../expansion-shared.mjs';
export const damageCard=k=>['sha','juedou','huogong','nanman','wanjian','shandian'].includes(k?.kind);
export const suits=['spade','heart','club','diamond'];
export const names=c=>[...new Set([...c.g.deck,...c.g.discard].filter(k=>cardInfo(k.kind)?.type!=='equip').map(k=>k.kind))];
export function fieldMoves(c){const out=[];for(const f of c.alive())for(const k of [...c.p(f).equip,...c.p(f).judges])for(const t of c.alive())if(t!==f){const equip=c.p(f).equip.includes(k),valid=equip?c.canEquip(t,k)&&!c.p(t).equip.some(x=>c.equipmentSlot(x)===c.equipmentSlot(k)):c.canJudge(t)&&!c.p(t).judges.some(x=>x.kind===k.kind)&&c.canReceiveDelay(t,k)!==false;if(valid)out.push({from:f,to:t,card:k,equip});}return out;}
export function* moveField(c,s,label){const moves=fieldMoves(c);if(!moves.length)return false;const ks=[...new Map(moves.map(x=>[x.card.id,x.card])).values()],k=yield* pick(c,s,ks,label+' · 可选择移动的场上牌',true);if(!k)return false;const options=moves.filter(x=>x.card.id===k.id),t=yield* seat(c,s,options.map(x=>x.to),label+' · 选择移入角色'),m=options.find(x=>x.to===t);c.remove(k,s);c.p(t)[m.equip?'equip':'judges'].push(k);yield* c.flush();return true;}
export function* reorder(c,s,n,label){const ks=Array.from({length:n},()=>c.takeTop()).filter(Boolean),top=[],bottom=[];while(ks.length){const k=yield* pick(c,s,ks,label+' · 选择排列的牌'),where=yield* c.choose(s,label+' · 放至哪一端？',[{value:'top',label:'牌堆顶'},{value:'bottom',label:'牌堆底'}]);(where==='top'?top:bottom).push(k);ks.splice(ks.indexOf(k),1);}c.g.deck.push(...top.reverse());c.g.deck.unshift(...bottom.reverse());return !top.length;}
