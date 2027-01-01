import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,give,many,manySeats,materials,others,own,owners,pick,rawHas,seat,serial,show,suits,turn,virtual} from '../shared.mjs';
export {heroes} from './roster.mjs';
export const skillState={xhCanxi:['marks.xhXi','marks.xhCanxi'],xhPizhi:['marks.xhXiRemoved'],xhLingse:[],xhZhangrong:['turnMarks.xhZhangrong'],xhAoshi:['turnMarks.xhAoshi']};
function round(c){if(c.g.xhTianshuRound?.round!==c.g.round)c.g.xhTianshuRound={round:c.g.round,dead:false};return c.g.xhTianshuRound;}
function* lingse(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s),'令色 · 选择其他角色'),k=yield* pick(c,s,own(p),'令色 · 交给一张牌'),type=category(face(c,s,k));p.turnMarks.xhLingse=true;c.voice(s,'xhLingse');give(c,s,t,[k]);yield* c.flush();const pool=own(c.p(t)).filter(x=>category(face(c,t,x))===type),got=[];while(pool.length&&got.length<2)got.push(pool.splice(c.random(pool.length),1)[0]);for(const x of got)c.remove(x,s);c.gain(s,...got);yield* c.flush();if(got.length<2&&p.alive&&c.p(t).alive){const sha={...virtual('sha'),xhLingseOwner:s};if(playable(c,t,sha,{target:s,noLimit:true,ignoreRange:true}))yield* useCard(c,t,sha,{target:s,noLimit:true,ignoreRange:true,singleTarget:true});}}
function* zhangrong(c,s){const p=c.p(s),mode=yield* c.choose(s,'掌戎 · 可选择角色比较项',[{value:'hp',label:'体力不少于自己者各失去1体力'},{value:'hand',label:'手牌不少于自己者各弃1手牌'},{value:'pass',label:'不发动'}]);if(mode==='pass')return;const ts=yield* manySeats(c,s,c.alive().filter(t=>mode==='hp'?c.p(t).hp>=p.hp:c.p(t).hand.length>=p.hand.length),'掌戎 · 选择至多体力值名角色',Math.max(0,p.hp),1);if(!ts.length)return;c.voice(s,'xhZhangrong');p.turnMarks.xhZhangrong=ts;for(const t of ts)if(c.p(t).alive){if(mode==='hp')yield* c.loseHp(t,1);else if(c.p(t).hand.length){const k=yield* pick(c,t,c.p(t).hand,'掌戎 · 弃置一张手牌');c.discard(k,t);yield* c.flush();}}if(p.alive){c.draw(s,ts.length);yield* c.flush();}}
function* canxi(c,s){const p=c.p(s),marks=p.marks.xhXi||[];if(!marks.length){delete p.marks.xhCanxi;return;}const kingdom=yield* c.choose(s,'残玺 · 选择玺角势力',marks.map(value=>({value,label:value}))),mode=yield* c.choose(s,'残玺 · 选择本轮效果',[{value:'life',label:'妄生：首伤害加一，距离减一'},{value:'death',label:'向死：首次回血后失去体力，对你首张牌无效'}]);p.marks.xhCanxi={kingdom,mode};c.voice(s,'xhCanxi');}
function* xiaoyan(c,s){c.voice(s,'xhXiaoyan');const ts=others(c,s);for(const t of ts)if(c.p(t).alive)yield* damage(c,s,t,1,'fire');for(const t of ts)if(c.p(t).alive&&c.p(s).alive){const k=yield* pick(c,t,own(c.p(t)),'硝焰 · 可交给发动者一张牌并回血',true);if(k){give(c,t,s,[k]);yield* c.flush();yield* c.recover(t,1,{source:s});}}}
const zongshiCards=(c,s)=>c.p(s).hand.filter(k=>{const f=face(c,s,k),ks=c.p(s).hand.filter(x=>x.id!==k.id&&face(c,s,x).suit===f.suit);return ['basic','trick'].includes(cardInfo(f.kind)?.type)&&!['shan','wuxie'].includes(f.kind)&&ks.length&&c.alive().some(t=>playable(c,s,virtual(f.kind,ks,f.nature),{target:t,healTarget:f.kind==='tao'?t:undefined,singleTarget:true}));});
function* zongshi(c,s){const p=c.p(s),display=yield* pick(c,s,zongshiCards(c,s),'纵势 · 可展示一张基本牌或普通锦囊',true);if(!display)return;const f=face(c,s,display),ks=p.hand.filter(k=>k.id!==display.id&&face(c,s,k).suit===f.suit),v=virtual(f.kind,ks,f.nature);v.suit=f.suit;v.xhZongshi=true;const legal=c.alive().filter(t=>playable(c,s,v,{target:t,healTarget:f.kind==='tao'?t:undefined,singleTarget:true})),ts=yield* manySeats(c,s,legal,'纵势 · 选择至多同花色其他手牌数名目标',ks.length,1);if(!ts.length)return;v.xhZongshiTargets=ts;
 yield* useCard(c,s,v,{target:ts[0],healTarget:f.kind==='tao'?ts[0]:undefined,singleTarget:true,targetFilter:t=>ts.includes(t),confirmUse:function*(){c.voice(s,'xhZongshi');show(c,s,[display]);for(const k of ks)c.remove(k);return true;}});}
function lords(c,s){return others(c,s).filter(t=>c.has(t,'xhAoshi')&&c.kingdom(s)==='群');}
export function activeSkills(c,s){const p=c.p(s),a=[];if(c.has(s,'xhLingse')&&!p.turnMarks.xhLingse&&own(p).length&&others(c,s).length)a.push(active('xhLingse','令色'));if(c.has(s,'xhZongshi')&&zongshiCards(c,s).length)a.push(active('xhZongshi','纵势'));if(p.hand.length&&!p.turnMarks.xhAoshi&&lords(c,s).length)a.push(active('xhAoshi','傲势 · 献牌'));return a;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;if(id==='xhLingse')yield* lingse(c,s);if(id==='xhZongshi')yield* zongshi(c,s);if(id==='xhAoshi'){const t=yield* seat(c,s,lords(c,s),'傲势 · 选择主公'),k=yield* pick(c,s,c.p(s).hand,'傲势 · 交给一张手牌');c.p(s).turnMarks.xhAoshi=true;c.voice(t,'xhAoshi');give(c,s,t,[k]);yield* c.flush();if(c.p(t).alive&&zongshiCards(c,t).length)yield* zongshi(c,t);}return true;}
export function distanceBonus(c,from,to){return from===to?0:-owners(c,'xhCanxi').filter(o=>c.p(o).marks.xhCanxi?.mode==='life'&&c.p(o).marks.xhCanxi.kingdom===c.kingdom(from)).length;}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='gameStart'){if(c.has(s,'xhCanxi')){p.marks.xhXi=[...new Set(c.alive().map(t=>c.kingdom(t)))];p.maxHp+=Math.max(0,4-p.marks.xhXi.length);p.marks.xhXiRemoved=0;c.voice(s,'xhCanxi');yield* c.flush();}if(c.has(s,'xhXiaoyan'))yield* xiaoyan(c,s);}
 if(e==='roundStart')for(const o of owners(c,'xhCanxi'))yield* canxi(c,o);
 if(e==='enterPlayPhase'){delete p.turnMarks.xhLingse;delete p.turnMarks.xhAoshi;}
 if(e==='preparePhase'&&c.has(s,'xhZhangrong'))yield* zhangrong(c,s);
 if(e==='useCard'){turn(c,s).xhUses=(turn(c,s).xhUses||0)+1;}
 if(e==='targetsSpecified'){
  if(d.card?.xhZongshiTargets)d.targets=[...d.card.xhZongshiTargets].filter(t=>c.p(t).alive);
  for(const o of d.targets||[])if(o!==s&&c.has(o,'xhDuhai')){const suit=yield* c.choose(o,'蠹害 · 可令使用者增加一种花色的蠹',[...suits.map(value=>({value,label:value})),{value:'pass',label:'不发动'}]);if(suit!=='pass'){c.voice(o,'xhDuhai');const marks=p.marks.xhDu??=[];if(!marks.includes(suit))marks.push(suit);}}
  for(const o of d.targets||[])if(o!==s&&c.has(o,'xhCanxi')){const m=c.p(o).marks.xhCanxi;if(m?.mode==='death'&&m.kingdom===c.kingdom(s)&&!turn(c,s).xhCanxiNull?.includes(o)){(turn(c,s).xhCanxiNull??=[]).push(o);(d.ineffectiveTargets??=[]).push(o);}}
 }
 if(e==='beforeDealDamage'){
  if(c.g.turn===s&&c.has(s,'xhWeilin')&&!turn(c,d.target).xhDamaged&&(turn(c,s).xhUses||0)>=c.p(d.target).hp){c.voice(s,'xhWeilin');d.amount++;}
  for(const o of owners(c,'xhCanxi')){const m=c.p(o).marks.xhCanxi;if(m?.mode==='life'&&m.kingdom===c.kingdom(s)&&!turn(c,s).xhCanxiDamage?.includes(o)){(d.xhCanxiDamageOwners??=[]).push(o);d.amount++;}}
 }
 if(e==='damageLanded'){turn(c,s).xhDamaged=true;if(d.source!=null)for(const o of d.xhCanxiDamageOwners||[])(turn(c,d.source).xhCanxiDamage??=[]).push(o);}
 if(e==='afterDealDamage'&&d.card?.xhLingseOwner!=null)delete c.p(d.card.xhLingseOwner).turnMarks.xhLingse;
 if(e==='recovered')for(const o of owners(c,'xhCanxi')){const m=c.p(o).marks.xhCanxi;if(o!==s&&m?.mode==='death'&&m.kingdom===c.kingdom(s)&&!turn(c,s).xhCanxiHeal?.includes(o)){(turn(c,s).xhCanxiHeal??=[]).push(o);yield* c.loseHp(s,1);}}
 if(e==='cardFinished'&&d.card?.kind==='jiu'&&c.kingdom(s)==='群')for(const o of owners(c,'xhHaoshou'))if(o!==s&&(yield* ask(c,s,'豪首 · 是否令主公回复1体力？'))){c.voice(o,'xhHaoshou');yield* c.recover(o,1,{source:s});}
 if(e==='drawPhase'&&c.has(s,'xhZhonggu')){c.voice(s,'xhZhonggu');d.count+=c.g.round>=c.alive().filter(t=>c.kingdom(t)==='群').length?2:-1;}
 if(e==='endPhase'&&c.has(s,'xhPizhi')){c.draw(s,p.marks.xhXiRemoved||0);yield* c.flush();}
 if(e==='turnEnd'){
  if(p.marks.xhDu?.length){const hit=p.marks.xhDu.filter(suit=>p.hand.some(k=>face(c,s,k).suit===suit));p.marks.xhDu=p.marks.xhDu.filter(x=>!hit.includes(x));if(hit.length)yield* c.loseHp(s,hit.length);}
  if(p.alive&&p.turnMarks.xhZhangrong?.some(t=>!turn(c,t).xhDamaged))yield* c.loseHp(s,1);
 }
 if(e==='death'){round(c).dead=true;const kingdom=c.kingdom(s);for(const o of owners(c,'xhPizhi')){const q=c.p(o),mark=q.marks.xhXi;if(!mark?.includes(kingdom))continue;if(q.marks.xhCanxi?.kingdom===kingdom||!c.alive().some(t=>c.kingdom(t)===kingdom)){q.marks.xhXi=mark.filter(x=>x!==kingdom);q.marks.xhXiRemoved=(q.marks.xhXiRemoved||0)+1;if(q.marks.xhCanxi?.kingdom===kingdom)delete q.marks.xhCanxi;c.voice(o,'xhPizhi');c.draw(o,q.marks.xhXiRemoved);yield* c.flush();yield* c.recover(o,1);}}}
 if(e==='roundEnd'&&!round(c).dead)for(const o of owners(c,'xhJiaowang')){c.voice(o,'xhJiaowang');yield* c.loseHp(o,1);if(c.p(o).alive)yield* xiaoyan(c,o);}
}

for(const id of ["xhDuhai", "xhLingse", "xhWeilin", "xhZhangrong", "xhHaoshou", "xhCanxi", "xhPizhi", "xhZhonggu", "xhXiaoyan", "xhZongshi", "xhJiaowang", "xhAoshi"])skillState[id]??=[];
