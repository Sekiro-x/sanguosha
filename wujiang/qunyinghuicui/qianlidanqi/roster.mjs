export const heroes = {
  "杜夫人": {
    "hp": 3,
    "kingdom": "魏",
    "gender": "female",
    "series": "群英荟萃",
    "pack": "群英荟萃-千里单骑",
    "wikiPage": "杜夫人",
    "skills": {
      "qyYise": "异色：当其他角色获得你的牌后，若此牌为：红色，你可以令其回复1点体力；黑色，其下一次成为【杀】的目标并受到伤害时，伤害+1。",
      "qyShunshi": "顺世：准备阶段，或当你于回合外受到伤害后，你可以交给一名其他角色一张牌（伤害来源除外），然后直到你的回合结束，你：摸牌阶段多摸一张牌、出牌阶段使用的【杀】次数上限+1、手牌上限+1。"
    }
  },
  "胡班": {
    "hp": 4,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-千里单骑",
    "wikiPage": "胡班",
    "skills": {
      "qyChongyi": "崇义：①当一名角色于其出牌阶段内使用第一张牌时，若此牌为【杀】，你可以令其摸两张牌且其本阶段使用【杀】的次数上限+1；\n\n②一名角色的出牌阶段结束时，若其本阶段使用的最后一张牌为【杀】，你可以从弃牌堆中获得此【杀】并令该角色本回合的手牌上限+1。"
    }
  },
  "胡金定": {
    "hp": 6,
    "kingdom": "蜀",
    "gender": "female",
    "series": "群英荟萃",
    "pack": "群英荟萃-千里单骑",
    "wikiPage": "胡金定",
    "skills": {
      "qyDeshi": "德释：锁定技，当你受到【杀】造成的伤害时，若你已受伤，你防止此伤害，获得一张【杀】，然后你减1点体力上限。",
      "qyWuyuan": "武缘：出牌阶段限一次，你可以交给一名其他角色一张【杀】，然后你回复1点体力（若此【杀】为红色，该角色也回复1点体力），你摸一张牌，该角色摸一张牌（若此【杀】为属性【杀】，其改为摸两张牌）。",
      "qyHuaizi": "怀子：锁定技，你的手牌上限等于体力上限。"
    },
    "startHp": 3
  },
  "SP关羽": {
    "hp": 4,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-千里单骑",
    "wikiPage": "SP关羽",
    "skills": {
      "qyWusheng": "武圣：①你可以将一张红色牌当【杀】使用或打出；\n\n②你使用♦️【杀】无距离限制。",
      "qyDanqi": "单骑：觉醒技，准备阶段，若你的区域内的牌数大于体力值，你减1点体力上限，回复已损失体力值数点体力并摸等量张牌，然后获得技能“马术”和“怒嗔”。"
    }
  },
  "卞喜": {
    "hp": 4,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-千里单骑",
    "wikiPage": "卞喜",
    "skills": {
      "qyDunxi": "钝袭：①当你对其他角色使用伤害牌时，你可以令其中一名目标角色获得1个“钝”标记；\n\n②当有“钝”标记的角色使用基本牌或锦囊牌指定一名角色为唯一目标时，移去1个“钝”标记，将目标改为随机一名合法的角色。若更改的目标与原先相同，其失去1点体力，然后若此时为其出牌阶段，结束此阶段。"
    }
  },
  "秦宜禄": {
    "hp": 3,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-千里单骑",
    "wikiPage": "秦宜禄",
    "skills": {
      "qyPiaoping": "漂萍：锁定技，转换技，当你使用一张牌时，\n\n阳：你摸此技能本回合的发动次数张牌（至多为你的体力值）；\n\n\n阴：你弃置此技能本回合的发动次数张牌（至多为你的体力值，不足则全弃）。",
      "qyTuoxian": "托献：每局游戏限X次（X为你的“惴”标记数+1），当你因“漂萍”弃置牌时，你可以改为将这些牌交给一名其他角色并令其选择一项：1.弃置区域内的等量张牌；2.令“漂萍”本回合失效。",
      "qyZhuili": "惴栗：锁定技，当你成为其他角色使用黑色牌的目标时，若“漂萍”处于：阳状态，你获得1个“惴”标记，若“托献”的剩余发动次数大于3，此技能本回合失效；阴状态，令“漂萍”转换为阳。"
    }
  },
  "关宁": {
    "hp": 3,
    "kingdom": "蜀",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-千里单骑",
    "wikiPage": "关宁",
    "skills": {
      "qyXiuwen": "修文：当你使用一张牌时，你可以摸一张牌（每种牌名每局游戏限一次）。",
      "qyLongsong": "龙诵：出牌阶段开始时，你可以交给或获得一名其他角色一张红色牌，然后你本阶段获得该角色的一个“出牌阶段”的技能直到你发动之（若未获得其的技能则改为随机获得一个技能池中的技能）。"
    }
  }
};

export const longsongPoolSource = "https://wiki.biligame.com/sgs/关宁技能池";
export const longsongOfficialPool = [
  {
    "hero": "张星彩",
    "edition": "经典",
    "skill": "枪舞"
  },
  {
    "hero": "典韦",
    "edition": "经典",
    "skill": "强袭"
  },
  {
    "hero": "袁绍",
    "edition": "经典",
    "skill": "乱击"
  },
  {
    "hero": "界马谡",
    "edition": "界限",
    "skill": "散谣"
  },
  {
    "hero": "关银屏",
    "edition": "经典",
    "skill": "雪恨"
  },
  {
    "hero": "皇甫嵩",
    "edition": "经典",
    "skill": "奋钺"
  },
  {
    "hero": "界关羽",
    "edition": "界限",
    "skill": "义绝"
  },
  {
    "hero": "蒋干",
    "edition": "经典",
    "skill": "盗书"
  },
  {
    "hero": "界高顺",
    "edition": "界限",
    "skill": "陷阵"
  },
  {
    "hero": "太史慈",
    "edition": "经典",
    "skill": "天义"
  },
  {
    "hero": "刘谌",
    "edition": "经典",
    "skill": "战绝"
  },
  {
    "hero": "花鬘",
    "edition": "经典",
    "skill": "蛮嗣"
  },
  {
    "hero": "王允",
    "edition": "经典",
    "skill": "连计"
  },
  {
    "hero": "界张嶷",
    "edition": "界限",
    "skill": "怃戎"
  },
  {
    "hero": "丁奉",
    "edition": "经典",
    "skill": "奋迅"
  },
  {
    "hero": "庞统",
    "edition": "经典",
    "skill": "连环"
  },
  {
    "hero": "董卓",
    "edition": "经典",
    "skill": "酒池"
  },
  {
    "hero": "界孙鲁班",
    "edition": "界限",
    "skill": "谮毁"
  },
  {
    "hero": "诸葛恪",
    "edition": "经典",
    "skill": "黩武"
  },
  {
    "hero": "董承",
    "edition": "经典",
    "skill": "血诏"
  },
  {
    "hero": "黄盖",
    "edition": "经典",
    "skill": "苦肉"
  },
  {
    "hero": "徐庶",
    "edition": "经典",
    "skill": "荐言"
  },
  {
    "hero": "界李儒",
    "edition": "界限",
    "skill": "灭计"
  },
  {
    "hero": "界孙权",
    "edition": "界限",
    "skill": "制衡/孙权"
  },
  {
    "hero": "界大乔",
    "edition": "界限",
    "skill": "国色"
  },
  {
    "hero": "界顾雍",
    "edition": "界限",
    "skill": "慎行"
  },
  {
    "hero": "陈琳",
    "edition": "经典",
    "skill": "颂词"
  },
  {
    "hero": "SP庞统",
    "edition": "经典",
    "skill": "过论"
  },
  {
    "hero": "李严",
    "edition": "经典",
    "skill": "督粮"
  },
  {
    "hero": "神吕蒙",
    "edition": "经典",
    "skill": "攻心"
  },
  {
    "hero": "张济",
    "edition": "经典",
    "skill": "掠命"
  },
  {
    "hero": "伊籍",
    "edition": "经典",
    "skill": "机捷"
  },
  {
    "hero": "管辂",
    "edition": "经典",
    "skill": "卜算"
  },
  {
    "hero": "王荣",
    "edition": "经典",
    "skill": "敏思"
  },
  {
    "hero": "董白",
    "edition": "经典",
    "skill": "连诛"
  },
  {
    "hero": "界周瑜",
    "edition": "界限",
    "skill": "反间"
  },
  {
    "hero": "郭汜",
    "edition": "经典",
    "skill": "贪狈"
  },
  {
    "hero": "邹氏",
    "edition": "经典",
    "skill": "倾城"
  },
  {
    "hero": "赵嫣",
    "edition": "经典",
    "skill": "锦绘"
  },
  {
    "hero": "宗预",
    "edition": "经典",
    "skill": "承赏"
  },
  {
    "hero": "邓芝",
    "edition": "经典",
    "skill": "危盟"
  },
  {
    "hero": "张温",
    "edition": "经典",
    "skill": "颂蜀"
  },
  {
    "hero": "神甘宁",
    "edition": "经典",
    "skill": "魄袭"
  },
  {
    "hero": "界吴国太",
    "edition": "界限",
    "skill": "甘露"
  },
  {
    "hero": "界甘宁",
    "edition": "界限",
    "skill": "奇袭"
  },
  {
    "hero": "潘凤",
    "edition": "经典",
    "skill": "狂斧"
  },
  {
    "hero": "荀攸",
    "edition": "经典",
    "skill": "奇策"
  },
  {
    "hero": "界韩当",
    "edition": "界限",
    "skill": "弓骑"
  },
  {
    "hero": "界公孙渊",
    "edition": "界限",
    "skill": "怀异"
  },
  {
    "hero": "步骘",
    "edition": "经典",
    "skill": "定叛"
  },
  {
    "hero": "贺齐",
    "edition": "经典",
    "skill": "闪袭"
  },
  {
    "hero": "张虎",
    "edition": "经典",
    "skill": "摧坚"
  },
  {
    "hero": "姜维",
    "edition": "经典",
    "skill": "挑衅"
  },
  {
    "hero": "华佗",
    "edition": "经典",
    "skill": "青囊"
  },
  {
    "hero": "司马朗",
    "edition": "经典",
    "skill": "去疾"
  },
  {
    "hero": "界朱治",
    "edition": "界限",
    "skill": "安国"
  },
  {
    "hero": "刘焉",
    "edition": "经典",
    "skill": "立牧"
  },
  {
    "hero": "界孙尚香",
    "edition": "界限",
    "skill": "结姻"
  },
  {
    "hero": "界步练师",
    "edition": "界限",
    "skill": "安恤"
  },
  {
    "hero": "界陈宫",
    "edition": "界限",
    "skill": "明策"
  },
  {
    "hero": "糜竺",
    "edition": "经典",
    "skill": "资援"
  },
  {
    "hero": "貂蝉",
    "edition": "经典",
    "skill": "离间"
  },
  {
    "hero": "界曹叡",
    "edition": "界限",
    "skill": "明鉴"
  },
  {
    "hero": "界刘备",
    "edition": "界限",
    "skill": "仁德/刘备"
  },
  {
    "hero": "刘协",
    "edition": "经典",
    "skill": "密诏"
  },
  {
    "hero": "张昌蒲",
    "edition": "经典",
    "skill": "严教"
  },
  {
    "hero": "鲁肃",
    "edition": "经典",
    "skill": "缔盟"
  },
  {
    "hero": "张昭张纮",
    "edition": "经典",
    "skill": "直谏"
  },
  {
    "hero": "荀彧",
    "edition": "经典",
    "skill": "驱虎"
  },
  {
    "hero": "吕凯",
    "edition": "经典",
    "skill": "图南"
  },
  {
    "hero": "SP关羽",
    "edition": "经典",
    "skill": "怒嗔"
  },
  {
    "hero": "向朗",
    "edition": "经典",
    "skill": "勘集"
  },
  {
    "hero": "徐晃",
    "edition": "经典",
    "skill": "断粮"
  },
  {
    "hero": "卧龙诸葛",
    "edition": "经典",
    "skill": "火计"
  },
  {
    "hero": "王平",
    "edition": "经典",
    "skill": "飞军"
  },
  {
    "hero": "界陈群",
    "edition": "界限",
    "skill": "品第"
  },
  {
    "hero": "童渊",
    "edition": "经典",
    "skill": "朝凤"
  },
  {
    "hero": "陈登",
    "edition": "经典",
    "skill": "营说"
  },
  {
    "hero": "郤正",
    "edition": "经典",
    "skill": "文灿"
  },
  {
    "hero": "何晏",
    "edition": "经典",
    "skill": "清谈"
  },
  {
    "hero": "王濬",
    "edition": "经典",
    "skill": "长驱"
  },
  {
    "hero": "杜预",
    "edition": "经典",
    "skill": "谏国"
  },
  {
    "hero": "董翓",
    "edition": "经典",
    "skill": "狐魅"
  },
  {
    "hero": "段巧笑",
    "edition": "经典",
    "skill": "彩妆"
  },
  {
    "hero": "张嫙",
    "edition": "经典",
    "skill": "同礼"
  },
  {
    "hero": "陈泰",
    "edition": "经典",
    "skill": "救陷"
  },
  {
    "hero": "桓范",
    "edition": "经典",
    "skill": "谏诤"
  },
  {
    "hero": "谢灵毓",
    "edition": "经典",
    "skill": "心幽"
  },
  {
    "hero": "高翔",
    "edition": "经典",
    "skill": "驰应"
  },
  {
    "hero": "董绾",
    "edition": "经典",
    "skill": "介绫"
  },
  {
    "hero": "杨弘",
    "edition": "经典",
    "skill": "间计"
  },
  {
    "hero": "孙綝",
    "edition": "经典",
    "skill": "自固"
  },
  {
    "hero": "马伶俐",
    "edition": "经典",
    "skill": "花火"
  },
  {
    "hero": "蒯祺",
    "edition": "经典",
    "skill": "良秀"
  },
  {
    "hero": "苏飞",
    "edition": "经典",
    "skill": "数荐"
  },
  {
    "hero": "星袁绍",
    "edition": "经典",
    "skill": "纵势"
  },
  {
    "hero": "刘理",
    "edition": "经典",
    "skill": "抚黎"
  },
  {
    "hero": "星张春华",
    "edition": "经典",
    "skill": "梁燕"
  },
  {
    "hero": "公孙修",
    "edition": "经典",
    "skill": "溃阵"
  },
  {
    "hero": "李傕郭汜",
    "edition": "经典",
    "skill": "凶算"
  },
  {
    "hero": "神华佗",
    "edition": "经典",
    "skill": "滤心"
  },
  {
    "hero": "SP甄姬",
    "edition": "经典",
    "skill": "惠济"
  },
  {
    "hero": "贾充",
    "edition": "经典",
    "skill": "悖逆"
  },
  {
    "hero": "诸葛梦雪",
    "edition": "经典",
    "skill": "寄春"
  },
  {
    "hero": "郑浑",
    "edition": "经典",
    "skill": "强峙"
  },
  {
    "hero": "胡金定",
    "edition": "经典",
    "skill": "武缘"
  },
  {
    "hero": "曹媛",
    "edition": "经典",
    "skill": "妩艳"
  },
  {
    "hero": "谋关平",
    "edition": "经典",
    "skill": "武威"
  },
  {
    "hero": "星孙尚香",
    "edition": "经典",
    "skill": "骄豪"
  },
  {
    "hero": "谋典韦",
    "edition": "经典",
    "skill": "狂战"
  },
  {
    "hero": "谋沮授",
    "edition": "经典",
    "skill": "佐军"
  },
  {
    "hero": "乐祢衡",
    "edition": "经典",
    "skill": "思锐"
  },
  {
    "hero": "谋黄盖",
    "edition": "经典",
    "skill": "趋舟"
  },
  {
    "hero": "严夫人",
    "edition": "经典",
    "skill": "谗逆"
  },
  {
    "hero": "莫琼树",
    "edition": "经典",
    "skill": "宛蝉"
  },
  {
    "hero": "裴秀",
    "edition": "经典",
    "skill": "复爵"
  },
  {
    "hero": "司马孚",
    "edition": "经典",
    "skill": "备预"
  },
  {
    "hero": "宣公主",
    "edition": "经典",
    "skill": "齐眉"
  },
  {
    "hero": "威吕布",
    "edition": "经典",
    "skill": "骁武"
  },
  {
    "hero": "谋刘协",
    "edition": "经典",
    "skill": "斩绊"
  },
  {
    "hero": "谋曹洪",
    "edition": "经典",
    "skill": "险拒"
  },
  {
    "hero": "钟毓",
    "edition": "经典",
    "skill": "捷思"
  },
  {
    "hero": "威曹丕",
    "edition": "经典",
    "skill": "典论"
  },
  {
    "hero": "朱铄",
    "edition": "经典",
    "skill": "急烈"
  },
  {
    "hero": "吉邈吉穆",
    "edition": "经典",
    "skill": "诹议"
  },
  {
    "hero": "威马超",
    "edition": "经典",
    "skill": "众讨"
  },
  {
    "hero": "伍孚",
    "edition": "经典",
    "skill": "忠锷"
  },
  {
    "hero": "崔烈",
    "edition": "经典",
    "skill": "赀爵"
  },
  {
    "hero": "苏越",
    "edition": "经典",
    "skill": "夯筑"
  },
  {
    "hero": "刘懿君",
    "edition": "经典",
    "skill": "妒戮"
  },
  {
    "hero": "谋法正",
    "edition": "经典",
    "skill": "悉性"
  },
  {
    "hero": "威公孙瓒",
    "edition": "经典",
    "skill": "举袭"
  },
  {
    "hero": "侯昭宁",
    "edition": "经典",
    "skill": "和戎"
  },
  {
    "hero": "威刘备",
    "edition": "经典",
    "skill": "烈骧"
  },
  {
    "hero": "刘璿",
    "edition": "经典",
    "skill": "仁诚"
  },
  {
    "hero": "谋关羽",
    "edition": "经典",
    "skill": "倨傲"
  }
];
