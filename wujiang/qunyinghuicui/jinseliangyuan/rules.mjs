import {cardInfo,cardNames,damage,isRed,playable,useCard} from '../../../src/game/cards/index.mjs';
import {active,ask,category,discard,field,give,many,manySeats,others,own,owners,perTurn,pick,rank,seat,show,virtual,zone} from '../../yijiangchengming/shared.mjs';
const slots=['weapon','armor','defhorse','offhorse','treasure'];
const black=k=>k?.color==='black'||['spade','club'].includes(k?.suit);
const face=(c,s,k)=>c.cardFace(s,k,c.p(s).equip.includes(k)?'equip':'hand');
const mats=k=>k?.subcards||(k?.id?[k]:[]);
const costs=(c,s)=>own(c.p(s)).filter(k=>c.canDiscard(s,s,k));
const pile=(c,s,key)=>c.p(s).piles?.[key]||[];
const harmful=k=>['sha','juedou','huogong','nanman','wanjian','shandian'].includes(k.kind);
const ready=(c,s,id)=>c.has(s,id)&&!c.p(s).turnMarks[id];
const basicNames=['sha','firesha','thundersha','tao','jiu'];
const basicLabel=k=>({firesha:'火杀',thundersha:'雷杀'}[k]||cardNames[k]);
const makeBasic=k=>virtual(k.endsWith('sha')?'sha':k,[],k==='firesha'?'fire':k==='thundersha'?'thunder':undefined);
function knows(c,p,id){return !p.disabledSkills?.includes(id)&&(c.heroes[p.hero]?.skills[id]||p.extraSkills?.includes(id));}
function grant(c,s,id){const p=c.p(s);if(!(p.extraSkills??=[]).includes(id))p.extraSkills.push(id);p.disabledSkills=p.disabledSkills?.filter(k=>k!==id);}
function round(c,s,key){const p=c.p(s);if(!p.marks[key]||p.marks[key].round!==c.g.round)p.marks[key]={round:c.g.round,used:[]};return p.marks[key];}
function* restore(c,s){c.setLinked(s,false);if(c.p(s).flipped)yield* c.turnOver(s);yield* c.flush();}
function* adjust(c,s,n){const p=c.p(s);if(p.hand.length<n)c.draw(s,n-p.hand.length);else if(p.hand.length>n){const pool=p.hand.filter(k=>c.canDiscard(s,s,k)),count=Math.min(pool.length,p.hand.length-n);discard(c,yield* many(c,s,pool,'调整手牌至'+n+'张',count,count),s);}yield* c.flush();}
function* tiqi(c,s,current){const state=perTurn(c,s);if(state.tiqiUsed)return;const n=Math.abs((c.p(current).turnMarks.tiqiDrawn||0)-2);if(!n)return;state.tiqiUsed=true;c.voice(s,'fengyuTiqi');c.draw(s,n);yield* c.flush();const choice=yield* c.choose(s,'涕泣 · 可调整当前角色本回合手牌上限',[{value:'plus',label:'增加'+n},{value:'minus',label:'减少'+n},{value:'pass',label:'不调整'}]);if(choice!=='pass')c.p(current).turnMarks.tiqiHand=(c.p(current).turnMarks.tiqiHand||0)+(choice==='plus'?n:-n);}
function* baoshu(c,s){const targets=yield* manySeats(c,s,c.alive(),'宝梳 · 可选择至多体力上限名角色获得梳并重置',c.p(s).maxHp);if(!targets.length)return;c.voice(s,'fengyuBaoshu');const n=c.p(s).maxHp-targets.length+1;for(const t of targets){c.p(t).marks.shu=(c.p(t).marks.shu||0)+n;c.setLinked(t,false);}yield* c.flush();}
function* dulu(c,s){const p=c.p(s),targets=yield* manySeats(c,s,others(c,s).filter(t=>p.marks.duluSources?.includes(t)),'妒戮 · 选择曾对你使用过牌的其他角色',others(c,s).length,1);p.turnMarks.liuyijunDulu=true;c.voice(s,'liuyijunDulu');for(const t of targets)(c.p(t).marks.duluHunters??=[]).push({owner:s,expiresAfter:c.g.turnSerial});for(const t of c.order(s).filter(t=>targets.includes(t))){yield* damage(c,s,t);if(c.p(t).alive){const pool=c.p(t).hand.filter(k=>c.canDiscard(s,t,k));if(pool.length)c.discard(pool[c.random(pool.length)],s);yield* c.flush();}}}
function* fuji(c,s,current){const state=round(c,s,'fujiRound');if(state.used.length||!(yield* ask(c,s,'缚己 · 令当前角色观看你的手牌并获得本轮保护？')))return;state.used.push(true);c.voice(s,'liuyijunFuji');yield* many(c,current,c.p(s).hand,'缚己 · 观看'+c.name(s)+'的手牌',0,0);perTurn(c,s).fujiEndReward=true;}
function* jiqiaoStart(c,s){if(!(yield* ask(c,s,'激峭 · 将牌堆顶体力上限张牌置于武将牌上？')))return;c.voice(s,'sunyiJiqiao');const cards=Array.from({length:c.p(s).maxHp},()=>c.takeTop());c.toPile(s,'jiqiao',cards);yield* c.flush();}
function* jiqiaoGain(c,s){const cards=pile(c,s,'jiqiao');if(!cards.length)return;c.voice(s,'sunyiJiqiao');const k=yield* pick(c,s,cards,'激峭 · 获得一张激峭牌');c.remove(k);c.gain(s,k);yield* c.flush();const left=pile(c,s,'jiqiao'),red=left.filter(isRed).length,nblack=left.filter(black).length;if(red===nblack)yield* c.recover(s);else yield* c.loseHp(s);}
function* xiongyi(c,s){const p=c.p(s);if(p.marks.xiongyiUsed||!(yield* ask(c,s,'凶疑 · 回复体力并更换武将或获得魂姿？')))return;p.marks.xiongyiUsed=true;c.voice(s,'sunyiXiongyi');if(!c.alive().some(t=>c.p(t).hero==='徐氏')&&c.heroes['徐氏']){yield* c.recover(s,3-p.hp);p.hero='徐氏';p.kingdom=c.heroes['徐氏'].kingdom;p.gender=c.heroes['徐氏'].gender;}else{yield* c.recover(s,1-p.hp);grant(c,s,'hunzi');}}
function* ranlv(c,s){const used=c.p(s).marks.ranlvUsed??=[],options=[];if(!used.includes('link'))options.push({value:'link',label:'令至多四名角色横置或重置'});if(!used.includes('draw'))options.push({value:'draw',label:'摸三张牌'});if(!used.includes('discard')&&c.alive().some(t=>field(c,s,t).length))options.push({value:'discard',label:'弃置一名角色两张牌'});if(!options.length)return;const choice=yield* c.choose(s,'燃缕 · 可选择并移除一项',[...options,{value:'pass',label:'不发动'}]);if(choice==='pass')return;used.push(choice);c.voice(s,'cuizhiRanlv');if(choice==='link'){const targets=yield* manySeats(c,s,c.alive(),'燃缕 · 选择横置或重置的角色',4);for(const t of targets)c.setLinked(t,!c.p(t).linked);yield* c.flush();}else if(choice==='draw'){c.draw(s,3);yield* c.flush();}else{const t=yield* seat(c,s,c.alive().filter(t=>field(c,s,t).length),'燃缕 · 选择弃牌角色');for(let n=0;n<2&&field(c,s,t).length;n++){const k=yield* zone(c,s,t,'燃缕 · 弃置一张牌');if(k)c.discard(k,s);yield* c.flush();}}}
function* juexun(c,s){if(perTurn(c,s).juexunUsed||c.alive().every(t=>c.p(s).hand.length>=c.p(t).hand.length)||!(yield* ask(c,s,'绝殉 · 复原燃缕选项？')))return;perTurn(c,s).juexunUsed=true;c.voice(s,'cuizhiJuexun');c.p(s).marks.ranlvUsed=[];if(yield* ask(c,s,'绝殉 · 可对自己造成1点火焰伤害？'))yield* damage(c,s,s,1,'fire');}
function* laoyan(c,s,d){c.voice(s,'zhanghuaiLaoyan');d.ineffectiveTargets??=[];d.ineffectiveTargets.push(...d.targets.filter(t=>t!==s));const cards=[];for(let n=1;n<rank(d.card);n++){const pool=c.g.deck.filter(k=>rank(k)===n);if(pool.length){const k=pool[c.random(pool.length)];c.remove(k);cards.push(k);}}(perTurn(c,s).laoyanCards??=[]).push(...cards.map(k=>k.id));c.gain(s,...cards);yield* c.flush();}
function* jueyan(c,s,card){const state=perTurn(c,s),type=category(card);if(state.jueyanTypes?.includes(type))return;const options=[{value:'0',label:'摸牌'},{value:'1',label:'随机获得弃牌堆牌'}];if(c.p(s).hand.length&&others(c,s).some(t=>c.p(t).hand.length&&c.canPindian(s,t)))options.push({value:'2',label:'与一名角色拼点并由胜者造成伤害'});const value=yield* c.choose(s,'诀言 · 可选择本类别本回合的一项',[...options,{value:'pass',label:'不发动'}]);if(value==='pass')return;const p=c.p(s),values=p.marks.jueyanValues??=[1,1,1],index=Number(value),n=values[index];(state.jueyanTypes??=[]).push(type);c.voice(s,'zhanghuaiJueyan');for(let i=0;i<3;i++)values[i]=i===index?1:Math.min(3,values[i]+1);if(index===0)c.draw(s,n);else if(index===1){const pool=[...c.g.discard],cards=[];while(cards.length<n&&pool.length)cards.push(pool.splice(c.random(pool.length),1)[0]);for(const k of cards)c.remove(k);c.gain(s,...cards);}else{const t=yield* seat(c,s,others(c,s).filter(t=>c.p(t).hand.length&&c.canPindian(s,t)),'诀言 · 选择拼点角色'),result=yield* c.pindian(s,t,'诀言');if(result.fromRank>result.toRank)yield* damage(c,s,t,n);else if(result.toRank>result.fromRank)yield* damage(c,t,s,n);}yield* c.flush();}
function* kengqiang(c,s,card){const p=c.p(s),state=perTurn(c,s),used=state.kengqiangOptions??=[];if(!p.marks.shangjueAwake&&used.length)return;const opts=[];if(!used.includes('draw'))opts.push({value:'draw',label:'摸体力上限张牌'});if(!used.includes('boost'))opts.push({value:'boost',label:'伤害+1并获得造成伤害的牌'});if(!opts.length)return;const choice=yield* c.choose(s,'铿锵 · 可选择一项',[...opts,{value:'pass',label:'不发动'}]);if(choice==='pass')return;used.push(choice);c.voice(s,'wenyuanKengqiang');if(choice==='draw'){c.draw(s,p.maxHp);yield* c.flush();}else{card.kengqiangOwner=s;card.kengqiangClaimed=false;}}
function* wenAwake(c,s,second=false){const p=c.p(s),id=second?'wenyuanKunli':'wenyuanShangjue';c.voice(s,id);p.marks[second?'kunliAwake':'shangjueAwake']=true;yield* c.recover(s,(second?2:1)-p.hp);p.maxHp++;if(second)(p.disabledSkills??=[]).push('wenyuanKuichi');else grant(c,s,'wenyuanKunli');yield* c.flush();}
function* caiyiEffect(c,s,t,yang,choice,n){if(choice===0){if(yang)yield* c.recover(t,n);else yield* damage(c,s,t,n);}else if(choice===1){if(yang)c.draw(t,n);else{const pool=costs(c,t),count=Math.min(n,pool.length);discard(c,yield* many(c,t,pool,'彩翼 · 弃置'+count+'张牌',count,count),t);}yield* c.flush();}else if(choice===2){if(yang)yield* restore(c,t);else{yield* c.turnOver(t);c.setLinked(t,true);yield* c.flush();}}}
function* caiyi(c,s){const p=c.p(s),yang=p.marks.caiyiState!=='yin',key=yang?'caiyiYang':'caiyiYin',used=p.marks[key]??=[],remaining=[0,1,2,3].filter(n=>!used.includes(n));if(!remaining.length)return;const t=yield* seat(c,s,c.alive(),'彩翼 · 可选择执行'+(yang?'阳':'阴')+'效果的角色',true);if(t==null)return;const n=remaining.length,opts=remaining.filter(i=>i!==3||used.some(v=>v!==3)).map(i=>({value:String(i),label:(yang?['回复'+n+'点体力','摸'+n+'张牌','复原武将牌','随机执行已移除选项']:['受到'+n+'点伤害','弃置'+n+'张牌','翻面并横置','随机执行已移除选项'])[i]})),choice=Number(yield* c.choose(t,'彩翼 · 选择并移除一项',opts));c.voice(s,'caohuaCaiyi');const previous=[...used];used.push(choice);p.marks.caiyiState=yang?'yin':'yang';const actual=choice===3?previous.filter(v=>v!==3)[c.random(previous.filter(v=>v!==3).length)]:choice;yield* caiyiEffect(c,s,t,yang,actual,n);}
function* guiliStart(c,s){const p=c.p(s);if(p.marks.guiliTarget!=null)return;p.marks.guiliTarget=yield* seat(c,s,others(c,s),'归离 · 选择一名其他角色');c.voice(s,'caohuaGuili');}
function* lingxi(c,s){const cards=yield* many(c,s,own(c.p(s)),'灵犀 · 可将至多体力上限张牌置为翼',0,c.p(s).maxHp);if(!cards.length)return;c.voice(s,'caoxianLingxi');c.toPile(s,'yi',cards,s);yield* c.flush();}
function* zhifou(c,s){const state=perTurn(c,s),used=state.zhifouOptions??=[],n=used.length,ys=pile(c,s,'yi');if(used.length>=3||ys.length<n||!(yield* ask(c,s,'知否 · 移去至少'+n+'张翼，选择本回合未使用的选项？')))return;const removed=yield* many(c,s,ys,'知否 · 选择移去的翼',n);for(const k of removed){c.remove(k);c.discard(k);}yield* c.flush();const targets=c.alive().filter(t=>['discard','hp'].some(v=>!used.includes(v))||own(c.p(t)).length);if(!targets.length)return;const t=yield* seat(c,s,targets,'知否 · 选择执行效果的角色'),options=['add','discard','hp'].filter(v=>!used.includes(v)&&!(v==='add'&&!own(c.p(t)).length)),value=yield* c.choose(s,'知否 · 选择未选择过的一项',options.map(value=>({value,label:{add:'将一张牌置入翼',discard:'弃置两张牌',hp:'失去1点体力'}[value]})));used.push(value);c.voice(s,'caoxianZhifou');if(value==='add'){const k=yield* pick(c,t,own(c.p(t)),'知否 · 将一张牌置入翼');c.toPile(s,'yi',[k],t);yield* c.flush();}else if(value==='discard'){const pool=costs(c,t),count=Math.min(2,pool.length);discard(c,yield* many(c,t,pool,'知否 · 弃置两张牌',count,count),t);yield* c.flush();}else yield* c.loseHp(t);}
function yuqiNumbers(p){return p.marks.yuqiNumbers??=[0,3,1,1];}
function* yuqiImprove(c,s,n,prompt){const nums=yuqiNumbers(c.p(s)),opts=nums.map((value,i)=>({value:String(i),label:['距离','观看数','交给数','获得数'][i]+' '+value+' → '+Math.min(5,value+n)})).filter((_,i)=>nums[i]<5);if(!opts.length)return false;const choice=yield* c.choose(s,prompt,[...opts,{value:'pass',label:'不发动'}]);if(choice==='pass')return false;nums[Number(choice)]=Math.min(5,nums[Number(choice)]+n);return true;}
function* yuqi(c,s,target){if((perTurn(c,s).yuqiUses||0)>=2||c.distance(s,target)>yuqiNumbers(c.p(s))[0]||!(yield* ask(c,s,'隅泣 · 观看牌堆顶并分配其中的牌？')))return;perTurn(c,s).yuqiUses=(perTurn(c,s).yuqiUses||0)+1;c.voice(s,'caojinyuYuqi');const nums=yuqiNumbers(c.p(s)),cards=Array.from({length:nums[1]},()=>c.takeTop()),given=yield* many(c,s,cards,'隅泣 · 可交给受伤角色的牌',0,nums[2]);c.gain(target,...given);const remaining=cards.filter(k=>!given.includes(k)),got=yield* many(c,s,remaining,'隅泣 · 可获得的牌',0,nums[3]);c.gain(s,...got);const rest=remaining.filter(k=>!got.includes(k));c.g.deck.push(...rest.reverse());yield* c.flush();}
function* mingjieStart(c,s){const t=yield* seat(c,s,others(c,s),'明节 · 选择相系角色');c.voice(s,'lizhaoyiMingjie');c.p(s).marks.mingjieTarget=t;}
function* xianfu(c,s,d){if(perTurn(c,s).xianfuUsed||!(yield* ask(c,s,'娴辅 · 跳过下个阶段以令此牌对你无效并交换观看手牌？')))return;perTurn(c,s).xianfuUsed=true;c.voice(s,'lizhaoyiXianfu');const phase=yield* c.choose(s,'娴辅 · 选择下次跳过的阶段',['judge','draw','play','discard'].map(value=>({value,label:{judge:'判定',draw:'摸牌',play:'出牌',discard:'弃牌'}[value]+'阶段'})));(c.p(s).marks.xianfuSkips??=[]).push(phase);d.ineffectiveTargets??=[];d.ineffectiveTargets.push(s);const t=c.p(s).marks.mingjieTarget;if(!c.p(t)?.alive)return;for(const [viewer,owner] of [[s,t],[t,s]]){const cards=yield* many(c,viewer,c.p(owner).hand,'娴辅 · 观看并可获得'+c.name(owner)+'至多三张手牌',0,3);give(c,owner,viewer,cards,viewer);yield* c.flush();}}
function* xiaowu(c,s){const p=c.p(s),order=c.order(s);p.turnMarks.laiyingerXiaowu=true;c.voice(s,'laiyingerXiaowu');const direction=yield* c.choose(s,'绡舞 · 选择起始方向',[{value:'next',label:'从下家开始'},{value:'prev',label:'从上家开始'}]),terminal=yield* seat(c,s,c.alive(),'绡舞 · 选择终止角色'),path=direction==='next'?[...order.slice(1),s]:[...order.slice(1).reverse(),s],self=[],donors=[];for(const t of path){const choice=yield* c.choose(t,'绡舞 · 选择摸牌角色',[{value:'owner',label:'令'+c.name(s)+'摸一张'},{value:'self',label:'自己摸一张'}]);(choice==='owner'?donors:self).push(t);c.draw(choice==='owner'?s:t,1);yield* c.flush();if(t===terminal)break;}if(donors.length>self.length)p.marks.shaMark=(p.marks.shaMark||0)+1;else if(self.length>donors.length)for(const t of self)if(p.alive&&c.p(t).alive)yield* damage(c,s,t);}
function* huaping(c,s,dead){const p=c.p(s);if(p.marks.huapingUsed)return;if(dead===s){const t=yield* seat(c,s,others(c,s),'化萍 · 可令一名角色获得沙舞与全部沙标记',true);if(t==null)return;p.marks.huapingUsed=true;c.voice(s,'laiyingerHuaping');grant(c,t,'laiyingerShawu');c.p(t).marks.shaMark=(c.p(t).marks.shaMark||0)+(p.marks.shaMark||0);p.marks.shaMark=0;}else{if(!(yield* ask(c,s,'化萍 · 获得阵亡角色的当前武将技能并失去绡舞？')))return;p.marks.huapingUsed=true;c.voice(s,'laiyingerHuaping');const q=c.p(dead),skills=[...new Set([...Object.keys(c.heroes[q.hero]?.skills||{}),...(q.extraSkills||[])])].filter(id=>!q.disabledSkills?.includes(id));for(const id of skills)grant(c,s,id);(p.disabledSkills??=[]).push('laiyingerXiaowu');const n=p.marks.shaMark||0;p.marks.shaMark=0;c.draw(s,n);yield* c.flush();}}
function* shawu(c,s,t){const p=c.p(s),options=[];if(p.marks.shaMark>0)options.push({value:'mark',label:'移去1个沙标记并摸两张'});if(p.hand.filter(k=>c.canDiscard(s,s,k)).length>=2)options.push({value:'cards',label:'弃置两张手牌'});if(!options.length)return;const choice=yield* c.choose(s,'沙舞 · 可对'+c.name(t)+'额外造成1点伤害',[...options,{value:'pass',label:'不发动'}]);if(choice==='pass')return;c.voice(s,'laiyingerShawu');if(choice==='mark')p.marks.shaMark--;else discard(c,yield* many(c,s,p.hand.filter(k=>c.canDiscard(s,s,k)),'沙舞 · 弃置两张手牌',2,2),s);yield* c.flush();yield* damage(c,s,t);if(choice==='mark'&&p.alive){c.draw(s,2);yield* c.flush();}}
function* jingyin(c,s,current,materials){if(perTurn(c,s).jingyinUsed||!materials.length)return;const t=yield* seat(c,s,c.alive().filter(t=>t!==current),'经音 · 可令另一名角色获得回合外使用的杀',true);if(t==null)return;perTurn(c,s).jingyinUsed=true;c.voice(s,'liutanJingyin');for(const k of materials)c.remove(k);(c.p(t).marks.jingyinCards??=[]).push(...materials.map(k=>k.id));c.gain(t,...materials);yield* c.flush();}
function* chixing(c,s,n){if(n<=0||!(yield* ask(c,s,'迟行 · 摸本阶段入弃牌堆杀数张牌并可使用其中一张杀？')))return;c.voice(s,'liutanChixing');const drawn=c.draw(s,n);yield* c.flush();const k=yield* pick(c,s,drawn.filter(k=>c.p(s).hand.some(v=>v.id===k.id)&&face(c,s,k).kind==='sha'&&playable(c,s,face(c,s,k))),'迟行 · 可使用本次摸到的一张杀',true);if(k)yield* useCard(c,s,face(c,s,k),{cancellable:true});}
function* qingleng(c,s,d){const t=yield* seat(c,s,c.alive().filter(t=>field(c,s,t).length),'清冷 · 可弃置一名角色的一张牌',true);if(t==null)return;c.voice(s,'dongxuQingleng');const k=yield* zone(c,s,t,'清冷 · 选择弃置的牌'),equip=cardInfo(k.kind)?.type==='equip';c.discard(k,s);yield* c.flush();if(equip){d.ineffectiveTargets??=[];d.ineffectiveTargets.push(s);}else if(yield* ask(c,s,'清冷 · 将此黑色牌列入下次酖毒可用的牌？'))(c.p(s).marks.qinglengFaces??=[]).push({kind:d.card.kind,nature:d.card.nature,suit:d.card.suit,rank:d.card.rank});}
function* zhendu(c,s){const p=c.p(s),extra=(p.marks.qinglengFaces||[]).map((k,i)=>({...k,id:'qingleng:'+i})),cards=[...p.hand.filter(k=>['basic','trick'].includes(cardInfo(face(c,s,k).kind)?.type)),...extra],selected=yield* many(c,s,cards,'酖毒 · 可依次展示至多五张牌供下回合使用',0,5);if(!selected.length)return;c.voice(s,'dongxuZhendu');const faces=selected.map(k=>({...face(c,s,k),id:undefined,virtual:true,subcards:[]}));show(c,s,selected);p.marks.zhenduPending=faces;p.marks.qinglengFaces=[];yield* c.flush();}
function* zhenduUse(c,s){const p=c.p(s),cards=p.marks.zhenduPending;if(!cards?.length)return;delete p.marks.zhenduPending;(c.g.zhenduRunning??=[]).push(s);try{for(const entry of cards)if(p.alive){const k=virtual(entry.kind,[],entry.nature);if(playable(c,s,k,{ignoreRange:true}))yield* useCard(c,s,k,{ignoreRange:true});}}finally{c.g.zhenduRunning=c.g.zhenduRunning.filter(t=>t!==s);}}
function* jichun(c,s,mode){const p=c.p(s),t=yield* seat(c,s,others(c,s).filter(t=>mode==='give'?c.p(t).hand.length<p.hand.length:c.p(t).hand.length>p.hand.length),'寄春 · 选择手牌'+(mode==='give'?'较少':'较多')+'的角色'),k=yield* pick(c,s,own(p),'寄春 · 选择展示的牌'),n=(cardNames[face(c,s,k).kind]||'').length;p.turnMarks['jichun'+mode]=true;c.voice(s,'zhugemengxueJichun');show(c,s,[k]);if(mode==='give'){give(c,s,t,[k]);c.draw(s,n);yield* c.flush();}else{c.discard(k,s);yield* c.flush();for(let i=0;i<n&&field(c,s,t,{judge:true}).length;i++){if(!(yield* ask(c,s,'寄春 · 继续弃置其区域内一张牌？')))break;const item=yield* zone(c,s,t,'寄春 · 弃置其一张牌',{judge:true});if(item)c.discard(item,s);yield* c.flush();}}}
function* hanying(c,s){const pool=c.g.deck.filter(k=>cardInfo(k.kind)?.type==='equip');if(!pool.length||!(yield* ask(c,s,'寒英 · 展示牌堆中的一张装备并令同手牌数角色使用？')))return;c.voice(s,'zhugemengxueHanying');const k=pool[c.random(pool.length)];show(c,s,[k]);yield* c.flush();const choices=c.alive().filter(t=>c.p(t).hand.length===c.p(s).hand.length&&playable(c,t,k)),t=yield* seat(c,s,choices,'寒英 · 选择使用此装备的角色');if(t!=null)yield* useCard(c,t,k,{fromPile:[k]});}
function moves(c){const list=[];for(const from of c.alive())for(const area of ['equip','judges'])for(const k of c.p(from)[area])for(const to of others(c,from))if(area==='equip'?c.canEquip(to,k)&&!c.p(to).equip.some(e=>c.equipmentSlot(e)===c.equipmentSlot(k)):c.canReceiveDelay(to,k)&&!c.p(to).judges.some(e=>e.kind===k.kind))list.push({from,to,area,card:k});return list;}
function* qiongying(c,s){const p=c.p(s),options=moves(c),answer=yield* c.choose(s,'琼英 · 移动场上的一张牌',options.map((e,i)=>({value:String(i),label:c.name(e.from)+'的'+c.label(e.card)+' → '+c.name(e.to)}))),entry=options[Number(answer)];p.turnMarks.zhugeruoxueQiongying=true;c.voice(s,'zhugeruoxueQiongying');c.remove(entry.card,s);c.placeFieldCard(entry.to,entry.area,entry.card);yield* c.flush();const pool=p.hand.filter(k=>face(c,s,k).suit===entry.card.suit&&c.canDiscard(s,s,k));if(pool.length){const k=yield* pick(c,s,pool,'琼英 · 弃置一张同花色手牌');c.discard(k,s);yield* c.flush();}else{show(c,s,p.hand);yield* c.flush();}}
function* nuanhui(c,s){const t=yield* seat(c,s,c.alive(),'暖惠 · 可令一名角色视为使用基本牌',true);if(t==null)return;c.voice(s,'zhugeruoxueNuanhui');const n=Math.max(1,c.p(t).equip.length),used=[];let repeated=false;for(let i=0;i<n&&c.p(t).alive;i++){const possible=basicNames.filter(name=>playable(c,t,makeBasic(name)));if(!possible.length)break;const name=yield* c.choose(t,'暖惠 · 可视为使用第'+(i+1)+'张基本牌',[...possible.map(value=>({value,label:basicLabel(value)})),{value:'pass',label:'不再使用'}]);if(name==='pass')break;const kind=makeBasic(name).kind;let committed=false;yield* useCard(c,t,makeBasic(name),{cancellable:true,confirmUse:function*(){committed=true;return true;}});if(!committed)break;if(used.includes(kind))repeated=true;used.push(kind);}if(repeated){for(const k of [...c.p(t).equip])c.discard(k,t);yield* c.flush();}}
// 大攻车 upgrades are physical-card state and survive skill resets.
const cartUpgrades=k=>(k?.dagongcheRange?1:0)+(k?.dagongcheTargets||0)+(k?.dagongcheDiscards||0);
const cart=(c,s,activeOnly=false)=>s==null?null:(activeOnly?(c.activeEquipment?.(s)||c.p(s).equip):c.p(s).equip).find(k=>k.kind==='dagongche');
const usedCart=(c,s,k)=>{const e=cart(c,s,true);return k?.dagongcheId&&e?.id===k.dagongcheId?e:null;};
function* wanglu(c,s){
 c.voice(s,'zhangfenWanglu');
 if(cart(c,s)){yield* c.playPhase(s,{reason:'望橹'});return;}
 if(!c.slotAvailable(s,'treasure'))return;
 const old=c.p(s).equip.filter(k=>c.equipmentSlot(k)==='treasure');
 if(old.length>=c.equipmentCapacity(s,'treasure')){const k=old.length===1?old[0]:yield* pick(c,s,old,'望橹 · 选择替换的宝物');c.remove(k,s);c.discard(k,s);}
 const id='dagongche:'+(c.g.dagongcheSerial=(c.g.dagongcheSerial||0)+1);
 c.placeFieldCard(s,'equip',{id,kind:'dagongche',suit:'spade',rank:9,destroyOnLeaveEquip:true});yield* c.flush();
}
function* useCart(c,s){
 const e=cart(c,s,true);if(!e)return;
 const k={...virtual('sha'),dagongcheId:e.id};
 if(!playable(c,s,k,{noLimit:true})||!(yield* ask(c,s,'大攻车 · 视为使用一张不计次数的杀？')))return;
 yield* useCard(c,s,k,{noLimit:true,cancellable:true});
}
function* upgradeCart(c,s){
 const e=cart(c,s);if(!e||cartUpgrades(e)>=5)return;
 const opts=[...(!e.dagongcheRange?[{value:'range',label:'无距离限制且无视防具'}]:[]),{value:'targets',label:'额外目标+1'},{value:'discards',label:'伤害后弃牌数+1'},{value:'pass',label:'不升级'}];
 const choice=yield* c.choose(s,'陷筑 · 升级大攻车（'+cartUpgrades(e)+'/5）',opts);if(choice==='pass')return;
 c.voice(s,'zhangfenXianzhu');if(choice==='range')e.dagongcheRange=true;else if(choice==='targets')e.dagongcheTargets=(e.dagongcheTargets||0)+1;else e.dagongcheDiscards=(e.dagongcheDiscards||0)+1;
}
export function canDiscard(c,source,owner,k){if(k?.kind==='dagongche'&&c.p(owner).equip.some(e=>e.id===k.id)&&!c.equipmentDisabled?.(owner)&&cartUpgrades(k)===0)return false;}
export function extraSlashTargets(c,s,k){return usedCart(c,s,k)?.dagongcheTargets||0;}
export function armorIgnored(c,s,t,k){return !!usedCart(c,s,k)?.dagongcheRange;}
export function ignoresCardDistance(c,s,t,k){return !!usedCart(c,s,k)?.dagongcheRange;}
export const extraSkillTexts={wenyuanKunli:'困励：觉醒技，当你进入濒死状态时，你将体力回复至2点，加1点体力上限并失去技能“匮饬”。',laiyingerShawu:'沙舞：当你使用【杀】指定一名角色为目标后，你可以弃置两张手牌或移去1个“沙”标记，对其造成1点伤害。若你移去了“沙”标记，你摸两张牌。'};
export function activeSkills(c,s){const p=c.p(s),out=[];if(ready(c,s,'liuyijunDulu')&&others(c,s).some(t=>p.marks.duluSources?.includes(t)))out.push(active('liuyijunDulu','妒戮'));if(ready(c,s,'laiyingerXiaowu')&&others(c,s).length)out.push(active('laiyingerXiaowu','绡舞'));if(c.has(s,'zhugemengxueJichun')&&own(p).length)for(const mode of ['give','discard'])if(!p.turnMarks['jichun'+mode]&&others(c,s).some(t=>mode==='give'?c.p(t).hand.length<p.hand.length:c.p(t).hand.length>p.hand.length))out.push(active('zhugemengxueJichun/'+mode,'寄春 · '+(mode==='give'?'赠牌摸牌':'弃牌拆牌')));if(ready(c,s,'zhugeruoxueQiongying')&&moves(c).length)out.push(active('zhugeruoxueQiongying','琼英'));return out;}
export function* useSkill(c,s,id){if(id.startsWith('zhugemengxueJichun/')){yield* jichun(c,s,id.split('/')[1]);return true;}const action={liuyijunDulu:dulu,laiyingerXiaowu:xiaowu,zhugeruoxueQiongying:qiongying}[id];if(!action)return false;yield* action(c,s);return true;}
export function handLimitBonus(c,s){return c.p(s).turnMarks.tiqiHand||0;}
export function ignoresCardLimit(c,s,t,k){return !!k?.jingyinFree||mats(k).some(m=>c.p(s).marks.jingyinCards?.includes(m.id));}
export function freeSlash(c,s,k){return ignoresCardLimit(c,s,null,k);}
export function publicState(game,p){return {marks:[...p.equip.filter(k=>k.kind==='dagongche').map(k=>'大攻车 '+cartUpgrades(k)+'/5'+(k.dagongcheRange?' · 无距无视防具':'')+(k.dagongcheTargets?' · 目标+'+k.dagongcheTargets:'')+(k.dagongcheDiscards?' · 拆牌+'+k.dagongcheDiscards:'')),...(p.marks.shu?['梳 '+p.marks.shu]:[]),...(p.marks.shaMark?['沙 '+p.marks.shaMark]:[]),...(p.marks.shangjueAwake?['殇决已觉醒']:[]),...(p.marks.kunliAwake?['困励已觉醒']:[]),...(p.marks.yuqiNumbers?['隅泣 '+p.marks.yuqiNumbers.join('/')]:[]),...(p.marks.caiyiState?['彩翼 · '+(p.marks.caiyiState==='yin'?'阴':'阳')]:[])],piles:[...(p.piles?.yi?.length?[{name:'翼',cards:p.piles.yi}]:[]),...(p.piles?.jiqiao?.length?[{name:'激峭',cards:p.piles.jiqiao}]:[])]};}
export function* heroHook(c,event,s,d={}){const p=c.p(s),card=d.card;
 if(event==='turnStart'&&c.has(s,'zhangfenWanglu'))yield* wanglu(c,s);
 if(event==='enterPlayPhase')yield* useCart(c,s);
 if(event==='afterDealDamage'&&card?.kind==='sha'){
  if(c.has(s,'zhangfenXianzhu'))yield* upgradeCart(c,s);
  const e=usedCart(c,s,card);if(e&&!d.chain&&c.p(d.target)?.alive){const n=1+(e.dagongcheDiscards||0);for(let i=0;i<n&&field(c,s,d.target).length;i++){const k=yield* zone(c,s,d.target,'大攻车 · 弃置目标的一张牌');if(k)c.discard(k,s);yield* c.flush();}}
 }
 if(event==='lostEquipment'&&card?.kind==='dagongche'&&c.isDestroyed(card.id)&&c.has(s,'zhangfenChaixie')){const n=cartUpgrades(card);if(n){c.voice(s,'zhangfenChaixie');c.draw(s,n);yield* c.flush();}}

 if(event==='gameStart'&&c.has(s,'lizhaoyiMingjie'))yield* mingjieStart(c,s);
 if(event==='turnStart'){if(c.has(s,'caohuaGuili'))yield* guiliStart(c,s);for(const owner of owners(c,'caohuaGuili'))if(c.p(owner).marks.guiliTarget===s&&c.p(owner).marks.guiliRound!==c.g.round){c.p(owner).marks.guiliRound=c.g.round;c.p(owner).marks.guiliTurn=c.g.turnSerial;}if(c.has(s,'dongxuZhendu'))yield* zhenduUse(c,s);}
 if(event==='preparePhase'){if(c.has(s,'fengyuBaoshu'))yield* baoshu(c,s);if(c.has(s,'caojinyuXianjing')){const improved=yield* yuqiImprove(c,s,1,'娴静 · 可令隅泣一个数字+1');if(improved){c.voice(s,'caojinyuXianjing');if(p.hp>=p.maxHp)yield* yuqiImprove(c,s,1,'娴静 · 未受伤，再令一个数字+1');}}if(c.has(s,'zhugemengxueHanying'))yield* hanying(c,s);}
 if(event==='beforePhase'){if(p.marks.xianfuSkips?.includes(d.phase)){p.marks.xianfuSkips.splice(p.marks.xianfuSkips.indexOf(d.phase),1);d.skip=true;}if(['play','discard'].includes(d.phase)&&!d.skip&&!p.turnMarks.tiqiChecked){p.turnMarks.tiqiChecked=true;for(const owner of owners(c,'fengyuTiqi'))if(owner!==s)yield* tiqi(c,owner,s);}}
 if(event==='drawPhase'&&p.marks.shu){d.count+=p.marks.shu;delete p.marks.shu;}
 if(event==='phaseSkipped')for(const owner of owners(c,'lizhaoyiMingjie')){const partner=c.p(owner).marks.mingjieTarget;if((s===owner||s===partner)&&c.p(partner)?.alive){c.voice(owner,'lizhaoyiMingjie');c.draw(owner,2);c.draw(partner,2);yield* c.flush();const other=s===owner?partner:owner;if(yield* ask(c,s,'明节 · 防止另一方下一次受到的伤害？'))c.p(other).marks.mingjiePrevent=(c.p(other).marks.mingjiePrevent||0)+1;}}
 if(event==='enterPlayPhase'){for(const key of ['liuyijunDulu','laiyingerXiaowu','jichungive','jichundiscard','zhugeruoxueQiongying'])delete p.turnMarks[key];c.g.chixingShaCount=0;for(const owner of owners(c,'liuyijunFuji'))if(owner!==s)yield* fuji(c,owner,s);if(c.has(s,'sunyiJiqiao'))yield* jiqiaoStart(c,s);if(c.has(s,'caoxianLingxi'))yield* lingxi(c,s);}
 if(event==='afterPlayPhase'){if(c.has(s,'sunyiJiqiao')){for(const k of [...pile(c,s,'jiqiao')]){c.remove(k);c.discard(k);}yield* c.flush();}if(c.has(s,'caoxianLingxi'))yield* lingxi(c,s);if(c.has(s,'dongxuZhendu'))yield* zhendu(c,s);for(const owner of owners(c,'liutanChixing'))yield* chixing(c,owner,c.g.chixingShaCount||0);}
 if(event==='targetsSpecified'&&card){for(const t of d.targets){if(t!==s){const seen=c.p(t).marks.duluSources??=[];if(!seen.includes(s))seen.push(s);}if(t!==s&&c.has(t,'zhanghuaiLaoyan')&&d.targets.length>1)yield* laoyan(c,t,d);if(c.has(t,'lizhaoyiXianfu'))yield* xianfu(c,t,d);if(c.has(t,'liuyijunFuji')&&t!==s&&round(c,t,'fujiRound').used.length&&c.p(t).hand.length){const recipient=yield* seat(c,t,others(c,t),'缚己 · 可交出所有手牌使此牌无效',true);if(recipient!=null){c.voice(t,'liuyijunFuji');give(c,t,recipient,[...c.p(t).hand]);d.ineffectiveTargets??=[];d.ineffectiveTargets.push(...d.targets);yield* c.flush();}}if(c.has(t,'dongxuQingleng')&&black(card)&&!card.virtual&&!card.originalKind)yield* qingleng(c,t,d);}if(card.kind==='sha'&&c.has(s,'laiyingerShawu'))for(const t of [...d.targets])if(c.p(t).alive)yield* shawu(c,s,t);}
 if(event==='beforeUseCommit'&&card&&mats(card).some(k=>p.marks.jingyinCards?.includes(k.id)))card.jingyinFree=true;
 if(event==='useCard'&&card){if(card.jingyinFree)d.noShaCount=true;if(c.has(s,'wenyuanKengqiang')&&harmful(card))yield* kengqiang(c,s,card);}
 if(event==='beforeDealDamage'&&card?.kengqiangOwner===s)d.amount++;
 if(event==='beforeDamage'){if(p.marks.mingjiePrevent>0){p.marks.mingjiePrevent--;d.cancelled=true;c.voice(s,'lizhaoyiMingjie');return;}if(p.linked&&d.nature!=='normal')for(const owner of owners(c,'cuizhiJuexun'))if(owner!==s&&c.alive().some(t=>c.p(t).hp>c.p(owner).hp)){c.voice(owner,'cuizhiJuexun');d.amount++;}}
 if(event==='damageLanded'&&d.source!=null){perTurn(c,d.source).jinseDamage=(perTurn(c,d.source).jinseDamage||0)+d.amount;if(c.has(d.source,'caojinyuShanshen')){const list=c.p(d.source).marks.shanshenHurt??=[];if(!list.includes(s))list.push(s);}}
 if(event==='afterDealDamage'&&card?.kengqiangOwner===s&&!card.kengqiangClaimed){card.kengqiangClaimed=true;const available=mats(card).filter(k=>!c.isPlaced(k.id)||c.g.discard.some(v=>v.id===k.id));for(const k of available)c.remove(k);c.gain(s,...available);yield* c.flush();}
 if(event==='afterDamage'){if(d.nature==='normal')for(const owner of owners(c,'cuizhiRanlv'))yield* ranlv(c,owner);for(const owner of owners(c,'caojinyuYuqi'))yield* yuqi(c,owner,s);}
 if(event==='afterDamage'||event==='recovered')for(const owner of [...new Set(c.g.zhenduRunning||[])])if(c.p(owner).alive){const cards=c.draw(owner,1);(perTurn(c,owner).zhenduExempt??=[]).push(...cards.map(k=>k.id));yield* c.flush();}
 if(event==='cardsDrawn'){perTurn(c,s).jinseDraws=(perTurn(c,s).jinseDraws||0)+d.cards.length;if(c.g.drawing===s)p.turnMarks.tiqiDrawn=(p.turnMarks.tiqiDrawn||0)+d.cards.length;}
 if(event==='loseCards'){if(c.has(s,'cuizhiJuexun')&&d.zones?.includes('hand'))yield* juexun(c,s);if(p.marks.jingyinCards)p.marks.jingyinCards=p.marks.jingyinCards.filter(id=>!d.cards.some(k=>k.id===id));}
 if(event==='pileCardsRemoved'&&d.pile==='yi'&&c.has(s,'caoxianLingxi'))for(const k of d.cards){const n=2*new Set(pile(c,s,'yi').map(k=>k.suit).filter(Boolean)).size;yield* adjust(c,s,n);}
 if(event==='cardsEnteredDiscard'&&c.g.inPlay)c.g.chixingShaCount=(c.g.chixingShaCount||0)+d.cards.filter(k=>k.kind==='sha').length;
 if(event==='cardsDiscarded'&&c.g.discarding===s)for(const owner of owners(c,'lizhaoyiMingjie')){const partner=c.p(owner).marks.mingjieTarget,receiver=s===owner?partner:s===partner?owner:null;if(receiver!=null&&c.p(receiver)?.alive){const cards=d.cards.filter(k=>c.g.discard.some(v=>v.id===k.id));for(const k of cards)c.remove(k);c.gain(receiver,...cards);yield* c.flush();}}
 if(event==='discardPhase')for(const k of p.hand)if(perTurn(c,s).zhenduExempt?.includes(k.id))d.exemptHandIds.add(k.id);
 if(event==='dying'){for(const rec of p.marks.duluHunters||[])if(c.p(rec.owner)?.alive){const cards=own(p).filter(k=>black(face(c,s,k)));give(c,s,rec.owner,cards,rec.owner);yield* c.flush();}if(c.has(s,'sunyiXiongyi'))yield* xiongyi(c,s);if(c.has(s,'wenyuanShangjue')&&!p.marks.shangjueAwake)yield* wenAwake(c,s);else if(c.has(s,'wenyuanKunli')&&!p.marks.kunliAwake&&p.hp<=0)yield* wenAwake(c,s,true);}
 if(event==='beforeDeathCleanup'&&knows(c,p,'laiyingerHuaping'))yield* huaping(c,s,s);
 if(event==='death'){for(const owner of owners(c,'laiyingerHuaping'))if(owner!==s)yield* huaping(c,owner,s);for(const owner of owners(c,'caojinyuShanshen'))if(owner!==s&&(yield* yuqiImprove(c,owner,2,'善身 · 可令隅泣一个数字+2'))){c.voice(owner,'caojinyuShanshen');if(!c.p(owner).marks.shanshenHurt?.includes(s))yield* c.recover(owner);}for(const owner of owners(c,'lizhaoyiMingjie'))if(c.p(owner).marks.mingjieTarget===s)yield* c.kill(owner,null);}
 if(event==='cardFinished'&&card){if(c.has(s,'sunyiJiqiao'))yield* jiqiaoGain(c,s);if(c.has(s,'zhanghuaiJueyan')&&d.targets.length===1)yield* jueyan(c,s,card);if(c.has(s,'caoxianZhifou'))yield* zhifou(c,s);if(card.kind==='sha'&&c.g.turn!==s)for(const owner of owners(c,'liutanJingyin')){const materials=(d.discardedMaterials||[]).filter(k=>c.g.discard.some(v=>v.id===k.id));yield* jingyin(c,owner,s,materials);}delete card.kengqiangOwner;delete card.kengqiangClaimed;delete card.jingyinFree;}
 if(event==='endPhase'){if(!p.turnMarks.tiqiChecked){p.turnMarks.tiqiChecked=true;for(const owner of owners(c,'fengyuTiqi'))if(owner!==s)yield* tiqi(c,owner,s);}if(c.has(s,'caohuaCaiyi'))yield* caiyi(c,s);for(const owner of owners(c,'caohuaGuili'))if(c.p(owner).marks.guiliTarget===s&&c.p(owner).marks.guiliTurn===c.g.turnSerial&&!perTurn(c,s).jinseDamage){c.p(owner).marks.guiliTurn=null;c.voice(owner,'caohuaGuili');c.extraTurn(owner);}if(c.has(s,'zhugeruoxueNuanhui'))yield* nuanhui(c,s);}
 if(event==='turnEnd'){if(c.has(s,'wenyuanKuichi')&&(perTurn(c,s).jinseDraws||0)>=p.maxHp&&(perTurn(c,s).jinseDamage||0)>=p.maxHp){c.voice(s,'wenyuanKuichi');yield* c.loseHp(s);}for(const owner of c.alive()){if(perTurn(c,owner).fujiEndReward){delete perTurn(c,owner).fujiEndReward;yield* c.recover(owner);c.draw(owner,3);yield* c.flush();}const ids=perTurn(c,owner).laoyanCards||[];for(const k of own(c.p(owner)).filter(k=>ids.includes(k.id)))c.discard(k,owner);yield* c.flush();}for(const t of c.alive())if(c.p(t).marks.duluHunters)c.p(t).marks.duluHunters=c.p(t).marks.duluHunters.filter(rec=>rec.owner!==s||c.g.turnSerial<=rec.expiresAfter);}
}

// Explicit skill-owned reset state; external effects and physical piles are retained.
export const skillState = {
  "zhangfenWanglu": [],
  "zhangfenXianzhu": [],
  "zhangfenChaixie": [],
  "fengyuTiqi": [
    "marks.annualTurn.tiqiUsed"
  ],
  "fengyuBaoshu": [],
  "liuyijunDulu": [],
  "liuyijunFuji": [
    "marks.fujiRound"
  ],
  "sunyiJiqiao": [],
  "sunyiXiongyi": [
    "marks.xiongyiUsed"
  ],
  "cuizhiRanlv": [
    "marks.ranlvUsed"
  ],
  "cuizhiJuexun": [
    "marks.annualTurn.juexunUsed"
  ],
  "zhanghuaiLaoyan": [],
  "zhanghuaiJueyan": [
    "marks.jueyanValues",
    "marks.annualTurn.jueyanTypes"
  ],
  "wenyuanKengqiang": [
    "marks.annualTurn.kengqiangOptions"
  ],
  "wenyuanKuichi": [],
  "wenyuanShangjue": [
    "marks.shangjueAwake"
  ],
  "caohuaCaiyi": [
    "marks.caiyiState",
    "marks.caiyiYang",
    "marks.caiyiYin"
  ],
  "caohuaGuili": [
    "marks.guiliTarget",
    "marks.guiliRound",
    "marks.guiliTurn"
  ],
  "caoxianLingxi": [],
  "caoxianZhifou": [
    "marks.annualTurn.zhifouOptions"
  ],
  "caojinyuYuqi": [
    "marks.yuqiNumbers",
    "marks.annualTurn.yuqiUses"
  ],
  "caojinyuShanshen": [],
  "caojinyuXianjing": [],
  "lizhaoyiMingjie": [
    "marks.mingjieTarget"
  ],
  "lizhaoyiXianfu": [
    "marks.annualTurn.xianfuUsed"
  ],
  "laiyingerXiaowu": [
    "marks.shaMark"
  ],
  "laiyingerHuaping": [
    "marks.huapingUsed"
  ],
  "liutanJingyin": [
    "marks.annualTurn.jingyinUsed"
  ],
  "liutanChixing": [],
  "dongxuQingleng": [
    "marks.qinglengFaces"
  ],
  "dongxuZhendu": [
    "marks.zhenduPending"
  ],
  "zhugemengxueJichun": [
    "turnMarks.jichungive",
    "turnMarks.jichundiscard"
  ],
  "zhugemengxueHanying": [],
  "zhugeruoxueQiongying": [],
  "zhugeruoxueNuanhui": [],
  "wenyuanKunli": [
    "marks.kunliAwake"
  ],
  "laiyingerShawu": []
};
