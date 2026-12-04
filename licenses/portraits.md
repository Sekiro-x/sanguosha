# 美术、字体和资料来源

仓库包含项目自制的牌桌背景、卡牌纹理和 65 幅备用武将肖像。标题和牌名字体是 Ma Shan Zheng 的子集，授权条款见同目录的 `Ma-Shan-Zheng-OFL.txt`。

武将包归属、武将及技能资料参考《三国杀一将成名》BWIKI。游戏内的武将图鉴保留了各武将的资料链接。[BWIKI 武将图鉴](https://wiki.biligame.com/sgs/武将图鉴)

## 本机使用已有的 v2.8 素材

公开版默认使用项目备用肖像、武将标识和文字牌面。如果你已有合法取得的完整 v2.8 素材，可以从原游戏的 `public/art/` 复制下列目录和文件到新游戏的同一位置，然后重启主机上的 `node server.mjs`。其他玩家刷新浏览器即可使用主机上的素材。

| 路径 | 内容 |
| --- | --- |
| `wiki-portraits/` | BWIKI 武将立绘 |
| `wiki-cards/` | BWIKI 和游卡的卡牌图 |
| `voices/` 和 `hero-media.json` | 游卡配音、对应字幕及来源索引，一起复制 |

各自的原图、配音和文字归相应权利人所有。这些本地素材路径已列入 `.gitignore`。[BWIKI 卡牌资料](https://wiki.biligame.com/sgs/卡牌) · [游卡武将图鉴](https://x.sanguosha.com/hero/index.html)
