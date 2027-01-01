import {cardInfo} from '../../../src/game/cards/index.mjs';
import {active,ask,discard,face,gainRandom,gainSkill,give,loseSkill,many,materials,named,nonlocked,others,own,owners,pick,seat,serial,turn} from '../shared.mjs';
import {huatuoPool} from './huatuo-pool.mjs';
import {huandaoClassicPool} from './huandao-classic-pool.mjs';
import {classicRuleFor} from './classic-registry.mjs';
export const skillState={swJingyu:['marks.swJingyu'],swLvxin:[],swHuandao:['marks.swHuandao'],swYinzhi:['marks.swYinzhiCounts'],swKeming:[]};
const baseName=n=>n.replace(/^(?:界|SP|神|谋|武|威|乐|星)/,'').replace(/^卧龙诸葛亮$/,'诸葛亮');
const heldIds=(c,s)=>[...new Set([...Object.keys(c.heroes[c.p(s).hero]?.skills||{}),...(c.p(s).extraSkills||[])])].filter(id=>!c.p(s).disabledSkills?.includes(id));
const normalize=t=>String(t||'').replace(/^[^：]*：/,'').replace(/[\s，,。；;：:①②③④⑤•【】「」“”]/g,'');
const versionOf=(hero,h)=>/^界/.test(h?.displayName||h?.wikiPage||hero)?{edition:'jie',version:'界限突破'}:hero===baseName(hero)?{edition:'classic',version:'经典'}:{edition:'variant',version:h?.displayName||hero};
const versionLabel=(c,entry)=>named(c,entry.id)+'（'+entry.version+'）';
export function huandaoCandidates(c,s){const base=baseName(c.p(s).hero),pool=huatuoPool[base],held=heldIds(c,s),eligible=[];const siblings=Object.entries(c.heroes).filter(([hero])=>baseName(hero)===base);
 const add=entry=>{const skill=named(c,entry.id);if(!entry.text||held.some(k=>k===entry.id||named(c,k)===skill&&normalize(c.skillTexts[k])===normalize(entry.text)))return;if(!eligible.some(x=>x.id===entry.id))eligible.push({...entry,label:versionLabel(c,entry)});};
 for(const[hero,h]of siblings)for(const[id,text]of Object.entries(h.skills||{})){const skill=named(c,id);if(pool&&!pool.some(e=>e.split(/[/*]/)[0]===skill))continue;if(!pool&&hero!==base)continue;add({hero,id,text,...versionOf(hero,h)});}
 // The source omits groups that consist only of the standard and Jie editions.
 // Keep their differing classic rules available even when the roster displays Jie.
 if(!pool)for(const entry of huandaoClassicPool)if(entry.hero===base&&c.heroes[entry.hero])add({...entry,text:c.skillTexts[entry.id],version:'经典'});
 // The published table explicitly lists some awakening-derived skills.
 if(pool)for(const ref of pool){const skill=ref.split(/[/*]/)[0];if(eligible.some(x=>named(c,x.id)===skill)||held.some(id=>named(c,id)===skill))continue;const candidates=Object.entries(c.skillTexts).filter(([id,text])=>!id.startsWith('swClassic')&&named(c,id)===skill);if(candidates.length===1)add({hero:base,id:candidates[0][0],text:candidates[0][1],edition:ref.includes('*界限')?'jie':'derived',version:ref.includes('*界限')?'界限突破':'技能池'});}
 return eligible;
}
export function skillDisabled(c,s,id){return !!c.p(s).marks.swYinzhiSeal&&nonlocked(c,id);}
export function cardAllowed(c,s,k,mode){const m=c.p(s).marks.swYinzhiRestriction;return !(m&&c.g.turn===s&&materials(k).some(k=>!turn(c,s).swGained?.includes(k.id)));}
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'swLvxin')&&!p.turnMarks.swLvxin&&p.hand.length&&others(c,s).length)a.push(active('swLvxin','滤心'));if(c.has(s,'swHuandao')&&!p.marks.swHuandao&&others(c,s).length)a.push(active('swHuandao','寰道'));if(c.has(s,'swYinzhi')&&!p.turnMarks.swYinzhi&&others(c,s).length)a.push(active('swYinzhi','阴鸷'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;const p=c.p(s);
 if(id==='swLvxin'){const t=yield* seat(c,s,others(c,s),'滤心 · 选择其他角色'),k=yield* pick(c,s,p.hand,'滤心 · 交给其一张手牌'),kind=face(c,s,k).kind,a=yield* c.choose(s,'滤心 · 选择摸牌或弃牌',[{value:'draw',label:'令其摸至多五轮数张牌'},{value:'discard',label:'令其随机弃置至多五轮数张手牌'}]);p.turnMarks[id]=true;c.voice(s,id);give(c,s,t,[k]);yield* c.flush();let ks=[];if(a==='draw')ks=c.draw(t,Math.min(5,c.g.round));else for(let i=0;i<Math.min(5,c.g.round);i++){const valid=c.p(t).hand.filter(k=>c.canDiscard(t,t,k));if(!valid.length)break;const k=valid[c.random(valid.length)];ks.push(face(c,t,k));c.discard(k,t);}if(ks.some(k=>k.kind===kind))(c.p(t).marks.swLvxin??=[]).push(a==='draw'?1:-1);yield* c.flush();}
 if(id==='swHuandao'){p.marks[id]=true;c.voice(s,id);const t=yield* seat(c,s,others(c,s),'寰道 · 令另一名角色复原武将牌'),q=c.p(t);if(q.flipped)yield* c.turnOver(t);if(q.linked)c.setLinked(t,false);yield* c.flush();const pool=huandaoCandidates(c,t);if(pool.length&&(yield* ask(c,t,'寰道 · 是否随机获得同名武将池的一个技能？'))){const entry=pool[c.random(pool.length)];gainSkill(c,t,entry.id);c.log(c.name(t)+'获得了'+entry.label+'。');const old=heldIds(c,t).filter(id=>id!==entry.id);if(old.length){const lost=yield* c.choose(t,'寰道 · 选择失去一个其他技能',old.map(value=>({value,label:named(c,value)+(value.startsWith('swClassic')?'（经典）':'')})));loseSkill(c,t,lost);}}}
 if(id==='swYinzhi'){const t=yield* seat(c,s,others(c,s),'阴鸷 · 选择其他角色'),n=Math.min(3,((p.marks.swYinzhiCounts??={})[t]||0)+1);p.marks.swYinzhiCounts[t]=n;p.turnMarks[id]=true;c.voice(s,id);c.p(t).marks.swYinzhiSeal={owner:s,n};c.p(t).marks.swYinzhiRestriction={owner:s};c.draw(s,n);yield* c.flush();}
 return true;
}
const kemingFixed=[['曹操','奸雄'],['曹丕','放逐'],['曹冲','称象'],['神曹操','归心'],['曹叡','恢拓'],['曹髦','潜龙'],['曹媛','妩艳'],['曹金玉','隅泣'],['曹植','酒诗']];
const sourceHurtSkills=(c,source)=>heldIds(c,source).filter(id=>/受到[^。；]*伤害后/.test(c.skillTexts[id]||''));
export function kemingCandidates(c,s,source){const own=sourceHurtSkills(c,source);if(own.length)return own.map(id=>({hero:Object.entries(c.heroes).find(([hero,h])=>Object.hasOwn(h.skills||{},id))?.[0]||c.p(source).hero,id,text:c.skillTexts[id]}));return kemingFixed.map(([hero,label])=>{if(label==='酒诗')return {hero,id:'swClassicJiushi',text:c.skillTexts.swClassicJiushi};const h=c.heroes[hero],id=Object.keys(h?.skills||{}).find(id=>named(c,id)===label);return id?{hero,id,text:c.skillTexts[id]}:null;}).filter(Boolean);}
function* keming(c,s,d){if(!d.source&&d.source!==0||d.source===s)return;const pool=kemingCandidates(c,s,d.source);if(!pool.length||!(yield* ask(c,s,'刻名 · 是否发动伤害来源的受伤技或随机曹氏受伤技？')))return;c.voice(s,'swKeming');const sourceHas=sourceHurtSkills(c,d.source).length;let selected;if(sourceHas){const id=yield* c.choose(s,'刻名 · 选择发动的受伤技能',pool.map(x=>({value:x.id,label:named(c,x.id)+(x.id.startsWith('swClassic')?'（经典）':'')})));selected=pool.find(x=>x.id===id);}else selected=pool[c.random(pool.length)];if(!selected)return;const was=heldIds(c,s).includes(selected.id);if(!was)gainSkill(c,s,selected.id);const scoped=Object.create(c);scoped.g={...c.g};scoped.has=(seat,id)=>seat===s&&id===selected.id&&c.p(s).alive;const eventData={...d},classic=classicRuleFor(selected.id),modules=classic?[classic]:c.rulesForHero(selected.hero);try{for(const module of modules)if(module.heroHook)yield* module.heroHook(scoped,'afterDamage',s,eventData);yield* c.flush();}finally{if(!was)c.p(s).extraSkills=(c.p(s).extraSkills||[]).filter(id=>id!==selected.id);}}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='beforeDamage'&&c.has(s,'swKeming'))d.swClassicJiushiWasFlipped=!!p.flipped;
 if(e==='skillActivated'){
  for(const o of owners(c,'swJingyu'))if(d.skill!=='swJingyu'){const q=c.p(o);if(q.marks.swJingyu?.round!==c.g.round)q.marks.swJingyu={round:c.g.round,ids:[]};if(!q.marks.swJingyu.ids.includes(d.skill)){q.marks.swJingyu.ids.push(d.skill);c.voice(o,'swJingyu');c.draw(o,1);yield* c.flush();}}
  if(p.marks.swLvxin?.length){const effects=p.marks.swLvxin;delete p.marks.swLvxin;for(const n of effects)if(p.alive){if(n>0)yield* c.recover(s,1);else yield* c.loseHp(s,1);}}
 }
 if(e==='afterGainCards')(turn(c,s).swGained??=[]).push(...(d.cards||[]).map(k=>k.id));
 if(e==='turnBeginning')delete p.marks.swYinzhiSeal;
 if((e==='useCard'||e==='respondCard'&&!d.forUse)&&d.fromHand&&p.marks.swYinzhiSeal){const {owner,n}=p.marks.swYinzhiSeal;if(c.p(owner)?.alive){c.voice(owner,'swYinzhi');c.draw(owner,n);yield* c.flush();}}
 if(e==='damageFinished'&&d.source!=null){const q=c.p(d.source);if(q.marks.swYinzhiRestriction?.owner===s)delete q.marks.swYinzhiRestriction;if(c.has(d.source,'swKeming')&&d.source!==s)(p.marks.swKemingWatch??=[]).push(d.source);}
 if(e==='afterDamage'&&c.has(s,'swKeming'))yield* keming(c,s,d);
 if(e==='skillResolutionFinished'&&p.marks.swKemingWatch?.length&&['准备阶段','结束阶段','出牌阶段'].includes(d.phase)&&/准备阶段|结束阶段|出牌阶段/.test(c.skillTexts[d.skill]||'')){
  const watchers=[...new Set(p.marks.swKemingWatch)];delete p.marks.swKemingWatch;const cards=[...(d.draws||[]).filter(x=>x.seat===s).flatMap(x=>x.cards),...(d.uses||[]).filter(x=>x.seat===s).map(x=>x.card)].slice(0,5);for(const o of watchers)if(cards.length&&c.has(o,'swKeming')&&(yield* ask(c,o,'刻名 · 是否获得此技能摸到或使用的同名牌？'))){c.voice(o,'swKeming');for(const k of cards)yield* gainRandom(c,o,q=>q.kind===k.kind);}
 }
}
