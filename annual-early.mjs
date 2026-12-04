import * as first from './annual-2011.mjs';
import * as second from './annual-2012.mjs';

export {effectiveCard} from './annual-2011.mjs';
export {rangeBonus, extraSlashTargets, handLimitBonus} from './annual-2012.mjs';

export const extraSkillTexts={...second.extraSkillTexts,荐言:'荐言：出牌阶段选择牌的类别或颜色，每种方式各限一次。随机亮出牌堆中符合条件的一张牌，令一名男性角色获得。'};

export function activeSkills(ctx,seat){
  return [...first.activeSkills(ctx,seat), ...second.activeSkills(ctx,seat)];
}
export function* useSkill(ctx,seat,id){
  const rules=first.activeSkills(ctx,seat).some(o=>o.value==='skill:'+id)?first:second;
  return yield* rules.useSkill(ctx,seat,id);
}
export function* heroHook(ctx,event,seat,data){
  yield* first.heroHook(ctx,event,seat,data);
  yield* second.heroHook(ctx,event,seat,data);
}
export function respondOptions(ctx,seat,kind,opts){
  return [...first.respondOptions(ctx,seat,kind,opts),...second.respondOptions(ctx,seat,kind,opts)];
}
export function* respondSkill(ctx,seat,kind,value,opts){
  const rules=first.respondOptions(ctx,seat,kind,opts).some(o=>o.value===value)?first:second;
  return yield* rules.respondSkill(ctx,seat,kind,value,opts);
}
export const cardAllowed=(...args)=>first.cardAllowed(...args)!==false&&second.cardAllowed(...args)!==false;
export const armorIgnored=(...args)=>first.armorIgnored(...args)||second.armorIgnored(...args);
export const ignoresCardDistance=(...args)=>first.ignoresCardDistance(...args)||second.ignoresCardDistance(...args);
export const ignoresCardLimit=(...args)=>first.ignoresCardLimit(...args)||second.ignoresCardLimit(...args);
export const shaLimitBonus=(...args)=>first.shaLimitBonus(...args)+second.shaLimitBonus(...args);
export function publicState(g,p,viewer){
  const a=first.publicState(g,p,viewer),b=second.publicState(g,p,viewer);
  return {marks:[...a.marks,...b.marks],piles:[...a.piles,...b.piles]};
}
