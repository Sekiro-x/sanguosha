// Formally released BWIKI classic edition skill text.
export const heroes = {
  "SP孙策": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-往者可谏",
    "wikiPage": "SP孙策",
    "source": "https://wiki.biligame.com/sgs/SP%E5%AD%99%E7%AD%96#经典版本",
    "displayName": "SP孙策",
    "skills": {
      "spsunceLiantao": "连讨：出牌阶段开始时，你可以令一名其他角色在红色或黑色中选择一种颜色，你展示所有手牌，将此颜色的每张手牌依次当【决斗】对其使用（至多直到一方进入濒死状态），然后你摸X张牌（X为你以此法造成的伤害值数）。若其未因此受到伤害，你摸一张牌且于本回合：手牌上限+1，不能使用【杀】。"
    }
  },
  "SP甄姬": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "群",
    "gender": "female",
    "series": "群英荟萃",
    "pack": "群英荟萃-往者可谏",
    "wikiPage": "SP甄姬",
    "source": "https://wiki.biligame.com/sgs/SP%E7%94%84%E5%A7%AC#经典版本",
    "displayName": "SP甄姬",
    "skills": {
      "spzhenjiJijie": "己诫：锁定技，每回合各限一次，当其他角色于其回合外获得牌/回复体力后，你摸等量张牌/回复等量的体力。",
      "spzhenjiHuiji": "惠济：出牌阶段限一次，你可以令一名角色摸两张牌或使用牌堆中的一张装备牌。若其手牌数不小于存活角色数，视为其使用一张【五谷丰登】（亮出牌堆顶的牌改为亮出其手牌，且此牌结算后，其获得其余的牌）。"
    }
  },
  "SP赵云": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-往者可谏",
    "wikiPage": "SP赵云",
    "source": "https://wiki.biligame.com/sgs/SP%E8%B5%B5%E4%BA%91#经典版本",
    "displayName": "SP赵云",
    "skills": {
      "spzhaoyunLongdan": "龙胆：你可以将一张【杀】当【闪】、【闪】当【杀】使用或打出。",
      "spzhaoyunChongzhen": "冲阵：当你发动“龙胆”使用或打出一张手牌时，你可以获得对方的一张手牌或对对方造成1点伤害。若其因此失去了最后一张手牌或进入了濒死状态，你摸两张牌。"
    }
  },
  "SP马超": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-往者可谏",
    "wikiPage": "SP马超",
    "source": "https://wiki.biligame.com/sgs/SP%E9%A9%AC%E8%B6%85#经典版本",
    "displayName": "SP马超",
    "skills": {
      "spmachaoZhuiji": "追击：锁定技，当你对其他角色使用牌结算结束后，你本回合计算与其的距离视为1。",
      "spmachaoShichou": "誓仇：出牌阶段，你可以将一张牌当不计入次数的【杀】使用（每回合每种颜色限一次，且本回合仅能选择一名目标角色）。然后若此牌为红色/黑色，除非目标角色弃置一张装备牌/黑色手牌，否则其不能响应此【杀】。"
    }
  },
  "大乔小乔": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "吴",
    "gender": "female",
    "series": "群英荟萃",
    "pack": "群英荟萃-往者可谏",
    "wikiPage": "大乔小乔",
    "source": "https://wiki.biligame.com/sgs/%E5%A4%A7%E4%B9%94%E5%B0%8F%E4%B9%94#经典版本",
    "displayName": "大乔小乔",
    "skills": {
      "daqiaoxiaoqiaoXingwu": "星舞：弃牌阶段开始时，你可以将一张手牌置于你的武将牌上，称为“舞”。然后若“舞”的张数大于2，你可以移去三张“舞”，弃置一名其他角色装备区里的所有牌并对其造成X点伤害（X为此次移去的“舞”包含的花色数，若其为女性角色则改为1点伤害）。",
      "daqiaoxiaoqiaoLuoyan": "落雁：锁定技，若你的武将牌上有“舞”，你拥有技能“天香”和“流离”。"
    }
  }
};
export const extraSkillTexts = {
  "天香": "天香：当你受到伤害时，你可以弃置一张♥️手牌，防止此伤害，选择一名其他角色并选择一项：1.令其受到伤害来源对其造成的1点伤害并摸X张牌（X为其已损失的体力值，至多为5）；2.令其失去1点体力并获得你弃置的牌。",
  "流离": "流离：当你成为其他角色使用【杀】的目标时，你可以弃置一张牌，将此【杀】转移给你攻击范围内的另一名其他角色。"
};
