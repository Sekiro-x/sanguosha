import {HEROES,currentSkills} from './roster.mjs';
import {rulesets} from './packs.mjs';
import * as standard from './biaozhun/rules.mjs';
import * as legacy from './legacy-skill-state.mjs';

const providers=[standard,legacy,...rulesets];
function pathsFor(id){
  return [...new Set(['turnMarks.'+id,...providers.flatMap(r=>r.skillState?.[id]||[])])];
}
function readPath(player,path){
  const keys=path.split('.');let owner=player;
  for(const key of keys.slice(0,-1)){owner=owner?.[key];if(owner==null)return {present:false};}
  const key=keys.at(-1);
  return owner!=null&&Object.hasOwn(owner,key)?{present:true,value:structuredClone(owner[key])}:{present:false};
}
function restorePath(player,path,record){
  const keys=path.split('.');let owner=player;
  for(const key of keys.slice(0,-1)){
    if(owner[key]==null){if(!record?.present)return;owner[key]={};}
    owner=owner[key];
  }
  const key=keys.at(-1);
  if(record?.present)owner[key]=structuredClone(record.value);else delete owner[key];
}

// Call before game-start skill grants so acquired skills are distinguishable
// from the skills originally printed on the selected character.
export function rememberInitialSkills(player){
  player.initialSkillIds=Object.keys(currentSkills(player));
}
// Capture declared skill-owned counters after game-start initialization. Never
// snapshot whole players: external debuffs and physical cards are not skill state.
export function captureInitialSkillState(player){
  player.initialSkillIds??=Object.keys(HEROES[player.hero]?.skills||{});
  player.initialSkillState=Object.fromEntries(player.initialSkillIds.map(id=>[
    id,Object.fromEntries(pathsFor(id).map(path=>[path,readPath(player,path)]))
  ]));
}
export function* resetHeroSkills(ctx,seat){
  const p=ctx.p(seat);
  const ids=Object.keys(currentSkills(p)),initial=p.initialSkillIds??Object.keys(HEROES[p.hero]?.skills||{});
  const removed=ids.filter(id=>!initial.includes(id)),restored=ids.filter(id=>initial.includes(id));
  for(const id of ids)for(const path of pathsFor(id))restorePath(p,path,p.initialSkillState?.[id]?.[path]);
  p.extraSkills=(p.extraSkills||[]).filter(id=>!removed.includes(id));
  for(const id of removed){
    if(Object.hasOwn(HEROES[p.hero]?.skills||{},id)&&!p.disabledSkills?.includes(id))(p.disabledSkills??=[]).push(id);
  }
  for(const provider of providers)if(provider.resetSkillState)yield* provider.resetSkillState(ctx,seat,{ids,restored,removed,initial:p.initialSkillState||{}});
  for(const id of removed)yield* ctx.hook('skillLost',seat,{skill:id,reason:'reset'});
  yield* ctx.hook('skillsReset',seat,{restored,removed});
  yield* ctx.flush();
  return {restored,removed};
}
