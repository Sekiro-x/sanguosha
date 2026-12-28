import * as basic from './basic.mjs';
import * as divination from './divination.mjs';
import * as warriors from './warriors.mjs';
import * as taoists from './taoists.mjs';
import * as puyuan from './puyuan.mjs';
import * as zhangyu from './zhangyu.mjs';
export {heroes} from './roster.mjs';
export {xiangchenCandidates} from './zhangyu.mjs';
const modules=[basic,divination,warriors,taoists,puyuan,zhangyu];
export const extraSkillTexts=Object.assign({},...modules.map(x=>x.extraSkillTexts));
export const skillState=Object.assign({},...modules.map(x=>x.skillState));
export const grantsSkill=(c,s,id)=>modules.some(x=>x.grantsSkill?.(c,s,id));
export const activeSkills=(c,s)=>modules.flatMap(x=>x.activeSkills?.(c,s)||[]);
export function* useSkill(c,s,id){for(const m of modules)if(m.useSkill&&(yield* m.useSkill(c,s,id)))return true;return false;}
export function* heroHook(c,e,s,d={}){for(const m of modules)if(m.heroHook)yield* m.heroHook(c,e,s,d);}
export const effectiveCard=(c,s,k,area)=>warriors.effectiveCard(c,s,k,area);
export const fixedRange=warriors.fixedRange;
export const ignoresCardLimit=warriors.ignoresCardLimit;
export const respondOptions=warriors.respondOptions;
export const respondSkill=warriors.respondSkill;
export const handLimitBonus=taoists.handLimitBonus;
export const shaLimitBonus=puyuan.shaLimitBonus;
export function publicState(g,p){return {marks:[...(p.piles.qyZhou?.length?['咒']:[]),...(p.piles.qyJi?.length?['基×'+p.piles.qyJi.length]:[]),...(p.piles.qyFo?.length?['佛宗×'+p.piles.qyFo.length]:[]),...(p.marks.qyDragon?.length?['龙印']:[]),...(p.marks.qyPhoenix?.length?['凤印']:[]),...(p.marks.qyDan?['丹血×'+((p.marks.qyDan.red||0)+(p.marks.qyDan.black||0))]:[]),...(p.marks.qyJianchu?['剑出已觉醒']:[]),...(p.marks.qyZhafuUsed?['札符已用']:[]),...(p.marks.qyMingding?['命定已用']:[]),...(p.marks.qyJiandaoBonus?['剑道杀伤害+'+p.marks.qyJiandaoBonus]:[])]};}

for(const id of ["qyLiren", "qyJianchu", "qyJianjie", "qyChenghao", "qyYinshi", "qyTianyun", "qyYuyan", "qyWumei", "qyZhanmeng", "qyZhoufu", "qyYingbing", "qyXiangchen", "qyMingding", "qyXiangmian", "qyTianji", "qyFanyin", "qyPeiqi", "qyShifeng", "qyJiandao", "qyCansi", "qyFozong", "qyTuiyan", "qyBusuan", "qyMingjie", "qyGongtu", "qyHangzhu", "qyLianhua", "qyZhafu", "qyTianjiang", "qyZhuren", "qyTongguan", "qyMengjie"])skillState[id]??=[];
