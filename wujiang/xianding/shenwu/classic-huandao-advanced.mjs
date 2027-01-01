export const extraSkillTexts = {
  "swClassicZenhui": "谮毁：出牌阶段限一次，当你使用【杀】或黑色普通锦囊牌指定其他角色为唯一目标时，你可以令另一名能成为此牌目标的其他角色选择一项：1.交给你一张牌，然后代替你成为此牌的使用者；2.也成为此牌的目标。",
  "swClassicJiaojin": "骄矜：当你受到男性角色造成的伤害时，你可以弃置一张装备牌，令此伤害-1。",
  "swClassicXiantu": "献图：其他角色的出牌阶段开始时，你可以摸两张牌并交给该角色两张牌，然后此阶段结束时，若其本阶段没有杀死过角色，你失去1点体力。",
  "swClassicQingxi": "倾袭：当你使用【杀】对目标角色造成伤害时，若你的装备区里有武器牌，你可以令其选择一项：1.弃置等同于你武器牌的攻击范围数张手牌，然后弃置你装备区里的武器牌；2.令此伤害+1。",
  "swClassicMieji": "灭计：出牌阶段限一次，你可以将一张黑色锦囊牌置于牌堆顶，令一名有手牌的其他角色弃置一张牌。若其弃置的牌不为锦囊牌，其弃置一张非锦囊牌。",
  "swClassicFencheng": "焚城：限定技，出牌阶段，你可以令所有其他角色依次选择一项：1.弃置至少X张牌（X为上一名此技能的目标因此弃置的牌数+1）；2.受到2点火焰伤害。",
  "swClassicAnxu": "安恤：出牌阶段限一次，你可以选择两名手牌数不相等的其他角色，令手牌数小的一方获得另一方的一张手牌并展示之，然后若此牌不为♠️，你摸一张牌。",
  "swClassicZhuiyi": "追忆：当你死亡时，你可以令一名其他角色（杀死你的角色除外）摸三张牌并回复1点体力。",
  "swClassicJunxing": "峻刑：出牌阶段限一次，你可以弃置任意张手牌，令一名其他角色选择一项：1.弃置一张与你弃置的牌类别均不同的手牌；2.翻面，摸等量的牌。",
  "swClassicQiaoshui": "巧说：出牌阶段开始时，你可以与一名其他角色拼点，若你赢，则你本阶段使用下一张基本牌或普通锦囊牌时可以为此牌增加或减少一个目标，否则你本阶段不能使用锦囊牌。",
  "swClassicZhiyu": "智愚：当你受到伤害后，你可以摸一张牌，展示所有手牌。若你的手牌颜色均相同，伤害来源弃置一张手牌。",
  "swClassicQieting": "窃听：其他角色的回合结束时，若其本回合没有对其他角色使用过牌，你可以选择一项：1.将其装备区里的一张牌置入你的装备区；2.摸一张牌。",
  "swClassicXianzhou": "献州：限定技，出牌阶段，你可以将装备区里的所有牌交给一名其他角色，然后该角色选择一项：1.令你回复X点体力；2.对其攻击范围内的至多X名角色各造成1点伤害（X为你交给其的牌数）。",
  "swClassicZongxuan": "纵玄：当你的牌因弃置而置入弃牌堆时，你可以将其中任意张牌置于牌堆顶。",
  "swClassicJigong": "急攻：出牌阶段开始时，你可以摸两张牌，令你本回合的手牌上限等于你本阶段造成的伤害值。",
  "swClassicJiaozhao": "矫诏：出牌阶段限一次，你可以展示一张手牌，然后选择一名距离最近的其他角色，该角色声明一种基本牌的牌名，本回合你可以将此牌当声明的牌使用（不能指定自己为目标）。",
  "swClassicDanxin": "殚心：当你受到伤害后，你可以摸一张牌，或对技能“矫诏”依次执行以下一项修改：1.将“基本牌”改为“基本牌或普通锦囊牌”；2.将“选择一名距离最近的其他角色，该角色”改为“你”。",
  "swClassicHuomo": "活墨：当你需要使用基本牌时（你本回合使用过的基本牌除外），你可以将一张黑色非基本牌置于牌堆顶，视为使用此基本牌。",
  "swClassicPindi": "品第：出牌阶段，你可以弃置一张牌并选择一名其他角色（每种类别的牌和每名角色每回合各限一次），令其摸X张牌或令其弃置X张牌（X为本回合此技能发动次数）。若其已受伤，你横置。",
  "swClassicShenduan": "慎断：当你的黑色基本牌因弃置而置入弃牌堆时，你可以将此牌当无距离限制的【兵粮寸断】使用。",
  "swClassicQianxi": "潜袭：准备阶段，你可以摸一张牌并弃置一张牌，令一名距离为1的其他角色本回合不能使用或打出与弃置牌颜色相同的牌。"
};
import {cardInfo,damage,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,adjustTargets,ask,category,color,discard,face,give,many,manySeats,materials,others,own,owners,pick,rank,seat,serial,show,turn,virtual,zone} from '../shared.mjs';
export const skillState={swClassicZenhui:[],swClassicJiaojin:[],swClassicXiantu:[],swClassicQingxi:[],swClassicMieji:[],swClassicFencheng:['marks.swClassicFencheng'],swClassicAnxu:[],swClassicZhuiyi:[],swClassicJunxing:[],swClassicQiaoshui:['turnMarks.swClassicQiaoshuiWin','turnMarks.swClassicQiaoshuiBan'],swClassicZhiyu:[],swClassicQieting:[],swClassicXianzhou:['marks.swClassicXianzhou'],swClassicZongxuan:[],swClassicJigong:['turnMarks.swClassicJigong','turnMarks.swClassicJigongDamage'],swClassicJiaozhao:['marks.swClassicJiaozhaoLevel','turnMarks.swClassicJiaozhaoCard'],swClassicDanxin:['marks.swClassicJiaozhaoLevel'],swClassicHuomo:[],swClassicPindi:['marks.qyExpansionTurn.swClassicPindiTypes','marks.qyExpansionTurn.swClassicPindiTargets','marks.qyExpansionTurn.swClassicPindiCount'],swClassicShenduan:[],swClassicQianxi:[]};
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const eq=k=>cardInfo(k?.kind)?.type==='equip';
const ordinary=k=>cardInfo(k?.kind)?.type==='trick';
const basicNames=['sha','shan','tao','jiu'];
const huomoCards=(c,s)=>own(c.p(s)).filter(k=>color(face(c,s,k))==='black'&&category(face(c,s,k))!=='basic');
function huomoPlayable(c,s,kind,k,nature,opts={}){const p=c.p(s),equip=p.equip;p.equip=equip.filter(x=>x.id!==k.id);try{return playable(c,s,virtual(kind,[],nature),opts);}finally{p.equip=equip;}}
const pointChoice=c=>Object.keys(cardInfo).filter(k=>cardInfo(k)?.type==='trick');
export function effectiveCard(c,s,k,z){const m=c.p(s).turnMarks.swClassicJiaozhaoCard;return z==='hand'&&m?.id===k.id?{...k,kind:m.kind,originalKind:k.originalKind??k.kind,swClassicJiaozhao:true}:k;}
export function cardTargetAllowed(c,s,t,k){return !(s===t&&k?.swClassicJiaozhao);}
export function cardAllowed(c,s,k,mode){const p=c.p(s);return !(p.turnMarks.swClassicQiaoshuiBan&&category(k)==='trick')&&!p.marks.swClassicQianxi?.some(x=>x.serial===serial(c)&&x.color===color(k));}
export const handLimitBonus=(c,s)=>c.p(s).turnMarks.swClassicJigong?(c.p(s).turnMarks.swClassicJigongDamage||0)-Math.max(0,c.p(s).hp):0;
function anxuPairs(c,s){const ts=others(c,s);return ts.flatMap(a=>ts.filter(b=>b>a&&c.p(a).hand.length!==c.p(b).hand.length).map(b=>[a,b]));}
export function activeSkills(c,s){const p=c.p(s),a=[];
 for(const[id,label,condition]of [['swClassicMieji','灭计',own(p).some(k=>color(face(c,s,k))==='black'&&category(face(c,s,k))==='trick')&&others(c,s).some(t=>c.p(t).hand.length)],['swClassicAnxu','安恤',anxuPairs(c,s).length],['swClassicJunxing','峻刑',p.hand.some(k=>c.canDiscard(s,s,k))&&others(c,s).length],['swClassicJiaozhao','矫诏',p.hand.length&&others(c,s).length]])if(c.has(s,id)&&!p.turnMarks[id]&&condition)a.push(active(id,label));
 if(c.has(s,'swClassicFencheng')&&!p.marks.swClassicFencheng)a.push(active('swClassicFencheng','焚城'));
 if(c.has(s,'swClassicXianzhou')&&!p.marks.swClassicXianzhou&&p.equip.length&&others(c,s).length)a.push(active('swClassicXianzhou','献州'));
 if(c.has(s,'swClassicPindi')&&costs(c,s).some(k=>!turn(c,s).swClassicPindiTypes?.includes(category(face(c,s,k))))&&others(c,s).some(t=>!turn(c,s).swClassicPindiTargets?.includes(t)))a.push(active('swClassicPindi','品第'));
 if(c.has(s,'swClassicHuomo')&&huomoCards(c,s).length)for(const kind of ['sha','tao','jiu'])if(!turn(c,s).swClassicBasicUsed?.includes(kind)&&huomoCards(c,s).some(k=>huomoPlayable(c,s,kind,k)))a.push(active('swClassicHuomo:'+kind,'活墨 · '+cardInfo(kind).name));return a;
}
function* huomo(c,s,kind,opts){const nature=kind==='sha'?yield* c.choose(s,'活墨 · 选择杀的属性',[{value:'normal',label:'普通杀'},{value:'fire',label:'火杀'},{value:'thunder',label:'雷杀'}]):undefined,k=yield* pick(c,s,huomoCards(c,s).filter(k=>opts||huomoPlayable(c,s,kind,k,nature)),'活墨 · 将黑色非基本牌置于牌堆顶'),v=virtual(kind,[],nature);function* pay(){c.voice(s,'swClassicHuomo');c.remove(k,s,'use');c.g.deck.push(c.printed(k));yield* c.flush();return true;}if(opts){yield* pay();return v;}yield* useCard(c,s,v,{cancellable:true,targetFilter:t=>huomoPlayable(c,s,kind,k,nature,{target:t}),confirmUse:pay});return v;}
export function respondOptions(c,s,kind,opts={}){if(!c.has(s,'swClassicHuomo')||!basicNames.includes(kind)||!opts.forUse&&!opts.useDodge||opts.provider||!huomoCards(c,s).length)return [];return [kind,...(kind==='tao'&&opts.selfWine?['jiu']:[])].filter(k=>!turn(c,s).swClassicBasicUsed?.includes(k)&&c.cardAllowed(s,virtual(k),'use')).map(k=>active(k===kind?'swClassicHuomo':'swClassicHuomo:'+k,'活墨 · '+cardInfo(k).name));}
export function* respondSkill(c,s,kind,v,opts){return respondOptions(c,s,kind,opts).some(x=>x.value===v)?yield* huomo(c,s,v==='skill:swClassicHuomo'?kind:v.split(':').at(-1),opts):null;}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(x=>x.value==='skill:'+id))return false;const p=c.p(s);if(id.startsWith('swClassicHuomo:')){yield* huomo(c,s,id.split(':')[1]);return true;}
 c.voice(s,id);
 if(id==='swClassicMieji'){const k=yield* pick(c,s,own(p).filter(k=>color(face(c,s,k))==='black'&&category(face(c,s,k))==='trick'),'灭计 · 将黑色锦囊置于牌堆顶'),t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length),'灭计 · 选择有手牌角色');p.turnMarks[id]=true;c.remove(k,s);c.g.deck.push(c.printed(k));yield* c.flush();const a=yield* pick(c,t,costs(c,t),'灭计 · 弃置一张牌');if(a){const type=category(face(c,t,a));c.discard(a,t);yield* c.flush();if(type!=='trick'){const b=yield* pick(c,t,costs(c,t).filter(k=>category(face(c,t,k))!=='trick'),'灭计 · 再弃置一张非锦囊牌');if(b)c.discard(b,t);yield* c.flush();}}}
 if(id==='swClassicFencheng'){p.marks[id]=true;let n=1;for(const t of c.order(c.nextSeat(s)).filter(t=>t!==s)){const pool=costs(c,t),can=pool.length>=n&&(yield* ask(c,t,'焚城 · 是否弃置至少'+n+'张牌，否则受到2点火焰伤害？'));if(can){const ks=yield* many(c,t,pool,'焚城 · 选择弃置牌',n,pool.length);discard(c,ks,t);n=ks.length+1;yield* c.flush();}else{n=1;yield* damage(c,s,t,2,'fire');}}}
 if(id==='swClassicAnxu'){const pairs=anxuPairs(c,s),a=yield* seat(c,s,[...new Set(pairs.flat())],'安恤 · 选择第一名其他角色'),b=yield* seat(c,s,others(c,s).filter(t=>t!==a&&c.p(t).hand.length!==c.p(a).hand.length),'安恤 · 选择手牌数不同的另一角色'),[low,high]=c.p(a).hand.length<c.p(b).hand.length?[a,b]:[b,a];p.turnMarks[id]=true;const k=yield* zone(c,low,high,'安恤 · 获得其一张手牌',{hand:true,equip:false,gain:true});if(k){c.remove(k,low);c.gain(low,k);show(c,low,[k]);if(k.suit!=='spade')c.draw(s,1);yield* c.flush();}}
 if(id==='swClassicJunxing'){const ks=yield* many(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'峻刑 · 弃置任意张手牌',1),types=ks.map(k=>category(face(c,s,k))),t=yield* seat(c,s,others(c,s),'峻刑 · 选择其他角色');p.turnMarks[id]=true;discard(c,ks,s);yield* c.flush();const k=yield* pick(c,t,c.p(t).hand.filter(k=>!types.includes(category(face(c,t,k)))&&c.canDiscard(t,t,k)),'峻刑 · 可弃不同类别手牌，否则翻面摸牌',true);if(k){c.discard(k,t);yield* c.flush();}else{yield* c.turnOver(t);c.draw(t,ks.length);yield* c.flush();}}
 if(id==='swClassicXianzhou'){p.marks[id]=true;const t=yield* seat(c,s,others(c,s),'献州 · 选择获得全部装备的角色'),ks=[...p.equip];give(c,s,t,ks);yield* c.flush();const a=yield* c.choose(t,'献州 · 选择效果',[{value:'heal',label:'令其回复'+ks.length+'点体力'},{value:'damage',label:'对攻击范围内至多'+ks.length+'名角色各造成1点伤害'}]);if(a==='heal')yield* c.recover(s,ks.length,{source:t});else{const ts=yield* manySeats(c,t,others(c,t).filter(x=>c.inAttackRange(t,x)),'献州 · 选择造成伤害的角色',ks.length);for(const v of ts)if(c.p(v).alive)yield* damage(c,t,v,1);}}
 if(id==='swClassicJiaozhao'){const k=yield* pick(c,s,p.hand,'矫诏 · 展示一张手牌'),level=p.marks.swClassicJiaozhaoLevel||0,nearest=Math.min(...others(c,s).map(t=>c.distance(s,t))),t=level>=2?s:yield* seat(c,s,others(c,s).filter(t=>c.distance(s,t)===nearest),'矫诏 · 选择距离最近的角色声明牌名'),kinds=[...basicNames,...(level>=1?pointChoice(c):[])];show(c,s,[k]);const kind=yield* c.choose(t,'矫诏 · 声明牌名',kinds.map(value=>({value,label:cardInfo(value).name})));p.turnMarks[id]=true;p.turnMarks.swClassicJiaozhaoCard={id:k.id,kind};}
 if(id==='swClassicPindi'){const m=turn(c,s),k=yield* pick(c,s,costs(c,s).filter(k=>!m.swClassicPindiTypes?.includes(category(face(c,s,k)))),'品第 · 弃置本回合未用类别的牌'),t=yield* seat(c,s,others(c,s).filter(t=>!m.swClassicPindiTargets?.includes(t)),'品第 · 选择本回合未选的其他角色'),a=yield* c.choose(s,'品第 · 选择效果',[{value:'draw',label:'令其摸牌'},{value:'discard',label:'令其弃牌'}]);(m.swClassicPindiTypes??=[]).push(category(face(c,s,k)));(m.swClassicPindiTargets??=[]).push(t);const n=m.swClassicPindiCount=(m.swClassicPindiCount||0)+1;c.discard(k,s);yield* c.flush();if(a==='draw')c.draw(t,n);else{const ks=costs(c,t),num=Math.min(n,ks.length);if(num)discard(c,yield* many(c,t,ks,'品第 · 弃置牌',num,num),t);}if(c.p(t).hp<c.p(t).maxHp)c.setLinked(s,true);yield* c.flush();}
 return true;
}
export function* heroHook(c,e,s,d={}){const p=c.p(s);if(!p)return;
 if(e==='useCard'){
  if(d.targets?.some(t=>t!==s))turn(c,s).swClassicQietingOther=true;
  if(cardInfo(d.card?.kind)?.type==='basic')(turn(c,s).swClassicBasicUsed??=[]).push(d.card.kind);
  if(p.turnMarks.swClassicQiaoshuiWin&&['basic','trick'].includes(cardInfo(d.card?.kind)?.type)){delete p.turnMarks.swClassicQiaoshuiWin;yield* adjustTargets(c,s,d,'巧说');}
 }
 if(e==='respondCard'&&d.useDodge&&cardInfo(d.card?.kind)?.type==='basic')(turn(c,s).swClassicBasicUsed??=[]).push(d.card.kind);
 if(e==='beforeDamage'&&c.has(s,'swClassicJiaojin')&&d.source!=null&&c.gender(d.source)==='male'){const k=yield* pick(c,s,costs(c,s).filter(eq),'骄矜 · 可弃置装备牌令伤害减一',true);if(k){c.voice(s,'swClassicJiaojin');c.discard(k,s);d.amount--;yield* c.flush();}}
 if(e==='beforeDealDamage'&&c.has(s,'swClassicQingxi')&&d.card?.kind==='sha'){
  const weapons=p.equip.filter(k=>c.equipmentSlot(k)==='weapon');if(weapons.length&&(yield* ask(c,s,'倾袭 · 是否令目标弃武器范围数张手牌或伤害加一？'))){c.voice(s,'swClassicQingxi');const w=weapons.length===1?weapons[0]:yield* pick(c,s,weapons,'倾袭 · 选择武器'),n=w.range??cardInfo(w.kind)?.range??1,t=d.target,pool=c.p(t).hand.filter(k=>c.canDiscard(t,t,k)),pay=pool.length>=n&&(yield* ask(c,t,'倾袭 · 是否弃置'+n+'张手牌并弃置其武器？'));if(pay){discard(c,yield* many(c,t,pool,'倾袭 · 弃置手牌',n,n),t);c.discard(w,t);yield* c.flush();}else d.amount++;}
 }
 if(e==='targetsSpecified'&&c.has(s,'swClassicZenhui')&&c.g.turn===s&&c.g.inPlay&&!p.turnMarks.swClassicZenhui&&d.targets?.length===1&&d.targets[0]!==s&&(d.card.kind==='sha'||ordinary(d.card)&&color(d.card)==='black')){
  const t=yield* seat(c,s,others(c,s).filter(t=>!d.targets.includes(t)&&c.canAddTarget(s,t,d.card,d.targets)),'谮毁 · 可选择另一合法目标交牌代为使用或成为目标',true);if(t!=null){p.turnMarks.swClassicZenhui=true;c.voice(s,'swClassicZenhui');const k=yield* pick(c,t,own(c.p(t)),'谮毁 · 可交出一张牌代替其使用此牌',true);if(k){give(c,t,s,[k]);d.source=t;d.damageSource=t;yield* c.flush();}else d.targets.push(t);}
 }
 if(e==='afterDamage'){
  if(c.has(s,'swClassicZhiyu')&&(yield* ask(c,s,'智愚 · 是否摸牌展示，若全同色令来源弃手牌？'))){c.voice(s,'swClassicZhiyu');c.draw(s,1);show(c,s,p.hand);yield* c.flush();if(new Set(p.hand.map(k=>color(face(c,s,k)))).size===1&&d.source!=null&&c.p(d.source)?.alive){const k=yield* pick(c,d.source,c.p(d.source).hand.filter(k=>c.canDiscard(d.source,d.source,k)),'智愚 · 弃置一张手牌');if(k)c.discard(k,d.source);yield* c.flush();}}
  if(c.has(s,'swClassicDanxin')){const a=yield* c.choose(s,'殚心 · 可选择一项',[{value:'draw',label:'摸一张牌'},...((p.marks.swClassicJiaozhaoLevel||0)<2?[{value:'upgrade',label:'按顺序修改经典矫诏'}]:[]),{value:'pass',label:'不发动'}]);if(a!=='pass'){c.voice(s,'swClassicDanxin');if(a==='draw')c.draw(s,1);else p.marks.swClassicJiaozhaoLevel=(p.marks.swClassicJiaozhaoLevel||0)+1;yield* c.flush();}}
 }
 if(e==='beforeDeathCleanup'&&c.has(s,'swClassicZhuiyi',{allowDead:true})){const t=yield* seat(c,s,c.alive().filter(t=>t!==s&&t!==d.source),'追忆 · 可令非击杀者摸三张牌并回复体力',true);if(t!=null){c.voice(s,'swClassicZhuiyi');c.draw(t,3);yield* c.flush();yield* c.recover(t,1,{source:s});}}
 if(e==='enterPlayPhase'){
  for(const id of ['swClassicZenhui','swClassicMieji','swClassicAnxu','swClassicJunxing','swClassicJiaozhao','swClassicQiaoshuiBan','swClassicQiaoshuiWin'])delete p.turnMarks[id];
  if(c.has(s,'swClassicQiaoshui')&&p.hand.length){const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length&&c.canPindian(s,t)),'巧说 · 可与其他角色拼点',true);if(t!=null){c.voice(s,'swClassicQiaoshui');const r=yield* c.pindian(s,t,'巧说');if(r.won)p.turnMarks.swClassicQiaoshuiWin=true;else p.turnMarks.swClassicQiaoshuiBan=true;}}
  if(c.has(s,'swClassicJigong')&&(yield* ask(c,s,'急攻 · 是否摸两张牌，手牌上限改为本阶段伤害值？'))){c.voice(s,'swClassicJigong');p.turnMarks.swClassicJigong=true;p.turnMarks.swClassicJigongDamage=0;c.draw(s,2);yield* c.flush();}
  for(const o of owners(c,'swClassicXiantu'))if(o!==s&&(yield* ask(c,o,'献图 · 是否摸两张牌并交给当前角色两张牌？'))){c.voice(o,'swClassicXiantu');c.draw(o,2);yield* c.flush();const pool=own(c.p(o)),n=Math.min(2,pool.length),ks=yield* many(c,o,pool,'献图 · 交给其两张牌',n,n);give(c,o,s,ks);(p.turnMarks.swClassicXiantu??=[]).push(o);yield* c.flush();}
 }
 if(e==='damageFinished'&&d.source!=null&&c.g.inPlay&&c.g.turn===d.source){const q=c.p(d.source);if(q.turnMarks.swClassicJigong)q.turnMarks.swClassicJigongDamage=(q.turnMarks.swClassicJigongDamage||0)+d.amount;}
 if(e==='death'&&d.source!=null&&c.g.inPlay&&c.g.turn===d.source)c.p(d.source).turnMarks.swClassicXiantuKill=true;
 if(e==='afterPlayPhase'){
  delete p.turnMarks.swClassicQiaoshuiBan;delete p.turnMarks.swClassicQiaoshuiWin;
  const ts=p.turnMarks.swClassicXiantu||[],killed=p.turnMarks.swClassicXiantuKill;delete p.turnMarks.swClassicXiantu;delete p.turnMarks.swClassicXiantuKill;for(const t of ts)if(!killed&&c.p(t)?.alive)yield* c.loseHp(t,1);
 }
 if(e==='turnEnd'){
  delete p.turnMarks.swClassicJiaozhaoCard;
  if(!turn(c,s).swClassicQietingOther)for(const o of owners(c,'swClassicQieting'))if(o!==s){const ks=p.equip.filter(k=>c.canEquip(o,k)),a=yield* c.choose(o,'窃听 · 可移动其装备或摸一张牌',[...(ks.length?[{value:'equip',label:'移动一张装备到自己装备区'}]:[]),{value:'draw',label:'摸一张牌'},{value:'pass',label:'不发动'}]);if(a==='pass')continue;c.voice(o,'swClassicQieting');if(a==='draw')c.draw(o,1);else{const k=yield* pick(c,o,ks,'窃听 · 选择移入装备'),slot=c.equipmentSlot(k),old=c.p(o).equip.filter(x=>c.equipmentSlot(x)===slot);if(old.length>=c.equipmentCapacity(o,slot))c.discard(yield* pick(c,o,old,'窃听 · 选择替换装备'),o);c.remove(k,o);c.placeFieldCard(o,'equip',k);}yield* c.flush();}
 }
 if(e==='cardsDiscarded'){
  if(c.has(s,'swClassicZongxuan')){let pool=(d.cards||[]).filter(k=>c.g.discard.some(x=>x.id===k.id)),ks=yield* many(c,s,pool,'纵玄 · 可将弃牌放回牌堆顶',0);if(ks.length){c.voice(s,'swClassicZongxuan');while(ks.length){const k=yield* pick(c,s,ks,'纵玄 · 依次置于牌堆顶（后放先摸）');ks=ks.filter(x=>x!==k);c.remove(k);c.g.deck.push(c.printed(k));}yield* c.flush();}}
  if(c.has(s,'swClassicShenduan'))for(const k of (d.cards||[]).filter(k=>color(k)==='black'&&cardInfo(k.kind)?.type==='basic'))if(c.g.discard.some(q=>q.id===k.id)){const v={...k,kind:'bingliang',originalKind:k.kind,virtual:false,ignoreDistance:true};if(playable(c,s,v,{fromPile:c.g.discard,ignoreRange:true})&&(yield* ask(c,s,'慎断 · 是否将黑色基本弃牌当兵粮寸断使用？'))){c.voice(s,'swClassicShenduan');yield* useCard(c,s,v,{fromPile:c.g.discard,ignoreRange:true,cancellable:true});}}
 }
 if(e==='preparePhase'&&c.has(s,'swClassicQianxi')&&(yield* ask(c,s,'潜袭 · 是否摸一弃一并限制距离1角色颜色牌？'))){c.voice(s,'swClassicQianxi');c.draw(s,1);yield* c.flush();const k=yield* pick(c,s,costs(c,s),'潜袭 · 弃置一张牌');if(k){const shade=color(face(c,s,k));c.discard(k,s);yield* c.flush();const t=yield* seat(c,s,others(c,s).filter(t=>c.distance(s,t)===1),'潜袭 · 选择距离为1的角色');if(t!=null)(c.p(t).marks.swClassicQianxi??=[]).push({serial:serial(c),color:shade});}}
}
