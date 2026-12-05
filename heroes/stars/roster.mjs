import { heroes as tianfu } from './tianfu/roster.mjs';
import { heroes as tianliang } from './tianliang/roster.mjs';
import { heroes as tianji } from './tianji/roster.mjs';
import { heroes as tiantong } from './tiantong/roster.mjs';
import { heroes as tianxiang } from './tianxiang/roster.mjs';
import { heroes as qisha } from './qisha/roster.mjs';

export const heroes = {
  ...tianfu,
  ...tianliang,
  ...tianji,
  ...tiantong,
  ...tianxiang,
  ...qisha,
};
