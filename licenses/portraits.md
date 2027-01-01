# 美术、字体和资料来源

牌桌背景为项目自制。标题和武将名使用 Noto Serif CJK SC，正文使用 Noto Sans CJK SC。两款字体均取自 [Noto CJK](https://github.com/notofonts/noto-cjk)，由主机提供简体中文 WOFF2 子集。[字体授权](Noto-CJK-OFL.txt)

三种模式共用 50 种游戏牌的图片，包含技能生成的霹雳车、大攻车及五种锻造武器。35 种使用 BWIKI 原图，其余 15 种从游卡同版客户端的牌图集中裁出，包括酒、桃园结义、闪电、七匹坐骑和五种锻造武器。牌表列出每种牌的图片来源。[BWIKI 卡牌资料](https://wiki.biligame.com/sgs/卡牌) · [游卡牌图集](https://web.sanguosha.com/10/pc/res/assets/cards/normal/card.png)

武将包归属、技能、经典形象和皮肤参考《三国杀一将成名》BWIKI 与游卡图鉴。立绘优先采用 BWIKI 收录的对应皮肤，缺图时采用游卡的同款原图。各扩展包的 `pifu.json` 和版本索引 `wujiang/pifu/editions.json` 记录素材来源。[BWIKI 武将图鉴](https://wiki.biligame.com/sgs/武将图鉴) · [BWIKI 皮肤资料](https://wiki.biligame.com/sgs/皮肤) · [游卡武将图鉴](https://x.sanguosha.com/hero/index.html)

武将图鉴列表使用 BWIKI 的独立方形头像，按当前武将版本匹配，界限突破、神、谋、SP 等版本各自对应。676 张原始 PNG 保存在 `public/media/touxiang/`，来源与对应武将记录在 `wujiang/touxiang.json`，无需联网读取。头像文件不可用时以该版本的经典立绘局部作为占位，不影响进入详情。

华雄的普通版、界限突破版和「斩将攫石」采用 BWIKI 收录的对应立绘。配音按游卡图鉴核对皮肤与录音的对应关系，分别收录 3、5、3 条原配音，与其他武将共用素材加载和缓存机制。普通版和「斩将攫石」使用界华雄的「势斩」录音补充当前牌局的技能配音。[华雄资料](https://wiki.biligame.com/sgs/华雄) · [斩将攫石资料](https://wiki.biligame.com/sgs/斩将攫石%2A华雄) · [游卡华雄图鉴](https://x.sanguosha.com/hero/26.html)

各自的原图、配音和文字归相应权利人所有。随包文件的收录不改变原有权利归属和使用限制。
