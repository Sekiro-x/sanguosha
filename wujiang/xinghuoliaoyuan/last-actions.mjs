import {cardInfo,isRed} from '../../src/game/cards/index.mjs';
import {held,others,face,voice} from './last-helpers.mjs';
import {guolun,juesi,jixu} from './tiantong/skills.mjs';
import {canSum,duliang,ziyuan,fuman,duanfa,shanxi,kannan} from './tianxiang/skills.mjs';
import {xuehen,zengdao,wengua} from './qisha/skills.mjs';

const allNames=['过论','决死','击虚','督粮','资援','抚蛮','断发','闪袭','戡难','雪恨','赠刀','问卦'];
const limited=new Set(['过论','击虚','督粮','资援','闪袭','雪恨']);
function eligible(ctx,seat,id) {
  const p=ctx.p(seat), m=p.turnMarks;
  const other=others(ctx,seat), own=held(p);
  if(id==='问卦')return !m.问卦 && own.length && ctx.alive().some(i=>ctx.has(i,'问卦'));
  if(!ctx.has(seat,id)||(limited.has(id)&&m[id]))return false;
  switch(id){
    case '过论': return other.some(i=>ctx.p(i).hand.length);
    case '决死': return own.some(c=>face(ctx,seat,c).kind==='sha') && other.some(i=>ctx.inAttackRange(seat,i)&&held(ctx.p(i)).length);
    case '击虚': return p.hp>0 && other.length;
    case '督粮': return other.some(i=>held(ctx.p(i)).length);
    case '资援': return other.length && canSum(p.hand,13);
    case '抚蛮': return own.length && ctx.alive().some(i=>!m.抚蛮?.includes(i));
    case '断发': return (m.断发||0)<p.maxHp && own.some(c=>!isRed(face(ctx,seat,c)));
    case '闪袭': return own.some(c=>isRed(face(ctx,seat,c))&&cardInfo[face(ctx,seat,c).kind].type==='basic') && other.some(i=>ctx.inAttackRange(seat,i)&&held(ctx.p(i)).length);
    case '戡难': return !m.戡难赢 && (m.戡难?.length||0)<p.hp && p.hand.length && other.some(i=>!m.戡难?.includes(i)&&ctx.p(i).hand.length&&ctx.canPindian(seat,i));
    case '雪恨': return own.some(c=>isRed(face(ctx,seat,c))) && ctx.alive().length;
    case '赠刀': return !p.marks.赠刀用 && p.equip.length && other.length;
    default:return false;
  }
}
export function activeSkills(ctx,seat){
  if(!ctx.g.inPlay||ctx.g.turn!==seat||!ctx.p(seat).alive)return [];
  return allNames.filter(id=>eligible(ctx,seat,id)).map(id=>({value:'skill:'+id,label:id}));
}
export function clearPhase(p){
  for(const id of [...allNames,'戡难赢','击虚猜错','击虚额外'])delete p.turnMarks[id];
}

const actions={
  过论:guolun, 决死:juesi, 击虚:jixu,
  督粮:duliang, 资援:ziyuan, 抚蛮:fuman, 断发:duanfa, 闪袭:shanxi, 戡难:kannan,
  雪恨:xuehen, 赠刀:zengdao, 问卦:wengua,
};
export function* useSkill(ctx,seat,id){
  if(!eligible(ctx,seat,id))throw new Error('当前不能发动'+id);
  if(limited.has(id))ctx.p(seat).turnMarks[id]=true;
  if(id!=='问卦')voice(ctx,seat,id);
  yield* actions[id](ctx,seat,id);
  yield* ctx.flush();
}
