import {randomInt} from 'node:crypto';
import {cardInfo} from '../../cards.mjs';

export const held=p=>[...p.hand,...p.equip];
export const others=(ctx,seat)=>ctx.alive().filter(i=>i!==seat);
export const face=(ctx,seat,c)=>ctx.cardFace(seat,c,ctx.p(seat).hand.some(h=>h.id===c.id)?'hand':'equip');
const pass={value:'pass',label:'放弃'};
export const voice=(ctx,seat,id)=>{ctx.voice(seat,id);ctx.log(ctx.name(seat)+'发动【'+id+'】。');};
export function* offer(ctx,seat,label) {
  return (yield* ctx.choose(seat,label,[{value:'yes',label:'发动'},pass]))==='yes';
}
export function* buttons(ctx,seat,text,choices,optional=false){
  if(!choices.length)return null;
  const options=choices.map(([value,label])=>({value,label}));
  if(optional)options.push(pass);
  const v=options.length===1?options[0].value:yield* ctx.choose(seat,text,options);
  return v==='pass'?null:v;
}
export function* target(ctx,seat,ids,text,optional=false){
  if(!ids.length)return null;
  const opts=ids.map(i=>({value:String(i),label:ctx.name(i),target:i}));
  if(optional)opts.push(pass);
  const v=opts.length===1?opts[0].value:yield* ctx.choose(seat,text,opts);
  return v==='pass'?null:Number(v);
}
export function* cardPick(ctx,seat,cards,text,optional=false) {
  if(!cards.length)return null;
  const opts=cards.map(c=>({value:c.id,card:c.id,label:ctx.label(c)}));
  if(optional)opts.push(pass);
  const v=opts.length===1?opts[0].value:yield* ctx.choose(seat,text,opts);
  return cards.find(c=>c.id===v)??null;
}
export function* selection(ctx,seat,pool,cap,text,min=1) {
  const picked=[];
  while(picked.length<Math.min(pool.length,cap)){
    const c=yield* cardPick(ctx,seat,pool.filter(a=>!picked.includes(a)),text,picked.length>=min);
    if(!c)break;
    picked.push(c);
  }
  return picked;
}
export function* seats(ctx,seat,ids,cap,text,min=1){
  const selected=[];
  while(selected.length<Math.min(ids.length,cap)){
    const i=yield* target(ctx,seat,ids.filter(i=>!selected.includes(i)),text,selected.length>=min);
    if(i==null)break;
    selected.push(i);
  }
  return selected;
}
export function* zoneChoice(ctx,seat,owner,reason,discard=false,discarder=seat){
  const p=ctx.p(owner);
  const visible=(owner===seat?held(p):p.equip).filter(c=>!discard||ctx.canDiscard(discarder,owner,c));
  const opts=visible.map(c=>({value:c.id,label:ctx.label(c),card:c.id}));
  if(owner!==seat && p.hand.length)opts.unshift({value:'hidden',label:'一张暗置手牌'});
  if(!opts.length)return null;
  const v=opts.length===1?opts[0].value:yield* ctx.choose(seat,reason,opts);
  return v==='hidden'?p.hand[randomInt(p.hand.length)]:visible.find(c=>c.id===v);
}
export function give(ctx,to,cards,by){
  const gone=cards.map(c=>ctx.remove(c,by)).filter(Boolean);
  ctx.gain(to,...gone);
}

export const kindsOf=c=>cardInfo[c?.kind]?.type;
export const materials=c=>c?.subcards || (c?.id?[c]:[]);
export const gainSkill=(p,id)=>{if(!p.extraSkills.includes(id))p.extraSkills.push(id);};
export const deactivate=(p,id)=>{if(!p.disabledSkills.includes(id))p.disabledSkills.push(id);};

export function* extraTargets(ctx,seat,d,ids,max,label){
  if(max<=0)return;
  const legal=ids.filter(i=>ctx.canAddTarget(seat,i,d.card,d.targets));
  const extra=yield* seats(ctx,seat,legal,max,label+' · 可追加目标',0);
  if(extra.length){voice(ctx,seat,label);d.targets.push(...extra);}
}
