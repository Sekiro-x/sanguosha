export const pack = "标准-贤君明主";
export const heroes = {
  曹操: {
    order: 1, hp: 4, kingdom: "魏", gender: "male",
    skills: {
      jianxiong: "奸雄：受到伤害后，可获得造成此伤害的牌。",
      hujia: "护驾：主公技。需要闪时，可请其他魏将依次打出闪。",
    },
  },
  刘备: {
    order: 8, hp: 4, kingdom: "蜀", gender: "male",
    skills: {
      rende: "仁德：出牌阶段可将任意张手牌交给一名其他角色。本阶段以此法给出第二张时，回复一点体力。",
      jijiang: "激将：主公技。需要杀时，可请其他蜀将依次打出杀。",
    },
  },
  孙权: {
    order: 15, hp: 4, kingdom: "吴", gender: "male",
    skills: {
      zhiheng: "制衡：出牌阶段限一次，可弃任意张手牌或装备并摸等量的牌。",
      jiuyuan: "救援：主公技，锁定技。其他吴将对你使用桃时，回复值加一。",
    },
  },
};
