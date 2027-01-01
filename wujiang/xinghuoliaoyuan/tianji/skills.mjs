import {damage,cardInfo,isRed,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {
  personal, everyoneElse, face, ordered, stamp, held, materials, pile, type, basic,
  canDuel, ask, select, person, cards, one, zone, pitch, give, owners, shown
} from '../first-helpers.mjs';

export function declared(ctx,s){return (ctx.p(s).turnMarks.jiaozhaoCards||[]).filter(v=>ctx.p(s).hand.some(c=>c.id===v.id));}
function declarationKey(record){return record.id+'/'+record.kind+'/'+(record.nature||'normal');}
export function asDeclared(ctx,s,record){const c=ctx.p(s).hand.find(v=>v.id===record.id);return {...c,kind:record.kind,nature:record.nature,originalKind:c.kind,originalNature:c.nature,jiaozhaoNoSelf:(ctx.p(s).marks.danxin||0)<2};}
const allowedDecls=Object.entries(cardInfo).filter(([k,v])=>['basic','trick'].includes(v.type)).map(([kind,c])=>({value:kind,label:c.name,kind}));
const declaredList=[...allowedDecls,{value:'fireSha',label:'火杀',kind:'sha',nature:'fire'},{value:'thunderSha',label:'雷杀',kind:'sha',nature:'thunder'}];
export function declareTypes(p){
  const used=p.turnMarks.jiaozhaoTypes||[];
  return (p.marks.danxin||0)<2&&used.length?[]:['basic','trick'].filter(x=>!used.includes(x));
}

export function* useDeclared(ctx,s,id){
  const list=declared(ctx,s).filter(x=>playable(ctx,s,asDeclared(ctx,s,x)));
  const key=yield* select(ctx,s,list.map(r=>({value:declarationKey(r),card:r.id,label:ctx.label(asDeclared(ctx,s,r))})),'矫诏 · 使用声明牌');
  return yield* useCard(ctx,s,asDeclared(ctx,s,list.find(x=>declarationKey(x)===key)),{cancellable:true});
}

export function* jiaozhao(ctx,s,id){
  const p=ctx.p(s),m=p.turnMarks,o=everyoneElse(ctx,s);
  const card=yield* one(ctx,s,p.hand,'矫诏 · 展示一张手牌'),nearest=Math.min(...o.map(i=>ctx.distance(s,i)));
  const who=p.marks.danxin?s:yield* person(ctx,s,o.filter(i=>ctx.distance(s,i)===nearest),'矫诏 · 选择声明者');
  ctx.voice(s,id);shown(ctx,s,[card]);
  const list=declaredList.filter(d=>declareTypes(p).includes(type(d)));
  const value=yield* select(ctx,who,list,'矫诏 · 声明一种牌名');
  const {kind,nature}=list.find(d=>d.value===value);
  const record={id:card.id,kind,nature};
  const records=m.jiaozhaoCards||=[];
  if(!records.some(r=>declarationKey(r)===declarationKey(record)))records.push(record);
  (m.jiaozhaoTypes||=[]).push(cardInfo[kind].type);
}

export function cardTargetAllowed(ctx,s,t,c){return !(c?.jiaozhaoNoSelf&&s===t);}
export function cardAllowed(ctx,s,c){const blocked=ctx.p(s).marks.funanLocked;return !blocked||materials(c).every(v=>!blocked.some(x=>x.id===v.id&&x.turnSerial===stamp(ctx)));}

export function* shuomeng(ctx,s){
  const target=yield* person(ctx,s,everyoneElse(ctx,s).filter(i=>canDuel(ctx,s,i)),'说盟 · 可选择一名角色拼点',true);if(target===null)return;
  ctx.voice(s,'说盟');const r=yield* ctx.pindian(s,target,'说盟');const actor=r.won?s:target,kind=r.won?'wuzhong':'guohe';
  if(ctx.p(actor).alive&&ctx.p(s).alive&&playable(ctx,actor,{kind,virtual:true},{target:s}))yield* useCard(ctx,actor,{kind,virtual:true},{target:s});
}
export function* jiexun(ctx,s){
  const p=ctx.p(s),t=yield* person(ctx,s,everyoneElse(ctx,s),'诫训 · 可选择一名角色',true);if(t===null)return;
  const n=ctx.alive().flatMap(i=>[...ctx.p(i).equip,...ctx.p(i).judges].map(c=>face(ctx,i,c))).filter(c=>c.suit==='diamond').length;
  ctx.voice(s,'诫训');const count=p.marks.jiexun||0;p.marks.jiexun=count+1;ctx.draw(t,n);yield* ctx.flush();
  const before=personal(ctx.p(t)).length;
  if(count&&before){
    yield* pitch(ctx,t,count,'诫训 · 弃置牌');
    if(count>=before){(p.disabledSkills||=[]).push('诫训');p.marks.funanUpgraded=true;}
  }
}
export function* chouce(ctx,s,n){
  for(let i=0;i<n&&ctx.p(s).alive;i++){
    if(!(yield* ask(ctx,s,'筹策 · 进行一次判定？')))continue;
    ctx.voice(s,'筹策');const c=yield* judge(ctx,s,'筹策');if(!c)continue;
    if(isRed(c)){const t=yield* person(ctx,s,ctx.alive(),'筹策 · 令一名角色摸牌');ctx.draw(t,t===ctx.p(s).marks.xianfu?2:1);}
    else{
      const pool=ctx.alive().filter(t=>ctx.p(t).hand.length||[...ctx.p(t).equip,...ctx.p(t).judges].some(c=>ctx.canDiscard(s,t,c)));
      const t=yield* person(ctx,s,pool,'筹策 · 弃置谁区域里的一张牌');if(t!==null){const v=yield* zone(ctx,s,t,'筹策 · 选择弃置的牌',{judge:true,discard:true});if(v)ctx.discard(v,s);}
    }
    yield* ctx.flush();
  }
}
export function* denglou(ctx,s){
  const p=ctx.p(s);if(p.hand.length||p.marks.denglou||!(yield* ask(ctx,s,'登楼 · 发动限定技，观看牌堆顶四张牌？')))return;
  p.marks.denglou=true;ctx.voice(s,'登楼');
  const list=Array.from({length:4},()=>ctx.takeTop());const pending=list.filter(basic);
  ctx.gain(s,...list.filter(c=>!basic(c)));yield* ctx.flush();
  try{
    while(p.alive&&pending.length){
      const legal=pending.filter(c=>playable(ctx,s,c,{noLimit:true}));
      if(!legal.length)break;
      const c=yield* one(ctx,s,legal,'登楼 · 选择要使用的基本牌');pending.splice(pending.indexOf(c),1);
      yield* useCard(ctx,s,c,{noLimit:true,fromPile:[c]});
    }
  }finally{for(const c of pending)ctx.discard(c);}
}
export function* tongbo(ctx,s){
  const p=ctx.p(s),books=pile(p,'shu'),own=personal(p);
  if(!books.length||!own.length||!(yield* ask(ctx,s,'通博 · 用牌替换等量的书？')))return;
  const offered=yield* cards(ctx,s,own,1,Math.min(own.length,books.length),'通博 · 放入书的牌');
  const kept=yield* cards(ctx,s,books,offered.length,offered.length,'通博 · 要获得的书');
  ctx.voice(s,'通博');give(ctx,s,kept);ctx.toPile(s,books,offered);yield* ctx.flush();
  if(new Set(books.map(c=>c.suit)).size!==4)return;
  while(books.length&&p.alive&&everyoneElse(ctx,s).length){
    const to=yield* person(ctx,s,everyoneElse(ctx,s),'通博 · 将书交给谁？');
    const list=yield* cards(ctx,s,books,1,books.length,'通博 · 选择交给该角色的书');give(ctx,to,list);yield* ctx.flush();
  }
}

export function* bizhuan(ctx,s){
  const p=ctx.p(s);
  if(pile(p,'shu').length<4&&(yield* ask(ctx,s,'辟撰 · 将牌堆顶置为一张书？'))){ctx.voice(s,'辟撰');ctx.toPile(s,'shu',[ctx.takeTop()]);yield* ctx.flush();}
}

export function* sanwen(ctx,s,d){
  const p=ctx.p(s);if(p.marks.sanwen===stamp(ctx))return;
  const gains=d.cards.filter(c=>held(p,c)),fresh=new Set(gains.map(c=>c.id)),old=p.hand.filter(c=>!fresh.has(c.id));
  const duplicates=gains.filter(c=>old.some(o=>face(ctx,s,o).kind===face(ctx,s,c).kind));
  if(!duplicates.length||!(yield* ask(ctx,s,'散文 · 展示同名牌，弃置本次获得的同名牌并摸双倍张数？')))return;
  p.marks.sanwen=stamp(ctx);ctx.voice(s,'散文');shown(ctx,s,p.hand.filter(c=>duplicates.some(v=>face(ctx,s,v).kind===face(ctx,s,c).kind)));
  for(const c of duplicates)ctx.discard(c);yield* ctx.flush();if(p.alive)ctx.draw(s,duplicates.length*2);
}
export function* funan(ctx,s,d){
  const p=ctx.p(s),t=d.other;if(t==null||t===s||!ctx.p(t).alive)return;
  const unclaimed=card=>materials(card).filter(c=>!ctx.isPlaced(c.id));
  const theirs=unclaimed(d.response),mine=unclaimed(d.card);
  if(!theirs.length||(!p.marks.funanUpgraded&&!mine.length))return;
  if(!(yield* ask(ctx,s,'复难 · 获得对方的响应牌？')))return;
  ctx.voice(s,'复难');
  if(!p.marks.funanUpgraded){
    give(ctx,t,mine);
    const block=ctx.p(t).marks.funanLocked||=[];
    for(const c of mine)block.push({id:c.id,turnSerial:stamp(ctx)});
  }
  give(ctx,s,theirs);yield* ctx.flush();
}

export function respondOptions(ctx,s,kind,opts={}){
  if(!ctx.has(s,'矫诏') || !(opts.forUse||opts.useDodge)||opts.provider)return [];
  return declared(ctx,s).filter(r=>{
    const view=asDeclared(ctx,s,r);
    if(view.jiaozhaoNoSelf&&opts.selfWine)return false;
    if(kind!==r.kind&&!(kind==='tao'&&opts.selfWine&&r.kind==='jiu'))return false;
    return ctx.cardAllowed(s,view,'use')!==false && !ctx.handBlocked(s) && (opts.target==null||ctx.cardTargetAllowed(s,opts.target,view));
  }).map(r=>({value:'skill:矫诏:'+declarationKey(r),card:r.id,label:'矫诏 · '+ctx.label(asDeclared(ctx,s,r))}));
}
export function* respondSkill(ctx,s,kind,value,opts){
  if(!respondOptions(ctx,s,kind,opts).some(o=>o.value===value))return null;
  const record=declared(ctx,s).find(r=>value==='skill:矫诏:'+declarationKey(r)),view=asDeclared(ctx,s,record);
  const physical=ctx.remove(view);
  return {...view,virtual:true,subcards:[physical]};
}

export function* jianzheng(ctx,src,d,c){
  if(c.kind==='sha'){
    for(const i of owners(ctx,'谏征',src)){
      if(i===src||d.targets.includes(i)||ctx.distance(src,i)>ctx.range(src)||!ctx.p(i).hand.length)continue;
      const pay=yield* one(ctx,i,ctx.p(i).hand,'谏征 · 将一张手牌置顶并取消所有目标',true);if(!pay)continue;
      ctx.voice(i,'谏征');ctx.remove(pay);ctx.g.deck.push(ctx.printed(pay));
      d.targets.splice(0,d.targets.length,...(isRed(c)||(!c.suit&&c.color!=='black')?[i]:[]));yield* ctx.flush();
    }
  }
}

export function* qianya(ctx,i,c){
  if(['trick','delay'].includes(type(c))&&ctx.has(i,'谦雅')&&ctx.p(i).hand.length){
    const to=yield* person(ctx,i,everyoneElse(ctx,i),'谦雅 · 可将手牌交给另一名角色',true);
    if(to!==null){const share=yield* cards(ctx,i,ctx.p(i).hand,1,ctx.p(i).hand.length,'谦雅 · 交出哪些手牌？');ctx.voice(i,'谦雅');give(ctx,to,share);yield* ctx.flush();}
  }
}

export function* guanwei(ctx,s,d,m){
  const suits=m.starSuits||[];
  if(suits.length>=2&&suits[0]&&suits.every(x=>x===suits[0])){
    for(const owner of owners(ctx,'观微',s)){
      const o=ctx.p(owner);if(o.marks.guanwei===stamp(ctx))continue;
      const paid=yield* one(ctx,owner,personal(o),'观微 · 弃一张牌令该角色摸两张并额外执行出牌阶段',true);
      if(paid){ctx.voice(owner,'观微');o.marks.guanwei=stamp(ctx);ctx.discard(paid);ctx.draw(s,2);d.extraPlayPhases=(d.extraPlayPhases||0)+1;yield* ctx.flush();}
    }
  }
}

export function* qiai(ctx,s,p){
  if(ctx.has(s,'七哀')&&!p.marks.qiai&&(yield* ask(ctx,s,'七哀 · 令所有其他角色各交给你一张牌？'))){
    p.marks.qiai=true;ctx.voice(s,'七哀');const gifts=[];
    for(const i of ordered(ctx,s))if(i!==s){const c=yield* one(ctx,i,personal(ctx.p(i)),'七哀 · 私下选择要交出的一张牌');if(c)gifts.push(c);}
    give(ctx,s,gifts);yield* ctx.flush();
  }
}

export function* defendZhuandui(ctx,t,d,src) {
  if(ctx.has(t,'专对')&&canDuel(ctx,t,src)&&(yield* ask(ctx,t,'专对 · 与杀的使用者拼点？'))){
    ctx.voice(t,'专对');if((yield* ctx.pindian(t,src,'专对')).won)d.cancelled=true;
  }
}

export function gongqing(ctx,s,d,source) {
  if(!d.cancelled&&ctx.has(s,'公清')&&source!=null){
    const range=ctx.range(source);
    if(range>3||range<3&&d.amount!==1){ctx.voice(s,'公清');d.amount=range>3?d.amount+1:1;}
  }
}

export function* danxin(ctx,s,p) {
  if(ctx.has(s,'殚心')&&(yield* ask(ctx,s,'殚心 · 摸一张牌并强化矫诏？'))){ctx.voice(s,'殚心');p.marks.danxin=Math.min(2,(p.marks.danxin||0)+1);ctx.draw(s,1);}
}

export function* xianfuDamage(ctx,s,d) {
  for(const i of owners(ctx,'先辅',s))if(ctx.p(i).marks.xianfu===s){ctx.voice(i,'先辅');yield* damage(ctx,null,i,d.amount);}
}

export function* chooseXianfu(ctx,s,p) {
  if(ctx.has(s,'先辅')){const t=yield* person(ctx,s,everyoneElse(ctx,s),'先辅 · 选择一名其他角色');if(t!==null){ctx.voice(s,'先辅');p.marks.xianfu=t;}}
}

export function clearDeclarations(event,p,d) {
  if(event==='loseCards'&&p.turnMarks.jiaozhaoCards?.length){
    const left=new Set(d.cards.filter((_,i)=>d.zones[i]==='hand').map(c=>c.id));
    p.turnMarks.jiaozhaoCards=p.turnMarks.jiaozhaoCards.filter(r=>!left.has(r.id));
  }
}

export function* attackZhuandui(ctx,s,d) {
  if(ctx.has(s,'专对')&&canDuel(ctx,s,d.target)&&(yield* ask(ctx,s,'专对 · 与杀的目标拼点？'))){ctx.voice(s,'专对');if((yield* ctx.pindian(s,d.target,'专对')).won)d.unavoidable=true;}
}

export function* xianfuRecovery(ctx,s,d) {
  for(const owner of owners(ctx,'先辅',s))if(ctx.p(owner).marks.xianfu===s){ctx.voice(owner,'先辅');yield* ctx.recover(owner,d.amount);}
}

export function* selectTianbianCard(ctx,s,d) {
  if(ctx.has(s,'天辩')&&(yield* ask(ctx,s,'天辩 · 使用牌堆顶牌进行拼点？'))){ctx.voice(s,'天辩');d.card=ctx.takeTop();}
}

export function applyTianbianRank(ctx,d) {
  for(const key of ['from','to'])if(ctx.has(d[key],'天辩')&&d[key+'Card']?.suit==='heart'){if(d[key+'Rank']!==13){ctx.voice(d[key],'天辩');d[key+'Rank']=13;}}
}
