import { randomInt } from 'node:crypto';
import { identitySizes } from './identity.mjs';

export const modeSizes = Object.freeze({identity:identitySizes, landlord:Object.freeze([3]), duel:Object.freeze([2])});
export const closed = Symbol('对局结束');
export const sessions = new WeakMap();
export const phaseNames = {setup:'选将', prepare:'准备阶段', judge:'判定阶段', draw:'摸牌阶段', play:'出牌阶段', discard:'弃牌阶段', end:'结束阶段'};

export function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const n = randomInt(i + 1);
    [array[i], array[n]] = [array[n], array[i]];
  }
  return array;
}

export function seatPosition(g, seat) {
  if (g.first == null) return null;
  const order=g.seatOrder||g.players.map(p=>p.seat);
  return (order.indexOf(seat)-order.indexOf(g.first)+order.length)%order.length+1;
}
