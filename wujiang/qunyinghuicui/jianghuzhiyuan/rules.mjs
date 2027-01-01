import {cardInfo,damage,equipmentSlot,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,many,manySeats,others,own,owners,perTurn,pick,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
import {dunshiOfficialPool} from './roster.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const color=k=>isRed(k)?'red':['spade','club'].includes(k.suit)||k.color==='black'?'black':null;
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const horse=k=>['offhorse','defhorse'].includes(equipmentSlot(k));
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const slots={weapon:'武器栏',armor:'防具栏',offhorse:'进攻坐骑栏',defhorse:'防御坐骑栏',treasure:'宝物栏',judge:'判定区'};
const disabled=p=>[...(p.disabledSlots||[]),...(p.judgeDisabled?['judge']:[])];
const grant=(p,id)=>{if(!(p.extraSkills??=[]).includes(id))p.extraSkills.push(id);};
function ids(c,s){return [...new Set([...Object.keys(c.heroes[c.p(s).hero]?.skills||{}),...c.p(s).extraSkills||[],...c.p(s).skills||[]])].filter(id=>!c.p(s).disabledSkills?.includes(id));}
function* randomGain(c,s,predicate,n=1){const out=[];for(let i=0;i<n;i++){const pool=[...c.g.deck,...c.g.discard].filter(predicate);if(!pool.length)break;const k=pool[c.random(pool.length)];c.remove(k);out.push(k);}c.gain(s,...out);yield* c.flush();return out;}
export const extraSkillTexts={jhJizhi:'集智：当你使用一张非转化的普通锦囊牌时，你可以摸一张牌。',jhLequan:'乐泉：结束阶段，你可以弃置一张方块牌，回复1点体力。',jhHuoxi:'藿溪：结束阶段，你可以弃置一张红桃牌，摸两张牌。',jhZhangqi:'瘴气：锁定技，结束阶段，你选择一项：1.弃置一张黑桃牌；2.失去1点体力。',jhYunxiang:'芸香：①结束阶段，你可以弃置一张梅花牌，获得1个“芸香”标记；②当你受到伤害时，你可以移去所有“芸香”标记，令此伤害-X（X为移去的标记数）。'};
export function activeSkills(c,s){const p=c.p(s),out=[];
 if(c.has(s,'jhZangmao')&&(p.turnMarks.jhZangmao||0)<3){
  if(costs(c,s).some(k=>face(c,s,k).suit==='diamond'))out.push(active('jhZangmao/discard','驵贸 · 弃方块换坐骑'));
  if(own(p).some(k=>face(c,s,k).suit==='diamond')&&others(c,s).some(t=>c.p(t).equip.some(horse)))out.push(active('jhZangmao/give','驵贸 · 交方块获取坐骑'));
  if(own(p).some(k=>horse(face(c,s,k))&&others(c,s).some(t=>c.canEquip(t,face(c,s,k)))))out.push(active('jhZangmao/place','驵贸 · 置入坐骑换手牌'));
 }
 if(ready(c,s,'jhShandao')&&c.alive().some(t=>field(c,s,t,{gain:true,judge:true}).length))out.push(active('jhShandao','善刀'));
 if(ready(c,s,'jhMidu'))out.push(active('jhMidu','弥笃'));
 if(ready(c,s,'jhJiezhen')&&others(c,s).length)out.push(active('jhJiezhen','解阵'));
 if(c.has(s,'jhDunshi')&&!perTurn(c,s).jhDunshi)for(const kind of ['sha','tao','jiu'])if(!p.marks.jhDunshiDeleted?.includes(kind)&&playable(c,s,virtual(kind)))out.push(active('jhDunshi/'+kind,'遁世 · '+cardInfo(kind).name));
 return out;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(o=>o.value==='skill:'+id))return false;const[key,arg]=id.split('/');
 if(key==='jhDunshi'){yield* useCard(c,s,virtual(arg),{cancellable:true,confirmUse:function*(){startDunshi(c,s,arg);return true;}});return true;}
 c.voice(s,key);if(key==='jhZangmao'){c.p(s).turnMarks.jhZangmao=(c.p(s).turnMarks.jhZangmao||0)+1;yield* zangmao(c,s,arg);}else{c.p(s).turnMarks[key]=true;if(key==='jhShandao')yield* shandao(c,s);if(key==='jhMidu')yield* midu(c,s);if(key==='jhJiezhen')yield* jiezhen(c,s);}yield* c.flush();return true;
}
function* binji(c,s){if(!(yield* ask(c,s,'镔济 · 摸三张牌，然后可交给至多三名角色各一张牌？')))return;c.voice(s,'jhBinji');c.draw(s,3);yield* c.flush();const targets=yield* manySeats(c,s,others(c,s),'镔济 · 选择接收标记牌的角色',Math.min(3,own(c.p(s)).length));
 for(const t of targets){const k=yield* pick(c,s,own(c.p(s)),'镔济 · 交给'+c.name(t)+'一张牌');if(!k)break;give(c,s,t,[k]);(c.p(t).marks.jhBinji??=[]).push({owner:s,id:k.id});yield* c.flush();}
}
function* zangmao(c,s,type){const p=c.p(s);
 if(type==='discard'){const pool=costs(c,s).filter(k=>face(c,s,k).suit==='diamond'),cards=yield* many(c,s,pool,'驵贸 · 弃置任意张方块牌',1,pool.length);discard(c,cards,s);yield* c.flush();yield* randomGain(c,s,horse,cards.length);}
 if(type==='give'){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).equip.some(horse)),'驵贸 · 选择拥有坐骑的角色'),k=yield* pick(c,s,own(p).filter(k=>face(c,s,k).suit==='diamond'),'驵贸 · 交给其一张方块牌');give(c,s,t,[k]);yield* c.flush();const mount=yield* pick(c,s,c.p(t).equip.filter(horse),'驵贸 · 获得其一张坐骑牌');if(mount)give(c,t,s,[mount],s);yield* c.flush();}
 if(type==='place'){const mount=yield* pick(c,s,own(p).filter(k=>horse(face(c,s,k))&&others(c,s).some(t=>c.canEquip(t,face(c,s,k)))),'驵贸 · 选择置入的坐骑'),t=yield* seat(c,s,others(c,s).filter(t=>c.canEquip(t,face(c,s,mount))),'驵贸 · 选择置入的装备区'),slot=equipmentSlot(face(c,s,mount));for(const old of c.p(t).equip.filter(k=>equipmentSlot(k)===slot))c.discard(old,t);c.remove(mount,s);c.placeFieldCard(t,'equip',mount);yield* c.flush();const n=Math.min(2,c.p(t).hand.length);give(c,t,s,yield* many(c,t,c.p(t).hand,'驵贸 · 交给其两张手牌（不足全给）',n,n));yield* c.flush();}
}
function camp(c,s){const role=c.p(s).role;if(['主公','忠臣'].includes(role))return'主忠';if(role==='内奸'||c.g.mode==='duel')return'独立'+s;return role||c.kingdom(s);}
function* huagui(c,s){const groups={};for(const t of c.alive())groups[camp(c,t)]=(groups[camp(c,t)]||0)+1;const max=Math.max(...Object.values(groups)),targets=yield* manySeats(c,s,others(c,s),'化归 · 秘密选择至多'+max+'名其他角色',max);if(!targets.length)return;c.voice(s,'jhHuagui');
 const offers=new Map(targets.filter(t=>own(c.p(t)).length).map(t=>[t,own(c.p(t)).flatMap(k=>[{value:'give:'+k.id,card:k.id,label:'交给王烈 '+c.label(face(c,t,k))},{value:'show:'+k.id,card:k.id,label:'展示 '+c.label(face(c,t,k))}])])),answers=yield* c.chooseSimultaneous('化归 · 秘密选择交牌或展示牌及对应的牌',offers,{hideParticipants:true}),bySeat=new Map(answers.map(v=>[v.seat,v.value]));
 const decisions=targets.map(t=>{const value=bySeat.get(t);if(!value)return{t,kind:'empty'};const at=value.indexOf(':'),kind=value.slice(0,at),k=own(c.p(t)).find(k=>k.id===value.slice(at+1));return k?{t,kind,card:k}:{t,kind:'empty'};});
 const allShown=decisions.every(v=>v.kind==='show');for(const decision of decisions){if(!decision.card)continue;if(decision.kind==='show')show(c,decision.t,[face(c,decision.t,decision.card)]);if(decision.kind==='give'||allShown)give(c,decision.t,s,[decision.card]);}yield* c.flush();
}
function* shandao(c,s){const targets=yield* manySeats(c,s,c.alive().filter(t=>field(c,s,t,{gain:true,judge:true}).length),'善刀 · 选择任意有牌角色，各取一张置顶',c.alive().length,1),cards=[];
 for(const t of c.order(c.g.turn).filter(t=>targets.includes(t))){const k=yield* zone(c,s,t,'善刀 · 将区域内一张牌置于牌堆顶',{gain:true,judge:true});if(k){cards.push(k);c.remove(k,s);c.g.deck.push(c.printed(k));}}yield* c.flush();
 const harvest={...virtual('wugu'),jhTargets:targets};if(targets.some(t=>playable(c,s,harvest,{target:t,singleTarget:true,noLimit:true})))yield* useCard(c,s,harvest,{target:targets[0],singleTarget:true,noLimit:true});
 const remaining=others(c,s).filter(t=>!targets.includes(t)),arrows={...virtual('wanjian'),jhTargets:remaining};if(remaining.length&&playable(c,s,arrows,{target:remaining[0],singleTarget:true,noLimit:true}))yield* useCard(c,s,arrows,{target:remaining[0],singleTarget:true,noLimit:true});
}
function* midu(c,s){const p=c.p(s),off=disabled(p),on=Object.keys(slots).filter(k=>!off.includes(k)),options=[];if(on.length)options.push({value:'abolish',label:'废除任意场上区域并令角色摸等量牌'});if(off.length)options.push({value:'restore',label:'恢复一个区域并获得活墨至下回合'});if(!options.length)return;const choice=yield* c.choose(s,'弥笃 · 选择效果',options);
 if(choice==='restore'){const slot=yield* c.choose(s,'弥笃 · 恢复一个区域',off.map(k=>({value:k,label:slots[k]})));if(slot==='judge')p.judgeDisabled=false;else p.disabledSlots=p.disabledSlots.filter(k=>k!==slot);if(!c.has(s,'活墨')){p.marks.jhMiduInk=true;grant(p,'活墨');}}
 else{const selected=[];while(selected.length<on.length){const pool=on.filter(k=>!selected.includes(k)).map(k=>({value:k,label:slots[k]}));if(selected.length)pool.push({value:'done',label:'完成废除'});const slot=yield* c.choose(s,'弥笃 · 选择要废除的场上区域',pool);if(slot==='done')break;selected.push(slot);}
 for(const slot of selected)if(slot==='judge'){p.judgeDisabled=true;discard(c,[...p.judges],s);}else{(p.disabledSlots??=[]).push(slot);discard(c,p.equip.filter(k=>equipmentSlot(k)===slot),s);}yield* c.flush();const t=yield* seat(c,s,c.alive(),'弥笃 · 令一名角色摸'+selected.length+'张牌');c.draw(t,selected.length);yield* c.flush();}
}
function* jiezhen(c,s){const t=yield* seat(c,s,others(c,s),'解阵 · 选择替换技能的角色'),p=c.p(t),removed=ids(c,t).filter(id=>!/(锁定技|觉醒技|限定技|主公技)/.test(c.skillTexts[id]||'')),hasBazhen=c.has(t,'bazhen');
 for(const id of removed)if(!(p.disabledSkills??=[]).includes(id))p.disabledSkills.push(id);if(!hasBazhen)grant(p,'bazhen');(c.p(s).marks.jhJiezhen??=[]).push({target:t,removed,added:!hasBazhen});
}
function* restoreJiezhen(c,owner,record){const p=c.p(record.target);c.p(owner).marks.jhJiezhen=(c.p(owner).marks.jhJiezhen||[]).filter(v=>v!==record);p.disabledSkills=(p.disabledSkills||[]).filter(id=>!record.removed.includes(id));if(record.added)p.extraSkills=(p.extraSkills||[]).filter(id=>id!=='bazhen');
 if(c.p(owner).alive&&p.alive){const k=yield* zone(c,owner,record.target,'解阵 · 恢复技能后获得其区域内一张牌',{gain:true,judge:true});if(k)give(c,record.target,owner,[k],owner);yield* c.flush();}
}
function roundCounts(c){if(c.g.jhRoundTricks?.round!==(c.g.round||1))c.g.jhRoundTricks={round:c.g.round||1,counts:{}};return c.g.jhRoundTricks.counts;}
function* zecai(c,s){const p=c.p(s);if(p.marks.jhZecai)return;const t=yield* seat(c,s,others(c,s),'择才 · 可令一名角色获得集智至下一轮末，若其锦囊使用唯一最多则获得额外回合',true);if(t==null)return;p.marks.jhZecai=true;c.voice(s,'jhZecai');const added=!c.has(t,'jhJizhi');if(added)grant(c.p(t),'jhJizhi');(c.g.jhZecaiLeases??=[]).push({target:t,until:(c.g.round||1)+1,added});const counts=roundCounts(c),n=counts[t]||0;if(c.alive().every(v=>v===t||n>(counts[v]||0)))c.extraTurn(t);}

// Official release explains that a shorter distance gives a higher chance:
// https://www.sanguosha.com/news/20230316_7064_5110
// Numeric steps supplement the Wiki text using the public libnoname/noname
// apps/core/character/huicui/skill.js dcyouqi compatibility implementation.
// Each discard batch has one roll, rather than independent rolls per card.
export const youqiProbability=(c,owner,actor)=>Math.max(0,Math.min(1,1.25-.25*c.distance(owner,actor)));
function* youqi(c,actor,cards){for(const owner of owners(c,'jhYouqi'))if(owner!==actor){const chance=youqiProbability(c,owner,actor),got=cards.filter(k=>c.g.discard.some(v=>v.id===k.id));if(got.length&&c.random(10000)<chance*10000){c.voice(owner,'jhYouqi');give(c,actor,owner,got);yield* c.flush();}}}

const marks={lequan:{name:'乐泉',suit:'diamond'},huoxi:{name:'藿溪',suit:'heart'},zhangqi:{name:'瘴气',suit:'spade'},yunxiang:{name:'芸香',suit:'club'}};
function* moveYinlu(c,s,from=null){const entries=c.g.players.flatMap(p=>(p.marks.jhYinlu||[]).filter(m=>m.owner===s&&(from==null||p.seat===from)).map(m=>({from:p.seat,mark:m})));if(!entries.length)return;const choice=yield* c.choose(s,'引路 · 可移动一个标记',[...entries.map((v,i)=>({value:String(i),label:c.name(v.from)+'的'+marks[v.mark.kind].name})),{value:'pass',label:'不移动'}]);if(choice==='pass')return;const item=entries[Number(choice)],t=yield* seat(c,s,c.alive().filter(t=>t!==item.from),'引路 · 选择移入角色');if(t==null)return;c.p(item.from).marks.jhYinlu=c.p(item.from).marks.jhYinlu.filter(v=>v!==item.mark);(c.p(t).marks.jhYinlu??=[]).push(item.mark);c.voice(s,'jhYinlu');}
function* yinlu(c,s){const picked=[];for(const kind of ['lequan','huoxi','zhangqi']){const candidates=c.alive().filter(t=>!picked.includes(t));if(!candidates.length)break;const t=yield* seat(c,s,candidates,'引路 · 选择获得'+marks[kind].name+'的角色');picked.push(t);(c.p(t).marks.jhYinlu??=[]).push({owner:s,kind});}(c.p(s).marks.jhYinlu??=[]).push({owner:s,kind:'yunxiang',count:0});c.voice(s,'jhYinlu');}
function* yinluEnd(c,s){for(const mark of [...c.p(s).marks.jhYinlu||[]]){const kind=mark.kind,info=marks[kind],ks=costs(c,s).filter(k=>face(c,s,k).suit===info.suit);if(kind==='lequan'&&c.p(s).hp>=c.p(s).maxHp)continue;const k=yield* pick(c,s,ks,info.name+' · 可弃置'+info.name+'所需花色的牌'+(kind==='zhangqi'?'，否则失去1点体力':''),true);
 if(k){c.discard(k,s);yield* c.flush();yield* youqi(c,s,[k]);if(kind==='lequan')yield* c.recover(s);if(kind==='huoxi')c.draw(s,2);if(kind==='yunxiang')mark.count=(mark.count||0)+1;yield* c.flush();}else if(kind==='zhangqi')yield* c.loseHp(s);if(!c.p(s).alive)break;}}

export function dunshiPoolStatus(c){return dunshiOfficialPool.map(row=>{const heroes=Object.entries(c.heroes).filter(([id,h])=>(h.displayName||id)===row.hero||id===row.hero.replace(/^界/,''));const found=heroes.flatMap(([,h])=>Object.entries(h.skills).filter(([,text])=>text.split('：')[0]===row.skill));return{...row,id:found[0]?.[0]??null};});}
function startDunshi(c,s,kind){perTurn(c,s).jhDunshi=true;c.voice(s,'jhDunshi');(c.g.jhDunshiDebts??=[]).push({owner:s,actor:c.g.turn,kind,serial:c.g.turnSerial||0});}
function* settleDunshi(c,owner,kind,d){const p=c.p(owner);const choices=[];const options=[{value:'0',label:'防止此伤害，令当前回合角色获得一个随机候选技能'},{value:'1',label:'减1点体力上限，按已删除牌名数摸牌'},{value:'2',label:'从遁世中删除本次使用或打出的牌名'}];while(choices.length<2){const v=yield* c.choose(owner,'遁世 · 选择两项（已选'+choices.length+'）',options.filter(o=>!choices.includes(Number(o.value))));choices.push(Number(v));}choices.sort((a,b)=>a-b);
 for(const choice of choices){if(choice===0){d.cancelled=true;const pool=dunshiPoolStatus(c).filter(v=>!v.id||!c.has(d.source,v.id)),picked=[];while(picked.length<3&&pool.length){const i=c.random(pool.length);picked.push(pool.splice(i,1)[0]);}if(picked.some(v=>!v.id))throw new Error('遁世官方技能池仍缺少：'+picked.filter(v=>!v.id).map(v=>v.hero+'·'+v.skill).join('、'));if(picked.length){const id=yield* c.choose(owner,'遁世 · 从完整官方池抽得的技能中选择',[...picked.map(v=>({value:v.id,label:v.hero+' · '+v.skill}))]);grant(c.p(d.source),id);}}
  if(choice===1){yield* c.loseMaxHp(owner);if(p.alive)c.draw(owner,p.marks.jhDunshiDeleted?.length||0);yield* c.flush();}
  if(choice===2){if(!(p.marks.jhDunshiDeleted??=[]).includes(kind))p.marks.jhDunshiDeleted.push(kind);}
 }
}
export function respondOptions(c,s,kind){return c.has(s,'jhDunshi')&&!perTurn(c,s).jhDunshi&&['sha','shan','tao','jiu'].includes(kind)&&!c.p(s).marks.jhDunshiDeleted?.includes(kind)?[{value:'skill:jhDunshi',label:'遁世 · 视为'+cardInfo(kind).name}]:[];}
export function* respondSkill(c,s,kind,value){if(value!=='skill:jhDunshi'||!respondOptions(c,s,kind).length)return null;startDunshi(c,s,kind);return virtual(kind);}
export const distanceBonus=(c,from,to)=>(c.has(to,'jhXianwang')&&(c.p(to).disabledSlots?.length||0)>0?(c.p(to).disabledSlots.length>=3?2:1):0)-(c.has(from,'jhXianwang')&&(c.p(from).disabledSlots?.length||0)>0?(c.p(from).disabledSlots.length>=3?2:1):0);
export function* heroHook(c,event,s,d={}){const p=c.p(s),turn=perTurn(c,s);
 if(event==='enterPlayPhase'){
  for(const k of ['jhZangmao','jhShandao','jhMidu','jhJiezhen'])delete p.turnMarks[k];
  if(c.has(s,'jhHuagui'))yield* huagui(c,s);
 }
 if(event==='roundStart')for(const owner of owners(c,'jhBinji'))yield* binji(c,owner);
 if(event==='loseCards'){
  const triggered=(p.marks.jhBinji||[]).filter(mark=>d.cards.some(k=>k.id===mark.id));p.marks.jhBinji=(p.marks.jhBinji||[]).filter(mark=>!triggered.includes(mark));
  for(const mark of triggered){yield* randomGain(c,s,k=>equipmentSlot(k)==='weapon');if(c.p(mark.owner).alive){c.draw(mark.owner,1);yield* c.flush();}}
 }
 if(event==='useCard'){
  const previous=c.g.jhLastUser;c.g.jhLastUser=s;
  if(d.card.jhTargets)d.targets.splice(0,d.targets.length,...d.card.jhTargets.filter(t=>c.p(t).alive&&c.cardTargetAllowed(s,t,d.card)));
  if(cardInfo(d.card.kind)?.type==='trick')roundCounts(c)[s]=(roundCounts(c)[s]||0)+1;
  if(c.has(s,'jhJizhi')&&cardInfo(d.card.kind)?.type==='trick'&&!d.card.virtual&&!d.card.originalKind&&(yield* ask(c,s,'集智 · 摸一张牌？'))){c.voice(s,'jhJizhi');c.draw(s,1);yield* c.flush();}
  if(previous!=null&&previous!==s&&c.has(previous,'jhChongwang')&&['basic','trick'].includes(cardInfo(d.card.kind)?.type)){
   const choice=yield* c.choose(previous,'崇望 · 可令其收回此牌或令此牌无效',[{value:'return',label:'令其收回此牌'},{value:'null',label:'令此牌无效'},{value:'pass',label:'不发动'}]);if(choice!=='pass'){c.voice(previous,'jhChongwang');d.card.jhNullAll=true;if(choice==='return'){const physical=mats(d.card).filter(k=>!c.isPlaced(k.id));give(c,s,s,physical);yield* c.flush();}}
  }
 }
 if(event==='targetsSpecified'&&d.card.jhNullAll)for(const t of d.targets)if(!d.ineffectiveTargets?.includes(t))(d.ineffectiveTargets??=[]).push(t);
 if(event==='beforeCardEffect'&&d.card.jhNullAll)d.cancelled=true;
 if(event==='cardFinished')delete d.card.jhNullAll;
 if(event==='turnBeginning'){
  if(p.marks.jhMiduInk){delete p.marks.jhMiduInk;p.extraSkills=(p.extraSkills||[]).filter(id=>id!=='活墨');}
  for(const record of [...p.marks.jhJiezhen||[]])yield* restoreJiezhen(c,s,record);
 }
 if(event==='afterJudge'&&d.reason==='八卦阵'){
  for(const owner of owners(c,'jhJiezhen'))for(const record of [...c.p(owner).marks.jhJiezhen||[]])if(record.target===s)yield* restoreJiezhen(c,owner,record);
  for(const owner of owners(c,'jhYinshi'))if(!c.isPlaced(d.card.id)){c.voice(owner,'jhYinshi');give(c,owner,owner,[d.card]);yield* c.flush();break;}
 }
 if(event==='roundEnd'){
  const expired=(c.g.jhZecaiLeases||[]).filter(v=>v.until<=(c.g.round||1));c.g.jhZecaiLeases=(c.g.jhZecaiLeases||[]).filter(v=>!expired.includes(v));
  for(const v of expired)if(v.added&&!c.g.jhZecaiLeases.some(k=>k.target===v.target))c.p(v.target).extraSkills=(c.p(v.target).extraSkills||[]).filter(id=>id!=='jhJizhi');
  for(const owner of owners(c,'jhZecai'))yield* zecai(c,owner);
 }
 if(event==='beforeDamage'&&!d.cancelled&&c.has(s,'jhYinshi')&&!turn.jhYinshi&&(!d.card||!color(d.card))){turn.jhYinshi=true;c.voice(s,'jhYinshi');d.cancelled=true;}
 if(event==='gameStart'&&c.has(s,'jhYinlu'))yield* yinlu(c,s);
 if(event==='preparePhase'&&c.has(s,'jhYinlu'))yield* moveYinlu(c,s);
 if(event==='death')for(const owner of owners(c,'jhYinlu'))if((p.marks.jhYinlu||[]).some(m=>m.owner===owner))yield* moveYinlu(c,owner,s);
 if(event==='endPhase'&&p.marks.jhYinlu?.length)yield* yinluEnd(c,s);
 if(event==='beforeDamage'&&!d.cancelled)for(const mark of p.marks.jhYinlu||[])if(mark.kind==='yunxiang'&&mark.count>0&&(yield* ask(c,s,'芸香 · 移去全部'+mark.count+'枚标记令此伤害减少？'))){d.amount-=mark.count;mark.count=0;}
 if(event==='beforeDealDamage'){
  const records=(c.g.jhDunshiDebts||[]).filter(v=>v.actor===s&&v.serial===(c.g.turnSerial||0));c.g.jhDunshiDebts=(c.g.jhDunshiDebts||[]).filter(v=>!records.includes(v));
  for(const record of records)if(c.p(record.owner).alive)yield* settleDunshi(c,record.owner,record.kind,d);
 }
 if(event==='turnFinished')c.g.jhDunshiDebts=(c.g.jhDunshiDebts||[]).filter(v=>v.serial!==(c.g.turnSerial||0));
}
export function publicState(g,p){return{marks:[...(p.marks.jhYinlu||[]).map(m=>marks[m.kind].name+(m.count?' × '+m.count:'')),...(p.marks.jhDunshiDeleted?.length?['遁世 · 已删除'+p.marks.jhDunshiDeleted.map(k=>cardInfo(k).name).join('、')]:[])],piles:[]};}

// Reset only the owner's skill counters and rewritten skill state.
export const skillState = {
  "jhZecai": [
    "marks.jhZecai"
  ],
  "jhYinshi": [
    "marks.annualTurn.jhYinshi"
  ],
  "jhDunshi": [
    "marks.annualTurn.jhDunshi",
    "marks.jhDunshiDeleted"
  ]
};
