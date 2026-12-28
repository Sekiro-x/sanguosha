import { pingjianPool } from './pingjian-pool.mjs';
import { ask } from '../../yijiangchengming/shared.mjs';

const label=text=>String(text||'').split('：')[0];
const textFor=(c,id)=>c.skillTexts?.[id]||Object.values(c.heroes).map(h=>h.skills?.[id]).find(Boolean)||'';
export function clearPingjian(c,s,expected=null) {
  const p=c.p(s),loan=p.marks.qyPingjianLoan;
  if(!loan || expected&&loan!==expected)return;
  if(!loan.alreadyHeld)p.extraSkills=(p.extraSkills||[]).filter(id=>id!==loan.id);
  delete p.marks.qyPingjianLoan;
}
export function pingjianCandidates(c,s,timing) {
  const used=c.p(s).marks.qyPingjianUsed||[];
  const eligible=[];
  for(const entry of pingjianPool[timing]||[]) {
    const hero=c.heroes[entry.hero];
    if(!hero||used.includes(entry.skill))continue;
    let id;
    // The Wiki explicitly keeps 苦肉 at its classic version, even after breaking through.
    if(entry.skill==='苦肉'&&textFor(c,'kurou'))id='kurou';
    else id=Object.keys(hero.skills||{}).find(k=>label(hero.skills[k])===entry.skill);
    if(!id)continue;
    const modules=c.rulesForHero?.(entry.hero,id)||[];
    if(timing!=='play'&&!modules.some(r=>typeof r.heroHook==='function'))continue;
    eligible.push({...entry,id,modules});
  }
  return eligible;
}
function chooseThree(c,candidates) {
  const pool=[...candidates],chosen=[];
  while(pool.length&&chosen.length<3)chosen.push(pool.splice(c.random?c.random(pool.length):0,1)[0]);
  return chosen;
}
export function* pingjian(c,s,timing,data={}) {
  const available=pingjianCandidates(c,s,timing);
  if(!available.length)return false;
  if(timing!=='play'&&!(yield* ask(c,s,'评荐 · 从当前时机技能池抽取三个技能？')))return false;
  clearPingjian(c,s);
  if(timing==='play')c.p(s).turnMarks.qyPingjian=true;
  const choices=chooseThree(c,available);
  c.voice(s,'qyPingjian');
  const answer=yield* c.choose(s,'评荐 · 选择获得一个技能',choices.map(entry=>({
    value:entry.id,label:entry.skill+'（'+entry.hero+'）',description:textFor(c,entry.id)
  })));
  const selected=choices.find(entry=>entry.id===answer);
  if(!selected)return false;
  (c.p(s).marks.qyPingjianUsed??=[]).push(selected.skill);
  const alreadyHeld=c.p(s).extraSkills?.includes(selected.id)||!!c.heroes[c.p(s).hero]?.skills?.[selected.id];
  if(!alreadyHeld)(c.p(s).extraSkills??=[]).push(selected.id);
  const loan={id:selected.id,label:selected.skill,hero:selected.hero,timing,alreadyHeld,consumed:false};
  c.p(s).marks.qyPingjianLoan=loan;
  if(timing==='play')return true;
  // Re-dispatch only the source hero's module, with ownership tests scoped to the
  // selected skill. Context methods keep their original bindings, so damage,
  // movement and nested reaction events still use the real table's abilities.
  const scoped=Object.create(c);
  scoped.has=(owner,id)=>owner===s&&id===selected.id&&c.has(owner,id);
  const eventData={...data};
  // A loan ends after one invocation; per-point damaged skills must not loop over
  // all points in the original damage and produce several borrowed invocations.
  if(timing==='afterDamage'&&/每(?:当)?[^。；]*受到(?:一|1)点伤害/.test(textFor(c,selected.id)))eventData.amount=1;
  try {
    for(const module of selected.modules)if(module.heroHook)yield* module.heroHook(scoped,timing,s,eventData);
    yield* c.flush();
  } finally {clearPingjian(c,s,loan);}
  return true;
}
export function* pingjianHook(c,event,s,data={}) {
  const p=c.p(s);
  if(event==='enterPlayPhase')delete p.turnMarks.qyPingjian;
  if((event==='endPhase'||event==='afterDamage')&&c.has(s,'qyPingjian'))yield* pingjian(c,s,event,data);
  if(event==='skillActivated'&&p.marks.qyPingjianLoan) {
    const loan=p.marks.qyPingjianLoan;
    if(data.skill===loan.id||data.skill===loan.label)loan.consumed=true;
  }
  if(event==='playActionFinished'&&p.marks.qyPingjianLoan?.consumed)clearPingjian(c,s);
  if(event==='afterPlayPhase'||event==='turnFinished'||event==='beforeDeathCleanup')clearPingjian(c,s);
}
