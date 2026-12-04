import {randomInt} from 'node:crypto';
import {cardInfo, isRed, judge, playable, respond, useCard, useProvidedSlash} from './cards.mjs';

// 资料为三国杀十周年 BWIKI /sgs/ 各武将「经典版本」身份玩法，包括页面所列觉醒后获得的技能。
const hero = (hp,kingdom,gender,skills) => ({hp,kingdom,gender,skills});
export const heroes = {
  张郃:hero(4,'魏','male',{qiaobian:'巧变：可弃一张手牌跳过判定、摸牌、出牌或弃牌阶段。跳过摸牌时可获得至多两名其他角色各一张手牌，跳过出牌时可移动场上一张牌。'}),
  邓艾:hero(4,'魏','male',{tuntian:'屯田：回合外失去牌后，可判定。非红桃判定牌置为“田”。你至其他角色的距离减去田数。',zaoxian:'凿险：觉醒技，准备阶段有至少三张田时，减1点体力上限并获得急袭。'}),
  姜维:hero(4,'蜀','male',{tiaoxin:'挑衅：出牌阶段限一次，选择攻击范围内含你的其他角色。除非其对你使用杀，否则你弃置其一张牌。',zhiji:'志继：觉醒技，准备阶段没有手牌时，回复1点体力或摸两张牌，然后减1点体力上限并获得观星。'}),
  刘禅:hero(3,'蜀','male',{xiangle:'享乐：锁定技，成为杀的目标后，使用者须弃一张基本牌，否则此杀对你无效。',fangquan:'放权：可跳过出牌阶段。若如此做，回合结束时可弃一张手牌，令一名其他角色执行额外回合。',ruoyu:'若愚：主公技，觉醒技，准备阶段若你的体力值最小，加1点体力上限并回复1点体力，然后获得激将。'}),
  孙策:hero(4,'吴','male',{jiang:'激昂：使用决斗或红色杀指定目标后，或成为其目标后，可摸一张牌。',hunzi:'魂姿：觉醒技，准备阶段体力值为1时，减1点体力上限并获得英姿和英魂。',zhiba:'制霸：主公技，每名其他吴势力角色的出牌阶段限一次，其可与你拼点。若你已觉醒，你可拒绝。其没赢时你可获得双方的拼点牌。'}),
  张昭张纮:hero(3,'吴','male',{zhijian:'直谏：出牌阶段，可将手牌中一张装备置入其他角色对应的空装备栏，然后摸一张牌。',guzheng:'固政：其他角色的弃牌阶段结束时，可将本阶段因弃置进入弃牌堆的一张牌交给该角色，然后可获得其余的牌。'}),
  蔡文姬:hero(3,'群','female',{beige:'悲歌：一名角色受到杀造成的伤害后，可弃一张牌令其判定。红桃令其回复1点体力，方块令其摸两张牌，梅花令伤害来源弃两张牌，黑桃令来源翻面。',duanchang:'断肠：锁定技，杀死你的角色失去全部武将技能。'}),
  左慈:hero(3,'群','male',{huashen:'化身：游戏开始随机获得两张化身牌，声明其中一张的一个技能（主公技、限定技、觉醒技除外）。你获得该技能，并视为与其性别、势力相同。回合开始或结束时可重新声明。',xinsheng:'新生：每受到1点伤害后，可随机获得一张新化身牌。'}),
  神赵云:hero(2,'神','male',{juejing:'绝境：锁定技，手牌上限+2，进入或脱离濒死状态时各摸一张牌。',longhun:'龙魂：可用一至两张同花色的牌转化。红桃当桃，方块当火杀，梅花当闪，黑桃当无懈可击。双红使回复或伤害值+1，双黑须弃当前回合角色一张牌。'}),
  神司马懿:hero(4,'神','male',{renjie:'忍戒：锁定技，每受到1点伤害或在弃牌阶段每弃一张手牌，获得一枚忍。',baiyin:'拜印：觉醒技，准备阶段有至少四枚忍时，减1点体力上限并获得极略。',lianpo:'连破：一名角色的回合结束时，若你本回合杀死过角色，可执行额外回合。'})
};
export const extraSkillTexts = {
  jixi:'急袭：出牌阶段，可将一张田当顺手牵羊使用。',
  zhijiGuanxing:'观星：准备阶段可观看牌堆顶五张牌，存活角色少于四人时改为三张。以任意顺序置于牌堆顶或底。全部置底后，本回合结束阶段可再次观星。',
  hunziYingzi:'英姿：锁定技，摸牌阶段多摸一张，手牌上限等于体力上限。',
  jilue:'极略：每次消耗一枚忍。鬼才可打出一张牌改判。放逐可在受伤后令他人摸等于你已损体力的牌并翻面。集智可在使用非转化锦囊时摸一张，若为基本牌可弃掉，令本回合手牌上限+1。制衡可每出牌阶段一次弃牌摸等量牌，弃光手牌多摸一张。完杀可在你的回合有人濒死时，令只有你和该角色能使用桃救援。'
};
const cardOption=(ctx,c)=>({value:c.id,card:c.id,label:ctx.label(c)});
const seatOption=(ctx,i)=>({value:String(i),target:i,label:ctx.name(i)});
const pass={value:'pass',label:'放弃'};
const done={value:'done',label:'完成选择'};
const yes={value:'yes',label:'发动'};
const others=(ctx,seat)=>ctx.alive().filter(i=>i!==seat);
const held=p=>[...p.hand,...p.equip];
const field=p=>p.piles?.tian || [];
const onTable=(ctx,card)=>ctx.g.discard.some(c=>c.id===card.id);
function* decide(ctx,seat,prompt){return (yield* ctx.choose(seat,prompt,[yes,pass]))==='yes';}
function* cardChoice(ctx,seat,cards,prompt,optional=false){
  if(!cards.length) return null;
  const options=cards.map(c=>cardOption(ctx,c));
  if(optional) options.push(pass);
  const picked=yield* ctx.choose(seat,prompt,options);
  return cards.find(c=>c.id===picked)||null;
}
function* seatChoice(ctx,seat,seats,prompt,optional=false){
  if(!seats.length) return null;
  const options=seats.map(i=>seatOption(ctx,i));
  if(optional) options.push(pass);
  const picked=yield* ctx.choose(seat,prompt,options);
  return picked==='pass'?null:Number(picked);
}
function* many(ctx,seat,cards,min,max,prompt){
  const selected=[];
  while(selected.length<Math.min(max,cards.length)){
    const options=cards.filter(c=>!selected.includes(c)).map(c=>cardOption(ctx,c));
    if(selected.length>=min) options.push(done);
    const pick=yield* ctx.choose(seat,prompt+'（已选'+selected.length+'张）',options);
    if(pick==='done') break;
    selected.push(cards.find(c=>c.id===pick));
  }
  return selected;
}
function take(ctx,seat,source,...cards){
  const removed=cards.map(c=>ctx.remove(c,source)).filter(Boolean);
  if(removed.length)ctx.gain(seat,...removed);
}
function* strip(ctx,who,owner,prompt){
  const p=ctx.p(owner);
  const options=(who===owner?held(p):p.equip).filter(c=>ctx.canDiscard?.(who,owner,c) ?? true).map(c=>cardOption(ctx,c));
  if(who!==owner&&p.hand.length) options.unshift({value:'hidden',label:'随机一张手牌'});
  if(!options.length)return;
  const pick=yield* ctx.choose(who,prompt,options);
  const card=pick==='hidden'?p.hand[randomInt(p.hand.length)]:held(p).find(c=>c.id===pick);
  ctx.discard(card,who);ctx.log(ctx.name(owner)+'弃置了'+ctx.label(card)+'。');
  yield* ctx.flush();
}
function* discardCount(ctx,seat,n,prompt){
  const cards=held(ctx.p(seat));
  for(const c of cards.length<=n?cards:yield* many(ctx,seat,cards,n,n,prompt)) ctx.discard(c);
  yield* ctx.flush();
}
function gainSkill(p,id){ if(!(p.extraSkills||=[]).includes(id)) p.extraSkills.push(id); if(p.disabledSkills) p.disabledSkills=p.disabledSkills.filter(s=>s!==id); }
function* awaken(ctx,seat,id,change){
  const p=ctx.p(seat);
  p.marks[id]=true;
  ctx.voice?.(seat,id);
  ctx.log(ctx.name(seat)+'觉醒了【'+heroes[p.hero]?.skills?.[id]?.split('：')[0]+'】。');
  if(change<0)yield* ctx.loseMaxHp(seat,-change);
  else p.maxHp+=change;
}
function boardDestinations(ctx,from,card){
  const slot=cardInfo(card.kind)?.slot;
  return others(ctx,from).filter(i=>slot?(ctx.canEquip?.(i,card) ?? true)&&!ctx.p(i).equip.some(c=>cardInfo(c.kind)?.slot===slot):
    (ctx.canReceiveDelay?.(i,card) ?? true)&&!ctx.p(i).judges.some(c=>c.kind===card.kind) && !(card.kind==='lebu'&&ctx.has(i,'qianxun')) && !(ctx.has(i,'weimu')&&!isRed(card)));
}
function* moveBoard(ctx,seat){
  const movable=i=>[...ctx.p(i).equip,...ctx.p(i).judges].filter(c=>boardDestinations(ctx,i,c).length);
  const from=yield* seatChoice(ctx,seat,ctx.alive().filter(i=>movable(i).length),'巧变 · 选择场上牌的主人',true);
  if(from===null)return;
  const c=yield* cardChoice(ctx,seat,movable(from),'巧变 · 选择要移动的装备或延时锦囊');
  const to=yield* seatChoice(ctx,seat,boardDestinations(ctx,from,c),'巧变 · 选择移至的角色');
  const zone=cardInfo(c.kind)?.slot?'equip':'judges';
  ctx.remove(c);ctx.p(to)[zone].push(c);ctx.log(ctx.name(seat)+'将'+ctx.label(c)+'移至'+ctx.name(to)+'。');
  yield* ctx.flush();
}
function* qiaobian(ctx,seat,data){
  const p=ctx.p(seat),names={judge:'判定',draw:'摸牌',play:'出牌',discard:'弃牌'};
  const cost=yield* cardChoice(ctx,seat,p.hand,'巧变 · 弃一张手牌跳过'+names[data.phase]+'阶段',true);
  if(!cost)return;
  ctx.voice?.(seat,'qiaobian');
  data.skip=true;ctx.discard(cost);yield* ctx.flush();
  if(data.phase==='play')yield* moveBoard(ctx,seat);
  if(data.phase==='draw'){
    const selected=[];
    for(let n=0;n<2;n++){
      const to=yield* seatChoice(ctx,seat,others(ctx,seat).filter(i=>!selected.includes(i)&&ctx.p(i).hand.length),'巧变 · 选择获得手牌的角色',true);
      if(to===null)break;
      selected.push(to);
    }
    for(const i of ctx.order(seat).filter(i=>selected.includes(i))){
      const h=ctx.p(i).hand;
      if(h.length){take(ctx,seat,seat,h[randomInt(h.length)]);yield* ctx.flush();}
    }
  }
}
function avatarSkills(hero){
  return Object.entries(hero?.skills||{}).filter(([id,desc])=>{
    const category=desc.split('：')[1]?.slice(0,12)||'';
    return !['huashen','xinsheng'].includes(id)&&!/(主公技|限定技|觉醒技)/.test(category);
  });
}
function availableAvatars(ctx){
  const unavailable=new Set(ctx.g.players.filter(p=>p.alive).flatMap(p=>[p.hero,...(p.avatarPool||[])]));
  return Object.keys(ctx.heroes).filter(name=>name!=='左慈'&&!unavailable.has(name)&&avatarSkills(ctx.heroes[name]).length);
}
function newAvatar(ctx,p){
  const pool=availableAvatars(ctx);
  if(pool.length)(p.avatarPool||=[]).push(pool[randomInt(pool.length)]);
}
function discardSkillPile(ctx,p,id){
  const pile=id==='tuntian'?field(p):id==='qixing'?p.stars:id==='buqu'?p.marks.buquCards:null;
  if(pile)for(const card of pile.splice(0))ctx.discard(card);
}
function* transform(ctx,seat,optional){
  const p=ctx.p(seat), avatars=p.avatarPool||[];
  if(!avatars.length)return;
  const options=avatars.map(name=>({value:name,label:(ctx.heroes[name].displayName || name)+' · '+ctx.heroes[name].kingdom,detail:avatarSkills(ctx.heroes[name]).map(([,desc])=>desc).join('　')}));
  if(optional)options.push(pass);
  const name=yield* ctx.choose(seat,'化身 · 选择要声明的化身',options);
  if(name==='pass')return;
  const skills=avatarSkills(ctx.heroes[name]);
  const id=yield* ctx.choose(seat,'化身 · 声明一个技能',skills.map(([value,detail])=>({value,label:detail.split('：')[0],detail})));
  const hero=ctx.heroes[name];
  const kingdom=hero.kingdom==='神'
    ?yield* ctx.choose(seat,'化身 · 为神武将选择势力',['魏','蜀','吴','群'].map(value=>({value,label:value})))
    :hero.kingdom;
  if(p.avatarSkill && p.avatarBorrowed){
    if(p.avatarSkill!==id)discardSkillPile(ctx,p,p.avatarSkill);
    p.extraSkills=(p.extraSkills||[]).filter(s=>s!==p.avatarSkill);
  }
  p.avatarBorrowed=!ctx.has(seat,id);p.avatarHero=name;p.avatarSkill=id;gainSkill(p,id);
  p.kingdom=kingdom;
  p.gender=hero.gender;
  ctx.voice?.(seat,'huashen');
  ctx.log(ctx.name(seat)+'声明化身'+(hero.displayName || name)+'的【'+hero.skills[id].split('：')[0]+'】。');
}
function* guanxing(ctx,seat){
  ctx.voice?.(seat,'zhijiGuanxing');
  const cards=Array.from({length:ctx.alive().length<4?3:5},()=>ctx.takeTop());
  const top=[],bottom=[];
  while(cards.length){
    const c=yield* cardChoice(ctx,seat,cards,'观星 · 选择下一张牌，先选的牌在同组中更靠近牌堆顶');
    cards.splice(cards.indexOf(c),1);
    const pos=yield* ctx.choose(seat,'观星 · '+ctx.label(c)+'放在哪里？',[{value:'top',label:'牌堆顶'},{value:'bottom',label:'牌堆底'}]);
    (pos==='top'?top:bottom).push(c);
  }
  ctx.g.deck.push(...top.reverse());ctx.g.deck.unshift(...bottom.reverse());
  ctx.log(ctx.name(seat)+'观星，将'+top.length+'张置顶、'+bottom.length+'张置底。');
  return !top.length;
}

const dragonSuit={sha:'diamond',tao:'heart',shan:'club',wuxie:'spade'};
const dragonName={sha:'火杀',tao:'桃',shan:'闪',wuxie:'无懈可击'};
function dragonMaterials(ctx,seat,kind){
  const p=ctx.p(seat);
  return [...(ctx.handBlocked?.(seat)?[]:p.hand),...p.equip,...(p.stored||[])].filter(c=>c.suit===dragonSuit[kind]);
}
function virtual(kind,cards,skill){
  const c=cards[0];
  return {kind,suit:cards.length===1?c.suit:null,rank:cards.length===1?c.rank:null,color:isRed(c)?'red':'black',virtual:true,subcards:cards,skill,
    ...(skill==='longhun'&&kind==='sha'?{nature:'fire'}:{}),
    ...(skill==='longhun'&&cards.length===2&&kind==='tao'?{healBonus:1}:{})};
}
// Converting equipment must leave a legal use after the material no longer supplies range or a crossbow.
function afterEquipmentCost(ctx,seat,cards,fn){
  const p=ctx.p(seat),old=p.equip;
  p.equip=old.filter(c=>!cards.includes(c));
  try{return fn();}finally{p.equip=old;}
}
function canDragon(ctx,seat,kind,cards,use={}){
  return afterEquipmentCost(ctx,seat,cards,()=>playable(ctx,seat,virtual(kind,cards,'longhun'),use));
}
function requestedDragonTarget(kind,opts){
  return kind==='sha'&&opts.forUse&&opts.target!=null&&!opts.provider
    ?{target:opts.target,noLimit:true,ignoreRange:!!opts.ignoreRange}
    :null;
}
function* dragon(ctx,seat,kind,use){
  const p=ctx.p(seat);
  const all=dragonMaterials(ctx,seat,kind);
  const first=yield* cardChoice(ctx,seat,all.filter(c=>!use||canDragon(ctx,seat,kind,[c],use)),'龙魂 · 选择转化为'+dragonName[kind]+'的牌');
  const cards=[first];
  const second=yield* cardChoice(ctx,seat,all.filter(c=>c!==first&&(!use||canDragon(ctx,seat,kind,[first,c],use))),'龙魂 · 可再转化一张同花色牌',true);
  if(second)cards.push(second);
  const result=virtual(kind,cards,'longhun');
  if(kind==='sha'&&cards.length===p.hand.length&&cards.every(c=>p.hand.includes(c)))result.lastHandFrom=seat;
  for(const c of cards)ctx.remove(c);
  ctx.voice?.(seat,'longhun');
  return result;
}
function* playVirtual(ctx,seat,card){
  try{yield* useCard(ctx,seat,card,{virtual:true});}
  finally{for(const c of card.subcards)if(!ctx.isPlaced(c.id))ctx.discard(c);}
}
export function respondOptions(ctx,seat,kind,opts={}){
  if(!ctx.has(seat,'longhun')||!dragonSuit[kind])return [];
  const use=requestedDragonTarget(kind,opts);
  if(!dragonMaterials(ctx,seat,kind).some(c=>!use||canDragon(ctx,seat,kind,[c],use)))return [];
  return [{value:'skill:longhun',label:'龙魂 · '+dragonName[kind]}];
}
export function* respondSkill(ctx,seat,kind,value,opts={}){
  if(value.replace(/^skill:/,'')!=='longhun'||!respondOptions(ctx,seat,kind,opts).length)return null;
  return yield* dragon(ctx,seat,kind,requestedDragonTarget(kind,opts));
}
function fieldPlayable(ctx,seat,c){
  const p=ctx.p(seat), pile=field(p);
  p.piles.tian=pile.filter(item=>item!==c);
  try{return playable(ctx,seat,virtual('shunshou',[c],'jixi'));}finally{p.piles.tian=pile;}
}
const equipRecipients=(ctx,seat,c)=>others(ctx,seat).filter(i=>(ctx.canEquip?.(i,c) ?? true)&&!ctx.p(i).equip.some(old=>cardInfo[old.kind]?.slot===cardInfo[c.kind]?.slot));
const zhijianCards=(ctx,seat)=>ctx.p(seat).hand.filter(c=>cardInfo[c.kind]?.type==='equip'&&equipRecipients(ctx,seat,c).length);
const zhibaLords=(ctx,seat)=>ctx.kingdom(seat)==='吴'&&ctx.p(seat).hand.length?others(ctx,seat).filter(i=>ctx.has(i,'zhiba')&&(ctx.canPindian?.(seat,i) ?? true)&&ctx.p(i).hand.length&&!(ctx.p(seat).turnMarks.zhiba||[]).includes(i)):[];
const challengeTargets=(ctx,seat)=>others(ctx,seat).filter(i=>ctx.distance(i,seat)<=ctx.range(i));
export function activeSkills(ctx,seat){
  const p=ctx.p(seat), results=[];
  if(!p.alive||ctx.g.turn!==seat||!ctx.g.inPlay)return results;
  const add=(id,label)=>results.push({value:'skill:'+id,label});
  if(ctx.has(seat,'tiaoxin')&&!p.turnMarks.tiaoxin&&challengeTargets(ctx,seat).length)add('tiaoxin','挑衅');
  if(ctx.has(seat,'jixi')&&field(p).some(c=>fieldPlayable(ctx,seat,c)))add('jixi','急袭 · 顺手牵羊');
  if(ctx.has(seat,'zhijian')&&zhijianCards(ctx,seat).length)add('zhijian','直谏');
  if(zhibaLords(ctx,seat).length)add('zhibaChallenge','制霸 · 向主公拼点');
  if(ctx.has(seat,'longhun'))for(const kind of ['sha','tao']){
    if(dragonMaterials(ctx,seat,kind).some(c=>canDragon(ctx,seat,kind,[c])))add('longhun_'+kind,'龙魂 · '+dragonName[kind]);
  }
  if(ctx.has(seat,'jilue')&&p.marks.ren>0&&!p.turnMarks.jilueZhiheng&&held(p).length)add('jilueZhiheng','极略 · 制衡');
  return results;
}
export function* useSkill(ctx,seat,skill){
  const id=skill.replace(/^skill:/,'');
  if(!activeSkills(ctx,seat).some(s=>s.value==='skill:'+id))return false;
  const p=ctx.p(seat);
  if(id.startsWith('longhun_')){
    const card=yield* dragon(ctx,seat,id.slice(8),{});
    yield* playVirtual(ctx,seat,card);return true;
  }
  if(id==='jixi'){
    const c=yield* cardChoice(ctx,seat,field(p).filter(c=>fieldPlayable(ctx,seat,c)),'急袭 · 选择一张田当顺手牵羊');
    ctx.voice?.(seat,'jixi');
    p.piles.tian.splice(p.piles.tian.indexOf(c),1);
    yield* playVirtual(ctx,seat,virtual('shunshou',[c],'jixi'));return true;
  }
  if(id==='tiaoxin'){
    const to=yield* seatChoice(ctx,seat,challengeTargets(ctx,seat),'挑衅 · 选择攻击范围内含你的角色');
    ctx.voice?.(seat,'tiaoxin');
    p.turnMarks.tiaoxin=true;
    const legal=playable(ctx,to,{kind:'sha'},{noLimit:true,target:seat});
    const slash=legal&&(yield* respond(ctx,to,'sha','挑衅 · 对'+ctx.name(seat)+'使用杀，否则其弃置你的一张牌',{forUse:true,source:seat,target:seat}));
    if(slash)yield* useProvidedSlash(ctx,to,seat,slash,{noLimit:true});
    else yield* strip(ctx,seat,to,'挑衅 · 弃置对方的一张牌');
    return true;
  }
  if(id==='zhijian'){
    const card=yield* cardChoice(ctx,seat,zhijianCards(ctx,seat),'直谏 · 从手牌选择一张装备');
    const to=yield* seatChoice(ctx,seat,equipRecipients(ctx,seat,card),'直谏 · 选择有对应空装备栏的其他角色');
    ctx.voice?.(seat,'zhijian');
    ctx.remove(card);ctx.p(to).equip.push(card);yield* ctx.flush();ctx.draw(seat,1);
    ctx.log(ctx.name(seat)+'为'+ctx.name(to)+'装备了'+ctx.label(card)+'。');return true;
  }
  if(id==='zhibaChallenge'){
    const lord=yield* seatChoice(ctx,seat,zhibaLords(ctx,seat),'制霸 · 选择拼点的主公');
    (p.turnMarks.zhiba||=[]).push(lord);
    if(ctx.p(lord).marks.hunzi&&!(yield* decide(ctx,lord,'制霸 · 接受'+ctx.name(seat)+'的拼点？')))return true;
    ctx.voice?.(lord,'zhiba');
    const result=yield* ctx.pindian(seat,lord,'制霸');
    if(!result.won&&(yield* decide(ctx,lord,'制霸 · 获得双方的拼点牌？'))){
      take(ctx,lord,undefined,...[result.fromCard,result.toCard].filter(c=>c&&onTable(ctx,c)));
      yield* ctx.flush();
    }
    return true;
  }
  if(id==='jilueZhiheng'){
    const all=held(p),selected=yield* many(ctx,seat,all,1,all.length,'极略·制衡 · 选择弃置的牌');
    const allHand=p.hand.length>0&&p.hand.every(c=>selected.includes(c));
    ctx.voice?.(seat,'制衡');
    p.marks.ren--;p.turnMarks.jilueZhiheng=true;
    for(const c of selected)ctx.discard(c);
    yield* ctx.flush();ctx.draw(seat,selected.length+Number(allHand));
    return true;
  }
}
function* grief(ctx,victim,data){
  for(const i of ctx.order(ctx.g.turn)){
    if(!ctx.has(i,'beige')||!ctx.p(victim).alive)continue;
    const c=yield* cardChoice(ctx,i,held(ctx.p(i)),'悲歌 · 弃一张牌令'+ctx.name(victim)+'判定',true);
    if(!c)continue;
    ctx.voice?.(i,'beige');
    ctx.discard(c);yield* ctx.flush();
    const result=yield* judge(ctx,victim,'悲歌'),source=data.source;
    if(result?.suit==='heart')yield* ctx.recover(victim,1);
    if(result?.suit==='diamond')ctx.draw(victim,2);
    if(source!=null&&ctx.p(source).alive){
      if(result?.suit==='club')yield* discardCount(ctx,source,2,'悲歌 · 选择要弃置的两张牌');
      if(result?.suit==='spade')yield* ctx.turnOver(source);
    }
  }
}
function* guzheng(ctx,owner,data){
  for(const i of ctx.order(ctx.g.turn)){
    if(i===owner||!ctx.has(i,'guzheng')||!ctx.p(owner).alive)continue;
    const pool=data.cards.filter(c=>onTable(ctx,c));
    const first=yield* cardChoice(ctx,i,pool,'固政 · 选择一张弃牌交给'+ctx.name(owner),true);
    if(!first)continue;
    ctx.voice?.(i,'guzheng');
    take(ctx,owner,undefined,first);
    yield* ctx.flush();
    const rest=pool.filter(c=>onTable(ctx,c));
    if(rest.length&&(yield* decide(ctx,i,'固政 · 获得其余'+rest.length+'张弃牌？'))){
      take(ctx,i,undefined,...rest);
      yield* ctx.flush();
    }
  }
}
function relinquish(ctx,seat){
  const p=ctx.p(seat);
  p.marks.duanchang=true;
  const skills=Object.keys(ctx.heroes[p.hero]?.skills||{}).concat(p.extraSkills||[]);
  p.disabledSkills=[...new Set([...(p.disabledSkills||[]),...skills])];
  p.extraSkills=[];
  if(p.avatarSkill){p.kingdom=null;p.gender=null;p.avatarSkill=null;p.avatarHero=null;p.avatarBorrowed=false;}
  if(p.avatarPool)p.avatarPool=[];
  for(const id of skills)discardSkillPile(ctx,p,id);
  ctx.log(ctx.name(seat)+'因断肠失去所有武将技能。');
}
function* jilue(ctx,event,seat,data){
  const p=ctx.p(seat);
  if(!ctx.has(seat,'jilue')||!(p.marks.ren>0))return;
  if(event==='beforeJudgeResult'){
    const c=yield* cardChoice(ctx,seat,[...held(p),...(p.stored||[])],'极略·鬼才 · 消耗一枚忍替换'+ctx.name(data.target)+'的判定牌'+ctx.label(data.card),true);
    if(c){ctx.voice?.(seat,'鬼才');p.marks.ren--;ctx.remove(c);ctx.discard(data.card);data.card=c;ctx.log(ctx.name(seat)+'以极略改判为'+ctx.label(c)+'。');yield* ctx.flush();}
  }
  if(event==='afterDamage'){
    const to=yield* seatChoice(ctx,seat,others(ctx,seat),'极略·放逐 · 消耗一枚忍令一人摸牌并翻面',true);
    if(to!==null){ctx.voice?.(seat,'放逐');p.marks.ren--;ctx.draw(to,Math.max(0,p.maxHp-p.hp));yield* ctx.turnOver(to);}
  }
  if(event==='useCard'&&['trick','delay'].includes(cardInfo[data.card?.kind]?.type)&&!data.card.virtual&&!data.card.originalKind){
    if(yield* decide(ctx,seat,'极略·集智 · 消耗一枚忍摸一张牌？')){
      ctx.voice?.(seat,'集智');
      p.marks.ren--;const c=ctx.draw(seat,1)[0];
      if(cardInfo[c.kind]?.type==='basic'&&(yield* decide(ctx,seat,'极略·集智 · 弃置摸到的'+ctx.label(c)+'，本回合手牌上限+1？'))){
        ctx.discard(c);if(ctx.g.turn===seat)p.turnMarks.jilueLimit=(p.turnMarks.jilueLimit||0)+1;yield* ctx.flush();
      }
    }
  }
}

function* preparation(ctx,seat){
  const p=ctx.p(seat),has=id=>ctx.has(seat,id);
  if(has('zaoxian')&&!p.marks.zaoxian&&field(p).length>=3){yield* awaken(ctx,seat,'zaoxian',-1);gainSkill(p,'jixi');}
  if(has('ruoyu')&&!p.marks.ruoyu&&ctx.alive().every(i=>ctx.p(i).hp>=p.hp)){
    yield* awaken(ctx,seat,'ruoyu',1);yield* ctx.recover(seat,1);gainSkill(p,'jijiang');
  }
  if(has('hunzi')&&!p.marks.hunzi&&p.hp===1){yield* awaken(ctx,seat,'hunzi',-1);gainSkill(p,'hunziYingzi');gainSkill(p,'yinghun');}
  if(has('zhiji')&&!p.marks.zhiji&&!p.hand.length){
    const choice=p.hp<p.maxHp?yield* ctx.choose(seat,'志继 · 选择觉醒效果',[{value:'heal',label:'回复一点体力'},{value:'draw',label:'摸两张牌'}]):'draw';
    if(choice==='heal')yield* ctx.recover(seat,1);else ctx.draw(seat,2);
    yield* awaken(ctx,seat,'zhiji',-1);gainSkill(p,'zhijiGuanxing');
  }
  if(has('baiyin')&&!p.marks.baiyin&&p.marks.ren>=4){yield* awaken(ctx,seat,'baiyin',-1);gainSkill(p,'jilue');}
  if(has('zhijiGuanxing')&&(yield* decide(ctx,seat,'观星 · 观看并排列牌堆？')))p.turnMarks.starBottom=yield* guanxing(ctx,seat);
}
// Same slash can resolve twice on one target if Liuli redirects a multi-target attack.
const confirmedTargets=new WeakMap();
function* activateJiang(ctx,seat){
  if(ctx.has(seat,'jiang')&&(yield* decide(ctx,seat,'激昂 · 摸一张牌？'))){
    ctx.voice?.(seat,'jiang');ctx.draw(seat,1);
  }
}
export function* heroHook(ctx,event,seat,data={}){
  const p=ctx.p(seat);if(!p)return;
  const has=id=>ctx.has(seat,id);
  // The active player can die mid-turn. Death and turn-end obligations belong to the whole table.
  if(event==='beforeDeathCleanup'){
    const previouslyHad=id=>!(p.disabledSkills||[]).includes(id)&&(Object.hasOwn(ctx.heroes[p.hero]?.skills||{},id)||(p.extraSkills||[]).includes(id));
    if(previouslyHad('duanchang')&&data.source!=null&&ctx.p(data.source)?.alive){ctx.voice?.(seat,'duanchang');relinquish(ctx,data.source);}
    if(data.source!=null&&ctx.p(data.source)?.alive){
      const kills=ctx.g.mountainKills||=new Set();kills.add(data.source);
    }
    return;
  }
  if(event==='turnBeginning'){
    ctx.g.mountainKills=new Set();
    if(!p.flipped&&has('huashen'))yield* transform(ctx,seat,true);
    return;
  }
  if(event==='turnEnd'){
    if(has('fangquan')&&p.turnMarks.fangquan&&others(ctx,seat).length){
      const c=yield* cardChoice(ctx,seat,p.hand,'放权 · 弃一张手牌令一名其他角色执行额外回合',true);
      if(c){const to=yield* seatChoice(ctx,seat,others(ctx,seat),'放权 · 选择额外回合的角色');ctx.discard(c);yield* ctx.flush();ctx.extraTurn(to);}
    }
    let usedLianpo=false;
    if(has('huashen')){
      if(has('lianpo')&&ctx.g.mountainKills?.has(seat)){
        const order=yield* ctx.choose(seat,'选择连破与化身的发动顺序',[{value:'avatar',label:'先考虑化身'},{value:'extra',label:'先发动连破'}]);
        if(order==='extra'){ctx.voice?.(seat,'lianpo');ctx.extraTurn(seat);usedLianpo=true;}
      }
      yield* transform(ctx,seat,true);
    }
    for(const i of ctx.order(seat)){
      if(i===seat&&usedLianpo)continue;
      if(ctx.has(i,'lianpo')&&ctx.g.mountainKills?.has(i)&&(yield* decide(ctx,i,'连破 · 执行一个额外回合？'))){ctx.voice?.(i,'lianpo');ctx.extraTurn(i);}
    }
    return;
  }
  if(!p.alive)return;
  if(event==='gameStart'&&has('huashen')){newAvatar(ctx,p);newAvatar(ctx,p);yield* transform(ctx,seat,false);}
  if(event==='preparePhase')yield* preparation(ctx,seat);
  if(event==='beforePhase'&&!data.skip){
    if(has('qiaobian'))yield* qiaobian(ctx,seat,data);
    if(data.phase==='play'&&!data.skip&&has('fangquan')&&(yield* decide(ctx,seat,'放权 · 跳过出牌阶段？'))){ctx.voice?.(seat,'fangquan');data.skip=true;p.turnMarks.fangquan=true;}
  }
  if(event==='playPhase'){
    for(const id of ['tiaoxin','zhiba','jilueZhiheng'])delete p.turnMarks[id];
  }
  if(event==='drawPhase'&&has('hunziYingzi')){ctx.voice?.(seat,'hunziYingzi');data.count++;}
  if(event==='discardPhase'){
    if(has('hunziYingzi'))data.limit+=p.maxHp-Math.max(0,p.hp);
    if(has('juejing'))data.limit+=2;
    data.limit+=p.turnMarks.jilueLimit||0;
  }
  if(event==='endPhase'&&has('zhijiGuanxing')&&p.turnMarks.starBottom&&(yield* decide(ctx,seat,'观星 · 再次观看并排列牌堆？')))yield* guanxing(ctx,seat);
  if(event==='loseCards'&&has('tuntian')&&ctx.g.turn!==seat&&data.zones?.some(z=>z==='hand'||z==='equip')&&(yield* decide(ctx,seat,'屯田 · 进行判定？'))){
    ctx.voice?.(seat,'tuntian');
    const c=yield* judge(ctx,seat,'屯田');
    if(c&&c.suit!=='heart'&&onTable(ctx,c)){
      const fields=(p.piles??={}).tian??=[];
      if(ctx.toPile) ctx.toPile(seat,fields,[c]);
      else {ctx.remove(c);fields.push(c);}
      ctx.log(ctx.name(seat)+'将'+ctx.label(c)+'置为田。');
    }
  }
  if(event==='afterDiscardPhase'){
    if(has('renjie')&&data.discarded>0){ctx.voice?.(seat,'renjie');p.marks.ren=(p.marks.ren||0)+data.discarded;}
    if(data.cards?.length)yield* guzheng(ctx,seat,data);
  }
  if(event==='targetsSpecified'&&data.card?.kind==='sha')confirmedTargets.set(data.card,new Map());
  if(event==='targetsSpecified'&&(data.card?.kind==='juedou'||(data.card?.kind==='sha'&&isRed(data.card)))){
    if(data.targets.length)yield* activateJiang(ctx,seat);
    if(data.card.kind==='juedou')for(const target of data.targets)yield* activateJiang(ctx,target);
  }
  if(event==='afterSlashTarget'&&!data.cancelled&&ctx.p(data.target)?.alive){
    const target=data.target, confirmations=confirmedTargets.get(data.card);
    if(confirmations?.has(target)){
      if(confirmations.get(target))data.cancelled=true;
      return;
    }
    if(isRed(data.card))yield* activateJiang(ctx,target);
    if(ctx.has(target,'xiangle')){
      ctx.voice?.(target,'xiangle');
      const source=data.source;
      const cost=yield* cardChoice(ctx,source,held(ctx.p(source)).filter(c=>cardInfo[c.kind]?.type==='basic'),'享乐 · 弃置一张基本牌，否则杀无效',true);
      if(cost){ctx.discard(cost);yield* ctx.flush();}else{data.cancelled=true;ctx.log(ctx.name(target)+'的享乐令杀无效。');}
    }
    confirmations?.set(target,!!data.cancelled);
  }
  if(event==='useCard'||event==='respondCard'){
    const c=data.card;
    if(c?.skill==='longhun'&&c.subcards.length===2&&!isRed(c)&&!c.longhunPaid&&ctx.g.turn!=null&&ctx.p(ctx.g.turn)?.alive){
      c.longhunPaid=true;yield* strip(ctx,seat,ctx.g.turn,'龙魂 · 弃当前回合角色一张牌');
    }
  }
  if(event==='beforeDealDamage'&&!data.chain&&data.card?.skill==='longhun'&&data.card.kind==='sha'&&data.card.subcards.length===2)data.amount++;
  if(event==='dying'){
    if(has('juejing')){ctx.voice?.(seat,'juejing');ctx.draw(seat,1);}
    const turn=ctx.g.turn, active=turn!=null&&ctx.p(turn);
    if(active?.alive&&ctx.has(turn,'jilue')&&active.marks.ren>0&&ctx.alive().some(i=>i!==seat&&i!==turn)){
      if(yield* decide(ctx,turn,'极略·完杀 · 消耗一枚忍，仅你和濒死者能出桃？')){ctx.voice?.(turn,'完杀');active.marks.ren--;data.blockOthers=true;}
    }
  }
  if(event==='quitDying'&&has('juejing')){ctx.voice?.(seat,'juejing');ctx.draw(seat,1);}
  if(event==='afterDamage'){
    if(has('renjie')&&data.amount>0){ctx.voice?.(seat,'renjie');p.marks.ren=(p.marks.ren||0)+data.amount;}
    if(has('xinsheng'))for(let n=0;n<data.amount;n++){
      if(!availableAvatars(ctx).length)break;
      if(yield* decide(ctx,seat,'新生 · 随机获得一张新化身牌？')){ctx.voice?.(seat,'xinsheng');newAvatar(ctx,p);}
    }
    if(data.card?.kind==='sha')yield* grief(ctx,seat,data);
  }
  yield* jilue(ctx,event,seat,data);
}
