/**
 * js/mining.js
 * =========================================================
 * 《Lucky Click》區域二：礦業邏輯模組
 * 負責：礦石權重生成、挖掘倒數計時、鎧甲減半挖掘時間、
 *       Lv.5 翡翠保底（1 / (250 - 已挖掘數量)）與矮人寶箱（3 翡翠開啟，機率掉落天鐵）。
 * =========================================================
 */

import {
  MINING_CONFIG,
  MINING_ORES,
  DWARF_CHEST_LOOT,
  ARMORS,
  ITEMS,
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
let onCompleteCallback = null;

/** 當前礦脈狀態 */
const miningState = {
  currentOreId: 'iron_ore',
  emeraldAvailable: false,
  isMining: false,
  miningTarget: null, // 'ore' | 'emerald'
  startTime: 0,
  durationMs: 0,
  progress: 0, // 0 ~ 1
  timerId: null,
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** 計算各已解鎖礦物的當前權重與出現機率 */
export function getOreProbabilities() {
  const lv = gameState.zones.mining.level;
  const unlocked = Object.values(MINING_ORES).filter((o) => lv >= o.unlockLevel);
  const weights = unlocked.map((o) => {
    const extraLevels = Math.max(0, lv - o.unlockLevel);
    return {
      ore: o,
      weight: Math.max(0.1, o.baseWeight + extraLevels * o.weightGrowthPerLevel),
    };
  });
  const total = weights.reduce((sum, w) => sum + w.weight, 0);
  return weights.map((w) => ({
    ore: w.ore,
    chance: w.weight / total,
  }));
}

/** 依權重隨機挑選下一個礦物 */
function rollNextOre() {
  const probs = getOreProbabilities();
  let r = Math.random();
  for (const entry of probs) {
    r -= entry.chance;
    if (r <= 0) return entry.ore.id;
  }
  return probs[0]?.ore.id || 'iron_ore';
}

/** 計算挖掘指定目標（礦石或翡翠）實際所需秒數（含鎧甲減半效果） */
export function getEffectiveMineTimeSec(targetType, oreId = miningState.currentOreId) {
  const baseSec = targetType === 'emerald' ? 3 : (MINING_ORES[oreId]?.mineTimeSec || 2);
  const armor = gameState.equipment.armorId ? ARMORS[gameState.equipment.armorId] : null;
  if (armor) {
    if (armor.fastMineOreId === 'all') return baseSec * 0.5;
    if (targetType === 'ore' && armor.fastMineOreId === oreId) return baseSec * 0.5;
  }
  return baseSec;
}

/** 計算目前翡翠出現機率 */
export function getEmeraldChance() {
  if (gameState.zones.mining.level < MINING_CONFIG.emeraldUnlockLevel) return 0;
  const mined = Math.min(
    MINING_CONFIG.emeraldPityDenominator - 1,
    gameState.pity.miningTotalSinceEmerald
  );
  return 1 / (MINING_CONFIG.emeraldPityDenominator - mined);
}

/** 計算目前矮人寶箱掉落天鐵的機率 */
export function getSkyIronChance() {
  const lv = gameState.zones.mining.level;
  const extra = Math.max(0, lv - MINING_CONFIG.emeraldUnlockLevel) * MINING_CONFIG.skyIronChancePerLevel;
  return Math.min(MINING_CONFIG.skyIronMaxChance, MINING_CONFIG.skyIronBaseChance + extra);
}

/** 初始化礦業模組 */
export function initMining(onUpdate, onComplete) {
  onUpdateCallback = onUpdate;
  onCompleteCallback = onComplete;
  miningState.currentOreId = rollNextOre();
}

export function getMiningState() {
  return {
    ...miningState,
    currentOre: MINING_ORES[miningState.currentOreId],
    effectiveOreTimeSec: getEffectiveMineTimeSec('ore', miningState.currentOreId),
    effectiveEmeraldTimeSec: getEffectiveMineTimeSec('emerald'),
    emeraldChance: getEmeraldChance(),
  };
}

/** 開始挖掘礦石或翡翠 */
export function startMining(targetType = 'ore') {
  if (miningState.isMining) return false;
  if (targetType === 'emerald' && !miningState.emeraldAvailable) return false;

  const durationSec = getEffectiveMineTimeSec(targetType, miningState.currentOreId);
  miningState.isMining = true;
  miningState.miningTarget = targetType;
  miningState.startTime = Date.now();
  miningState.durationMs = Math.max(200, Math.round(durationSec * 1000));
  miningState.progress = 0;

  audio.playMine(false);
  if (typeof onUpdateCallback === 'function') onUpdateCallback();

  miningState.timerId = setInterval(() => {
    const elapsed = Date.now() - miningState.startTime;
    miningState.progress = Math.min(1, elapsed / miningState.durationMs);
    if (miningState.progress >= 1) {
      finishMining();
    } else if (typeof onUpdateCallback === 'function') {
      onUpdateCallback();
    }
  }, 50);

  return true;
}

/** 完成挖掘並結算掉落與保底 */
function finishMining() {
  if (miningState.timerId) {
    clearInterval(miningState.timerId);
    miningState.timerId = null;
  }

  const target = miningState.miningTarget;
  miningState.isMining = false;
  miningState.miningTarget = null;
  miningState.progress = 0;
  audio.playMine(true);

  let reward = null;

  if (target === 'emerald') {
    addItem('emerald', 1);
    gameState.pity.miningTotalSinceEmerald = 0;
    miningState.emeraldAvailable = false;
    const expRes = addZoneExp('mining', 80);
    if (expRes.leveledUp) audio.playEvolve();
    reward = {
      itemId: 'emerald',
      name: ITEMS.emerald.name,
      amount: 1,
      expGain: 80,
      leveledUp: expRes.leveledUp,
      newLevel: expRes.newLevel,
      emeraldSpawned: false,
    };
  } else {
    const ore = MINING_ORES[miningState.currentOreId];
    addItem(ore.itemId, 1);
    const expRes = addZoneExp('mining', ore.exp);
    if (expRes.leveledUp) audio.playEvolve();

    // 累加翡翠保底計數並檢定是否額外出現翡翠
    let emeraldSpawned = false;
    if (gameState.zones.mining.level >= MINING_CONFIG.emeraldUnlockLevel) {
      gameState.pity.miningTotalSinceEmerald += 1;
      if (!miningState.emeraldAvailable && Math.random() < getEmeraldChance()) {
        miningState.emeraldAvailable = true;
        emeraldSpawned = true;
      }
    }

    reward = {
      itemId: ore.itemId,
      name: ore.name,
      amount: 1,
      expGain: ore.exp,
      leveledUp: expRes.leveledUp,
      newLevel: expRes.newLevel,
      emeraldSpawned,
    };

    miningState.currentOreId = rollNextOre();
  }

  saveGame();
  if (typeof onUpdateCallback === 'function') onUpdateCallback();
  if (typeof onCompleteCallback === 'function') onCompleteCallback(reward);
}

/** 開啟矮人寶箱（需 Lv.5 與 3 顆翡翠） */
export function openDwarfChest() {
  const lv = gameState.zones.mining.level;
  if (lv < MINING_CONFIG.emeraldUnlockLevel) {
    return { ok: false, reason: `需礦業 Lv.${MINING_CONFIG.emeraldUnlockLevel} 解鎖。` };
  }
  if (getItemCount('emerald') < MINING_CONFIG.emeraldPerDwarfChest) {
    return { ok: false, reason: `翡翠不足（需要 ${MINING_CONFIG.emeraldPerDwarfChest} 顆）。` };
  }

  consumeItem('emerald', MINING_CONFIG.emeraldPerDwarfChest);

  const loot = [];
  for (const entry of DWARF_CHEST_LOOT.guaranteedOres) {
    if (lv >= entry.unlockLevel) {
      const qty = randInt(entry.min, entry.max);
      addItem(entry.itemId, qty);
      loot.push({ itemId: entry.itemId, name: ITEMS[entry.itemId]?.name || entry.itemId, amount: qty, rare: false });
    }
  }

  // 極小機率掉落天鐵
  let gotSkyIron = false;
  if (Math.random() < getSkyIronChance()) {
    addItem('sky_iron', 1);
    gotSkyIron = true;
    loot.push({ itemId: 'sky_iron', name: ITEMS.sky_iron.name, amount: 1, rare: true });
  }

  const expRes = addZoneExp('mining', DWARF_CHEST_LOOT.bonusExp);
  audio.playChestOpen(gotSkyIron);
  if (expRes.leveledUp) audio.playEvolve();

  saveGame();
  if (typeof onUpdateCallback === 'function') onUpdateCallback();

  return {
    ok: true,
    loot,
    gotSkyIron,
    expGain: DWARF_CHEST_LOOT.bonusExp,
    leveledUp: expRes.leveledUp,
    newLevel: expRes.newLevel,
  };
}
