import * as strategy from './strategy.mjs';
import * as territory from './territory.mjs';
import * as warriors from './warriors.mjs';
import * as social from './social.mjs';
import * as dianwei from './dianwei.mjs';
import * as simple from './classic-simple.mjs';
import * as annual from './classic-annual.mjs';
import * as advanced from './classic-advanced.mjs';
import * as huandaoAdvanced from './classic-huandao-advanced.mjs';
import * as huandaoSimple from './classic-huandao-simple.mjs';
import * as huandaoAnnual from './classic-huandao-annual.mjs';
export {heroes} from './roster.mjs';
const modules=[strategy,territory,warriors,social,dianwei,simple,annual,advanced,huandaoAdvanced,huandaoSimple,huandaoAnnual];
export const extraSkillTexts=Object.assign({},...modules.map(m=>m.extraSkillTexts||{}));
export const skillState=Object.assign({},...modules.map(m=>m.skillState||{}));
export const activeSkills=(c,s)=>modules.flatMap(m=>m.activeSkills?.(c,s)||[]);
export function* useSkill(c,s,id){for(const m of modules)if(m.activeSkills?.(c,s).some(x=>x.value==='skill:'+id))return yield* m.useSkill(c,s,id);return false;}
export const respondOptions=(c,s,k,o)=>modules.flatMap(m=>m.respondOptions?.(c,s,k,o)||[]);
export function* respondSkill(c,s,k,v,o){for(const m of modules)if(m.respondOptions?.(c,s,k,o).some(x=>x.value===v))return yield* m.respondSkill(c,s,k,v,o);return null;}
export function* heroHook(c,e,s,d={}){for(const m of modules)if(m.heroHook){if(c.withRuleResolution)yield* c.withRuleResolution(()=>m.heroHook(c,e,s,d));else yield* m.heroHook(c,e,s,d);}}
export const effectiveCard=(c,s,k,z)=>modules.reduce((k,m)=>m.effectiveCard?.(c,s,k,z)??k,k);
export const skillDisabled=(c,s,id)=>modules.some(m=>m.skillDisabled?.(c,s,id));
export const grantsSkill=(c,s,id)=>modules.some(m=>m.grantsSkill?.(c,s,id));
export const cardAllowed=(c,s,k,mode)=>modules.every(m=>m.cardAllowed?.(c,s,k,mode)!==false);
export const cardTargetAllowed=(c,s,t,k)=>modules.every(m=>m.cardTargetAllowed?.(c,s,t,k)!==false);
export const canDiscard=(c,s,t,k)=>modules.every(m=>m.canDiscard?.(c,s,t,k)!==false);
export const ignoresCardDistance=(c,s,t,k)=>modules.some(m=>m.ignoresCardDistance?.(c,s,t,k));
export const ignoreSlashRange=(c,s,t,k)=>modules.some(m=>m.ignoreSlashRange?.(c,s,t,k));
export const ignoresCardLimit=(c,s,t,k)=>modules.some(m=>m.ignoresCardLimit?.(c,s,t,k));
export const armorIgnored=(c,s,t,k)=>modules.some(m=>m.armorIgnored?.(c,s,t,k));
export const handLimitBonus=(c,s)=>modules.reduce((v,m)=>v+(m.handLimitBonus?.(c,s)||0),0);
export const rangeBonus=(c,s)=>modules.reduce((v,m)=>v+(m.rangeBonus?.(c,s)||0),0);
export const distanceBonus=(c,s,t)=>modules.reduce((v,m)=>v+(m.distanceBonus?.(c,s,t)||0),0);
export const shaLimitBonus=(c,s)=>modules.reduce((v,m)=>v+(m.shaLimitBonus?.(c,s)||0),0);
export const extraSlashTargets=(c,s,k)=>modules.reduce((v,m)=>v+(m.extraSlashTargets?.(c,s,k)||0),0);
export const fixedMaxHp=(c,s)=>modules.map(m=>m.fixedMaxHp?.(c,s)).find(Number.isFinite);
export const fixedDistance=(c,s,t)=>modules.map(m=>m.fixedDistance?.(c,s,t)).find(Number.isFinite);
export const equipmentCapacity=(c,s,slot)=>modules.map(m=>m.equipmentCapacity?.(c,s,slot)).find(Number.isFinite);
export function publicState(g,p){const m=p.marks,sub=modules.map(x=>x.publicState?.(g,p)).filter(Boolean);return {marks:[...sub.flatMap(x=>x.marks||[]),...(m.swHuang?['黄 '+m.swHuang]:[]),...(m.swTianren?['天任 '+m.swTianren]:[]),...(m.swLin?['凛 '+m.swLin]:[]),...(m.swQing?['擎 '+m.swQing]:[]),...(m.swDeath?['死 '+m.swDeath]:[]),...(m.swAreas||[]).map(a=>'副区域·'+({fertile:'丰田',canal:'清渠',mountain:'峻山'}[a]))],piles:[...sub.flatMap(x=>(x.piles||[]).map(pile=>({...pile,label:pile.label||pile.name}))),...[['swMing','溟'],['swClassicNi','逆'],['swClassicChun','醇'],['swClassicChou','酬'],['swClassicZhenweiCards','镇卫待还']].filter(([k])=>p.piles[k]?.length).map(([key,label])=>({label,cards:p.piles[key]}))]};}
