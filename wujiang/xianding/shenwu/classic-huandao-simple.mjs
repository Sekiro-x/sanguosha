import {cardInfo,damage,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {ask,color,face,give,many,manySeats,owners,pick,seat,show} from '../../qunyinghuicui/expansion-shared.mjs';

// Classic editions remain distinct when Huandao replaces a same-name hero's skill.
export const extraSkillTexts={
 swClassicQiaomeng:'趫猛：当你使用黑色【杀】对一名角色造成伤害后，你可以弃置其装备区里的一张牌，若此牌为坐骑牌，你改为获得之。',
 swClassicYicong:'义从：锁定技，若你的体力值大于2，你计算与其他角色的距离-1；若你的体力值不大于2，其他角色计算与你的距离+1。',
 swClassicGanglie:'刚烈：当你受到伤害后，你可以进行一次判定，若结果不为♥，伤害来源选择一项：1.弃置两张手牌；2.受到你对其造成的1点伤害。',
 swClassicAndong:'安东：当你受到其他角色造成的伤害时，你可以令该角色选择一项：1.防止此伤害且本回合♥牌不计入其手牌上限；2.令你观看其手牌并获得其中的♥牌。',
 swClassicGongao:'功獒：锁定技，当其他角色死亡后，你加1点体力上限，回复1点体力。',
 swClassicZishou:'自守：摸牌阶段，你可以多摸X张牌（X为全场势力数），然后本回合你不能对其他角色使用牌。',
 swClassicZongshi:'宗室：锁定技，你的手牌上限+X（X为全场势力数）。',
 swClassicQiaoshi:'樵拾：其他角色的结束阶段，若其手牌数与你相等，你可以与其各摸一张牌。',
 swClassicZhiyan:'直言：结束阶段，你可以令一名角色摸一张牌并展示之，若此牌为装备牌，其使用此牌并回复1点体力。',
 swClassicBingyi:'秉壹：结束阶段，你可以展示所有手牌。若这些牌颜色均相同，你令至多手牌数名角色各摸一张牌。',
};
export const skillState=Object.fromEntries(Object.keys(extraSkillTexts).map(id=>[id,[]]));
const nations=c=>new Set(c.alive().map(s=>c.kingdom(s))).size;
const stamp=c=>c.g.turnSerial??0;
export const distanceBonus=(c,from,to)=>-(c.has(from,'swClassicYicong')&&c.p(from).hp>2?1:0)+(c.has(to,'swClassicYicong')&&c.p(to).hp<=2?1:0);
export const handLimitBonus=(c,s)=>c.has(s,'swClassicZongshi')?nations(c):0;
export const cardTargetAllowed=(c,s,t)=>!(s!==t&&c.p(s).marks.swClassicZishouTurn===stamp(c));

export function* heroHook(c,event,s,d={}){
 const p=c.p(s);if(!p)return;
 if(event==='afterDealDamage'&&c.has(s,'swClassicQiaomeng')&&d.card?.kind==='sha'&&color(d.card)==='black'&&c.p(d.target)?.alive){
  const pool=c.p(d.target).equip.filter(k=>c.canDiscard(s,d.target,k));
  if(pool.length&&(yield* ask(c,s,'趫猛 · 弃置目标一张装备，坐骑改为获得？'))){
   const k=yield* pick(c,s,pool,'趫猛 · 选择装备');c.voice(s,'swClassicQiaomeng');
   if(['offhorse','defhorse'].includes(c.equipmentSlot(k)))give(c,d.target,s,[k],s);else c.discard(k,s);
   yield* c.flush();
  }
 }
 if(event==='afterDamage'&&c.has(s,'swClassicGanglie')&&(yield* ask(c,s,'刚烈 · 进行一次判定？'))){
  c.voice(s,'swClassicGanglie');const result=yield* judge(c,s,'刚烈');
  if(result?.suit!=='heart'&&d.source!=null&&c.p(d.source)?.alive){
   const hand=c.p(d.source).hand.filter(k=>c.canDiscard(d.source,d.source,k));
   const choice=yield* c.choose(d.source,'刚烈 · 选择效果',[...(hand.length>=2?[{value:'discard',label:'弃置两张手牌'}]:[]),{value:'hurt',label:'受到1点伤害'}]);
   if(choice==='discard'){for(const k of yield* many(c,d.source,hand,'刚烈 · 选择两张手牌',2,2))c.discard(k,d.source);yield* c.flush();}
   else yield* damage(c,s,d.source,1);
  }
 }
 if(event==='beforeDamage'&&!d.cancelled&&c.has(s,'swClassicAndong')&&d.source!=null&&d.source!==s&&c.p(d.source)?.alive&&(yield* ask(c,s,'安东 · 令伤害来源选择？'))){
  c.voice(s,'swClassicAndong');const source=d.source;
  const choice=yield* c.choose(source,'安东 · 选择效果',[{value:'prevent',label:'防止伤害，本回合红桃牌不计手牌上限'},{value:'view',label:'令对方观看手牌并获得所有红桃牌'}]);
  if(choice==='prevent'){d.cancelled=true;c.p(source).marks.swClassicAndongTurn=stamp(c);}
  else if(c.p(source).hand.length){
   const hand=[...c.p(source).hand];
   yield* c.choose(s,'安东 · 查看'+c.name(source)+'的手牌：'+hand.map(c.label).join('、'),[{value:'ok',label:'确认'}]);
   give(c,source,s,hand.filter(k=>face(c,source,k).suit==='heart'),s);yield* c.flush();
  }
 }
 if(event==='discardPhase'&&p.marks.swClassicAndongTurn===stamp(c))for(const k of p.hand)if(face(c,s,k).suit==='heart')d.exemptHandIds.add(k.id);
 if(event==='death')for(const i of owners(c,'swClassicGongao'))if(i!==s){c.voice(i,'swClassicGongao');c.p(i).maxHp++;yield* c.recover(i);yield* c.flush();}
 if(event==='drawPhase'&&!d.skip&&c.has(s,'swClassicZishou')&&(yield* ask(c,s,'自守 · 按势力数多摸牌，本回合不能对他人使用牌？'))){c.voice(s,'swClassicZishou');d.count+=nations(c);p.marks.swClassicZishouTurn=stamp(c);}
 if(event==='endPhase'){
  for(const i of owners(c,'swClassicQiaoshi'))if(i!==s&&p.alive&&p.hand.length===c.p(i).hand.length&&(yield* ask(c,i,'樵拾 · 与当前角色各摸一张牌？'))){c.voice(i,'swClassicQiaoshi');c.draw(i,1);c.draw(s,1);yield* c.flush();}
  if(c.has(s,'swClassicZhiyan')){
   const t=yield* seat(c,s,c.alive(),'直言 · 选择摸牌并展示的角色',true);
   if(t!=null){c.voice(s,'swClassicZhiyan');const[k]=c.draw(t,1);if(k)show(c,t,[k]);yield* c.flush();
    if(k&&c.p(t).alive&&c.p(t).hand.some(x=>x.id===k.id)&&cardInfo(face(c,t,k).kind)?.type==='equip'&&playable(c,t,k,{noLimit:true})){
     yield* useCard(c,t,k,{noLimit:true});if(c.p(t).alive)yield* c.recover(t);
    }
   }
  }
  if(c.has(s,'swClassicBingyi')&&p.hand.length&&(yield* ask(c,s,'秉壹 · 展示全部手牌？'))){
   c.voice(s,'swClassicBingyi');const hand=[...p.hand],colors=new Set(hand.map(k=>color(face(c,s,k))));show(c,s,hand);yield* c.flush();
   if(colors.size===1){const selected=yield* manySeats(c,s,c.alive(),'秉壹 · 选择摸牌角色',hand.length);for(const t of c.order(s).filter(t=>selected.includes(t)))if(c.p(t).alive){c.draw(t,1);yield* c.flush();}}
  }
 }
}
