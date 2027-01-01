import {isRed,playable} from '../../src/game/cards/index.mjs';
import {personal,everyoneElse,face,ordered,stamp,materials,pile,basic,owners} from './first-helpers.mjs';
import {
  actionCount, qiangwu, dingpan, mizhao, fumian, kuangbi, tianming, shouxi, huimin,
  applyFumianTargets, shenxian, useKuangbi, daiyan, kangkai, hongde, juyi, weizhong,
  gongao
} from './tianfu/skills.mjs';
import {
  quji, limu, huanshi, xunxun, bingzheng, andong, yingshi, junbing, wangxi, bushi,
  midao, xunxian, mingzhe, sheyan, tushe, startGuanchao, yishe, hongyuan,
  checkGuanchaoTrend
} from './tianliang/skills.mjs';
import {
  declared, asDeclared, declareTypes, useDeclared, jiaozhao, shuomeng, jiexun, chouce,
  denglou, tongbo, bizhuan, sanwen, funan, jianzheng, qianya, guanwei, qiai,
  defendZhuandui, gongqing, danxin, xianfuDamage, chooseXianfu, clearDeclarations,
  attackZhuandui, xianfuRecovery, selectTianbianCard, applyTianbianRank
} from './tianji/skills.mjs';

function label(id){return {starJiaozhaoUse:'矫诏 · 使用已声明的牌'}[id]||id;}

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

const actions={
  枪舞:qiangwu, 定叛:dingpan, 密诏:mizhao,
  去疾:quji, 立牧:limu, 矫诏:jiaozhao, starJiaozhaoUse:useDeclared,
};
export function* useSkill(ctx,s,id){
  if(!activeSkills(ctx,s).some(x=>x.value==='skill:'+id))throw new Error('当前不能发动此技能。');
  return yield* actions[id](ctx,s,id);
}

export function ignoresCardDistance(ctx,s,t,c){
  const p=ctx.p(s);return (c?.kind==='sha'&&p.turnMarks.qiangwu&&c.rank<p.turnMarks.qiangwu)||
    (ctx.has(s,'立牧')&&p.judges.length&&s!==t&&t!=null&&ctx.distance(s,t)<=ctx.range(s));
}
export function ignoresCardLimit(ctx,s,t,c){
  const p=ctx.p(s);return (c?.kind==='sha'&&p.turnMarks.qiangwu&&c.rank>p.turnMarks.qiangwu)||
    (ctx.has(s,'立牧')&&p.judges.length&&s!==t&&t!=null&&ctx.distance(s,t)<=ctx.range(s));
}

export {extraSkillTexts} from './tianfu/skills.mjs';
export {cardAllowed,cardTargetAllowed,respondOptions,respondSkill} from './tianji/skills.mjs';

// 改写目标时先结算使用者的技能，再按座次处理目标的技能。
function* tongbanTargets(ctx,src,d){
  const p=ctx.p(src),c=d.card,bonus=p.turnMarks.fumian;
  yield* applyFumianTargets(ctx,src,d,p,c,bonus);
  yield* jianzheng(ctx,src,d,c);
  for(const i of ordered(ctx,src)){
    if(!d.targets.includes(i)||!ctx.p(i).alive)continue;
    yield* sheyan(ctx,src,d,i,c);
    yield* qianya(ctx,i,c);
    if(i!==src&&c.suit==='spade'&&ctx.has(i,'辟撰'))yield* bizhuan(ctx,i);
  }
  if(d.targets.length&&c.suit==='spade'&&ctx.has(src,'辟撰'))yield* bizhuan(ctx,src);
  yield* tushe(ctx,src,d,p,c);
}

function* discardSkills(ctx,s,d){
  const list=d.cards||[];if(!list.length)return;
  yield* mingzhe(ctx,s,list.filter(c=>isRed(c)).length);
  if(!list.some(basic))return;
  yield* shenxian(ctx,s);
}

function* onPlayStart(ctx,s){
  const p=ctx.p(s),m=p.turnMarks;
  for(const id of ['qiangwuUsed','dingpan','mizhao','quji','jiaozhaoTypes','starGuanChao'])delete m[id];
  if(ctx.has(s,'匡弼'))yield* kuangbi(ctx,s);
  if(ctx.has(s,'应势'))yield* yingshi(ctx,s);
  yield* startGuanchao(ctx,s,m);
}
function* onUsed(ctx,s,c){
  const p=ctx.p(s),m=p.turnMarks;
  if(ctx.g.turn===s)(m.starSuits||=[]).push(c.suit||null);
  if(ctx.g.turn===s&&ctx.g.inPlay){
    checkGuanchaoTrend(ctx,s,c,m);
    yield* useKuangbi(ctx,s,c,p,m);
  }
}
function* onPlayEnd(ctx,s,d){
  const p=ctx.p(s),m=p.turnMarks;
  for(const c of [...pile(p,'kuangbi')])ctx.discard(c);delete m.kuangbi;
  if(ctx.has(s,'秉正'))yield* bingzheng(ctx,s);
  if(ctx.has(s,'说盟'))yield* shuomeng(ctx,s);
  yield* guanwei(ctx,s,d,m);
}
function* onEnd(ctx,s){
  const p=ctx.p(s);
  yield* daiyan(ctx,s,p);
  if(ctx.has(s,'惠民'))yield* huimin(ctx,s);
  yield* yishe(ctx,s,p);
  if(ctx.has(s,'诫训'))yield* jiexun(ctx,s);
  if(ctx.has(s,'登楼'))yield* denglou(ctx,s);
  for(const owner of owners(ctx,'郡兵',s))yield* junbing(ctx,owner,s);
}
function* slashed(ctx,t,d){
  const src=d.source;
  if(d.cancelled)return;
  yield* defendZhuandui(ctx,t,d,src);
  if(d.cancelled)return;
  if(ctx.has(t,'天命'))yield* tianming(ctx,t);
  if(ctx.has(t,'守玺')&&src!==t)yield* shouxi(ctx,t,d);
  yield* kangkai(ctx,t,src);
}
function* damageHooks(ctx,event,s,d){
  const p=ctx.p(s),source=d.source;
  if(event==='beforeDamage'){
    if(ctx.has(s,'安东'))yield* andong(ctx,s,d);
    gongqing(ctx,s,d,source);
    return;
  }
  if(event==='afterDamage'){
    yield* danxin(ctx,s,p);
    if(ctx.has(s,'忘隙'))yield* wangxi(ctx,s,source,d.amount);
    if(ctx.has(s,'布施'))yield* bushi(ctx,s,s,d.amount);
    if(ctx.has(s,'筹策'))yield* chouce(ctx,s,d.amount);
    yield* xianfuDamage(ctx,s,d);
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
    case 'gameStart': yield* chooseXianfu(ctx,s,p); break;
    case 'preparePhase':
      if(has('福绵'))yield* fumian(ctx,s);
      juyi(ctx,s,p);
      break;
    case 'playPhase':yield* onPlayStart(ctx,s);break;
    case 'afterPlayPhase':yield* onPlayEnd(ctx,s,d);break;
    case 'drawPhase':{
      if(p.turnMarks.fumian?.value==='draw'){d.count+=p.turnMarks.fumian.n;delete p.turnMarks.fumian;}
      if(has('恂恂'))yield* xunxun(ctx,s);
      yield* hongyuan(ctx,s,d);
      break;
    }
    case 'afterDrawPhase':if(has('通博'))yield* tongbo(ctx,s);break;
    case 'endPhase':yield* onEnd(ctx,s);break;
    case 'beforeJudgeResult':if(has('缓释'))yield* huanshi(ctx,s,d);if(has('米道'))yield* midao(ctx,s,d);break;
    case 'afterGainCards':
    case 'loseCards':
      clearDeclarations(event,p,d);
      yield* hongde(ctx,s,d);
      if(event==='afterGainCards'&&has('散文'))yield* sanwen(ctx,s,d);
      break;
    case 'cardsDiscarded':yield* discardSkills(ctx,s,d);break;
    case 'useCard':yield* onUsed(ctx,s,d.card);yield* mingzhe(ctx,s,materials(d.card).filter(isRed).length);break;
    case 'respondCard':yield* mingzhe(ctx,s,materials(d.card).filter(isRed).length);break;
    case 'targetsSpecified':yield* tongbanTargets(ctx,s,d);break;
    case 'slashTarget': yield* attackZhuandui(ctx,s,d); break;
    case 'afterSlashTarget':yield* slashed(ctx,s,d);break;
    case 'beforeDamage':case 'afterDamage':case 'afterDealDamage':yield* damageHooks(ctx,event,s,d);break;
    case 'damageLanded':for(const r of ctx.g.starYingshi||[])if(r.target===s&&d.card&&(d.card===r.slash||materials(d.card).some(c=>materials(r.slash).some(v=>c.id===v.id))))r.hit=true;break;
    case 'recovered': yield* xianfuRecovery(ctx,s,d); break;
    case 'maxHpChanged': weizhong(ctx,s,d); break;
    case 'dying':{
      yield* gongao(ctx,s,p);
      yield* qiai(ctx,s,p);
      break;
    }
    case 'pindianCard': yield* selectTianbianCard(ctx,s,d); break;
    case 'pindianRevealed': applyTianbianRank(ctx,d); break;
    case 'respondFinished':case 'cardFinished':yield* xunxian(ctx,s,d);break;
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
