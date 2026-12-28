export * from '../qunyinghuicui/qirenyishi/shared.mjs';
export const shuffle=(c,a)=>{for(let i=a.length-1;i>0;i--){const j=c.random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
export const named=(c,id)=>String(c.skillTexts?.[id]||'').split('：')[0];
export const nonlocked=(c,id)=>!String(c.skillTexts?.[id]||'').includes('锁定技');
