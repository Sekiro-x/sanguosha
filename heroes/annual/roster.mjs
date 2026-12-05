import { heroes as year2011 } from './2011/roster.mjs';
import { heroes as year2012 } from './2012/roster.mjs';
import { heroes as year2013 } from './2013/roster.mjs';
import { heroes as year2014 } from './2014/roster.mjs';
import { heroes as year2015 } from './2015/roster.mjs';

export const heroes = {
  ...year2011,
  ...year2012,
  ...year2013,
  ...year2014,
  ...year2015,
};
