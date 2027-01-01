import { armor, spearFirstCards, spearMaterials, usableHand, virtualCard } from './helpers.mjs';
import { useCard } from './resolution.mjs';
import { playable } from './targets.mjs';

export function* loseEquipment(ctx, seat, card) {
  if (!ctx.p(seat).equip.some(c=>c.id===card.id)) return;
  ctx.remove(card);
  if(ctx.flush) yield* ctx.flush();
}

export function canSpear(ctx,seat) {
  return armor(ctx,seat,'zhangba') && spearFirstCards(usableHand(ctx,seat),card=>playable(ctx,seat,card)).length>0;
}

export function* useSpear(ctx,seat) {
  if(!canSpear(ctx,seat)) throw new Error('当前不能发动丈八蛇矛。');
  const costs=yield* spearMaterials(ctx,seat,card=>playable(ctx,seat,card),true);
  if(!costs) return;
  yield* useCard(ctx,seat,virtualCard('sha',costs),{cancellable:true,confirmUse:function*(){
    for(const material of costs) ctx.remove(material);
    return true;
  }});
}

export function equipmentActions(ctx,seat) {
  return canSpear(ctx,seat) ? [{value:'spear',label:'丈八蛇矛 · 两张手牌当杀'}] : [];
}

export function* useEquipmentAction(ctx,seat,value) {
  if (value !== 'spear') throw new Error('装备能力不可用。');
  yield* useSpear(ctx,seat);
}
