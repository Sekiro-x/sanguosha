import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,color,discard,face,give,many,materials,noResponse,others,own,owners,pick,requestSlash,seat,serial,show,turn,virtual,zone} from '../expansion-shared.mjs';
export {heroes} from './roster.mjs';
function* juying(c,s){
 const p=c.p(s),m=turn(c,s);if((p.turnMarks.qyJuyingSha||0)>=c.shaLimit(s)&&(m.qyJuyingWine||0)>=1)return;
 const choices=[['draw','摸三张牌'],['limit','本回合手牌上限+2'],['sha','下个回合出牌阶段杀次数+1']],selected=[];
 while(selected.length<3){const a=yield* c.choose(s,'踞营 · 可选择任意项（已选'+selected.length+'）',[...choices.filter(([v])=>!selected.includes(v)).map(([value,label])=>({value,label})),{value:'done',label:'结束选择'}]);if(a==='done')break;selected.push(a);}
 if(!selected.length)return;c.voice(s,'qyJuying');
 for(const a of selected){if(a==='draw'){c.draw(s,3);yield* c.flush();}if(a==='limit')m.qyJuyingLimit=(m.qyJuyingLimit||0)+2;if(a==='sha')p.marks.qyJuyingPending=(p.marks.qyJuyingPending||0)+1;}
 if(p.alive&&selected.length>p.hp&&own(p).length){const k=yield* pick(c,s,own(p),'踞营 · 弃置一张牌');c.discard(k,s);yield* c.flush();}
}
function* luecheng(c,s){const t=yield* seat(c,s,others(c,s),'掠城 · 可选择一名其他角色',true);if(t==null)return;const p=c.p(s);p.turnMarks.qyLuecheng=true;c.voice(s,'qyLuecheng');turn(c,s).qyLuecheng={target:t,ids:p.hand.filter(k=>face(c,s,k).kind==='sha').map(k=>k.id)};}
function* zhongji(c,s,k){
 const p=c.p(s),suit=k.suit;if(p.hand.some(x=>face(c,s,x).suit===suit)||!(yield* ask(c,s,'螽集 · 是否摸至体力上限并弃牌？')))return;
 const m=turn(c,s),n=m.qyZhongji=(m.qyZhongji||0)+1;c.voice(s,'qyZhongji');if(p.hand.length<p.maxHp)c.draw(s,p.maxHp-p.hand.length);yield* c.flush();if(!p.alive)return;
 const count=Math.min(n,own(p).length);if(count){const ks=yield* many(c,s,own(p),'螽集 · 弃置'+count+'张牌',count,count);discard(c,ks,s);yield* c.flush();}
}
function* jizhong(c,s){
 const p=c.p(s),t=yield* seat(c,s,others(c,s),'集众 · 可令一名角色摸两张牌',true);if(t==null)return;p.turnMarks.qyJizhong=true;c.voice(s,'qyJizhong');c.draw(t,2);yield* c.flush();if(!c.p(t).alive)return;
 const a=yield* c.choose(t,'集众 · 选择一项',[{value:'faith',label:'获得信众标记'},{value:'cards',label:'令其获得你的三张牌'}]);
 if(a==='faith')c.p(t).marks.qyXinzhong=true;
 else for(let i=0;i<3&&p.alive&&c.p(t).alive;i++){const k=yield* zone(c,s,t,'集众 · 获得一张牌',{gain:true});if(!k)break;c.remove(k,s);c.gain(s,k);yield* c.flush();}
}
function* rihui(c,s,d){
 const m=turn(c,s),ts=d.targets||[],k=d.card;if(m.qyRihui||ts.length!==1||ts[0]===s||color(k)!=='black'||!['basic','trick'].includes(cardInfo(k.kind)?.type))return;
 const t=ts[0];if(!c.p(t).alive||!(yield* ask(c,s,'日彗 · 是否发动？')))return;m.qyRihui=true;c.voice(s,'qyRihui');
 if(c.p(t).marks.qyXinzhong){const got=yield* zone(c,s,t,'日彗 · 获得区域内一张牌',{gain:true,judge:true});if(got){c.remove(got,s);c.gain(s,got);yield* c.flush();}}
 else for(const o of c.order(s).filter(o=>c.p(o).marks.qyXinzhong)){
  if(!c.p(o).alive||!c.p(t).alive)continue;const v=virtual(k.kind,[],k.nature),opts={target:t,healTarget:k.kind==='tao'?t:undefined,noLimit:true,singleTarget:true,virtual:true};
  if(playable(c,o,v,opts))yield* useCard(c,o,v,opts);
 }
}
function* xiangshu(c,o,t){
 const p=c.p(t);if(p.hand.length<p.hp)return;
 const value=yield* c.choose(o,'相鼠 · 可预测该角色阶段末手牌数',[...Array.from({length:6},(_,n)=>({value:String(n),label:String(n)})),{value:'pass',label:'不发动'}]);if(value==='pass')return;
 c.voice(o,'qyZhangkaiXiangshu');let hidden=false;
 if(c.p(o).hand.length){const k=yield* pick(c,o,c.p(o).hand,'相鼠 · 可弃置手牌隐藏预测',true);if(k){hidden=true;c.discard(k,o);yield* c.flush();}}
 (p.turnMarks.qyXiangshu??=[]).push({owner:o,guess:Number(value),hidden});if(!hidden)c.log(c.name(o)+'相鼠声明 '+value+'。');
}
function* suoliang(c,s,t){
 const p=c.p(t),m=turn(c,s),max=Math.min(5,p.maxHp,own(p).length);if(m.qySuoliang||!max)return;
 const count=yield* c.choose(s,'索粮 · 可展示目标至多'+max+'张牌',[...Array.from({length:max},(_,n)=>({value:String(n+1),label:String(n+1)})),{value:'pass',label:'不发动'}]);if(count==='pass')return;
 m.qySuoliang=true;c.voice(s,'qySuoliang');const shown=[];
 for(let i=0;i<Number(count);i++){
  const hand=p.hand.filter(k=>!shown.includes(k)),equip=p.equip.filter(k=>!shown.includes(k)),opts=equip.map(k=>({value:k.id,card:k.id,label:c.label(k)}));if(hand.length)opts.unshift({value:'hidden',label:'随机一张手牌'});if(!opts.length)break;
  const v=opts.length===1?opts[0].value:yield* c.choose(s,'索粮 · 选择展示牌',opts);shown.push(v==='hidden'?hand[c.random(hand.length)]:equip.find(k=>k.id===v));
 }
 show(c,t,shown);const got=shown.filter(k=>['heart','club'].includes(face(c,t,k).suit));
 if(got.length){give(c,t,s,got,s);yield* c.flush();}else{discard(c,shown,s);yield* c.flush();}
}
function* moyu(c,s){
 const p=c.p(s),ts=others(c,s).filter(t=>!p.turnMarks.qyMoyuTargets?.includes(t)&&own(c.p(t)).length+c.p(t).judges.length),t=yield* seat(c,s,ts,'没欲 · 可获得一名角色的牌',true);if(t==null)return;
 (p.turnMarks.qyMoyuTargets??=[]).push(t);c.voice(s,'qyMoyu');const n=p.turnMarks.qyMoyuDouble?2:1;
 for(let i=0;i<n&&p.alive&&c.p(t).alive;i++){const k=yield* zone(c,s,t,'没欲 · 获得区域牌',{gain:true,judge:true});if(!k)break;c.remove(k,s);c.gain(s,k);yield* c.flush();}
 if(!p.alive||!c.p(t).alive)return;const state={owner:s,hit:false};yield* requestSlash(c,t,s,'没欲 · 可对其使用杀',{decorate:k=>k.qyMoyu=state});
 if(state.hit)turn(c,s).qyMoyuBanned=true;else p.turnMarks.qyMoyuDouble=true;
}
export const handLimitBonus=(c,s)=>turn(c,s).qyJuyingLimit||0;
export const shaLimitBonus=(c,s)=>c.p(s).marks.qyJuyingActive||0;
export function ignoresCardLimit(c,s,t,k){const m=turn(c,s).qyLuecheng;return !!m&&m.target===t&&k?.kind==='sha'&&materials(k).some(x=>m.ids.includes(x.id));}
export function activeSkills(c,s){
 const p=c.p(s),a=[];if(c.has(s,'qyLuecheng')&&!p.turnMarks.qyLuecheng&&others(c,s).length)a.push(active('qyLuecheng','掠城'));if(c.has(s,'qyJizhong')&&!p.turnMarks.qyJizhong&&others(c,s).length)a.push(active('qyJizhong','集众'));
 if(c.has(s,'qyMoyu')&&!turn(c,s).qyMoyuBanned&&others(c,s).some(t=>!p.turnMarks.qyMoyuTargets?.includes(t)&&own(c.p(t)).length+c.p(t).judges.length))a.push(active('qyMoyu','没欲'));return a;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(a=>a.value==='skill:'+id))return false;yield* ({qyLuecheng:luecheng,qyJizhong:jizhong,qyMoyu:moyu}[id])(c,s);return true;}
export function* heroHook(c,e,s,d={}){
 const p=c.p(s);if(!p)return;
 if(e==='turnBeginning'){p.marks.qyJuyingActive=p.marks.qyJuyingPending||0;delete p.marks.qyJuyingPending;}
 if(e==='enterPlayPhase'){
  for(const k of ['qyJuyingSha','qyLuecheng','qyJizhong','qyMoyuTargets','qyMoyuDouble','qyXiangshu'])delete p.turnMarks[k];
  for(const o of owners(c,'qyZhangkaiXiangshu').filter(o=>o!==s))yield* xiangshu(c,o,s);
 }
 if(e==='preparePhase'&&c.has(s,'qyGuangshi')&&others(c,s).every(t=>c.p(t).marks.qyXinzhong)){c.voice(s,'qyGuangshi');c.draw(s,others(c,s).length);yield* c.flush();if(p.alive)yield* c.loseHp(s,1);}
 if(e==='useCard'){
  if(c.g.turn===s){if(d.card?.kind==='sha'&&c.g.inPlay)p.turnMarks.qyJuyingSha=(p.turnMarks.qyJuyingSha||0)+1;if(d.card?.kind==='jiu')turn(c,s).qyJuyingWine=(turn(c,s).qyJuyingWine||0)+1;}
  if(c.has(s,'qyZhongji'))yield* zhongji(c,s,d.card);
 }
 if(e==='targetsSpecified'&&c.has(s,'qyQinbao')&&(d.card?.kind==='sha'||cardInfo(d.card?.kind)?.type==='trick')){const ts=others(c,s).filter(t=>c.p(t).hand.length>=p.hand.length);if(ts.length){c.voice(s,'qyQinbao');noResponse(d.card,ts);}}
 if(e==='damageLanded'&&d.card?.qyMoyu&&d.target===d.card.qyMoyu.owner)d.card.qyMoyu.hit=true;
 if(e==='afterDealDamage'&&d.target!==s&&c.p(d.target).alive&&c.has(s,'qySuoliang'))yield* suoliang(c,s,d.target);
 if(e==='cardFinished'&&c.has(s,'qyRihui'))yield* rihui(c,s,d);
 if(e==='afterPlayPhase'){
  if(c.has(s,'qyJuying'))yield* juying(c,s);
  for(const a of p.turnMarks.qyXiangshu||[])if(c.p(a.owner).alive&&p.alive){const difference=Math.abs(a.guess-p.hand.length);if(difference<=1){const k=yield* zone(c,a.owner,s,'相鼠 · 获得一张牌',{gain:true});if(k){c.remove(k,a.owner);c.gain(a.owner,k);yield* c.flush();}}if(difference===0&&p.alive)yield* damage(c,a.owner,s,1);}
  delete p.turnMarks.qyXiangshu;
 }
 if(e==='turnEnd'){
  const a=turn(c,s).qyLuecheng;if(a&&c.p(a.target).alive){const q=c.p(a.target);show(c,a.target,q.hand);const ks=q.hand.filter(k=>face(c,a.target,k).kind==='sha');if(ks.length&&(yield* ask(c,a.target,'掠城 · 是否依次对其使用展示的杀？')))for(const k of ks)if(p.alive&&q.alive&&q.hand.includes(k)&&playable(c,a.target,k,{target:s,noLimit:true,singleTarget:true}))yield* useCard(c,a.target,k,{target:s,noLimit:true,singleTarget:true});}
 }
 if(e==='turnFinished')delete p.marks.qyJuyingActive;
}
export function publicState(g,p){return {marks:[...(p.marks.qyXinzhong?['信众']:[]),...(p.marks.qyJuyingPending?['踞营 · 下回合杀+'+p.marks.qyJuyingPending]:[])]};}

// State owned by each skill; excludes cards in physical piles and marks imposed by others.
export const skillState={
  "qyJuying": [
    "marks.qyJuyingActive",
    "marks.qyJuyingPending",
    "turnMarks.qyJuyingSha",
    "marks.qyExpansionTurn.qyJuyingLimit",
    "marks.qyExpansionTurn.qyJuyingWine"
  ],
  "qyLuecheng": [
    "turnMarks.qyLuecheng",
    "marks.qyExpansionTurn.qyLuecheng"
  ],
  "qyZhongji": [
    "marks.qyExpansionTurn.qyZhongji"
  ],
  "qyJizhong": [],
  "qyRihui": [
    "marks.qyExpansionTurn.qyRihui"
  ],
  "qyGuangshi": [],
  "qyZhangkaiXiangshu": [
    "turnMarks.qyXiangshu"
  ],
  "qySuoliang": [
    "marks.qyExpansionTurn.qySuoliang"
  ],
  "qyQinbao": [],
  "qyMoyu": [
    "turnMarks.qyMoyuDouble",
    "turnMarks.qyMoyuTargets",
    "marks.qyExpansionTurn.qyMoyuBanned"
  ]
};
