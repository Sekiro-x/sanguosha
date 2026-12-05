export const pack = "标准-灵心慧性";
export const heroes = {
  司马懿: {
    order: 2, hp: 3, kingdom: "魏", gender: "male",
    skills: {
      fankui: "反馈：受到伤害后，可获得来源的一张手牌或装备。",
      guicai: "鬼才：任一角色的判定生效前，可打出一张手牌替换判定牌。",
    },
  },
  郭嘉: {
    order: 6, hp: 3, kingdom: "魏", gender: "male",
    skills: {
      tiandu: "天妒：你的判定生效后，可获得判定牌。",
      yiji: "遗计：每受到一点伤害，可看牌堆顶两张牌并分给任意存活角色。",
    },
  },
  诸葛亮: {
    order: 11, hp: 3, kingdom: "蜀", gender: "male",
    skills: {
      guanxing: "观星：准备阶段可观看牌堆顶的牌，数量等于存活人数且至多五张。以任意顺序放回牌堆顶或底。",
      kongcheng: "空城：锁定技。没有手牌时，不能成为杀或决斗的目标。",
    },
  },
  吕蒙: {
    order: 17, hp: 4, kingdom: "吴", gender: "male",
    skills: {
      keji: "克己：若本回合出牌阶段没有使用或打出杀，可跳过弃牌阶段。",
    },
  },
  周瑜: {
    order: 19, hp: 3, kingdom: "吴", gender: "male",
    skills: {
      yingzi: "英姿：摸牌阶段可多摸一张。",
      fanjian: "反间：出牌阶段限一次，令另一角色猜一种花色，再获得并展示你的一张手牌。猜错则你对其造成一点伤害。",
    },
  },
  陆逊: {
    order: 21, hp: 3, kingdom: "吴", gender: "male",
    skills: {
      qianxun: "谦逊：锁定技。不能成为顺手牵羊和乐不思蜀的目标。",
      lianying: "连营：失去最后一张手牌时，可摸一张牌。",
    },
  },
  华佗: {
    order: 23, hp: 3, kingdom: "群", gender: "male",
    skills: {
      qingnang: "青囊：出牌阶段限一次，可弃一张手牌，令一名受伤的角色回复一点体力。",
      jijiu: "急救：回合外可将红色手牌或装备当桃使用。",
    },
  },
};
