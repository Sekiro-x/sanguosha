import { cardArtKey } from './card-art.js';
import { setCardSpeaking } from './hero-media.js';

// Offsets and lengths in seconds in baopai.mp3. Each face uses the same
// recording for every player, including cards converted by a skill.
const clips = {
  sha: [0.00, 0.61], // 杀
  firesha: [0.61, 0.79], // 火杀
  thundersha: [1.40, 0.81], // 雷杀
  shan: [2.21, 0.64], // 闪
  tao: [2.85, 0.58], // 桃
  jiu: [3.43, 0.62], // 酒
  juedou: [4.05, 0.75], // 决斗
  nanman: [4.80, 1.03], // 南蛮入侵
  wanjian: [5.83, 1.02], // 万箭齐发
  wugu: [6.85, 1.10], // 五谷丰登
  taoyuan: [7.95, 1.08], // 桃园结义
  wuzhong: [9.03, 1.00], // 无中生有
  guohe: [10.03, 1.15], // 过河拆桥
  shunshou: [11.18, 1.08], // 顺手牵羊
  jiedao: [12.26, 1.08], // 借刀杀人
  wuxie: [13.34, 1.19], // 无懈可击
  huogong: [14.53, 0.75], // 火攻
  tiesuo: [15.28, 1.12], // 铁索连环
  lebu: [16.40, 1.08], // 乐不思蜀
  bingliang: [17.48, 1.14], // 兵粮寸断
  shandian: [18.62, 0.86], // 闪电
  zhuge: [19.48, 1.21], // 诸葛连弩
  cixiong: [20.69, 1.46], // 雌雄双股剑
  qinggang: [22.15, 0.93], // 青釭剑
  qinglong: [23.08, 1.36], // 青龙偃月刀
  zhangba: [24.44, 1.14], // 丈八蛇矛
  guanshi: [25.58, 1.06], // 贯石斧
  fangtian: [26.64, 1.21], // 方天画戟
  qilin: [27.85, 1.04], // 麒麟弓
  hanbing: [28.89, 0.98], // 寒冰剑
  guding: [29.87, 0.97], // 古锭刀
  zhuque: [30.84, 1.30], // 朱雀羽扇
  bagua: [32.14, 0.94], // 八卦阵
  renwang: [33.08, 1.05], // 仁王盾
  tengjia: [34.13, 0.73], // 藤甲
  baiyin: [34.86, 1.12], // 白银狮子
  chitu: [35.98, 0.80], // 赤兔
  dayuan: [36.78, 0.82], // 大宛
  zixing: [37.60, 0.87], // 紫骍
  jueying: [38.47, 0.76], // 绝影
  dilu: [39.23, 0.80], // 的卢
  zhuahuang: [40.03, 1.28], // 爪黄飞电
  hualiu: [41.31, 0.95], // 骅骝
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
  button.querySelector('span').textContent = on ? '报牌开' : '报牌关';
  button.title = failed ? '报牌加载失败，点击重试' : on ? '关闭报牌声' : '开启报牌声';
}

function stopClips() {
  if (!player) return;
  player.queue.length = 0;
  if (player.source) {
    player.source.onended = null;
    player.source.stop();
    player.source = null;
  }
  setCardSpeaking(false);
}

function playNext() {
  if (!player?.buffer || player.source || player.context.state !== 'running') return;
  const clip = player.queue.shift();
  if (!clip) {
    setCardSpeaking(false);
    return;
  }
  const source = player.context.createBufferSource();
  source.buffer = player.buffer;
  source.connect(player.context.destination);
  player.source = source;
  source.onended = () => {
    if (player?.source !== source) return;
    player.source = null;
    playNext();
  };
  setCardSpeaking(true);
  source.start(0, ...clip);
}

async function loadClips(current) {
  try {
    const response = await fetch('/audio/baopai.mp3',{signal:current.controller.signal});
    if (!response.ok) throw new Error('无法读取报牌音频');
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
      player = {context, queue:[], controller:new AbortController()};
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
    const clip = clips[cardArtKey(event)];
    if (clip) player.queue.push(clip);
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
