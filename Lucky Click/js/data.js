/**
 * js/data.js
 * =========================================================
 * 《Lucky Click》集中數值設定檔
 * 規格鐵則：所有遊戲數值、怪物、素材、裝備、技能、配方與機率權重
 *           皆集中管理於此檔案，方便透過管理員模式測試後調整平衡。
 * =========================================================
 */

/** 遊戲基礎常數與玩家初始數值 */
export const GAME_CONSTANTS = {
  BASE_PLAYER_HP: 100,        // 玩家裸裝基礎最大生命值
  BASE_PLAYER_MP: 100,        // 玩家地牢基礎最大魔力值
  BASE_MP_REGEN_PER_TURN: 12, // 地牢每回合自動回復魔力值
  BASE_CRIT_CHANCE: 0.05,     // 玩家基礎暴擊率（5%）
  BASE_CRIT_DAMAGE: 1.5,      // 玩家基礎暴擊倍率（150%）
  MAX_ZONE_LEVEL: 15,         // 各區域最高等級上限
  ADMIN_PASSWORD: 'Hoshino_A_', // 管理員模式驗證密碼
};

/**
 * 各等級所需經驗值表（索引 1 代表 Lv.1 升至 Lv.2 所需經驗）
 * 平衡錨點：前期約 10～15 次行動升 1 等，後期平滑遞增。
 */
export const LEVEL_EXP_REQUIREMENTS = {
  1: 120,
  2: 260,
  3: 480,
  4: 800,
  5: 1250,
  6: 1850,
  7: 2650,
  8: 3700,
  9: 5000,
  10: 6600,
  11: 8600,
  12: 11000,
  13: 14000,
  14: 17500,
  15: 0, // 已達最高等級
};

/** 四大區域基本設定 */
export const ZONES = {
  hunting: { id: 'hunting', name: '狩獵', icon: '🏹', maxLevel: 15 },
  mining: { id: 'mining', name: '礦業', icon: '⛏️', maxLevel: 15 },
  fishing: { id: 'fishing', name: '漁業', icon: '🎣', maxLevel: 15 },
  dungeon: { id: 'dungeon', name: '地牢', icon: '🏰', maxLevel: 15 },
};

/**
 * 所有物品／素材／晶石定義（倉庫統一索引）
 * category: 'hunting' | 'mining' | 'fishing' | 'crystal' | 'dungeon' | 'bait' | 'special'
 * rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic'
 */
export const ITEMS = {
  // --- 狩獵一般掉落物與菁英掉落物 ---
  rotten_flesh: {
    id: 'rotten_flesh', name: '腐肉', icon: '🥩',
    category: 'hunting', rarity: 'common',
    desc: '殭屍掉落的基礎狩獵素材，可用於鍛造初階武器。',
  },
  zombie_heart: {
    id: 'zombie_heart', name: '殭屍之心', icon: '🫀',
    category: 'hunting', rarity: 'rare',
    desc: '菁英殭屍掉落的稀有核心，可延伸鍛造菁英武器。',
  },
  bone_shard: {
    id: 'bone_shard', name: '碎骨', icon: '🦴',
    category: 'hunting', rarity: 'common',
    desc: '骷髏掉落的堅硬骨片，適合製作高暴擊武器。',
  },
  skull_crest: {
    id: 'skull_crest', name: '骷髏王冠紋章', icon: '💀',
    category: 'hunting', rarity: 'rare',
    desc: '菁英骷髏掉落的稀有著色紋章。',
  },
  wolf_fang: {
    id: 'wolf_fang', name: '惡狼尖牙', icon: '🦷',
    category: 'hunting', rarity: 'uncommon',
    desc: '惡狼掉落的銳利犬齒。',
  },
  alpha_pelt: {
    id: 'alpha_pelt', name: '狼王銀毛皮', icon: '🐺',
    category: 'hunting', rarity: 'epic',
    desc: '菁英惡狼掉落的稀有毛皮，散發野性氣息。',
  },
  blood_vial: {
    id: 'blood_vial', name: '凝血瓶', icon: '🩸',
    category: 'hunting', rarity: 'rare',
    desc: '吸血鬼掉落的暗紅血液精華。',
  },
  crimson_core: {
    id: 'crimson_core', name: '猩紅魔核', icon: '🔮',
    category: 'hunting', rarity: 'legendary',
    desc: '菁英吸血鬼掉落的稀世魔核，蘊含強大夜之力。',
  },

  // --- 礦業礦物與稀有特殊材料 ---
  iron_ore: {
    id: 'iron_ore', name: '鐵礦', icon: '🪨',
    category: 'mining', rarity: 'common',
    desc: '最常見的基礎金屬礦物，用於製作鐵製裝備。',
  },
  gold_ore: {
    id: 'gold_ore', name: '金礦', icon: '🪙',
    category: 'mining', rarity: 'uncommon',
    desc: '閃耀金色光澤的稀有金屬，兼具防禦與採礦效率。',
  },
  diamond_ore: {
    id: 'diamond_ore', name: '鑽石礦', icon: '💎',
    category: 'mining', rarity: 'rare',
    desc: '極為堅硬的寶石礦物，是進階鎧甲的核心材料。',
  },
  mithril_crystal: {
    id: 'mithril_crystal', name: '秘銀水晶', icon: '🔷',
    category: 'mining', rarity: 'epic',
    desc: '礦業 Lv.7 解鎖的高階魔導礦物，蘊含純淨魔力。',
  },
  emerald: {
    id: 'emerald', name: '翡翠', icon: '💚',
    category: 'special', rarity: 'epic',
    desc: '礦脈中罕見的幸運寶石，蒐集 3 顆可開啟 1 次「矮人寶箱」。',
  },
  sky_iron: {
    id: 'sky_iron', name: '天鐵', icon: '☄️',
    category: 'special', rarity: 'mythic',
    desc: '矮人寶箱極低機率產出的天外神鐵，用於打造最終畢業鎧甲。',
  },

  // --- 漁業漁獲、魚竿升級素材與魚餌 ---
  small_fish: {
    id: 'small_fish', name: '銀鱗小魚', icon: '🐟',
    category: 'fishing', rarity: 'common',
    desc: '海岸常見的小魚，可在倉庫合成基礎魚餌。',
  },
  tropical_fish: {
    id: 'tropical_fish', name: '珊瑚熱帶魚', icon: '🐠',
    category: 'fishing', rarity: 'uncommon',
    desc: '色彩鮮豔的魚種，可合成中階加速魚餌。',
  },
  deep_squid: {
    id: 'deep_squid', name: '深海墨魚', icon: '🦑',
    category: 'fishing', rarity: 'rare',
    desc: '棲息於深水區的稀有漁獲，可合成高階誘魚餌料。',
  },
  rod_upgrade_part: {
    id: 'rod_upgrade_part', name: '強化釣線軸', icon: '🧵',
    category: 'fishing', rarity: 'rare',
    desc: '拉竿時額外獲得的魚竿升級素材，用於鍛造更高階魚竿。',
  },

  // --- 魚餌（裝備後縮短上鉤等待時間） ---
  bait_basic: {
    id: 'bait_basic', name: '簡易魚餌', icon: '🪱',
    category: 'bait', rarity: 'common',
    desc: '裝備後縮短 20% 魚類上鉤等待時間。',
    waitReduction: 0.20,
  },
  bait_fine: {
    id: 'bait_fine', name: '芳香魚餌', icon: '🍤',
    category: 'bait', rarity: 'uncommon',
    desc: '裝備後縮短 35% 魚類上鉤等待時間。',
    waitReduction: 0.35,
  },
  bait_master: {
    id: 'bait_master', name: '深海秘餌', icon: '✨',
    category: 'bait', rarity: 'rare',
    desc: '裝備後縮短 50% 魚類上鉤等待時間。',
    waitReduction: 0.50,
  },

  // --- 海怪掉落屬性晶石（用於解鎖與提升技能熟練度） ---
  crystal_ice_1: {
    id: 'crystal_ice_1', name: '初階冰霜晶石', icon: '❄️',
    category: 'crystal', rarity: 'uncommon', element: 'ice', masteryExp: 10,
    desc: '低級冰精靈掉落。吸收可解鎖或強化「冰霜新星」熟練度（+10）。',
  },
  crystal_ice_2: {
    id: 'crystal_ice_2', name: '中階冰霜晶石', icon: '🧊',
    category: 'crystal', rarity: 'rare', element: 'ice', masteryExp: 25,
    desc: '中級冰精靈掉落。吸收可提升「冰霜新星」熟練度（+25）。',
  },
  crystal_ice_3: {
    id: 'crystal_ice_3', name: '高階極寒晶石', icon: '💠',
    category: 'crystal', rarity: 'epic', element: 'ice', masteryExp: 60,
    desc: '高級冰精靈掉落。吸收可大幅提升「冰霜新星」熟練度（+60）。',
  },

  crystal_fire_1: {
    id: 'crystal_fire_1', name: '初階烈焰晶石', icon: '🔥',
    category: 'crystal', rarity: 'uncommon', element: 'fire', masteryExp: 10,
    desc: '低級火蛇掉落。吸收可解鎖或強化「炎爆衝擊」熟練度（+10）。',
  },
  crystal_fire_2: {
    id: 'crystal_fire_2', name: '中階烈焰晶石', icon: '🌋',
    category: 'crystal', rarity: 'rare', element: 'fire', masteryExp: 25,
    desc: '中級火蛇掉落。吸收可提升「炎爆衝擊」熟練度（+25）。',
  },
  crystal_fire_3: {
    id: 'crystal_fire_3', name: '高階熾炎晶石', icon: '☄️',
    category: 'crystal', rarity: 'epic', element: 'fire', masteryExp: 60,
    desc: '高級火蛇掉落。吸收可大幅提升「炎爆衝擊」熟練度（+60）。',
  },

  crystal_thunder_1: {
    id: 'crystal_thunder_1', name: '初階雷電晶石', icon: '⚡',
    category: 'crystal', rarity: 'uncommon', element: 'thunder', masteryExp: 10,
    desc: '低級閃電蜥蜴掉落。吸收可解鎖或強化「雷霆萬鈞」熟練度（+10）。',
  },
  crystal_thunder_2: {
    id: 'crystal_thunder_2', name: '中階雷電晶石', icon: '🌩️',
    category: 'crystal', rarity: 'rare', element: 'thunder', masteryExp: 25,
    desc: '中級閃電蜥蜴掉落。吸收可提升「雷霆萬鈞」熟練度（+25）。',
  },
  crystal_thunder_3: {
    id: 'crystal_thunder_3', name: '高階天雷晶石', icon: '🌟',
    category: 'crystal', rarity: 'epic', element: 'thunder', masteryExp: 60,
    desc: '高級閃電蜥蜴掉落。吸收可大幅提升「雷霆萬鈞」熟練度（+60）。',
  },

  // --- 地牢強化與武器進化素材 ---
  dungeon_enhance_stone: {
    id: 'dungeon_enhance_stone', name: '地牢淬火石', icon: '🔨',
    category: 'dungeon', rarity: 'rare',
    desc: '用於強化地牢專屬武器的基礎傷害（每次 +2%，進化後保留）。',
  },
  evo_mat_f1: {
    id: 'evo_mat_f1', name: '余燼核心', icon: '🜂',
    category: 'dungeon', rarity: 'epic',
    desc: '地牢第 1 層戰利品稀有機率掉落，用於將「苗火匕首」進化為「野火短劍」。',
  },
  evo_mat_f2: {
    id: 'evo_mat_f2', name: '狂焰結晶', icon: '🔥',
    category: 'dungeon', rarity: 'epic',
    desc: '地牢第 2 層戰利品稀有機率掉落，用於將「野火短劍」進化為「烈火長劍」。',
  },
  evo_mat_f3: {
    id: 'evo_mat_f3', name: '熔岩心臟', icon: '🌋',
    category: 'dungeon', rarity: 'legendary',
    desc: '地牢第 3 層戰利品稀有機率掉落，用於將「烈火長劍」進化為「熾火重劍」。',
  },
  evo_mat_f4: {
    id: 'evo_mat_f4', name: '獄火之魂', icon: '👑',
    category: 'dungeon', rarity: 'mythic',
    desc: '地牢第 4 層戰利品稀有機率掉落，用於將「熾火重劍」進化為「獄火巨劍」。',
  },
};

/* =========================================================
   區域一：狩獵（Hunting）設定
   ========================================================= */

/** 狩獵等級對地牢的加成設定 */
export const HUNTING_CONFIG = {
  maxActiveMonsters: 4,         // 畫面上同時顯示的怪物數量
  respawnDelayMs: 900,          // 擊殺後重新生成的冷卻時間（毫秒）
  eliteUnlockLevel: 4,          // 菁英狩獵解鎖等級
  elitePityThreshold: 50,       // 菁英保底起算擊殺數（達 50 隻後，第 51 隻起累加）
  elitePityStepChance: 0.02,    // 超過門檻後每隻增加的菁英機率（2%）
  eliteMaxChance: 1.0,          // 菁英生成機率上限（100%）
  dungeonDamagePerLevel: 0.03,  // 每級狩獵增加地牢傷害（+3%）
  rareDropPerLevel: 0.02,       // 每級狩獵增加稀有掉落率（+2%）
};

/** 狩獵怪物定義表 */
export const HUNTING_MONSTERS = {
  zombie: {
    id: 'zombie',
    name: '殭屍',
    icon: '🧟',
    unlockLevel: 1,
    hp: 35,
    exp: 12,
    normalDrop: { itemId: 'rotten_flesh', min: 1, max: 2, chance: 1.0 },
    elite: {
      name: '腐化巨屍（菁英）',
      icon: '🧟‍♂️',
      hp: 160,
      exp: 65,
      rareDrop: { itemId: 'zombie_heart', min: 1, max: 1, chance: 1.0 },
    },
  },
  skeleton: {
    id: 'skeleton',
    name: '骷髏',
    icon: '💀',
    unlockLevel: 3,
    hp: 95,
    exp: 26,
    normalDrop: { itemId: 'bone_shard', min: 1, max: 3, chance: 1.0 },
    elite: {
      name: '白骨領主（菁英）',
      icon: '☠️',
      hp: 420,
      exp: 140,
      rareDrop: { itemId: 'skull_crest', min: 1, max: 1, chance: 1.0 },
    },
  },
  wolf: {
    id: 'wolf',
    name: '惡狼',
    icon: '🐺',
    unlockLevel: 5,
    hp: 240,
    exp: 58,
    normalDrop: { itemId: 'wolf_fang', min: 1, max: 3, chance: 1.0 },
    elite: {
      name: '銀月狼王（菁英）',
      icon: '🦊',
      hp: 1050,
      exp: 310,
      rareDrop: { itemId: 'alpha_pelt', min: 1, max: 1, chance: 1.0 },
    },
  },
  vampire: {
    id: 'vampire',
    name: '吸血鬼',
    icon: '🧛',
    unlockLevel: 7,
    hp: 620,
    exp: 130,
    normalDrop: { itemId: 'blood_vial', min: 1, max: 2, chance: 1.0 },
    elite: {
      name: '血族親王（菁英）',
      icon: '🦇',
      hp: 2800,
      exp: 700,
      rareDrop: { itemId: 'crimson_core', min: 1, max: 1, chance: 1.0 },
    },
  },
};

/* =========================================================
   區域二：礦業（Mining）設定
   ========================================================= */

/** 礦業核心參數 */
export const MINING_CONFIG = {
  emeraldUnlockLevel: 5,         // 翡翠保底與矮人寶箱解鎖等級
  emeraldPityDenominator: 250,   // 翡翠機率公式：1 / (250 - 已挖掘數量)，達 249 次必出
  emeraldPerDwarfChest: 3,       // 開啟 1 次矮人寶箱所需翡翠數量
  skyIronBaseChance: 0.015,      // 矮人寶箱天鐵基礎掉落率（1.5%）
  skyIronChancePerLevel: 0.005,  // 每級礦業額外增加的天鐵掉落率（+0.5%）
  skyIronMaxChance: 0.15,        // 天鐵掉落率上限（15%）
};

/**
 * 礦物階級與基礎數值
 * baseWeight：Lv.1 初始生成權重（總和 100 -> 鐵 90% / 金 9% / 鑽石 1%）
 * weightGrowthPerLevel：每升 1 級礦業增加的權重（讓高階礦物隨等級提升出現機率）
 */
export const MINING_ORES = {
  iron_ore: {
    id: 'iron_ore',
    itemId: 'iron_ore',
    name: '鐵礦',
    icon: '🪨',
    unlockLevel: 1,
    mineTimeSec: 2,
    exp: 10,
    baseWeight: 90,
    weightGrowthPerLevel: 0,
  },
  gold_ore: {
    id: 'gold_ore',
    itemId: 'gold_ore',
    name: '金礦',
    icon: '🪙',
    unlockLevel: 1,
    mineTimeSec: 4,
    exp: 24,
    baseWeight: 9,
    weightGrowthPerLevel: 3,
  },
  diamond_ore: {
    id: 'diamond_ore',
    itemId: 'diamond_ore',
    name: '鑽石礦',
    icon: '💎',
    unlockLevel: 1,
    mineTimeSec: 6,
    exp: 55,
    baseWeight: 1,
    weightGrowthPerLevel: 1.5,
  },
  mithril_crystal: {
    id: 'mithril_crystal',
    itemId: 'mithril_crystal',
    name: '秘銀水晶',
    icon: '🔷',
    unlockLevel: 7,
    mineTimeSec: 8,
    exp: 140,
    baseWeight: 6,
    weightGrowthPerLevel: 2.2,
  },
};

/** 矮人寶箱掉落設定 */
export const DWARF_CHEST_LOOT = {
  guaranteedOres: [
    { itemId: 'iron_ore', min: 12, max: 24, unlockLevel: 1 },
    { itemId: 'gold_ore', min: 6, max: 14, unlockLevel: 1 },
    { itemId: 'diamond_ore', min: 3, max: 8, unlockLevel: 1 },
    { itemId: 'mithril_crystal', min: 2, max: 6, unlockLevel: 7 },
  ],
  bonusExp: 180,
};

/* =========================================================
   區域三：漁業（Fishing）設定
   ========================================================= */

/** 漁業核心參數 */
export const FISHING_CONFIG = {
  baseWaitMinSec: 3.0,            // 基礎最短上鉤時間（秒）
  baseWaitMaxSec: 6.0,            // 基礎最長上鉤時間（秒）
  baseSeaCreatureChance: 0.10,    // 基礎海怪出現機率（10%）
  rodUpgradeDropChance: 0.18,     // 拉竿時獨立額外獲得魚竿升級素材的機率（18%）
};

/** 漁業等級與地牢藥水攜帶上限連動表（Lv.1 起為 2 瓶，於 2/3/4/5/7 逐步提升） */
export const FISHING_POTION_CAPS = {
  1: 2,
  2: 3,
  3: 4,
  4: 5,
  5: 6,
  7: 7,
};

/** 一般漁獲池 */
export const FISHING_CATCHES = [
  { itemId: 'small_fish', name: '銀鱗小魚', icon: '🐟', unlockLevel: 1, exp: 12, weight: 65 },
  { itemId: 'tropical_fish', name: '珊瑚熱帶魚', icon: '🐠', unlockLevel: 2, exp: 26, weight: 25 },
  { itemId: 'deep_squid', name: '深海墨魚', icon: '🦑', unlockLevel: 5, exp: 60, weight: 10 },
];

/**
 * 海怪定義表
 * 種類：冰精靈（ice）、火蛇（fire）、閃電蜥蜴（thunder）
 * 階級解鎖：Lv.1 低級 -> Lv.4 中級 -> Lv.7 高級
 */
export const SEA_CREATURES = [
  // --- 低級海怪（Lv.1） ---
  {
    id: 'ice_sprite_1', name: '低級冰精靈', icon: '❄️',
    element: 'ice', tier: 1, unlockLevel: 1, exp: 30,
    dropCrystalId: 'crystal_ice_1',
  },
  {
    id: 'fire_snake_1', name: '低級火蛇', icon: '🐍',
    element: 'fire', tier: 1, unlockLevel: 1, exp: 30,
    dropCrystalId: 'crystal_fire_1',
  },
  {
    id: 'thunder_lizard_1', name: '低級閃電蜥蜴', icon: '🦎',
    element: 'thunder', tier: 1, unlockLevel: 1, exp: 30,
    dropCrystalId: 'crystal_thunder_1',
  },
  // --- 中級海怪（Lv.4） ---
  {
    id: 'ice_sprite_2', name: '中級冰精靈', icon: '🧊',
    element: 'ice', tier: 2, unlockLevel: 4, exp: 75,
    dropCrystalId: 'crystal_ice_2',
  },
  {
    id: 'fire_snake_2', name: '中級火蛇', icon: '🔥',
    element: 'fire', tier: 2, unlockLevel: 4, exp: 75,
    dropCrystalId: 'crystal_fire_2',
  },
  {
    id: 'thunder_lizard_2', name: '中級閃電蜥蜴', icon: '⚡',
    element: 'thunder', tier: 2, unlockLevel: 4, exp: 75,
    dropCrystalId: 'crystal_thunder_2',
  },
  // --- 高級海怪（Lv.7） ---
  {
    id: 'ice_sprite_3', name: '高級冰精靈', icon: '💠',
    element: 'ice', tier: 3, unlockLevel: 7, exp: 180,
    dropCrystalId: 'crystal_ice_3',
  },
  {
    id: 'fire_snake_3', name: '高級火蛇', icon: '🌋',
    element: 'fire', tier: 3, unlockLevel: 7, exp: 180,
    dropCrystalId: 'crystal_fire_3',
  },
  {
    id: 'thunder_lizard_3', name: '高級閃電蜥蜴', icon: '🌩️',
    element: 'thunder', tier: 3, unlockLevel: 7, exp: 180,
    dropCrystalId: 'crystal_thunder_3',
  },
];

/** 魚竿定義表 */
export const FISHING_RODS = {
  wooden_rod: {
    id: 'wooden_rod', name: '基礎木竿', icon: '🎣', rarity: 'common',
    waitReduction: 0.00,       // 縮短上鉤時間比例
    seaCreatureBonus: 0.00,    // 額外海怪出現機率
    desc: '新手漁夫的基本木製魚竿。',
  },
  reinforced_rod: {
    id: 'reinforced_rod', name: '韌絲釣竿', icon: '🪵', rarity: 'uncommon',
    waitReduction: 0.15,
    seaCreatureBonus: 0.05,
    desc: '縮短 15% 上鉤時間，海怪出現機率 +5%。',
  },
  prism_rod: {
    id: 'prism_rod', name: '海晶釣竿', icon: '🔱', rarity: 'rare',
    waitReduction: 0.28,
    seaCreatureBonus: 0.12,
    desc: '縮短 28% 上鉤時間，海怪出現機率 +12%。',
  },
  abyssal_rod: {
    id: 'abyssal_rod', name: '深淵秘銀竿', icon: '🌌', rarity: 'epic',
    waitReduction: 0.40,
    seaCreatureBonus: 0.20,
    desc: '縮短 40% 上鉤時間，海怪出現機率 +20%。',
  },
};

/* =========================================================
   裝備系統：武器、鎧甲與主動技能
   ========================================================= */

/**
 * 武器定義表
 * - 1 把新手武器 + 8 把狩獵武器（4 一般 + 4 菁英延伸） + 5 把地牢進化鏈武器
 * - bonusVs: { monsterType: 倍率加成 }，例如 { zombie: 0.25 } 表示對殭屍（含地牢變體）傷害 +25%
 */
export const WEAPONS = {
  starter_sword: {
    id: 'starter_sword', name: '生鏽短劍', icon: '🗡️',
    category: 'starter', rarity: 'common',
    atk: 6, critChance: 0.05, critDamage: 1.5,
    bonusVs: {},
    desc: '冒險者最初的武器，勉強能對付低階怪物。',
  },

  // --- 狩獵武器（共 8 把） ---
  zombie_cleaver: {
    id: 'zombie_cleaver', name: '獵屍砍刀', icon: '🔪',
    category: 'hunting', rarity: 'common',
    atk: 20, critChance: 0.10, critDamage: 1.65,
    bonusVs: { zombie: 0.30 },
    desc: '以腐肉與精鐵淬煉的砍刀，對殭屍傷害 +30%。',
  },
  zombie_elite_blade: {
    id: 'zombie_elite_blade', name: '腐核破滅刃', icon: '⚔️',
    category: 'hunting', rarity: 'rare',
    atk: 48, critChance: 0.16, critDamage: 1.85,
    bonusVs: { zombie: 0.65 },
    desc: '鑲嵌殭屍之心的菁英武器，對殭屍傷害 +65%。',
  },
  skeleton_reaver: {
    id: 'skeleton_reaver', name: '碎骨長弓刃', icon: '🏹',
    category: 'hunting', rarity: 'uncommon',
    atk: 38, critChance: 0.22, critDamage: 1.90,
    bonusVs: { skeleton: 0.35 },
    desc: '高暴擊特化的骨質武器，對骷髏傷害 +35%。',
  },
  skeleton_elite_scythe: {
    id: 'skeleton_elite_scythe', name: '王冠冥骨鐮', icon: '💀',
    category: 'hunting', rarity: 'epic',
    atk: 92, critChance: 0.30, critDamage: 2.15,
    bonusVs: { skeleton: 0.70 },
    desc: '蘊含白骨領主之力的鐮刀，對骷髏傷害 +70%。',
  },
  wolf_claw_blade: {
    id: 'wolf_claw_blade', name: '狼牙雙刃', icon: '🐾',
    category: 'hunting', rarity: 'rare',
    atk: 85, critChance: 0.25, critDamage: 2.00,
    bonusVs: { wolf: 0.40 },
    desc: '以惡狼尖牙鍛造的快刃，對惡狼傷害 +40%。',
  },
  wolf_elite_greatsword: {
    id: 'wolf_elite_greatsword', name: '銀月狂狼劍', icon: '🐺',
    category: 'hunting', rarity: 'epic',
    atk: 195, critChance: 0.32, critDamage: 2.30,
    bonusVs: { wolf: 0.80 },
    desc: '披覆狼王銀毛的猛烈大劍，對惡狼傷害 +80%。',
  },
  vampire_rapier: {
    id: 'vampire_rapier', name: '血影細劍', icon: '🩸',
    category: 'hunting', rarity: 'epic',
    atk: 185, critChance: 0.28, critDamage: 2.25,
    bonusVs: { vampire: 0.45 },
    desc: '以凝血精華淬鋒的刺劍，對吸血鬼傷害 +45%。',
  },
  vampire_elite_lance: {
    id: 'vampire_elite_lance', name: '猩紅審判槍', icon: '🔱',
    category: 'hunting', rarity: 'legendary',
    atk: 390, critChance: 0.38, critDamage: 2.60,
    bonusVs: { vampire: 0.95 },
    desc: '狩獵區巔峰菁英武器，對吸血鬼傷害 +95%。',
  },

  // --- 地牢武器進化鏈（5 把） ---
  ember_dagger: {
    id: 'ember_dagger', name: '苗火匕首', icon: '🔥',
    category: 'dungeon', rarity: 'uncommon',
    atk: 34, critChance: 0.15, critDamage: 1.80,
    bonusVs: {},
    nextEvolution: 'wildfire_shortsword',
    desc: '初次通關地牢第 1 層的紀念武器，強化加成於進化後保留。',
  },
  wildfire_shortsword: {
    id: 'wildfire_shortsword', name: '野火短劍', icon: '🗡️',
    category: 'dungeon', rarity: 'rare',
    atk: 82, critChance: 0.22, critDamage: 2.00,
    bonusVs: {},
    nextEvolution: 'blaze_longsword',
    desc: '由苗火匕首進化而成，劍身纏繞不滅野火。',
  },
  blaze_longsword: {
    id: 'blaze_longsword', name: '烈火長劍', icon: '⚔️',
    category: 'dungeon', rarity: 'epic',
    atk: 175, critChance: 0.28, critDamage: 2.25,
    bonusVs: {},
    nextEvolution: 'inferno_heavy_sword',
    desc: '烈焰奔騰的試煉長劍，足以斬裂中層地牢魔物。',
  },
  inferno_heavy_sword: {
    id: 'inferno_heavy_sword', name: '熾火重劍', icon: '🛡️',
    category: 'dungeon', rarity: 'legendary',
    atk: 350, critChance: 0.34, critDamage: 2.50,
    bonusVs: {},
    nextEvolution: 'hellfire_greatsword',
    desc: '沉重而熾熱的巨型重劍，每一擊皆伴隨爆炎。',
  },
  hellfire_greatsword: {
    id: 'hellfire_greatsword', name: '獄火巨劍', icon: '👑',
    category: 'dungeon', rarity: 'mythic',
    atk: 620, critChance: 0.42, critDamage: 2.85,
    bonusVs: {},
    nextEvolution: null,
    desc: '地牢武器最終進化型態，燃盡一切深淵的傳說之劍。',
  },
};

/**
 * 鎧甲定義表（5 套）
 * fastMineOreId: 挖掘該礦物所需時間減半；'all' 代表所有礦物皆減半
 */
export const ARMORS = {
  iron_armor: {
    id: 'iron_armor', name: '鐵礦鎧甲', icon: '🛡️',
    rarity: 'common', hp: 90, def: 14,
    fastMineOreId: 'iron_ore',
    desc: '提供基礎防護，並使「鐵礦」挖掘時間減半。',
  },
  gold_armor: {
    id: 'gold_armor', name: '金礦鎧甲', icon: '👑',
    rarity: 'uncommon', hp: 210, def: 30,
    fastMineOreId: 'gold_ore',
    desc: '華麗且實用的護甲，並使「金礦」挖掘時間減半。',
  },
  diamond_armor: {
    id: 'diamond_armor', name: '鑽石鎧甲', icon: '💎',
    rarity: 'rare', hp: 440, def: 60,
    fastMineOreId: 'diamond_ore',
    desc: '堅不可摧的寶石戰甲，並使「鑽石礦」挖掘時間減半。',
  },
  mithril_armor: {
    id: 'mithril_armor', name: '秘銀鎧甲', icon: '🔷',
    rarity: 'epic', hp: 820, def: 105,
    fastMineOreId: 'mithril_crystal',
    desc: '魔導秘銀編織的聖甲，並使「秘銀水晶」挖掘時間減半。',
  },
  sky_iron_armor: {
    id: 'sky_iron_armor', name: '天鐵神鎧', icon: '☄️',
    rarity: 'mythic', hp: 1450, def: 170,
    fastMineOreId: 'all',
    desc: '以天外神鐵鍛造的最終畢業鎧甲，所有礦物挖掘時間皆減半！',
  },
};

/**
 * 地牢主動技能定義（對應冰 / 火 / 雷屬性晶石）
 * 透過吸收晶石累積熟練度經驗，每升 1 級熟練度提升傷害倍率，並在特定等級降低魔力消耗與冷卻
 */
export const SKILLS = {
  ice: {
    id: 'ice', name: '冰霜新星', icon: '❄️',
    element: 'ice',
    baseMultiplier: 1.85,          // 基礎技能傷害倍率（相對於武器普攻）
    multiplierPerMastery: 0.12,    // 每級熟練度增加倍率
    baseMpCost: 24,                // 基礎魔力消耗
    mpReductionPer3Levels: 2,      // 每 3 級熟練度減少魔力消耗
    minMpCost: 12,
    baseCooldown: 3,               // 基礎冷卻回合數
    cdReductionAtLevels: [5, 10],  // 達到 Lv.5 與 Lv.10 時冷卻各 -1 回合
    minCooldown: 1,
    masteryExpPerLevel: 30,        // 每級熟練度所需經驗
    desc: '召喚極寒冰爆重創敵人，隨熟練度提升傷害並降低魔耗與冷卻。',
  },
  fire: {
    id: 'fire', name: '炎爆衝擊', icon: '🔥',
    element: 'fire',
    baseMultiplier: 2.20,
    multiplierPerMastery: 0.15,
    baseMpCost: 30,
    mpReductionPer3Levels: 2,
    minMpCost: 16,
    baseCooldown: 4,
    cdReductionAtLevels: [4, 9],
    minCooldown: 2,
    masteryExpPerLevel: 30,
    desc: '釋放高倍率烈焰衝擊波，擁有最強單發爆發傷害。',
  },
  thunder: {
    id: 'thunder', name: '雷霆萬鈞', icon: '⚡',
    element: 'thunder',
    baseMultiplier: 1.65,
    multiplierPerMastery: 0.11,
    baseMpCost: 18,
    mpReductionPer3Levels: 2,
    minMpCost: 8,
    baseCooldown: 2,
    cdReductionAtLevels: [6],
    minCooldown: 1,
    masteryExpPerLevel: 30,
    desc: '低冷卻、低魔耗的迅捷落雷，適合高頻率施放。',
  },
};

/* =========================================================
   區域四：地牢（Dungeon）設定與戰利品權重
   ========================================================= */

/** 地牢系統參數 */
export const DUNGEON_CONFIG = {
  battlesPerFloor: 5,              // 每層固定戰鬥場數（前 4 場一般變體，第 5 場魔王）
  potionHealMinRatio: 0.30,        // 藥水最低回復比例（30% 最大生命）
  potionHealMaxRatio: 0.50,        // 藥水最高回復比例（50% 最大生命）
  enhanceCostSequence: [2, 4, 8, 16, 32], // 地牢武器強化消耗序列
  enhanceBonusPerStep: 0.02,       // 每次強化增加武器基礎傷害 2%
  firstClearWeaponId: 'ember_dagger', // 初次通關第 1 層贈送武器
};

/** 地牢 4 層結構與怪物數值 */
export const DUNGEON_FLOORS = [
  {
    floor: 1,
    name: '第 1 層：腐朽墓穴',
    unlockLevel: 1,
    clearExp: 45,
    evoMaterialId: 'evo_mat_f1',
    mobs: [
      { name: '地牢腐屍', icon: '🧟', monsterType: 'zombie', hp: 135, atk: 20 },
      { name: '墓穴骷髏兵', icon: '💀', monsterType: 'skeleton', hp: 155, atk: 23 },
    ],
    boss: { name: '墓穴領主・腐骨王', icon: '👑', monsterType: 'zombie', hp: 360, atk: 30 },
  },
  {
    floor: 2,
    name: '第 2 層：幽暗骨林',
    unlockLevel: 3,
    clearExp: 110,
    evoMaterialId: 'evo_mat_f2',
    mobs: [
      { name: '狂暴骷髏衛士', icon: '☠️', monsterType: 'skeleton', hp: 380, atk: 44 },
      { name: '深淵獵狼', icon: '🐺', monsterType: 'wolf', hp: 440, atk: 50 },
    ],
    boss: { name: '骨林霸主・銀牙魔狼', icon: '👹', monsterType: 'wolf', hp: 960, atk: 68 },
  },
  {
    floor: 3,
    name: '第 3 層：猩紅古堡',
    unlockLevel: 5,
    clearExp: 260,
    evoMaterialId: 'evo_mat_f3',
    mobs: [
      { name: '血月魔狼', icon: '🦊', monsterType: 'wolf', hp: 950, atk: 88 },
      { name: '古堡吸血侍從', icon: '🧛', monsterType: 'vampire', hp: 1120, atk: 102 },
    ],
    boss: { name: '猩紅伯爵・德古拉', icon: '🦇', monsterType: 'vampire', hp: 2500, atk: 132 },
  },
  {
    floor: 4,
    name: '第 4 層：無盡深淵殿堂',
    unlockLevel: 7,
    clearExp: 600,
    evoMaterialId: 'evo_mat_f4',
    mobs: [
      { name: '深淵血族騎士', icon: '🧛', monsterType: 'vampire', hp: 2250, atk: 165 },
      { name: '冥界噬魂狼', icon: '🐺', monsterType: 'wolf', hp: 2550, atk: 185 },
    ],
    boss: { name: '深淵魔王・永夜真祖', icon: '😈', monsterType: 'vampire', hp: 5800, atk: 235 },
  },
];

/**
 * 地牢戰利品開箱獎勵池權重
 * 規格：一般獎勵約 90%（不含天鐵、翡翠等各區限定最稀有素材）、武器強化素材約 9%、進化素材約 1%
 */
export const DUNGEON_CHEST_WEIGHTS = {
  normal: 90,   // 一般素材獎勵
  enhance: 9,   // 地牢淬火石（武器強化素材）
  evolution: 1, // 當前通關層數對應的武器進化素材
};

/** 地牢寶箱「一般獎勵」可抽素材池（嚴格排除天鐵、翡翠、菁英核心） */
export const DUNGEON_NORMAL_LOOT_POOL = [
  { itemId: 'rotten_flesh', min: 4, max: 10, minFloor: 1 },
  { itemId: 'bone_shard', min: 4, max: 10, minFloor: 1 },
  { itemId: 'iron_ore', min: 5, max: 12, minFloor: 1 },
  { itemId: 'small_fish', min: 4, max: 9, minFloor: 1 },
  { itemId: 'gold_ore', min: 3, max: 7, minFloor: 2 },
  { itemId: 'wolf_fang', min: 3, max: 8, minFloor: 2 },
  { itemId: 'tropical_fish', min: 3, max: 7, minFloor: 2 },
  { itemId: 'diamond_ore', min: 2, max: 5, minFloor: 3 },
  { itemId: 'blood_vial', min: 2, max: 6, minFloor: 3 },
  { itemId: 'deep_squid', min: 2, max: 5, minFloor: 3 },
  { itemId: 'mithril_crystal', min: 1, max: 4, minFloor: 4 },
];

/* =========================================================
   倉庫合成配方 & 鍛造爐配方
   ========================================================= */

/**
 * 倉庫合成配方（點擊倉庫素材旁的「合成」按鈕時顯示相關目標）
 */
export const WAREHOUSE_RECIPES = [
  {
    id: 'craft_bait_basic',
    outputItemId: 'bait_basic',
    outputAmount: 2,
    ingredients: [{ itemId: 'small_fish', amount: 3 }],
    desc: '將 3 條銀鱗小魚製成 2 份簡易魚餌。',
  },
  {
    id: 'craft_bait_fine',
    outputItemId: 'bait_fine',
    outputAmount: 2,
    ingredients: [
      { itemId: 'tropical_fish', amount: 3 },
      { itemId: 'bait_basic', amount: 1 },
    ],
    desc: '將珊瑚熱帶魚與簡易魚餌調和成芳香魚餌。',
  },
  {
    id: 'craft_bait_master',
    outputItemId: 'bait_master',
    outputAmount: 2,
    ingredients: [
      { itemId: 'deep_squid', amount: 2 },
      { itemId: 'bait_fine', amount: 1 },
    ],
    desc: '以深海墨魚精華製作頂級深海秘餌。',
  },
];

/**
 * 鍛造爐配方（武器、防具、魚竿鍛造與進化）
 * targetType: 'weapon' | 'armor' | 'rod'
 * requiresOwnedEquipId: 若為延伸或進化配方，需先擁有前置裝備
 */
export const FORGE_RECIPES = [
  // --- 狩獵武器鍛造（一般 + 菁英延伸） ---
  {
    id: 'forge_zombie_cleaver', targetType: 'weapon', targetId: 'zombie_cleaver',
    ingredients: [{ itemId: 'rotten_flesh', amount: 10 }, { itemId: 'iron_ore', amount: 5 }],
  },
  {
    id: 'forge_zombie_elite', targetType: 'weapon', targetId: 'zombie_elite_blade',
    requiresOwnedEquipId: 'zombie_cleaver',
    ingredients: [{ itemId: 'zombie_heart', amount: 2 }, { itemId: 'rotten_flesh', amount: 20 }],
  },
  {
    id: 'forge_skeleton_reaver', targetType: 'weapon', targetId: 'skeleton_reaver',
    ingredients: [{ itemId: 'bone_shard', amount: 12 }, { itemId: 'iron_ore', amount: 8 }],
  },
  {
    id: 'forge_skeleton_elite', targetType: 'weapon', targetId: 'skeleton_elite_scythe',
    requiresOwnedEquipId: 'skeleton_reaver',
    ingredients: [{ itemId: 'skull_crest', amount: 2 }, { itemId: 'gold_ore', amount: 10 }],
  },
  {
    id: 'forge_wolf_claw', targetType: 'weapon', targetId: 'wolf_claw_blade',
    ingredients: [{ itemId: 'wolf_fang', amount: 14 }, { itemId: 'gold_ore', amount: 10 }],
  },
  {
    id: 'forge_wolf_elite', targetType: 'weapon', targetId: 'wolf_elite_greatsword',
    requiresOwnedEquipId: 'wolf_claw_blade',
    ingredients: [{ itemId: 'alpha_pelt', amount: 2 }, { itemId: 'diamond_ore', amount: 8 }],
  },
  {
    id: 'forge_vampire_rapier', targetType: 'weapon', targetId: 'vampire_rapier',
    ingredients: [{ itemId: 'blood_vial', amount: 15 }, { itemId: 'diamond_ore', amount: 10 }],
  },
  {
    id: 'forge_vampire_elite', targetType: 'weapon', targetId: 'vampire_elite_lance',
    requiresOwnedEquipId: 'vampire_rapier',
    ingredients: [{ itemId: 'crimson_core', amount: 2 }, { itemId: 'mithril_crystal', amount: 10 }],
  },

  // --- 地牢武器進化配方 ---
  {
    id: 'evolve_wildfire', targetType: 'weapon', targetId: 'wildfire_shortsword',
    requiresOwnedEquipId: 'ember_dagger', isDungeonEvolution: true,
    ingredients: [{ itemId: 'evo_mat_f1', amount: 1 }, { itemId: 'gold_ore', amount: 8 }],
  },
  {
    id: 'evolve_blaze', targetType: 'weapon', targetId: 'blaze_longsword',
    requiresOwnedEquipId: 'wildfire_shortsword', isDungeonEvolution: true,
    ingredients: [{ itemId: 'evo_mat_f2', amount: 1 }, { itemId: 'diamond_ore', amount: 10 }],
  },
  {
    id: 'evolve_inferno', targetType: 'weapon', targetId: 'inferno_heavy_sword',
    requiresOwnedEquipId: 'blaze_longsword', isDungeonEvolution: true,
    ingredients: [{ itemId: 'evo_mat_f3', amount: 1 }, { itemId: 'mithril_crystal', amount: 10 }],
  },
  {
    id: 'evolve_hellfire', targetType: 'weapon', targetId: 'hellfire_greatsword',
    requiresOwnedEquipId: 'inferno_heavy_sword', isDungeonEvolution: true,
    ingredients: [{ itemId: 'evo_mat_f4', amount: 1 }, { itemId: 'sky_iron', amount: 1 }],
  },

  // --- 鎧甲鍛造（5 套） ---
  {
    id: 'forge_iron_armor', targetType: 'armor', targetId: 'iron_armor',
    ingredients: [{ itemId: 'iron_ore', amount: 15 }],
  },
  {
    id: 'forge_gold_armor', targetType: 'armor', targetId: 'gold_armor',
    ingredients: [{ itemId: 'gold_ore', amount: 18 }],
  },
  {
    id: 'forge_diamond_armor', targetType: 'armor', targetId: 'diamond_armor',
    ingredients: [{ itemId: 'diamond_ore', amount: 20 }],
  },
  {
    id: 'forge_mithril_armor', targetType: 'armor', targetId: 'mithril_armor',
    ingredients: [{ itemId: 'mithril_crystal', amount: 20 }],
  },
  {
    id: 'forge_sky_iron_armor', targetType: 'armor', targetId: 'sky_iron_armor',
    ingredients: [{ itemId: 'sky_iron', amount: 3 }, { itemId: 'mithril_crystal', amount: 15 }],
  },

  // --- 魚竿升級鍛造 ---
  {
    id: 'forge_reinforced_rod', targetType: 'rod', targetId: 'reinforced_rod',
    requiresOwnedEquipId: 'wooden_rod',
    ingredients: [{ itemId: 'rod_upgrade_part', amount: 4 }, { itemId: 'iron_ore', amount: 8 }],
  },
  {
    id: 'forge_prism_rod', targetType: 'rod', targetId: 'prism_rod',
    requiresOwnedEquipId: 'reinforced_rod',
    ingredients: [{ itemId: 'rod_upgrade_part', amount: 10 }, { itemId: 'gold_ore', amount: 10 }],
  },
  {
    id: 'forge_abyssal_rod', targetType: 'rod', targetId: 'abyssal_rod',
    requiresOwnedEquipId: 'prism_rod',
    ingredients: [{ itemId: 'rod_upgrade_part', amount: 20 }, { itemId: 'mithril_crystal', amount: 10 }],
  },
];
