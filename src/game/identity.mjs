export const identityRoles = Object.freeze(Object.fromEntries(Object.entries({
  4: ['主公', '忠臣', '反贼', '内奸'],
  5: ['主公', '忠臣', '反贼', '反贼', '内奸'],
  6: ['主公', '忠臣', '反贼', '反贼', '反贼', '内奸'],
  7: ['主公', '忠臣', '忠臣', '反贼', '反贼', '反贼', '内奸'],
  8: ['主公', '忠臣', '忠臣', '反贼', '反贼', '反贼', '反贼', '内奸'],
}).map(([count,roles])=>[count,Object.freeze(roles)])));

export const identitySizes = Object.freeze(Object.keys(identityRoles).map(Number));
export const nonLordChoices = 3;
