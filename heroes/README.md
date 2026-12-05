# 武将目录

选将、技能结算和图鉴共用同一份武将名册。要查看某个武将，先找到所属子包，再打开该目录的 `roster.mjs`。其中记录体力、势力、技能说明等资料。

| 系列 | 子包目录 |
| --- | --- |
| [标准](standard/) | 贤君明主 `rulers`、灵心慧性 `strategists`、勇冠三军 `warriors`、国色天香 `heroines`、蜀汉虎将 `shu-tigers` |
| [神话再临](myth/) | 风 `wind`、火 `fire`、林 `forest`、山 `mountain`、阴 `yin`、雷 `thunder` |
| [一将成名](annual/) | `2011`、`2012`、`2013`、`2014`、`2015` |
| [星火燎原](stars/) | 天府 `tianfu`、天梁 `tianliang`、天机 `tianji`、天同 `tiantong`、天相 `tianxiang`、七杀 `qisha` |

例如，界曹操的基础资料在[贤君明主名册](standard/rulers/roster.mjs)，界版技能说明在[同包的 variants.mjs](standard/rulers/variants.mjs)，技能结算在[标准界限突破规则](standard/breakthrough/wei.mjs)。界法正的资料和技能结算则一起放在[一将成名 2011](annual/2011/)。

汇总所有武将及其界版覆盖的是 [roster.mjs](roster.mjs)。牌局通过 [index.mjs](index.mjs) 查询武将、发动技能，[packs.mjs](packs.mjs) 定义跨包技能的结算顺序，[guide.mjs](guide.mjs) 将同一份资料展示在图鉴中。
