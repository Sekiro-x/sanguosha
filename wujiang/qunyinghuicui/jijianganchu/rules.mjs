import {cardInfo,cardNames,damage,isRed,playable,respond,useCard,useProvidedSlash} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,seat,show,slash,virtual,zone} from '../../yijiangchengming/shared.mjs';
const suits=['spade','heart','club','diamond'];
const suitNames={spade:'♠黑桃',heart:'♥红桃',club:'♣梅花',diamond:'♦方块'};
const trickKinds=Object.keys(cardNames).filter(k=>cardInfo(k)?.type==='trick');
const nonEquipment=Object.keys(cardNames).filter(k=>cardInfo(k)?.type!=='equip');
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const slot=(c,k)=>c.equipmentSlot(k);
function* offerUse(c,s,k,opts={}){if(playable(c,s,k,opts))return yield* useCard(c,s,k,opts);return false;}
function* poyuan(c,s){const p=c.p(s);if(!p.equip.some(k=>k.kind==='piliche')){if(!c.slotAvailable(s,'treasure')||!(yield* ask(c,s,'破垣 · 将霹雳车置入装备区？')))return;c.voice(s,'liuyePoyuan');const old=p.equip.find(k=>slot(c,k)==='treasure');if(old){c.remove(old);c.discard(old);}const seq=p.marks.pilicheCreated=(p.marks.pilicheCreated||0)+1;c.placeFieldCard(s,'equip',{id:'piliche:'+s+':'+seq,kind:'piliche',suit:'diamond',rank:9});yield* c.flush();}
 else {const t=yield* seat(c,s,others(c,s).filter(t=>field(c,s,t).length),'破垣 · 可弃置一名其他角色至多两张牌',true);if(t==null)return;c.voice(s,'liuyePoyuan');for(let n=0;n<2&&field(c,s,t).length;n++){if(n&&!(yield* ask(c,s,'破垣 · 再弃置一张牌？')))break;const k=yield* zone(c,s,t,'破垣 · 选择弃置的牌');if(k)c.discard(k,s);yield* c.flush();}}}
function history(c){if(!c.g.huaceHistory||c.g.huaceHistory.round!==c.g.round)c.g.huaceHistory={round:c.g.round,previous:c.g.huaceHistory?.current||[],current:[]};return c.g.huaceHistory;}
const huaceKinds=c=>trickKinds.filter(k=>!history(c).previous.includes(k));
function* huace(c,s,name,response=false){const material=yield* pick(c,s,c.p(s).hand,'画策 · 选择转化的手牌');if(!material)return null;const k=virtual(name,[material]);if(response){c.p(s).turnMarks.liuyeHuace=true;c.voice(s,'liuyeHuace');c.remove(material);yield* c.flush();return k;}yield* useCard(c,s,k,{cancellable:true,confirmUse:function*(){c.p(s).turnMarks.liuyeHuace=true;c.voice(s,'liuyeHuace');c.remove(material);return true;}});}
function* wenji(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>own(c.p(t)).length),'问计 · 可令一名其他角色交给你一张牌',true);if(t==null)return;c.voice(s,'liuqiWenji');const k=yield* pick(c,t,own(c.p(t)),'问计 · 交给'+c.name(s)+'一张牌');c.p(s).turnMarks.wenjiType=category(face(c,t,k));give(c,t,s,[k]);yield* c.flush();}
function* diaodu(c,s){const candidates=c.alive().filter(t=>c.distance(s,t)<=1).flatMap(t=>c.p(t).equip.map(card=>({seat:t,card})));const k=yield* pick(c,s,candidates.map(e=>e.card),'调度 · 可获得距离1以内的一张装备牌',true);if(!k)return;const from=candidates.find(e=>e.card===k).seat;c.voice(s,'lvfanDiaodu');give(c,from,s,[k],s);yield* c.flush();const to=yield* seat(c,s,c.alive().filter(t=>t!==from),'调度 · 交给另一名角色');if(to==null)return;if(to!==s)give(c,s,to,[k]);yield* c.flush();let used=false;if(playable(c,to,k)&&(yield* ask(c,to,'调度 · 使用这张装备牌？'))){used=true;yield* useCard(c,to,k);}c.draw(used?s:to,1);yield* c.flush();}
function* yuanmo(c,s){const p=c.p(s),choice=yield* c.choose(s,'远谟 · 可调整攻击范围',[{value:'add',label:'攻击范围+1，获得新进入范围者的牌'},{value:'less',label:'攻击范围-1，摸两张牌'},{value:'pass',label:'不发动'}]);if(choice==='pass')return;c.voice(s,'yanghongYuanmo');const before=others(c,s).filter(t=>inRange(c,s,t));p.marks.yanghongRange=(p.marks.yanghongRange||0)+(choice==='add'?1:-1);if(choice==='less'){c.draw(s,2);yield* c.flush();return;}const entered=others(c,s).filter(t=>!before.includes(t)&&inRange(c,s,t)&&own(c.p(t)).length),chosen=yield* manySeats(c,s,entered,'远谟 · 可获得新进入范围角色各一张牌',entered.length);for(const t of c.order(s).filter(t=>chosen.includes(t))){const k=yield* zone(c,s,t,'远谟 · 获得一张牌',{gain:true});if(k)give(c,t,s,[k],s);yield* c.flush();}}
function* jianji(c,s){const max=Math.min(c.alive().length,Math.max(0,c.range(s)));if(!max)return;const selected=[];while(selected.length<max){let possible=c.alive().filter(t=>!selected.includes(t));if(selected.length)possible=possible.filter(t=>{const order=c.order(t);return selected.includes(order[1])||selected.includes(order.at(-1));});const t=yield* seat(c,s,possible,'间计 · 选择相邻的角色（已选'+selected.length+'）',true);if(t==null)break;selected.push(t);}if(!selected.length)return;c.p(s).turnMarks.yanghongJianji=true;c.voice(s,'yanghongJianji');for(const t of c.order(s).filter(t=>selected.includes(t))){const k=yield* pick(c,t,costs(c,t),'间计 · 弃置一张牌');if(k)c.discard(k,t);yield* c.flush();}const maxHand=Math.max(...selected.map(t=>c.p(t).hand.length));for(const t of selected.filter(t=>c.p(t).hand.length===maxHand)){const target=yield* seat(c,t,selected.filter(v=>v!==t&&c.p(v).alive),'间计 · 可视为对其中另一名角色使用杀',true);if(target!=null)yield* slash(c,t,target);}}
function movable(c){const options=[];for(const from of c.alive())for(const k of [...c.p(from).equip,...c.p(from).judges]){const equip=c.p(from).equip.includes(k),targets=c.alive().filter(t=>t!==from&&(equip?c.canEquip(t,k)&&!c.p(t).equip.some(v=>slot(c,v)===slot(c,k)):c.canReceiveDelay(t,k)&&!c.p(t).judges.some(v=>v.kind===k.kind)));if(targets.length)options.push({from,card:k,equip,targets});}return options;}
function* moveField(c,s){const options=movable(c);if(!options.length)return;const k=yield* pick(c,s,options.map(e=>e.card),'腹谋 · 选择移动的场上牌'),item=options.find(e=>e.card===k),t=yield* seat(c,s,item.targets,'腹谋 · 选择移入角色');c.remove(k,s);c.placeFieldCard(t,item.equip?'equip':'judges',k);yield* c.flush();}
function* jianzheng(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'谏诤 · 观看一名其他角色的手牌');c.p(s).turnMarks.huanfanJianzheng=true;c.voice(s,'huanfanJianzheng');const all=c.p(t).hand;yield* c.choose(s,'谏诤 · '+c.name(t)+'的手牌：'+all.map(k=>c.label(k)).join('、'),[{value:'ok',label:'已查看'}]);const ks=all.filter(k=>playable(c,s,k));const k=yield* pick(c,s,ks,'谏诤 · 可获得并使用一张牌',true);if(!k)return;give(c,t,s,[k],s);yield* c.flush();if(!playable(c,s,k))return;let targeted=false;yield* useCard(c,s,k,{confirmUse:function*(targets){targeted=targets.includes(t);return true;}});if(targeted&&c.p(s).alive&&c.p(t).alive){c.setLinked(s,true);c.setLinked(t,true);yield* c.flush();yield* c.choose(t,'谏诤 · '+c.name(s)+'的手牌：'+c.p(s).hand.map(k=>c.label(k)).join('、'),[{value:'ok',label:'已查看'}]);}}
function* fumou(c,s){const selected=yield* manySeats(c,s,c.alive(),'腹谋 · 可选择依次执行效果的角色',Math.max(0,c.p(s).maxHp-c.p(s).hp));if(!selected.length)return;c.voice(s,'huanfanFumou');for(const t of c.order(s).filter(t=>selected.includes(t))){const opts=[{value:'hand',label:'弃置所有手牌并摸两张牌'},{value:'equip',label:'弃置所有装备牌并回复1点体力'}];if(movable(c).length)opts.unshift({value:'move',label:'移动场上的一张牌'});const choice=yield* c.choose(t,'腹谋 · 选择效果',opts);if(choice==='move')yield* moveField(c,t);else if(choice==='hand'){discard(c,[...c.p(t).hand],t);c.draw(t,2);yield* c.flush();}else{discard(c,[...c.p(t).equip],t);yield* c.flush();yield* c.recover(t);}}}
function* lianji(c,s){const p=c.p(s),cost=yield* pick(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'连计 · 弃置一张手牌'),t=yield* seat(c,s,others(c,s),'连计 · 选择使用武器的角色');p.turnMarks.wangyunLianji=true;p.marks.lianjiEver=true;c.voice(s,'wangyunLianji');c.discard(cost,s);yield* c.flush();const weapons=c.g.deck.filter(k=>cardInfo(k.kind)?.slot==='weapon'&&playable(c,t,k));if(weapons.length){const weapon=weapons[c.random(weapons.length)];yield* useCard(c,t,weapon,{fromPile:[weapon]});}
 let chosen,attackDeclined=false;while(c.p(t).alive&&p.alive){const targets=others(c,t).filter(v=>v!==s&&playable(c,t,virtual('sha'),{target:v,noLimit:true}));const opts=[{value:'receive',label:'令其视为对你使用杀，然后交出武器给其'}];if(targets.length&&!attackDeclined)opts.unshift({value:'attack',label:'对另一名其他角色使用杀，再交出武器给目标'});const choice=yield* c.choose(t,'连计 · 选择效果',opts);if(choice==='receive'){chosen='receive';yield* slash(c,s,t);const weapon=c.p(t).equip.find(k=>slot(c,k)==='weapon');if(weapon&&p.alive)give(c,t,s,[weapon]);break;}const target=yield* seat(c,t,targets,'连计 · 选择杀的目标'),k=yield* respond(c,t,'sha','连计 · 使用一张杀，或重新选择另一项',{forUse:true,target,source:s});if(!k){attackDeclined=true;continue;}chosen='attack';let actual=[target];yield* useProvidedSlash(c,t,target,k,{noLimit:true,confirmUse:function*(targets){actual=[...targets];return true;}});const weapon=c.p(t).equip.find(k=>slot(c,k)==='weapon');if(weapon){const receiver=yield* seat(c,t,actual.filter(v=>c.p(v).alive),'连计 · 将武器交给其中一个目标');if(receiver!=null)give(c,t,receiver,[weapon]);}break;}
 if(chosen){const list=p.marks.lianjiChoices??=[];if(!list.includes(chosen))list.push(chosen);}yield* c.flush();}
function jingongKinds(c,s){const p=c.p(s);if(!p.turnMarks.jingongChoices){const pool=[...trickKinds];p.turnMarks.jingongChoices=[];while(p.turnMarks.jingongChoices.length<3&&pool.length)p.turnMarks.jingongChoices.push(pool.splice(c.random(pool.length),1)[0]);}return p.turnMarks.jingongChoices;}
const jingongCards=(c,s)=>own(c.p(s)).filter(k=>face(c,s,k).kind==='sha'||cardInfo(face(c,s,k).kind)?.type==='equip');
function* jingong(c,s,kind){const material=yield* pick(c,s,jingongCards(c,s),'矜功 · 将一张杀或装备牌当锦囊');if(!material)return;yield* useCard(c,s,virtual(kind,[material]),{cancellable:true,confirmUse:function*(){c.p(s).turnMarks.wangyunJingong=true;c.voice(s,'wangyunJingong');c.remove(material);return true;}});}
function* shefu(c,s){const p=c.p(s);if(!own(p).length)return;const used=p.marks.shefuCards??={};const kind=yield* c.choose(s,'设伏 · 可记录一个未记录的非装备牌名',[...nonEquipment.filter(k=>!used[k]).map(value=>({value,label:cardNames[value]})),{value:'pass',label:'不发动'}]);if(kind==='pass')return;const k=yield* pick(c,s,own(p),'设伏 · 扣置一张牌作为伏兵');c.voice(s,'chengyuShefu');used[kind]=k.id;c.toPile(s,'fubing',[k]);yield* c.flush();}
function* benyu(c,s,d){if(d.source==null||!c.p(d.source).alive)return;const x=c.p(d.source).hand.length,p=c.p(s),available=costs(c,s),opts=[];if(p.hand.length<Math.min(5,x))opts.push({value:'draw',label:'将手牌摸至'+Math.min(5,x)+'张'});if(available.length>x)opts.push({value:'damage',label:'弃置至少'+(x+1)+'张牌并对来源造成1点伤害'});if(!opts.length)return;opts.push({value:'pass',label:'不发动'});const choice=yield* c.choose(s,'贲育 · 选择效果',opts);if(choice==='pass')return;c.voice(s,'chengyuBenyu');if(choice==='draw'){c.draw(s,Math.min(5,x)-p.hand.length);yield* c.flush();}else{const ks=yield* many(c,s,available,'贲育 · 弃置至少'+(x+1)+'张牌',x+1);discard(c,ks,s);yield* c.flush();yield* damage(c,s,d.source);}}
function* daoshu(c,s){const p=c.p(s),suit=yield* c.choose(s,'盗书 · 选择一种花色',suits.map(value=>({value,label:suitNames[value]}))),t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'盗书 · 选择获得手牌的角色');p.turnMarks.jiangganDaoshu=true;c.voice(s,'jiangganDaoshu');const k=yield* zone(c,s,t,'盗书 · 获得一张手牌',{gain:true,equip:false}),actual=face(c,t,k).suit;give(c,t,s,[k],s);yield* c.flush();if(actual===suit){yield* damage(c,s,t);delete p.turnMarks.jiangganDaoshu;}else{const available=p.hand.filter(k=>face(c,s,k).suit!==actual);if(available.length){const gift=yield* pick(c,s,available,'盗书 · 交给其一张其他花色的手牌');give(c,s,t,[gift]);yield* c.flush();}else show(c,s,p.hand);}}
function* sushou(c,s,t){if(!c.alive().every(v=>v===t||c.p(t).hand.length>c.p(v).hand.length)||!(yield* ask(c,s,'夙守 · 失去1点体力，摸已损失体力值张牌并可换牌？')))return;c.voice(s,'zhaoangSushou');yield* c.loseHp(s);if(!c.p(s).alive)return;const x=c.p(s).maxHp-c.p(s).hp;c.draw(s,x);yield* c.flush();if(t===s||!c.p(t).alive)return;const pool=[...c.p(t).hand],seen=[];while(seen.length<Math.floor(c.p(t).hand.length/2)&&pool.length)seen.push(pool.splice(c.random(pool.length),1)[0]);if(!seen.length)return;yield* c.choose(s,'夙守 · 观看这些手牌：'+seen.map(k=>c.label(k)).join('、'),[{value:'ok',label:'已查看'}]);const ownCards=yield* many(c,s,c.p(s).hand,'夙守 · 可用至多'+x+'张手牌交换',0,Math.min(x,seen.length));if(!ownCards.length)return;const chosen=yield* many(c,s,seen,'夙守 · 选择等量已查看的牌',ownCards.length,ownCards.length);for(const k of [...ownCards,...chosen])c.remove(k,s);c.gain(s,...chosen);c.gain(t,...ownCards);yield* c.flush();}
function* wencan(c,s){const selected=[];while(selected.length<2){const options=others(c,s).filter(t=>!selected.includes(t)&&selected.every(v=>c.p(v).hp!==c.p(t).hp));const t=yield* seat(c,s,options,'文灿 · 可选择至多两名体力不同的其他角色',true);if(t==null)break;selected.push(t);}if(!selected.length)return;c.p(s).turnMarks.xizhengWencan=true;c.voice(s,'xizhengWencan');for(const t of c.order(s).filter(t=>selected.includes(t))){const available=costs(c,t),hasPair=available.some(a=>available.some(b=>a!==b&&face(c,t,a).suit!==face(c,t,b).suit));const opts=[{value:'allow',label:'令其本回合对你用牌无距离与次数限制'}];if(hasPair)opts.unshift({value:'discard',label:'弃置两张花色不同的牌'});const choice=yield* c.choose(t,'文灿 · 选择效果',opts);if(choice==='discard'){const ks=yield* c.chooseCards(t,'文灿 · 弃置两张不同花色的牌',available,{min:2,max:2,compatible:(a,b)=>face(c,t,a).suit!==face(c,t,b).suit});discard(c,ks,t);yield* c.flush();}else(c.p(s).turnMarks.wencanTargets??=[]).push(t);}}
export const extraSkillTexts={wangyunJingong:'矜功：出牌阶段限一次，你可以将一张【杀】或装备牌当普通锦囊牌使用（三选一）。'};
export function activeSkills(c,s){const p=c.p(s),out=[];if(ready(c,s,'liuyeHuace')&&p.hand.length)for(const kind of huaceKinds(c))if(playable(c,s,virtual(kind)))out.push(active('liuyeHuace/'+kind,'画策 · '+cardNames[kind]));if(ready(c,s,'yanghongJianji')&&c.range(s)>0)out.push(active('yanghongJianji','间计'));if(ready(c,s,'huanfanJianzheng')&&others(c,s).some(t=>c.p(t).hand.length))out.push(active('huanfanJianzheng','谏诤'));if(ready(c,s,'wangyunLianji')&&p.hand.some(k=>c.canDiscard(s,s,k))&&others(c,s).length)out.push(active('wangyunLianji','连计'));if(ready(c,s,'wangyunJingong')&&jingongCards(c,s).length)for(const kind of jingongKinds(c,s))if(playable(c,s,virtual(kind)))out.push(active('wangyunJingong/'+kind,'矜功 · '+cardNames[kind]));if(ready(c,s,'jiangganDaoshu')&&others(c,s).some(t=>c.p(t).hand.length))out.push(active('jiangganDaoshu','盗书'));if(ready(c,s,'xizhengWencan')&&others(c,s).length)out.push(active('xizhengWencan','文灿'));return out;}
const actions={yanghongJianji:jianji,huanfanJianzheng:jianzheng,wangyunLianji:lianji,jiangganDaoshu:daoshu,xizhengWencan:wencan};
export function* useSkill(c,s,id){if(id.startsWith('liuyeHuace/')){yield* huace(c,s,id.split('/')[1]);return true;}if(id.startsWith('wangyunJingong/')){yield* jingong(c,s,id.split('/')[1]);return true;}if(!actions[id])return false;yield* actions[id](c,s);return true;}
export function respondOptions(c,s,kind,opts={}){return kind==='wuxie'&&opts.forUse&&!opts.provider&&c.g.inPlay&&c.g.turn===s&&ready(c,s,'liuyeHuace')&&c.p(s).hand.length&&huaceKinds(c).includes('wuxie')?[active('liuyeHuace/wuxie','画策 · 无懈可击')]:[];}
export function* respondSkill(c,s,kind,value){if(value==='skill:liuyeHuace/wuxie')return yield* huace(c,s,'wuxie',true);return null;}
export function rangeBonus(c,s){return c.p(s).marks.yanghongRange||0;}
const unrestricted=(c,s,t)=>c.p(s).turnMarks.wencanTargets?.includes(t);
export function ignoresCardDistance(c,s,t,k){return unrestricted(c,s,t)||(c.g.turn===s&&(c.activeEquipment?.(s)||c.p(s).equip).some(k=>k.kind==='piliche')&&cardInfo(k.kind)?.type==='basic');}
export function ignoreSlashRange(c,s,t,k){return ignoresCardDistance(c,s,t,k);}
export function ignoresCardLimit(c,s,t){return !!unrestricted(c,s,t);}
export function publicState(game,p){return {marks:[...(p.marks.yanghongRange?['远谟范围修正 '+p.marks.yanghongRange]:[]),...(p.marks.mouchengAwake?['谋逞已觉醒']:[])],piles:p.piles?.fubing?.length?[{name:'伏兵',count:p.piles.fubing.length,faceDown:true}]:[]};}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s),card=d.card;
 if(event==='gameStart'||event==='turnStart')if(c.has(s,'liuyePoyuan'))yield* poyuan(c,s);
 if(event==='turnBeginning')history(c);
 if(event==='preparePhase'){
  if(c.has(s,'yanghongYuanmo'))yield* yuanmo(c,s);
  if(c.has(s,'wangyunMoucheng')&&!p.marks.mouchengAwake&&p.marks.lianjiEver&&(p.marks.lianjiChoices||[]).length>=2){c.voice(s,'wangyunMoucheng');p.marks.mouchengAwake=true;(p.disabledSkills??=[]).push('wangyunLianji');if(!(p.extraSkills??=[]).includes('wangyunJingong'))p.extraSkills.push('wangyunJingong');}
 }
 if(event==='enterPlayPhase'){
  for(const key of ['liuyeHuace','yanghongJianji','huanfanJianzheng','wangyunLianji','wangyunJingong','jingongChoices','jiangganDaoshu','xizhengWencan'])delete p.turnMarks[key];c.g.lvfanPhaseLoss={};
  if(c.has(s,'liuqiWenji'))yield* wenji(c,s);
  if(c.has(s,'lvfanDiaodu'))yield* diaodu(c,s);
  for(const owner of owners(c,'zhaoangSushou'))yield* sushou(c,owner,s);
 }
 if(event==='loseCards'){
  if(c.g.inPlay)(c.g.lvfanPhaseLoss??={})[s]=(c.g.lvfanPhaseLoss?.[s]||0)+d.cards.length;
  const moved=c.g.jiangganMoved??={};for(let n=0;n<d.cards.length;n++)moved[d.cards[n].id]={owner:s,zone:d.zones[n]};
 }
 if(event==='lostHand'&&c.has(s,'tianfengSijian')){const t=yield* seat(c,s,others(c,s).filter(t=>field(c,s,t).length),'死谏 · 可弃置一名其他角色的一张牌',true);if(t!=null){c.voice(s,'tianfengSijian');const k=yield* zone(c,s,t,'死谏 · 选择弃置的牌');if(k)c.discard(k,s);yield* c.flush();}}
 if(event==='afterGainCards'&&d.from!=null&&d.from!==s&&c.has(d.from,'jiangganWeicheng')&&c.p(d.from).hand.length<c.p(d.from).hp&&d.cards.some(k=>c.g.jiangganMoved?.[k.id]?.owner===d.from&&c.g.jiangganMoved[k.id].zone==='hand')&&(yield* ask(c,d.from,'伪诚 · 摸一张牌？'))){c.voice(d.from,'jiangganWeicheng');c.draw(d.from,1);yield* c.flush();}
 if(event==='useCard'&&card){
  if(cardInfo(card.kind)?.type==='trick'&&!history(c).current.includes(card.kind))history(c).current.push(card.kind);
  if(p.turnMarks.wenjiType===category(card)){card.wenjiPrevious=card.cannotRespondSeats;card.wenjiProtected=true;card.cannotRespondSeats=[...new Set([...(card.cannotRespondSeats||[]),...others(c,s)])];}
  if((c.activeEquipment?.(s)||p.equip).some(k=>k.kind==='piliche')&&cardInfo(card.kind)?.type==='basic'){if(c.g.turn===s){card.pilicheBonus=true;if(['tao','jiu'].includes(card.kind))card.healBonus=(card.healBonus||0)+1;if(card.kind==='jiu')card.wineBonus=(card.wineBonus||0)+1;}else{c.draw(s,1);yield* c.flush();}}
  if(d.fromHand)for(const owner of owners(c,'chengyuShefu')){if(c.g.turn===owner)continue;const id=c.p(owner).marks.shefuCards?.[card.kind],material=c.p(owner).piles?.fubing?.find(k=>k.id===id);if(!material||!(yield* ask(c,owner,'设伏 · 移去'+cardNames[card.kind]+'伏兵，取消此牌所有目标？')))continue;c.voice(owner,'chengyuShefu');delete c.p(owner).marks.shefuCards[card.kind];c.remove(material);c.discard(material);d.targets.splice(0);if(c.g.turn===s)p.turnMarks.chengyuSkillBan=true;yield* c.flush();}
 }
 if(event==='respondCard'&&card&&(!d.forUse||d.provider)&&c.g.turn!==s&&(c.activeEquipment?.(s)||p.equip).some(k=>k.kind==='piliche')&&cardInfo(card.kind)?.type==='basic'){c.draw(s,1);yield* c.flush();}
 if(event==='slashTarget'&&card?.pilicheBonus)d.bonusDamage=(d.bonusDamage||0)+1;
 if(event==='targetsSpecified'&&card){
  if(c.g.turn===s&&c.g.inPlay&&d.targets.some(t=>t!==s))p.turnMarks.tunjiangUsedOther=true;
  const previous=p.marks.danyiPrevious||[];p.marks.danyiPrevious=[...d.targets];const count=d.targets.filter(t=>previous.includes(t)).length;if(c.has(s,'xizhengDanyi')&&count&&(yield* ask(c,s,'耽意 · 与上张牌有相同目标，摸'+count+'张牌？'))){c.voice(s,'xizhengDanyi');c.draw(s,count);yield* c.flush();}
 }
 if(event==='cardFinished'&&card){if(card.wenjiProtected){card.cannotRespondSeats=card.wenjiPrevious;delete card.wenjiProtected;delete card.wenjiPrevious;}if(card.pilicheBonus){delete card.pilicheBonus;if(['tao','jiu'].includes(card.kind))card.healBonus--;if(card.kind==='jiu')card.wineBonus--;}}
 if(event==='afterPlayPhase')for(const owner of owners(c,'lvfanDiancai'))if(owner!==s&&(c.g.lvfanPhaseLoss?.[owner]||0)>=c.p(owner).hp&&c.p(owner).hand.length<Math.min(5,c.p(owner).maxHp)&&(yield* ask(c,owner,'典财 · 将手牌摸至体力上限（至多五张），再发动调度？'))){c.voice(owner,'lvfanDiancai');c.draw(owner,Math.min(5,c.p(owner).maxHp)-c.p(owner).hand.length);yield* c.flush();yield* diaodu(c,owner);}
 if(event==='afterDamage'){
  if(c.has(s,'yanghongYuanmo'))yield* yuanmo(c,s);
  if(c.has(s,'huanfanFumou'))yield* fumou(c,s);
  if(c.has(s,'chengyuBenyu'))yield* benyu(c,s,d);
 }
 if(event==='dying'){
  if(d.reason==='damage'&&d.source!=null)for(const owner of owners(c,'tianfengSuishi'))if(owner!==s&&c.kingdom(owner)===c.kingdom(d.source)){c.voice(owner,'tianfengSuishi');c.draw(owner,1);yield* c.flush();}
  if(d.reason==='loseHp')for(const owner of owners(c,'zhaoangZhongjie'))if(c.p(owner).marks.zhongjieRound!==c.g.round&&(yield* ask(c,owner,'忠节 · 令失去体力进入濒死的角色回复1点体力并摸一张牌？'))){c.p(owner).marks.zhongjieRound=c.g.round;c.voice(owner,'zhaoangZhongjie');yield* c.recover(s);if(p.alive)c.draw(s,1);yield* c.flush();}
 }
 if(event==='death')for(const owner of owners(c,'tianfengSuishi'))if(owner!==s&&c.kingdom(owner)===c.kingdom(s)&&c.p(owner).hand.length){c.voice(owner,'tianfengSuishi');const ks=yield* many(c,owner,c.p(owner).hand.filter(k=>c.canDiscard(owner,owner,k)),'随势 · 弃置至少一张手牌',1);discard(c,ks,owner);yield* c.flush();}
 if(event==='endPhase'){
  if(c.has(s,'liuqiTunjiang')&&!p.turnMarks.tunjiangUsedOther&&(yield* ask(c,s,'屯江 · 按全场势力数摸牌？'))){c.voice(s,'liuqiTunjiang');c.draw(s,new Set(c.alive().map(t=>c.kingdom(t))).size);yield* c.flush();}
  if(c.has(s,'yanghongYuanmo')&&!others(c,s).some(t=>inRange(c,s,t))&&(yield* ask(c,s,'远谟 · 攻击范围+1？'))){c.voice(s,'yanghongYuanmo');p.marks.yanghongRange=(p.marks.yanghongRange||0)+1;}
  if(c.has(s,'chengyuShefu'))yield* shefu(c,s);
 }
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "liuyePoyuan": [],
  "liuyeHuace": [],
  "liuqiWenji": [
    "turnMarks.wenjiType"
  ],
  "liuqiTunjiang": [],
  "lvfanDiaodu": [],
  "lvfanDiancai": [],
  "yanghongJianji": [],
  "yanghongYuanmo": [],
  "huanfanJianzheng": [],
  "huanfanFumou": [],
  "wangyunLianji": [
    "marks.lianjiChoices",
    "marks.lianjiEver"
  ],
  "wangyunMoucheng": [
    "marks.mouchengAwake"
  ],
  "tianfengSijian": [],
  "tianfengSuishi": [],
  "chengyuShefu": [],
  "chengyuBenyu": [],
  "jiangganWeicheng": [],
  "jiangganDaoshu": [],
  "zhaoangZhongjie": [
    "marks.zhongjieRound"
  ],
  "zhaoangSushou": [],
  "xizhengDanyi": [
    "marks.danyiPrevious"
  ],
  "xizhengWencan": [
    "turnMarks.wencanTargets"
  ],
  "wangyunJingong": [
    "turnMarks.jingongChoices"
  ]
};
