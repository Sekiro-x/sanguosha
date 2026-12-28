import * as simple from './classic-simple.mjs';
import * as annual from './classic-annual.mjs';
import * as advanced from './classic-advanced.mjs';
import * as huandaoSimple from './classic-huandao-simple.mjs';
import * as huandaoAnnual from './classic-huandao-annual.mjs';
import * as huandaoAdvanced from './classic-huandao-advanced.mjs';

export const classicModules=[simple,annual,advanced,huandaoSimple,huandaoAnnual,huandaoAdvanced];
export const classicRuleFor=id=>classicModules.find(module=>Object.hasOwn(module.extraSkillTexts||{},id));
