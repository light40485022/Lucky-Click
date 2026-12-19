/**
 * js/state.js
 * =========================================================
 * 《Lucky Click》狀態管理與存檔模組
 * 負責：gameState 結構定義、localStorage 自動存檔、匯出／匯入、重置與數值計算輔助。
 * =========================================================
 */

import {
  GAME_CONSTANTS,
  LEVEL_EXP_REQUIREMENTS,
  WEAPONS,
  ARMORS,
  FISHING_POTION_CAPS,
  DUNGEON_CONFIG,
  HUNTING_CONFIG,
} from './data.js';

const SAVE_KEY = 'lucky_click_save_v1';

/** 建立全新預設存檔結構 */
export function createDefaultState() {
  const now = Date.now();
  return {
    zones: {
      hunting: { level: 1, exp: 0 },
      mining: { level: 1, exp: 0 },
      fishing: { level: 1, exp: 0 },
      dungeon: { level: 1, exp: 0 },
    },
    equipment: {
      weaponId: 'starter_sword',
      armorId: null,
      rodId: 'wooden_rod',
      baitId: null,
      activeSkillId: null,
    },
    owned: {
      weapons: ['starter_sword'],
      armors: [],
      rods: ['wooden_rod'],
    },
    // 地牢武器強化次數（進化後保留此強化等級）
    dungeonWeaponEnhanceLevel: 0,
    // 倉庫物品數量表 { itemId: number }
    inventory: {},
    // 技能解鎖與熟練度狀態
    skills: {
      ice: { unlocked: false, masteryLevel: 0, masteryExp: 0 },
      fire: { unlocked: false, masteryLevel: 0, masteryExp: 0 },
      thunder: { unlocked: false, masteryLevel: 0, masteryExp: 0 },
    },
    // 保底與追蹤計數
    pity: {
      huntingKillsByType: {
        zombie: 0,
        skeleton: 0,
        wolf: 0,
        vampire: 0,
      },
      eliteTarget: null,
      miningTotalSinceEmerald: 0,
    },
    // 地牢通關與解鎖狀態
    dungeonProgress: {
      highestClearedFloor: 0,
      forceUnlockAllFloors: false,
    },
    settings: {
      muted: false,
    },
    meta: {
      createdAt: now,
      lastSavedAt: now,
    },
  };
}

/** 全域唯一狀態物件 */
export const gameState = createDefaultState();

/** 將來源存檔安全合併至 gameState（相容舊版欄位缺失） */
function applyLoadedData(raw) {
  const fresh = createDefaultState();
  if (!raw || typeof raw !== 'object') return false;

  for (const z of Object.keys(fresh.zones)) {
    if (raw.zones && raw.zones[z]) {
      fresh.zones[z].level = clampInt(raw.zones[z].level, 1, GAME_CONSTANTS.MAX_ZONE_LEVEL, 1);
      fresh.zones[z].exp = Math.max(0, Number(raw.zones[z].exp) || 0);
    }
  }

  if (raw.equipment && typeof raw.equipment === 'object') {
    fresh.equipment = { ...fresh.equipment, ...raw.equipment };
  }

  if (raw.owned && typeof raw.owned === 'object') {
    if (Array.isArray(raw.owned.weapons)) fresh.owned.weapons = [...new Set(raw.owned.weapons)];
    if (Array.isArray(raw.owned.armors)) fresh.owned.armors = [...new Set(raw.owned.armors)];
    if (Array.isArray(raw.owned.rods)) fresh.owned.rods = [...new Set(raw.owned.rods)];
  }

  fresh.dungeonWeaponEnhanceLevel = clampInt(raw.dungeonWeaponEnhanceLevel, 0, 50, 0);

  if (raw.inventory && typeof raw.inventory === 'object') {
    for (const [k, v] of Object.entries(raw.inventory)) {
      const n = Math.floor(Number(v) || 0);
      if (n > 0) fresh.inventory[k] = n;
    }
  }

  if (raw.skills && typeof raw.skills === 'object') {
    for (const sk of Object.keys(fresh.skills)) {
      if (raw.skills[sk]) {
        fresh.skills[sk] = {
          unlocked: Boolean(raw.skills[sk].unlocked),
          masteryLevel: Math.max(0, Math.floor(Number(raw.skills[sk].masteryLevel) || 0)),
          masteryExp: Math.max(0, Math.floor(Number(raw.skills[sk].masteryExp) || 0)),
        };
      }
    }
  }

  if (raw.pity && typeof raw.pity === 'object') {
    if (raw.pity.huntingKillsByType) {
      for (const m of Object.keys(fresh.pity.huntingKillsByType)) {
        fresh.pity.huntingKillsByType[m] = Math.max(0, Math.floor(Number(raw.pity.huntingKillsByType[m]) || 0));
      }
    }
    fresh.pity.eliteTarget = raw.pity.eliteTarget || null;
    fresh.pity.miningTotalSinceEmerald = Math.max(0, Math.floor(Number(raw.pity.miningTotalSinceEmerald) || 0));
  }

  if (raw.dungeonProgress && typeof raw.dungeonProgress === 'object') {
    fresh.dungeonProgress.highestClearedFloor = clampInt(raw.dungeonProgress.highestClearedFloor, 0, 4, 0);
    fresh.dungeonProgress.forceUnlockAllFloors = Boolean(raw.dungeonProgress.forceUnlockAllFloors);
  }

  if (raw.settings && typeof raw.settings === 'object') {
    fresh.settings.muted = Boolean(raw.settings.muted);
  }

  if (raw.meta && typeof raw.meta === 'object') {
    fresh.meta.createdAt = raw.meta.createdAt || fresh.meta.createdAt;
    fresh.meta.lastSavedAt = raw.meta.lastSavedAt || fresh.meta.lastSavedAt;
  }

  Object.assign(gameState, fresh);
  return true;
}

function clampInt(val, min, max, fallback) {
  const n = Math.floor(Number(val));
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** 儲存遊戲至 localStorage */
export function saveGame() {
  try {
    gameState.meta.lastSavedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
    return true;
  } catch (err) {
    console.error('存檔失敗:', err);
    return false;
  }
}

/** 從 localStorage 載入存檔 */
export function loadGame() {
  try {
    const rawStr = localStorage.getItem(SAVE_KEY);
    if (!rawStr) return false;
    const parsed = JSON.parse(rawStr);
    return applyLoadedData(parsed);
  } catch (err) {
    console.error('讀檔失敗，將使用預設存檔:', err);
    return false;
  }
}

/** 匯出 Base64 存檔字串（支援 UTF-8 中文字元） */
export function exportSaveString() {
  const json = JSON.stringify(gameState);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary);
}

/** 匯入 Base64 存檔字串 */
export function importSaveString(encoded) {
  try {
    const trimmed = (encoded || '').trim();
    if (!trimmed) return false;
    const binary = atob(trimmed);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    const ok = applyLoadedData(parsed);
    if (ok) saveGame();
    return ok;
  } catch (err) {
    console.error('匯入存檔字串格式錯誤:', err);
    return false;
  }
}

/** 重置所有遊戲進度 */
export function resetGame() {
  const fresh = createDefaultState();
  Object.assign(gameState, fresh);
  saveGame();
}

/** 取得倉庫指定物品數量 */
export function getItemCount(itemId) {
  return gameState.inventory[itemId] || 0;
}

/** 增加倉庫物品數量 */
export function addItem(itemId, amount = 1) {
  if (!itemId || amount <= 0) return;
  gameState.inventory[itemId] = (gameState.inventory[itemId] || 0) + Math.floor(amount);
}

/** 消耗倉庫物品（數量不足時回傳 false） */
export function consumeItem(itemId, amount = 1) {
  const need = Math.floor(amount);
  if (need <= 0) return true;
  const current = getItemCount(itemId);
  if (current < need) return false;
  const next = current - need;
  if (next <= 0) {
    delete gameState.inventory[itemId];
  } else {
    gameState.inventory[itemId] = next;
  }
  return true;
}

/**
 * 為指定區域增加經驗值並處理升級
 * @returns {{ leveledUp: boolean, newLevel: number }}
 */
export function addZoneExp(zoneId, amount) {
  const zone = gameState.zones[zoneId];
  if (!zone || amount <= 0) return { leveledUp: false, newLevel: zone?.level || 1 };

  zone.exp += Math.floor(amount);
  let leveledUp = false;

  while (zone.level < GAME_CONSTANTS.MAX_ZONE_LEVEL) {
    const req = LEVEL_EXP_REQUIREMENTS[zone.level];
    if (!req || zone.exp < req) break;
    zone.exp -= req;
    zone.level += 1;
    leveledUp = true;
  }

  if (zone.level >= GAME_CONSTANTS.MAX_ZONE_LEVEL) {
    zone.exp = 0;
  }

  return { leveledUp, newLevel: zone.level };
}

/** 依目前漁業等級計算地牢藥水攜帶上限 */
export function getPotionCap() {
  const fishingLv = gameState.zones.fishing.level;
  let cap = 2;
  for (const [lvStr, val] of Object.entries(FISHING_POTION_CAPS)) {
    if (fishingLv >= Number(lvStr) && val > cap) {
      cap = val;
    }
  }
  return cap;
}

/** 計算玩家當前綜合戰鬥屬性 */
export function getPlayerStats() {
  const weapon = WEAPONS[gameState.equipment.weaponId] || WEAPONS.starter_sword;
  const armor = gameState.equipment.armorId ? ARMORS[gameState.equipment.armorId] : null;

  let atk = weapon.atk;
  if (weapon.category === 'dungeon' && gameState.dungeonWeaponEnhanceLevel > 0) {
    const mult = 1 + gameState.dungeonWeaponEnhanceLevel * DUNGEON_CONFIG.enhanceBonusPerStep;
    atk = Math.round(atk * mult);
  }

  const maxHp = GAME_CONSTANTS.BASE_PLAYER_HP + (armor ? armor.hp : 0);
  const def = armor ? armor.def : 0;
  const critChance = Math.min(1, weapon.critChance ?? GAME_CONSTANTS.BASE_CRIT_CHANCE);
  const critDamage = weapon.critDamage ?? GAME_CONSTANTS.BASE_CRIT_DAMAGE;
  const huntingLv = gameState.zones.hunting.level;
  const dungeonDamageMultiplier = 1 + (huntingLv - 1) * HUNTING_CONFIG.dungeonDamagePerLevel;

  return {
    maxHp,
    maxMp: GAME_CONSTANTS.BASE_PLAYER_MP,
    def,
    atk,
    critChance,
    critDamage,
    dungeonDamageMultiplier,
    potionCap: getPotionCap(),
    weapon,
    armor,
  };
}
