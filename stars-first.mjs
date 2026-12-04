import {randomInt} from 'node:crypto';
import {cardInfo,cardNames,damage,isRed,judge,playable,respond,useCard,useProvidedSlash} from './cards.mjs';

const pass={value:'pass',label:'放弃'}, yes={value:'yes',label:'发动'};
const personal=p=>[...p.hand,...p.equip];
const everyoneElse=(ctx,seat)=>ctx.alive().filter(i=>i!==seat);
const face=(ctx,seat,c)=>ctx.cardFace(seat,c,ctx.p(seat).hand.some(v=>v.id===c.id)?'hand':'equip');
const ordered=(ctx,seat)=>ctx.order(seat??ctx.g.turn??0);
const stamp=ctx=>ctx.g.turnSerial??ctx.g.round+'/'+ctx.g.turn;
const held=(p,c)=>p.hand.some(v=>v.id===c.id);
const inDiscard=(ctx,c)=>ctx.g.discard.some(v=>v.id===c.id);
const materials=c=>c?.subcards|| (c?.id?[c]:[]);
const pile=(p,k)=>p.piles?.[k]||[];
const type=c=>cardInfo[c?.kind]?.type;
const basic=c=>type(c)==='basic';
const canDuel=(ctx,a,b)=>a!==b&&ctx.canPindian(a,b)&&ctx.p(a).hand.length&&ctx.p(b).hand.length;
const cc=(ctx,c)=>({value:c.id,card:c.id,label:ctx.label(c)});
const sc=(ctx,i)=>({value:String(i),target:i,label:ctx.name(i)});
function* ask(ctx,s,t){return (yield* ctx.choose(s,t,[yes,pass]))==='yes';}
function* select(ctx,s,options,t,optional=false){
  if(!options.length)return null;
  if(options.length===1&&!optional)return options[0].value;
  const val=yield* ctx.choose(s,t,[...options,...(optional?[pass]:[])]);
  return val==='pass'?null:val;
}
function* person(ctx,s,candidates,t,optional=false){
  const value=yield* select(ctx,s,candidates.map(i=>sc(ctx,i)),t,optional);
  return value===null?null:Number(value);
}
function* cards(ctx,s,pool,min,max,t){
  const picks=[],remain=[...pool];max=Math.min(max,pool.length);
  while(picks.length<max){
    const opts=remain.map(c=>cc(ctx,c));if(picks.length>=min)opts.push({value:'done',label:picks.length?'完成选择':'放弃'});
    const value=yield* select(ctx,s,opts,t+'（已选'+picks.length+'张）');
    if(value==='done')break;
    picks.push(remain.splice(remain.findIndex(c=>c.id===value),1)[0]);
  }
  return picks;
}
function* one(ctx,s,pool,t,optional=false){
  const value=yield* select(ctx,s,pool.map(c=>cc(ctx,c)),t,optional);return pool.find(c=>c.id===value)||null;
}
function* zone(ctx,s,owner,t,{judge=false,discard=false}={}){
  const p=ctx.p(owner);const visible=[...(s===owner?p.hand:[]),...p.equip,...(judge?p.judges:[])].filter(c=>!discard||ctx.canDiscard(s,owner,c));
  const opts=visible.map(c=>cc(ctx,c));
  if(s!==owner&&p.hand.length)opts.unshift({value:'hidden',label:'随机一张手牌'});
  const pick=yield* select(ctx,s,opts,t);
  if(pick==='hidden')return p.hand[randomInt(p.hand.length)];
  return visible.find(c=>c.id===pick);
}
function* pitch(ctx,s,n,t,pool=personal(ctx.p(s))){
  const list=n>=pool.length?[...pool]:yield* cards(ctx,s,pool,n,n,t);
  for(const c of list)ctx.discard(c);
  yield* ctx.flush();
  return list;
}
function give(ctx,to,list,by){
  if(!list.length)return;
  for(const c of list)ctx.remove(c,by);
  ctx.gain(to,...list);
}
function* giveOne(ctx,s,to,t,pool=personal(ctx.p(s))){
  const c=yield* one(ctx,s,pool,t);
  if(c)give(ctx,to,[c]);yield* ctx.flush();return c;
}
const owners=(ctx,id,first)=>ordered(ctx,first).filter(s=>ctx.has(s,id));
const shown=(ctx,s,list)=>ctx.log(ctx.name(s)+'展示了'+list.map(ctx.label).join('、')+'。');
function actionCount(ctx){
  if(ctx.g.mode==='identity')return ctx.alive().filter(i=>ctx.p(i).role==='反贼').length;
  const groups=new Map();for(const i of ctx.alive()){const role=ctx.p(i).role;groups.set(role,(groups.get(role)||0)+1);}
  return Math.max(1,...groups.values());
}
function randomDeck(ctx,predicate){
  const matches=ctx.g.deck.filter(predicate);if(!matches.length)return null;
  const c=matches[randomInt(matches.length)];ctx.remove(c);return c;
}
function label(id){return {starJiaozhaoUse:'矫诏 · 使用已声明的牌'}[id]||id;}
function declared(ctx,s){return (ctx.p(s).turnMarks.jiaozhaoCards||[]).filter(v=>ctx.p(s).hand.some(c=>c.id===v.id));}
function declarationKey(record){return record.id+'/'+record.kind+'/'+(record.nature||'normal');}
function asDeclared(ctx,s,record){const c=ctx.p(s).hand.find(v=>v.id===record.id);return {...c,kind:record.kind,nature:record.nature,originalKind:c.kind,originalNature:c.nature,jiaozhaoNoSelf:(ctx.p(s).marks.danxin||0)<2};}
const allowedDecls=Object.entries(cardInfo).filter(([k,v])=>['basic','trick'].includes(v.type)).map(([kind,c])=>({value:kind,label:c.name,kind}));
const declaredList=[...allowedDecls,{value:'fireSha',label:'火杀',kind:'sha',nature:'fire'},{value:'thunderSha',label:'雷杀',kind:'sha',nature:'thunder'}];
function declareTypes(p){
  const used=p.turnMarks.jiaozhaoTypes||[];
  return (p.marks.danxin||0)<2&&used.length?[]:['basic','trick'].filter(x=>!used.includes(x));
}
function actionable(ctx,s,id){
  const p=ctx.p(s),m=p.turnMarks,o=everyoneElse(ctx,s);
  switch(id){
    case '枪舞':return !m.qiangwuUsed;
    case '定叛':return (m.dingpan||0)<actionCount(ctx)&&ctx.alive().some(i=>ctx.p(i).equip.length);
    case '密诏':return !m.mizhao&&p.hand.length&&o.some(i=>o.some(j=>j!==i&&ctx.p(j).hand.length&&ctx.canPindian(i,j)));
    case '去疾':return !m.quji&&p.hp<p.maxHp&&personal(p).length>=p.maxHp-p.hp;
    case '立牧':return !p.judges.some(c=>c.kind==='lebu')&&ctx.canReceiveDelay(s)&&personal(p).some(c=>face(ctx,s,c).suit==='diamond');
    case '矫诏':return p.hand.length&&o.length&&declareTypes(p).length;
    default:return false;
  }
}
export function activeSkills(ctx,s){
  if(!ctx.g.inPlay||ctx.g.turn!==s||!ctx.p(s).alive)return [];
  const ids=['枪舞','定叛','密诏','去疾','立牧','矫诏'].filter(id=>ctx.has(s,id)&&actionable(ctx,s,id));
  if(ctx.has(s,'矫诏')&&declared(ctx,s).some(x=>playable(ctx,s,asDeclared(ctx,s,x))))ids.push('starJiaozhaoUse');
  return ids.map(id=>({value:'skill:'+id,label:label(id)}));
}
export function* useSkill(ctx,s,id){
  const p=ctx.p(s),m=p.turnMarks,o=everyoneElse(ctx,s);
  if(!activeSkills(ctx,s).some(x=>x.value==='skill:'+id))throw new Error('当前不能发动此技能。');
  if(id==='starJiaozhaoUse'){
    const list=declared(ctx,s).filter(x=>playable(ctx,s,asDeclared(ctx,s,x)));
    const key=yield* select(ctx,s,list.map(r=>({value:declarationKey(r),label:ctx.label(asDeclared(ctx,s,r))})),'矫诏 · 使用声明牌');
    return yield* useCard(ctx,s,asDeclared(ctx,s,list.find(x=>declarationKey(x)===key)));
  }
  if(id==='枪舞'){m.qiangwuUsed=true;ctx.voice(s,id);const c=yield* judge(ctx,s,id);if(c)m.qiangwu=c.rank;return;}
  if(id==='定叛'){
    const t=yield* person(ctx,s,ctx.alive().filter(i=>ctx.p(i).equip.length),'定叛 · 选择有装备的角色');
    m.dingpan=(m.dingpan||0)+1;ctx.voice(s,id);ctx.draw(t,1);yield* ctx.flush();
    if(!ctx.p(t).alive)return;
    const opts=[{value:'reclaim',label:'收回全部装备并受一点伤害'}];
    const eligible=ctx.p(t).equip.filter(c=>ctx.canDiscard(s,t,c));if(eligible.length)opts.unshift({value:'discard',label:'令其弃置一张装备'});
    if((yield* select(ctx,t,opts,'定叛 · 选择一项'))==='discard'){
      const c=yield* one(ctx,s,eligible,'定叛 · 弃置一张装备');ctx.discard(c,s);yield* ctx.flush();
    }else{give(ctx,t,[...ctx.p(t).equip]);yield* ctx.flush();if(ctx.p(t).alive)yield* damage(ctx,s,t,1);}
    return;
  }
  if(id==='密诏'){
    const to=yield* person(ctx,s,o.filter(i=>o.some(j=>j!==i&&ctx.p(j).hand.length&&ctx.canPindian(i,j))),'密诏 · 交出所有手牌');
    m.mizhao=true;ctx.voice(s,id);give(ctx,to,[...p.hand]);yield* ctx.flush();
    const t=yield* person(ctx,s,o.filter(i=>canDuel(ctx,to,i)),'密诏 · 选择拼点角色');
    if(t===null)return;
    const r=yield* ctx.pindian(to,t,id),a=r.fromRank??r.fromCard.rank,b=r.toRank??r.toCard.rank;
    if(a!==b){const winner=a>b?to:t,loser=a>b?t:to;if(ctx.p(winner).alive&&ctx.p(loser).alive&&playable(ctx,winner,{kind:'sha',virtual:true},{target:loser,noLimit:true,ignoreRange:true}))yield* useCard(ctx,winner,{kind:'sha',virtual:true},{target:loser,noLimit:true,ignoreRange:true});}return;
  }
  if(id==='去疾'){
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
  if(id==='立牧'){
    const c=yield* one(ctx,s,personal(p).filter(c=>face(ctx,s,c).suit==='diamond'),'立牧 · 选择方块牌');
    ctx.voice(s,id);yield* useCard(ctx,s,{...c,kind:'lebu',originalKind:c.kind,limu:true},{target:s});
    if(p.alive)yield* ctx.recover(s,1);return;
  }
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
export function ignoresCardDistance(ctx,s,t,c){
  const p=ctx.p(s);return (c?.kind==='sha'&&p.turnMarks.qiangwu&&c.rank<p.turnMarks.qiangwu)||
    (ctx.has(s,'立牧')&&p.judges.length&&s!==t&&t!=null&&ctx.distance(s,t)<=ctx.range(s));
}
export function ignoresCardLimit(ctx,s,t,c){
  const p=ctx.p(s);return (c?.kind==='sha'&&p.turnMarks.qiangwu&&c.rank>p.turnMarks.qiangwu)||
    (ctx.has(s,'立牧')&&p.judges.length&&s!==t&&t!=null&&ctx.distance(s,t)<=ctx.range(s));
}
export function cardTargetAllowed(ctx,s,t,c){return !(c?.jiaozhaoNoSelf&&s===t);}
export function cardAllowed(ctx,s,c){const blocked=ctx.p(s).marks.funanLocked;return !blocked||materials(c).every(v=>!blocked.some(x=>x.id===v.id&&x.turnSerial===stamp(ctx)));}
function* fumian(ctx,s){
  const p=ctx.p(s);const sel=yield* select(ctx,s,[{value:'draw',label:'下个摸牌阶段增加摸牌'},{value:'target',label:'本回合一次为红色牌增加目标'}],'福绵 · 选择效果',true);
  if(sel===null)return;ctx.voice(s,'福绵');
  const old=p.marks.fumian,boost=old&&old.turn===p.marks.starOwnTurn-1&&old.value!==sel;
  p.turnMarks.fumian={value:sel,n:boost?2:1};
  if(boost)delete p.marks.fumian;else p.marks.fumian={value:sel,turn:p.marks.starOwnTurn};
}
function* kuangbi(ctx,s){
  const p=ctx.p(s),t=yield* person(ctx,s,everyoneElse(ctx,s).filter(i=>personal(ctx.p(i)).length),'匡弼 · 选择放牌的角色',true);
  if(t===null)return;
  const chosen=yield* cards(ctx,t,personal(ctx.p(t)),1,3,'匡弼 · 放置一至三张牌');if(!chosen.length)return;
  ctx.voice(s,'匡弼');p.turnMarks.kuangbi=t;ctx.toPile(s,'kuangbi',chosen);yield* ctx.flush();
}
function* tianming(ctx,s){
  if(!(yield* ask(ctx,s,'天命 · 弃置两张牌并摸两张牌？')))return;
  ctx.voice(s,'天命');yield* pitch(ctx,s,2,'天命 · 弃置两张牌');if(ctx.p(s).alive)ctx.draw(s,2);yield* ctx.flush();
  const max=Math.max(...ctx.alive().map(i=>ctx.p(i).hp)),top=ctx.alive().filter(i=>ctx.p(i).hp===max);
  if(top.length===1&&top[0]!==s&&(yield* ask(ctx,top[0],'天命 · 也弃置两张牌并摸两张牌？'))){yield* pitch(ctx,top[0],2,'天命 · 弃置两张牌');if(ctx.p(top[0]).alive)ctx.draw(top[0],2);}
}
function* shouxi(ctx,s,d){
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
function* huimin(ctx,s){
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
function* huanshi(ctx,s,d){
  const p=ctx.p(s);if(!personal(p).length||!(yield* ask(ctx,s,'缓释 · 令判定者观看手牌并选一张改判？')))return;
  ctx.voice(s,'缓释');const c=yield* one(ctx,d.target,personal(p),'缓释 · 选择一张牌代替判定牌');
  ctx.remove(c);ctx.discard(d.card);d.card=c;yield* ctx.flush();
}
function* xunxun(ctx,s){
  if(!(yield* ask(ctx,s,'恂恂 · 观看牌堆顶四张并令两张留在牌堆顶？')))return;
  ctx.voice(s,'恂恂');const four=Array.from({length:4},()=>ctx.takeTop());
  const top=yield* cards(ctx,s,four,2,2,'恂恂 · 按从上到下的顺序摆放两张');
  const bottom=four.filter(c=>!top.includes(c));
  const order=yield* cards(ctx,s,bottom,bottom.length,bottom.length,'恂恂 · 从靠近牌堆顶到牌堆底排列余牌');
  ctx.g.deck.push(...top.reverse());ctx.g.deck.unshift(...order.reverse());
}
function* bingzheng(ctx,s){
  const t=yield* person(ctx,s,ctx.alive().filter(i=>ctx.p(i).hand.length!==ctx.p(i).hp),'秉正 · 选择手牌数不等于体力值的角色',true);
  if(t===null)return;
  ctx.voice(s,'秉正');const opts=[{value:'draw',label:'令其摸一张'}];if(ctx.p(t).hand.length)opts.push({value:'discard',label:'令其弃一张手牌'});
  if((yield* select(ctx,s,opts,'秉正 · 决定效果'))==='draw')ctx.draw(t,1);else yield* pitch(ctx,t,1,'秉正 · 弃置一张手牌',ctx.p(t).hand);
  yield* ctx.flush();if(ctx.p(t).hand.length===ctx.p(t).hp){
    ctx.draw(s,1);yield* ctx.flush();if(s!==t){const c=yield* one(ctx,s,personal(ctx.p(s)),'秉正 · 可交给该角色一张牌',true);if(c)give(ctx,t,[c]);}
  }
}
function* andong(ctx,s,d){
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
function* yingshi(ctx,s){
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
function* junbing(ctx,owner,t){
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
function* wangxi(ctx,s,other,n){
  if(other==null||other===s)return;
  for(let i=0;i<n&&ctx.p(s).alive&&ctx.p(other).alive;i++){
    if(!(yield* ask(ctx,s,'忘隙 · 摸两张牌并交给对方一张？')))continue;
    ctx.voice(s,'忘隙');ctx.draw(s,2);yield* ctx.flush();if(ctx.p(s).alive&&ctx.p(other).alive)yield* giveOne(ctx,s,other,'忘隙 · 交给其一张牌');
  }
}
function* bushi(ctx,s,target,n){
  const rice=pile(ctx.p(s),'mi');
  for(let i=0;i<n&&rice.length&&ctx.p(target).alive;i++){
    const c=yield* one(ctx,target,rice,'布施 · 可获得一张米',true);if(!c)continue;
    ctx.voice(s,'布施');give(ctx,target,[c]);if(!rice.length)yield* ctx.recover(s,1);yield* ctx.flush();
  }
}
function* midao(ctx,s,d){
  const rice=pile(ctx.p(s),'mi'),c=yield* one(ctx,s,rice,'米道 · 可打出一张米替换判定牌',true);if(!c)return;
  ctx.voice(s,'米道');ctx.remove(c);ctx.discard(d.card);d.card=c;if(!rice.length)yield* ctx.recover(s,1);yield* ctx.flush();
}
function* shuomeng(ctx,s){
  const target=yield* person(ctx,s,everyoneElse(ctx,s).filter(i=>canDuel(ctx,s,i)),'说盟 · 可选择一名角色拼点',true);if(target===null)return;
  ctx.voice(s,'说盟');const r=yield* ctx.pindian(s,target,'说盟');const actor=r.won?s:target,kind=r.won?'wuzhong':'guohe';
  if(ctx.p(actor).alive&&ctx.p(s).alive&&playable(ctx,actor,{kind,virtual:true},{target:s}))yield* useCard(ctx,actor,{kind,virtual:true},{target:s});
}
function* jiexun(ctx,s){
  const p=ctx.p(s),t=yield* person(ctx,s,everyoneElse(ctx,s),'诫训 · 可选择一名角色',true);if(t===null)return;
  const n=ctx.alive().flatMap(i=>[...ctx.p(i).equip,...ctx.p(i).judges].map(c=>face(ctx,i,c))).filter(c=>c.suit==='diamond').length;
  ctx.voice(s,'诫训');const count=p.marks.jiexun||0;p.marks.jiexun=count+1;ctx.draw(t,n);yield* ctx.flush();
  const before=personal(ctx.p(t)).length;
  if(count&&before){
    yield* pitch(ctx,t,count,'诫训 · 弃置牌');
    if(count>=before){(p.disabledSkills||=[]).push('诫训');p.marks.funanUpgraded=true;}
  }
}
function* chouce(ctx,s,n){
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
function* denglou(ctx,s){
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
function* tongbo(ctx,s){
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
function* tongbanTargets(ctx,src,d){
  const p=ctx.p(src),c=d.card,bonus=p.turnMarks.fumian;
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
  if(c.kind==='sha'){
    for(const i of owners(ctx,'谏征',src)){
      if(i===src||d.targets.includes(i)||ctx.distance(src,i)>ctx.range(src)||!ctx.p(i).hand.length)continue;
      const pay=yield* one(ctx,i,ctx.p(i).hand,'谏征 · 将一张手牌置顶并取消所有目标',true);if(!pay)continue;
      ctx.voice(i,'谏征');ctx.remove(pay);ctx.g.deck.push(ctx.printed(pay));
      d.targets.splice(0,d.targets.length,...(isRed(c)||(!c.suit&&c.color!=='black')?[i]:[]));yield* ctx.flush();
    }
  }
  for(const i of ordered(ctx,src)){
    if(!d.targets.includes(i)||!ctx.p(i).alive)continue;
    if(type(c)==='trick'&&ctx.has(i,'舍宴')){
      const pool=ctx.alive().filter(t=>d.targets.includes(t)?d.targets.length>1:ctx.canAddTarget(src,t,c,d.targets));
      const t=yield* person(ctx,i,pool,'舍宴 · 选择增加目标，或令一名现有目标不受影响',true);
      if(t!==null){ctx.voice(i,'舍宴');if(d.targets.includes(t))(d.ineffectiveTargets||=[]).push(t);else d.targets.push(t);}
    }
    if(['trick','delay'].includes(type(c))&&ctx.has(i,'谦雅')&&ctx.p(i).hand.length){
      const to=yield* person(ctx,i,everyoneElse(ctx,i),'谦雅 · 可将手牌交给另一名角色',true);
      if(to!==null){const share=yield* cards(ctx,i,ctx.p(i).hand,1,ctx.p(i).hand.length,'谦雅 · 交出哪些手牌？');ctx.voice(i,'谦雅');give(ctx,to,share);yield* ctx.flush();}
    }
    if(i!==src&&c.suit==='spade'&&ctx.has(i,'辟撰'))yield* bizhuan(ctx,i);
  }
  if(d.targets.length&&c.suit==='spade'&&ctx.has(src,'辟撰'))yield* bizhuan(ctx,src);
  if(d.targets.length&&type(c)!=='equip'&&ctx.has(src,'图射')&&!p.hand.some(v=>basic(face(ctx,src,v)))&&(yield* ask(ctx,src,'图射 · 按目标数摸牌？'))){
    ctx.voice(src,'图射');ctx.draw(src,d.targets.length);
  }
}
function* bizhuan(ctx,s){
  const p=ctx.p(s);
  if(pile(p,'shu').length<4&&(yield* ask(ctx,s,'辟撰 · 将牌堆顶置为一张书？'))){ctx.voice(s,'辟撰');ctx.toPile(s,'shu',[ctx.takeTop()]);yield* ctx.flush();}
}
function* finished(ctx,s,d){
  const p=ctx.p(s),list=(d.discardedMaterials||[]).filter(c=>inDiscard(ctx,c));
  if(ctx.has(s,'逊贤')&&p.marks.xunxian!==stamp(ctx)&&list.length){
    const to=yield* person(ctx,s,everyoneElse(ctx,s).filter(i=>ctx.p(i).hp>p.hp||ctx.p(i).hand.length>p.hand.length),'逊贤 · 将结算后的牌交给一名角色',true);
    if(to!==null){ctx.voice(s,'逊贤');p.marks.xunxian=stamp(ctx);give(ctx,to,list);yield* ctx.flush();}
  }
}
function* mingzhe(ctx,s,n){
  if(ctx.g.turn===s||!ctx.has(s,'明哲'))return;
  for(let k=0;k<n&&ctx.p(s).alive;k++)if(yield* ask(ctx,s,'明哲 · 摸一张牌？')){ctx.voice(s,'明哲');ctx.draw(s,1);yield* ctx.flush();}
}
function* discardSkills(ctx,s,d){
  const list=d.cards||[];if(!list.length)return;
  yield* mingzhe(ctx,s,list.filter(c=>isRed(c)).length);
  if(!list.some(basic))return;
  for(const i of owners(ctx,'甚贤')){
    const p=ctx.p(i);if(i===s||i===ctx.g.turn||p.marks.shenxian===stamp(ctx))continue;
    if(yield* ask(ctx,i,'甚贤 · 有其他角色弃置基本牌，摸一张？')){p.marks.shenxian=stamp(ctx);ctx.voice(i,'甚贤');ctx.draw(i,1);}
  }
}
function* sanwen(ctx,s,d){
  const p=ctx.p(s);if(p.marks.sanwen===stamp(ctx))return;
  const gains=d.cards.filter(c=>held(p,c)),fresh=new Set(gains.map(c=>c.id)),old=p.hand.filter(c=>!fresh.has(c.id));
  const duplicates=gains.filter(c=>old.some(o=>face(ctx,s,o).kind===face(ctx,s,c).kind));
  if(!duplicates.length||!(yield* ask(ctx,s,'散文 · 展示同名牌，弃置本次获得的同名牌并摸双倍张数？')))return;
  p.marks.sanwen=stamp(ctx);ctx.voice(s,'散文');shown(ctx,s,p.hand.filter(c=>duplicates.some(v=>face(ctx,s,v).kind===face(ctx,s,c).kind)));
  for(const c of duplicates)ctx.discard(c);yield* ctx.flush();if(p.alive)ctx.draw(s,duplicates.length*2);
}
function* funan(ctx,s,d){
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
function* onPlayStart(ctx,s){
  const p=ctx.p(s),m=p.turnMarks;
  for(const id of ['qiangwuUsed','dingpan','mizhao','quji','jiaozhaoTypes','starGuanChao'])delete m[id];
  if(ctx.has(s,'匡弼'))yield* kuangbi(ctx,s);
  if(ctx.has(s,'应势'))yield* yingshi(ctx,s);
  if(ctx.has(s,'观潮')){
    const dir=yield* select(ctx,s,[{value:'up',label:'点数严格递增'},{value:'down',label:'点数严格递减'}],'观潮 · 选择一种规律',true);
    if(dir){ctx.voice(s,'观潮');m.starGuanChao={dir,last:null};}
  }
}
function* onUsed(ctx,s,c){
  const p=ctx.p(s),m=p.turnMarks;
  if(ctx.g.turn===s)(m.starSuits||=[]).push(c.suit||null);
  if(ctx.g.turn===s&&ctx.g.inPlay){
    const trend=m.starGuanChao;
    if(trend){
      if(!c.rank||trend.last!==null&&(trend.dir==='up'?c.rank<=trend.last:c.rank>=trend.last))delete m.starGuanChao;
      else{if(trend.last!==null)ctx.draw(s,1);trend.last=c.rank;}
    }
    if(m.kuangbi!=null&&pile(p,'kuangbi').length){
      const stuff=pile(p,'kuangbi'),matching=stuff.filter(x=>x.suit===c.suit);
      const paid=matching.length?yield* one(ctx,s,matching,'匡弼 · 移去同花色牌'):stuff[randomInt(stuff.length)];
      ctx.discard(paid);ctx.draw(s,1);if(matching.length&&ctx.p(m.kuangbi).alive)ctx.draw(m.kuangbi,1);
    }
  }
}
function* onPlayEnd(ctx,s,d){
  const p=ctx.p(s),m=p.turnMarks;
  for(const c of [...pile(p,'kuangbi')])ctx.discard(c);delete m.kuangbi;
  if(ctx.has(s,'秉正'))yield* bingzheng(ctx,s);
  if(ctx.has(s,'说盟'))yield* shuomeng(ctx,s);
  const suits=m.starSuits||[];
  if(suits.length>=2&&suits[0]&&suits.every(x=>x===suits[0])){
    for(const owner of owners(ctx,'观微',s)){
      const o=ctx.p(owner);if(o.marks.guanwei===stamp(ctx))continue;
      const paid=yield* one(ctx,owner,personal(o),'观微 · 弃一张牌令该角色摸两张并额外执行出牌阶段',true);
      if(paid){ctx.voice(owner,'观微');o.marks.guanwei=stamp(ctx);ctx.discard(paid);ctx.draw(s,2);d.extraPlayPhases=(d.extraPlayPhases||0)+1;yield* ctx.flush();}
    }
  }
}
function* onEnd(ctx,s){
  const p=ctx.p(s);
  if(ctx.has(s,'怠宴')){
    const t=yield* person(ctx,s,everyoneElse(ctx,s),'怠宴 · 令一名角色获得牌堆中的随机红桃基本牌',true);
    const same=t!==null&&p.marks.daiyan?.target===t&&p.marks.daiyan.turn===p.marks.starOwnTurn-1;
    if(t!==null){ctx.voice(s,'怠宴');p.marks.daiyan={target:t,turn:p.marks.starOwnTurn};const c=randomDeck(ctx,v=>basic(v)&&v.suit==='heart');if(c)ctx.gain(t,c);yield* ctx.flush();if(same&&ctx.p(t).alive)yield* ctx.loseHp(t,1);}
  }
  if(ctx.has(s,'惠民'))yield* huimin(ctx,s);
  if(ctx.has(s,'义舍')&&!pile(p,'mi').length&&(yield* ask(ctx,s,'义舍 · 摸两张牌并将两张牌置为米？'))){
    ctx.voice(s,'义舍');ctx.draw(s,2);yield* ctx.flush();const list=yield* cards(ctx,s,personal(p),2,2,'义舍 · 置两张牌为米');ctx.toPile(s,'mi',list);yield* ctx.flush();
  }
  if(ctx.has(s,'诫训'))yield* jiexun(ctx,s);
  if(ctx.has(s,'登楼'))yield* denglou(ctx,s);
  for(const owner of owners(ctx,'郡兵',s))yield* junbing(ctx,owner,s);
}
function* slashed(ctx,t,d){
  const src=d.source;
  if(d.cancelled)return;
  if(ctx.has(t,'专对')&&canDuel(ctx,t,src)&&(yield* ask(ctx,t,'专对 · 与杀的使用者拼点？'))){
    ctx.voice(t,'专对');if((yield* ctx.pindian(t,src,'专对')).won)d.cancelled=true;
  }
  if(d.cancelled)return;
  if(ctx.has(t,'天命'))yield* tianming(ctx,t);
  if(ctx.has(t,'守玺')&&src!==t)yield* shouxi(ctx,t,d);
  for(const owner of owners(ctx,'慷忾',src)){
    if(ctx.distance(owner,t)>1||!(yield* ask(ctx,owner,'慷忾 · 摸一张牌并交给杀的目标一张牌？')))continue;
    ctx.voice(owner,'慷忾');ctx.draw(owner,1);yield* ctx.flush();if(!ctx.p(owner).alive||!ctx.p(t).alive)continue;
    if(owner===t)continue;
    const c=yield* giveOne(ctx,owner,t,'慷忾 · 交给并展示一张牌');if(c)shown(ctx,t,[c]);
    if(c&&type(c)==='equip'&&held(ctx.p(t),c)&&playable(ctx,t,c)&&(yield* ask(ctx,t,'慷忾 · 使用获得的装备牌？')))yield* useCard(ctx,t,c);
  }
}
function* damageHooks(ctx,event,s,d){
  const p=ctx.p(s),source=d.source;
  if(event==='beforeDamage'){
    if(ctx.has(s,'安东'))yield* andong(ctx,s,d);
    if(!d.cancelled&&ctx.has(s,'公清')&&source!=null){
      const range=ctx.range(source);
      if(range>3||range<3&&d.amount!==1){ctx.voice(s,'公清');d.amount=range>3?d.amount+1:1;}
    }
    return;
  }
  if(event==='afterDamage'){
    if(ctx.has(s,'殚心')&&(yield* ask(ctx,s,'殚心 · 摸一张牌并强化矫诏？'))){ctx.voice(s,'殚心');p.marks.danxin=Math.min(2,(p.marks.danxin||0)+1);ctx.draw(s,1);}
    if(ctx.has(s,'忘隙'))yield* wangxi(ctx,s,source,d.amount);
    if(ctx.has(s,'布施'))yield* bushi(ctx,s,s,d.amount);
    if(ctx.has(s,'筹策'))yield* chouce(ctx,s,d.amount);
    for(const i of owners(ctx,'先辅',s))if(ctx.p(i).marks.xianfu===s){ctx.voice(i,'先辅');yield* damage(ctx,null,i,d.amount);}
  }else{
    if(ctx.has(s,'忘隙'))yield* wangxi(ctx,s,d.target,d.amount);
    if(ctx.has(s,'布施'))yield* bushi(ctx,s,d.target,d.amount);
  }
}
export function* heroHook(ctx,event,s,d={}){
  const p=ctx.p(s);if(!p)return;
  if(event==='turnBeginning'){p.marks.starOwnTurn=(p.marks.starOwnTurn||0)+1;return;}
  if(!p.alive)return;
  const has=id=>ctx.has(s,id);
  switch(event){
    case 'gameStart':if(has('先辅')){const t=yield* person(ctx,s,everyoneElse(ctx,s),'先辅 · 选择一名其他角色');if(t!==null){ctx.voice(s,'先辅');p.marks.xianfu=t;}}break;
    case 'preparePhase':
      if(has('福绵'))yield* fumian(ctx,s);
      if(has('举义')&&!p.marks.juyi&&p.hp<p.maxHp&&p.maxHp>ctx.g.players.length){p.marks.juyi=true;ctx.voice(s,'举义');ctx.draw(s,Math.max(0,p.maxHp-p.hand.length));const extra=p.extraSkills||=[];for(const id of ['benghuai','威重'])if(!extra.includes(id))extra.push(id);}
      break;
    case 'playPhase':yield* onPlayStart(ctx,s);break;
    case 'afterPlayPhase':yield* onPlayEnd(ctx,s,d);break;
    case 'drawPhase':{
      if(p.turnMarks.fumian?.value==='draw'){d.count+=p.turnMarks.fumian.n;delete p.turnMarks.fumian;}
      if(has('恂恂'))yield* xunxun(ctx,s);
      if(has('弘援')&&!d.skip&&d.count>0){
        const candidates=everyoneElse(ctx,s),targets=[];while(targets.length<2){
          const i=yield* person(ctx,s,candidates.filter(i=>!targets.includes(i)),'弘援 · 选择一名摸牌的其他角色',true);if(i===null)break;targets.push(i);
        }
        if(targets.length){ctx.voice(s,'弘援');d.count--;for(const i of targets)ctx.draw(i,1);}
      }
      break;
    }
    case 'afterDrawPhase':if(has('通博'))yield* tongbo(ctx,s);break;
    case 'endPhase':yield* onEnd(ctx,s);break;
    case 'beforeJudgeResult':if(has('缓释'))yield* huanshi(ctx,s,d);if(has('米道'))yield* midao(ctx,s,d);break;
    case 'afterGainCards':
    case 'loseCards':
      if(event==='loseCards'&&p.turnMarks.jiaozhaoCards?.length){
        const left=new Set(d.cards.filter((_,i)=>d.zones[i]==='hand').map(c=>c.id));
        p.turnMarks.jiaozhaoCards=p.turnMarks.jiaozhaoCards.filter(r=>!left.has(r.id));
      }
      if(has('弘德')&&d.cards?.length>=2){
        const t=yield* person(ctx,s,everyoneElse(ctx,s),'弘德 · 可令一名其他角色摸一张牌',true);if(t!==null){ctx.voice(s,'弘德');ctx.draw(t,1);}
      }
      if(event==='afterGainCards'&&has('散文'))yield* sanwen(ctx,s,d);
      break;
    case 'cardsDiscarded':yield* discardSkills(ctx,s,d);break;
    case 'useCard':yield* onUsed(ctx,s,d.card);yield* mingzhe(ctx,s,materials(d.card).filter(isRed).length);break;
    case 'respondCard':yield* mingzhe(ctx,s,materials(d.card).filter(isRed).length);break;
    case 'targetsSpecified':yield* tongbanTargets(ctx,s,d);break;
    case 'slashTarget':if(has('专对')&&canDuel(ctx,s,d.target)&&(yield* ask(ctx,s,'专对 · 与杀的目标拼点？'))){ctx.voice(s,'专对');if((yield* ctx.pindian(s,d.target,'专对')).won)d.unavoidable=true;}break;
    case 'afterSlashTarget':yield* slashed(ctx,s,d);break;
    case 'beforeDamage':case 'afterDamage':case 'afterDealDamage':yield* damageHooks(ctx,event,s,d);break;
    case 'damageLanded':for(const r of ctx.g.starYingshi||[])if(r.target===s&&d.card&&(d.card===r.slash||materials(d.card).some(c=>materials(r.slash).some(v=>c.id===v.id))))r.hit=true;break;
    case 'recovered':for(const owner of owners(ctx,'先辅',s))if(ctx.p(owner).marks.xianfu===s){ctx.voice(owner,'先辅');yield* ctx.recover(owner,d.amount);}break;
    case 'maxHpChanged':if(has('威重')&&d.before!==d.after){ctx.voice(s,'威重');ctx.draw(s,2);}break;
    case 'dying':{
      if(!p.marks.starPreviouslyDying){
        p.marks.starPreviouslyDying=true;
        for(const i of owners(ctx,'功獒',s))if(i!==s){ctx.voice(i,'功獒');ctx.p(i).maxHp++;yield* ctx.recover(i,1);}
      }
      if(has('七哀')&&!p.marks.qiai&&(yield* ask(ctx,s,'七哀 · 令所有其他角色各交给你一张牌？'))){
        p.marks.qiai=true;ctx.voice(s,'七哀');const gifts=[];
        for(const i of ordered(ctx,s))if(i!==s){const c=yield* one(ctx,i,personal(ctx.p(i)),'七哀 · 私下选择要交出的一张牌');if(c)gifts.push(c);}
        give(ctx,s,gifts);yield* ctx.flush();
      }
      break;
    }
    case 'pindianCard':if(has('天辩')&&(yield* ask(ctx,s,'天辩 · 使用牌堆顶牌进行拼点？'))){ctx.voice(s,'天辩');d.card=ctx.takeTop();}break;
    case 'pindianRevealed':for(const key of ['from','to'])if(ctx.has(d[key],'天辩')&&d[key+'Card']?.suit==='heart'){if(d[key+'Rank']!==13){ctx.voice(d[key],'天辩');d[key+'Rank']=13;}}break;
    case 'respondFinished':case 'cardFinished':yield* finished(ctx,s,d);break;
    case 'cardRespondedTo':if(has('复难'))yield* funan(ctx,s,d);break;
    case 'discardPhase':
      if(p.marks.andongStamp===stamp(ctx))for(const c of p.hand)if(face(ctx,s,c).suit==='heart')d.exemptHandIds.add(c.id);
      if(has('辟撰'))d.limit+=pile(p,'shu').length;
      break;
  }
}
export function publicState(g,p,viewer){
  const marks=[],piles=[];
  for(const [key,name] of [['shu','书'],['mi','米'],['kuangbi','匡弼']]){
    const list=pile(p,key);if(list.length){marks.push(name+' × '+list.length);if(key!=='kuangbi'||viewer===p.seat||viewer===p.turnMarks.kuangbi)piles.push({label:name,cards:list});}
  }
  if(p.marks.juyi)marks.push('举义已觉醒');
  if(p.marks.qiai)marks.push('七哀已发动');
  if(p.marks.denglou)marks.push('登楼已发动');
  if(p.marks.danxin)marks.push('殚心 × '+p.marks.danxin);
  if(p.turnMarks?.qiangwu!=null)marks.push('枪舞点数 '+p.turnMarks.qiangwu);
  return {marks,piles};
}
export const extraSkillTexts={'威重':'威重：锁定技，当你的体力上限变化时，你摸两张牌。'};
export function respondOptions(ctx,s,kind,opts={}){
  if(!ctx.has(s,'矫诏') || !(opts.forUse||opts.useDodge)||opts.provider)return [];
  return declared(ctx,s).filter(r=>{
    const view=asDeclared(ctx,s,r);
    if(view.jiaozhaoNoSelf&&opts.selfWine)return false;
    if(kind!==r.kind&&!(kind==='tao'&&opts.selfWine&&r.kind==='jiu'))return false;
    return ctx.cardAllowed(s,view,'use')!==false && !ctx.handBlocked(s) && (opts.target==null||ctx.cardTargetAllowed(s,opts.target,view));
  }).map(r=>({value:'skill:矫诏:'+declarationKey(r),label:'矫诏 · '+ctx.label(asDeclared(ctx,s,r))}));
}
export function* respondSkill(ctx,s,kind,value,opts){
  if(!respondOptions(ctx,s,kind,opts).some(o=>o.value===value))return null;
  const record=declared(ctx,s).find(r=>value==='skill:矫诏:'+declarationKey(r)),view=asDeclared(ctx,s,record);
  const physical=ctx.remove(view);
  return {...view,virtual:true,subcards:[physical]};
}
