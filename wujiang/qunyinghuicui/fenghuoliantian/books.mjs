import {cardInfo,damage,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,face,give,many,manySeats,others,own,owners,pick,seat,show,turn,virtual,zone} from '../expansion-shared.mjs';
// Editions follow the identity column of 南华老仙技能池, rather than the current owner's edition.
export const bookTexts={
 qyBookLeiji:'雷击：当你使用或打出【闪】时，你可以令一名其他角色进行一次判定，若结果为：♠️，你对其造成2点雷电伤害；♣️，你回复1点体力并对其造成1点雷电伤害。',
 qyBookBiyue:'闭月：结束阶段，若你有手牌，则你可以摸一张牌，否则你可以摸两张牌。',
 qyBookTuxi:'突袭：摸牌阶段，你可以少摸任意张牌，然后获得等量名其他角色的各一张手牌。',
 qyBookMingce:'明策：出牌阶段限一次，你可以交给一名其他角色一张装备牌或【杀】，并选择其攻击范围内的另一名角色（若无则不选择），令其选择一项：1.视为对你选择的角色使用一张【杀】；2.摸一张牌。',
 qyBookZhiyan:'直言：结束阶段，你可以令一名角色摸一张牌并展示之，若此牌为：基本牌，你摸一张牌；装备牌，其使用此牌并回复1点体力。',
 qyBookYinbing:'阴兵：锁定技，①你使用【杀】造成的伤害均视为失去体力；②其他角色失去体力后，你摸一张牌。',
 qyBookHuoqi:'活气：出牌阶段限一次，你可以弃置一张牌，令体力值最少的一名角色回复1点体力并摸一张牌。',
 qyBookGuizhu:'鬼助：每回合限一次，当一名角色进入濒死状态时，你可以摸两张牌。',
 qyBookXianshou:'仙授：出牌阶段限一次，你可以令一名角色摸一张牌，若其未受伤，则改为摸两张牌。',
 qyBookLundao:'论道：当你受到伤害后，若伤害来源的手牌数大于你，你可以弃置其一张牌；若伤害来源的手牌数小于你，你可以摸一张牌。',
 qyBookGuanyue:'观月：结束阶段，你可以观看牌堆顶的两张牌并获得其中一张，然后将另一张放回牌堆顶。',
 qyBookYanzheng:'言政：准备阶段，若你的手牌数大于1，你可以保留一张手牌并弃置其余手牌，然后对至多X名角色各造成1点伤害（X为你以此法弃置的手牌数）。'
};
export const bookIds=Object.keys(bookTexts);
const mingceCards=(c,s)=>own(c.p(s)).filter(k=>category(k)==='equip'||face(c,s,k).kind==='sha');
export function bookActions(c,s){const p=c.p(s),out=[];
 for(const [id,valid]of [['qyBookMingce',mingceCards(c,s).length&&others(c,s).length],['qyBookHuoqi',own(p).length],['qyBookXianshou',true]])if(c.has(s,id)&&!p.turnMarks[id]&&valid)out.push(active(id,bookTexts[id].split('：')[0]));return out;
}
export function* useBook(c,s,id){const p=c.p(s);if(!bookActions(c,s).some(x=>x.value==='skill:'+id))return false;
 if(id==='qyBookMingce'){const k=yield* pick(c,s,mingceCards(c,s),'明策 · 选择装备牌或杀'),t=yield* seat(c,s,others(c,s),'明策 · 选择收牌人');const targets=others(c,t).filter(x=>c.inAttackRange(t,x)),v=yield* seat(c,s,targets,'明策 · 选择其攻击范围内的角色');p.turnMarks[id]=true;c.voice(s,id);give(c,s,t,[k]);yield* c.flush();if(c.p(t).alive){const sha=virtual('sha'),can=v!=null&&playable(c,t,sha,{target:v,noLimit:true});const a=yield* c.choose(t,'明策 · 选择效果',[...(can?[{value:'sha',label:'视为对所选角色使用杀'}]:[]),{value:'draw',label:'摸一张牌'}]);if(a==='sha')yield* useCard(c,t,sha,{target:v,noLimit:true,singleTarget:true});else c.draw(t,1);}}
 if(id==='qyBookHuoqi'){const k=yield* pick(c,s,own(p),'活气 · 弃置一张牌'),min=Math.min(...c.alive().map(t=>c.p(t).hp)),t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hp===min),'活气 · 选择体力最低的角色');p.turnMarks[id]=true;c.voice(s,id);c.discard(k,s);yield* c.flush();yield* c.recover(t,1,{source:s});if(c.p(t).alive)c.draw(t,1);}
 if(id==='qyBookXianshou'){const t=yield* seat(c,s,c.alive(),'仙授 · 选择一名角色');p.turnMarks[id]=true;c.voice(s,id);c.draw(t,c.p(t).hp<c.p(t).maxHp?1:2);}
 yield* c.flush();return true;
}
export function* bookHook(c,e,s,d){const p=c.p(s);
 if(e==='enterPlayPhase')for(const id of ['qyBookMingce','qyBookHuoqi','qyBookXianshou'])delete p.turnMarks[id];
 if(e==='beforeDealDamage'&&c.has(s,'qyBookYinbing')&&d.card?.kind==='sha'&&!d.cancelled){c.voice(s,'qyBookYinbing');d.cancelled=true;yield* c.loseHp(d.target,d.amount);}
 if(e==='hpLostFinished')for(const o of owners(c,'qyBookYinbing'))if(o!==s){c.voice(o,'qyBookYinbing');c.draw(o,1);yield* c.flush();}
 if(e==='dying')for(const o of owners(c,'qyBookGuizhu'))if(!turn(c,o).qyBookGuizhu&&(yield* ask(c,o,'鬼助 · 是否摸两张牌？'))){turn(c,o).qyBookGuizhu=true;c.voice(o,'qyBookGuizhu');c.draw(o,2);yield* c.flush();}
 if((e==='useCard'||e==='respondCard')&&d.card?.kind==='shan'&&c.has(s,'qyBookLeiji')){const t=yield* seat(c,s,others(c,s),'雷击 · 可令一名其他角色判定',true);if(t!=null){c.voice(s,'qyBookLeiji');const k=yield* judge(c,t,'雷击');if(k?.suit==='spade')yield* damage(c,s,t,2,'thunder');else if(k?.suit==='club'){yield* c.recover(s,1);yield* damage(c,s,t,1,'thunder');}}}
 if(e==='drawPhase'&&d.count>0&&c.has(s,'qyBookTuxi')){const ts=yield* manySeats(c,s,others(c,s).filter(t=>c.p(t).hand.length),'突袭 · 可少摸牌并取得等量角色的手牌',d.count);if(ts.length){d.count-=ts.length;c.voice(s,'qyBookTuxi');for(const t of ts){const k=c.p(t).hand[c.random(c.p(t).hand.length)];if(k){c.remove(k,s);c.gain(s,k);yield* c.flush();}}}}
 if(e==='afterDamage'&&c.has(s,'qyBookLundao')&&d.source!=null&&c.p(d.source).alive){const t=d.source,a=c.p(t).hand.length,b=p.hand.length;if(a>b&&(yield* ask(c,s,'论道 · 是否弃置伤害来源一张牌？'))){c.voice(s,'qyBookLundao');const k=yield* zone(c,s,t,'论道 · 选择弃牌');if(k)c.discard(k,s);}else if(a<b&&(yield* ask(c,s,'论道 · 是否摸一张牌？'))){c.voice(s,'qyBookLundao');c.draw(s,1);}yield* c.flush();}
 if(e==='preparePhase'&&c.has(s,'qyBookYanzheng')&&p.hand.length>1&&(yield* ask(c,s,'言政 · 是否保留一张牌并弃其余？'))){const keep=yield* pick(c,s,p.hand,'言政 · 保留一张手牌'),ks=p.hand.filter(k=>k.id!==keep.id);c.voice(s,'qyBookYanzheng');discard(c,ks,s);yield* c.flush();const ts=yield* manySeats(c,s,c.alive(),'言政 · 选择造成伤害的角色',ks.length);for(const t of ts)if(c.p(t).alive)yield* damage(c,s,t,1);}
 if(e==='endPhase'){
  if(c.has(s,'qyBookBiyue')&&(yield* ask(c,s,'闭月 · 是否摸牌？'))){c.voice(s,'qyBookBiyue');c.draw(s,p.hand.length?1:2);yield* c.flush();}
  if(c.has(s,'qyBookZhiyan')){const t=yield* seat(c,s,c.alive(),'直言 · 可令一名角色摸牌并展示',true);if(t!=null){c.voice(s,'qyBookZhiyan');const ks=c.draw(t,1);yield* c.flush();show(c,t,ks);if(ks[0]&&category(ks[0])==='basic')c.draw(s,1);else if(ks[0]&&category(ks[0])==='equip'&&c.p(t).hand.some(k=>k.id===ks[0].id)){if(playable(c,t,ks[0]))yield* useCard(c,t,ks[0]);yield* c.recover(t,1,{source:s});}yield* c.flush();}}
  if(c.has(s,'qyBookGuanyue')&&(yield* ask(c,s,'观月 · 是否观看牌堆顶两张牌？'))){c.voice(s,'qyBookGuanyue');const ks=[c.takeTop(),c.takeTop()].filter(Boolean),k=yield* pick(c,s,ks,'观月 · 获得其中一张');if(k)c.gain(s,k);for(const x of ks)if(x!==k)c.g.deck.push(x);yield* c.flush();}
 }
}
