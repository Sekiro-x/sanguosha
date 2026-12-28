// Current formally released BWIKI edition.
export const heroes = {
  "刘晔": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "刘晔",
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E6%99%94#经典版本",
    "displayName": "刘晔",
    "skills": {
      "liuyePoyuan": "破垣：游戏开始时，或回合开始时，若你的装备区里没有【霹雳车】，则你可以将【霹雳车】置入你的装备区，否则你可以弃置一名其他角色的至多两张牌。",
      "liuyeHuace": "画策：出牌阶段限一次，你可以将一张手牌当任意一种普通锦囊牌使用（上一轮游戏中所有角色使用过的普通锦囊牌除外）。"
    }
  },
  "刘琦": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "刘琦",
    "source": "https://wiki.biligame.com/sgs/%E5%88%98%E7%90%A6#经典版本",
    "displayName": "刘琦",
    "skills": {
      "liuqiWenji": "问计：出牌阶段开始时，你可以令一名其他角色交给你一张牌，然后你本回合使用与此牌类别相同的牌不能被其他角色响应。",
      "liuqiTunjiang": "屯江：结束阶段，若你未于本回合的出牌阶段使用牌指定过其他角色为目标，你可以摸X张牌（X为全场势力数）。"
    }
  },
  "吕范": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "吴",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "吕范",
    "source": "https://wiki.biligame.com/sgs/%E5%90%95%E8%8C%83#经典版本",
    "displayName": "吕范",
    "skills": {
      "lvfanDiaodu": "调度：出牌阶段开始时，你可以获得距离1以内的一名角色装备区里的一张牌，将此牌交给另一名角色，然后该角色可以使用此牌。若其使用，则你摸一张牌，否则其摸一张牌。",
      "lvfanDiancai": "典财：其他角色的出牌阶段结束时，若你本阶段失去过至少体力值数张牌，你可以将手牌摸至体力上限（至多摸至五）。若如此做，你可以发动一次“调度”。"
    }
  },
  "杨弘": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "杨弘",
    "source": "https://wiki.biligame.com/sgs/%E6%9D%A8%E5%BC%98#经典版本",
    "displayName": "杨弘",
    "skills": {
      "yanghongJianji": "间计：出牌阶段限一次，你可以令至多X名相邻的角色各弃置一张牌（X为你的攻击范围），然后其中手牌数最多的角色可以视为对其中的另一名角色使用一张【杀】。",
      "yanghongYuanmo": "远谟：①结束阶段，若你的攻击范围内没有其他角色，你可以令你的攻击范围+1。\n\n②准备阶段，或当你受到伤害后，你可以选择一项：1.令你的攻击范围+1，若有角色因此进入你的攻击范围，你可以获得其中任意名角色的各一张牌；2.令你的攻击范围-1，摸两张牌。"
    }
  },
  "桓范": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "桓范",
    "source": "https://wiki.biligame.com/sgs/%E6%A1%93%E8%8C%83#经典版本",
    "displayName": "桓范",
    "skills": {
      "huanfanJianzheng": "谏诤：出牌阶段限一次，你可以观看一名其他角色的手牌，若其中有你可以使用的牌，你可以获得并使用其中一张。若此牌指定了其为目标，横置你与其的武将牌，然后其观看你的手牌。",
      "huanfanFumou": "腹谋：当你受到伤害后，你可以令至多X名角色从你开始依次选择一项（X为你已损失的体力值）：1.移动场上的一张牌；2.弃置所有手牌并摸两张牌；3.弃置装备区里的所有牌并回复1点体力。"
    }
  },
  "王允": {
    "hp": 4,
    "startHp": 4,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "王允",
    "source": "https://wiki.biligame.com/sgs/%E7%8E%8B%E5%85%81#经典版本",
    "displayName": "王允",
    "skills": {
      "wangyunLianji": "连计：出牌阶段限一次，你可以弃置一张手牌，选择一名其他角色，令其使用牌堆中的一张武器牌，然后该角色选择一项：1.对另一名其他角色使用一张【杀】，然后将武器牌交给其中一个目标；2.令你视为对其使用一张【杀】，然后将武器牌交给你。",
      "wangyunMoucheng": "谋逞：觉醒技，准备阶段，若你发动过“连计”且两个选项均被选择过，你失去技能“连计”，然后获得技能“矜功”。"
    }
  },
  "田丰": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "群",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "田丰",
    "source": "https://wiki.biligame.com/sgs/%E7%94%B0%E4%B8%B0#经典版本",
    "displayName": "田丰",
    "skills": {
      "tianfengSijian": "死谏：当你失去最后的手牌时，你可以弃置一名其他角色的一张牌。",
      "tianfengSuishi": "随势：锁定技，①当其他角色受到伤害进入濒死状态时，若伤害来源与你势力相同，你摸一张牌；\n\n②当其他角色死亡时，若其与你势力相同，你弃置至少一张手牌。"
    }
  },
  "程昱": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "程昱",
    "source": "https://wiki.biligame.com/sgs/%E7%A8%8B%E6%98%B1#经典版本",
    "displayName": "程昱",
    "skills": {
      "chengyuShefu": "设伏：①结束阶段，你可以记录一个未被记录的非装备牌的牌名并扣置一张牌，称为“伏兵”；\n\n②你的回合外，当其他角色使用手牌时，你可以移去一张与之牌名相同的“伏兵”，取消所有目标。若此时为其回合内，其本回合所有技能失效。",
      "chengyuBenyu": "贲育：当你受到伤害后，你可以选择一项：1.将手牌摸至X张（至多摸至五）；2.弃置至少X+1张牌，对伤害来源造成1点伤害（X为伤害来源的手牌数）。"
    }
  },
  "蒋干": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "蒋干",
    "source": "https://wiki.biligame.com/sgs/%E8%92%8B%E5%B9%B2#经典版本",
    "displayName": "蒋干",
    "skills": {
      "jiangganWeicheng": "伪诚：当你交给其他角色手牌后，或你的手牌被其他角色获得后，若你的手牌数小于体力值，你可以摸一张牌。",
      "jiangganDaoshu": "盗书：出牌阶段限一次，你可以选择一种花色，获得其他角色的一张手牌。若此牌与你选择的花色：相同，你对其造成1点伤害且此技能视为未发动过；不同，你交给该角色一张其他花色的手牌（若没有需展示所有手牌）。"
    }
  },
  "赵昂": {
    "hp": 4,
    "startHp": 3,
    "kingdom": "魏",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "赵昂",
    "source": "https://wiki.biligame.com/sgs/%E8%B5%B5%E6%98%82#经典版本",
    "displayName": "赵昂",
    "skills": {
      "zhaoangZhongjie": "忠节：每轮限一次，当一名角色失去体力进入濒死状态时，你可以令其回复1点体力并摸一张牌。",
      "zhaoangSushou": "夙守：一名角色的出牌阶段开始时，若其手牌数是全场唯一最多的，你可以失去1点体力，摸X张牌（X为你已损失的体力值）。若该角色不为你，你观看其一半数量的手牌（向下取整），且可以用至多X张手牌替换其中等量的牌。"
    }
  },
  "郤正": {
    "hp": 3,
    "startHp": 3,
    "kingdom": "蜀",
    "gender": "male",
    "series": "群英荟萃",
    "pack": "群英荟萃-计将安出",
    "wikiPage": "郤正",
    "source": "https://wiki.biligame.com/sgs/%E9%83%A4%E6%AD%A3#经典版本",
    "displayName": "郤正",
    "skills": {
      "xizhengDanyi": "耽意：当你使用牌指定目标后，若此牌与你使用的上一张牌有相同的目标，你可以摸X张牌（X为相同的目标数）。",
      "xizhengWencan": "文灿：出牌阶段限一次，你可以令至多两名体力值不同的其他角色依次选择一项：1.弃置两张花色不同的牌；2.令你本回合对其使用牌无距离与次数限制。"
    }
  }
};
export const extraSkillTexts = {
  "矜功": "矜功：出牌阶段限一次，你可以将一张【杀】或装备牌当普通锦囊牌使用（三选一）。"
};
