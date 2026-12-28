import { cardArtKey } from './card-art.js';
import { setCardSpeaking } from './hero-media.js';

// Offsets and lengths in seconds in baopai.mp3. Each face uses the same
// recording for every player, including cards converted by a skill.
const voices = {
  sha: [0.00, 0.67], // 杀
  firesha: [0.67, 0.88], // 火杀
  thundersha: [1.55, 0.90], // 雷杀
  shan: [2.45, 0.65], // 闪
  tao: [3.10, 0.69], // 桃
  jiu: [3.79, 0.78], // 酒
  juedou: [4.57, 0.92], // 决斗
  nanman: [5.49, 1.30], // 南蛮入侵
  wanjian: [6.79, 1.31], // 万箭齐发
  wugu: [8.10, 1.27], // 五谷丰登
  taoyuan: [9.37, 1.14], // 桃园结义
  wuzhong: [10.51, 1.15], // 无中生有
  guohe: [11.66, 1.20], // 过河拆桥
  shunshou: [12.86, 1.22], // 顺手牵羊
  jiedao: [14.08, 1.27], // 借刀杀人
  wuxie: [15.35, 1.35], // 无懈可击
  huogong: [16.70, 0.88], // 火攻
  tiesuo: [17.58, 1.24], // 铁索连环
  lebu: [18.82, 1.23], // 乐不思蜀
  bingliang: [20.05, 1.24], // 兵粮寸断
  shandian: [21.29, 0.82], // 闪电
};
const equipmentSounds = {
  heroWeapon:[27.86,1.00], // 神典韦武将武器
  qyhunduwanbi:[23.71,0.93], // 混毒弯匕 · 刀刃出鞘
  qytianleiren:[29.91,1.17], // 天雷刃 · 兵刃交击
  qyshuibojian:[22.86,0.85], // 水波剑 · 长剑挥动
  qyhongduanqiang:[25.72,0.99], // 红缎枪 · 长兵器挥动
  qyliecuidao:[31.08,1.10], // 烈淬刀 · 长刀出鞘
  piliche: [26.71, 1.15], // 霹雳车 · 装备落下的撞击声
  dagongche: [26.71, 1.15], // 大攻车 · 宝物装备声
  zhuge: [22.11, 0.75], // 诸葛连弩
  cixiong: [22.86, 0.85], // 雌雄双股剑
  qinggang: [23.71, 0.93], // 青釭剑
  qinglong: [24.64, 1.08], // 青龙偃月刀
  zhangba: [25.72, 0.99], // 丈八蛇矛
  guanshi: [26.71, 1.15], // 贯石斧
  fangtian: [27.86, 1.00], // 方天画戟
  qilin: [28.86, 1.05], // 麒麟弓
  hanbing: [29.91, 1.17], // 寒冰剑
  guding: [31.08, 1.10], // 古锭刀
  zhuque: [32.18, 1.07], // 朱雀羽扇
  bagua: [33.25, 1.22], // 八卦阵
  renwang: [34.47, 0.88], // 仁王盾
  tengjia: [35.35, 1.06], // 藤甲
  baiyin: [36.41, 1.10], // 白银狮子
  chitu: [37.51, 1.09], // 赤兔
  dayuan: [38.60, 0.99], // 大宛
  zixing: [39.59, 1.14], // 紫骍
  jueying: [40.73, 1.00], // 绝影
  dilu: [41.73, 1.00], // 的卢
  zhuahuang: [42.73, 0.92], // 爪黄飞电
  hualiu: [43.65, 1.09], // 骅骝
};

const key = 'sanguosha.cardVoice.enabled';
let enabled = true;
try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
let gameId, player;
let cursor = 0;
let failed = false;

function paint() {
  const button = document.querySelector('[data-control="tool-sfx"]');
  if (!button) return;
  const on = enabled && !failed;
  button.setAttribute('aria-pressed',String(on));
  button.querySelector('span').textContent = on ? '牌音开' : '牌音关';
  button.title = failed ? '卡牌声音加载失败，点击重试' : (on ? '关闭' : '开启') + '卡牌语音和装备音效';
}

function stopClips() {
  if (!player) return;
  player.queue.length = 0;
  for (const source of player.sources) {
    source.onended = null;
    source.stop();
  }
  player.sources.clear();
  setCardSpeaking(false);
}

function playNext() {
  if (!player?.buffer || player.sources.size || player.context.state !== 'running') return;
  const {queue, context, sources, buffer} = player;
  const face = queue.shift();
  setCardSpeaking(Boolean(voices[face]));
  if (!face) return;

  // A single swap (e.g. 甘露) can move eight cards. Stagger the impacts
  // without holding up later voice lines for the length of every effect.
  const batch = [voices[face] || equipmentSounds[face]];
  if (equipmentSounds[face]) {
    while (equipmentSounds[queue[0]]) batch.push(equipmentSounds[queue.shift()]);
  }
  const output = context.createGain();
  output.gain.value = 1 / Math.sqrt(Math.min(batch.length, 4));
  output.connect(context.destination);
  const start = context.currentTime;
  batch.forEach(([offset, duration], index) => {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(output);
    sources.add(source);
    source.onended = () => {
      sources.delete(source);
      if (!sources.size) playNext();
    };
    source.start(start + index * 0.18, offset, duration);
  });
}

async function loadClips(current) {
  try {
    const response = await fetch('/audio/baopai.mp3',{signal:current.controller.signal});
    if (!response.ok) throw new Error('无法读取卡牌音频');
    current.buffer = await current.context.decodeAudioData(await response.arrayBuffer());
    if (player === current) playNext();
  } catch {
    if (player !== current) return;
    dispose();
    failed = true;
    paint();
  }
}

// Unlock on the same user gesture as room entry, even if music is muted.
export function prepareCardVoice() {
  if (!enabled || failed || document.hidden) return;
  if (!player) {
    try {
      const context = new AudioContext();
      player = {context, queue:[], sources:new Set(), controller:new AbortController()};
      context.onstatechange = playNext;
      loadClips(player);
    } catch {
      failed = true;
      paint();
      return;
    }
  }
  if (player.context.state === 'suspended') player.context.resume().catch(() => {});
}

function dispose() {
  if (!player) return;
  stopClips();
  player.controller.abort();
  player.context.onstatechange = null;
  player.context.close().catch(() => {});
  player = null;
}

export function toggleCardVoice() {
  enabled = !enabled || failed;
  failed = false;
  try { localStorage.setItem(key,enabled ? 'on' : 'off'); } catch {}
  if (enabled) prepareCardVoice();
  else stopClips();
  paint();
}

export function updateCardVoice(game) {
  if (!game) {
    dispose();
    gameId = null;
    failed = false;
    return;
  }
  const events = game.cardSoundEvents || [];
  if (gameId !== game.voiceGameId || cursor === null) {
    // Joining or returning to a hidden tab must not replay the table's history.
    stopClips();
    gameId = game.voiceGameId;
    cursor = events.at(-1)?.id ?? 0;
    prepareCardVoice();
  }
  paint();
  if (!events.length || events.at(-1).id <= cursor) return;
  for (const event of events) {
    if (event.id <= cursor) continue;
    cursor = event.id;
    if (!enabled || document.hidden || !player || player.context.state !== 'running') continue;
    const face = cardArtKey(event);
    if (voices[face] || equipmentSounds[face]) player.queue.push(face);
  }
  playNext();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cursor = null;
    stopClips();
  } else if (gameId) prepareCardVoice();
});
document.addEventListener('click', event => {
  if (gameId && player?.context.state === 'suspended' && !event.target.closest('[data-control="tool-sfx"]')) {
    prepareCardVoice();
  }
},true);
