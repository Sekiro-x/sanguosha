# 武将目录

选将、技能结算和图鉴共用同一份武将名册。要查看某个武将，先找到所属子包，再打开该目录的 `roster.mjs`。其中记录体力、势力、技能说明等资料。

| 系列 | 子包目录 |
| --- | --- |
| [标准](biaozhun/) | 贤君明主 `xianjunmingzhu`、灵心慧性 `lingxinhuixing`、勇冠三军 `yongguansanjun`、国色天香 `guosetianxiang`、蜀汉虎将 `shuhanhujiang` |
| [神话再临](shenhuazailin/) | 风 `feng`、火 `huo`、林 `lin`、山 `shan`、阴 `yin`、雷 `lei` |
| [一将成名](yijiangchengming/) | `2011`、`2012`、`2013`、`2014`、`2015`、`2022`、`2023`、`2025` |
| [星火燎原](xinghuoliaoyuan/) | 天府 `tianfu`、天梁 `tianliang`、天机 `tianji`、天同 `tiantong`、天相 `tianxiang`、七杀 `qisha` |
| [群英荟萃](qunyinghuicui/) | 各子包按拼音分目录，例如千里单骑 `qianlidanqi`、诸侯伐董 `zhuhoufadong`、百战虎贲 `baizhanhuben` |
| [星河璀璨](xinghecuican/) | 天枢 `tianshu`、天璇 `tianxuan`、玉衡 `yuheng`、开阳 `kaiyang`、瑶光 `yaoguang` |
| [谋定天下](moudingtianxia/) | 谋定天下及各子包，例如周郎将计 `zhoulangjiangji`、武侯定南 `wuhoudingnan` |
| [威震天下](weizhentianxia/) | 威震天下 `weizhentianxia`、君威盖世 `junweigaishi`、片羽威凤 `pianyuweifeng` |
| [限定](xianding/) | 祈福 `qifu`、高山仰止 `gaoshanyangzhi`、隐山之玉 `yinshanzhiyu`、武庙 `wumiao`、神·武 `shenwu`、冥 `ming` |

例如，界曹操的基础资料在[贤君明主名册](biaozhun/xianjunmingzhu/roster.mjs)，界版技能说明在[同包的 variants.mjs](biaozhun/xianjunmingzhu/variants.mjs)，技能结算在[标准界限突破规则](biaozhun/jiexiantupo/wei.mjs)。界法正的资料和技能结算则一起放在[一将成名 2011](yijiangchengming/2011/)。

每个子包的 `pifu.json` 按武将收录皮肤和对应配音。每款皮肤有稳定的编号、画作来源，以及按技能名标注的台词和录音地址。界曹操的皮肤见[贤君明主皮肤资料](biaozhun/xianjunmingzhu/pifu.json)。[素材使用说明](../licenses/portraits.md)

汇总所有武将及其界版覆盖的是 [roster.mjs](roster.mjs)。牌局通过 [index.mjs](index.mjs) 查询武将、发动技能，[packs.mjs](packs.mjs) 定义跨包技能的结算顺序，[guide.mjs](guide.mjs) 将同一份资料展示在图鉴中。

新增子包由 [extensions.mjs](extensions.mjs) 同时加载名册与规则。每包必须提供 `roster.mjs` 和 `rules.mjs`，只有正式且已完成规则实现的武将放入 `heroes`。测试将与限时活动专属将不进入可选名册。
