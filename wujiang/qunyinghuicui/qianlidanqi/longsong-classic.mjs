// The official 龙诵 pool explicitly includes these classic versions, even
// when the selectable character uses a later 界限突破 version.
import {cardInfo,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,seat,virtual} from '../../yijiangchengming/shared.mjs';

export const extraSkillTexts={
  longsongClassicZhanjue:'战绝：出牌阶段，你可以将所有手牌当【决斗】使用，然后你和因此受伤的角色各摸一张牌。若你本阶段以此法摸过至少两张牌，本阶段此技能失效。',
  longsongClassicJianyan:'荐言：出牌阶段限一次，你可以选择一种类别或颜色，随机亮出牌堆中一张此类别或颜色的牌，然后令一名男性角色获得之。',
};

export function activeSkills(c,s){
  const p=c.p(s),out=[];
  if(c.has(s,'longsongClassicZhanjue')&&(p.turnMarks.longsongClassicZhanjueDraw||0)<2&&p.hand.length&&playable(c,s,virtual('juedou',p.hand)))out.push(active('longsongClassicZhanjue','战绝'));
  if(c.has(s,'longsongClassicJianyan')&&!p.turnMarks.longsongClassicJianyan&&c.alive().some(t=>c.gender(t)==='male'))out.push(active('longsongClassicJianyan','荐言'));
  return out;
}

export function* useSkill(c,s,id){
  const p=c.p(s);
  if(id==='longsongClassicZhanjue'){
    const costs=[...p.hand],card=virtual('juedou',costs);
    card.longsongClassicZhanjueOwner=s;card.longsongClassicZhanjueVictims=[];
    yield* useCard(c,s,card,{cancellable:true,confirmUse:function*(){
      c.voice(s,id);for(const cost of costs)c.remove(cost);return true;
    }});
    return true;
  }
  if(id==='longsongClassicJianyan'){
    const choice=yield* c.choose(s,'荐言 · 选择一种类别或颜色',[
      {value:'basic',label:'基本牌'},{value:'trick',label:'锦囊牌'},
      {value:'equip',label:'装备牌'},{value:'red',label:'红色'},{value:'black',label:'黑色'},
    ]);
    p.turnMarks.longsongClassicJianyan=true;c.voice(s,id);
    const pool=c.g.deck.filter(k=>{
      if(choice==='red'||choice==='black')return isRed(k)===(choice==='red');
      const type=cardInfo(k.kind)?.type;return (type==='delay'?'trick':type)===choice;
    });
    if(!pool.length){c.log('荐言未在摸牌堆找到符合条件的牌。');return true;}
    const card=pool[c.random(pool.length)];c.log('荐言亮出了'+c.label(card)+'。');
    const to=yield* seat(c,s,c.alive().filter(t=>c.gender(t)==='male'),'荐言 · 选择获得此牌的男性角色');
    if(to!=null){c.remove(card);c.gain(to,card);yield* c.flush();}
    return true;
  }
  return false;
}

export function* heroHook(c,event,s,d={}){
  const p=c.p(s),card=d.card;
  if(event==='enterPlayPhase'){
    delete p.turnMarks.longsongClassicZhanjueDraw;
    delete p.turnMarks.longsongClassicJianyan;
  }
  if(event==='damageLanded'&&card?.longsongClassicZhanjueOwner!=null&&!card.longsongClassicZhanjueVictims.includes(s))card.longsongClassicZhanjueVictims.push(s);
  if(event==='cardFinished'&&card?.longsongClassicZhanjueOwner===s&&p.alive){
    for(const to of [s,...card.longsongClassicZhanjueVictims])if(c.p(to).alive){
      c.draw(to,1);
      if(to===s)p.turnMarks.longsongClassicZhanjueDraw=(p.turnMarks.longsongClassicZhanjueDraw||0)+1;
      yield* c.flush();
    }
  }
}
