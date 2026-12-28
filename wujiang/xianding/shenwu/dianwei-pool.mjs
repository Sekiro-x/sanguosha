// Exact published pool; runtime candidates require the corresponding opened local hero.
export const dianweiPool = [
  {
    "name": "关羽",
    "hero": "关羽",
    "hp": 4,
    "skills": {
      "武圣": {
        "text": "你可以将一张红色牌当【杀】使用或打出。",
        "edition": "classic",
        "classicId": "swClassicWusheng"
      },
      "义绝": {
        "text": "出牌阶段限一次，你可以弃置一张牌，令一名其他角色展示一张手牌。若此牌为红色，你获得此牌且你可以令其回复1点体力；若此牌为黑色，本回合：其所有非锁定技失效且不能使用或打出手牌、你使用♥️【杀】对其造成的伤害+1。",
        "edition": "jie-new"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%85%B3%E7%BE%BD#界限突破版本"
  },
  {
    "name": "诸葛亮",
    "hero": "诸葛亮",
    "hp": 3,
    "skills": {
      "空城": {
        "text": "锁定技，若你没有手牌，你不能成为【杀】或【决斗】的目标。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%AF%B8%E8%91%9B%E4%BA%AE#界限突破版本"
  },
  {
    "name": "界马超",
    "hero": "马超",
    "hp": 4,
    "skills": {
      "铁骑": {
        "text": "当你使用【杀】指定一名角色为目标后，你可以令其本回合所有非锁定技失效，然后你进行一次判定，除非该角色弃置一张与判定结果花色相同的牌，否则其不能使用【闪】响应此【杀】。",
        "edition": "jie"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%A9%AC%E8%B6%85#界限突破版本"
  },
  {
    "name": "吕蒙",
    "hero": "吕蒙",
    "hp": 4,
    "skills": {
      "克己": {
        "text": "若你未于本回合的出牌阶段内使用或打出过【杀】，你可以跳过弃牌阶段。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%90%95%E8%92%99#界限突破版本"
  },
  {
    "name": "黄盖",
    "hero": "黄盖",
    "hp": 4,
    "skills": {
      "诈降": {
        "text": "锁定技，当你失去1点体力后，你摸三张牌，然后若此时是你的出牌阶段，你本阶段：使用红色【杀】无距离限制且不能被【闪】响应、使用【杀】的次数上限+1。",
        "edition": "jie-new"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%BB%84%E7%9B%96#界限突破版本"
  },
  {
    "name": "大乔",
    "hero": "大乔",
    "hp": 3,
    "skills": {
      "流离": {
        "text": "当你成为其他角色使用【杀】的目标时，你可以弃置一张牌，将此【杀】转移给你攻击范围内的另一名其他角色。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%A4%A7%E4%B9%94#界限突破版本"
  },
  {
    "name": "许褚",
    "hero": "许褚",
    "hp": 4,
    "skills": {
      "裸衣": {
        "text": "摸牌阶段，你可以少摸一张牌，然后本回合你为伤害来源的【杀】或【决斗】造成的伤害+1。",
        "edition": "classic",
        "classicId": "swClassicLuoyi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%AE%B8%E8%A4%9A#界限突破版本"
  },
  {
    "name": "吕布",
    "hero": "吕布",
    "hp": 4,
    "skills": {
      "无双": {
        "text": "锁定技，①当你使用【杀】指定一名角色为目标后，其需使用两张【闪】才能抵消；\n\n②当你使用【决斗】指定其他角色为目标后，或成为其他角色使用【决斗】的目标后，其每次响应需打出两张【杀】。",
        "edition": "classic"
      },
      "利驭": {
        "text": "当你使用【杀】对其他角色造成伤害后，你可以获得其区域里的一张牌，若你获得的牌不为装备牌，则其摸一张牌，否则视为你对其指定的另一名其他角色使用一张【决斗】。",
        "edition": "jie-new"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%90%95%E5%B8%83#界限突破版本"
  },
  {
    "name": "华雄",
    "hero": "华雄",
    "hp": 6,
    "skills": {
      "耀武": {
        "text": "锁定技，当你受到红色【杀】造成的伤害时，伤害来源回复1点体力或摸一张牌。",
        "edition": "classic",
        "classicId": "swClassicYaowu"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%8D%8E%E9%9B%84#界限突破版本"
  },
  {
    "name": "黄忠",
    "hero": "黄忠",
    "hp": 4,
    "skills": {
      "烈弓": {
        "text": "①你对你计算与其距离不大于【杀】的点数的其他角色使用此【杀】无距离限制；\n\n②当你使用【杀】指定一名角色为目标后，你可以执行符合条件的项：1.若你的手牌数不小于其，其不能使用【闪】响应此【杀】；2.若你的体力值不大于其，此【杀】对其造成的伤害+1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%BB%84%E5%BF%A0#经典版本"
  },
  {
    "name": "夏侯渊",
    "hero": "夏侯渊",
    "hp": 4,
    "skills": {
      "神速": {
        "text": "你可以：1.跳过判定阶段和摸牌阶段；2.跳过出牌阶段并弃置一张装备牌；3.跳过弃牌阶段并翻面。当你执行一项后，视为你使用一张无距离限制的【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%A4%8F%E4%BE%AF%E6%B8%8A#经典版本"
  },
  {
    "name": "太史慈",
    "hero": "太史慈",
    "hp": 4,
    "skills": {
      "天义": {
        "text": "出牌阶段限一次，你可以与一名角色拼点，然后你本阶段根据拼点结果获得对应效果：若你赢，则你使用【杀】的次数上限+1、使用【杀】无距离限制、使用【杀】的目标数上限+1，否则你不能使用【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%A4%AA%E5%8F%B2%E6%85%88#经典版本"
  },
  {
    "name": "庞德",
    "hero": "庞德",
    "hp": 4,
    "skills": {
      "鞬出": {
        "text": "当你使用【杀】指定其他角色为目标后，你可以弃置该角色的一张牌，若此牌为装备牌，则其不能使用【闪】响应此【杀】，否则其获得此【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BA%9E%E5%BE%B7#经典版本"
  },
  {
    "name": "董卓",
    "hero": "董卓",
    "hp": 8,
    "skills": {
      "肉林": {
        "text": "锁定技，当你使用【杀】指定女性角色为目标后/成为女性角色使用【杀】的目标后，该角色/你需连续使用两张【闪】才能抵消。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%91%A3%E5%8D%93#经典版本"
  },
  {
    "name": "祝融",
    "hero": "祝融",
    "hp": 4,
    "skills": {
      "烈刃": {
        "text": "当你使用【杀】对目标角色造成伤害后，你可以与其拼点，若你赢，你获得该角色的一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A5%9D%E8%9E%8D#经典版本"
  },
  {
    "name": "姜维",
    "hero": "姜维",
    "hp": 4,
    "skills": {
      "挑衅": {
        "text": "出牌阶段限一次，你可以选择一名攻击范围内含你的其他角色，除非其对你使用一张【杀】，否则你弃置其一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%A7%9C%E7%BB%B4#经典版本"
  },
  {
    "name": "刘禅",
    "hero": "刘禅",
    "hp": 3,
    "skills": {
      "享乐": {
        "text": "锁定技，当你成为一名角色使用【杀】的目标后，该角色选择一项：1.弃置一张基本牌；2.令此【杀】对你无效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E7%A6%85#经典版本"
  },
  {
    "name": "孙策",
    "hero": "孙策",
    "hp": 4,
    "skills": {
      "激昂": {
        "text": "当你使用【决斗】或红色【杀】指定目标后，或成为【决斗】或红色【杀】的目标后，你可以摸一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%AD%99%E7%AD%96#经典版本"
  },
  {
    "name": "蔡文姬",
    "hero": "蔡文姬",
    "hp": 3,
    "skills": {
      "悲歌": {
        "text": "当一名角色受到【杀】造成的伤害后，你可以弃置一张牌，令其进行一次判定，若判定结果为：♥️，其回复1点体力；♦️，其摸两张牌；♣️，伤害来源弃置两张牌；♠️，伤害来源翻面。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%94%A1%E6%96%87%E5%A7%AC#经典版本"
  },
  {
    "name": "诸葛瞻",
    "hero": "诸葛瞻",
    "hp": 3,
    "skills": {
      "父荫": {
        "text": "锁定技，当你每回合第一次成为【杀】或【决斗】的目标后，若你的手牌数不大于使用者，此牌对你无效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%AF%B8%E8%91%9B%E7%9E%BB#经典版本"
  },
  {
    "name": "陆抗",
    "hero": "陆抗",
    "hp": 4,
    "skills": {
      "决堰": {
        "text": "出牌阶段限一次，你可以废除你装备区里的一种装备栏。若你以此法废除的为：武器栏，本阶段你使用【杀】的次数上限+3；防具栏，你摸三张牌且本回合手牌上限+3；坐骑栏，你本回合使用牌无距离限制；宝物栏，你获得技能“集智”直到回合结束。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%99%86%E6%8A%97#经典版本"
  },
  {
    "name": "神关羽",
    "hero": "神关羽",
    "hp": 5,
    "skills": {
      "武神": {
        "text": "锁定技，①你的♥️手牌均视为【杀】；\n\n②你使用♥️【杀】无距离与次数限制，然后此【杀】造成伤害后，你摸一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A5%9E%E5%85%B3%E7%BE%BD#经典版本"
  },
  {
    "name": "神赵云",
    "hero": "神赵云",
    "hp": 2,
    "skills": {
      "龙魂": {
        "text": "你可以将一至两张花色相同的牌当一张对应牌使用或打出：♥️当【桃】；♦️当火【杀】；♣️当【闪】；♠️当【无懈可击】。若你以此法转化了两张：红色牌，此牌使用时回复值或伤害值+1；黑色牌，你弃置当前回合角色的一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A5%9E%E8%B5%B5%E4%BA%91#经典版本"
  },
  {
    "name": "神甘宁",
    "hero": "神甘宁",
    "hp": 6,
    "skills": {
      "劫营": {
        "text": "①回合开始时，若没有拥有“营”标记的角色，你获得“营”标记；\n\n②结束阶段，你可以将“营”标记交给一名其他角色；\n\n③有“营”标记的其他角色的回合结束时，移去其“营”标记，你获得其所有手牌。\n\n\n拥有“营”的角色：摸牌阶段多摸一张牌、出牌阶段使用【杀】的次数上限+1、手牌上限+1",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A5%9E%E7%94%98%E5%AE%81#经典版本"
  },
  {
    "name": "界法正",
    "hero": "法正",
    "hp": 3,
    "skills": {
      "眩惑": {
        "text": "摸牌阶段结束时，你可以将两张手牌交给一名其他角色，并选择另一名其他角色，然后令该角色选择一项：1.视为对你选择的角色使用一张任意类型的【杀】或【决斗】；2.将所有手牌交给你。",
        "edition": "jie"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%B3%95%E6%AD%A3#界限突破版本"
  },
  {
    "name": "徐庶",
    "hero": "徐庶",
    "hp": 4,
    "skills": {
      "诛害": {
        "text": "其他角色的结束阶段，若该角色本回合造成过伤害，你可以对其使用一张【杀】。",
        "edition": "classic",
        "classicId": "swClassicZhuhai"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BE%90%E5%BA%B6#界限突破版本"
  },
  {
    "name": "徐盛",
    "hero": "徐盛",
    "hp": 4,
    "skills": {
      "破军": {
        "text": "出牌阶段，当你使用【杀】指定一名角色为目标后，你可以将该角色的至多X张牌（X为该角色的体力值）置于其武将牌上，然后当前回合结束时，其获得武将牌上的牌。",
        "edition": "classic",
        "classicId": "swClassicPojun"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BE%90%E7%9B%9B#界限突破版本"
  },
  {
    "name": "曹植",
    "hero": "曹植",
    "hp": 3,
    "skills": {
      "酒诗": {
        "text": "①当你需要使用【酒】时，若你的武将牌正面朝上，你可以翻面，视为使用一张【酒】；\n\n②当你受到伤害后，若此时与你受到此伤害时你的武将牌均背面朝上，你可以翻面。",
        "edition": "classic",
        "classicId": "swClassicJiushi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E6%A4%8D#界限突破版本"
  },
  {
    "name": "陈宫",
    "hero": "陈宫",
    "hp": 3,
    "skills": {
      "明策": {
        "text": "出牌阶段限一次，你可以交给一名其他角色一张装备牌或【杀】，并选择其攻击范围内的另一名角色（若无则不选择），令其选择一项：1.视为对你选择的角色使用一张【杀】；2.摸一张牌。",
        "edition": "classic",
        "classicId": "swClassicMingce"
      },
      "智迟": {
        "text": "锁定技，当你于回合外受到伤害后，本回合【杀】和普通锦囊牌对你无效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%99%88%E5%AE%AB#界限突破版本"
  },
  {
    "name": "高顺",
    "hero": "高顺",
    "hp": 4,
    "skills": {
      "陷阵": {
        "text": "出牌阶段限一次，你可以与一名角色拼点，然后你本阶段根据拼点结果获得对应效果：若你赢，则你无视该角色的防具且对其使用牌无距离和次数限制，否则你不能使用【杀】。",
        "edition": "classic",
        "classicId": "swClassicXianzhen"
      },
      "禁酒": {
        "text": "锁定技，你的【酒】均视为【杀】。",
        "edition": "classic",
        "classicId": "swClassicJinjiu"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%AB%98%E9%A1%BA#界限突破版本"
  },
  {
    "name": "关兴张苞",
    "hero": "关兴张苞",
    "hp": 4,
    "skills": {
      "父魂": {
        "text": "当你需要使用或打出【杀】时，你可以将两张手牌当一张【杀】使用或打出。当你于出牌阶段内以此法使用【杀】造成伤害后，你本回合拥有技能“武圣”和“咆哮”。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%85%B3%E5%85%B4%E5%BC%A0%E8%8B%9E#界限突破版本"
  },
  {
    "name": "廖化",
    "hero": "廖化",
    "hp": 4,
    "skills": {
      "当先": {
        "text": "锁定技，回合开始时，你执行一个额外的出牌阶段。",
        "edition": "classic",
        "classicId": "swClassicDangxian"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BB%96%E5%8C%96#界限突破版本"
  },
  {
    "name": "程普",
    "hero": "程普",
    "hp": 4,
    "skills": {
      "疠火": {
        "text": "①当你使用火【杀】时，你可以多选择一个目标；\n\n②当你使用普通【杀】时，你可以将此【杀】改为火【杀】，然后此【杀】结算结束后，若此【杀】造成过伤害，你失去1点体力。",
        "edition": "classic",
        "classicId": "swClassicLihuo"
      },
      "醇醪": {
        "text": "结束阶段，若你的武将牌上没有“醇”，你可以将任意张【杀】置于你的武将牌上，称为“醇”（当一名角色处于濒死状态时，你可以移去一张“醇”，令该角色视为使用一张【酒】）。",
        "edition": "classic",
        "classicId": "swClassicChunlao"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A8%8B%E6%99%AE#界限突破版本"
  },
  {
    "name": "韩当",
    "hero": "韩当",
    "hp": 4,
    "skills": {
      "弓骑": {
        "text": "出牌阶段限一次，你可以弃置一张牌，令你本阶段攻击范围无限，然后若此牌为装备牌，你可以弃置一名其他角色的一张牌。",
        "edition": "classic",
        "classicId": "swClassicGongqi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%9F%A9%E5%BD%93#界限突破版本"
  },
  {
    "name": "王异",
    "hero": "王异",
    "hp": 3,
    "skills": {
      "贞烈": {
        "text": "当你成为其他角色使用【杀】或普通锦囊牌的目标后，你可以失去1点体力，令此牌对你无效，然后你弃置其一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%8E%8B%E5%BC%82#界限突破版本"
  },
  {
    "name": "曹彰",
    "hero": "曹彰",
    "hp": 4,
    "skills": {
      "将驰": {
        "text": "摸牌阶段，你可以选择一项：1.多摸一张牌，然后本回合不能使用或打出【杀】；2.少摸一张牌，然后本回合的出牌阶段使用【杀】无距离限制且使用【杀】的次数上限+1。",
        "edition": "classic",
        "classicId": "swClassicJiangchi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E5%BD%B0#界限突破版本"
  },
  {
    "name": "关平",
    "hero": "关平",
    "hp": 4,
    "skills": {
      "龙吟": {
        "text": "当一名角色于其出牌阶段内使用【杀】时，你可以弃置一张牌，令此【杀】不计入次数，然后若此【杀】为红色，你摸一张牌。",
        "edition": "classic",
        "classicId": "swClassicLongyin"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%85%B3%E5%B9%B3#界限突破版本"
  },
  {
    "name": "刘封",
    "hero": "刘封",
    "hp": 4,
    "skills": {
      "陷嗣": {
        "text": "准备阶段，你可以将至多两名角色的各一张牌置于你的武将牌上，称为“逆”（当一名角色需要对你使用【杀】时，其可以移去两张“逆”，视为对你使用一张【杀】）。",
        "edition": "classic",
        "classicId": "swClassicXiansi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E5%B0%81#界限突破版本"
  },
  {
    "name": "潘璋马忠",
    "hero": "潘璋马忠",
    "hp": 4,
    "skills": {
      "夺刀": {
        "text": "当你受到【杀】造成的伤害后，你可以弃置一张牌，获得伤害来源装备区里的武器牌。",
        "edition": "classic",
        "classicId": "swClassicDuodao"
      },
      "暗箭": {
        "text": "锁定技，当你使用【杀】对目标角色造成伤害时，若你不在其攻击范围内，此伤害+1。",
        "edition": "classic",
        "classicId": "swClassicAnjian"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%BD%98%E7%92%8B%E9%A9%AC%E5%BF%A0#界限突破版本"
  },
  {
    "name": "伏皇后",
    "hero": "伏皇后",
    "hp": 3,
    "skills": {
      "惴恐": {
        "text": "其他角色的回合开始时，若你已受伤，你可以与其拼点。若你赢，则其本回合使用牌只能指定自己为目标，否则其本回合计算与你的距离视为1。",
        "edition": "classic",
        "classicId": "swClassicZhuikong"
      },
      "求援": {
        "text": "当你成为其他角色使用【杀】的目标时，你可以选择另一名其他角色，除非其交给你一张【闪】，否则其也成为此【杀】的目标。",
        "edition": "classic",
        "classicId": "swClassicQiuyuan"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%BC%8F%E7%9A%87%E5%90%8E#界限突破版本"
  },
  {
    "name": "曹真",
    "hero": "曹真",
    "hp": 4,
    "skills": {
      "司敌": {
        "text": "其他角色的出牌阶段开始时，你可以选择一张非基本牌（须与你装备区里已有的牌颜色相同），你弃置此牌，令该角色本阶段不能使用或打出与此牌颜色相同的牌，然后此阶段结束时，若其本阶段未使用过【杀】，你视为对其使用一张【杀】。",
        "edition": "classic",
        "classicId": "swClassicSidi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E7%9C%9F#界限突破版本"
  },
  {
    "name": "韩浩史涣",
    "hero": "韩浩史涣",
    "hp": 4,
    "skills": {
      "勇略": {
        "text": "其他角色的判定阶段开始时，若其在你的攻击范围内，你可以弃置其判定区内的一张牌，你视为对其使用一张【杀】。若此【杀】未造成伤害，你摸一张牌。",
        "edition": "classic",
        "classicId": "swClassicYonglue"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%9F%A9%E6%B5%A9%E5%8F%B2%E6%B6%A3#界限突破版本"
  },
  {
    "name": "吴懿",
    "hero": "吴懿",
    "hp": 4,
    "skills": {
      "奔袭": {
        "text": "锁定技，①当你于回合内使用牌时，本回合你计算与其他角色的距离-1；\n\n②你的回合内，若你计算与所有其他角色的距离均为1，你无视其他角色的防具且使用【杀】时可以多选择一个目标。",
        "edition": "classic",
        "classicId": "swClassicBenxi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%90%B4%E6%87%BF#界限突破版本"
  },
  {
    "name": "周仓",
    "hero": "周仓",
    "hp": 4,
    "skills": {
      "忠勇": {
        "text": "当你对其他角色使用【杀】结算结束后，你可以将此【杀】或目标角色使用的【闪】交给另一名其他角色，然后若你交给其的牌为红色，其可以对你攻击范围内的一名角色使用一张【杀】。",
        "edition": "classic",
        "classicId": "swClassicZhongyong"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%91%A8%E4%BB%93#界限突破版本"
  },
  {
    "name": "界孙鲁班",
    "hero": "孙鲁班",
    "hp": 3,
    "skills": {
      "谮毁": {
        "text": "当你使用【杀】或普通锦囊牌指定一名角色为唯一目标时，你可以令另一名能成为此牌目标的其他角色选择一项：1.交给你一张牌，然后代替你成为此牌的使用者；2.也成为此牌的目标，然后此技能本回合失效。",
        "edition": "jie"
      },
      "骄矜": {
        "text": "当你成为其他角色使用【杀】或普通锦囊牌的目标后，你可以弃置一张装备牌，令此牌对你无效，且你于此牌结算结束后获得此牌。然后若该角色为女性，本回合此技能失效。",
        "edition": "jie"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%AD%99%E9%B2%81%E7%8F%AD#界限突破版本"
  },
  {
    "name": "曹叡",
    "hero": "曹叡",
    "hp": 3,
    "skills": {
      "明鉴": {
        "text": "出牌阶段限一次，你可以将所有手牌交给一名其他角色，该角色于其下个回合内：手牌上限+1、出牌阶段内使用【杀】的次数上限+1。",
        "edition": "classic",
        "classicId": "swClassicMingjian"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E5%8F%A1#界限突破版本"
  },
  {
    "name": "界曹休",
    "hero": "曹休",
    "hp": 4,
    "skills": {
      "倾袭": {
        "text": "当你使用【杀】或【决斗】指定一名角色为目标后，你可以令其选择一项：1.弃置等同于你攻击范围内的角色数张手牌（若你武器区里有武器牌，则至多为4，否则至多为2），然后弃置你装备区里的武器牌；2.令此牌对其造成的伤害+1且其进行一次判定，若结果为红色，该角色不能响应此牌。",
        "edition": "jie"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E4%BC%91#界限突破版本"
  },
  {
    "name": "夏侯氏",
    "hero": "夏侯氏",
    "hp": 3,
    "skills": {
      "燕语": {
        "text": "①出牌阶段，你可以重铸一张【杀】；\n\n②出牌阶段结束时，若你本阶段以此法重铸过至少两张【杀】，你可以令一名男性角色摸两张牌。",
        "edition": "classic",
        "classicId": "swClassicYanyu"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%A4%8F%E4%BE%AF%E6%B0%8F#界限突破版本"
  },
  {
    "name": "张嶷",
    "hero": "张嶷",
    "hp": 4,
    "skills": {
      "怃戎": {
        "text": "出牌阶段限一次，你可以与一名其他角色同时展示一张手牌，若你与其展示的牌为【杀】与非【闪】/非【杀】与【闪】，你弃置你展示的牌，对其造成1点伤害/获得其一张牌。",
        "edition": "classic",
        "classicId": "swClassicWurong"
      },
      "矢志": {
        "text": "锁定技，若你的体力值为1，你的【闪】视为【杀】。",
        "edition": "classic",
        "classicId": "swClassicShizhi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BC%A0%E5%B6%B7#界限突破版本"
  },
  {
    "name": "陆凯",
    "hero": "陆凯",
    "hp": 4,
    "skills": {
      "忠壮": {
        "text": "锁定技，当你使用【杀】造成伤害时，若你的攻击范围：大于3，此伤害+1；小于3，将此次伤害的伤害值改为1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%99%86%E5%87%AF#经典版本"
  },
  {
    "name": "轲比能",
    "hero": "轲比能",
    "hp": 4,
    "skills": {
      "寇旌": {
        "text": "出牌阶段开始时，你可以选择任意张手牌，这些牌本回合视为无次数限制的【杀】。若如此做，当其他角色受到这些【杀】造成的伤害后，你展示这些牌，然后其可以用所有手牌交换这些牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%BD%B2%E6%AF%94%E8%83%BD#经典版本"
  },
  {
    "name": "诸葛尚",
    "hero": "诸葛尚",
    "hp": 3,
    "skills": {
      "三顾": {
        "text": "结束阶段，你可以在【杀】或普通锦囊牌中依次记录至多三张不同的牌名（【借刀杀人】和【无懈可击】除外），然后选择一名其他角色（若记录的牌均为你本回合使用过的牌，防止其使用以此法转化的牌对你造成的伤害）。其下个出牌阶段内的手牌均视为当前记录中最先记录的牌名，其每使用一张牌时便移除该记录，此阶段结束时你移除所有记录。",
        "edition": "classic"
      },
      "轶祖": {
        "text": "锁定技，每回合限一次，当你成为【杀】或【决斗】的目标后，若你的体力值不大于使用者，你回复1点体力。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%AF%B8%E8%91%9B%E5%B0%9A#经典版本"
  },
  {
    "name": "张星彩",
    "hero": "张星彩",
    "hp": 3,
    "skills": {
      "枪舞": {
        "text": "出牌阶段限一次，你可以进行一次判定，然后本回合你使用点数小于/大于判定结果的【杀】无距离/次数限制。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BC%A0%E6%98%9F%E5%BD%A9#经典版本"
  },
  {
    "name": "曹昂",
    "hero": "曹昂",
    "hp": 4,
    "skills": {
      "慷忾": {
        "text": "当一名角色成为【杀】的目标后，若你与其距离1以内，你可以摸一张牌，然后交给其一张牌并展示之。若此牌为装备牌，该角色可以使用此牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E6%98%82#经典版本"
  },
  {
    "name": "刘协",
    "hero": "刘协",
    "hp": 3,
    "skills": {
      "天命": {
        "text": "当你成为【杀】的目标后，你可以：弃置两张牌（不足则全弃）并摸两张牌。然后全场体力值唯一最多的其他角色也可以如此做。",
        "edition": "classic"
      },
      "密诏": {
        "text": "出牌阶段限一次，你可以将所有手牌交给一名其他角色，令其与你选择的另一名其他角色拼点。赢的角色视为对没赢的角色使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E5%8D%8F#经典版本"
  },
  {
    "name": "曹节",
    "hero": "曹节",
    "hp": 3,
    "skills": {
      "守玺": {
        "text": "当你成为其他角色使用【杀】的目标后，你可以声明一种非装备牌的牌名（每种牌名限一次），令该角色选择一项：1.弃置一张你声明的牌，获得你的一张牌；2.令此【杀】对你无效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E8%8A%82#经典版本"
  },
  {
    "name": "杜畿",
    "hero": "杜畿",
    "hp": 3,
    "skills": {
      "应势": {
        "text": "出牌阶段开始时，若没有有“酬”的角色，你可以将你的所有♥️牌置于一名其他角色的武将牌上，称为“酬”：1.当有“酬”的角色死亡时，你获得所有“酬”；2.当一名角色使用【杀】对有“酬”的角色造成伤害后，其可以获得一张“酬”。",
        "edition": "classic",
        "classicId": "swClassicYingshi"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9D%9C%E7%95%BF#界限突破版本"
  },
  {
    "name": "秦宓",
    "hero": "秦宓",
    "hp": 3,
    "skills": {
      "谏征": {
        "text": "当其他角色使用【杀】指定目标时，若你在其攻击范围内且你不是目标，你可以将一张手牌置于牌堆顶，取消所有目标，然后若此【杀】不为黑色，你成为目标。",
        "edition": "classic"
      },
      "专对": {
        "text": "当你使用【杀】指定其他角色为目标后/成为其他角色使用【杀】的目标后，你可以与其拼点，若你赢，其不能使用【闪】响应此【杀】/此【杀】对你无效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A7%A6%E5%AE%93#经典版本"
  },
  {
    "name": "SP庞德",
    "hero": "SP庞德",
    "hp": 4,
    "skills": {
      "决死": {
        "text": "出牌阶段，你可以弃置一张【杀】，令一名你攻击范围内的其他角色弃置一张牌。若其弃置的不是【杀】且你的体力值不大于该角色，视为你对其使用一张【决斗】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/SP%E5%BA%9E%E5%BE%B7#经典版本"
  },
  {
    "name": "SP黄月英",
    "hero": "SP黄月英",
    "hp": 3,
    "skills": {
      "玲珑": {
        "text": "锁定技，若你的装备区里没有：防具牌，你视为装备着【八卦阵】；坐骑牌，你的手牌上限+1；宝物牌，你拥有技能“奇才”。",
        "edition": "classic",
        "classicId": "swClassicLinglong"
      }
    },
    "source": "https://wiki.biligame.com/sgs/SP%E9%BB%84%E6%9C%88%E8%8B%B1#界限突破版本"
  },
  {
    "name": "界SP太史慈",
    "hero": "SP太史慈",
    "hp": 4,
    "skills": {
      "击虚": {
        "text": "出牌阶段限一次，你可以令至多体力值数名其他角色各自猜测你的手牌中是否有【杀】，然后公布选择和猜测结果。若你的手牌中：有【杀】，你本阶段使用【杀】的次数上限+X、可以额外选择所有猜错的角色为目标；没有【杀】，你弃置所有猜错的角色的各一张牌。若如此做，你摸X张牌（X为猜错的角色数）。",
        "edition": "jie"
      }
    },
    "source": "https://wiki.biligame.com/sgs/SP%E5%A4%AA%E5%8F%B2%E6%85%88#界限突破版本"
  },
  {
    "name": "马忠",
    "hero": "马忠",
    "hp": 4,
    "skills": {
      "抚蛮": {
        "text": "出牌阶段每名角色限一次，你可以将一张【杀】交给一名其他角色，然后其于其下个回合结束前使用此【杀】时，你摸一张牌。",
        "edition": "classic",
        "classicId": "swClassicFuman"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%A9%AC%E5%BF%A0#界限突破版本"
  },
  {
    "name": "周鲂",
    "hero": "周鲂",
    "hp": 3,
    "skills": {
      "诱敌": {
        "text": "结束阶段，你可以令一名其他角色弃置你的一张手牌，若此牌不为：【杀】，你获得其一张牌；黑色牌，你摸一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%91%A8%E9%B2%82#经典版本"
  },
  {
    "name": "文聘",
    "hero": "文聘",
    "hp": 4,
    "skills": {
      "镇卫": {
        "text": "当一名体力值小于你的其他角色成为另一名其他角色使用【杀】或黑色锦囊牌的唯一目标时，你可以弃置一张牌并选择一项：1.摸一张牌，将此牌转移给你；2.令此牌无效，然后使用者于当前回合结束时重新获得之。",
        "edition": "classic",
        "classicId": "swClassicZhenwei"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%96%87%E8%81%98#界限突破版本"
  },
  {
    "name": "吕岱",
    "hero": "吕岱",
    "hp": 4,
    "skills": {
      "勤国": {
        "text": "①当你于回合内使用装备牌结算结束后，你可以视为使用一张无次数限制的【杀】；\n\n②当你的装备区里的牌数变化后，若变化后的数量等于你的体力值，你回复1点体力。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%90%95%E5%B2%B1#经典版本"
  },
  {
    "name": "刘繇",
    "hero": "刘繇",
    "hp": 4,
    "skills": {
      "戡难": {
        "text": "出牌阶段限X次（X为你的体力值），你可以与一名本阶段未选择过的角色拼点，赢的角色使用的下一张【杀】造成的伤害+1。若赢的角色是你，本阶段此技能失效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E7%B9%87#经典版本"
  },
  {
    "name": "马云騄",
    "hero": "马云騄",
    "hp": 4,
    "skills": {
      "凤魄": {
        "text": "当你于回合内使用第一张【杀】或第一张【决斗】指定一名角色为唯一目标后，你可以选择一项：1.摸X张牌且此牌造成的伤害+1；2.摸一张牌且此牌造成的伤害+X（X为其♦️牌数）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%A9%AC%E4%BA%91%E9%A8%84#经典版本"
  },
  {
    "name": "祖茂",
    "hero": "祖茂",
    "hp": 4,
    "skills": {
      "引兵": {
        "text": "结束阶段，你可以将任意张非基本牌置于你的武将牌上（当你受到【杀】或【决斗】造成的伤害后，你移去一张“引兵”牌）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A5%96%E8%8C%82#经典版本"
  },
  {
    "name": "徐氏",
    "hero": "徐氏",
    "hp": 3,
    "skills": {
      "伏诛": {
        "text": "一名男性角色的结束阶段，若牌堆剩余牌数不大于你体力值的十倍，你可以对其依次使用牌堆中所有的【杀】（至多为游戏人数），然后洗牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BE%90%E6%B0%8F#经典版本"
  },
  {
    "name": "蹋顿",
    "hero": "蹋顿",
    "hp": 4,
    "skills": {
      "乱战": {
        "text": "当你造成伤害后，你获得1个“乱战”标记：1.当你使用【杀】或黑色普通锦囊牌时，你可以额外选择X名角色为目标（X为“乱战”标记数）；2.当你使用【杀】或黑色普通锦囊牌指定目标后，若此牌的目标角色数小于X，你移去所有“乱战”标记。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B9%8B%E9%A1%BF#经典版本"
  },
  {
    "name": "赵襄",
    "hero": "赵襄",
    "hp": 4,
    "skills": {
      "芳魂": {
        "text": "①当你使用【杀】指定目标后，或成为【杀】的目标后，你获得1个“梅影”标记；\n\n②当你需要使用或打出【杀】或【闪】时，你可以移去1个“梅影”标记，发动一次“龙胆”，然后你摸一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B5%B5%E8%A5%84#经典版本"
  },
  {
    "name": "鲍三娘",
    "hero": "鲍三娘",
    "hp": 4,
    "skills": {
      "舞槊": {
        "text": "当你使用【杀】指定目标后，或成为【杀】的目标后，你可以令使用者的攻击范围本回合+1或-1。若其攻击范围：小于1，你回复1点体力且此技能本回合失效；等于1，你摸两张牌；等于2，你从牌堆中随机获得一张【杀】（不计入手牌上限且使用时无次数限制）；等于3，你可以移动场上的一张牌；大于3，你对一名角色造成1点火焰伤害且此技能本回合失效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%B2%8D%E4%B8%89%E5%A8%98#经典版本"
  },
  {
    "name": "徐荣",
    "hero": "徐荣",
    "hp": 4,
    "skills": {
      "凶镬": {
        "text": "①游戏开始时，你获得3个“暴戾”标记（你至多拥有3个“暴戾”标记）；\n\n②出牌阶段，你可以交给一名没有“暴戾”标记的其他角色1个“暴戾”标记（你对有此标记的其他角色造成的伤害+1）；\n\n\n③有“暴戾”标记的其他角色的出牌阶段开始时，其移去所有“暴戾”标记并随机执行一项：1.受到1点火焰伤害且本回合不能对你使用【杀】；2.失去1点体力且本回合手牌上限-1；3.令你随机获得其两张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BE%90%E8%8D%A3#经典版本"
  },
  {
    "name": "曹婴",
    "hero": "曹婴",
    "hp": 4,
    "skills": {
      "凌人": {
        "text": "每回合限一次，当你使用【杀】或伤害类锦囊牌指定目标后，你可以猜测其中一名目标角色的手牌区中是否有基本牌、锦囊牌或装备牌。若你猜对：至少一项，此牌对其造成的伤害+1；至少两项，你摸两张牌；三项，你获得技能“奸雄”和“行殇”直到你的下个回合开始。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E5%A9%B4#经典版本"
  },
  {
    "name": "曹纯",
    "hero": "曹纯",
    "hp": 4,
    "skills": {
      "缮甲": {
        "text": "出牌阶段开始时，你可以摸三张牌，然后弃置X张牌（X为3减去你失去过装备牌的数量，使用装备牌除外）。若你未以此法弃置：基本牌，你本阶段使用【杀】的次数上限+1；锦囊牌，你本阶段使用牌无距离限制；非装备牌，你可以视为使用一张不计入次数的【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E7%BA%AF#经典版本"
  },
  {
    "name": "神马超",
    "hero": "神马超",
    "hp": 4,
    "skills": {
      "狩骊": {
        "text": "①游戏开始时，从你的下家开始，所有角色随机使用牌堆中的一张坐骑牌；\n\n②当你需要使用或打出【杀】/【闪】时，你可以获得一名角色装备区里的一张进攻/防御坐骑牌（即将因此失去牌的角色本回合所有非锁定技失效、你与其本回合受到的伤害+1且视为雷电伤害），然后你将此牌当无次数限制的【杀】/【闪】使用或打出。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A5%9E%E9%A9%AC%E8%B6%85#经典版本"
  },
  {
    "name": "神张飞",
    "hero": "神张飞",
    "hp": 4,
    "skills": {
      "神裁": {
        "text": "出牌阶段限一次，你可以令一名其他角色进行一次判定且你获得判定牌，若判定牌包含以下内容，则其获得下列对应效果（覆盖之前的效果），否则该角色获得1个“死”标记且你获得其区域内的一张牌（有“死”标记的角色：1.其手牌上限-X，X为其“死”标记数；2.其回合结束时，若其“死”标记数大于场上存活角色数，其死亡）。\n\n体力，“笞”，受到伤害后失去等量体力\n\n武器，“杖”，不能响应【杀】\n\n打出，“徒”，不因此技能而失去手牌后随机弃置一张手牌\n\n\n距离，“流”，结束阶段，将武将牌翻面",
        "edition": "classic"
      },
      "巡使": {
        "text": "锁定技，①你的多目标锦囊牌均视为无色【杀】；\n\n②当你使用无色牌时（这些牌无距离与次数限制且可以额外指定任意个目标），你每个出牌阶段内发动“神裁”的次数上限+1（至多加至5）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A5%9E%E5%BC%A0%E9%A3%9E#经典版本"
  },
  {
    "name": "兀突骨",
    "hero": "兀突骨",
    "hp": 15,
    "skills": {
      "悍勇": {
        "text": "当你使用【南蛮入侵】、【万箭齐发】或♠️普通【杀】指定目标后，若你已受伤，你可以令此牌造成的伤害+1，然后若你的体力值大于游戏轮数，你获得1枚“燃”标记。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%85%80%E7%AA%81%E9%AA%A8#经典版本"
  },
  {
    "name": "皇甫嵩",
    "hero": "皇甫嵩",
    "hp": 4,
    "skills": {
      "奋钺": {
        "text": "出牌阶段限X次（X为与你不同阵营的存活角色数），你可以与一名角色拼点，若你赢且你拼点牌的点数：不大于5，你获得其一张牌；不大于9，你获得牌堆中的一张【杀】；不大于K，视为你对其使用一张无次数限制的雷【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%9A%87%E7%94%AB%E5%B5%A9#经典版本"
  },
  {
    "name": "王双",
    "hero": "王双",
    "hp": 8,
    "skills": {
      "追猎": {
        "text": "锁定技，①你使用【杀】无距离限制；\n\n②当你使用【杀】指定你攻击范围外的一名角色为目标后，此【杀】不计入次数且你进行一次判定，若结果为武器牌或坐骑牌，则此【杀】伤害增至该角色的体力值，否则你失去1点体力。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%8E%8B%E5%8F%8C#经典版本"
  },
  {
    "name": "黄祖",
    "hero": "黄祖",
    "hp": 4,
    "skills": {
      "精弓": {
        "text": "你可以将一张装备牌当无距离限制的【杀】使用（造成的伤害改为你计算与目标角色的距离，至多为5）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%BB%84%E7%A5%96#经典版本"
  },
  {
    "name": "王濬",
    "hero": "王濬",
    "hp": 4,
    "skills": {
      "统业": {
        "text": "锁定技，游戏开始时，或其他角色死亡后，你重新记录场上的势力数。若X不大于：4，你于摸牌阶段多摸4-X张牌且你的手牌上限+3；3，你的攻击范围+3；2，你于出牌阶段内使用【杀】的次数上限+3；1，你回复3点体力（X为你记录的势力数）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%8E%8B%E6%BF%AC#经典版本"
  },
  {
    "name": "杜预",
    "hero": "杜预",
    "hp": 4,
    "skills": {
      "倾势": {
        "text": "当你于回合内使用【杀】或锦囊牌指定目标后，若此牌为你本回合使用的第X张牌（X为你的手牌数），你可以对一名其他目标角色造成1点伤害。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9D%9C%E9%A2%84#经典版本"
  },
  {
    "name": "蒲元",
    "hero": "蒲元",
    "hp": 4,
    "skills": {
      "铸刃": {
        "text": "出牌阶段限一次，你可以弃置一张手牌，打造一张武器牌。若打造失败或武器已有，你改为获得一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%92%B2%E5%85%83#经典版本"
  },
  {
    "name": "葛玄",
    "hero": "葛玄",
    "hp": 3,
    "skills": {
      "炼化": {
        "text": "①你的回合外，当其他角色受到伤害后，你获得1个“丹血”标记 （若其与你阵营相同则为红色、否则为黑色，颜色不可见）直到你的下个出牌阶段开始；\n\n②准备阶段，根据你拥有的“丹血”，获得对应的牌且本回合获得对应技能：不多于3个，【桃】和“英姿”；多于3个且红色较多，【无中生有】和“观星”；多于3个且黑色较多，【顺手牵羊】和“直言”；多于3个且红黑一样多，【杀】、【决斗】和“攻心”。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%91%9B%E7%8E%84#经典版本"
  },
  {
    "name": "笮融",
    "hero": "笮融",
    "hp": 4,
    "skills": {
      "残肆": {
        "text": "锁定技，准备阶段，你回复1点体力，然后你令一名其他角色回复1点体力并视为对其依次使用【杀】、【决斗】与【火攻】（其每因这些牌受到1点伤害，你便摸两张牌）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%AC%AE%E8%9E%8D#经典版本"
  },
  {
    "name": "王允",
    "hero": "王允",
    "hp": 4,
    "skills": {
      "连计": {
        "text": "出牌阶段限一次，你可以弃置一张手牌，选择一名其他角色，令其使用牌堆中的一张武器牌，然后该角色选择一项：1.对另一名其他角色使用一张【杀】，然后将武器牌交给其中一个目标；2.令你视为对其使用一张【杀】，然后将武器牌交给你。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%8E%8B%E5%85%81#经典版本"
  },
  {
    "name": "杨弘",
    "hero": "杨弘",
    "hp": 3,
    "skills": {
      "间计": {
        "text": "出牌阶段限一次，你可以令至多X名相邻的角色各弃置一张牌（X为你的攻击范围），然后其中手牌数最多的角色可以视为对其中的另一名角色使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9D%A8%E5%BC%98#经典版本"
  },
  {
    "name": "杨修",
    "hero": "杨修",
    "hp": 3,
    "skills": {
      "啖酪": {
        "text": "当你成为【杀】或普通锦囊牌的目标后，若你不是此牌的唯一目标，你可以摸一张牌，令此牌对你无效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9D%A8%E4%BF%AE#经典版本"
  },
  {
    "name": "王昶",
    "hero": "王昶",
    "hp": 3,
    "skills": {
      "平袭": {
        "text": "结束阶段，你可以选择至多X名其他角色（X为本回合因弃置而置入弃牌堆的牌数），弃置这些角色的一张牌，视为对这些角色使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%8E%8B%E6%98%B6#经典版本"
  },
  {
    "name": "杨彪",
    "hero": "杨彪",
    "hp": 3,
    "skills": {
      "举讹": {
        "text": "每轮限一次，一名角色的结束阶段，你可以选择一名其他角色（若当前回合角色不为你，则只能选择当前回合角色），视为随机使用X张【杀】、【过河拆桥】、【五谷丰登】中的牌（目标不能为你与其之外的角色，X为本回合因弃置而置入弃牌堆的牌数且至多为其体力上限）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9D%A8%E5%BD%AA#经典版本"
  },
  {
    "name": "马伶俐",
    "hero": "马伶俐",
    "hp": 3,
    "skills": {
      "花火": {
        "text": "出牌阶段限一次，你可以将一张红色手牌当无次数限制的火【杀】使用。若目标角色有“硝引”牌，你可以改为指定所有拥有“硝引”牌的角色为目标。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%A9%AC%E4%BC%B6%E4%BF%90#经典版本"
  },
  {
    "name": "孙皓",
    "hero": "孙皓",
    "hp": 5,
    "skills": {
      "残蚀": {
        "text": "摸牌阶段，你可以多摸X张牌（X为已受伤的角色数），然后当你本回合使用【杀】或普通锦囊牌时，你弃置一张牌。",
        "edition": "classic"
      },
      "仇海": {
        "text": "锁定技，当你受到【杀】造成的伤害时，若你没有手牌，此伤害+1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%AD%99%E7%9A%93#经典版本"
  },
  {
    "name": "曹髦",
    "hero": "曹髦",
    "hp": 4,
    "skills": {
      "忿肆": {
        "text": "锁定技，准备阶段，你对一名体力值不小于你的角色造成1点伤害。若该角色不为你，其视为对你使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E9%AB%A6#经典版本"
  },
  {
    "name": "丁尚涴",
    "hero": "丁尚涴",
    "hp": 3,
    "skills": {
      "讽言": {
        "text": "出牌阶段各限一次，你可以选择一名体力值/手牌数不大于你的其他角色，令其交给你一张手牌/视为对其使用一张无次数限制的【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%B8%81%E5%B0%9A%E6%B6%B4#经典版本"
  },
  {
    "name": "SP马超",
    "hero": "SP马超",
    "hp": 4,
    "skills": {
      "誓仇": {
        "text": "出牌阶段，你可以将一张牌当不计入次数的【杀】使用（每回合每种颜色限一次，且本回合仅能选择一名目标角色）。然后若此牌为红色/黑色，除非目标角色弃置一张装备牌/黑色手牌，否则其不能响应此【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/SP%E9%A9%AC%E8%B6%85#经典版本"
  },
  {
    "name": "SP赵云",
    "hero": "SP赵云",
    "hp": 4,
    "skills": {
      "龙胆": {
        "text": "你可以将一张【杀】当【闪】、【闪】当【杀】使用或打出。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/SP%E8%B5%B5%E4%BA%91#经典版本"
  },
  {
    "name": "张奋",
    "hero": "张奋",
    "hp": 4,
    "skills": {
      "陷筑": {
        "text": "当你使用【杀】造成伤害后，你可以按以下一项升级【大攻车】（每个【大攻车】至多升级5次）：1.以此法使用的【杀】无距离限制且无视防具；2.以此法使用的【杀】可以额外选择一个目标（可叠加）；3.以此法使用【杀】造成伤害后弃置目标角色的牌数+1（可叠加）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/张奋#经典版本"
  },
  {
    "name": "梁兴",
    "hero": "梁兴",
    "hp": 4,
    "skills": {
      "掳掠": {
        "text": "出牌阶段开始时，你可以令一名有手牌且手牌数小于你的其他角色选择一项：1.将所有手牌交给你，然后你翻面；2.翻面，视为对你使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%A2%81%E5%85%B4#经典版本"
  },
  {
    "name": "牛辅",
    "hero": "牛辅",
    "hp": 7,
    "skills": {
      "宵袭": {
        "text": "锁定技，出牌阶段开始时，你减1或2点体力上限（至多减至1），选择一名你攻击范围内的其他角色，获得其X张牌或视为对其使用X张【杀】（X为你本次减少的上限数）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%89%9B%E8%BE%85#经典版本"
  },
  {
    "name": "董翓",
    "hero": "董翓",
    "hp": 4,
    "skills": {
      "狡黠": {
        "text": "①你于出牌阶段内对每名其他角色使用的第一张【杀】无距离与次数限制；\n\n②出牌阶段开始时，你可以令你的手牌本阶段均视为【杀】。当你使用这些【杀】结算结束后，若此【杀】造成过伤害，你可以使用转化前的此牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%91%A3%E7%BF%93#经典版本"
  },
  {
    "name": "吕凯",
    "hero": "吕凯",
    "hp": 3,
    "skills": {
      "图南": {
        "text": "出牌阶段限一次，你可以令一名其他角色观看牌堆顶的一张牌，然后其选择一项：1.使用此牌（无距离限制）；2.将此牌当【杀】使用。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%90%95%E5%87%AF#经典版本"
  },
  {
    "name": "何进",
    "hero": "何进",
    "hp": 4,
    "skills": {
      "谋诛": {
        "text": "出牌阶段限一次，你可以选择任意名你距离其为1或体力值与你相同的其他角色，这些角色按你选择的顺序将一张手牌交给你（然后若其手牌数小于你，其视为对你使用一张【杀】或【决斗】）。",
        "edition": "classic"
      },
      "延祸": {
        "text": "当你死亡时，你可以令接下来所有【杀】造成的伤害+1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%BD%95%E8%BF%9B#经典版本"
  },
  {
    "name": "赵忠",
    "hero": "赵忠",
    "hp": 6,
    "skills": {
      "惶恐": {
        "text": "锁定技，你的回合外，当你成为【杀】或普通锦囊牌的目标后，若你没有手牌，你摸两张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B5%B5%E5%BF%A0#经典版本"
  },
  {
    "name": "伏完",
    "hero": "伏完",
    "hp": 4,
    "skills": {
      "谋溃": {
        "text": "当你使用【杀】指定目标后，你可以选择一项：1.摸一张牌；2.弃置其中一名目标角色的一张牌；3.依次执行前两项，然后若此【杀】被无效或抵消，其弃置你的一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%BC%8F%E5%AE%8C#经典版本"
  },
  {
    "name": "赵俨",
    "hero": "赵俨",
    "hp": 3,
    "skills": {
      "秉纪": {
        "text": "出牌阶段每种花色限一次，若你有手牌且花色均相同，你可以展示所有手牌，视为对一名其他角色使用一张【桃】或无次数限制的【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B5%B5%E4%BF%A8#经典版本"
  },
  {
    "name": "王威",
    "hero": "王威",
    "hp": 4,
    "skills": {
      "锐战": {
        "text": "其他角色的准备阶段，若其手牌数不小于体力值，你可以与其拼点，若你赢或拼点牌有【杀】，你视为对其使用一张【杀】。若两项均满足且此【杀】对其造成伤害，你获得其一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%8E%8B%E5%A8%81#经典版本"
  },
  {
    "name": "孟达",
    "hero": "孟达",
    "hp": 4,
    "skills": {
      "利傍": {
        "text": "出牌阶段限一次，你可以弃置一张牌，获得两名其他角色的各一张牌并展示，然后你进行一次判定。若这些牌的颜色与判定结果：均不同，你交给其中一名角色两张牌或失去1点体力；至少一张相同，你获得判定牌并视为对其中一名角色使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%AD%9F%E8%BE%BE#经典版本"
  },
  {
    "name": "孙狼",
    "hero": "孙狼",
    "hp": 4,
    "skills": {
      "铤险": {
        "text": "每回合限一次，当你使用【杀】指定目标后，你可以摸X张牌，然后你可以令此【杀】对其中至多X个目标无效（X为你装备区里的牌数+1）。",
        "edition": "classic"
      },
      "奔矢": {
        "text": "锁定技，①你的攻击范围+1；\n\n②当你使用【杀】时，指定你攻击范围内的所有其他角色为此【杀】的目标。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%AD%99%E7%8B%BC#经典版本"
  },
  {
    "name": "SP关羽",
    "hero": "SP关羽",
    "hp": 4,
    "skills": {
      "武圣": {
        "text": "①你可以将一张红色牌当【杀】使用或打出；\n\n②你使用♦️【杀】无距离限制。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/SP%E5%85%B3%E7%BE%BD#经典版本"
  },
  {
    "name": "杜夫人",
    "hero": "杜夫人",
    "hp": 3,
    "skills": {
      "异色": {
        "text": "当其他角色获得你的牌后，若此牌为：红色，你可以令其回复1点体力；黑色，其下一次成为【杀】的目标并受到伤害时，伤害+1。",
        "edition": "classic"
      },
      "顺世": {
        "text": "准备阶段，或当你于回合外受到伤害后，你可以交给一名其他角色一张牌（伤害来源除外），然后直到你的回合结束，你：摸牌阶段多摸一张牌、出牌阶段使用的【杀】次数上限+1、手牌上限+1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9D%9C%E5%A4%AB%E4%BA%BA#经典版本"
  },
  {
    "name": "胡班",
    "hero": "胡班",
    "hp": 4,
    "skills": {
      "崇义": {
        "text": "①当一名角色于其出牌阶段内使用第一张牌时，若此牌为【杀】，你可以令其摸两张牌且其本阶段使用【杀】的次数上限+1；\n\n②一名角色的出牌阶段结束时，若其本阶段使用的最后一张牌为【杀】，你可以从弃牌堆中获得此【杀】并令该角色本回合的手牌上限+1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%83%A1%E7%8F%AD#经典版本"
  },
  {
    "name": "胡金定",
    "hero": "胡金定",
    "hp": 6,
    "skills": {
      "德释": {
        "text": "锁定技，当你受到【杀】造成的伤害时，若你已受伤，你防止此伤害，获得一张【杀】，然后你减1点体力上限。",
        "edition": "classic"
      },
      "武缘": {
        "text": "出牌阶段限一次，你可以交给一名其他角色一张【杀】，然后你回复1点体力（若此【杀】为红色，该角色也回复1点体力），你摸一张牌，该角色摸一张牌（若此【杀】为属性【杀】，其改为摸两张牌）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%83%A1%E9%87%91%E5%AE%9A#经典版本"
  },
  {
    "name": "韩遂",
    "hero": "韩遂",
    "hp": 4,
    "skills": {
      "逆乱": {
        "text": "出牌阶段，你可以将一张黑色牌当【杀】使用。若此【杀】未造成过伤害，则不计入次数。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%9F%A9%E9%81%82#经典版本"
  },
  {
    "name": "朱儁",
    "hero": "朱儁",
    "hp": 4,
    "skills": {
      "攻坚": {
        "text": "每回合限一次，当一名角色使用【杀】指定目标后，若此【杀】与上一张被使用的【杀】有相同的目标，你可以依次弃置所有相同目标角色的至多两张牌。若弃置的牌中有【杀】，你获得其中的【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9C%B1%E5%84%81#经典版本"
  },
  {
    "name": "麴义",
    "hero": "麴义",
    "hp": 4,
    "skills": {
      "伏骑": {
        "text": "锁定技，当你使用【杀】或普通锦囊牌指定目标后，你距离其为1的其他角色不能响应此牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%BA%B4%E4%B9%89#经典版本"
  },
  {
    "name": "韩馥",
    "hero": "韩馥",
    "hp": 4,
    "skills": {
      "节应": {
        "text": "结束阶段，你可以选择一名其他角色，该角色于其下个回合内：1.使用仅指定一个目标的【杀】或普通锦囊牌无距离限制且可以多指定一个目标；2.造成伤害后不能再使用牌。",
        "edition": "classic"
      },
      "危迫": {
        "text": "锁定技，当你成为其他角色使用【杀】或普通锦囊牌的目标后，你将手牌摸至体力上限，然后此牌结算结束后，若你的手牌数小于体力上限，你交给该角色一张手牌且此技能失效直到你的下个回合开始。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%9F%A9%E9%A6%A5#经典版本"
  },
  {
    "name": "张邈",
    "hero": "张邈",
    "hp": 4,
    "skills": {
      "谋逆": {
        "text": "准备阶段，你可以对一名其他角色使用手牌中所有的【杀】至多直到其进入濒死状态。若以此法使用的【杀】中有未造成伤害的，你跳过本回合的下一个出牌阶段和弃牌阶段。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BC%A0%E9%82%88#经典版本"
  },
  {
    "name": "丘力居",
    "hero": "丘力居",
    "hp": 6,
    "skills": {
      "寇略": {
        "text": "当你于出牌阶段内对其他角色造成伤害后，你可以展示该角色的X张手牌（X为其已损失的体力值，不足则全展示），若其中包含：【杀】或伤害类锦囊牌，你获得之；红色牌，你减1体力上限（若你未受伤，改为失去1点体力），然后摸两张牌。",
        "edition": "classic"
      },
      "随认": {
        "text": "当你死亡时，你可以将手牌中的所有【杀】和伤害类锦囊牌交给一名其他角色。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%B8%98%E5%8A%9B%E5%B1%85#经典版本"
  },
  {
    "name": "董承",
    "hero": "董承",
    "hp": 4,
    "skills": {
      "血诏": {
        "text": "出牌阶段限一次，你可以弃置一张手牌，选择至多X名其他角色（X为你的体力上限），令这些角色按你选择的顺序选择是否交给你一张牌，若其执行，则其摸一张牌且你本阶段使用【杀】的次数上限+1，否则其本阶段不能响应你使用的牌。若均未执行，你将手牌摸至体力上限。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%91%A3%E6%89%BF#经典版本"
  },
  {
    "name": "胡车儿",
    "hero": "胡车儿",
    "hp": 4,
    "skills": {
      "盗戟": {
        "text": "当一名其他角色第一次使用武器牌时，你可以选择一项：1.获得此武器牌；2.令其本回合不能使用或打出【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%83%A1%E8%BD%A6%E5%84%BF#经典版本"
  },
  {
    "name": "郝萌",
    "hero": "郝萌",
    "hp": 7,
    "skills": {
      "雄莽": {
        "text": "你可以将任意张花色不同的手牌当【杀】使用且可以多选择至多X名角色为目标（X为转化此【杀】的牌数-1）。若此【杀】未造成伤害，则你减1点体力上限（至多减至1），否则你本阶段使用【杀】的次数上限+1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%83%9D%E8%90%8C#经典版本"
  },
  {
    "name": "阎柔",
    "hero": "阎柔",
    "hp": 4,
    "skills": {
      "仇讨": {
        "text": "当你使用【杀】指定目标后/成为【杀】的目标后，你可以弃置此【杀】使用者的一张牌，令目标角色/你不能响应此【杀】。若使用者为你，此【杀】不计入次数。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%98%8E%E6%9F%94#经典版本"
  },
  {
    "name": "潘凤",
    "hero": "潘凤",
    "hp": 4,
    "skills": {
      "狂斧": {
        "text": "出牌阶段限一次，你可以弃置场上一张装备牌，视为使用一张无距离与次数限制的【杀】。此【杀】结算结束后，若弃置的不为你/为你的牌且此【杀】未造成/造成过伤害，你弃置两张手牌/你摸两张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%BD%98%E5%87%A4#经典版本"
  },
  {
    "name": "曹性",
    "hero": "曹性",
    "hp": 4,
    "skills": {
      "流矢": {
        "text": "出牌阶段，你可以将一张♥️牌置于牌堆顶，视为使用一张无距离与次数限制的【杀】（受到此【杀】伤害的目标角色的手牌上限-1）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9B%B9%E6%80%A7#经典版本"
  },
  {
    "name": "周善",
    "hero": "周善",
    "hp": 4,
    "skills": {
      "胆迎": {
        "text": "每回合限一次，当你需要使用或打出【杀】或【闪】时，你可以展示手牌中的“安”，视为使用或打出一张【杀】或【闪】。若如此做，当你本回合下一次成为一名角色使用牌的目标后，该角色弃置你的一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%91%A8%E5%96%84#经典版本"
  },
  {
    "name": "孙鲁育",
    "hero": "孙鲁育",
    "hp": 3,
    "skills": {
      "穆穆": {
        "text": "出牌阶段开始时，你可以弃置/获得一名其他角色装备区里的一张牌，然后你本阶段使用【杀】的次数上限+1/-1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%AD%99%E9%B2%81%E8%82%B2#经典版本"
  },
  {
    "name": "吕玲绮",
    "hero": "吕玲绮",
    "hp": 4,
    "skills": {
      "帼武": {
        "text": "出牌阶段开始时，你可以展示所有手牌，若包含的类别数不小于：1，你从弃牌堆中获得一张【杀】；2，你本阶段使用牌无距离限制；3，你本阶段使用【杀】或普通锦囊牌可以多指定至多两个目标。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%90%95%E7%8E%B2%E7%BB%AE#经典版本"
  },
  {
    "name": "刘永",
    "hero": "刘永",
    "hp": 3,
    "skills": {
      "诛佞": {
        "text": "出牌阶段限一次，你可以交给一名其他角色任意张牌并这些牌标记为“隙”，然后你可以视为使用一张无次数限制的【杀】或伤害类锦囊牌，若此牌未造成伤害，本阶段将此技能改为“出牌阶段限两次”。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E6%B0%B8#经典版本"
  },
  {
    "name": "万年公主",
    "hero": "万年公主",
    "hp": 3,
    "skills": {
      "枕戈": {
        "text": "准备阶段，你可以令一名角色的攻击范围+1（每名角色至多+5）。若所有除其以外的角色都在其攻击范围内，你可以令其视为对你选择的另一名角色使用一张【杀】。",
        "edition": "classic"
      },
      "兴汉": {
        "text": "锁定技，当被“枕戈”选择过的角色使用本回合的第一张【杀】造成伤害后，你摸一张牌（若你的手牌数不是全场唯一最多的，改为摸X张牌，X为其攻击范围且至多为5）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%B8%87%E5%B9%B4%E5%85%AC%E4%B8%BB#经典版本"
  },
  {
    "name": "袁谭袁尚袁熙",
    "hero": "袁谭袁尚袁熙",
    "hp": 4,
    "skills": {
      "内伐": {
        "text": "出牌阶段开始时，你可以摸三张牌，然后弃置一张牌。若你弃置的牌为基本牌/锦囊牌，你本阶段不能使用锦囊牌/基本牌、使用【杀】的次数上限+X且使用时可以额外选择一名角色为目标/使用普通锦囊牌时可以为此牌增加或减少一个目标。（X为你此次因此技能不能使用的手牌的数量且至多为5）",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%A2%81%E8%B0%AD%E8%A2%81%E5%B0%9A%E8%A2%81%E7%86%99#经典版本"
  },
  {
    "name": "乐綝",
    "hero": "乐綝",
    "hp": 4,
    "skills": {
      "破锐": {
        "text": "每轮限一次，其他角色的结束阶段，你可以弃置一张牌并选择本回合失去过牌的另一名其他角色，视为对其使用X+1张【杀】，然后你交给其X张手牌（X为其本回合失去的牌数且至多为5，不足则全给）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%B9%90%E7%B6%9D#经典版本"
  },
  {
    "name": "陈登",
    "hero": "陈登",
    "hp": 3,
    "skills": {
      "扶援": {
        "text": "当一名角色成为【杀】的目标后，若其本回合此前没有成为过红色牌的目标，你可以令其摸一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%99%88%E7%99%BB#经典版本"
  },
  {
    "name": "高览",
    "hero": "高览",
    "hp": 4,
    "skills": {
      "袭阵": {
        "text": "出牌阶段开始时，你可以选择一名其他角色，视为对其使用一张【杀】或【决斗】。此牌结算结束后，当你本阶段使用的牌被响应时，该角色回复1点体力，然后若其已受伤，则你摸一张牌，否则你摸两张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%AB%98%E8%A7%88#经典版本"
  },
  {
    "name": "贾充",
    "hero": "贾充",
    "hp": 3,
    "skills": {
      "悖逆": {
        "text": "出牌阶段限一次，你可以将手牌摸至或弃置至体力上限，选择两名角色，令这两名角色本回合非锁定技失效并令前者视为对后者使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B4%BE%E5%85%85#经典版本"
  },
  {
    "name": "马日磾",
    "hero": "马日磾",
    "hp": 6,
    "skills": {
      "秉节": {
        "text": "出牌阶段开始时，你可以减1点体力上限，然后当你本回合使用【杀】或普通锦囊牌指定目标后，每名其他目标角色弃置一张牌。若弃置的牌与你使用的牌颜色相同，其不能响应此牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%A9%AC%E6%97%A5%E7%A3%BE#经典版本"
  },
  {
    "name": "张勋",
    "hero": "张勋",
    "hp": 4,
    "skills": {
      "随征": {
        "text": "①结束阶段，你可以令一名角色于其出牌阶段内使用【杀】无距离限制且次数上限+1直到其下个回合结束；\n\n②“随征”角色的出牌阶段结束时，你可以视为对一名本回合受到过该角色造成的伤害的其他角色使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BC%A0%E5%8B%8B#经典版本"
  },
  {
    "name": "纪灵",
    "hero": "纪灵",
    "hp": 4,
    "skills": {
      "双刃": {
        "text": "出牌阶段开始时，你可以与一名角色拼点。若你赢，则你选择与其势力相同的至多两名角色（若选择的第一名角色不为其，第二名须选择其）并视为对选择的角色使用一张不计入次数的【杀】，否则你本阶段不能使用【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%BA%AA%E7%81%B5#经典版本"
  },
  {
    "name": "雷薄",
    "hero": "雷薄",
    "hp": 4,
    "skills": {
      "私掠": {
        "text": "游戏开始时，你选择一名其他角色：1.当该角色造成伤害后，你可以获得受伤角色的一张牌（每回合每名角色限一次）；2.当该角色受到其他角色造成的伤害后，其令你选择一项，对伤害来源使用一张【杀】，或弃置一张手牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%9B%B7%E8%96%84#经典版本"
  },
  {
    "name": "乐就",
    "hero": "乐就",
    "hp": 4,
    "skills": {
      "催进": {
        "text": "当你或你攻击范围内的其他角色使用【杀】或【决斗】时，你可以弃置一张牌，令此牌对目标角色造成的伤害+1。若此牌每在对一名目标角色的结算中未造成过伤害，你摸两张牌，对使用者造成1点伤害。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%B9%90%E5%B0%B1#经典版本"
  },
  {
    "name": "桥蕤",
    "hero": "桥蕤",
    "hp": 4,
    "skills": {
      "扫围": {
        "text": "当其他角色使用【杀】结算结束后，若目标角色在你的攻击范围内，你可以将一张“隘”当【杀】对该目标角色使用。若此【杀】造成了伤害，你获得此牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%A1%A5%E8%95%A4#经典版本"
  },
  {
    "name": "董绾",
    "hero": "董绾",
    "hp": 3,
    "skills": {
      "介绫": {
        "text": "出牌阶段每种花色限一次，你可以将两张花色不同的手牌当无距离与次数限制的【杀】使用。若此【杀】对目标角色造成过伤害，则其失去1点体力，否则其获得1个“生妒”标记。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%91%A3%E7%BB%BE#经典版本"
  },
  {
    "name": "管宁",
    "hero": "管宁",
    "hp": 7,
    "skills": {
      "遁世": {
        "text": "每回合限一次，你可以视为使用或打出一张【杀】/【闪】/【桃】/【酒】。然后当前回合角色本回合下次造成伤害时，你选择两项：1.防止此伤害，然后你从三个其未拥有的包含“仁义礼智信”的技能中选择一个令其获得；2.减1点体力上限并摸X张牌（X为你选择过选项3的次数）；3.删除此技能描述中你本次视为使用或打出的牌名。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%AE%A1%E5%AE%81#经典版本"
  },
  {
    "name": "吉平",
    "hero": "吉平",
    "hp": 3,
    "skills": {
      "指誓": {
        "text": "结束阶段，你可以选择一名角色。直到你的下个回合开始，当该角色成为【杀】的目标后或进入濒死状态时，你可以移去任意张“疠”，令其摸等量张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%90%89%E5%B9%B3#经典版本"
  },
  {
    "name": "刘宠骆俊",
    "hero": "刘宠骆俊",
    "hp": 3,
    "skills": {
      "击逆": {
        "text": "当你受到伤害后，你可以重铸任意张手牌（本回合至多以此法重铸体力上限数张牌）。若你以此法获得了【杀】，你可以对伤害来源使用一张【杀】且其不能响应。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E5%AE%A0%E9%AA%86%E4%BF%8A#经典版本"
  },
  {
    "name": "华歆",
    "hero": "华歆",
    "hp": 3,
    "skills": {
      "息兵": {
        "text": "每回合限一次，当其他角色于其出牌阶段内使用黑色【杀】或黑色普通锦囊牌指定唯一目标后，你可以：令该角色将手牌摸至体力值（至多摸至五）。若其因此摸牌，其本回合不能再使用牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%8D%8E%E6%AD%86#经典版本"
  },
  {
    "name": "羊祜",
    "hero": "羊祜",
    "hp": 3,
    "skills": {
      "明伐": {
        "text": "出牌阶段限一次，当你使用【杀】或普通锦囊牌结算结束后，若你的武将牌上没有“明伐”牌，你可以选择一名其他角色并将此牌置于你的武将牌上（至多直到其死亡），然后该角色的下个回合结束时，你视为依次对其使用X张“明伐”牌（X为其手牌数，至多为5且至少为1）并移去“明伐”牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%BE%8A%E7%A5%9C#经典版本"
  },
  {
    "name": "杨仪",
    "hero": "杨仪",
    "hp": 3,
    "skills": {
      "狷狭": {
        "text": "结束阶段，你可以选择一名其他角色，视为依次使用至多三张牌名各不相同的仅指定唯一目标的普通锦囊牌。若如此做，该角色的下一个结束阶段开始时，其可以视为对你使用等量张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9D%A8%E4%BB%AA#经典版本"
  },
  {
    "name": "霍峻",
    "hero": "霍峻",
    "hp": 4,
    "skills": {
      "孤扼": {
        "text": "每名其他角色的回合限一次，当你需要使用或打出【杀】或【闪】时，你可以：展示所有手牌，若你手牌区中【杀】和【闪】的总数不大于1，你视为使用或打出一张【杀】或【闪】。",
        "edition": "classic"
      },
      "伺攻": {
        "text": "其他角色的回合结束时，若其本回合使用牌被响应过，你可以将手牌摸至或弃置至一张，视为对其使用一张需要X张【闪】才能抵消的【杀】（X为你以此法弃置的牌数且至少为1）且此【杀】造成的伤害+1。若此【杀】造成过伤害，本轮此技能失效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%9C%8D%E5%B3%BB#经典版本"
  },
  {
    "name": "向朗",
    "hero": "向朗",
    "hp": 3,
    "skills": {
      "愆正": {
        "text": "每回合限两次，当其他角色使用【杀】或普通锦囊牌指定你为目标后，你可以重铸两张牌，若这两张牌均与使用牌类别不同，使用牌结算结束后置入弃牌堆时，你可以获得之。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%90%91%E6%9C%97#经典版本"
  },
  {
    "name": "管亥",
    "hero": "管亥",
    "hp": 4,
    "skills": {
      "侵暴": {
        "text": "锁定技，当你使用【杀】或普通锦囊牌指定目标后，手牌数不小于你的其他角色不能响应此牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%AE%A1%E4%BA%A5#经典版本"
  },
  {
    "name": "刘辟",
    "hero": "刘辟",
    "hp": 4,
    "skills": {
      "踞营": {
        "text": "出牌阶段结束时，若你本阶段使用【杀】或本回合使用【酒】的次数小于次数上限，你可以选择任意项：1.摸三张牌；2.本回合手牌上限+2；3.下个回合出牌阶段内使用【杀】的次数上限+1。若你选择的选项数大于你的体力值，你弃置一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E8%BE%9F#经典版本"
  },
  {
    "name": "裴元绍",
    "hero": "裴元绍",
    "hp": 4,
    "skills": {
      "没欲": {
        "text": "出牌阶段每名角色限一次，你可以获得一名其他角色区域内的一张牌，且该角色可以对你使用一张【杀】，然后若此【杀】对你造成伤害，则本回合此技能失效，否则本阶段下次发动此技能时改为获得两张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%A3%B4%E5%85%83%E7%BB%8D#经典版本"
  },
  {
    "name": "张曼成",
    "hero": "张曼成",
    "hp": 4,
    "skills": {
      "掠城": {
        "text": "出牌阶段限一次，你可以选择一名其他角色并标记所有手牌中的【杀】，令你本回合对其使用标记过的【杀】无次数限制，然后此回合结束时，其展示所有手牌，若其中有【杀】，其可以对你依次使用这些【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%BC%A0%E6%9B%BC%E6%88%90#经典版本"
  },
  {
    "name": "孟优",
    "hero": "孟优",
    "hp": 5,
    "skills": {
      "蛮智": {
        "text": "准备阶段或结束阶段，若你此时的体力值与你本回合准备阶段的体力值相同，你可以选择一名其他角色并选择本回合未选择过的一项：1.令其交给你两张牌，然后其视为使用一张无距离限制的【杀】；2.获得其区域内的至多两张牌，然后交给其等量的牌并摸一张牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%AD%9F%E4%BC%98#经典版本"
  },
  {
    "name": "谋周瑜",
    "hero": "谋周瑜",
    "hp": 4,
    "skills": {
      "融火": {
        "text": "锁定技，①当一名角色受到火焰伤害后，你下一次使用火【杀】或【火攻】时额定目标数+1；\n\n②你使用火【杀】或【火攻】造成的伤害+X（X为全场势力数）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B0%8B%E5%91%A8%E7%91%9C#经典版本"
  },
  {
    "name": "神许褚",
    "hero": "神许褚",
    "hp": 5,
    "skills": {
      "壮魄": {
        "text": "你可以将一张牌面信息中有“【杀】”的牌当【决斗】使用，此【决斗】指定目标后，若：你有“擎”标记，你可以移去任意个“擎”并令目标角色弃置等量张牌；目标角色有“擎”标记，你摸一张牌并令此牌造成的伤害+1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E7%A5%9E%E8%AE%B8%E8%A4%9A#经典版本"
  },
  {
    "name": "星张春华",
    "hero": "星张春华",
    "hp": 3,
    "skills": {
      "明慧": {
        "text": "一名角色的回合结束时，若你的手牌数为：全场最少，你可以视为使用一张无距离限制的【杀】；全场最多，你可以将手牌弃置至X张并令一名角色回复1点体力（X为除你以外全场最多的角色的手牌数-1）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%98%9F%E5%BC%A0%E6%98%A5%E5%8D%8E#经典版本"
  },
  {
    "name": "谋司马懿",
    "hero": "谋司马懿",
    "hp": 3,
    "skills": {
      "平辽": {
        "text": "锁定技，当你使用【杀】指定目标时，不公开指定的目标，且你攻击范围内的所有其他角色可以打出一张红色基本牌。若：此【杀】的目标角色未打出基本牌，其本回合不能使用或打出手牌；有不为此【杀】目标的角色打出基本牌，你摸两张牌且本阶段使用【杀】的次数上限+1。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B0%8B%E5%8F%B8%E9%A9%AC%E6%87%BF#经典版本"
  },
  {
    "name": "文钦",
    "hero": "文钦",
    "hp": 4,
    "skills": {
      "犷骜": {
        "text": "你/其他角色使用【杀】可以额外指定一名角色/你为目标（须合法），然后若你的手牌数为偶数，你摸一张牌并可以令此【杀】对任意名目标角色无效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%96%87%E9%92%A6#经典版本"
  },
  {
    "name": "柳婒",
    "hero": "柳婒",
    "hp": 3,
    "skills": {
      "经音": {
        "text": "每回合限一次，当一名角色于其回合外使用【杀】结算结束置入弃牌堆后，你可以令另一名角色获得之（此牌使用时无次数限制）。",
        "edition": "classic"
      },
      "迟行": {
        "text": "一名角色的出牌阶段结束时，你可以摸X张牌（X为本阶段置入弃牌堆的【杀】数），然后你可以使用此次摸的牌中的一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9F%B3%E5%A9%92#经典版本"
  },
  {
    "name": "谋诸葛瑾",
    "hero": "谋诸葛瑾",
    "hp": 3,
    "skills": {
      "厚德": {
        "text": "当你于其他角色出牌阶段内第一次成为红色【杀】/黑色普通锦囊牌的目标后，你可以弃置你/其的一张牌，令此牌对你无效。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B0%8B%E8%AF%B8%E8%91%9B%E7%91%BE#经典版本"
  },
  {
    "name": "谋张绣",
    "hero": "谋张绣",
    "hp": 4,
    "skills": {
      "附袭": {
        "text": "其他角色的出牌阶段开始时，若其手牌数为全场最多，你可以选择一项：1.交给其一张牌，然后你摸两张牌；2.弃置其一张牌，然后你视为对其使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B0%8B%E5%BC%A0%E7%BB%A3#经典版本"
  },
  {
    "name": "谋黄盖",
    "hero": "谋黄盖",
    "hp": 4,
    "skills": {
      "趋舟": {
        "text": "出牌阶段限一次，你可以重复亮出牌堆顶的一张牌的流程直到亮出【杀】或存活角色数张。若最后亮出的为【杀】，则你使用之，否则你获得所有亮出的牌。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B0%8B%E9%BB%84%E7%9B%96#经典版本"
  },
  {
    "name": "威吕布",
    "hero": "威吕布",
    "hp": 5,
    "skills": {
      "骁武": {
        "text": "出牌阶段限一次，你可以弃置一张牌，随机获得牌堆中的一张牌面有“【杀】”的牌（以此法获得的牌使用时不计入次数），然后当你下一次造成伤害后，此技能视为未发动过且本回合获得的牌数改为2。",
        "edition": "classic"
      },
      "霸关": {
        "text": "连招技，（单目标牌+武器牌），你可以将至多X张手牌（X为你装备的武器牌的牌名字数）当一张【杀】使用（此【杀】造成的伤害改为你转化此【杀】的牌数）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%A8%81%E5%90%95%E5%B8%83#经典版本"
  },
  {
    "name": "胡遵",
    "hero": "胡遵",
    "hp": 4,
    "skills": {
      "斩涛": {
        "text": "当你或你攻击范围内的角色受到有点数的牌造成的伤害后，若伤害来源不为你，你可以进行一次判定，若判定结果点数大于造成伤害的牌的点数，你视为对伤害来源使用一张【杀】。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%83%A1%E9%81%B5#经典版本"
  },
  {
    "name": "朱铄",
    "hero": "朱铄",
    "hp": 5,
    "skills": {
      "急烈": {
        "text": "出牌阶段限一次，你可以弃置任意张牌，进行X次判定（X为弃置牌中包含的花色数的两倍）。若判定结果为【杀】，你可以视为使用此【杀】（此【杀】造成的伤害为本回合你使用【杀】的次数）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E6%9C%B1%E9%93%84#经典版本"
  },
  {
    "name": "谋邓艾",
    "hero": "谋邓艾",
    "hp": 4,
    "skills": {
      "骤袭": {
        "text": "出牌阶段限一次，你可弃置所有当前无法指定其他角色为目标的手牌，并根据弃牌数以任意顺序选择等量（至多为三）不同的选项然后依次执行：\n1.本回合计算与其他角色距离-X；\n2.视为对至多X名角色使用【顺手牵羊】；\n3.视为对至多X名角色使用【杀】。\n全部执行后若你本次执行了所有选项，此技能视为未发动过（X为该项被选择的次序）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B0%8B%E9%82%93%E8%89%BE#经典版本"
  },
  {
    "name": "伍孚",
    "hero": "伍孚",
    "hp": 3,
    "skills": {
      "忠锷": {
        "text": "出牌阶段限一次，你可以将手牌调整至体力上限，然后与一名其他角色同时选择一项并依次执行：1.你与其依次摸一张牌；2.你与其依次视为对对方使用一张无距离与次数限制的【杀】。若其选择的项与你不同，每项操作在你执行时均多执行一次。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E4%BC%8D%E5%AD%9A#经典版本"
  },
  {
    "name": "马铁",
    "hero": "马铁",
    "hp": 4,
    "skills": {
      "驱险": {
        "text": "回合开始时或结束时，你可以从牌堆中获得一张【杀】并选择一名其他角色，攻击范围内包含其的角色可以依次对其使用一张【杀】，然后你摸X张牌。若其未因此受到伤害，这些角色中未使用【杀】的角色各失去X点体力（X为因此使用【杀】的角色数）。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E9%A9%AC%E9%93%81#经典版本"
  },
  {
    "name": "凌烈",
    "hero": "凌烈",
    "hp": 4,
    "skills": {
      "狩虎": {
        "text": "出牌阶段限一次，你可以视为使用一张无次数限制的【杀】，然后你本回合计算与目标角色的距离+1。若其因此进入濒死状态，你摸体力上限数张牌（因此获得的牌使用时无次数限制）。当其他角色于本阶段进入你的攻击范围后，此技能视为未发动过。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E5%87%8C%E7%83%88#经典版本"
  },
  {
    "name": "谋吕蒙",
    "hero": "谋吕蒙",
    "hp": 4,
    "skills": {
      "横野": {
        "text": "锁定技，你造成伤害后，你令你本局游戏以下每个数值各+1（最多+3）：1.摸牌阶段额定摸牌数；2.出牌阶段使用【杀】次数；3.攻击范围；4.手牌上限。有数值+3后，你每回合开始时回复1点体力。你杀死一名角色后重置此技能。",
        "edition": "classic"
      }
    },
    "source": "https://wiki.biligame.com/sgs/%E8%B0%8B%E5%90%95%E8%92%99#经典版本"
  }
];
