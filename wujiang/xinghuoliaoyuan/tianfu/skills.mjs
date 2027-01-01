import {randomInt} from 'node:crypto';
import {cardNames,damage,isRed,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {
  personal, everyoneElse, face, ordered, stamp, held, pile, type, basic, canDuel, ask,
  select, person, cards, one, zone, pitch, give, giveOne, owners, shown
} from '../first-helpers.mjs';

export function actionCount(ctx){
  if(ctx.g.mode==='identity')return ctx.alive().filter(i=>ctx.p(i).role==='反贼').length;
  const groups=new Map();for(const i of ctx.alive()){const role=ctx.p(i).role;groups.set(role,(groups.get(role)||0)+1);}
  return Math.max(1,...groups.values());
}
function randomDeck(ctx,predicate){
  const matches=ctx.g.deck.filter(predicate);if(!matches.length)return null;
  const c=matches[randomInt(matches.length)];ctx.remove(c);return c;
}

export function* qiangwu(ctx,s,id){
  const m=ctx.p(s).turnMarks;
  m.qiangwuUsed=true;ctx.voice(s,id);const c=yield* judge(ctx,s,id);if(c)m.qiangwu=c.rank;
}

export function* dingpan(ctx,s,id){
  const m=ctx.p(s).turnMarks;
  const t=yield* person(ctx,s,ctx.alive().filter(i=>ctx.p(i).equip.length),'定叛 · 选择有装备的角色');
  m.dingpan=(m.dingpan||0)+1;ctx.voice(s,id);ctx.draw(t,1);yield* ctx.flush();
  if(!ctx.p(t).alive)return;
  const opts=[{value:'reclaim',label:'收回全部装备并受一点伤害'}];
  const eligible=ctx.p(t).equip.filter(c=>ctx.canDiscard(s,t,c));if(eligible.length)opts.unshift({value:'discard',label:'令其弃置一张装备'});
  if((yield* select(ctx,t,opts,'定叛 · 选择一项'))==='discard'){
    const c=yield* one(ctx,s,eligible,'定叛 · 弃置一张装备');ctx.discard(c,s);yield* ctx.flush();
  }else{give(ctx,t,[...ctx.p(t).equip]);yield* ctx.flush();if(ctx.p(t).alive)yield* damage(ctx,s,t,1);}
}

export function* mizhao(ctx,s,id){
  const p=ctx.p(s),m=p.turnMarks,o=everyoneElse(ctx,s);
  const to=yield* person(ctx,s,o.filter(i=>o.some(j=>j!==i&&ctx.p(j).hand.length&&ctx.canPindian(i,j))),'密诏 · 交出所有手牌');
  m.mizhao=true;ctx.voice(s,id);give(ctx,to,[...p.hand]);yield* ctx.flush();
  const t=yield* person(ctx,s,o.filter(i=>canDuel(ctx,to,i)),'密诏 · 选择拼点角色');
  if(t===null)return;
  const r=yield* ctx.pindian(to,t,id),a=r.fromRank??r.fromCard.rank,b=r.toRank??r.toCard.rank;
  if(a!==b){const winner=a>b?to:t,loser=a>b?t:to;if(ctx.p(winner).alive&&ctx.p(loser).alive&&playable(ctx,winner,{kind:'sha',virtual:true},{target:loser,noLimit:true,ignoreRange:true}))yield* useCard(ctx,winner,{kind:'sha',virtual:true},{target:loser,noLimit:true,ignoreRange:true});}return;
}

export function* fumian(ctx,s){
  const p=ctx.p(s);const sel=yield* select(ctx,s,[{value:'draw',label:'下个摸牌阶段增加摸牌'},{value:'target',label:'本回合一次为红色牌增加目标'}],'福绵 · 选择效果',true);
  if(sel===null)return;ctx.voice(s,'福绵');
  const old=p.marks.fumian,boost=old&&old.turn===p.marks.starOwnTurn-1&&old.value!==sel;
  p.turnMarks.fumian={value:sel,n:boost?2:1};
  if(boost)delete p.marks.fumian;else p.marks.fumian={value:sel,turn:p.marks.starOwnTurn};
}
export function* kuangbi(ctx,s){
  const p=ctx.p(s),t=yield* person(ctx,s,everyoneElse(ctx,s).filter(i=>personal(ctx.p(i)).length),'匡弼 · 选择放牌的角色',true);
  if(t===null)return;
  const chosen=yield* cards(ctx,t,personal(ctx.p(t)),1,3,'匡弼 · 放置一至三张牌');if(!chosen.length)return;
  ctx.voice(s,'匡弼');p.turnMarks.kuangbi=t;ctx.toPile(s,'kuangbi',chosen);yield* ctx.flush();
}
export function* tianming(ctx,s){
  if(!(yield* ask(ctx,s,'天命 · 弃置两张牌并摸两张牌？')))return;
  ctx.voice(s,'天命');yield* pitch(ctx,s,2,'天命 · 弃置两张牌');if(ctx.p(s).alive)ctx.draw(s,2);yield* ctx.flush();
  const max=Math.max(...ctx.alive().map(i=>ctx.p(i).hp)),top=ctx.alive().filter(i=>ctx.p(i).hp===max);
  if(top.length===1&&top[0]!==s&&(yield* ask(ctx,top[0],'天命 · 也弃置两张牌并摸两张牌？'))){yield* pitch(ctx,top[0],2,'天命 · 弃置两张牌');if(ctx.p(top[0]).alive)ctx.draw(top[0],2);}
}
export function* shouxi(ctx,s,d){
  const p=ctx.p(s),known=p.marks.shouxi||=[],nonEquip=Object.keys(cardNames).filter(k=>!known.includes(k)&&type({kind:k})!=='equip');
  const name=yield* select(ctx,s,nonEquip.map(value=>({value,label:cardNames[value]})),'守玺 · 声明一种尚未声明过的牌',true);
  if(name===null)return;
  ctx.voice(s,'守玺');known.push(name);p.marks.shouxi=known;
  const pool=personal(ctx.p(d.source)).filter(c=>face(ctx,d.source,c).kind===name);
  const paid=yield* one(ctx,d.source,pool,'守玺 · 弃置'+cardNames[name]+'以获得对方一张牌，否则杀无效',true);
  if(!paid){d.cancelled=true;return;}
  ctx.discard(paid);yield* ctx.flush();
  const c=yield* zone(ctx,d.source,s,'守玺 · 获得一张牌');if(c)give(ctx,d.source,[c],d.source);yield* ctx.flush();
}
export function* huimin(ctx,s){
  const p=ctx.p(s),who=ctx.alive().filter(i=>ctx.p(i).hand.length<ctx.p(i).hp);
  if(!who.length||!(yield* ask(ctx,s,'惠民 · 摸'+who.length+'张并展示等量手牌？')))return;
  ctx.voice(s,'惠民');ctx.draw(s,who.length);yield* ctx.flush();
  const pool=yield* cards(ctx,s,p.hand,Math.min(who.length,p.hand.length),who.length,'惠民 · 选择公开的牌');shown(ctx,s,pool);
  const start=yield* person(ctx,s,who.filter(i=>ctx.p(i).alive),'惠民 · 谁先选牌？');if(start===null)return;
  for(const i of ordered(ctx,start).filter(i=>who.includes(i))){
    const available=pool.filter(c=>held(p,c));if(!available.length)break;
    const c=yield* one(ctx,i,available,'惠民 · 获得一张已展示的牌');if(i!==s)give(ctx,i,[c]);pool.splice(pool.indexOf(c),1);yield* ctx.flush();
  }
}

export const extraSkillTexts={'威重':'威重：锁定技，当你的体力上限变化时，你摸两张牌。'};

export function* applyFumianTargets(ctx,src,d,p,c,bonus){
  if(bonus?.value==='target'&&isRed(c)&&!['equip','delay'].includes(type(c))){
    const extra=[];
    while(extra.length<bonus.n){
      const pool=ctx.alive().filter(t=>!d.targets.includes(t)&&ctx.canAddTarget(src,t,c,d.targets));
      const t=yield* person(ctx,src,pool,'福绵 · 可额外指定一个目标',true);
      if(t===null)break;
      if(!extra.length){ctx.voice(src,'福绵');delete p.turnMarks.fumian;}
      d.targets.push(t);extra.push(t);
    }
  }
}

export function* shenxian(ctx,s){
  for(const i of owners(ctx,'甚贤')){
    const p=ctx.p(i);if(i===s||i===ctx.g.turn||p.marks.shenxian===stamp(ctx))continue;
    if(yield* ask(ctx,i,'甚贤 · 有其他角色弃置基本牌，摸一张？')){p.marks.shenxian=stamp(ctx);ctx.voice(i,'甚贤');ctx.draw(i,1);}
  }
}

export function* useKuangbi(ctx,s,c,p,m){
  if(m.kuangbi!=null&&pile(p,'kuangbi').length){
    const stuff=pile(p,'kuangbi'),matching=stuff.filter(x=>x.suit===c.suit);
    const paid=matching.length?yield* one(ctx,s,matching,'匡弼 · 移去同花色牌'):stuff[randomInt(stuff.length)];
    ctx.discard(paid);ctx.draw(s,1);if(matching.length&&ctx.p(m.kuangbi).alive)ctx.draw(m.kuangbi,1);
  }
}

export function* daiyan(ctx,s,p){
  if(ctx.has(s,'怠宴')){
    const t=yield* person(ctx,s,everyoneElse(ctx,s),'怠宴 · 令一名角色获得牌堆中的随机红桃基本牌',true);
    const same=t!==null&&p.marks.daiyan?.target===t&&p.marks.daiyan.turn===p.marks.starOwnTurn-1;
    if(t!==null){ctx.voice(s,'怠宴');p.marks.daiyan={target:t,turn:p.marks.starOwnTurn};const c=randomDeck(ctx,v=>basic(v)&&v.suit==='heart');if(c)ctx.gain(t,c);yield* ctx.flush();if(same&&ctx.p(t).alive)yield* ctx.loseHp(t,1);}
  }
}

export function* kangkai(ctx,t,src){
  for(const owner of owners(ctx,'慷忾',src)){
    if(ctx.distance(owner,t)>1||!(yield* ask(ctx,owner,'慷忾 · 摸一张牌并交给杀的目标一张牌？')))continue;
    ctx.voice(owner,'慷忾');ctx.draw(owner,1);yield* ctx.flush();if(!ctx.p(owner).alive||!ctx.p(t).alive)continue;
    if(owner===t)continue;
    const c=yield* giveOne(ctx,owner,t,'慷忾 · 交给并展示一张牌');if(c)shown(ctx,t,[c]);
    if(c&&type(c)==='equip'&&held(ctx.p(t),c)&&playable(ctx,t,c)&&(yield* ask(ctx,t,'慷忾 · 使用获得的装备牌？')))yield* useCard(ctx,t,c);
  }
}

export function* hongde(ctx,s,d){
  if(ctx.has(s,'弘德')&&d.cards?.length>=2){
    const t=yield* person(ctx,s,everyoneElse(ctx,s),'弘德 · 可令一名其他角色摸一张牌',true);if(t!==null){ctx.voice(s,'弘德');ctx.draw(t,1);}
  }
}

export function juyi(ctx,s,p) {
  if(ctx.has(s,'举义')&&!p.marks.juyi&&p.hp<p.maxHp&&p.maxHp>ctx.g.players.length){p.marks.juyi=true;ctx.voice(s,'举义');ctx.draw(s,Math.max(0,p.maxHp-p.hand.length));const extra=p.extraSkills||=[];for(const id of ['benghuai','威重'])if(!extra.includes(id))extra.push(id);}
}

export function weizhong(ctx,s,d) {
  if(ctx.has(s,'威重')&&d.before!==d.after){ctx.voice(s,'威重');ctx.draw(s,2);}
}

export function* gongao(ctx,s,p) {
  if(!p.marks.starPreviouslyDying){
    p.marks.starPreviouslyDying=true;
    for(const i of owners(ctx,'功獒',s))if(i!==s){ctx.voice(i,'功獒');ctx.p(i).maxHp++;yield* ctx.recover(i,1);}
  }
}
