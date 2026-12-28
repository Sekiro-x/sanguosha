// Current formally released BWIKI edition.
export const heroes = {
  "万年公主": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "群",
    "gender": "female",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "万年公主",
    "source": "https://wiki.biligame.com/sgs/%E4%B8%87%E5%B9%B4%E5%85%AC%E4%B8%BB#经典版本",
    "displayName": "万年公主",
    "skills": {
      "wanniangongzhuZhenge": "枕戈：准备阶段，你可以令一名角色的攻击范围+1（每名角色至多+5）。若所有除其以外的角色都在其攻击范围内，你可以令其视为对你选择的另一名角色使用一张【杀】。",
      "wanniangongzhuXinghan": "兴汉：锁定技，当被“枕戈”选择过的角色使用本回合的第一张【杀】造成伤害后，你摸一张牌（若你的手牌数不是全场唯一最多的，改为摸X张牌，X为其攻击范围且至多为5）。"
    }
  },
  "乐綝": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "乐綝",
    "source": "https://wiki.biligame.com/sgs/%E4%B9%90%E7%B6%9D#经典版本",
    "displayName": "乐綝",
    "skills": {
      "yuechenPorui": "破锐：每轮限一次，其他角色的结束阶段，你可以弃置一张牌并选择本回合失去过牌的另一名其他角色，视为对其使用X+1张【杀】，然后你交给其X张手牌（X为其本回合失去的牌数且至多为5，不足则全给）。",
      "yuechenGonghu": "共护：锁定技，①你的回合外，当你于一回合内失去第二张基本牌后，“破锐”改为“每轮限两次”；\n\n②你的回合外，当你于一回合内造成或受到第2点伤害后，你删去“破锐”中“然后你交给其X张手牌”的描述。\n\n\n当以上两个效果均被触发后，你接下来使用红色基本牌不能被响应、使用红色普通锦囊牌可以额外指定一个目标。"
    }
  },
  "刘永": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "蜀",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "刘永",
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E6%B0%B8#经典版本",
    "displayName": "刘永",
    "skills": {
      "liuyongZhuning": "诛佞：出牌阶段限一次，你可以交给一名其他角色任意张牌并这些牌标记为“隙”，然后你可以视为使用一张无次数限制的【杀】或伤害类锦囊牌，若此牌未造成伤害，本阶段将此技能改为“出牌阶段限两次”。",
      "liuyongFengxiang": "封乡：锁定技，①当一名角色的手牌数改变后，若手牌中“隙”唯一最多的角色改变，你摸一张牌；\n\n②当你受到伤害后，手牌中“隙”唯一最多的角色回复1点体力（若不存在，则你摸一张牌）。"
    }
  },
  "刘理": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "蜀",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "刘理",
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E7%90%86#经典版本",
    "displayName": "刘理",
    "skills": {
      "liuliFuli": "抚黎：出牌阶段限一次，你可以展示所有手牌并弃置一种类别的所有手牌，然后摸弃置牌的牌名字数之和张牌（至多为手牌数最多的角色的手牌数），令一名角色的攻击范围-1（若弃置牌中包含伤害牌，改为-X，X为其此时攻击范围）直到你的下个回合开始。",
      "liuliDehua": "德化：锁定技，每轮开始时，你选择一种你可以使用的伤害牌的牌名，视为使用此牌，然后你不能再使用手牌中与之牌名相同的牌（你的手牌上限增加因此不能使用的牌名数）。若所有伤害牌的牌名均被选择过，你失去此技能，然后伤害牌不计入你的手牌上限。"
    }
  },
  "吉邈吉穆": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "吉邈吉穆",
    "source": "https://wiki.biligame.com/sgs/%E5%90%89%E9%82%88%E5%90%89%E7%A9%86#经典版本",
    "displayName": "吉邈吉穆",
    "skills": {
      "jimiaojimuZouyi": "诹议：出牌阶段限一次，你可以选择任意项依次执行：1.摸两张牌，并可以弃置一名其他角色的一张牌；2.弃置一张牌，并可以令一名其他角色摸两张牌。若如此做，你获得X个“袭”标记并回复等量体力（X为手牌数与你相同的角色数）。",
      "jimiaojimuYanxi": "掩袭：其他角色回合结束时，你可以移去1个“袭”标记，视为对其使用一张无距离限制的【杀】（此杀造成的伤害视为失去体力）。然后若“袭”标记数大于0，重复此流程直到其死亡。"
    }
  },
  "吕玲绮": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "群",
    "gender": "female",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "吕玲绮",
    "source": "https://wiki.biligame.com/sgs/%E5%90%95%E7%8E%B2%E7%BB%AE#经典版本",
    "displayName": "吕玲绮",
    "skills": {
      "lvlingqiGuowu": "帼武：出牌阶段开始时，你可以展示所有手牌，若包含的类别数不小于：1，你从弃牌堆中获得一张【杀】；2，你本阶段使用牌无距离限制；3，你本阶段使用【杀】或普通锦囊牌可以多指定至多两个目标。",
      "lvlingqiZhuangrong": "妆戎：觉醒技，一名角色的回合结束时，若你的手牌数或体力值为1，你减1点体力上限，将体力值回复至体力上限并将手牌摸至体力上限，然后你获得技能“神威”和“无双”。"
    }
  },
  "庞会": {
    "hp": 5,
    "startHp": 5,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "庞会",
    "source": "https://wiki.biligame.com/sgs/%E5%BA%9E%E4%BC%9A#经典版本",
    "displayName": "庞会",
    "skills": {
      "panghuiYiyong": "异勇：当你对其他角色造成伤害时，你可以与该角色同时弃置任意张牌。若你弃置的牌的点数之和：不大于其，你摸X张牌（X为该角色弃置的牌数+1）；不小于其，此伤害+1。",
      "panghuiSuchou": "夙仇：锁定技，出牌阶段开始时，你选择一项：1.失去1点体力；2.减1点体力上限；3.失去此技能。若你未选择失去此技能，你本阶段使用牌不能被其他角色响应。"
    }
  },
  "庞宏": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "蜀",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "庞宏",
    "source": "https://wiki.biligame.com/sgs/%E5%BA%9E%E5%AE%8F#经典版本",
    "displayName": "庞宏",
    "skills": {
      "panghongPingzhi": "评骘：转换技，出牌阶段限一次，你可以观看一名角色的手牌并展示其中一张，\n\n阳：你弃置此牌，视为其对你使用一张【火攻】，若未造成伤害，此技能本回合可再次发动；\n\n\n阴：若该角色可以使用此牌，其使用此牌，然后若此牌造成伤害，此技能本回合可再次发动。",
      "panghongGangjian": "刚简：锁定技，一名角色的回合结束时，若你本回合未受到过伤害，你摸X张牌（X为本回合被展示过的牌数，至多为5）。"
    }
  },
  "张虎": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "张虎",
    "source": "https://wiki.biligame.com/sgs/%E5%BC%A0%E8%99%8E#经典版本",
    "displayName": "张虎",
    "skills": {
      "zhanghuCuijian": "摧坚：出牌阶段限一次，你可以选择一名有手牌的角色，若其手牌中有【闪】，其将所有【闪】和防具牌交给你，然后你交给其等量的牌。",
      "zhanghuTongyuan": "同援：锁定技，①当你使用红色锦囊牌后，“摧坚”增加描述“若其没有【闪】，你摸两张牌”；\n\n②当你使用或打出红色基本牌后，你删去“摧坚”中“然后你交给其等量的牌”的描述。\n\n\n当以上两个效果均被触发后，你接下来使用红色普通锦囊牌不能被响应、使用红色基本牌可以额外指定一个目标。"
    }
  },
  "滕公主": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "吴",
    "gender": "female",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "滕公主",
    "source": "https://wiki.biligame.com/sgs/%E6%BB%95%E5%85%AC%E4%B8%BB#经典版本",
    "displayName": "滕公主",
    "skills": {
      "tenggongzhuXingchong": "幸宠：每轮开始时，你可以选择一个不大于X的非负整数（X为你的体力上限，至多为5），摸此数量张牌，然后你可以展示至多Y张手牌（Y为X减你选择的数，当你本轮失去一张以此法展示过的牌后，你摸两张牌）。",
      "tenggongzhuLiunian": "流年：锁定技，一名角色的回合结束时，若本回合牌堆进行过：第一次洗牌，你加1点体力上限；第二次洗牌，你回复1点体力，然后你的手牌上限+10。"
    }
  },
  "袁谭袁尚袁熙": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "袁谭袁尚袁熙",
    "source": "https://wiki.biligame.com/sgs/%E8%A2%81%E8%B0%AD%E8%A2%81%E5%B0%9A%E8%A2%81%E7%86%99#经典版本",
    "displayName": "袁谭袁尚袁熙",
    "skills": {
      "yuantanyuanshangyuanxiNeifa": "内伐：出牌阶段开始时，你可以摸三张牌，然后弃置一张牌。若你弃置的牌为基本牌/锦囊牌，你本阶段不能使用锦囊牌/基本牌、使用【杀】的次数上限+X且使用时可以额外选择一名角色为目标/使用普通锦囊牌时可以为此牌增加或减少一个目标。（X为你此次因此技能不能使用的手牌的数量且至多为5）"
    }
  },
  "赵统赵广": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "蜀",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "赵统赵广",
    "source": "https://wiki.biligame.com/sgs/%E8%B5%B5%E7%BB%9F%E8%B5%B5%E5%B9%BF#经典版本",
    "displayName": "赵统赵广",
    "skills": {
      "zhaotongzhaoguangYizan": "翊赞：你可以将两张牌（其中至少一张是基本牌）当任意一张基本牌使用或打出。",
      "zhaotongzhaoguangQingren": "青刃：结束阶段，你可以摸X张牌（X为你本回合发动“翊赞”的次数）。",
      "zhaotongzhaoguangLongyuan": "龙渊：觉醒技，一名角色的结束阶段，若你本局游戏发动过至少三次“翊赞”，你摸两张牌并回复1点体力，将“翊赞”中的“两张牌”修改为“一张牌”。"
    }
  },
  "黄舞蝶": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "蜀",
    "gender": "female",
    "series": "群英荟萃",
    "pack": "群英荟萃-芝兰玉树",
    "wikiPage": "黄舞蝶",
    "source": "https://wiki.biligame.com/sgs/%E9%BB%84%E8%88%9E%E8%9D%B6#经典版本",
    "displayName": "黄舞蝶",
    "skills": {
      "huangwudieShuangrui": "双锐：准备阶段，你可以视为使用一张无距离限制的【杀】。当此【杀】指定一名你攻击范围外/攻击范围内的角色为目标后，此【杀】不可被响应/造成的伤害+1，你本回合获得技能“狩星”/“铩雪”。",
      "huangwudieFuxie": "伏械：出牌阶段，你可以弃置一张武器牌或失去一个其他技能，令一名其他角色弃置两张牌。"
    }
  }
};
export const extraSkillTexts = {
  "神威": "神威：锁定技，①摸牌阶段，你多摸两张牌；\n\n②你的手牌上限+2。",
  "无双": "无双：锁定技，①当你使用【杀】指定一名角色为目标后，其需使用两张【闪】才能抵消；\n\n②当你使用【决斗】指定其他角色为目标后，或成为其他角色使用【决斗】的目标后，其每次响应需打出两张【杀】。",
  "狩星": "狩星：出牌阶段，你可以选择一名你攻击范围外的其他角色，将X张牌当一张不计入次数的【杀】对其使用（X为你计算与其的距离）。",
  "铩雪": "铩雪：当你对其他角色造成伤害后，你可以摸两张牌，然后弃置X张牌（X为你计算与其的距离）。"
};
