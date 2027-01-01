import {cardInfo} from '../../../src/game/cards/index.mjs';
import {active,discard,many,manySeats,own,owners,perTurn,pick,rank,seat} from '../../yijiangchengming/shared.mjs';
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
function knows(c,s,id){const p=c.p(s);return !p.disabledSkills?.includes(id)&&!!(c.heroes[p.hero]?.skills[id]||p.extraSkills?.includes(id));}
function initCircle(c,s){const p=c.p(s),numbers=Array.from({length:13},(_,i)=>i+1);for(let n=numbers.length-1;n>0;n--){const at=c.random(n+1);[numbers[n],numbers[at]]=[numbers[at],numbers[n]];}p.marks.gsCircle=numbers;p.marks.gsArc=[];}
function state(c,s){const p=c.p(s);return {ring:p.marks.gsCircle||[],arc:p.marks.gsArc||[]};}
export function circleAccepts(c,s,n){const {ring,arc}=state(c,s);if(!ring.includes(n)||arc.includes(n))return false;if(!arc.length)return true;const at=ring.indexOf(n);return arc.some(v=>{const d=Math.abs(at-ring.indexOf(v));return d===1||d===ring.length-1;});}
function* completeCircle(c,s){const p=c.p(s),{ring,arc}=state(c,s);p.marks.gsCircleResolving=true;try{c.voice(s,'gsGeyuan');if(p.marks.gsGusuanAwake){const targets=yield* manySeats(c,s,c.alive(),'割圆 · 依次选择摸三张、弃四张、换牌堆底的角色',3);for(let i=0;i<targets.length;i++){const t=targets[i];if(!c.p(t).alive)continue;if(i===0)c.draw(t,3);else if(i===1){const pool=costs(c,t),n=Math.min(4,pool.length);discard(c,yield* many(c,t,pool,'割圆 · 弃置四张牌',n,n),t);}else{const cards=Array.from({length:5},()=>c.takeTop(true)).filter(Boolean),hand=[...c.p(t).hand];for(const k of hand)c.remove(k);c.g.deck.unshift(...hand.map(k=>c.printed(k)));c.gain(t,...cards);}yield* c.flush();}}else{const ends=[arc[0],arc.at(-1)],cards=[...c.g.deck,...c.alive().flatMap(t=>[...c.p(t).equip,...c.p(t).judges])].filter(k=>ends.includes(rank(k)));for(const k of cards)c.remove(k,s);c.gain(s,...cards);yield* c.flush();if(ring.length>3)p.marks.gsCircle=ring.filter(n=>!ends.includes(n));}p.marks.gsArc=[];}finally{delete p.marks.gsCircleResolving;}}
function* recordCircle(c,s,cards){if(c.p(s).marks.gsCircleResolving)return;const remaining=[...cards];while(remaining.length){const i=remaining.findIndex(k=>circleAccepts(c,s,rank(k)));if(i<0)break;const [k]=remaining.splice(i,1),{ring,arc}=state(c,s);arc.push(rank(k));if(arc.length===ring.length){yield* completeCircle(c,s);break;}}}
function* penalty(c,s,t){if(!c.p(t)?.alive||!c.p(s)?.alive)return;const pool=costs(c,t),options=[{value:'draw',label:'令'+c.name(s)+'摸一张牌'}];if(pool.length)options.unshift({value:'discard',label:'弃置一张牌'});const choice=yield* c.choose(t,'鼓舌 · 拼点没赢，选择一项',options);if(choice==='draw')c.draw(s,1);else{const k=yield* pick(c,t,pool,'鼓舌 · 弃置一张牌');c.discard(k,t);}yield* c.flush();}
function stopGushe(c,s){const state=perTurn(c,s);if((state.gsGusheWins||0)>=7-(c.p(s).marks.gsRaoshe||0))state.gsGusheStopped=true;}
function* gushe(c,s){const targets=yield* manySeats(c,s,c.alive().filter(t=>t!==s&&c.canPindian(s,t)&&c.p(t).hand.length),'鼓舌 · 选择至多三名拼点角色',3,1);if(!targets.length)return;c.voice(s,'gsGushe');const result=yield* c.multiPindian(s,targets,'鼓舌');if(!result)return;for(const row of result.results){if(!c.p(s).alive)break;if(row.fromRank<=row.toRank){c.p(s).marks.gsRaoshe=(c.p(s).marks.gsRaoshe||0)+1;stopGushe(c,s);if(c.p(s).marks.gsRaoshe>=7){yield* c.kill(s,null);return;}yield* penalty(c,s,s);}if(row.toRank<=row.fromRank)yield* penalty(c,s,row.to);}}
function* jici(c,d,multi=false){const participants=multi?[d.from,...d.targets]:[d.from,d.to],eligible=[];for(const owner of c.order(d.from).filter(t=>participants.includes(t))){if(!c.has(owner,'gsJici'))continue;const n=c.p(owner).marks.gsRaoshe||0,row=owner===d.from?d:multi?d.results.find(v=>v.to===owner):d,key=owner===d.from?'fromRank':'toRank';if(Number(row[key])<=n){row[key]=Math.min(13,Number(row[key])+n);eligible.push(owner);c.voice(owner,'gsJici');}}const ranked=multi?[[d.fromCard,d.fromRank],...d.results.map(row=>[row.toCard,row.toRank])]:[[d.fromCard,d.fromRank],[d.toCard,d.toRank]],highest=Math.max(...ranked.map(v=>Number(v[1])));for(const owner of eligible){const cards=ranked.filter(([k,n])=>Number(n)===highest&&c.g.discard.some(v=>v.id===k.id)).map(v=>v[0]);for(const k of cards)c.remove(k);c.gain(owner,...cards);}yield* c.flush();}
export function activeSkills(c,s){return c.has(s,'gsGushe')&&!perTurn(c,s).gsGusheStopped&&c.p(s).hand.length&&c.alive().some(t=>t!==s&&c.canPindian(s,t)&&c.p(t).hand.length)?[active('gsGushe','鼓舌')]:[];}
export function* useSkill(c,s,id){if(id!=='gsGushe')return false;yield* gushe(c,s);return true;}
export function publicState(g,p){const ring=p.marks.gsCircle,arc=p.marks.gsArc||[];return {marks:[...(ring?['圆环 '+ring.map(n=>({1:'A',11:'J',12:'Q',13:'K'}[n]||n)).join('→'),'已记录 '+(arc.join('→')||'无')]:[]),...(p.marks.gsRaoshe?['饶舌 '+p.marks.gsRaoshe]:[]),...(p.marks.gsGusuanAwake?['股算已觉醒']:[])]};}
export function* heroHook(c,event,s,d={}){const p=c.p(s),card=d.card;
 if(event==='gameStart'&&c.has(s,'gsGeyuan'))initCircle(c,s);
 if(event==='cardsEnteredDiscard')for(const owner of owners(c,'gsGeyuan'))yield* recordCircle(c,owner,d.cards);
 if((event==='useCard'||event==='respondCard')&&card&&c.has(s,'gsJieshu')&&circleAccepts(c,s,rank(card))){c.voice(s,'gsJieshu');c.draw(s,1);yield* c.flush();}
 if(event==='discardPhase'&&c.has(s,'gsJieshu')&&p.marks.gsCircle)for(const k of p.hand)if(!state(c,s).ring.includes(rank(k)))d.exemptHandIds.add(k.id);
 if(event==='turnEnd')for(const owner of owners(c,'gsGusuan'))if(!c.p(owner).marks.gsGusuanAwake&&state(c,owner).ring.length===3){c.voice(owner,'gsGusuan');c.p(owner).marks.gsGusuanAwake=true;yield* c.loseMaxHp(owner,1);yield* c.flush();}
 if(event==='pindianRevealed'&&!d.multiPindian)yield* jici(c,d);
 if(event==='multiPindianRevealed')yield* jici(c,d,true);
 if(event==='afterPindian'){const winner=d.fromRank>d.toRank?d.from:d.toRank>d.fromRank?d.to:null;if(winner!=null&&c.has(winner,'gsGushe')){perTurn(c,winner).gsGusheWins=(perTurn(c,winner).gsGusheWins||0)+1;stopGushe(c,winner);}}
 if(event==='beforeDeathCleanup'&&knows(c,s,'gsJici')&&d.source!=null&&d.source!==s&&c.p(d.source)?.alive){const t=d.source,pool=costs(c,t),n=Math.min(pool.length,Math.max(0,7-(p.marks.gsRaoshe||0)));c.voice(s,'gsJici');discard(c,yield* many(c,t,pool,'激词 · 弃置'+n+'张牌',n,n),t);yield* c.flush();yield* c.loseHp(t);}
}
// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "gsGeyuan": [
    "marks.gsCircle",
    "marks.gsArc"
  ],
  "gsJieshu": [],
  "gsGusuan": [
    "marks.gsGusuanAwake"
  ],
  "gsGushe": [
    "marks.gsRaoshe",
    "marks.annualTurn.gsGusheWins",
    "marks.annualTurn.gsGusheStopped"
  ],
  "gsJici": []
};
