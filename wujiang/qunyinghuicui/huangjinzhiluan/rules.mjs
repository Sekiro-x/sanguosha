import {pingjian, pingjianCandidates, pingjianHook} from './pingjian.mjs';
import { cardInfo, isRed, playable, useCard } from '../../../src/game/cards/index.mjs';
import { active, ask, give, others, own, owners, perTurn, pick, seat, virtual, zone, field } from '../../yijiangchengming/shared.mjs';
export { heroes } from './roster.mjs';

export const extraSkillTexts = {qyZhihu:'执笏：锁定技，每回合限两次，当你对其他角色造成伤害后，你摸两张牌。'};
const slots={weapon:'武器栏',armor:'防具栏',offhorse:'进攻坐骑栏',defhorse:'防御坐骑栏',treasure:'宝物栏'};
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const isBlack=k=>k?.suit==='spade'||k?.suit==='club'||k?.color==='black';
const materialPool=(c,s,red)=>own(c.p(s)).filter(k=>(red?isRed(face(c,s,k)):isBlack(face(c,s,k)))&&
  (!c.p(s).hand.includes(k)||!c.handBlocked(s)));
const emptyEnabled=(c,s)=>Object.keys(slots).filter(slot=>c.slotAvailable(s,slot));
const equipmentSlot=(c,k)=>c.equipmentSlot?.(k)??k.slotOverride??cardInfo(k.kind)?.slot;
function grantZhihu(c,from,to) {
  const grants=c.p(to).marks.qyZhihuGivers??=[];
  if(!grants.includes(from))grants.push(from);
  if(!c.p(to).extraSkills?.includes('qyZhihu'))(c.p(to).extraSkills??=[]).push('qyZhihu');
}
function expireZhihu(c,from) {
  for(const p of c.g.players) {
    if(!p.marks.qyZhihuGivers)continue;
    p.marks.qyZhihuGivers=p.marks.qyZhihuGivers.filter(s=>s!==from);
    if(!p.marks.qyZhihuGivers.length) {
      delete p.marks.qyZhihuGivers;
      if(p.extraSkills)p.extraSkills=p.extraSkills.filter(id=>id!=='qyZhihu');
    }
  }
}
export const grantsSkill=(c,s,id)=>id==='qyZhihu'&&!!c.p(s).marks.qyZhihuGivers?.length;
function* tuxing(c,s) {
  if(!c.has(s,'qyTuxing'))return;
  c.voice(s,'qyTuxing');c.p(s).maxHp++;yield* c.recover(s,1);
  if(!emptyEnabled(c,s).length&&!c.p(s).marks.qyTuxingComplete) {
    c.p(s).marks.qyTuxingComplete=true;
    yield* c.loseMaxHp(s,4);
  }
}
function* yujue(c,s) {
  const target=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'鬻爵 · 令一名其他角色交出手牌');
  if(target==null)return;
  const slot=yield* c.choose(s,'鬻爵 · 废除一个装备栏',emptyEnabled(c,s).map(value=>({value,label:slots[value]})));
  c.p(s).turnMarks.qyLiuhongYujue=true;c.voice(s,'qyLiuhongYujue');
  (c.p(s).disabledSlots??=[]).push(slot);
  for(const k of [...c.p(s).equip])if(equipmentSlot(c,k)===slot)c.discard(k,s);
  yield* c.flush();
  if(!c.p(s).alive)return;
  yield* tuxing(c,s);
  if(!c.p(s).alive||!c.p(target).alive)return;
  if(c.p(target).hand.length) {
    const k=yield* pick(c,target,c.p(target).hand,'鬻爵 · 交给'+c.name(s)+'一张手牌');
    give(c,target,s,[k]);yield* c.flush();
  }
  if(c.p(target).alive)grantZhihu(c,s,target);
}
function converted(c,s,material,id) {
  const f=face(c,s,material);
  const k={...virtual(id==='qyNiluan'?'sha':'shunshou',[material]),suit:f.suit,rank:f.rank};
  if(id==='qyNiluan')k.qyNiluanOwner=s;
  else k.qyWeiwuOwner=s;
  return k;
}
function conversionPlayable(c,s,material,id) {
  const k=converted(c,s,material,id);
  // A weapon used as the material stops contributing range before the card resolves.
  const p=c.p(s),equipment=p.equip;
  if(!equipment.includes(material))return playable(c,s,k);
  p.equip=equipment.filter(x=>x!==material);
  try{return playable(c,s,k);}finally{p.equip=equipment;}
}
function* conversion(c,s,id) {
  const red=id==='qyWeiwu';
  const pool=materialPool(c,s,red).filter(k=>conversionPlayable(c,s,k,id));
  const material=yield* pick(c,s,pool,(red?'违忤':'逆乱')+' · 选择转化的'+(red?'红色':'黑色')+'牌');
  if(!material)return;
  const k=converted(c,s,material,id);
  yield* useCard(c,s,k,{cancellable:true,
    targetFilter:t=>{
      const p=c.p(s),saved=p.equip;
      p.equip=saved.filter(x=>x!==material);
      try{return playable(c,s,k,{target:t});}finally{p.equip=saved;}
    },
    confirmUse:function*() {
      if(red)c.p(s).turnMarks.qyWeiwu=true;
      c.voice(s,id);c.remove(material);return true;
    }
  });
}
export function activeSkills(c,s) {
  const p=c.p(s),out=[];
  if(c.has(s,'qyPingjian')&&!p.turnMarks.qyPingjian&&pingjianCandidates(c,s,'play').length)out.push(active('qyPingjian','评荐'));
  if(c.has(s,'qyLiuhongYujue')&&!p.turnMarks.qyLiuhongYujue&&emptyEnabled(c,s).length&&others(c,s).some(t=>c.p(t).hand.length))
    out.push(active('qyLiuhongYujue','鬻爵'));
  if(c.has(s,'qyNiluan')&&materialPool(c,s,false).some(k=>conversionPlayable(c,s,k,'qyNiluan')))out.push(active('qyNiluan','逆乱'));
  if(c.has(s,'qyWeiwu')&&!p.turnMarks.qyWeiwu&&materialPool(c,s,true).some(k=>conversionPlayable(c,s,k,'qyWeiwu')))out.push(active('qyWeiwu','违忤'));
  return out;
}
export function* useSkill(c,s,id) {
  if(!activeSkills(c,s).some(a=>a.value==='skill:'+id))return false;
  if(id==='qyPingjian')yield* pingjian(c,s,'play');
  else if(id==='qyLiuhongYujue')yield* yujue(c,s);
  else if(id==='qyNiluan'||id==='qyWeiwu')yield* conversion(c,s,id);
  else return false;
  return true;
}
export const ignoresCardDistance=(c,s,t,card)=>card?.qyWeiwuOwner===s;
function* gongjian(c,s,d) {
  if(d.card?.kind!=='sha')return;
  const previous=c.g.qyPreviousShaTargets||[];
  c.g.qyPreviousShaTargets=[...(d.targets||[])];
  const repeated=(d.targets||[]).filter(t=>previous.includes(t)&&c.p(t)?.alive);
  if(!repeated.length)return;
  for(const owner of owners(c,'qyGongjian')) {
    if(perTurn(c,owner).qyGongjian||!repeated.some(t=>field(c,owner,t).length))continue;
    if(!(yield* ask(c,owner,'攻坚 · 弃置这些共同目标角色的至多两张牌，并获得其中的杀？')))continue;
    perTurn(c,owner).qyGongjian=true;c.voice(owner,'qyGongjian');
    const discarded=[];
    for(const target of c.order(c.g.turn).filter(t=>repeated.includes(t))) {
      for(let n=0;n<2&&c.p(target).alive&&field(c,owner,target).length;n++) {
        if(!(yield* ask(c,owner,'攻坚 · 弃置'+c.name(target)+'的第'+(n+1)+'张牌？')))break;
        const k=yield* zone(c,owner,target,'攻坚 · 选择弃置的牌');
        if(!k)break;
        const sha=face(c,target,k).kind==='sha';c.discard(k,owner);
        if(sha)discarded.push(k.id);
        yield* c.flush();
        if(!c.p(owner).alive)break;
      }
    }
    const gain=discarded.map(id=>c.g.discard.find(k=>k.id===id)).filter(Boolean);
    for(const k of gain)c.remove(k);
    if(gain.length&&c.p(owner).alive)c.gain(owner,...gain);
    yield* c.flush();
  }
}
function trackDamage(c,d) {
  if(d.source==null||d.source===d.target)return;
  const victims=(c.g.qyDamageVictims??={})[d.source]??=[];
  if(!victims.includes(d.target))victims.push(d.target);
}
export function* heroHook(c,event,s,d={}) {
  const p=c.p(s);if(!p)return;
  yield* pingjianHook(c,event,s,d);
  if(event==='turnBeginning')expireZhihu(c,s);
  if(event==='enterPlayPhase') {
    delete p.turnMarks.qyLiuhongYujue;delete p.turnMarks.qyWeiwu;
  }
  if(event==='targetsSpecified') {
    yield* gongjian(c,s,d);
    if(d.card?.qyNiluanOwner===s) {
      d.card.qyNiluanCounted=!d.noShaCount&&!c.freeSlash(s,d.card)&&
        !(d.targets||[]).every(t=>c.ignoresCardLimit(s,t,d.card));
    }
  }
  if(event==='beforeDealDamage'&&c.has(s,'qyTuxing')&&p.marks.qyTuxingComplete&&!d.chain) {
    c.voice(s,'qyTuxing');d.amount++;
  }
  if(event==='damageLanded') {
    trackDamage(c,d);
    if(d.card?.qyNiluanOwner!=null)d.card.qyNiluanDamaged=true;
  }
  if(event==='afterDealDamage'&&d.target!==s&&c.has(s,'qyZhihu')&&(perTurn(c,s).qyZhihu||0)<2) {
    perTurn(c,s).qyZhihu=(perTurn(c,s).qyZhihu||0)+1;
    c.voice(s,'qyZhihu');c.draw(s,2);yield* c.flush();
  }
  if(event==='cardFinished'&&d.card?.qyNiluanOwner===s&&d.card.qyNiluanCounted&&!d.card.qyNiluanDamaged)
    p.turnMarks.sha=Math.max(0,(p.turnMarks.sha||0)-1);
  if(event==='beforeDeathCleanup') {
    for(const owner of owners(c,'qyKuimang')) {
      if(owner===s||!c.g.qyDamageVictims?.[owner]?.includes(s))continue;
      c.voice(owner,'qyKuimang');c.draw(owner,2);yield* c.flush();
    }
  }
}
export function publicState(g,p) {
  const marks=[];
  if(p.marks.qyTuxingComplete)marks.push('图兴 · 非传导伤害+1');
  if(p.marks.qyZhihuGivers?.length)marks.push('执笏');
  if(p.marks.qyPingjianLoan)marks.push('评荐 · '+p.marks.qyPingjianLoan.label);
  return {marks};
}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyLiuhongYujue": [],
  "qyTuxing": [
    "marks.qyTuxingComplete"
  ],
  "qyGongjian": ["marks.annualTurn.qyGongjian"],
  "qyKuimang": [],
  "qyNiluan": [],
  "qyWeiwu": [],
  "qyPingjian": [
    "marks.qyPingjianUsed",
    "marks.qyPingjianLoan"
  ],
  "qyZhihu": [
    "marks.qyZhihuGivers", "marks.annualTurn.qyZhihu"
  ]
};
