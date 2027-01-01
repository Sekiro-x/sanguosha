# 卡牌报牌录音来源

基本牌和锦囊牌采用 [太阳神三国杀 QSanguosha-v2](https://github.com/Mogara/QSanguosha-v2) 收录的卡牌声音。固定来源提交为 `e8768851bd8054db9fd1b63cd6f1feca813590d7`，目录为 `audio/card/male/`，共 21 段：20 段男声报牌，以及桃的回血音效。所有武将共用这套声音。

上游 [2015 年 3 月 27 日的“卡牌声效”提交](https://github.com/Mogara/QSanguosha-v2/commit/4dc512a212df32d8d3d449e7e80c89d878d94b0a) 说明其替换了来自三国杀 OL 的卡牌声音，覆盖这里的 20 段报牌录音。桃使用同仓库的回血音效，不念牌名，无法从该提交确认其具体官方版本。

本项目只裁去首尾静音、加入短淡入淡出并调整各段响度，保留原录音音色、速度与语调。处理后合入 `public/audio/baopai.mp3`，分段时间见 `public/js/audio/card-voice.js`。装备部分沿用项目原有的 22 段动作音效，装备不念牌名。音频随项目提供，播放无需访问外网。

| 游戏牌 | 原始文件 |
| --- | --- |
| 杀 | [slash.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/slash.ogg) |
| 火杀 | [fire_slash.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/fire_slash.ogg) |
| 雷杀 | [thunder_slash.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/thunder_slash.ogg) |
| 闪 | [jink.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/jink.ogg) |
| 桃 | [peach.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/peach.ogg) |
| 酒 | [analeptic.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/analeptic.ogg) |
| 决斗 | [duel.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/duel.ogg) |
| 南蛮入侵 | [savage_assault.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/savage_assault.ogg) |
| 万箭齐发 | [archery_attack.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/archery_attack.ogg) |
| 五谷丰登 | [amazing_grace.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/amazing_grace.ogg) |
| 桃园结义 | [god_salvation.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/god_salvation.ogg) |
| 无中生有 | [ex_nihilo.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/ex_nihilo.ogg) |
| 过河拆桥 | [dismantlement.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/dismantlement.ogg) |
| 顺手牵羊 | [snatch.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/snatch.ogg) |
| 借刀杀人 | [collateral.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/collateral.ogg) |
| 无懈可击 | [nullification.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/nullification.ogg) |
| 火攻 | [fire_attack.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/fire_attack.ogg) |
| 铁索连环 | [iron_chain.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/iron_chain.ogg) |
| 乐不思蜀 | [indulgence.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/indulgence.ogg) |
| 兵粮寸断 | [supply_shortage.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/supply_shortage.ogg) |
| 闪电 | [lightning.ogg](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/audio/card/male/lightning.ogg) |

录音版权归原权利人所有。上游仓库的 [LICENSE](https://github.com/Mogara/QSanguosha-v2/blob/e8768851bd8054db9fd1b63cd6f1feca813590d7/LICENSE) 声明软件采用 GPLv3 或后续版本，并附加非商业用途限制；仓库未为这些音频单独列明许可。收录文件不会改变原有素材权利与限制。
