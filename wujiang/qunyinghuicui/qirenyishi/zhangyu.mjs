import {active,ask,gainSkill,loseSkill,seat,serial} from './shared.mjs';
import {xiangchenPool} from './xiangchen-pool.mjs';
const label=t=>String(t||'').split('：')[0];
const num={'三':3,'四':4,'五':5,'六':6};
export const skillState={qyXiangchen:['marks.qyXiangchenTarget','marks.qyXiangchenLoans','marks.qyXiangchenHistory'],qyMingding:['marks.qyMingding','marks.qyMingdingImmune','marks.qyMingdingTurn']};
function shuffleThree(c,list){const pool=[...list],out=[];while(pool.length&&out.length<3)out.push(pool.splice(c.random(pool.length),1)[0]);return out;}
export function xiangchenCandidates(c,s,t){const hero=c.heroes[c.p(t).hero]||{},hp=hero.startHp??hero.hp??c.p(t).maxHp,kingdom=c.kingdom(t),owned=new Set(Object.entries(c.skillTexts).filter(([id])=>c.has(s,id)).map(([,text])=>label(text))),seen=new Set(),out=[];
 for(const entry of xiangchenPool){const [camp,blood]=entry.group.split('·');if(camp!==kingdom||num[blood?.[0]]!==hp)continue;const h=c.heroes[entry.hero]||Object.values(c.heroes).find(h=>h.wikiPage===entry.hero);if(!h)continue;const id=Object.keys(h.skills).find(id=>label(h.skills[id])===entry.skill),text=id&&h.skills[id];if(!id||owned.has(entry.skill)||seen.has(entry.skill)||/限定技|觉醒技|主公技/.test(text))continue;seen.add(entry.skill);out.push({...entry,id});}
 return out;
}
function clearLoans(c,s){const p=c.p(s);for(const x of p.marks.qyXiangchenLoans||[])if(!x.already)p.extraSkills=(p.extraSkills||[]).filter(id=>id!==x.id);delete p.marks.qyXiangchenLoans;}
function* xiangchen(c,s,activeUse=false){const p=c.p(s),t=yield* seat(c,s,c.alive(),'相谶 · 可选择势力与初始体力技能池对应的角色',true);if(t==null)return;if(activeUse)p.turnMarks.qyXiangchen=true;p.marks.qyXiangchenTarget=t;c.voice(s,'qyXiangchen');if((p.marks.qyXiangchenLoans||[]).length>=3){c.draw(s,1);yield* c.flush();return;}const opts=shuffleThree(c,xiangchenCandidates(c,s,t));if(!opts.length){c.log('相谶对应的已开通正式技能池中没有可获得的新技能。');return;}const id=yield* c.choose(s,'相谶 · 选择获得一个技能',opts.map(x=>({value:x.id,label:x.skill+'（'+x.hero+'）',description:c.skillTexts[x.id]}))),entry=opts.find(x=>x.id===id),already=c.has(s,id);gainSkill(c,s,id);(p.marks.qyXiangchenLoans??=[]).push({...entry,already});const history=p.marks.qyXiangchenHistory??=[];if(!history.some(x=>x.id===id))history.push(entry);}
function* mingding(c,s){const p=c.p(s);if(p.marks.qyMingding||!(yield* ask(c,s,'命定 · 是否回复至1并重定技能？')))return;p.marks.qyMingding=true;p.marks.qyMingdingImmune=true;p.marks.qyMingdingTurn=null;c.voice(s,'qyMingding');yield* c.recover(s,1-p.hp);const history=[...(p.marks.qyXiangchenHistory||[])];clearLoans(c,s);for(const id of Object.keys(c.skillTexts))if(id!=='qyMingding'&&c.has(s,id))loseSkill(c,s,id);c.draw(s,Math.min(5,history.length));for(const x of shuffleThree(c,history))gainSkill(c,s,x.id);yield* c.flush();}
export function activeSkills(c,s){return c.has(s,'qyXiangchen')&&!c.p(s).turnMarks.qyXiangchen?[active('qyXiangchen','相谶')]:[];}
export function* useSkill(c,s,id){if(id!=='qyXiangchen'||!activeSkills(c,s).length)return false;yield* xiangchen(c,s,true);return true;}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='enterPlayPhase')delete p.turnMarks.qyXiangchen;
 if(['damageLanded','recovered','hpLost','qyHpAdjusted'].includes(e))for(const o of c.alive())if(c.has(o,'qyXiangchen')&&(o===s||c.p(o).marks.qyXiangchenTarget===s))yield* xiangchen(c,o);
 if(e==='maxHpChanged'&&p.marks.qyXiangchenLastHp!=null&&p.hp!==p.marks.qyXiangchenLastHp)for(const o of c.alive())if(c.has(o,'qyXiangchen')&&(o===s||c.p(o).marks.qyXiangchenTarget===s))yield* xiangchen(c,o);
 if(['gameStart','damageLanded','recovered','hpLost','qyHpAdjusted','maxHpChanged'].includes(e))p.marks.qyXiangchenLastHp=p.hp;
 if(e==='dying'&&c.has(s,'qyMingding'))yield* mingding(c,s);
 if(e==='beforeDamage'&&p.marks.qyMingdingImmune)d.cancelled=true;
 if(e==='turnBeginning'&&p.marks.qyMingdingImmune&&p.marks.qyMingdingTurn==null)p.marks.qyMingdingTurn=serial(c);
 if(e==='turnEnd'){clearLoans(c,s);if(p.marks.qyMingding&&p.alive)yield* c.loseHp(s,Math.max(0,p.hp));if(p.marks.qyMingdingTurn===serial(c))delete p.marks.qyMingdingImmune;}
 if(e==='beforeDeathCleanup')clearLoans(c,s);
}
