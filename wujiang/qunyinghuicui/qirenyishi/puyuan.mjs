import {cardInfo,damage,judge} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,gainRandom,manySeats,ordinary,others,own,pick,rank,seat,turn} from './shared.mjs';
export const skillState={qyZhuren:[]};
const weapons={spade:'qyhunduwanbi',club:'qyshuibojian',heart:'qyhongduanqiang',diamond:'qyliecuidao'};
const activeWeapon=(c,s,kind)=>c.activeEquipment(s).some(k=>k.kind===kind);
function* tianjiang(c,s){const p=c.p(s),ks=p.equip.filter(k=>others(c,s).some(t=>c.canEquip(t,k))),k=yield* pick(c,s,ks,'天匠 · 选择移出的装备'),t=yield* seat(c,s,others(c,s).filter(t=>c.canEquip(t,k)),'天匠 · 选择移入的角色');c.voice(s,'qyTianjiang');const old=c.p(t).equip.find(x=>c.equipmentSlot(x)===c.equipmentSlot(k));if(old)c.discard(old,s);c.remove(k,s);c.p(t).equip.push(k);yield* c.flush();if(p.alive&&k.forgedBy==='qyZhuren'){c.draw(s,2);yield* c.flush();}}
function* zhuren(c,s){const p=c.p(s),k=yield* pick(c,s,p.hand,'铸刃 · 选择弃置的手牌'),f=c.cardFace(s,k),kind=f.kind==='shandian'?'qytianleiren':weapons[f.suit],n=rank(f),rate=n===13||f.kind==='shandian'?100:n<=4?85:n<=8?90:95;p.turnMarks.qyZhuren=true;c.voice(s,'qyZhuren');c.discard(k,s);yield* c.flush();const exists=kind&&[...c.g.deck,...c.g.discard,...c.g.players.flatMap(x=>[...x.hand,...x.equip,...x.judges,...Object.values(x.piles||{}).flat()])].some(x=>x.kind===kind&&!c.isDestroyed(x.id));if(!kind||exists||c.random(100)>=rate){yield* gainRandom(c,s,x=>x.kind==='sha');return;}
 const out={id:'qy-forged-'+(c.g.qyForgeSerial=(c.g.qyForgeSerial||0)+1),kind,suit:kind==='qytianleiren'?'spade':f.suit,rank:1,forgedBy:'qyZhuren'};c.g.originals.set(out.id,{...out});c.gain(s,out);yield* c.flush();}
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'qyTianjiang')&&p.equip.some(k=>others(c,s).some(t=>c.canEquip(t,k))))a.push(active('qyTianjiang','天匠'));if(c.has(s,'qyZhuren')&&!p.turnMarks.qyZhuren&&p.hand.length)a.push(active('qyZhuren','铸刃'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;yield* ({qyTianjiang:tianjiang,qyZhuren:zhuren}[id])(c,s);return true;}
export const shaLimitBonus=(c,s)=>activeWeapon(c,s,'qyliecuidao')?1:0;
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='gameStart'&&c.has(s,'qyTianjiang')){const used=[];c.voice(s,'qyTianjiang');for(let n=0;n<2;n++){const pool=c.g.deck.filter(k=>category(k)==='equip'&&!used.includes(c.equipmentSlot(k))&&c.canEquip(s,k));if(!pool.length)break;const k=pool[c.random(pool.length)];used.push(c.equipmentSlot(k));const old=p.equip.find(x=>c.equipmentSlot(x)===c.equipmentSlot(k));if(old)c.discard(old,s);c.remove(k);p.equip.push(k);yield* c.flush();}}
 if(e==='enterPlayPhase')delete p.turnMarks.qyZhuren;
 if(e==='targetsSpecified'){
  if(ordinary(d.card)&&activeWeapon(c,s,'qyshuibojian')&&(turn(c,s).qyShuibo||0)<2){const ts=c.alive().filter(t=>c.canAddTarget(s,t,d.card,d.targets)),t=yield* seat(c,s,ts,'水波剑 · 可增加一个目标',true);if(t!=null){turn(c,s).qyShuibo=(turn(c,s).qyShuibo||0)+1;d.targets.push(t);}}
  if(d.card?.kind==='sha')for(const t of [...d.targets]){
   if(p.alive&&c.p(t).alive&&activeWeapon(c,s,'qyhunduwanbi')&&(yield* ask(c,s,'混毒弯匕 · 是否令此目标失去体力？'))){turn(c,s).qyHundu=(turn(c,s).qyHundu||0)+1;yield* c.loseHp(t,Math.min(5,turn(c,s).qyHundu));}
   if(p.alive&&c.p(t).alive&&activeWeapon(c,s,'qytianleiren')&&(yield* ask(c,s,'天雷刃 · 是否令此目标判定？'))){const k=yield* judge(c,t,'天雷刃');if(k?.suit==='spade')yield* damage(c,s,t,3,'thunder');else if(k?.suit==='club'){yield* damage(c,s,t,1,'thunder');if(p.alive){yield* c.recover(s,1);c.draw(s,1);yield* c.flush();}}}
  }
 }
 if(e==='beforeDealDamage'&&d.card?.kind==='sha'&&activeWeapon(c,s,'qyliecuidao')&&(turn(c,s).qyLiecui||0)<2&&own(p).length){const k=yield* pick(c,s,own(p),'烈淬刀 · 可弃置一张牌令伤害加一',true);if(k){turn(c,s).qyLiecui=(turn(c,s).qyLiecui||0)+1;c.discard(k,s);d.amount++;yield* c.flush();}}
 if(e==='afterDealDamage'&&d.card?.kind==='sha'&&activeWeapon(c,s,'qyhongduanqiang')&&!turn(c,s).qyHongduan&&(yield* ask(c,s,'红缎枪 · 是否判定回血或摸牌？'))){turn(c,s).qyHongduan=true;const k=yield* judge(c,s,'红缎枪');if(color(k)==='red')yield* c.recover(s,1);else if(color(k)==='black')c.draw(s,2);yield* c.flush();}
 if(e==='lostEquipment'&&d.card?.kind==='qyshuibojian'&&!d.effectsDisabled)yield* c.recover(s,1);
}
