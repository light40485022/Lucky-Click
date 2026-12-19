/**
 * js/fishing.js
 * =========================================================
 * 《Lucky Click》區域三：漁業邏輯模組
 * 負責：拋竿／等待／上鉤／拉竿流程、魚餌與魚竿縮時加成、
 *       獨立機率掉落魚竿升級素材、海怪遭遇與屬性晶石熟練度吸收。
 * =========================================================
 */

import {
  FISHING_CONFIG,
  FISHING_CATCHES,
  SEA_CREATURES,
  FISHING_RODS,
  ITEMS,
  SKILLS,
} from './data.js';
import {
  gameState,
  getItemCount,
  addItem,
  consumeItem,
  addZoneExp,
  saveGame,
} from './state.js';
import { audio } from './audio.js';

let onUpdateCallback = null;

const fishingState = {
  phase: 'idle', // 'idle' | 'waiting' | 'hooked'
  waitTimerId: null,
  usedBaitName: null,
};

/** 取得當前裝備魚竿與魚餌的總縮時比例與海怪加成 */
export function getFishingModifiers() {
  const rod = FISHING_RODS[gameState.equipment.rodId] || FISHING_RODS.wooden_rod;
  const baitId = gameState.equipment.baitId;
  const bait = baitId && getItemCount(baitId) > 0 ? ITEMS[baitId] : null;

  const waitReduction = Math.min(0.80, (rod.waitReduction || 0) + (bait?.waitReduction || 0));
  const seaCreatureChance = Math.min(
    0.85,
    FISHING_CONFIG.baseSeaCreatureChance + (rod.seaCreatureBonus || 0)
  );

  return {
    rod,
    bait,
    waitReduction,
    seaCreatureChance,
  };
}

/** 初始化漁業模組 */
export function initFishing(onUpdate) {
  onUpdateCallback = onUpdate;
}

export function getFishingState() {
  return {
    phase: fishingState.phase,
    usedBaitName: fishingState.usedBaitName,
    modifiers: getFishingModifiers(),
  };
}

/** 拋竿開始等待上鉤 */
export function castRod() {
  if (fishingState.phase !== 'idle') return false;

  const { bait, waitReduction } = getFishingModifiers();
  fishingState.usedBaitName = null;

  // 若裝備有效魚餌則消耗 1 份
  if (bait && consumeItem(bait.id, 1)) {
    fishingState.usedBaitName = bait.name;
    if (getItemCount(bait.id) <= 0) {
      gameState.equipment.baitId = null;
    }
    saveGame();
  }

  const baseWaitSec =
    FISHING_CONFIG.baseWaitMinSec +
    Math.random() * (FISHING_CONFIG.baseWaitMaxSec - FISHING_CONFIG.baseWaitMinSec);
  const actualWaitMs = Math.max(500, Math.round(baseWaitSec * (1 - waitReduction) * 1000));

  fishingState.phase = 'waiting';
  audio.playClick(false);
  if (typeof onUpdateCallback === 'function') onUpdateCallback();

  fishingState.waitTimerId = setTimeout(() => {
    fishingState.waitTimerId = null;
    fishingState.phase = 'hooked';
    audio.playFishHook(false);
    if (typeof onUpdateCallback === 'function') onUpdateCallback();
  }, actualWaitMs);

  return true;
}

/** 依權重抽選一般漁獲 */
function rollNormalCatch(fishingLv) {
  const pool = FISHING_CATCHES.filter((c) => fishingLv >= c.unlockLevel);
  const totalWeight = pool.reduce((sum, c) => sum + c.weight, 0);
  let r = Math.random() * totalWeight;
  for (const entry of pool) {
    r -= entry.weight;
    if (r <= 0) return entry;
  }
  return pool[0];
}

/** 拉竿結算漁獲／海怪／獨立魚竿升級素材 */
export function reelIn() {
  if (fishingState.phase !== 'hooked') return null;

  fishingState.phase = 'idle';
  fishingState.usedBaitName = null;

  const fishingLv = gameState.zones.fishing.level;
  const { seaCreatureChance } = getFishingModifiers();

  const result = {
    isSeaCreature: false,
    catchName: '',
    catchIcon: '',
    itemId: '',
    expGain: 0,
    gotRodPart: false,
    leveledUp: false,
    newLevel: fishingLv,
  };

  if (Math.random() < seaCreatureChance) {
    // 遭遇海怪並掉落對應屬性晶石
    const pool = SEA_CREATURES.filter((sc) => fishingLv >= sc.unlockLevel);
    const creature = pool[Math.floor(Math.random() * pool.length)];
    addItem(creature.dropCrystalId, 1);

    result.isSeaCreature = true;
    result.catchName = `${creature.name}（掉落 ${ITEMS[creature.dropCrystalId]?.name}）`;
    result.catchIcon = creature.icon;
    result.itemId = creature.dropCrystalId;
    result.expGain = creature.exp;
    audio.playFishHook(true);
  } else {
    // 一般漁獲
    const fish = rollNormalCatch(fishingLv);
    addItem(fish.itemId, 1);

    result.catchName = fish.name;
    result.catchIcon = fish.icon;
    result.itemId = fish.itemId;
    result.expGain = fish.exp;
    audio.playMine(true);
  }

  // 獨立機率額外獲得魚竿升級素材（不佔用原本漁獲與海怪機率）
  if (Math.random() < FISHING_CONFIG.rodUpgradeDropChance) {
    addItem('rod_upgrade_part', 1);
    result.gotRodPart = true;
  }

  const expRes = addZoneExp('fishing', result.expGain);
  result.leveledUp = expRes.leveledUp;
  result.newLevel = expRes.newLevel;
  if (expRes.leveledUp) {
    audio.playEvolve();
  }

  saveGame();
  if (typeof onUpdateCallback === 'function') onUpdateCallback();
  return result;
}

/**
 * 吸收屬性晶石以解鎖技能或提升技能熟練度
 */
export function absorbCrystal(crystalItemId) {
  const item = ITEMS[crystalItemId];
  if (!item || item.category !== 'crystal') {
    return { ok: false, reason: '無效的屬性晶石。' };
  }
  if (!consumeItem(crystalItemId, 1)) {
    return { ok: false, reason: '倉庫中沒有此晶石。' };
  }

  const skillId = item.element;
  const skillState = gameState.skills[skillId];
  const skillDef = SKILLS[skillId];

  const wasLocked = !skillState.unlocked;
  skillState.unlocked = true;
  skillState.masteryExp += item.masteryExp || 10;

  let masteryLeveledUp = false;
  while (skillState.masteryExp >= skillDef.masteryExpPerLevel) {
    skillState.masteryExp -= skillDef.masteryExpPerLevel;
    skillState.masteryLevel += 1;
    masteryLeveledUp = true;
  }

  // 若玩家尚未裝備任何主動技能，首次解鎖自動裝備
  if (wasLocked && !gameState.equipment.activeSkillId) {
    gameState.equipment.activeSkillId = skillId;
  }

  audio.playEvolve();
  saveGame();

  return {
    ok: true,
    skillId,
    skillName: skillDef.name,
    wasLocked,
    masteryLeveledUp,
    masteryLevel: skillState.masteryLevel,
  };
}

/** 計算技能在當前熟練度下的實際數值 */
export function getSkillComputedStats(skillId) {
  const def = SKILLS[skillId];
  const st = gameState.skills[skillId];
  if (!def || !st) return null;

  const lv = st.masteryLevel;
  const multiplier = Number((def.baseMultiplier + lv * def.multiplierPerMastery).toFixed(2));
  const mpCost = Math.max(
    def.minMpCost,
    def.baseMpCost - Math.floor(lv / 3) * def.mpReductionPer3Levels
  );
  const cdReduction = def.cdReductionAtLevels.filter((reqLv) => lv >= reqLv).length;
  const cooldown = Math.max(def.minCooldown, def.baseCooldown - cdReduction);

  return {
    ...def,
    unlocked: st.unlocked,
    masteryLevel: lv,
    masteryExp: st.masteryExp,
    multiplier,
    mpCost,
    cooldown,
  };
}
