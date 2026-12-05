import * as rulers from './rulers/roster.mjs';
import * as strategists from './strategists/roster.mjs';
import * as warriors from './warriors/roster.mjs';
import * as heroines from './heroines/roster.mjs';
import * as shuTigers from './shu-tigers/roster.mjs';

// The guide and character draws share the original order across the five packs.
const entries = [rulers, strategists, warriors, heroines, shuTigers].flatMap(({pack, heroes}) =>
  Object.entries(heroes).map(([name, {order, hp, kingdom, gender, skills}]) => ({
    order, name, general: {hp, kingdom, gender, series:'标准', pack, skills},
  }))
);
export const heroes = Object.fromEntries(entries.sort((a, b) => a.order - b.order)
  .map(({name, general}) => [name, general]));
