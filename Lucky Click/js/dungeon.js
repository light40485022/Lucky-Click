/**
 * js/dungeon.js
 * =========================================================
 * 《Lucky Click》區域四：地牢回合制戰鬥與戰利品模組
 * 負責：4 層地牢（每層 5 場含魔王）、普攻／技能／藥水回合制戰鬥、
 *       初次通關第 1 層贈送「苗火匕首」、開箱權重（90%/9%/1%）與地牢武器強化。
 * =========================================================
 */

import {
  GAME_CONSTANTS,
  DUNGEON_CONFIG,
  DUNGEON_FLOORS,
  DUNGEON_CHEST_WEIGHTS,
  DUNGEON_NORMAL_LOOT_POOL,
  WEAPONS,
  ITEMS,
} from './data.js';
import {
  gameState,
  getPlayerStats,
  getItemCount,
  addItem,
  consumeItem,
  addZoneExp,
  saveGame,
} from './state.js';
import { getSkillComputedStats } from './fishing.js';
import { audio } from './audio.js';

let onUpdateCallback = null;

/** 地牢進行中狀態 */
const dungeonState = {
  active: false,
  phase: 'idle', // 'idle' | 'combat' | 'cleared' | 'defeat'
  floorNumber: 1,
  battleIndex: 0, // 0 ~ 4（第 4 索引為第 5 場魔王戰）
  player: {
    hp: 100,
    maxHp: 100,
    mp: 100,
    maxMp: 100,
    potions: 2,
    potionCap: 2,
    skillCooldown: 0,
  },
  enemy: null,
  logs: [],
  pendingChest: null, // { floorNumber, opened }
  lastClearSummary: null,
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function addLog(text) {
  dungeonState.logs.unshift(text);
  if (dungeonState.logs.length > 25) {
    dungeonState.logs.length = 25;
  }
}

function notifyUpdate() {
  if (typeof onUpdateCallback === 'function') {
    onUpdateCallback();
  }
}

/** 初始化地牢模組 */
export function initDungeon(onUpdate) {
  onUpdateCallback = onUpdate;
}

export function getDungeonState() {
  return dungeonState;
}

/** 檢查指定地牢層數是否已解鎖 */
export function isFloorUnlocked(floorNumber) {
  if (gameState.dungeonProgress.forceUnlockAllFloors) return true;
  const floorDef = DUNGEON_FLOORS.find((f) => f.floor === floorNumber);
  if (!floorDef) return false;
  return gameState.zones.dungeon.level >= floorDef.unlockLevel;
}

/** 生成當前場次的敵人 */
function spawnBattleEnemy(floorDef, battleIndex) {
  const isBoss = battleIndex >= DUNGEON_CONFIG.battlesPerFloor - 1;
  const template = isBoss
    ? floorDef.boss
    : floorDef.mobs[Math.floor(Math.random() * floorDef.mobs.length)];

  dungeonState.enemy = {
    name: template.name,
    icon: template.icon,
    monsterType: template.monsterType,
    hp: template.hp,
    maxHp: template.hp,
    atk: template.atk,
    isBoss,
  };
}

/** 進入指定地牢層數開始戰鬥 */
export function startDungeonFloor(floorNumber) {
  if (!isFloorUnlocked(floorNumber)) {
    return { ok: false, reason: '地牢等級不足，尚未解鎖此層。' };
  }

  const floorDef = DUNGEON_FLOORS.find((f) => f.floor === floorNumber);
  if (!floorDef) return { ok: false, reason: '找不到指定地牢層數。' };

  const stats = getPlayerStats();
  dungeonState.active = true;
  dungeonState.phase = 'combat';
  dungeonState.floorNumber = floorNumber;
  dungeonState.battleIndex = 0;
  dungeonState.player = {
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    mp: stats.maxMp,
    maxMp: stats.maxMp,
    potions: stats.potionCap,
    potionCap: stats.potionCap,
    skillCooldown: 0,
  };
  dungeonState.logs = [];
  dungeonState.pendingChest = null;
  dungeonState.lastClearSummary = null;

  spawnBattleEnemy(floorDef, 0);
  addLog(`進入【${floorDef.name}】第 1 / ${DUNGEON_CONFIG.battlesPerFloor} 戰：遭遇 ${dungeonState.enemy.name}！`);
  audio.playClick(false);
  notifyUpdate();
  return { ok: true };
}

/** 撤退並回到選層畫面 */
export function exitDungeon() {
  dungeonState.active = false;
  dungeonState.phase = 'idle';
  dungeonState.enemy = null;
  dungeonState.pendingChest = null;
  notifyUpdate();
}

/** 計算玩家對當前地牢敵人的傷害 */
function calcPlayerDamage(multiplier = 1) {
  const stats = getPlayerStats();
  const enemy = dungeonState.enemy;
  const isCrit = Math.random() < stats.critChance;
  const typeBonus = 1 + (stats.weapon.bonusVs?.[enemy.monsterType] || 0);
  const raw =
    stats.atk *
    stats.dungeonDamageMultiplier *
    typeBonus *
    multiplier *
    (isCrit ? stats.critDamage : 1);

  return {
    damage: Math.max(1, Math.round(raw)),
    isCrit,
  };
}

/** 敵人反擊與回合結束魔力回復 */
function processEnemyTurn() {
  const enemy = dungeonState.enemy;
  const p = dungeonState.player;
  const stats = getPlayerStats();

  // 防禦減傷公式：100 / (100 + DEF)
  const mitigation = 100 / (100 + stats.def);
  const incoming = Math.max(1, Math.round(enemy.atk * mitigation));
  p.hp = Math.max(0, p.hp - incoming);

  // 回合結束魔力回復與技能冷卻遞減
  p.mp = Math.min(p.maxMp, p.mp + GAME_CONSTANTS.BASE_MP_REGEN_PER_TURN);
  if (p.skillCooldown > 0) {
    p.skillCooldown -= 1;
  }

  addLog(`${enemy.icon} ${enemy.name} 攻擊造成 ${incoming} 點傷害（回復 ${GAME_CONSTANTS.BASE_MP_REGEN_PER_TURN} MP）。`);

  if (p.hp <= 0) {
    dungeonState.phase = 'defeat';
    addLog('💀 你在地牢中力竭倒下了……請強化裝備後再來挑戰！');
  }
}

/** 處理敵人被擊敗後的推進或通關結算 */
function handleEnemyDefeated() {
  const floorDef = DUNGEON_FLOORS.find((f) => f.floor === dungeonState.floorNumber);
  const defeatedName = dungeonState.enemy.name;
  audio.playKill();
  addLog(`✅ 擊敗了 ${defeatedName}！`);

  const isLastBattle = dungeonState.battleIndex >= DUNGEON_CONFIG.battlesPerFloor - 1;
  if (!isLastBattle) {
    // 進入下一場戰鬥，並依規格於每次戰鬥後自動補滿藥水至上限
    const stats = getPlayerStats();
    dungeonState.battleIndex += 1;
    dungeonState.player.potionCap = stats.potionCap;
    dungeonState.player.potions = stats.potionCap;
    if (dungeonState.player.skillCooldown > 0) {
      dungeonState.player.skillCooldown = Math.max(0, dungeonState.player.skillCooldown - 1);
    }

    spawnBattleEnemy(floorDef, dungeonState.battleIndex);
    addLog(
      `🧪 藥水已自動補滿（${stats.potionCap} 瓶）。進入第 ${dungeonState.battleIndex + 1} / ${DUNGEON_CONFIG.battlesPerFloor} 戰：${dungeonState.enemy.name}！`
    );
    return;
  }

  // 通關整層地牢！
  dungeonState.phase = 'cleared';
  const expRes = addZoneExp('dungeon', floorDef.clearExp);
  if (expRes.leveledUp) audio.playEvolve();

  if (floorDef.floor > gameState.dungeonProgress.highestClearedFloor) {
    gameState.dungeonProgress.highestClearedFloor = floorDef.floor;
  }

  // 初次通關第 1 層：系統自動贈送「苗火匕首」
  let firstClearGift = null;
  if (
    floorDef.floor === 1 &&
    !gameState.owned.weapons.includes(DUNGEON_CONFIG.firstClearWeaponId)
  ) {
    gameState.owned.weapons.push(DUNGEON_CONFIG.firstClearWeaponId);
    firstClearGift = WEAPONS[DUNGEON_CONFIG.firstClearWeaponId];
    audio.playEvolve();
    addLog(`🎁 初次通關獎勵：獲得地牢專屬武器【${firstClearGift.icon} ${firstClearGift.name}】！`);
  }

  dungeonState.pendingChest = {
    floorNumber: floorDef.floor,
    opened: false,
  };
  dungeonState.lastClearSummary = {
    floorName: floorDef.name,
    expGain: floorDef.clearExp,
    leveledUp: expRes.leveledUp,
    newLevel: expRes.newLevel,
    firstClearGift,
  };

  addLog(`🏆 恭喜通關【${floorDef.name}】！獲得 ${floorDef.clearExp} 地牢經驗，請開啟戰利品寶箱！`);
  saveGame();
}

/** 玩家動作 1：普通攻擊 */
export function playerBasicAttack() {
  if (dungeonState.phase !== 'combat' || !dungeonState.enemy) return false;

  const { damage, isCrit } = calcPlayerDamage(1);
  dungeonState.enemy.hp = Math.max(0, dungeonState.enemy.hp - damage);
  audio.playClick(isCrit);
  addLog(`🗡️ 普攻造成 ${damage} 點傷害${isCrit ? '（暴擊！）' : ''}。`);

  if (dungeonState.enemy.hp <= 0) {
    handleEnemyDefeated();
  } else {
    processEnemyTurn();
  }

  notifyUpdate();
  return true;
}

/** 玩家動作 2：施放裝備中的主動技能 */
export function playerUseSkill() {
  if (dungeonState.phase !== 'combat' || !dungeonState.enemy) return { ok: false };

  const skillId = gameState.equipment.activeSkillId;
  if (!skillId) return { ok: false, reason: '尚未裝備主動技能。' };

  const skill = getSkillComputedStats(skillId);
  if (!skill || !skill.unlocked) return { ok: false, reason: '此技能尚未解鎖。' };
  if (dungeonState.player.skillCooldown > 0) {
    return { ok: false, reason: `技能冷卻中（剩餘 ${dungeonState.player.skillCooldown} 回合）。` };
  }
  if (dungeonState.player.mp < skill.mpCost) {
    return { ok: false, reason: `魔力不足（需要 ${skill.mpCost} MP）。` };
  }

  dungeonState.player.mp -= skill.mpCost;
  dungeonState.player.skillCooldown = skill.cooldown + 1;

  const { damage, isCrit } = calcPlayerDamage(skill.multiplier);
  dungeonState.enemy.hp = Math.max(0, dungeonState.enemy.hp - damage);
  audio.playFishHook(true);
  addLog(`${skill.icon} 施放【${skill.name}】造成 ${damage} 點傷害${isCrit ? '（暴擊！）' : ''}！`);

  if (dungeonState.enemy.hp <= 0) {
    handleEnemyDefeated();
  } else {
    processEnemyTurn();
  }

  notifyUpdate();
  return { ok: true };
}

/** 玩家動作 3：使用回復藥水（回復最大生命 30%～50%） */
export function playerUsePotion() {
  if (dungeonState.phase !== 'combat' || !dungeonState.enemy) return { ok: false };
  const p = dungeonState.player;
  if (p.potions <= 0) return { ok: false, reason: '本場戰鬥藥水已用盡。' };
  if (p.hp >= p.maxHp) return { ok: false, reason: '生命值已滿。' };

  const ratio =
    DUNGEON_CONFIG.potionHealMinRatio +
    Math.random() * (DUNGEON_CONFIG.potionHealMaxRatio - DUNGEON_CONFIG.potionHealMinRatio);
  const healAmount = Math.max(1, Math.round(p.maxHp * ratio));
  p.potions -= 1;
  p.hp = Math.min(p.maxHp, p.hp + healAmount);

  audio.playMine(true);
  addLog(`🧪 使用回復藥水，恢復 ${healAmount} 點生命值（剩餘 ${p.potions} 瓶）。`);

  processEnemyTurn();
  notifyUpdate();
  return { ok: true, healAmount };
}

/**
 * 開啟通關戰利品寶箱
 * 權重：一般獎勵約 90% / 武器強化素材約 9% / 進化素材約 1%
 */
export function openDungeonChest() {
  const chest = dungeonState.pendingChest;
  if (!chest || chest.opened) return null;

  chest.opened = true;
  const floorDef = DUNGEON_FLOORS.find((f) => f.floor === chest.floorNumber);
  const totalWeight =
    DUNGEON_CHEST_WEIGHTS.normal +
    DUNGEON_CHEST_WEIGHTS.enhance +
    DUNGEON_CHEST_WEIGHTS.evolution;

  const roll = Math.random() * totalWeight;
  const rewards = [];
  let tier = 'normal';

  if (roll < DUNGEON_CHEST_WEIGHTS.evolution) {
    // 1%：進化素材
    tier = 'evolution';
    addItem(floorDef.evoMaterialId, 1);
    rewards.push({
      itemId: floorDef.evoMaterialId,
      name: ITEMS[floorDef.evoMaterialId]?.name || floorDef.evoMaterialId,
      icon: ITEMS[floorDef.evoMaterialId]?.icon || '✨',
      amount: 1,
      isRare: true,
    });
  } else if (roll < DUNGEON_CHEST_WEIGHTS.evolution + DUNGEON_CHEST_WEIGHTS.enhance) {
    // 9%：地牢淬火石（武器強化素材）
    tier = 'enhance';
    const qty = randInt(1, 2);
    addItem('dungeon_enhance_stone', qty);
    rewards.push({
      itemId: 'dungeon_enhance_stone',
      name: ITEMS.dungeon_enhance_stone.name,
      icon: ITEMS.dungeon_enhance_stone.icon,
      amount: qty,
      isRare: true,
    });
  } else {
    // 90%：一般獎勵（隨機抽 2 種符合層數的素材，不含天鐵與翡翠）
    tier = 'normal';
    const pool = DUNGEON_NORMAL_LOOT_POOL.filter((entry) => chest.floorNumber >= entry.minFloor);
    for (let i = 0; i < 2; i += 1) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const qty = randInt(pick.min, pick.max);
      addItem(pick.itemId, qty);
      rewards.push({
        itemId: pick.itemId,
        name: ITEMS[pick.itemId]?.name || pick.itemId,
        icon: ITEMS[pick.itemId]?.icon || '📦',
        amount: qty,
        isRare: false,
      });
    }
  }

  audio.playChestOpen(tier !== 'normal');
  saveGame();
  notifyUpdate();

  return { tier, rewards };
}

/**
 * 強化地牢專屬武器（消耗序列 2 / 4 / 8 / 16 / 32 個地牢淬火石）
 * 每次僅提升基礎傷害 2%，進化後仍保留強化等級
 */
export function enhanceDungeonWeapon() {
  const hasDungeonWeapon = gameState.owned.weapons.some(
    (wId) => WEAPONS[wId]?.category === 'dungeon'
  );
  if (!hasDungeonWeapon) {
    return { ok: false, reason: '尚未擁有任何地牢專屬武器。' };
  }

  const seq = DUNGEON_CONFIG.enhanceCostSequence;
  const lv = gameState.dungeonWeaponEnhanceLevel;
  if (lv >= seq.length) {
    return { ok: false, reason: '地牢武器已達目前最高強化等級！' };
  }

  const cost = seq[lv];
  if (getItemCount('dungeon_enhance_stone') < cost) {
    return { ok: false, reason: `地牢淬火石不足（需要 ${cost} 個）。` };
  }

  consumeItem('dungeon_enhance_stone', cost);
  gameState.dungeonWeaponEnhanceLevel += 1;
  audio.playEvolve();
  saveGame();
  notifyUpdate();

  return {
    ok: true,
    newLevel: gameState.dungeonWeaponEnhanceLevel,
    bonusPercent: gameState.dungeonWeaponEnhanceLevel * Math.round(DUNGEON_CONFIG.enhanceBonusPerStep * 100),
  };
}
