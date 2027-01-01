import {isRed,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {
  personal, everyoneElse, face, stamp, held, inDiscard, pile, type, basic, ask,
  select, person, cards, one, pitch, give, giveOne, shown
} from '../first-helpers.mjs';

export function* quji(ctx,s,id){
  const p=ctx.p(s),m=p.turnMarks;
  const n=p.maxHp-p.hp,paid=yield* cards(ctx,s,personal(p),n,n,'去疾 · 弃置牌');
  const targets=[];while(targets.length<n){
    const to=yield* person(ctx,s,ctx.alive().filter(i=>!targets.includes(i)&&ctx.p(i).hp<ctx.p(i).maxHp),'去疾 · 选择回复体力的角色',targets.length>0);
    if(to===null)break;targets.push(to);
  }
  m.quji=true;ctx.voice(s,id);
  const black=paid.some(c=>!isRed(face(ctx,s,c)));for(const c of paid)ctx.discard(c);yield* ctx.flush();
  for(const t of targets)if(ctx.p(t).alive)yield* ctx.recover(t,1);
  if(black&&p.alive)yield* ctx.loseHp(s,1);return;
}

export function* limu(ctx,s,id){
  const p=ctx.p(s);
  const c=yield* one(ctx,s,personal(p).filter(c=>face(ctx,s,c).suit==='diamond'),'立牧 · 选择方块牌');
  ctx.voice(s,id);yield* useCard(ctx,s,{...c,kind:'lebu',originalKind:c.kind,limu:true},{target:s});
  if(p.alive)yield* ctx.recover(s,1);return;
}

export function* huanshi(ctx,s,d){
  const p=ctx.p(s);if(!personal(p).length||!(yield* ask(ctx,s,'缓释 · 令判定者观看手牌并选一张改判？')))return;
  ctx.voice(s,'缓释');const c=yield* one(ctx,d.target,personal(p),'缓释 · 选择一张牌代替判定牌');
  ctx.remove(c);ctx.discard(d.card);d.card=c;yield* ctx.flush();
}
export function* xunxun(ctx,s){
  if(!(yield* ask(ctx,s,'恂恂 · 观看牌堆顶四张并令两张留在牌堆顶？')))return;
  ctx.voice(s,'恂恂');const four=Array.from({length:4},()=>ctx.takeTop());
  const top=yield* cards(ctx,s,four,2,2,'恂恂 · 按从上到下的顺序摆放两张');
  const bottom=four.filter(c=>!top.includes(c));
  const order=yield* cards(ctx,s,bottom,bottom.length,bottom.length,'恂恂 · 从靠近牌堆顶到牌堆底排列余牌');
  ctx.g.deck.push(...top.reverse());ctx.g.deck.unshift(...order.reverse());
}
export function* bingzheng(ctx,s){
  const t=yield* person(ctx,s,ctx.alive().filter(i=>ctx.p(i).hand.length!==ctx.p(i).hp),'秉正 · 选择手牌数不等于体力值的角色',true);
  if(t===null)return;
  ctx.voice(s,'秉正');const opts=[{value:'draw',label:'令其摸一张'}];if(ctx.p(t).hand.length)opts.push({value:'discard',label:'令其弃一张手牌'});
  if((yield* select(ctx,s,opts,'秉正 · 决定效果'))==='draw')ctx.draw(t,1);else yield* pitch(ctx,t,1,'秉正 · 弃置一张手牌',ctx.p(t).hand);
  yield* ctx.flush();if(ctx.p(t).hand.length===ctx.p(t).hp){
    ctx.draw(s,1);yield* ctx.flush();if(s!==t){const c=yield* one(ctx,s,personal(ctx.p(s)),'秉正 · 可交给该角色一张牌',true);if(c)give(ctx,t,[c]);}
  }
}
export function* andong(ctx,s,d){
  if(d.cancelled||d.source==null||d.source===s||!ctx.p(d.source).alive||!(yield* ask(ctx,s,'安东 · 令伤害来源选择处理方式？')))return;
  const p=ctx.p(s),other=ctx.p(d.source);ctx.voice(s,'安东');
  const who=p.marks.andongChoice?s:d.source;delete p.marks.andongChoice;
  const opt=yield* select(ctx,who,[{value:'prevent',label:'防止此伤害，本回合红桃不计手牌上限'},{value:'hand',label:'展示手牌并交给安东角色全部红桃'}],'安东 · 选择一项');
  if(opt==='prevent'){d.cancelled=true;other.marks.andongStamp=stamp(ctx);}
  else if(!other.hand.length)p.marks.andongChoice=true;
  else{
    const hearts=other.hand.filter(c=>face(ctx,d.source,c).suit==='heart');
    yield* ctx.choose(s,'安东 · 查看'+ctx.name(d.source)+'的手牌：'+other.hand.map(ctx.label).join('、'),[{value:'ok',label:'确认'}]);give(ctx,s,hearts,d.source);yield* ctx.flush();
  }
}
export function* yingshi(ctx,s){
  const p=ctx.p(s),o=everyoneElse(ctx,s);if(!p.hand.length||!o.length)return;
  const card=yield* one(ctx,s,p.hand,'应势 · 可展示一张手牌',true);if(!card)return;
  const tgt=yield* person(ctx,s,o,'应势 · 选择将被使用杀的角色');
  ctx.voice(s,'应势');shown(ctx,s,[card]);
  const matches=ctx.g.deck.filter(c=>c.suit===face(ctx,s,card).suit&&c.rank===card.rank);if(matches.length)ctx.log('应势亮出'+matches.map(ctx.label).join('、')+'。');
  const attacker=yield* person(ctx,s,ctx.alive().filter(i=>i!==tgt),'应势 · 谁可以对其使用杀？');
  if(attacker===null)return;
  const slash=yield* respond(ctx,attacker,'sha','应势 · 是否对指定角色使用杀？',{forUse:true,target:tgt,source:s});
  if(!slash)return;
  const record={target:tgt,slash};(ctx.g.starYingshi ||= []).push(record);
  try{yield* useProvidedSlash(ctx,attacker,tgt,slash,{noLimit:true});}finally{ctx.g.starYingshi.splice(ctx.g.starYingshi.indexOf(record),1);}
  if(ctx.p(attacker).alive){if(held(p,card)&&attacker!==s)give(ctx,attacker,[card]);if(record.hit)give(ctx,attacker,matches.filter(c=>ctx.g.deck.includes(c)));yield* ctx.flush();}
}
export function* junbing(ctx,owner,t){
  const p=ctx.p(t);
  if(p.hand.length>=2)return;
  const prompt=t===owner?'郡兵 · 摸一张牌？':'郡兵 · 摸一张牌，将全部手牌交给'+ctx.name(owner)+'，再由其交还等量的牌？';
  if(!(yield* ask(ctx,t,prompt)))return;
  ctx.voice(owner,'郡兵');ctx.draw(t,1);yield* ctx.flush();
  if(t===owner||!p.alive||!ctx.p(owner).alive)return;
  const list=[...p.hand];give(ctx,owner,list);yield* ctx.flush();
  if(list.length&&p.alive&&ctx.p(owner).alive){
    const pool=personal(ctx.p(owner)),n=Math.min(pool.length,list.length);
    give(ctx,t,yield* cards(ctx,owner,pool,n,n,'郡兵 · 选择返还的牌'));yield* ctx.flush();
  }
}
export function* wangxi(ctx,s,other,n){
  if(other==null||other===s)return;
  for(let i=0;i<n&&ctx.p(s).alive&&ctx.p(other).alive;i++){
    if(!(yield* ask(ctx,s,'忘隙 · 摸两张牌并交给对方一张？')))continue;
    ctx.voice(s,'忘隙');ctx.draw(s,2);yield* ctx.flush();if(ctx.p(s).alive&&ctx.p(other).alive)yield* giveOne(ctx,s,other,'忘隙 · 交给其一张牌');
  }
}
export function* bushi(ctx,s,target,n){
  const rice=pile(ctx.p(s),'mi');
  for(let i=0;i<n&&rice.length&&ctx.p(target).alive;i++){
    const c=yield* one(ctx,target,rice,'布施 · 可获得一张米',true);if(!c)continue;
    ctx.voice(s,'布施');give(ctx,target,[c]);if(!rice.length)yield* ctx.recover(s,1);yield* ctx.flush();
  }
}
export function* midao(ctx,s,d){
  const rice=pile(ctx.p(s),'mi'),c=yield* one(ctx,s,rice,'米道 · 可打出一张米替换判定牌',true);if(!c)return;
  ctx.voice(s,'米道');ctx.remove(c);ctx.discard(d.card);d.card=c;if(!rice.length)yield* ctx.recover(s,1);yield* ctx.flush();
}

export function* xunxian(ctx,s,d){
  const p=ctx.p(s),list=(d.discardedMaterials||[]).filter(c=>inDiscard(ctx,c));
  if(ctx.has(s,'逊贤')&&p.marks.xunxian!==stamp(ctx)&&list.length){
    const to=yield* person(ctx,s,everyoneElse(ctx,s).filter(i=>ctx.p(i).hp>p.hp||ctx.p(i).hand.length>p.hand.length),'逊贤 · 将结算后的牌交给一名角色',true);
    if(to!==null){ctx.voice(s,'逊贤');p.marks.xunxian=stamp(ctx);give(ctx,to,list);yield* ctx.flush();}
  }
}
export function* mingzhe(ctx,s,n){
  if(ctx.g.turn===s||!ctx.has(s,'明哲'))return;
  for(let k=0;k<n&&ctx.p(s).alive;k++)if(yield* ask(ctx,s,'明哲 · 摸一张牌？')){ctx.voice(s,'明哲');ctx.draw(s,1);yield* ctx.flush();}
}

export function* sheyan(ctx,src,d,i,c){
  if(type(c)==='trick'&&ctx.has(i,'舍宴')){
    const pool=ctx.alive().filter(t=>d.targets.includes(t)?d.targets.length>1:ctx.canAddTarget(src,t,c,d.targets));
    const t=yield* person(ctx,i,pool,'舍宴 · 选择增加目标，或令一名现有目标不受影响',true);
    if(t!==null){ctx.voice(i,'舍宴');if(d.targets.includes(t))(d.ineffectiveTargets||=[]).push(t);else d.targets.push(t);}
  }
}

export function* tushe(ctx,src,d,p,c){
  if(d.targets.length&&type(c)!=='equip'&&ctx.has(src,'图射')&&!p.hand.some(v=>basic(face(ctx,src,v)))&&(yield* ask(ctx,src,'图射 · 按目标数摸牌？'))){
    ctx.voice(src,'图射');ctx.draw(src,d.targets.length);
  }
}

export function* startGuanchao(ctx,s,m){
  if(ctx.has(s,'观潮')){
    const dir=yield* select(ctx,s,[{value:'up',label:'点数严格递增'},{value:'down',label:'点数严格递减'}],'观潮 · 选择一种规律',true);
    if(dir){ctx.voice(s,'观潮');m.starGuanChao={dir,last:null};}
  }
}

export function* yishe(ctx,s,p){
  if(ctx.has(s,'义舍')&&!pile(p,'mi').length&&(yield* ask(ctx,s,'义舍 · 摸两张牌并将两张牌置为米？'))){
    ctx.voice(s,'义舍');ctx.draw(s,2);yield* ctx.flush();const list=yield* cards(ctx,s,personal(p),2,2,'义舍 · 置两张牌为米');ctx.toPile(s,'mi',list);yield* ctx.flush();
  }
}

export function* hongyuan(ctx,s,d){
  if(ctx.has(s,'弘援')&&!d.skip&&d.count>0){
    const candidates=everyoneElse(ctx,s),targets=[];while(targets.length<2){
      const i=yield* person(ctx,s,candidates.filter(i=>!targets.includes(i)),'弘援 · 选择一名摸牌的其他角色',true);if(i===null)break;targets.push(i);
    }
    if(targets.length){ctx.voice(s,'弘援');d.count--;for(const i of targets)ctx.draw(i,1);}
  }
}

export function checkGuanchaoTrend(ctx,s,c,m) {
  const trend=m.starGuanChao;
  if(trend){
    if(!c.rank||trend.last!==null&&(trend.dir==='up'?c.rank<=trend.last:c.rank>=trend.last))delete m.starGuanChao;
    else{if(trend.last!==null)ctx.draw(s,1);trend.last=c.rank;}
  }
}
