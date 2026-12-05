import {randomInt} from 'node:crypto';
import {cardInfo} from '../../cards.mjs';

const pass={value:'pass',label:'放弃'}, yes={value:'yes',label:'发动'};
export const personal=p=>[...p.hand,...p.equip];
export const everyoneElse=(ctx,seat)=>ctx.alive().filter(i=>i!==seat);
export const face=(ctx,seat,c)=>ctx.cardFace(seat,c,ctx.p(seat).hand.some(v=>v.id===c.id)?'hand':'equip');
export const ordered=(ctx,seat)=>ctx.order(seat??ctx.g.turn??0);
export const stamp=ctx=>ctx.g.turnSerial??ctx.g.round+'/'+ctx.g.turn;
export const held=(p,c)=>p.hand.some(v=>v.id===c.id);
export const inDiscard=(ctx,c)=>ctx.g.discard.some(v=>v.id===c.id);
export const materials=c=>c?.subcards|| (c?.id?[c]:[]);
export const pile=(p,k)=>p.piles?.[k]||[];
export const type=c=>cardInfo[c?.kind]?.type;
export const basic=c=>type(c)==='basic';
export const canDuel=(ctx,a,b)=>a!==b&&ctx.canPindian(a,b)&&ctx.p(a).hand.length&&ctx.p(b).hand.length;
const cc=(ctx,c)=>({value:c.id,card:c.id,label:ctx.label(c)});
const sc=(ctx,i)=>({value:String(i),target:i,label:ctx.name(i)});
export function* ask(ctx,s,t){return (yield* ctx.choose(s,t,[yes,pass]))==='yes';}
export function* select(ctx,s,options,t,optional=false){
  if(!options.length)return null;
  if(options.length===1&&!optional)return options[0].value;
  const val=yield* ctx.choose(s,t,[...options,...(optional?[pass]:[])]);
  return val==='pass'?null:val;
}
export function* person(ctx,s,candidates,t,optional=false){
  const value=yield* select(ctx,s,candidates.map(i=>sc(ctx,i)),t,optional);
  return value===null?null:Number(value);
}
export function* cards(ctx,s,pool,min,max,t){
  const picks=[],remain=[...pool];max=Math.min(max,pool.length);
  while(picks.length<max){
    const opts=remain.map(c=>cc(ctx,c));if(picks.length>=min)opts.push({value:'done',label:picks.length?'完成选择':'放弃'});
    const value=yield* select(ctx,s,opts,t+'（已选'+picks.length+'张）');
    if(value==='done')break;
    picks.push(remain.splice(remain.findIndex(c=>c.id===value),1)[0]);
  }
  return picks;
}
export function* one(ctx,s,pool,t,optional=false){
  const value=yield* select(ctx,s,pool.map(c=>cc(ctx,c)),t,optional);return pool.find(c=>c.id===value)||null;
}
export function* zone(ctx,s,owner,t,{judge=false,discard=false}={}){
  const p=ctx.p(owner);const visible=[...(s===owner?p.hand:[]),...p.equip,...(judge?p.judges:[])].filter(c=>!discard||ctx.canDiscard(s,owner,c));
  const opts=visible.map(c=>cc(ctx,c));
  if(s!==owner&&p.hand.length)opts.unshift({value:'hidden',label:'随机一张手牌'});
  const pick=yield* select(ctx,s,opts,t);
  if(pick==='hidden')return p.hand[randomInt(p.hand.length)];
  return visible.find(c=>c.id===pick);
}
export function* pitch(ctx,s,n,t,pool=personal(ctx.p(s))){
  const list=n>=pool.length?[...pool]:yield* cards(ctx,s,pool,n,n,t);
  for(const c of list)ctx.discard(c);
  yield* ctx.flush();
  return list;
}
export function give(ctx,to,list,by){
  if(!list.length)return;
  for(const c of list)ctx.remove(c,by);
  ctx.gain(to,...list);
}
export function* giveOne(ctx,s,to,t,pool=personal(ctx.p(s))){
  const c=yield* one(ctx,s,pool,t);
  if(c)give(ctx,to,[c]);yield* ctx.flush();return c;
}
export const owners=(ctx,id,first)=>ordered(ctx,first).filter(s=>ctx.has(s,id));
export const shown=(ctx,s,list)=>ctx.log(ctx.name(s)+'展示了'+list.map(ctx.label).join('、')+'。');
