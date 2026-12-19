/**
 * js/hunting.js
 * =========================================================
 * 《Lucky Click》區域一：狩獵邏輯模組
 * 負責：多怪物同時生成、點擊攻擊／暴擊／特攻計算、
 *       Lv.4 菁英狩獵保底（50 隻後第 51 隻起每隻 +2%，擊殺菁英重置）與冷卻重生。
 * =========================================================
 */

import { HUNTING_CONFIG, HUNTING_MONSTERS, ITEMS } from './data.js';
import { gameState, getPlayerStats, addZoneExp, addItem, saveGame } from './state.js';
import { audio } from './audio.js';

/** 畫面怪物槽位狀態陣列 */
const slots = [];
let onUpdateCallback = null;

/** 取得目前狩獵等級已解鎖的怪物 ID 清單 */
export function getUnlockedMonsterIds() {
  const lv = gameState.zones.hunting.level;
  return Object.values(HUNTING_MONSTERS)
    .filter((m) => lv >= m.unlockLevel)
    .map((m) => m.id);
}

/**
 * 計算指定怪物當前的菁英生成機率
 * 規則：狩獵 Lv.4 解鎖，擊殺該種目標達 50 隻後，第 51 隻起每次增加 2%（最高 100%）
 */
export function getEliteChance(monsterId) {
  if (gameState.zones.hunting.level < HUNTING_CONFIG.eliteUnlockLevel) return 0;
  if (!monsterId || gameState.pity.eliteTarget !== monsterId) return 0;

  const kills = gameState.pity.huntingKillsByType[monsterId] || 0;
  if (kills < HUNTING_CONFIG.elitePityThreshold) return 0;

  const steps = kills - HUNTING_CONFIG.elitePityThreshold + 1;
  return Math.min(HUNTING_CONFIG.eliteMaxChance, steps * HUNTING_CONFIG.elitePityStepChance);
}

/** 設定菁英追蹤目標怪物 */
export function setEliteTarget(monsterId) {
  if (gameState.zones.hunting.level < HUNTING_CONFIG.eliteUnlockLevel) return false;
  if (monsterId && !getUnlockedMonsterIds().includes(monsterId)) return false;
  gameState.pity.eliteTarget = monsterId || null;
  saveGame();
  notifyUpdate();
  return true;
}

/** 隨機生成單一怪物實例 */
function spawnMonsterForSlot(slotIndex) {
  const unlocked = getUnlockedMonsterIds();
  const typeId = unlocked[Math.floor(Math.random() * unlocked.length)];
  const base = HUNTING_MONSTERS[typeId];

  const eliteChance = getEliteChance(typeId);
  const isElite = eliteChance > 0 && Math.random() < eliteChance;

  slots[slotIndex] = {
    slotIndex,
    typeId,
    isElite,
    name: isElite ? base.elite.name : base.name,
    icon: isElite ? base.elite.icon : base.icon,
    hp: isElite ? base.elite.hp : base.hp,
    maxHp: isElite ? base.elite.hp : base.hp,
    exp: isElite ? base.elite.exp : base.exp,
    respawning: false,
  };
}

function notifyUpdate() {
  if (typeof onUpdateCallback === 'function') {
    onUpdateCallback();
  }
}

/** 初始化狩獵區域 */
export function initHunting(onUpdate) {
  onUpdateCallback = onUpdate;
  slots.length = 0;
  for (let i = 0; i < HUNTING_CONFIG.maxActiveMonsters; i += 1) {
    spawnMonsterForSlot(i);
  }
}

/** 取得目前所有怪物槽位 */
export function getHuntingSlots() {
  return slots;
}

/** 隨機整數 [min, max] */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** 點擊攻擊指定槽位的怪物 */
export function attackMonsterSlot(slotIndex) {
  const monster = slots[slotIndex];
  if (!monster || monster.respawning || monster.hp <= 0) {
    return null;
  }

  const stats = getPlayerStats();
  const isCrit = Math.random() < stats.critChance;
  const typeBonus = 1 + (stats.weapon.bonusVs?.[monster.typeId] || 0);
  const rawDamage = stats.atk * typeBonus * (isCrit ? stats.critDamage : 1);
  const damage = Math.max(1, Math.round(rawDamage));

  monster.hp = Math.max(0, monster.hp - damage);
  audio.playClick(isCrit);

  const result = {
    hit: true,
    damage,
    isCrit,
    killed: false,
    wasElite: monster.isElite,
    monsterName: monster.name,
    drops: [],
    expGain: 0,
    leveledUp: false,
    newLevel: gameState.zones.hunting.level,
  };

  if (monster.hp === 0) {
    result.killed = true;
    audio.playKill();

    const baseDef = HUNTING_MONSTERS[monster.typeId];
    const rareBonusChance = (gameState.zones.hunting.level - 1) * HUNTING_CONFIG.rareDropPerLevel;

    // 結算一般掉落
    const nDrop = baseDef.normalDrop;
    if (Math.random() < Math.min(1, nDrop.chance + rareBonusChance)) {
      const qty = randInt(nDrop.min, nDrop.max);
      addItem(nDrop.itemId, qty);
      result.drops.push({ itemId: nDrop.itemId, name: ITEMS[nDrop.itemId]?.name || nDrop.itemId, amount: qty });
    }

    // 結算菁英稀有掉落與保底重置／累加
    if (monster.isElite) {
      const eDrop = baseDef.elite.rareDrop;
      if (Math.random() < Math.min(1, eDrop.chance + rareBonusChance)) {
        const qty = randInt(eDrop.min, eDrop.max);
        addItem(eDrop.itemId, qty);
        result.drops.push({ itemId: eDrop.itemId, name: ITEMS[eDrop.itemId]?.name || eDrop.itemId, amount: qty });
      }
      // 擊殺菁英後，該種怪物的擊殺計數與機率加成重置歸零
      gameState.pity.huntingKillsByType[monster.typeId] = 0;
    } else if (
      gameState.zones.hunting.level >= HUNTING_CONFIG.eliteUnlockLevel &&
      gameState.pity.eliteTarget === monster.typeId
    ) {
      gameState.pity.huntingKillsByType[monster.typeId] =
        (gameState.pity.huntingKillsByType[monster.typeId] || 0) + 1;
    }

    // 結算狩獵經驗
    result.expGain = monster.exp;
    const expRes = addZoneExp('hunting', monster.exp);
    result.leveledUp = expRes.leveledUp;
    result.newLevel = expRes.newLevel;
    if (expRes.leveledUp) {
      audio.playEvolve();
    }

    saveGame();

    // 進入短暫冷卻並重新生成
    monster.respawning = true;
    setTimeout(() => {
      spawnMonsterForSlot(slotIndex);
      notifyUpdate();
    }, HUNTING_CONFIG.respawnDelayMs);
  }

  notifyUpdate();
  return result;
}
