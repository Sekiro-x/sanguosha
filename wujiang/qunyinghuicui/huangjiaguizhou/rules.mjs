import {cardInfo,cardNames,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,inRange,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,slash,top,virtual,zone} from '../../yijiangchengming/shared.mjs';
const suits=['spade','heart','club','diamond'];
// Fixed pool and skill exclusions: https://wiki.biligame.com/sgs/全惠解技能池
export const ligongPoolNames='孙尚香,大乔,小乔,周妃,吴国太,步练师,孙鲁班,徐氏,大乔小乔,孙鲁育,陆郁生,潘淑,周夷,赵嫣,张媱,滕公主,张嫙,孙茹,滕芳兰,芮姬,谢灵毓,孙翎鸾,朱佩兰,孙寒华,星孙尚香,张怀,徐馨,袁姬,威孙尚香,陆文漪'.split(',');
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const black=k=>k?.suit==='spade'||k?.suit==='club'||k?.color==='black';
const harm=k=>['sha','juedou','huogong','nanman','wanjian','shandian'].includes(k.kind);
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
const params=p=>p.marks.huishuNumbers??=[3,1,2];
const knows=(c,p,id)=>!p.disabledSkills?.includes(id)&&(c.heroes[p.hero]?.skills[id]||p.extraSkills?.includes(id));
const uniqueHand=(c,s)=>others(c,s).every(t=>c.p(s).hand.length>c.p(t).hand.length);
function grant(c,s,id){const p=c.p(s);if(!(p.extraSkills??=[]).includes(id))p.extraSkills.push(id);p.disabledSkills=p.disabledSkills?.filter(k=>k!==id);}
function* adjust(c,s,n){const p=c.p(s);if(p.hand.length<n)c.draw(s,n-p.hand.length);else if(p.hand.length>n){const pool=p.hand.filter(k=>c.canDiscard(s,s,k)),count=Math.min(pool.length,p.hand.length-n);discard(c,yield* many(c,s,pool,'调整手牌至'+n+'张',count,count),s);}yield* c.flush();}
function* fengyan(c,s,mode){const p=c.p(s),targets=others(c,s).filter(t=>mode==='hp'?c.p(t).hp<=p.hp&&c.p(t).hand.length:c.p(t).hand.length<=p.hand.length&&playable(c,s,virtual('sha'),{target:t,noLimit:true}));const t=yield* seat(c,s,targets,'讽言 · 选择一名角色');p.turnMarks['fengyan'+mode]=true;c.voice(s,'dingshangwanFengyan');if(mode==='hp'){const k=yield* pick(c,t,c.p(t).hand,'讽言 · 交给其一张手牌');give(c,t,s,[k]);yield* c.flush();}else yield* useCard(c,s,virtual('sha'),{target:t,noLimit:true});}
function* fudao(c,s){const t=yield* seat(c,s,others(c,s),'抚悼 · 选择相伴的角色');if(t==null)return;c.voice(s,'dingshangwanFudao');c.p(s).marks.fudaoTarget=t;(c.g.fudaoBonds??=[]).push({owner:s,partner:t});}
function* yishu(c,s){const values=params(c.p(s)),min=Math.min(...values),max=Math.max(...values),choose=function*(value,label){const options=values.map((n,i)=>({n,i})).filter(e=>e.n===value);return options.length===1?options[0].i:Number(yield* c.choose(s,label,options.map(e=>({value:String(e.i),label:['摸牌数','弃牌数','弃牌阈值与获得数'][e.i]}))));};const lo=yield* choose(min,'易数 · 选择一个最小数字+2'),hi=yield* choose(max,'易数 · 选择一个最大数字-1');c.voice(s,'quanh uijieYishu'.replace(' ',''));values[lo]+=2;values[hi]=Math.max(0,values[hi]-1);}
function* huishu(c,s){if(!(yield* ask(c,s,'慧淑 · 按当前数字摸牌、弃牌并获得弃牌奖励？')))return;const p=c.p(s);p.turnMarks.huishuArmed=true;c.voice(s,'quanh uijieHuishu'.replace(' ',''));const [draw,drop]=params(p);c.draw(s,draw);yield* c.flush();const pool=p.hand.filter(k=>c.canDiscard(s,s,k)),n=Math.min(drop,pool.length);discard(c,yield* many(c,s,pool,'慧淑 · 弃置'+n+'张手牌',n,n),s);yield* c.flush();}
function* ligong(c,s){const p=c.p(s);p.marks.ligongAwake=true;c.voice(s,'quanh uijieLigong'.replace(' ',''));p.maxHp++;yield* c.recover(s);(p.disabledSkills??=[]).push('quanh uijieYishu'.replace(' ',''));let pool=ligongPoolNames.map(id=>[id,c.heroes[id]]).filter(([id,h])=>h&&id!==p.hero),selected=[];while(selected.length<4&&pool.length)selected.push(pool.splice(c.random(pool.length),1)[0]);const choices=[];for(const [id,h] of selected)for(const [skill,text] of Object.entries(h.skills))if(!/^[^：]+：(?:主公技，)?(?:限定技|觉醒技)/.test(text)&&!c.has(s,skill)&&!choices.some(o=>o.value===skill))choices.push({value:skill,label:(h.displayName||id)+' · '+text.split('：')[0]});const gained=[];while(gained.length<2){const options=choices.filter(o=>!gained.includes(o.value));if(!options.length)break;const value=yield* c.choose(s,'离宫 · 可获得抽取武将的至多两个技能',[...options,{value:'done',label:'完成选择'}]);if(value==='done')break;gained.push(value);grant(c,s,value);}if(gained.length)(p.disabledSkills??=[]).push('quanh uijieHuishu'.replace(' ',''));else c.draw(s,3);yield* c.flush();}
function* mogui(c,s,option,d){const p=c.p(s),used=p.marks.moguiUsed??=[];if(used.includes(option))return;if(!(yield* ask(c,s,'漠规 · 发动第'+(option+1)+'项？')))return;used.push(option);c.voice(s,'liuxuanMogui');let count=0;if(option===2){const cards=yield* many(c,s,costs(c,s),'漠规 · 可弃置至多五张牌',0,5);count=cards.length;discard(c,cards,s);yield* c.flush();}const t=yield* seat(c,s,c.alive(),'漠规 · 选择受益角色');if(option===0){yield* c.recover(t);for(const k of [...c.p(t).judges])c.discard(k,s);yield* c.flush();}else if(option===1){c.p(t).marks.moguiDraw=(c.p(t).marks.moguiDraw||0)+1;c.p(t).marks.moguiSha=(c.p(t).marks.moguiSha||0)+1;}else{c.p(t).marks.moguiHand=(c.p(t).marks.moguiHand||0)+1;if(t===s&&d)d.limit++;c.draw(t,count);yield* c.flush();}}
function* zunjian(c,s){const p=c.p(s);p.marks.zunjianAwake=true;c.voice(s,'liuxuanZunjian');yield* c.recover(s);const choice=yield* c.choose(s,'遵谏 · 选择觉醒效果',[{value:'reset',label:'摸两张牌并复原漠规'},{value:'change',label:'再回复1点体力，失去漠规并修改仁诚'}]);if(choice==='reset'){p.marks.moguiUsed=[];c.draw(s,2);yield* c.flush();}else{yield* c.recover(s);(p.disabledSkills??=[]).push('liuxuanMogui');p.marks.renchengChanged=true;}}
function* rencheng(c,s){const p=c.p(s),n=p.marks.renchengChanged?3:2;p.turnMarks.liuxuanRencheng=true;c.voice(s,'liuxuanRencheng');c.draw(s,n);yield* c.flush();const t=yield* seat(c,s,others(c,s),'仁诚 · 可交给一名其他角色至多'+n+'张牌',true);if(t==null)return;const cards=yield* many(c,s,own(p),'仁诚 · 选择交出的牌',0,n),types=new Set(cards.map(k=>category(face(c,s,k))));give(c,s,t,cards);yield* c.flush();if(!p.marks.renchengChanged)return;if(types.has('basic'))c.p(t).marks.renchengPending=true;if(types.has('trick')){const target=yield* seat(c,s,c.alive().filter(v=>field(c,s,v,{judge:true}).length),'仁诚 · 可弃置一名角色区域内的一张牌',true);if(target!=null){const k=yield* zone(c,s,target,'仁诚 · 选择弃牌',{judge:true});if(k)c.discard(k,s);yield* c.flush();}}if(types.has('equip')){yield* c.recover(s);yield* c.recover(t);}}
function* suifu(c,s,current){const seats=[...new Set([s,c.g.first])],hurt=seats.reduce((n,t)=>n+(perTurn(c,t).royalDamage||0),0);if(hurt<2||!(yield* ask(c,s,'绥抚 · 将当前角色所有手牌置顶，然后视为使用五谷丰登？')))return;c.voice(s,'liuyuSuifu');const hand=[...c.p(current).hand];for(const k of hand)c.remove(k,s);for(const k of [...hand].reverse())c.g.deck.push(c.printed(k));yield* c.flush();yield* useCard(c,s,virtual('wugu'));}
function* bijing(c,s){if(!(yield* ask(c,s,'辟境 · 更新自己和所选角色的自牧？')))return;const chosen=yield* manySeats(c,s,others(c,s),'辟境 · 可选择获得自牧的其他角色',others(c,s).length);c.voice(s,'liuyuBijing');for(const t of c.alive())if(c.p(t).marks.zimuSources)delete c.p(t).marks.zimuSources[s];for(const t of [s,...chosen]){(c.p(t).marks.zimuSources??={})[s]=true;c.p(t).disabledSkills=c.p(t).disabledSkills?.filter(id=>id!=='liuyuZimu');}}
function* wanwei(c,s,cards){if(perTurn(c,s).wanwei||!cards.length||!(yield* ask(c,s,'挽危 · 获得牌堆中一张同名牌（没有则摸一张）？')))return;perTurn(c,s).wanwei=true;c.voice(s,'bianfurenWanwei');const names=[...new Set(cards.map(k=>k.kind))],matches=c.g.deck.filter(k=>names.includes(k.kind));if(matches.length){const k=matches[c.random(matches.length)];c.remove(k);c.gain(s,k);}else c.draw(s,1);yield* c.flush();}
function* bizu(c,s){const p=c.p(s),targets=c.alive().filter(t=>c.p(t).hand.length===p.hand.length),key=[...targets].sort((a,b)=>a-b).join(',');c.voice(s,'bianyueBizu');const repeated=p.turnMarks.bizuSets?.includes(key);(p.turnMarks.bizuSets??=[]).push(key);for(const t of c.order(s).filter(t=>targets.includes(t)))c.draw(t,1);yield* c.flush();if(repeated){p.turnMarks.bizuStopped=true;yield* c.recover(s);}}
function* wuxie(c,s){const t=yield* seat(c,s,others(c,s),'无胁 · 可与一名其他角色交换手牌，再将伤害牌置底',true);if(t==null)return;c.voice(s,'bianyueWuxie');const a=[...c.p(s).hand],b=[...c.p(t).hand];for(const k of [...a,...b])c.remove(k,s);c.gain(s,...b);c.gain(t,...a);yield* c.flush();const cards=c.p(s).hand.filter(k=>harm(face(c,s,k)));for(const k of cards)c.remove(k);c.g.deck.unshift(...cards.map(k=>c.printed(k)));yield* c.flush();}
function* biluan(c,s){if(!others(c,s).some(t=>c.distance(t,s)===1))return;const k=yield* pick(c,s,costs(c,s),'避乱 · 可弃置一张牌增加其他角色至你的距离',true);if(!k)return;c.voice(s,'shixieBiluan');c.discard(k,s);c.p(s).marks.shixieDistance=(c.p(s).marks.shixieDistance||0)+Math.min(4,c.alive().length);yield* c.flush();}
function* lixia(c,s,current){if(inRange(c,current,s))return;c.voice(s,'shixieLixia');const choice=yield* c.choose(s,'礼下 · 选择摸牌效果',[{value:'self',label:'自己摸一张'},{value:'other',label:'令其摸两张'}]);c.draw(choice==='self'?s:current,choice==='self'?1:2);c.p(s).marks.shixieDistance=(c.p(s).marks.shixieDistance||0)-1;yield* c.flush();}
function* dujunReward(c,s,subject,event){const key=event+':'+subject,state=perTurn(c,s),seen=state.dujunSeen??=[];if(seen.includes(key))return;seen.push(key);if(!(yield* ask(c,s,'笃君 · 摸两张牌并交给一名角色？')))return;c.voice(s,'xiahouhuiDujun');const cards=c.draw(s,2);yield* c.flush();const t=yield* seat(c,s,c.alive(),'笃君 · 选择获得这些牌的角色'),remaining=cards.filter(k=>c.p(s).hand.some(v=>v.id===k.id));if(t!==s)give(c,s,t,remaining);yield* c.flush();}
function* jikun(c,s){const p=c.p(s);while((p.marks.jikunLost||0)>=5){p.marks.jikunLost-=5;const t=yield* seat(c,s,others(c,s),'济困 · 可令一名其他角色获得手牌最多者的牌',true);if(t==null||uniqueHand(c,t))continue;c.voice(s,'xiahouhuiJikun');const other=others(c,t),max=Math.max(0,...other.map(v=>c.p(v).hand.length));for(const from of c.order(s).filter(v=>v!==t&&c.p(v).hand.length===max)){const cards=own(c.p(from));if(cards.length){give(c,from,t,[cards[c.random(cards.length)]],t);yield* c.flush();}}}}
function* guanchong(c,s,t){if(perTurn(c,s).guanchong)return;const type=yield* c.choose(s,'冠宠 · 可令其交给你指定类别手牌',[{value:'basic',label:'基本牌'},{value:'trick',label:'锦囊牌'},{value:'equip',label:'装备牌'},{value:'pass',label:'不发动'}]);if(type==='pass')return;perTurn(c,s).guanchong=true;c.voice(s,'sunheGuanchong');const cards=c.p(t).hand.filter(k=>category(face(c,t,k))===type);if(cards.length){const k=yield* pick(c,t,cards,'冠宠 · 交出指定类别手牌');give(c,t,s,[k]);c.p(s).marks.guanchongRank=(c.p(s).marks.guanchongRank||0)+1;}else c.draw(s,1);yield* c.flush();}
function* chanchu(c,s){c.voice(s,'sunheChanchu');const choices=[];for(const t of c.order(s)){const k=yield* pick(c,t,c.p(t).hand.filter(k=>c.canDiscard(t,t,k)),'谗黜 · 弃置一张手牌');const value=yield* c.choose(t,'谗黜 · 支持或反对'+c.name(s),[{value:'support',label:'支持'},{value:'oppose',label:'反对'}]);choices.push({seat:t,card:k,rank:k?rank(face(c,t,k)):0,value});if(k)c.discard(k,t);}yield* c.flush();const sum=v=>choices.filter(e=>e.value===v).reduce((n,e)=>n+e.rank,0);if(sum('oppose')>=sum('support')){yield* c.loseHp(s);if(c.p(s).alive){const max=Math.max(...choices.map(e=>e.rank)),ks=choices.filter(e=>e.card&&e.rank===max&&c.g.discard.some(k=>k.id===e.card.id)).map(e=>e.card);for(const k of ks)c.remove(k);c.gain(s,...ks);yield* c.flush();}}
 else {const targets=yield* manySeats(c,s,others(c,s),'谗黜 · 选择至多三名其他角色失去体力',3);for(const t of c.order(s).filter(t=>targets.includes(t))){yield* c.loseHp(t);if(c.p(t).alive&&c.p(t).hand.length)give(c,t,s,[c.p(t).hand[c.random(c.p(t).hand.length)]],s);yield* c.flush();}}}
function* quanshou(c,s,t){if(c.p(t).hand.length>c.p(t).maxHp||!(yield* ask(c,s,'劝守 · 令当前角色选择一项回合增益？')))return;c.voice(s,'sunyuQuanshou');const choice=yield* c.choose(t,'劝守 · 选择效果',[{value:'draw',label:'将手牌摸至体力上限（至多摸五），本回合杀上限-1'},{value:'counter',label:'本回合用牌被抵消后令孙瑜摸一张'}]);if(choice==='draw'){c.draw(t,Math.min(5,c.p(t).maxHp-c.p(t).hand.length));c.p(t).turnMarks.quanshouSha=(c.p(t).turnMarks.quanshouSha||0)+1;yield* c.flush();}else(c.p(t).turnMarks.quanshouOwners??=[]).push(s);}
function* shexueUse(c,s){const records=c.g.sunyuPreviousTurn?.cards||[],cards=own(c.p(s));if(!cards.length)return;const possible=records.filter(k=>playable(c,s,virtual(k.kind,[],k.nature),{noLimit:true,ignoreRange:true}));if(!possible.length)return;const value=yield* c.choose(s,'设学 · 可将一张牌当上个回合角色使用过的牌',[...possible.map((k,n)=>({value:String(n),label:cardNames[k.kind]})),{value:'pass',label:'不使用'}]);if(value==='pass')return;const material=yield* pick(c,s,cards,'设学 · 选择转化的牌'),record=possible[Number(value)],k=virtual(record.kind,[material],record.nature);yield* useCard(c,s,k,{noLimit:true,ignoreRange:true,cancellable:true,confirmUse:function*(){c.remove(material);return true;}});}
function* jiedangCollect(c,s){if(!(yield* ask(c,s,'结党 · 令所有角色可将牌置于你的武将牌上？')))return;c.voice(s,'sunbaJiedang');for(const t of c.order(s)){const cards=yield* many(c,t,own(c.p(t)),'结党 · 可将任意张牌置于'+c.name(s)+'武将牌上并摸一张',0);if(cards.length){c.toPile(s,'dang',cards,t);c.draw(t,1);yield* c.flush();}}}
function* jiedangTake(c,s){const pile=c.p(s).piles?.dang||[];if(!pile.length)return;c.voice(s,'sunbaJiedang');const types=[...new Set(pile.map(category))],type=yield* c.choose(s,'结党 · 移去一种类别的牌并摸等量牌',types.map(value=>({value,label:{basic:'基本牌',trick:'锦囊牌',equip:'装备牌'}[value]}))),cards=pile.filter(k=>category(k)===type);for(const k of cards){c.remove(k);c.discard(k);}c.draw(s,cards.length);yield* c.flush();}
function* yuxian(c,s){const cards=yield* many(c,s,c.p(s).hand,'育贤 · 可依次展示至多四张手牌并记录花色',0,4);c.p(s).marks.yuxianSuits=cards.map(k=>face(c,s,k).suit);if(cards.length){c.voice(s,'xuxinYuxian');show(c,s,cards);}}
function* minshan(c,s,n){for(let i=0;i<n&&c.p(s).alive;i++){const t=yield* seat(c,s,c.alive(),'愍善 · 可令一名角色随机获得两张牌堆牌',true);if(t==null)continue;c.voice(s,'xuxinMinshan');const result=[];for(let j=0;j<2;j++){if(!c.g.deck.length){const k=c.takeTop();c.g.deck.push(k);}const preferred=c.g.deck.filter(k=>c.p(s).marks.yuxianSuits?.includes(k.suit)),pool=preferred.length?preferred:c.g.deck,k=pool[c.random(pool.length)];c.remove(k);result.push(k);}c.gain(t,...result);yield* c.flush();}}
function* zhimin(c,s){const p=c.p(s),chosen=yield* manySeats(c,s,others(c,s).filter(t=>c.p(t).hand.length),'置民 · 选择至多体力值名角色获得最小点数手牌',Math.max(0,p.hp));if(!chosen.length)return;c.voice(s,'caofangZhimin');for(const t of c.order(s).filter(t=>chosen.includes(t))){if(!c.p(t).hand.length)continue;const min=Math.min(...c.p(t).hand.map(k=>rank(face(c,t,k)))),cards=c.p(t).hand.filter(k=>rank(face(c,t,k))===min);give(c,t,s,[cards[c.random(cards.length)]],s);yield* c.flush();}}
function* jujian(c,s){const t=yield* seat(c,s,others(c,s).filter(t=>c.kingdom(t)==='魏'),'拒谏 · 令一名其他魏势力角色摸一张牌');c.p(s).turnMarks.caofangJujian=true;c.voice(s,'caofangJujian');if(c.p(s).marks.jujianRound!==c.g.round){c.p(s).marks.jujianRound=c.g.round;c.p(s).marks.jujianSources=[];}(c.p(s).marks.jujianSources??=[]).push(t);c.draw(t,1);yield* c.flush();}
function* qianlong(c,s){if(!(yield* ask(c,s,'潜龙 · 展示牌堆顶三张牌，按已损失体力选择获得牌？')))return;c.voice(s,'caomaoQianlong');const cards=Array.from({length:3},()=>c.takeTop());show(c,s,cards);const chosen=yield* many(c,s,cards,'潜龙 · 选择获得的牌',0,Math.max(0,c.p(s).maxHp-c.p(s).hp));c.gain(s,...chosen);const left=cards.filter(k=>!chosen.includes(k)),ordered=left.length>1?yield* many(c,s,left,'潜龙 · 排列剩余置底牌',left.length,left.length):left;c.g.deck.unshift(...ordered);yield* c.flush();}
function* fensi(c,s){c.voice(s,'caomaoFensi');const t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hp>=c.p(s).hp),'忿肆 · 对一名体力不小于你的角色造成1点伤害');yield* damage(c,s,t);if(t!==s&&c.p(t).alive&&c.p(s).alive)yield* slash(c,t,s);}
function* juetao(c,s){const p=c.p(s);if(p.hp!==1||p.marks.juetaoUsed||!(yield* ask(c,s,'决讨 · 连续使用牌堆底的牌，仅指定自己或一名角色？')))return;const t=yield* seat(c,s,c.alive(),'决讨 · 选择另一允许被指定的角色');p.marks.juetaoUsed=true;c.voice(s,'caomaoJuetao');while(p.alive){if(!c.g.deck.length){const first=c.takeTop(true);c.g.deck.unshift(first);}const k=c.g.deck[0],opts={fromPile:[k],targetFilter:to=>to===s||to===t};if(!playable(c,s,k,opts))break;yield* useCard(c,s,k,opts);}}
function* zengou(c,s){const p=c.p(s),t=yield* seat(c,s,others(c,s),'谮构 · 选择获得牌的其他角色'),cards=yield* many(c,s,own(p),'谮构 · 选择至多体力上限张牌',1,p.maxHp);p.turnMarks.qinghegongzhuZengou=true;c.voice(s,'qinghegongzhuZengou');(c.p(t).marks.zengouGroups??=[]).push({source:s,ids:cards.map(k=>k.id)});give(c,s,t,cards);c.draw(s,cards.length);yield* c.flush();}
function* settleZengou(c,s){const p=c.p(s),groups=p.marks.zengouGroups;if(!groups?.length)return;delete p.marks.zengouGroups;show(c,s,p.hand);const ids=new Set(groups.flatMap(g=>g.ids)),n=p.hand.filter(k=>ids.has(k.id)).length;if(n)yield* c.loseHp(s,n);}
function lianyouState(c,s){const p=c.p(s);if(!p.marks.lianyouOptions||p.marks.lianyouRound!==c.g.round){p.marks.lianyouRound=c.g.round;p.marks.lianyouOptions=[];}return p.marks.lianyouOptions;}
function* lianyou(c,s){const used=lianyouState(c,s),opts=[];if(!used.includes('heal')&&c.alive().some(t=>c.p(t).hp<c.p(t).maxHp))opts.push({value:'heal',label:'令一名角色回复1点体力'});if(!used.includes('equip')&&[...c.g.deck,...c.g.discard].some(k=>cardInfo(k.kind)?.type==='equip'))opts.push({value:'equip',label:'令一名角色随机使用两张装备'});if(!used.includes('draw'))opts.push({value:'draw',label:'摸三张牌并可交给其他角色三张牌'});if(!opts.length)return;const value=yield* c.choose(s,'怜幼 · 可选择本轮未使用的一项',[...opts,{value:'pass',label:'不发动'}]);if(value==='pass')return;used.push(value);c.voice(s,'huanhuaijinLianyou');if(value==='heal'){const t=yield* seat(c,s,c.alive().filter(t=>c.p(t).hp<c.p(t).maxHp),'怜幼 · 选择回复角色');yield* c.recover(t);}else if(value==='equip'){const t=yield* seat(c,s,c.alive(),'怜幼 · 选择使用装备的角色');for(let n=0;n<2&&c.p(t).alive;n++){const pool=[...c.g.deck,...c.g.discard].filter(k=>cardInfo(k.kind)?.type==='equip'&&playable(c,t,k));if(!pool.length)break;const k=pool[c.random(pool.length)];yield* useCard(c,t,k,{fromPile:[k]});}}else{c.draw(s,3);yield* c.flush();if(own(c.p(s)).length>=3){const t=yield* seat(c,s,others(c,s),'怜幼 · 可交给其他角色三张牌',true);if(t!=null){const cards=yield* many(c,s,own(c.p(s)),'怜幼 · 交出三张牌',3,3);give(c,s,t,cards);yield* c.flush();}}}}
function* cili(c,s){const t=yield* seat(c,s,c.alive(),'慈厉 · 可记录一名角色体力值直到其下个回合结束',true);if(t==null)return;c.voice(s,'huanhuaijinCili');(c.p(t).marks.ciliPending??=[]).push({source:s,hp:Math.max(0,c.p(t).hp),uses:0});}
function* shushen(c,s,n){for(let i=0;i<n&&c.p(s).alive;i++){const t=yield* seat(c,s,others(c,s),'淑慎 · 可选择一名其他角色回复体力或共同摸牌',true);if(t==null)continue;c.voice(s,'ganfurenShushen');const opts=[{value:'draw',label:'与你各摸一张牌'}];if(c.p(t).hp<c.p(t).maxHp)opts.unshift({value:'heal',label:'回复1点体力'});const value=yield* c.choose(s,'淑慎 · 选择效果',opts);if(value==='heal')yield* c.recover(t);else{c.draw(s,1);c.draw(t,1);yield* c.flush();}}}
function* shenzhi(c,s){const p=c.p(s);if(p.hand.length<=p.hp)return;const k=yield* pick(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'神智 · 可弃置一张手牌回复1点体力',true);if(k){c.voice(s,'ganfurenShenzhi');c.discard(k,s);yield* c.flush();yield* c.recover(s);}}
function* chanjuan(c,s,d){const p=c.p(s),card=d.card,counts=p.marks.chanjuanCounts??={};if(!card?.chanjuanFromHand||d.targets.length!==1||!['basic','trick'].includes(cardInfo(card.kind)?.type)||(counts[card.kind]||0)>=2)return;const copy=virtual(card.kind,[],card.nature);if(!playable(c,s,copy)||!(yield* ask(c,s,'婵娟 · 可视为使用一张同名牌？')))return;copy.chanjuanFollow={owner:s,expected:d.targets[0]};yield* useCard(c,s,copy,{cancellable:true,confirmUse:function*(){counts[card.kind]=(counts[card.kind]||0)+1;c.voice(s,'ganfurenmifurenChanjuan');return true;}});}
function* xunbie(c,s){const p=c.p(s),candidates=['甘夫人','糜夫人'].filter(name=>c.heroes[name]&&!c.alive().some(t=>c.p(t).hero===name));if(p.marks.xunbieUsed||!candidates.length||!(yield* ask(c,s,'殉别 · 将武将牌替换为甘夫人或糜夫人并回复1点体力？')))return;const name=yield* c.choose(s,'殉别 · 选择替换武将',candidates.map(value=>({value,label:value})));c.voice(s,'ganfurenmifurenXunbie');p.marks.xunbieUsed=true;p.hero=name;p.kingdom=c.heroes[name].kingdom;p.gender=c.heroes[name].gender;perTurn(c,s).xunbieImmune=true;yield* c.recover(s);}
function* cunsi(c,s){const p=c.p(s),t=yield* seat(c,s,c.alive(),'存嗣 · 令一名角色获得勇决');p.marks.cunsiUsed=true;c.voice(s,'mifurenCunsi');grant(c,t,'mifurenYongjue');if(t!==s)c.draw(s,2);yield* c.flush();if(c.has(s,'mifurenGuixiu'))yield* c.recover(s);}
function* jiexing(c,s){if(!(yield* ask(c,s,'节行 · 摸一张本回合不计入手牌上限的牌？')))return;c.voice(s,'yuanjiJiexing');const cards=c.draw(s,1);(perTurn(c,s).jiexingCards??=[]).push(...cards.map(k=>k.id));yield* c.flush();}
function* yuandi(c,s,t){const opts=[{value:'draw',label:'与你各摸一张牌'}];if(c.p(t).hand.length)opts.unshift({value:'discard',label:'弃置其一张手牌'});opts.push({value:'pass',label:'不发动'});const value=yield* c.choose(s,'元嫡 · 当前角色首张牌未指定其他角色，选择效果',opts);if(value==='pass')return;c.voice(s,'xielingyuYuandi');if(value==='draw'){c.draw(s,1);c.draw(t,1);}else{const k=yield* zone(c,s,t,'元嫡 · 弃置一张手牌',{equip:false});if(k)c.discard(k,s);}yield* c.flush();}
function* xinyou(c,s){const p=c.p(s),heal=p.maxHp>p.hp;p.turnMarks.xielingyuXinyou=true;c.voice(s,'xielingyuXinyou');yield* c.recover(s,p.maxHp-p.hp);const draw=Math.max(0,p.maxHp-p.hand.length);(p.turnMarks.xinyouDebts??=[]).push({hp:draw>2,discard:heal});if(draw)c.draw(s,draw);yield* c.flush();}
function* cilv(c,s,d){const p=c.p(s),removed=p.marks.cilvRemoved??=[],options=[0,1,2].filter(n=>!removed.includes(n));if(!options.length||!(yield* ask(c,s,'辞虑 · 摸剩余选项数张牌，并可能移除一个选项？')))return;c.voice(s,'zhupeilanCilv');c.draw(s,options.length);yield* c.flush();if(p.hand.length<=p.maxHp)return;const choice=Number(yield* c.choose(s,'辞虑 · 选择并移除一项',options.map(n=>({value:String(n),label:['令此牌对你无效','防止此牌造成的伤害','结算结束后获得此牌'][n]}))));removed.push(choice);if(choice===0){d.ineffectiveTargets??=[];d.ineffectiveTargets.push(s);}else if(choice===1)(d.card.cilvProtected??=[]).push(s);else(d.card.cilvGainers??=[]).push(s);}
function* tongdao(c,s){const p=c.p(s);if(p.marks.tongdaoUsed||!(yield* ask(c,s,'痛悼 · 重置一名角色的武将技能？')))return;const t=yield* seat(c,s,c.alive(),'痛悼 · 选择重置技能的角色');p.marks.tongdaoUsed=true;c.voice(s,'zhupeilanTongdao');yield* c.resetHeroSkills(t);if(t!==s&&p.alive)yield* c.recover(s,c.p(t).hp-p.hp);}
export const extraSkillTexts={liuyuZimu:'自牧：锁定技，当你受到伤害后，拥有此技能的角色各摸一张牌，然后你失去此技能。',mifurenYongjue:'勇决：当你于出牌阶段内使用第一张【杀】时，你可以选择一项：1.获得此牌；2.令此【杀】不计入次数。'};
export function activeSkills(c,s){const p=c.p(s),out=[];if(c.has(s,'dingshangwanFengyan'))for(const mode of ['hp','hand'])if(!p.turnMarks['fengyan'+mode]&&others(c,s).some(t=>mode==='hp'?c.p(t).hp<=p.hp&&c.p(t).hand.length:c.p(t).hand.length<=p.hand.length&&playable(c,s,virtual('sha'),{target:t,noLimit:true})))out.push(active('dingshangwanFengyan/'+mode,'讽言 · '+(mode==='hp'?'索取手牌':'视为使用杀')));if(ready(c,s,'liuxuanRencheng'))out.push(active('liuxuanRencheng','仁诚'));if(c.has(s,'bianyueBizu')&&!p.turnMarks.bizuStopped)out.push(active('bianyueBizu','庇族'));if(ready(c,s,'caofangJujian')&&others(c,s).some(t=>c.kingdom(t)==='魏'))out.push(active('caofangJujian','拒谏'));if(ready(c,s,'qinghegongzhuZengou')&&own(p).length&&others(c,s).length)out.push(active('qinghegongzhuZengou','谮构'));if(c.has(s,'mifurenCunsi')&&!p.marks.cunsiUsed)out.push(active('mifurenCunsi','存嗣'));if(ready(c,s,'xielingyuXinyou'))out.push(active('xielingyuXinyou','心幽'));return out;}
const actions={liuxuanRencheng:rencheng,bianyueBizu:bizu};
Object.assign(actions,{caofangJujian:jujian,qinghegongzhuZengou:zengou,mifurenCunsi:cunsi,xielingyuXinyou:xinyou});
export function* useSkill(c,s,id){if(id.startsWith('dingshangwanFengyan/')){yield* fengyan(c,s,id.split('/')[1]);return true;}if(!actions[id])return false;yield* actions[id](c,s);return true;}
export function grantsSkill(c,s,id){return id==='liuyuZimu'&&Object.keys(c.p(s).marks.zimuSources||{}).length>0;}
export function effectiveCard(c,s,k,area){if(area==='hand'&&c.p(s).marks.guanchongRank&&k.sunheRankOwner!==s)return {...k,rank:Math.min(13,rank(k)+c.p(s).marks.guanchongRank),originalRank:k.originalRank||k.rank,sunheRankOwner:s};return k;}
export function cardAllowed(c,s,k,mode){return !(mode==='use'&&perTurn(c,s).juelieNoUse);}
export function distanceBonus(c,from,to){return c.p(to).marks.shixieDistance||0;}
export function shaLimitBonus(c,s){return (c.p(s).marks.moguiSha||0)-(c.g.inPlay?(c.p(s).turnMarks.quanshouSha||0):0);}
export function handLimitBonus(c,s){return c.p(s).marks.moguiHand||0;}
export function ignoresCardDistance(c,s){return !!c.p(s).turnMarks.renchengRange;}
export function ignoreSlashRange(c,s){return ignoresCardDistance(c,s);}
export function publicState(game,p){return {marks:[...(p.marks.huishuNumbers?['慧淑 '+p.marks.huishuNumbers.join('/')]:[]),...(p.marks.ligongAwake?['离宫已觉醒']:[]),...(p.marks.zunjianAwake?['遵谏已觉醒']:[]),...(p.marks.renchengChanged?['仁诚已修改']:[]),...(p.marks.juetaoUsed?['决讨已用']:[]),...(p.marks.cunsiUsed?['存嗣已用']:[]),...(p.marks.juelieBonds?.length?['决裂']:[])],piles:p.piles?.dang?.length?[{name:'党',cards:p.piles.dang}]:[]};}
export function* heroHook(c,event,s,d={}){
 const p=c.p(s),card=d.card;
 if(event==='gameStart'){
  if(c.has(s,'dingshangwanFudao'))yield* fudao(c,s);
  if(c.has(s,'xiahouhuiDujun')){p.marks.dujunTarget=yield* seat(c,s,others(c,s),'笃君 · 选择相系的角色');c.voice(s,'xiahouhuiDujun');}
 }
 if(event==='turnBeginning'&&c.g.royalRound!==c.g.round){c.g.royalRound=c.g.round;for(const owner of owners(c,'xuxinYuxian'))yield* yuxian(c,owner);for(const owner of owners(c,'caofangZhimin'))yield* zhimin(c,owner);for(const owner of owners(c,'huanhuaijinCili'))yield* cili(c,owner);}
 if(event==='turnStart'){
  if(c.has(s,'liuxuanZunjian')&&!p.marks.zunjianAwake&&(p.marks.moguiUsed||[]).length===3)yield* zunjian(c,s);
  if(c.has(s,'sunheChanchu'))yield* chanchu(c,s);
  if(c.has(s,'sunbaJiedang'))yield* jiedangCollect(c,s);
  if(c.has(s,'huanhuaijinLianyou'))yield* lianyou(c,s);
  if(c.has(s,'mifurenGuixiu')&&!p.marks.guixiuStarted){p.marks.guixiuStarted=true;c.voice(s,'mifurenGuixiu');c.draw(s,2);yield* c.flush();}
  for(const owner of owners(c,'sunyuQuanshou'))yield* quanshou(c,owner,s);
 }
 if(event==='preparePhase'){
  if(c.has(s,'quanhuijieLigong')&&!p.marks.ligongAwake&&params(p).some(n=>n>=5))yield* ligong(c,s);
  if(c.has(s,'caomaoFensi'))yield* fensi(c,s);
  if(c.has(s,'ganfurenShenzhi'))yield* shenzhi(c,s);
 }
 if(event==='judgePhaseStart'&&c.has(s,'liuxuanMogui'))yield* mogui(c,s,0,d);
 if(event==='drawPhase'){
  if(c.has(s,'liuxuanMogui'))yield* mogui(c,s,1,d);d.count+=p.marks.moguiDraw||0;
  if(c.has(s,'sunhaoCanshi')){const n=c.alive().filter(t=>c.p(t).hp<c.p(t).maxHp||(t!==s&&c.kingdom(t)==='吴'&&c.has(s,'sunhaoGuiming'))).length;if(yield* ask(c,s,'残蚀 · 多摸'+n+'张牌，本回合使用杀或普通锦囊时弃一张牌？')){c.voice(s,'sunhaoCanshi');d.count+=n;p.turnMarks.canshi=true;}}
 }
 if(event==='afterDrawPhase'&&c.has(s,'quanhuijieHuishu'))yield* huishu(c,s);
 if(event==='enterPlayPhase'){
  for(const key of ['fengyanhp','fengyanhand','liuxuanRencheng','caofangJujian','qinghegongzhuZengou','xielingyuXinyou'])delete p.turnMarks[key];p.turnMarks.royalPlayUses=0;p.turnMarks.yongjueSlashSeen=false;
  if(p.marks.renchengPending){delete p.marks.renchengPending;p.turnMarks.renchengRange=true;}
  if(c.has(s,'sunyuShexue')&&(yield* ask(c,s,'设学 · 是否令自己模仿上个回合角色的牌？'))){c.voice(s,'sunyuShexue');yield* shexueUse(c,s);}
  if(p.marks.shexuePending){delete p.marks.shexuePending;yield* shexueUse(c,s);}
  if(c.has(s,'sunbaJiedang'))yield* jiedangTake(c,s);
  if(c.has(s,'caomaoJuetao'))yield* juetao(c,s);
 }
 if(event==='afterPlayPhase'){
  delete p.turnMarks.renchengRange;
  if(c.has(s,'sunyuShexue')&&(yield* ask(c,s,'设学 · 令下个回合角色在出牌阶段模仿上一回合的牌？'))){const next=c.g.extraTurns?.find(t=>c.p(t).alive)??c.order(s)[1];if(next!=null){c.voice(s,'sunyuShexue');c.p(next).marks.shexuePending=true;}}
 }
 if(event==='useCard'&&card){
  card.chanjuanFromHand=!!d.fromHand;
  for(const item of p.marks.ciliPending||[])item.uses++;
  if(c.g.inPlay&&c.g.turn===s){p.turnMarks.royalPlayUses=(p.turnMarks.royalPlayUses||0)+1;card.royalFirstPlay=p.turnMarks.royalPlayUses===1;if(['basic','trick'].includes(cardInfo(card.kind)?.type)){const list=p.turnMarks.sunyuUsedCards??=[];if(!list.some(k=>k.kind===card.kind&&k.nature===card.nature))list.push({kind:card.kind,nature:card.nature});}
   for(const owner of owners(c,'xuxinYuxian'))if(owner!==s&&c.p(owner).marks.yuxianSuits?.[p.turnMarks.royalPlayUses-1]===card.suit&&(yield* ask(c,owner,'育贤 · 与使用相应花色牌的角色各摸一张牌？'))){c.voice(owner,'xuxinYuxian');c.draw(owner,1);c.draw(s,1);yield* c.flush();}
   if(card.kind==='sha'){const first=!p.turnMarks.yongjueSlashSeen;p.turnMarks.yongjueSlashSeen=true;if(first&&c.has(s,'mifurenYongjue')){const value=yield* c.choose(s,'勇决 · 可选择首次杀的增益',[{value:'gain',label:'获得此杀'},{value:'free',label:'此杀不计入次数'},{value:'pass',label:'不发动'}]);if(value!=='pass'){c.voice(s,'mifurenYongjue');if(value==='free')d.noShaCount=true;else{const materials=card.subcards||(card.id?[card]:[]);const available=materials.filter(k=>!c.isPlaced(k.id));if(available.length){c.gain(s,...available);yield* c.flush();}}}}}
  }
  for(const owner of owners(c,'xiahouhuiDujun'))if(c.p(owner).marks.dujunTarget===s){if(!card.dujunBlocked){card.dujunPrevious=card.cannotRespondSeats;card.dujunBlocked=true;}card.cannotRespondSeats=[...new Set([...(card.cannotRespondSeats||[]),owner])];}
  if(p.turnMarks.canshi&&(card.kind==='sha'||cardInfo(card.kind)?.type==='trick')){const k=yield* pick(c,s,costs(c,s),'残蚀 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();}
 }
 if(event==='targetsSpecified'&&card){
  if(cardInfo(card.kind)?.type==='trick')for(const t of d.targets)if(c.has(t,'zhupeilanCilv'))yield* cilv(c,t,d);
  const watched=d.targets.filter(t=>t!==s&&c.has(t,'bianfurenYuejian'));const materials=card.subcards||(card.id?[card]:[]);if(watched.length&&materials.length)(c.g.yuejianWatched??=[]).push({owners:watched,ids:materials.map(k=>k.id),suit:card.suit});
  for(const bond of c.g.fudaoBonds||[]){if(!c.has(bond.owner,'dingshangwanFudao'))continue;const other=s===bond.owner?bond.partner:s===bond.partner?bond.owner:null;if(other!=null&&d.targets.includes(other)&&!perTurn(c,bond.owner).fudaoDirections?.includes(s)){(perTurn(c,bond.owner).fudaoDirections??=[]).push(s);c.voice(bond.owner,'dingshangwanFudao');if(p.alive)c.draw(s,2);if(c.p(other).alive)c.draw(other,2);yield* c.flush();}}
  if(black(card)&&p.marks.juelieBonds?.some(owner=>d.targets.includes(owner)))perTurn(c,s).juelieNoUse=true;
  for(const t of d.targets)if(t!==s&&c.has(t,'liubianShiyuan')){const q=c.p(t),key=p.hp>q.hp?'high':p.hp<q.hp?'low':'equal',counts=perTurn(c,t).shiyuan??={},limit=c.has(t,'liubianYuwei')&&c.g.turn!==t&&c.kingdom(c.g.turn)==='群'?2:1;if((counts[key]||0)<limit&&(yield* ask(c,t,'诗怨 · 按来源体力摸'+({high:3,equal:2,low:1}[key])+'张牌？'))){counts[key]=(counts[key]||0)+1;c.voice(t,'liubianShiyuan');c.draw(t,{high:3,equal:2,low:1}[key]);yield* c.flush();}}
  if(d.targets.length>1)for(const t of d.targets)if(c.has(t,'qinghegongzhuChangji')){c.voice(t,'qinghegongzhuChangji');d.targetOrder=[t,...d.targets.filter(v=>v!==t)];c.draw(t,d.targets.length-1);yield* c.flush();}
  if(card.royalFirstPlay&&!d.targets.some(t=>t!==s))for(const owner of owners(c,'xielingyuYuandi'))if(owner!==s)yield* yuandi(c,owner,s);
 }
 if(event==='beforeCardEffect'&&cardInfo(card?.kind)?.type==='trick'&&p.marks.jujianRound===c.g.round&&p.marks.jujianSources?.includes(d.source))d.cancelled=true;
 if(event==='beforeDamage'){
  if(card?.cilvProtected?.includes(s)){d.cancelled=true;return;}
  if(perTurn(c,s).xunbieImmune){d.cancelled=true;return;}
  if(p.marks.juelieBonds?.some(owner=>{const bond=c.g.fudaoBonds?.find(b=>b.owner===owner);return bond&&(d.source===bond.owner||d.source===bond.partner);}))d.amount++;
  if(c.has(s,'sunhaoChouhai')&&card?.kind==='sha'&&!p.hand.length){c.voice(s,'sunhaoChouhai');d.amount++;}
  if(c.has(s,'sunbaJidi')&&d.source!=null&&d.source!==s){const source=d.source,hp=c.p(source).hp>p.hp,hand=c.p(source).hand.length>p.hand.length;c.voice(s,'sunbaJidi');if(hp)yield* c.loseHp(source);if(hand&&c.p(source).alive){const available=costs(c,source);for(let n=0;n<2&&available.length;n++)c.discard(available.splice(c.random(available.length),1)[0],source);yield* c.flush();}}
 }
 if(event==='damageLanded'){perTurn(c,s).royalDamage=(perTurn(c,s).royalDamage||0)+d.amount;if(c.has(s,'yuanjiJiexing'))yield* jiexing(c,s);}
 if(event==='hpLost'&&c.has(s,'yuanjiJiexing'))yield* jiexing(c,s);
 if(event==='afterDamage'||event==='afterDealDamage')for(const owner of owners(c,'xiahouhuiDujun'))if(owner===s||c.p(owner).marks.dujunTarget===s)yield* dujunReward(c,owner,s,event);
 if(event==='afterDamage'){
  if(c.has(s,'liuyuZimu')){const recipients=owners(c,'liuyuZimu');c.voice(s,'liuyuZimu');for(const t of recipients)c.draw(t,1);p.marks.zimuSources={};(p.disabledSkills??=[]).push('liuyuZimu');yield* c.flush();}
  if(c.has(s,'xuxinMinshan'))yield* minshan(c,s,d.amount);
  if(c.has(s,'caomaoQianlong'))yield* qianlong(c,s);
  if(c.has(s,'huanhuaijinLianyou'))yield* lianyou(c,s);
  if(c.has(s,'yuanjiFangdu')&&c.g.turn!==s){const key=d.nature==='normal'?'normal':'element',used=perTurn(c,s).fangdu??=[];if(!used.includes(key)){used.push(key);c.voice(s,'yuanjiFangdu');if(key==='normal')yield* c.recover(s);else if(d.source!=null&&c.p(d.source).hand.length){give(c,d.source,s,[c.p(d.source).hand[c.random(c.p(d.source).hand.length)]],s);yield* c.flush();}}}
 }
 if(event==='recovered'){
  if(c.has(s,'ganfurenShushen'))yield* shushen(c,s,d.amount);
  if(c.has(s,'yuanjiJiexing'))yield* jiexing(c,s);
  yield* settleZengou(c,s);
  if(c.g.turn===s&&c.kingdom(s)==='魏')for(const owner of owners(c,'caomaoZhushi'))if(owner!==s&&!perTurn(c,owner).zhushi&&(yield* ask(c,s,'助势 · 令主公摸一张牌？'))){perTurn(c,owner).zhushi=true;c.voice(owner,'caomaoZhushi');c.draw(owner,1);yield* c.flush();}
 }
 if(event==='loseCards'){
  if(c.has(s,'quanhuijieYishu')&&!(c.g.inPlay&&c.g.turn===s))yield* yishu(c,s);
  if(c.has(s,'xiahouhuiJikun')){p.marks.jikunLost=(p.marks.jikunLost||0)+d.cards.length;yield* jikun(c,s);}
  if(c.has(s,'caofangZhimin')&&d.cards.some(k=>p.marks.zhiminCards?.includes(k.id))){p.marks.zhiminCards=p.marks.zhiminCards.filter(id=>!d.cards.some(k=>k.id===id));c.voice(s,'caofangZhimin');if(p.hand.length<p.maxHp)c.draw(s,p.maxHp-p.hand.length);yield* c.flush();}
 }
 if(event==='cardsEnteredDiscard'){
  const entered=new Set(d.cards.map(k=>k.id)),records=(c.g.yuejianWatched||[]).filter(record=>record.ids.some(id=>entered.has(id)));c.g.yuejianWatched=(c.g.yuejianWatched||[]).filter(record=>!records.includes(record));
  for(const record of records)for(const owner of record.owners){if(!c.has(owner,'bianfurenYuejian')||(perTurn(c,owner).yuejian||0)>=2)continue;const materials=c.g.discard.filter(k=>record.ids.includes(k.id));if(!materials.length||!(yield* ask(c,owner,'约俭 · 展示所有手牌，若均与此牌花色不同则获得之？')))continue;perTurn(c,owner).yuejian=(perTurn(c,owner).yuejian||0)+1;c.voice(owner,'bianfurenYuejian');show(c,owner,c.p(owner).hand);if(c.p(owner).hand.every(k=>face(c,owner,k).suit!==record.suit)){for(const k of materials)c.remove(k);c.gain(owner,...materials);yield* c.flush();}}
 }
 if(event==='cardsDiscarded'){
  const state=perTurn(c,s),before=state.royalDiscardCount||0;state.royalDiscardCount=before+d.cards.length;
  if(c.has(s,'quanhuijieHuishu')&&p.turnMarks.huishuArmed&&!p.turnMarks.huishuReward&&state.royalDiscardCount>params(p)[2]){p.turnMarks.huishuReward=true;const n=params(p)[2],pool=c.g.discard.filter(k=>cardInfo(k.kind)?.type!=='basic'),cards=[];while(cards.length<n&&pool.length)cards.push(pool.splice(c.random(pool.length),1)[0]);for(const k of cards)c.remove(k);c.gain(s,...cards);yield* c.flush();}
  if(d.source!=null&&d.source!==s&&c.has(s,'bianfurenWanwei'))yield* wanwei(c,s,d.cards);
 }
 if(event==='afterGainCards'){
  c.g.yuejianWatched=(c.g.yuejianWatched||[]).filter(record=>!record.ids.some(id=>d.cards.some(k=>k.id===id)));
  if(c.has(s,'caofangZhimin')&&c.g.turn!==s){const ids=p.marks.zhiminCards??=[];for(const k of d.cards)if(!ids.includes(k.id))ids.push(k.id);}
  if(d.from!=null&&d.from!==s&&c.has(d.from,'bianfurenWanwei')&&d.actors?.some(actor=>actor!==d.from))yield* wanwei(c,d.from,d.cards);
  if(!d.drawPhase&&d.cards.length>1)for(const owner of owners(c,'sunheGuanchong'))if(owner!==s)yield* guanchong(c,owner,s);
 }
 if(event==='dying'){
  if(c.has(s,'zhupeilanTongdao'))yield* tongdao(c,s);
  if(c.has(s,'liubianDushi'))d.blockOthers=true;
  if(c.has(s,'sunbaJiedang'))yield* jiedangTake(c,s);
  if(c.has(s,'ganfurenmifurenXunbie'))yield* xunbie(c,s);
 }
 if(event==='beforeDeathCleanup'&&knows(c,p,'liubianDushi')){const t=yield* seat(c,s,others(c,s),'毒逝 · 令一名其他角色获得毒逝');if(t!=null){c.voice(s,'liubianDushi');grant(c,t,'liubianDushi');}}
 if(event==='death'&&d.source!=null&&c.p(d.source)?.alive)for(const bond of c.g.fudaoBonds||[])if(s===bond.owner||s===bond.partner){const ids=c.p(d.source).marks.juelieBonds??=[];if(!ids.includes(bond.owner))ids.push(bond.owner);}
 if(event==='cardCountered'&&d.source!=null)for(const owner of c.p(d.source).turnMarks.quanshouOwners||[])if(c.p(owner).alive){c.draw(owner,1);yield* c.flush();}
 if(event==='cardFinished'&&card){
  for(const owner of card.cilvGainers||[])if(c.p(owner).alive){const cards=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(v=>v.id===k.id));for(const k of cards)c.remove(k);c.gain(owner,...cards);yield* c.flush();}delete card.cilvGainers;delete card.cilvProtected;
  if(card.dujunBlocked){card.cannotRespondSeats=card.dujunPrevious;delete card.dujunBlocked;delete card.dujunPrevious;}
  if(card.chanjuanFollow?.owner===s){const follow=card.chanjuanFollow;delete card.chanjuanFollow;if(d.targets.length===1&&d.targets[0]===follow.expected&&p.alive){c.draw(s,1);yield* c.flush();}}
  if(c.has(s,'ganfurenmifurenChanjuan'))yield* chanjuan(c,s,d);

  delete card.chanjuanFromHand;delete card.royalFirstPlay;
  yield* settleZengou(c,s);
 }
 if(event==='discardPhase'){
  if(c.has(s,'liuxuanMogui'))yield* mogui(c,s,2,d);
  for(const k of p.hand)if(perTurn(c,s).jiexingCards?.includes(k.id))d.exemptHandIds.add(k.id);
 }
 if(event==='endPhase'){
  for(const owner of owners(c,'liuyuSuifu'))if(owner!==s)yield* suifu(c,owner,s);
  if(c.has(s,'liuyuBijing'))yield* bijing(c,s);
  if(c.has(s,'shixieBiluan'))yield* biluan(c,s);
  for(const owner of owners(c,'shixieLixia'))if(owner!==s)yield* lixia(c,owner,s);
  if(c.has(s,'sunbaJiedang'))yield* jiedangTake(c,s);
  const debts=p.turnMarks.xinyouDebts||[];delete p.turnMarks.xinyouDebts;for(const debt of debts){if(debt.hp&&p.alive)yield* c.loseHp(s);if(debt.discard&&p.alive){const k=yield* pick(c,s,costs(c,s),'心幽 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();}}
 }
 if(event==='turnEnd'){
  c.g.sunyuPreviousTurn={seat:s,cards:p.turnMarks.sunyuUsedCards||[]};
  if(c.has(s,'bianyueWuxie'))yield* wuxie(c,s);
  const records=p.marks.ciliPending||[];delete p.marks.ciliPending;for(const record of records)if(c.p(record.source).alive&&(yield* ask(c,record.source,'慈厉 · 按记录值令其'+(record.uses>=record.hp?'摸牌':'随机弃牌')+'？'))){const n=Math.min(5,record.hp);if(record.uses>=record.hp)c.draw(s,n);else{const pool=costs(c,s);for(let i=0;i<n&&pool.length;i++)c.discard(pool.splice(c.random(pool.length),1)[0],s);}yield* c.flush();}
 }
}

// Kept outside selectable heroes until the shared reset-state coverage is complete.
Object.assign(extraSkillTexts, {zhupeilanCilv:"辞虑：当你成为普通锦囊牌的目标后，你可以摸此技能剩余选项数张牌，然后若你的手牌数大于体力上限，你选择一项并移除之：1.令此牌对你无效；2.防止此牌造成的伤害；3.于此牌结算结束后获得之。",zhupeilanTongdao:"痛悼：限定技，当你处于濒死状态时，你可以令一名角色重置其当前武将牌上的技能；若该角色不为你，你将体力值回复至与其相同。"});

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "dingshangwanFengyan": [
    "turnMarks.fengyanhp",
    "turnMarks.fengyanhand"
  ],
  "dingshangwanFudao": [
    "marks.fudaoTarget",
    "marks.annualTurn.fudaoDirections"
  ],
  "quanhuijieHuishu": [
    "marks.huishuNumbers",
    "turnMarks.huishuArmed",
    "turnMarks.huishuReward"
  ],
  "quanhuijieYishu": [],
  "quanhuijieLigong": [
    "marks.ligongAwake"
  ],
  "liuxuanMogui": [
    "marks.moguiUsed"
  ],
  "liuxuanZunjian": [
    "marks.zunjianAwake"
  ],
  "liuxuanRencheng": [
    "marks.renchengChanged"
  ],
  "liuyuSuifu": [],
  "liuyuBijing": [],
  "liubianShiyuan": [
    "marks.annualTurn.shiyuan"
  ],
  "liubianDushi": [],
  "liubianYuwei": [],
  "bianfurenWanwei": [
    "marks.annualTurn.wanwei"
  ],
  "bianfurenYuejian": [
    "marks.annualTurn.yuejian"
  ],
  "bianyueBizu": [
    "turnMarks.bizuSets",
    "turnMarks.bizuStopped"
  ],
  "bianyueWuxie": [],
  "shixieBiluan": [
    "marks.shixieDistance"
  ],
  "shixieLixia": [],
  "xiahouhuiDujun": [
    "marks.dujunTarget",
    "marks.annualTurn.dujunSeen"
  ],
  "xiahouhuiJikun": [
    "marks.jikunLost"
  ],
  "sunheGuanchong": [
    "marks.guanchongRank",
    "marks.annualTurn.guanchong"
  ],
  "sunheChanchu": [],
  "sunyuQuanshou": [],
  "sunyuShexue": [],
  "sunhaoCanshi": [
    "turnMarks.canshi"
  ],
  "sunhaoChouhai": [],
  "sunhaoGuiming": [],
  "sunbaJiedang": [],
  "sunbaJidi": [],
  "xuxinYuxian": [
    "marks.yuxianSuits"
  ],
  "xuxinMinshan": [],
  "caofangZhimin": [
    "marks.zhiminCards"
  ],
  "caofangJujian": [
    "marks.jujianRound",
    "marks.jujianSources"
  ],
  "caomaoQianlong": [],
  "caomaoFensi": [],
  "caomaoJuetao": [
    "marks.juetaoUsed"
  ],
  "caomaoZhushi": [
    "marks.annualTurn.zhushi"
  ],
  "qinghegongzhuChangji": [],
  "qinghegongzhuZengou": [],
  "huanhuaijinLianyou": [
    "marks.lianyouRound",
    "marks.lianyouOptions"
  ],
  "huanhuaijinCili": [],
  "ganfurenShushen": [],
  "ganfurenShenzhi": [],
  "ganfurenmifurenChanjuan": [
    "marks.chanjuanCounts"
  ],
  "ganfurenmifurenXunbie": [
    "marks.xunbieUsed",
    "marks.annualTurn.xunbieImmune"
  ],
  "mifurenGuixiu": [
    "marks.guixiuStarted"
  ],
  "mifurenCunsi": [
    "marks.cunsiUsed"
  ],
  "yuanjiFangdu": [
    "marks.annualTurn.fangdu"
  ],
  "yuanjiJiexing": [
    "marks.annualTurn.jiexingCards"
  ],
  "xielingyuYuandi": [],
  "xielingyuXinyou": [
    "turnMarks.xinyouDebts"
  ],
  "zhupeilanCilv": [
    "marks.cilvRemoved"
  ],
  "zhupeilanTongdao": [
    "marks.tongdaoUsed"
  ],
  "liuyuZimu": [],
  "mifurenYongjue": [
    "turnMarks.yongjueSlashSeen"
  ]
};
