import { cardArtKey } from '../shared/card-art.js';
import { createVolume } from './audio-level.js';
import { setCardSpeaking } from './hero-media.js';

// Existing QSanguosha-v2 male calls and peach healing sound; see licenses/card-audio.md.
// Offsets and lengths in seconds in baopai.mp3. Each face uses the same
// recording for every player, including cards converted by a skill.
const voices = {
  sha: [0.000000, 0.690295], // 杀
  firesha: [0.690295, 0.792063], // 火杀
  thundersha: [1.482358, 0.796576], // 雷杀
  shan: [2.278934, 0.908027], // 闪
  tao: [3.186961, 2.227959], // 桃
  jiu: [5.414921, 0.889388], // 酒
  juedou: [6.304308, 0.759955], // 决斗
  nanman: [7.064263, 1.427800], // 南蛮入侵
  wanjian: [8.492063, 1.464785], // 万箭齐发
  wugu: [9.956848, 1.535533], // 五谷丰登
  taoyuan: [11.492381, 1.490295], // 桃园结义
  wuzhong: [12.982676, 1.404603], // 无中生有
  guohe: [14.387279, 1.404989], // 过河拆桥
  shunshou: [15.792268, 1.530612], // 顺手牵羊
  jiedao: [17.322880, 1.383515], // 借刀杀人
  wuxie: [18.706395, 1.342268], // 无懈可击
  huogong: [20.048662, 0.931905], // 火攻
  tiesuo: [20.980567, 1.413356], // 铁索连环
  lebu: [22.393923, 1.327687], // 乐不思蜀
  bingliang: [23.721610, 1.289252], // 兵粮寸断
  shandian: [25.010862, 0.859887], // 闪电
};
const equipmentSounds = {
  heroWeapon:[31.620748, 1.00], // 神典韦武将武器
  qyhunduwanbi:[27.470748, 0.93], // 混毒弯匕 · 刀刃出鞘
  qytianleiren:[33.670748, 1.17], // 天雷刃 · 兵刃交击
  qyshuibojian:[26.620748, 0.85], // 水波剑 · 长剑挥动
  qyhongduanqiang:[29.480748, 0.99], // 红缎枪 · 长兵器挥动
  qyliecuidao:[34.840748, 1.10], // 烈淬刀 · 长刀出鞘
  piliche: [30.470748, 1.15], // 霹雳车 · 装备落下的撞击声
  dagongche: [30.470748, 1.15], // 大攻车 · 宝物装备声
  zhuge: [25.870748, 0.75], // 诸葛连弩
  cixiong: [26.620748, 0.85], // 雌雄双股剑
  qinggang: [27.470748, 0.93], // 青釭剑
  qinglong: [28.400748, 1.08], // 青龙偃月刀
  zhangba: [29.480748, 0.99], // 丈八蛇矛
  guanshi: [30.470748, 1.15], // 贯石斧
  fangtian: [31.620748, 1.00], // 方天画戟
  qilin: [32.620748, 1.05], // 麒麟弓
  hanbing: [33.670748, 1.17], // 寒冰剑
  guding: [34.840748, 1.10], // 古锭刀
  zhuque: [35.940748, 1.07], // 朱雀羽扇
  bagua: [37.010748, 1.22], // 八卦阵
  renwang: [38.230748, 0.88], // 仁王盾
  tengjia: [39.110748, 1.06], // 藤甲
  baiyin: [40.170748, 1.10], // 白银狮子
  chitu: [41.270748, 1.09], // 赤兔
  dayuan: [42.360748, 0.99], // 大宛
  zixing: [43.350748, 1.14], // 紫骍
  jueying: [44.490748, 1.00], // 绝影
  dilu: [45.490748, 1.00], // 的卢
  zhuahuang: [46.490748, 0.92], // 爪黄飞电
  hualiu: [47.410748, 1.09], // 骅骝
};

let gameId, player;
let cursor = 0;
let failed = false;

export const cardVolume = createVolume('cardVoice', 100, () => {
  failed = false;
  if (player) player.gain.gain.value = cardVolume.gain;
  if (cardVolume.level) prepareCardVoice();
  else stopClips();
});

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
  output.connect(player.gain);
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
  }
}

// Unlock on the same user gesture as room entry, even if music is muted.
export function prepareCardVoice() {
  if (!cardVolume.level || failed || document.hidden) return;
  if (!player) {
    try {
      const context = new AudioContext();
      const gain = context.createGain();
      gain.gain.value = cardVolume.gain;
      gain.connect(context.destination);
      player = {context, gain, queue:[], sources:new Set(), controller:new AbortController()};
      context.onstatechange = playNext;
      loadClips(player);
    } catch {
      failed = true;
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
  if (!events.length || events.at(-1).id <= cursor) return;
  for (const event of events) {
    if (event.id <= cursor) continue;
    cursor = event.id;
    if (!cardVolume.level || document.hidden || !player || player.context.state !== 'running') continue;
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
document.addEventListener('click', () => {
  if (gameId && player?.context.state === 'suspended') prepareCardVoice();
},true);
