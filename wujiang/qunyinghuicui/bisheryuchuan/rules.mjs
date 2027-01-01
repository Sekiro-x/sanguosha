import {cardInfo,damage,equipmentSlot,isRed,judge,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const countName=k=>(cardInfo(k.kind)?.name||'').length;
const color=k=>isRed(k)?'red':['spade','club'].includes(k.suit)||k.color==='black'?'black':null;
const damageKinds=['sha','juedou','nanman','wanjian','huogong','shandian'];
const ordinary=Object.keys(cardInfo).filter(k=>cardInfo(k)?.type==='trick'&&k!=='wuxie');
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const round=(c,s)=>{if(c.p(s).marks.bsRound?.number!==(c.g.round||1))c.p(s).marks.bsRound={number:c.g.round||1};return c.p(s).marks.bsRound;};
const ready=(c,s,k)=>c.has(s,k)&&!c.p(s).turnMarks[k];
const discardTurn=c=>{if(c.g.bsDiscardTurn?.serial!==(c.g.turnSerial||0))c.g.bsDiscardTurn={serial:c.g.turnSerial||0,ids:[],count:0};return c.g.bsDiscardTurn;};
const pool=(c,s,kind,predicate)=>own(c.p(s)).filter(k=>predicate(k)&&c.cardAllowed(s,virtual(kind,[face(c,s,k)]),'use'));
function* randomGain(c,s,predicate,n=1){const result=[];for(let i=0;i<n;i++){const ks=c.g.deck.filter(predicate);if(!ks.length)break;const k=ks[c.random(ks.length)];c.remove(k);result.push(k);}c.gain(s,...result);yield* c.flush();return result;}
function* usePhysical(c,s,k,label){const state={hurt:false};let used=false;yield* useCard(c,s,{...face(c,s,k),bsHurt:state},{noLimit:true,cancellable:true,confirmUse:function*(){used=true;if(label)c.voice(s,label);return true;}});return{used,hurt:state.hurt};}
function blackZhaowen(c,s,k){return perTurn(c,s).bsZhaowenBlack?.includes(k.id);}

export function activeSkills(c,s){const p=c.p(s),m=p.turnMarks,out=[];
 if(c.has(s,'bsQiaojian')&&others(c,s).some(t=>!m.bsQiaojian?.includes(t)))out.push(active('bsQiaojian','巧谏'));
 if(c.has(s,'bsWeiti')&&(m.bsWeiti||0)<2)out.push(active('bsWeiti','伪涕'));
 if(c.has(s,'bsFengying')&&!p.marks.bsFengying)out.push(active('bsFengying','奉迎'));
 if(ready(c,s,'bsJilie')&&costs(c,s).length)out.push(active('bsJilie','急烈'));
 if(c.has(s,'bsJianli')&&(m.bsJianli||0)<2&&own(p).length&&others(c,s).length)out.push(active('bsJianli','谏立'));
 if(ready(c,s,'bsKaiji'))out.push(active('bsKaiji','开济 · '+(p.marks.bsKaijiYin?'弃牌':'摸牌')));
 if(c.has(s,'bsJingzao')&&others(c,s).some(t=>!m.bsJingzao?.includes(t))&&(perTurn(c,s).bsJingzaoCount??3)>0)out.push(active('bsJingzao','经造'));
 if(c.has(s,'bsDuwu')&&!perTurn(c,s).bsDuwuBan&&others(c,s).some(t=>inRange(c,s,t)&&costs(c,s).length>=Math.max(0,c.p(t).hp)))out.push(active('bsDuwu','黩武'));
 if(c.has(s,'bsJiesi')&&(m.bsJiesi||0)<1+(m.bsJiesiBonus||0))out.push(active('bsJiesi','捷思'));
 if(c.has(s,'bsZhaowen'))for(const kind of ordinary)if(!perTurn(c,s).bsZhaowenNames?.includes(kind)&&pool(c,s,kind,k=>blackZhaowen(c,s,k)).some(k=>playable(c,s,virtual(kind,[face(c,s,k)]))))out.push(active('bsZhaowen/'+kind,'昭文 · '+cardInfo(kind).name));
 if(c.has(s,'bsSongci')&&c.alive().some(t=>!p.marks.bsSongci?.includes(t)))out.push(active('bsSongci','颂词'));
 return out;
}
export function* useSkill(c,s,id){if(!activeSkills(c,s).some(k=>k.value==='skill:'+id))return false;const p=c.p(s),[key,arg]=id.split('/');
 if(key==='bsZhaowen'){const k=yield* pick(c,s,pool(c,s,arg,k=>blackZhaowen(c,s,k)).filter(k=>playable(c,s,virtual(arg,[face(c,s,k)]))),'昭文 · 选择展示过的黑色牌');yield* useCard(c,s,virtual(arg,[face(c,s,k)]),{cancellable:true,conversionSkill:key,confirmUse:function*(){(perTurn(c,s).bsZhaowenNames??=[]).push(arg);c.remove(k);return true;}});return true;}
 c.voice(s,key);
 if(key==='bsQiaojian')yield* qiaojian(c,s);
 if(key==='bsWeiti'){p.turnMarks.bsWeiti=(p.turnMarks.bsWeiti||0)+1;yield* weiti(c,s);}
 if(key==='bsFengying'){p.marks.bsFengying=true;discard(c,[...p.hand],s);p.marks.bsFengyingRound=true;c.extraTurn(s);}
 if(key==='bsJilie'){p.turnMarks.bsJilie=true;yield* jilie(c,s);}
 if(key==='bsJianli'){p.turnMarks.bsJianli=(p.turnMarks.bsJianli||0)+1;yield* jianli(c,s);}
 if(key==='bsKaiji'){p.turnMarks.bsKaiji=true;const yin=p.marks.bsKaijiYin;p.marks.bsKaijiYin=!yin;if(!yin)c.draw(s,p.maxHp);else discard(c,yield* many(c,s,costs(c,s),'开济 · 可弃置至多体力上限张牌',0,Math.min(p.maxHp,costs(c,s).length)),s);}
 if(key==='bsJingzao')yield* jingzao(c,s);
 if(key==='bsDuwu')yield* duwu(c,s);
 if(key==='bsJiesi'){p.turnMarks.bsJiesi=(p.turnMarks.bsJiesi||0)+1;yield* jiesi(c,s);}
 if(key==='bsSongci')yield* songci(c,s);
 yield* c.flush();return true;
}
function* qiaojian(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s).filter(t=>!p.turnMarks.bsQiaojian?.includes(t)),'巧谏 · 选择双方弃牌的角色');(p.turnMarks.bsQiaojian??=[]).push(t);
 const a=yield* many(c,s,costs(c,s),'巧谏 · 秘密选择任意张弃牌',0,costs(c,s).length),b=yield* many(c,t,costs(c,t),'巧谏 · 秘密选择任意张弃牌',0,costs(c,t).length);
 const sum=(who,ks)=>ks.reduce((n,k)=>n+rank(face(c,who,k)),0),won=sum(s,a)>sum(t,b);discard(c,a,s);discard(c,b,t);yield* c.flush();
 if(won){yield* c.recover(s);const choice=yield* c.choose(s,'巧谏 · 令其下个回合获得哪种效果？',[{value:'repeat',label:'首张杀及锦囊可各额外结算一次'},{value:'ban',label:'不能使用伤害牌'}]);c.p(t).marks.bsQiaojianNext=choice;}
 else{const cards=[...a,...b].filter(k=>c.g.discard.some(v=>v.id===k.id));give(c,s,s,cards);(p.marks.bsQiaojianExempt??=[]).push(...cards.map(k=>k.id));yield* c.flush();}
}
function* weiti(c,s){const t=yield* seat(c,s,c.alive(),'伪涕 · 选择目标'),choice=yield* c.choose(s,'伪涕 · 选择效果',[{value:'hurt',label:'受到伤害，获得两张点数不同于其手牌的牌'},{value:'heal',label:'回复体力，弃置两张不同点数的牌'}]);
 if(choice==='hurt'){yield* damage(c,s,t);if(c.p(t).alive){const used=c.p(t).hand.map(k=>rank(face(c,t,k)));yield* randomGain(c,t,k=>!used.includes(rank(k)),2);}}
 else{yield* c.recover(t);const ks=costs(c,t),n=Math.min(2,new Set(ks.map(k=>rank(face(c,t,k)))).size);const selected=yield* c.chooseCards(t,'伪涕 · 弃置点数不同的牌',ks,{min:n,max:n,compatible:(a,b)=>rank(face(c,t,a))!==rank(face(c,t,b))});discard(c,selected,t);yield* c.flush();}
}
function* yuanrong(c,s){const ids=discardTurn(c).ids;
 for(const [shade,kinds] of [['black',ordinary],['red',['sha','tao','jiu']]]){
  const cards=c.g.discard.filter(k=>ids.includes(k.id)&&color(k)===shade),options=[];
  for(const k of cards)for(const kind of kinds)if(playable(c,s,virtual(kind,[k]),{noLimit:true}))options.push({value:k.id+'/'+kind,label:c.label(k)+' → '+cardInfo(kind).name});
  if(!options.length){if(shade==='black')return;continue;}
  const v=yield* c.choose(s,'圆融 · 可使用本回合进入弃牌堆的'+(shade==='black'?'黑色锦囊':'红色基本牌'),[...options,{value:'pass',label:'不发动'}]);if(v==='pass'){if(shade==='black')return;continue;}
  const [id,kind]=v.split('/'),k=cards.find(k=>k.id===id);yield* useCard(c,s,virtual(kind,[k]),{noLimit:true,cancellable:true,conversionSkill:'bsYuanrong',confirmUse:function*(){c.remove(k);return true;}});
 }
}
function* zhengbi(c,s){const t=yield* seat(c,s,others(c,s),'征辟 · 可选择一名其他角色',true);if(t==null)return;const basics=own(c.p(s)).filter(k=>category(face(c,s,k))==='basic'),options=[{value:'watch',label:'其本阶段得牌后获得其手牌和装备各一张'}];if(basics.length)options.push({value:'give',label:'交给其一张基本牌并收取回馈'});
 const choice=yield* c.choose(s,'征辟 · 选择效果',options);c.voice(s,'bsZhengbi');if(choice==='watch'){c.p(s).turnMarks.bsZhengbi={target:t,gained:false};return;}
 const k=yield* pick(c,s,basics,'征辟 · 交出一张基本牌');give(c,s,t,[k]);yield* c.flush();const cards=own(c.p(t)),other=cards.filter(k=>category(face(c,t,k))!=='basic'),base=cards.filter(k=>category(face(c,t,k))==='basic'),choices=[];if(other.length)choices.push({value:'other',label:'交出一张非基本牌'});if(base.length>=2)choices.push({value:'basic',label:'交出两张基本牌'});if(!choices.length)return;
 const branch=yield* c.choose(t,'征辟 · 交给对方牌',choices),n=branch==='basic'?2:1;give(c,t,s,yield* many(c,t,branch==='basic'?base:other,'征辟 · 选择交出的牌',n,n));yield* c.flush();
}
function* jilie(c,s){const ks=costs(c,s),cards=yield* many(c,s,ks,'急烈 · 弃置任意张牌',1,ks.length),n=new Set(cards.map(k=>face(c,s,k).suit)).size*2;discard(c,cards,s);yield* c.flush();
 for(let i=0;i<n&&c.p(s).alive;i++){const result=yield* judge(c,s,'急烈');if(result?.kind!=='sha')continue;const card={...virtual('sha',[],result.nature),suit:result.suit,rank:result.rank,bsJilie:true};if(playable(c,s,card,{noLimit:true})&&(yield* ask(c,s,'急烈 · 视为使用判定结果的杀？')))yield* useCard(c,s,card,{noLimit:true});}
}
function* jianli(c,s){const cards=yield* many(c,s,own(c.p(s)),'谏立 · 交出至多两张牌',1,Math.min(2,own(c.p(s)).length)),t=yield* seat(c,s,others(c,s),'谏立 · 选择接收者');give(c,s,t,cards);yield* c.flush();
 const k=yield* pick(c,t,c.p(t).hand.filter(k=>playable(c,t,face(c,t,k),{noLimit:true})),'谏立 · 可使用一张手牌，否则对桓阶造成伤害',true),result=k?yield* usePhysical(c,t,k):null;if((!result?.used||!result.hurt)&&c.p(t).alive&&c.p(s).alive)yield* damage(c,t,s);
}
function qingValue(p){return[p.hp,p.hand.length,p.equip.length].filter(n=>n===1).length;}
function* qingzheng(c,s){const p=c.p(s),x=qingValue(p),old=p.marks.bsQingzhengX??x;p.marks.bsQingzhengX=x;if(x<=old||!x)return;
 const turn=perTurn(c,s),used=turn.bsQingzheng??=[],options=[];if(!used.includes('draw'))options.push({value:'draw',label:'摸'+x+'张牌'});if(!used.includes('heal')&&p.hp<p.maxHp)options.push({value:'heal',label:'回复'+x+'点体力'});if(!used.includes('equip')&&c.g.deck.some(k=>category(k)==='equip'&&c.canEquip(s,k)))options.push({value:'equip',label:'随机装备'+x+'张牌'});if(!options.length)return;
 const choice=yield* c.choose(s,'清政 · X增大至'+x,[...options,{value:'pass',label:'不发动'}]);if(choice==='pass')return;c.voice(s,'bsQingzheng');used.push(choice);
 if(x===3){turn.bsQingzheng=[];(p.marks.bsQingzhengUnlimited??=[]).push(...p.hand.map(k=>k.id));}
 if(choice==='draw')c.draw(s,x);else if(choice==='heal')yield* c.recover(s,x);else for(let i=0;i<x;i++){
  const pool=c.g.deck.filter(k=>category(k)==='equip'&&c.canEquip(s,k));if(!pool.length)break;const k=pool[c.random(pool.length)],slot=equipmentSlot(k);for(const old of p.equip.filter(v=>equipmentSlot(v)===slot))c.discard(old,s);c.remove(k);c.placeFieldCard(s,'equip',k);yield* c.flush();
 }
 yield* c.flush();
}
function* jingzao(c,s){const p=c.p(s),turn=perTurn(c,s),t=yield* seat(c,s,others(c,s).filter(t=>!p.turnMarks.bsJingzao?.includes(t)),'经造 · 选择本阶段未选择的角色');(p.turnMarks.bsJingzao??=[]).push(t);
 const cards=Array.from({length:Math.min(turn.bsJingzaoCount??3,c.g.deck.length+c.g.discard.length)},()=>c.takeTop());show(c,s,cards);const kinds=new Set(cards.map(k=>cardInfo(k.kind).name)),cost=yield* pick(c,t,costs(c,t).filter(k=>kinds.has(cardInfo(face(c,t,k).kind).name)),'经造 · 可弃置与亮出牌同名的牌',true);
 if(cost){c.discard(cost,t);turn.bsJingzaoCount=(turn.bsJingzaoCount??3)+1;discard(c,cards);}
 else{const taken=[];for(const name of kinds){const pool=cards.filter(k=>cardInfo(k.kind).name===name);taken.push(pool[c.random(pool.length)]);}give(c,s,s,taken);discard(c,cards.filter(k=>!taken.includes(k)));turn.bsJingzaoCount=(turn.bsJingzaoCount??3)-taken.length;}
 yield* c.flush();
}
function* duwu(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>inRange(c,s,t)&&costs(c,s).length>=Math.max(0,c.p(t).hp)),'黩武 · 选择攻击范围内角色'),n=Math.max(0,c.p(t).hp),cards=yield* many(c,s,costs(c,s),'黩武 · 弃置目标体力数的牌',n,n);discard(c,cards,s);yield* c.flush();const state={owner:s,target:t,dying:false,quit:false};(c.g.bsDuwu??=[]).push(state);try{yield* damage(c,s,t);}finally{c.g.bsDuwu.splice(c.g.bsDuwu.indexOf(state),1);}if(state.dying&&state.quit&&c.p(s).alive){perTurn(c,s).bsDuwuBan=true;yield* c.loseHp(s);}
}
function* jiesi(c,s){const p=c.p(s),n=Number(yield* c.choose(s,'捷思 · 选择牌名字数',Array.from({length:5},(_,i)=>({value:String(i+1),label:(i+1)+'字'})))),cards=yield* randomGain(c,s,k=>countName(k)===n),k=cards[0];if(!k)return;
 const previous=p.turnMarks.bsJiesiNames??=[],name=cardInfo(k.kind).name;if(previous.includes(name))return;previous.push(name);const ks=costs(c,s);if(ks.length<n||!(yield* ask(c,s,'捷思 · 弃置'+n+'张牌以增加本阶段发动次数？')))return;discard(c,yield* many(c,s,ks,'捷思 · 选择弃置牌',n,n),s);p.turnMarks.bsJiesiBonus=(p.turnMarks.bsJiesiBonus||0)+1;yield* c.flush();
}
function* songci(c,s){const p=c.p(s),t=yield* seat(c,s,c.alive().filter(t=>!p.marks.bsSongci?.includes(t)),'颂词 · 选择本局未发动过的角色');(p.marks.bsSongci??=[]).push(t);if(c.p(t).hand.length<=c.p(t).hp)c.draw(t,2);else{const ks=costs(c,t),n=Math.min(2,ks.length);discard(c,yield* many(c,t,ks,'颂词 · 弃置两张牌',n,n),t);}yield* c.flush();}
function* bifa(c,s){const p=c.p(s);if(!p.hand.length)return;const t=yield* seat(c,s,others(c,s).filter(t=>!c.p(t).piles?.bsBifa?.length),'笔伐 · 可将一张手牌扣置于其他角色武将牌上',true);if(t==null)return;const k=yield* pick(c,s,p.hand,'笔伐 · 选择扣置的牌');c.voice(s,'bsBifa');c.toPile(t,'bsBifa',[k],s);c.p(t).marks.bsBifaSource=s;yield* c.flush();}
function* settleBifa(c,s){const p=c.p(s),k=p.piles?.bsBifa?.[0],from=p.marks.bsBifaSource;if(!k)return;
 const ks=c.p(from)?.alive?p.hand.filter(v=>category(face(c,s,v))===category(k)):[],cost=yield* pick(c,s,ks,'笔伐 · 扣置牌为'+c.label(k)+'，可交出同类别手牌以获得它',true);delete p.marks.bsBifaSource;
 if(cost){give(c,s,from,[cost]);give(c,s,s,[k]);yield* c.flush();}else{c.discard(k,s);yield* c.flush();yield* c.loseHp(s);}
}
function* xicha(c,s,d){if(d.source==null||!c.p(d.source).alive)return;
 for(let i=0;i<d.amount&&c.p(d.source).hand.length>=2;i++){if(!(yield* ask(c,s,'析察 · 观看来源手牌并秘密选择两张？')))continue;c.voice(s,'bsXicha');const selected=yield* many(c,s,c.p(d.source).hand,'析察 · 对方手牌：'+c.p(d.source).hand.map(k=>c.label(face(c,d.source,k))).join('、')+'；秘密标记两张',2,2);(c.p(d.source).marks.bsXicha??=[]).push({owner:s,ids:selected.map(k=>k.id)});}
}
function* zhaohan(c,s){const p=c.p(s),targets=c.alive().filter(t=>!c.p(t).hand.length);let t=null;if(targets.length)t=yield* seat(c,s,targets,'昭汉 · 可交给空手角色两张手牌，或弃置两张手牌',true);
 if(t!=null&&p.hand.length>=2)give(c,s,t,yield* many(c,s,p.hand,'昭汉 · 交出两张手牌',2,2));else{const ks=p.hand.filter(k=>c.canDiscard(s,s,k)),n=Math.min(2,ks.length);discard(c,yield* many(c,s,ks,'昭汉 · 弃置两张手牌',n,n),s);}yield* c.flush();
}
function* jinjie(c,s,t){if(round(c,s).jinjie)return;const v=yield* c.choose(s,'尽节 · 可令濒死角色摸0至3张牌',[...Array.from({length:4},(_,i)=>({value:String(i),label:i+'张'})),{value:'pass',label:'不发动'}]);if(v==='pass')return;round(c,s).jinjie=true;c.voice(s,'bsJinjie');const n=Number(v);c.draw(t,n);yield* c.flush();
 const ks=c.p(s).hand.filter(k=>c.canDiscard(s,s,k));if(ks.length>=n&&(yield* ask(c,s,'尽节 · 弃置'+n+'张手牌令其回复1点体力？'))){discard(c,yield* many(c,s,ks,'尽节 · 弃置手牌',n,n),s);yield* c.flush();yield* c.recover(t);}
}
function* juee(c,s,turnSeat){if(round(c,s).juee||!discardTurn(c).count)return;const t=yield* seat(c,s,turnSeat===s?others(c,s):[turnSeat],'举讹 · 可选择另一名角色，随机使用本回合弃牌数张牌',true);if(t==null||t===s)return;round(c,s).juee=true;c.voice(s,'bsJuee');const n=Math.min(discardTurn(c).count,c.p(t).maxHp);
 for(let i=0;i<n&&c.p(s).alive&&c.p(t).alive;i++){
  const kind=['sha','guohe','wugu'][c.random(3)],k=virtual(kind),targets=[s,t].filter(v=>playable(c,s,k,{target:v,singleTarget:true,noLimit:true}));if(!targets.length)continue;
  const target=yield* seat(c,s,targets,'举讹 · '+cardInfo(kind).name+'选择你们之间的目标');yield* useCard(c,s,k,{target,singleTarget:true,noLimit:true});
 }
}
function* pingxi(c,s){const targets=yield* manySeats(c,s,others(c,s),'平袭 · 可选择其他角色弃牌并使用杀',Math.min(discardTurn(c).count,others(c,s).length));if(!targets.length)return;c.voice(s,'bsPingxi');
 for(const t of c.order(c.g.turn).filter(t=>targets.includes(t))){const k=yield* zone(c,s,t,'平袭 · 弃置其一张牌');if(k)c.discard(k,s);yield* c.flush();}
 const legal=targets.filter(t=>c.p(t).alive&&playable(c,s,virtual('sha'),{target:t,noLimit:true,ignoreRange:true}));if(legal.length)yield* useCard(c,s,{...virtual('sha'),bsPingxiTargets:legal},{target:legal[0],singleTarget:true,noLimit:true,ignoreRange:true});
}
function* chouxi(c,s){const n=(round(c,s).chouxi||0)+1,available=damageKinds.filter(kind=>countName({kind})<=n&&playable(c,s,virtual(kind),{noLimit:true}));if(!available.length)return;
 const kind=yield* c.choose(s,'仇隙 · 可视为使用字数至多'+n+'的伤害牌',[...available.map(kind=>({value:kind,label:cardInfo(kind).name})),{value:'pass',label:'不发动'}]);if(kind==='pass')return;round(c,s).chouxi=n;c.voice(s,'bsChouxi');yield* useCard(c,s,virtual(kind),{noLimit:true});
}
function* quanshi(c,s,d){const p=c.p(s),turn=perTurn(c,s),n=countName(d.card),yin=!!p.marks.bsQuanshiYin;if(turn.bsQuanshiBan||!n||yin&&costs(c,s).length<n||!(yield* ask(c,s,'权势 · '+(yin?'弃置':'摸')+n+'张牌，令此牌不可响应？')))return;
 c.voice(s,'bsQuanshi');p.marks.bsQuanshiYin=!yin;d.noResponse=true;d.card.cannotRespondSeats=c.alive();d.card.bsQuanshi={yin,hurt:false,owner:s};
 if(yin)discard(c,yield* many(c,s,costs(c,s),'权势 · 弃置牌',n,n),s);else c.draw(s,n);yield* c.flush();
}
function* shuhe(c,source,d){if(!damageKinds.includes(d.card.kind))return;for(const owner of owners(c,'bsShuhe')){
 if(owner===source||perTurn(c,owner).bsShuhe||!(yield* ask(c,owner,'疏和 · 获得牌堆中的酒，并令使用者选择？')))continue;perTurn(c,owner).bsShuhe=true;c.voice(owner,'bsShuhe');yield* randomGain(c,owner,k=>k.kind==='jiu');
 const wine=virtual('jiu'),options=[{value:'draw',label:'令其摸一张牌'}];if(playable(c,source,wine,{noLimit:true}))options.unshift({value:'wine',label:'视为使用酒，此伤害牌无效'});
 const choice=yield* c.choose(source,'疏和 · 请选择',options);if(choice==='wine'){d.card.bsNullAll=true;yield* useCard(c,source,wine,{noLimit:true});}else{c.draw(owner,1);yield* c.flush();}
}}
function* targetSkills(c,source,d){if(d.card.kind==='wuxie')return;for(const t of [...d.targets]){
 const p=c.p(t),turn=perTurn(c,t),normal=d.card.kind==='sha'||cardInfo(d.card.kind)?.type==='trick';
 if(c.has(t,'bsEnyu')&&normal&&source!==t){const seen=turn.bsEnyu??=[];if(seen.includes(d.card.kind)){c.voice(t,'bsEnyu');(d.card.bsNullTargets??=[]).push(t);}else seen.push(d.card.kind);}
 if(c.has(t,'bsDanlao')&&normal&&d.targets.length>1&&(yield* ask(c,t,'啖酪 · 摸一张牌并令此牌对你无效？'))){c.voice(t,'bsDanlao');c.draw(t,1);(d.card.bsNullTargets??=[]).push(t);yield* c.flush();}
 if(c.has(t,'bsJiudun')&&source!==t&&color(d.card)==='black'){
  if(p.turnMarks.drunk){const k=yield* pick(c,t,p.hand.filter(k=>c.canDiscard(t,t,k)),'酒遁 · 可弃置一张手牌令此牌对你无效',true);if(k){c.voice(t,'bsJiudun');c.discard(k,t);(d.card.bsNullTargets??=[]).push(t);yield* c.flush();}}
  else if(yield* ask(c,t,'酒遁 · 摸一张牌并视为使用酒？')){c.voice(t,'bsJiudun');c.draw(t,1);yield* c.flush();if(playable(c,t,virtual('jiu'),{noLimit:true}))yield* useCard(c,t,virtual('jiu'),{noLimit:true});}
 }
}}
export function respondOptions(c,s,kind,opts={}){const out=[];
 if(c.has(s,'bsAocai')&&!opts.bsAocaiAttempted&&c.g.turn!==s&&['sha','shan','tao','jiu'].includes(kind))out.push({value:'skill:bsAocai',label:'傲才 · 查看牌堆顶基本牌'});
 if(kind==='wuxie'&&c.has(s,'bsZhaowen')&&!perTurn(c,s).bsZhaowenNames?.includes(kind)&&pool(c,s,kind,k=>blackZhaowen(c,s,k)).length)out.push({value:'skill:bsZhaowen',label:'昭文 · 展示过的黑色牌当无懈可击'});return out;
}
export function* respondSkill(c,s,kind,value,opts={}){if(!respondOptions(c,s,kind,opts).some(k=>k.value===value))return null;
 if(value==='skill:bsZhaowen'){const k=yield* pick(c,s,pool(c,s,kind,k=>blackZhaowen(c,s,k)),'昭文 · 选择当无懈可击的黑色牌'),v=virtual(kind,[face(c,s,k)]);(perTurn(c,s).bsZhaowenNames??=[]).push(kind);c.voice(s,'bsZhaowen');c.remove(k);yield* c.flush();return v;}
 c.voice(s,'bsAocai');const top=Array.from({length:Math.min(c.p(s).hand.length?2:4,c.g.deck.length+c.g.discard.length)},()=>c.takeTop()),usable=top.filter(k=>(k.kind===kind||kind==='tao'&&opts.selfWine&&k.kind==='jiu')&&c.cardAllowed(s,k,opts.forUse?'use':'respond'));
 const chosen=yield* pick(c,s,usable,'傲才 · 牌堆顶为'+top.map(k=>c.label(k)).join('、')+'，可选择所需基本牌',true);c.g.deck.push(...top.filter(k=>k!==chosen).reverse());if(!chosen)opts.bsAocaiAttempted=true;return chosen?{...virtual(chosen.kind,[chosen],chosen.nature)}:null;
}
export const preserveWine=(c,s)=>c.has(s,'bsJiudun');
export const canDiscard=(c,from,owner,k)=>!(c.p(owner).hand.some(v=>v.id===k.id)&&c.p(owner).marks.bsJilei?.includes(category(face(c,owner,k))));
export function cardAllowed(c,s,k,mode){const p=c.p(s),hand=mats(k).filter(k=>p.hand.some(v=>v.id===k.id)||c.removedFromHand?.(s,k.id));if(hand.length&&hand.some(k=>p.marks.bsJilei?.includes(category(face(c,s,k)))))return false;return mode!=='use'||p.turnMarks.bsQiaojianEffect!=='ban'||!damageKinds.includes(k.kind);}
export const ignoresCardLimit=(c,s,t,k)=>mats(k).length>0&&mats(k).every(v=>(c.p(s).marks.bsQingzhengUnlimited||[]).includes(v.id)||(c.p(s).marks.bsChouxiUnlimited||[]).includes(v.id));
export function* heroHook(c,event,s,d={}){const p=c.p(s),m=p.turnMarks,turn=perTurn(c,s);
 for(const owner of owners(c,'bsQingzheng'))if(event!=='gameStart')yield* qingzheng(c,owner);
 if(event==='gameStart'&&c.has(s,'bsQingzheng'))p.marks.bsQingzhengX=qingValue(p);
 if(event==='turnBeginning'){
  delete p.marks.bsJilei;
  if(p.marks.bsQiaojianNext){m.bsQiaojianEffect=p.marks.bsQiaojianNext;delete p.marks.bsQiaojianNext;}
 }
 if(event==='turnStart'){
  yield* settleBifa(c,s);
  if(p.marks.bsFengyingRound){delete p.marks.bsFengyingRound;if(c.alive().every(t=>p.hp<=c.p(t).hp)){c.draw(s,Math.max(0,p.maxHp-p.hand.length));yield* c.flush();}}
 }
 if(event==='enterPlayPhase'){
  for(const k of ['bsQiaojian','bsWeiti','bsJilie','bsJianli','bsKaiji','bsJingzao','bsJiesi','bsJiesiBonus','bsJiesiNames'])delete m[k];
  if(c.has(s,'bsZhengbi'))yield* zhengbi(c,s);
  if(c.has(s,'bsZhaowen')&&p.hand.length&&(yield* ask(c,s,'昭文 · 展示所有手牌以获得本回合转化和摸牌效果？'))){c.voice(s,'bsZhaowen');show(c,s,p.hand.map(k=>face(c,s,k)));turn.bsZhaowenBlack=p.hand.filter(k=>color(face(c,s,k))==='black').map(k=>k.id);turn.bsZhaowenRed=p.hand.filter(k=>isRed(face(c,s,k))).map(k=>k.id);yield* c.flush();}
 }
 if(event==='afterGainCards'&&c.g.inPlay&&c.g.turn!=null){const mark=c.p(c.g.turn).turnMarks.bsZhengbi;if(mark?.target===s)mark.gained=true;}
 if(event==='afterPlayPhase'&&m.bsZhengbi){const mark=m.bsZhengbi;delete m.bsZhengbi;if(mark.gained&&c.p(mark.target).alive){const q=c.p(mark.target),cards=[q.hand.length?q.hand[c.random(q.hand.length)]:null,q.equip.length?q.equip[c.random(q.equip.length)]:null].filter(Boolean);give(c,mark.target,s,cards,s);yield* c.flush();}}
 if(event==='drawPhase'&&!d.skip&&c.has(s,'bsZhaohan')&&(yield* ask(c,s,'昭汉 · 多摸两张牌，然后交牌或弃牌？'))){c.voice(s,'bsZhaohan');d.count+=2;m.bsZhaohan=true;}
 if(event==='afterDrawPhase'&&m.bsZhaohan){delete m.bsZhaohan;yield* zhaohan(c,s);}
 if(event==='cardsEnteredDiscard')for(const k of d.cards)if(!discardTurn(c).ids.includes(k.id))discardTurn(c).ids.push(k.id);
 if(event==='cardsDiscarded'){
  discardTurn(c).count+=d.cards.length;
  if(c.has(s,'bsChouxi')){const hand=d.cards.filter(k=>turn.bsLostZones?.[k.id]==='hand');if(hand.length>p.hand.length){const n=round(c,s).chouxi||0,cards=yield* randomGain(c,s,k=>damageKinds.includes(k.kind)&&countName(k)<=n);(p.marks.bsChouxiUnlimited??=[]).push(...cards.map(k=>k.id));}}
 }
 if(event==='useCard'){
  if(d.card.kind==='sha')turn.bsSlashCount=(turn.bsSlashCount||0)+1;
  if(d.card.bsPingxiTargets)d.targets.splice(0,d.targets.length,...d.card.bsPingxiTargets);
  const watchers=p.marks.bsXicha||[];delete p.marks.bsXicha;for(const watch of watchers)if(mats(d.card).some(k=>watch.ids.includes(k.id))&&c.p(watch.owner).alive){d.card.bsNullAll=true;(d.card.bsXichaOwners??=[]).push(watch.owner);}
  if(m.bsQiaojianEffect==='repeat'&&(d.card.kind==='sha'||category(d.card)==='trick')){const type=d.card.kind==='sha'?'sha':'trick';if(!m['bsQiaojianUsed'+type]){m['bsQiaojianUsed'+type]=true;if(yield* ask(c,s,'巧谏 · 令本回合首张'+(type==='sha'?'杀':'锦囊')+'额外结算一次？'))d.effectCount=(d.effectCount||1)+1;}}
  if(c.has(s,'bsZhidui')){const previous=c.g.bsLastUsed;if(previous&&!turn.bsZhiduiBan){const equal=countName(previous)===countName(d.card),same=category(previous)===category(d.card);if(!equal&&!same)turn.bsZhiduiBan=true;else if(equal&&same){const choice=yield* c.choose(s,'智对 · 可选择一项',[{value:'draw',label:'摸两张牌'},{value:'free',label:'此牌不计入次数'},{value:'pass',label:'不发动'}]);if(choice!=='pass'){c.voice(s,'bsZhidui');if(choice==='draw'){c.draw(s,2);yield* c.flush();}else{d.noShaCount=true;d.noJiuCount=true;}}}}}
  c.g.bsLastUsed={kind:d.card.kind};
  if(c.has(s,'bsZhaowen')&&mats(d.card).some(k=>turn.bsZhaowenRed?.includes(k.id))){c.voice(s,'bsZhaowen');c.draw(s,1);yield* c.flush();}
  if(c.has(s,'bsQuanshi'))yield* quanshi(c,s,d);
  yield* shuhe(c,s,d);
 }
 if(event==='targetsSpecified'){
  yield* targetSkills(c,s,d);
  if(d.card.bsNullAll)for(const target of d.targets)if(!d.ineffectiveTargets?.includes(target))(d.ineffectiveTargets??=[]).push(target);
 }
 if(event==='beforeCardEffect'&&(d.card.bsNullAll||d.card.bsNullTargets?.includes(s)))d.cancelled=true;
 if(event==='beforeDealDamage'&&!d.cancelled){
  if(d.card?.bsJilie)d.amount=perTurn(c,s).bsSlashCount||1;
  if(c.has(s,'bsJinjian')){if(turn.bsJinjianAttack){delete turn.bsJinjianAttack;d.amount--;}else if(yield* ask(c,s,'进谏 · 此次伤害+1，本回合下次造成伤害-1？')){c.voice(s,'bsJinjian');turn.bsJinjianAttack=true;d.amount++;}}
 }
 if(event==='beforeDamage'&&!d.cancelled&&c.has(s,'bsJinjian')){if(turn.bsJinjianDefend){delete turn.bsJinjianDefend;d.amount++;}else if(yield* ask(c,s,'进谏 · 此次伤害-1，本回合下次受到伤害+1？')){c.voice(s,'bsJinjian');turn.bsJinjianDefend=true;d.amount--;}}
 if(event==='damageLanded'){if(d.card?.bsHurt)d.card.bsHurt.hurt=true;if(d.card?.bsQuanshi)d.card.bsQuanshi.hurt=true;}
 if(event==='damageResolved'&&d.reducedOrPrevented)for(const owner of owners(c,'bsRenzheng')){c.voice(owner,'bsRenzheng');c.draw(owner,2);yield* c.flush();}
 if(event==='afterDamage'){
  if(c.has(s,'bsXicha'))yield* xicha(c,s,d);
  if(c.has(s,'bsJilei')&&d.source!=null&&c.p(d.source).alive){const choice=yield* c.choose(s,'鸡肋 · 可禁止伤害来源使用、打出、弃置一类手牌',[{value:'basic',label:'基本牌'},{value:'trick',label:'锦囊牌'},{value:'equip',label:'装备牌'},{value:'pass',label:'不发动'}]);if(choice!=='pass'){c.voice(s,'bsJilei');(c.p(d.source).marks.bsJilei??=[]).push(choice);}}
  if(c.has(s,'bsChouxi'))yield* chouxi(c,s);
 }
 if(event==='dying'){for(const state of c.g.bsDuwu||[])if(state.target===s)state.dying=true;for(const owner of owners(c,'bsJinjie'))yield* jinjie(c,owner,s);}
 if(event==='quitDying')for(const state of c.g.bsDuwu||[])if(state.target===s&&state.dying)state.quit=true;
 if(event==='endPhase'){
  if(c.has(s,'bsBifa'))yield* bifa(c,s);
  if(c.has(s,'bsPingxi'))yield* pingxi(c,s);
  for(const owner of owners(c,'bsJuee'))yield* juee(c,owner,s);
 }
 if(event==='turnEnd'||event==='turnFinished'&&d.skipped)if(c.has(s,'bsYuanrong'))yield* yuanrong(c,s);
 if(event==='afterDiscardPhase'&&c.has(s,'bsSongci')&&c.alive().every(t=>p.marks.bsSongci?.includes(t))){c.voice(s,'bsSongci');c.draw(s,1);yield* c.flush();}
 if(event==='discardPhase')for(const id of p.marks.bsQiaojianExempt||[])d.exemptHandIds.add(id);
 if(event==='loseCards')d.cards.forEach((k,i)=>(turn.bsLostZones??={})[k.id]=d.zones?.[i]);
 if(event==='loseCards'&&p.marks.bsQiaojianExempt)p.marks.bsQiaojianExempt=p.marks.bsQiaojianExempt.filter(id=>!d.cards.some(k=>k.id===id));
 if(event==='cardFinished'){
  for(const owner of d.card.bsXichaOwners||[]){const cards=mats(d.card).filter(k=>c.g.discard.some(v=>v.id===k.id));give(c,owner,owner,cards);yield* c.flush();}
  if(d.card.bsQuanshi){const state=d.card.bsQuanshi;if(state.yin===state.hurt)perTurn(c,state.owner).bsQuanshiBan=true;delete d.card.bsQuanshi;}
  delete d.card.bsXichaOwners;delete d.card.bsNullAll;delete d.card.bsNullTargets;
  for(const mark of ['bsQingzhengUnlimited','bsChouxiUnlimited'])if(p.marks[mark])p.marks[mark]=p.marks[mark].filter(id=>!mats(d.card).some(k=>k.id===id));
 }
 for(const owner of owners(c,'bsQingzheng'))yield* qingzheng(c,owner);
}
export function publicState(g,p,viewer){return{marks:[...(p.piles?.bsBifa?.length?['笔伐 × 1']:[]),...(p.marks.bsJilei?.length?['鸡肋 · '+p.marks.bsJilei.map(v=>({basic:'基本',trick:'锦囊',equip:'装备'})[v]).join('、')]:[])],piles:p.piles?.bsBifa?.length&&viewer===p.marks.bsBifaSource?[{label:'笔伐（暗置）',cards:p.piles.bsBifa}]:[]};}

// Reset only the owner's skill counters and rewritten skill state.
export const skillState = {
  "bsFengying": [
    "marks.bsFengying",
    "marks.bsFengyingRound"
  ],
  "bsShuhe": [
    "marks.annualTurn.bsShuhe"
  ],
  "bsJinjie": [
    "marks.bsRound.jinjie"
  ],
  "bsJuee": [
    "marks.bsRound.juee"
  ],
  "bsQingzheng": [
    "marks.bsQingzhengX",
    "marks.annualTurn.bsQingzheng",
    "marks.bsQingzhengUnlimited"
  ],
  "bsKaiji": [
    "marks.bsKaijiYin"
  ],
  "bsJingzao": [
    "marks.annualTurn.bsJingzaoCount"
  ],
  "bsDuwu": [
    "marks.annualTurn.bsDuwuBan"
  ],
  "bsZhidui": [
    "marks.annualTurn.bsZhiduiBan"
  ],
  "bsJiesi": [
    "turnMarks.bsJiesiBonus",
    "turnMarks.bsJiesiNames"
  ],
  "bsZhaowen": [
    "marks.annualTurn.bsZhaowenBlack",
    "marks.annualTurn.bsZhaowenRed",
    "marks.annualTurn.bsZhaowenNames"
  ],
  "bsSongci": [
    "marks.bsSongci"
  ],
  "bsQuanshi": [
    "marks.bsQuanshiYin",
    "marks.annualTurn.bsQuanshiBan"
  ],
  "bsChouxi": [
    "marks.bsRound.chouxi",
    "marks.bsChouxiUnlimited"
  ],
  "bsJinjian": [
    "marks.annualTurn.bsJinjianAttack",
    "marks.annualTurn.bsJinjianDefend"
  ]
};
