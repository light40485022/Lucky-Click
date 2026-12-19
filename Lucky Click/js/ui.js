/**
 * js/ui.js
 * =========================================================
 * 《Lucky Click》畫面渲染與 DOM 互動模組
 * 負責：四大遊玩區域、四大核心分頁（裝備／倉庫／鍛造爐／設定）、
 *       倉庫合成彈窗、漸進式地牢開箱動畫與傷害飄字視覺反饋。
 * =========================================================
 */

import {
  ZONES,
  LEVEL_EXP_REQUIREMENTS,
  ITEMS,
  HUNTING_CONFIG,
  HUNTING_MONSTERS,
  MINING_CONFIG,
  WEAPONS,
  ARMORS,
  FISHING_RODS,
  SKILLS,
  DUNGEON_CONFIG,
  DUNGEON_FLOORS,
  WAREHOUSE_RECIPES,
  FORGE_RECIPES,
} from './data.js';
import {
  gameState,
  getItemCount,
  addItem,
  consumeItem,
  getPlayerStats,
  getPotionCap,
  saveGame,
} from './state.js';
import { audio } from './audio.js';
import { renderAdminControls } from './admin.js';
import {
  getHuntingSlots,
  getUnlockedMonsterIds,
  getEliteChance,
  setEliteTarget,
  attackMonsterSlot,
} from './hunting.js';
import {
  getMiningState,
  getOreProbabilities,
  startMining,
  openDwarfChest,
} from './mining.js';
import {
  getFishingState,
  castRod,
  reelIn,
  absorbCrystal,
  getSkillComputedStats,
} from './fishing.js';
import {
  getDungeonState,
  isFloorUnlocked,
  startDungeonFloor,
  exitDungeon,
  playerBasicAttack,
  playerUseSkill,
  playerUsePotion,
  openDungeonChest,
  enhanceDungeonWeapon,
} from './dungeon.js';

/** 顯示浮動通知 */
export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

/** 開啟通用彈窗 */
export function openModal(title, htmlContent) {
  const backdrop = document.getElementById('modal-backdrop');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  if (!backdrop || !titleEl || !bodyEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = htmlContent;
  backdrop.classList.remove('hidden');
}

/** 關閉通用彈窗 */
export function closeModal() {
  document.getElementById('modal-backdrop')?.classList.add('hidden');
}

/** 刷新頂部狀態列、經驗條與管理員面板 */
export function refreshShellUI() {
  const stats = getPlayerStats();

  const hpEl = document.getElementById('summary-hp');
  const defEl = document.getElementById('summary-def');
  const atkEl = document.getElementById('summary-atk');
  const muteBtn = document.getElementById('btn-toggle-audio');

  if (hpEl) hpEl.textContent = String(stats.maxHp);
  if (defEl) defEl.textContent = String(stats.def);
  if (atkEl) atkEl.textContent = String(stats.atk);
  if (muteBtn) muteBtn.textContent = gameState.settings.muted ? '🔇' : '🔊';

  for (const zoneId of Object.keys(ZONES)) {
    const zState = gameState.zones[zoneId];
    const req = LEVEL_EXP_REQUIREMENTS[zState.level] || 0;
    const pct = req > 0 ? Math.min(100, Math.round((zState.exp / req) * 100)) : 100;

    const navLv = document.getElementById(`nav-lv-${zoneId}`);
    const lvEl = document.getElementById(`${zoneId}-level`);
    const expText = document.getElementById(`${zoneId}-exp-text`);
    const expBar = document.getElementById(`${zoneId}-exp-bar`);

    if (navLv) navLv.textContent = `Lv.${zState.level}`;
    if (lvEl) lvEl.textContent = String(zState.level);
    if (expText) expText.textContent = req > 0 ? `${zState.exp} / ${req} EXP` : 'MAX';
    if (expBar) expBar.style.width = `${pct}%`;
  }

  renderAdminControls();
}

/* =========================================================
   區域一：狩獵渲染
   ========================================================= */

function spawnFloatingDamage(cardEl, damage, isCrit) {
  if (!cardEl) return;
  const dmgEl = document.createElement('span');
  dmgEl.className = `float-dmg ${isCrit ? 'crit' : ''}`;
  dmgEl.textContent = isCrit ? `💥 ${damage}!` : `-${damage}`;
  cardEl.appendChild(dmgEl);
  setTimeout(() => dmgEl.remove(), 650);
}

export function renderHunting() {
  const lv = gameState.zones.hunting.level;
  const selectEl = document.getElementById('elite-target-select');
  const pityEl = document.getElementById('elite-pity-info');
  const arenaEl = document.getElementById('hunting-arena');
  if (!selectEl || !pityEl || !arenaEl) return;

  if (lv < HUNTING_CONFIG.eliteUnlockLevel) {
    selectEl.disabled = true;
    selectEl.innerHTML = '<option value="">狩獵 Lv.4 解鎖菁英追蹤</option>';
    pityEl.textContent = '保底進度：尚未解鎖';
  } else {
    selectEl.disabled = false;
    const unlocked = getUnlockedMonsterIds();
    selectEl.innerHTML = [
      '<option value="">-- 請選擇追蹤目標 --</option>',
      ...unlocked.map((id) => {
        const m = HUNTING_MONSTERS[id];
        const sel = gameState.pity.eliteTarget === id ? 'selected' : '';
        return `<option value="${id}" ${sel}>${m.icon} ${m.name}</option>`;
      }),
    ].join('');

    const targetId = gameState.pity.eliteTarget;
    if (targetId) {
      const kills = gameState.pity.huntingKillsByType[targetId] || 0;
      const pct = Math.round(getEliteChance(targetId) * 100);
      pityEl.textContent = `目標擊殺：${kills} / ${HUNTING_CONFIG.elitePityThreshold}（菁英機率 +${pct}%）`;
    } else {
      pityEl.textContent = '請選擇 1 種怪物作為菁英追蹤目標';
    }
  }

  const slots = getHuntingSlots();
  arenaEl.innerHTML = slots
    .map((m) => {
      const pct = Math.max(0, Math.round((m.hp / m.maxHp) * 100));
      return `
        <div class="monster-card ${m.isElite ? 'elite' : ''} ${m.respawning ? 'respawning' : ''}" data-slot="${m.slotIndex}">
          <div class="monster-emoji">${m.icon}</div>
          <div class="monster-name">${m.name}</div>
          <div class="hp-bar-wrap"><div class="hp-bar-fill" style="width:${pct}%"></div></div>
          <div class="hp-text">${m.respawning ? '重生冷卻中...' : `${m.hp} / ${m.maxHp} HP`}</div>
        </div>
      `;
    })
    .join('');

  arenaEl.querySelectorAll('.monster-card').forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.slot);
      const res = attackMonsterSlot(idx);
      if (!res) return;
      spawnFloatingDamage(card, res.damage, res.isCrit);
      if (res.killed) {
        const dropText = res.drops.map((d) => `${d.name}×${d.amount}`).join('、');
        showToast(
          `擊殺 ${res.monsterName}！+${res.expGain} 經驗${dropText ? `｜獲得 ${dropText}` : ''}`,
          res.wasElite ? 'warning' : 'success'
        );
        if (res.leveledUp) {
          showToast(`🎉 狩獵等級提升至 Lv.${res.newLevel}！`, 'success');
        }
      }
    });
  });
}

/* =========================================================
   區域二：礦業渲染
   ========================================================= */

export function renderMining() {
  const lv = gameState.zones.mining.level;
  const pityEl = document.getElementById('emerald-pity-info');
  const chestBtn = document.getElementById('btn-open-dwarf-chest');
  const stageEl = document.getElementById('mining-stage');
  if (!pityEl || !chestBtn || !stageEl) return;

  const state = getMiningState();
  const emeraldCount = getItemCount('emerald');

  if (lv < MINING_CONFIG.emeraldUnlockLevel) {
    pityEl.textContent = `💚 翡翠保底（Lv.${MINING_CONFIG.emeraldUnlockLevel} 解鎖）`;
    chestBtn.disabled = true;
    chestBtn.textContent = `開啟寶箱（${emeraldCount}/${MINING_CONFIG.emeraldPerDwarfChest}）`;
  } else {
    const chancePct = (state.emeraldChance * 100).toFixed(2);
    pityEl.textContent = `💚 翡翠保底：${gameState.pity.miningTotalSinceEmerald} / 249（機率 ${chancePct}%）｜持有翡翠：${emeraldCount}`;
    chestBtn.disabled = emeraldCount < MINING_CONFIG.emeraldPerDwarfChest;
    chestBtn.textContent = `開啟矮人寶箱（${emeraldCount}/${MINING_CONFIG.emeraldPerDwarfChest}）`;
  }

  const ore = state.currentOre;
  const orePct = state.miningTarget === 'ore' ? Math.round(state.progress * 100) : 0;
  const emPct = state.miningTarget === 'emerald' ? Math.round(state.progress * 100) : 0;
  const probs = getOreProbabilities();

  stageEl.innerHTML = `
    <div class="prob-chips">
      ${probs.map((p) => `<span class="chip">${p.ore.icon} ${p.ore.name} ${(p.chance * 100).toFixed(1)}%</span>`).join('')}
    </div>
    <div class="mining-nodes-grid">
      <div class="ore-card">
        <div class="ore-emoji">${ore.icon}</div>
        <h3>${ore.name}</h3>
        <p class="muted">挖掘時間：${state.effectiveOreTimeSec} 秒｜經驗 +${ore.exp}</p>
        <div class="progress-track"><div class="progress-fill mining" style="width:${orePct}%"></div></div>
        <button type="button" class="btn btn-primary" id="btn-mine-ore" ${state.isMining ? 'disabled' : ''}>
          ${state.miningTarget === 'ore' ? `挖掘中 (${orePct}%)` : '⛏️ 開始挖掘'}
        </button>
      </div>
      ${state.emeraldAvailable ? `
        <div class="ore-card emerald-node">
          <div class="ore-emoji">💚</div>
          <h3>幸運翡翠礦脈！</h3>
          <p class="muted">挖掘時間：${state.effectiveEmeraldTimeSec} 秒｜經驗 +80</p>
          <div class="progress-track"><div class="progress-fill" style="background:var(--color-success);width:${emPct}%"></div></div>
          <button type="button" class="btn btn-accent" id="btn-mine-emerald" ${state.isMining ? 'disabled' : ''}>
            ${state.miningTarget === 'emerald' ? `挖掘中 (${emPct}%)` : '💎 挖掘翡翠'}
          </button>
        </div>
      ` : ''}
    </div>
  `;

  document.getElementById('btn-mine-ore')?.addEventListener('click', () => startMining('ore'));
  document.getElementById('btn-mine-emerald')?.addEventListener('click', () => startMining('emerald'));
}

/* =========================================================
   區域三：漁業渲染
   ========================================================= */

export function renderFishing() {
  const capEl = document.getElementById('fishing-potion-cap-info');
  const rodEl = document.getElementById('fishing-rod-info');
  const stageEl = document.getElementById('fishing-stage');
  if (!capEl || !rodEl || !stageEl) return;

  const fState = getFishingState();
  const { rod, bait, waitReduction, seaCreatureChance } = fState.modifiers;

  capEl.textContent = `🧪 地牢藥水攜帶上限：${getPotionCap()} 瓶`;
  rodEl.textContent = `${rod.icon} 魚竿：${rod.name}${bait ? `｜${bait.icon} 魚餌：${bait.name}` : '｜未裝魚餌'}`;

  let statusText = '點擊「拋竿」開始垂釣';
  let btnText = '🎣 拋竿';
  if (fState.phase === 'waiting') {
    statusText = '浮標漂浮中，請靜候魚兒上鉤...';
    btnText = '⏳ 等待上鉤中...';
  } else if (fState.phase === 'hooked') {
    statusText = '❗ 有動靜了！快點擊拉竿！';
    btnText = '🔥 立即拉竿！';
  }

  stageEl.innerHTML = `
    <div class="fishing-pond">
      <div class="bobber-icon ${fState.phase}">${fState.phase === 'hooked' ? '❗' : rod.icon}</div>
      <h3>${statusText}</h3>
      <p class="muted">
        等待縮時：${Math.round(waitReduction * 100)}% ｜ 海怪出現率：${Math.round(seaCreatureChance * 100)}%
      </p>
      <button type="button" class="btn ${fState.phase === 'hooked' ? 'btn-accent' : 'btn-primary'}" id="btn-fish-action" ${fState.phase === 'waiting' ? 'disabled' : ''}>
        ${btnText}
      </button>
    </div>
  `;

  document.getElementById('btn-fish-action')?.addEventListener('click', () => {
    if (fState.phase === 'idle') {
      castRod();
    } else if (fState.phase === 'hooked') {
      const res = reelIn();
      if (!res) return;
      const extra = res.gotRodPart ? '｜額外獲得 🧵 強化釣線軸×1' : '';
      showToast(
        `${res.catchIcon} 釣獲 ${res.catchName}（+${res.expGain} 經驗）${extra}`,
        res.isSeaCreature ? 'warning' : 'success'
      );
      if (res.leveledUp) {
        showToast(`🎉 漁業等級提升至 Lv.${res.newLevel}！`, 'success');
      }
    }
  });
}

/* =========================================================
   區域四：地牢渲染與漸進式開箱
   ========================================================= */

function openProgressiveChestModal() {
  let step = 0;
  const maxStep = 3;

  const renderStep = () => {
    if (step < maxStep) {
      openModal(
        '🎁 地牢戰利品寶箱',
        `
          <div class="chest-stage">
            <div class="chest-icon ${step > 0 ? 'shaking' : ''}" id="btn-chest-tap">🧰</div>
            <p>點擊寶箱蓄積幸運能量（${step} / ${maxStep}）</p>
            <button type="button" class="btn btn-accent" id="btn-chest-tap-btn">敲擊寶箱！</button>
          </div>
        `
      );
      const handleTap = () => {
        audio.playChestTick(step);
        step += 1;
        renderStep();
      };
      document.getElementById('btn-chest-tap')?.addEventListener('click', handleTap);
      document.getElementById('btn-chest-tap-btn')?.addEventListener('click', handleTap);
    } else {
      const result = openDungeonChest();
      if (!result) return;
      const listHtml = result.rewards
        .map(
          (r) => `
          <div class="item-row">
            <span class="item-title ${r.isRare ? 'rarity-legendary' : ''}">${r.icon} ${r.name} × ${r.amount}</span>
            <span class="badge">${r.isRare ? '稀有獎勵' : '一般素材'}</span>
          </div>`
        )
        .join('');

      openModal(
        '✨ 寶箱開啟成功！',
        `
          <div class="chest-stage">
            <div class="chest-icon">🎉</div>
            ${listHtml}
            <button type="button" class="btn btn-primary" id="btn-chest-done">收下戰利品</button>
          </div>
        `
      );
      document.getElementById('btn-chest-done')?.addEventListener('click', () => {
        closeModal();
        renderAll();
      });
    }
  };

  renderStep();
}

export function renderDungeon() {
  const stageEl = document.getElementById('dungeon-stage');
  if (!stageEl) return;

  const dState = getDungeonState();

  if (!dState.active) {
    stageEl.innerHTML = `
      <div class="floor-grid">
        ${DUNGEON_FLOORS.map((f) => {
          const unlocked = isFloorUnlocked(f.floor);
          return `
            <div class="card">
              <h3>${f.name}</h3>
              <p class="muted">解鎖條件：地牢 Lv.${f.unlockLevel}｜通關經驗：+${f.clearExp}</p>
              <p class="muted">魔王：${f.boss.icon} ${f.boss.name}（${f.boss.hp} HP）</p>
              <button type="button" class="btn ${unlocked ? 'btn-primary' : ''}" data-enter-floor="${f.floor}" ${unlocked ? '' : 'disabled'}>
                ${unlocked ? '⚔️ 進入挑戰' : `🔒 需地牢 Lv.${f.unlockLevel}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    stageEl.querySelectorAll('[data-enter-floor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = startDungeonFloor(Number(btn.dataset.enterFloor));
        if (!res.ok) showToast(res.reason, 'error');
      });
    });
    return;
  }

  const p = dState.player;
  const e = dState.enemy;
  const pHpPct = Math.round((p.hp / p.maxHp) * 100);
  const pMpPct = Math.round((p.mp / p.maxMp) * 100);
  const eHpPct = e ? Math.round((e.hp / e.maxHp) * 100) : 0;

  const activeSkillId = gameState.equipment.activeSkillId;
  const skill = activeSkillId ? getSkillComputedStats(activeSkillId) : null;
  const canSkill =
    dState.phase === 'combat' &&
    skill &&
    skill.unlocked &&
    p.skillCooldown === 0 &&
    p.mp >= skill.mpCost;

  stageEl.innerHTML = `
    <div class="sub-toolbar">
      <span>🏰 第 ${dState.floorNumber} 層｜第 ${dState.battleIndex + 1} / ${DUNGEON_CONFIG.battlesPerFloor} 戰</span>
      <button type="button" class="btn btn-sm" id="btn-dungeon-exit">撤退返回</button>
    </div>

    <div class="combat-arena">
      <div class="combat-unit">
        <h3>🧑 冒險者</h3>
        <div class="hp-bar-wrap"><div class="hp-bar-fill player" style="width:${pHpPct}%"></div></div>
        <div class="hp-text">❤️ HP：${p.hp} / ${p.maxHp}</div>
        <div class="hp-bar-wrap"><div class="hp-bar-fill mp" style="width:${pMpPct}%"></div></div>
        <div class="hp-text">💧 MP：${p.mp} / ${p.maxMp}</div>
        <div class="hp-text">🧪 藥水：${p.potions} / ${p.potionCap} 瓶</div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-d-atk" ${dState.phase !== 'combat' ? 'disabled' : ''}>🗡️ 普攻</button>
          <button type="button" class="btn btn-accent" id="btn-d-skill" ${canSkill ? '' : 'disabled'}>
            ${skill ? `${skill.icon} ${skill.name} (${skill.mpCost}MP${p.skillCooldown > 0 ? ` / CD:${p.skillCooldown}` : ''})` : '未裝備技能'}
          </button>
          <button type="button" class="btn" id="btn-d-potion" ${dState.phase === 'combat' && p.potions > 0 && p.hp < p.maxHp ? '' : 'disabled'}>🧪 藥水</button>
        </div>
      </div>

      ${e ? `
        <div class="combat-unit ${e.isBoss ? 'boss' : ''}">
          <h3>${e.icon} ${e.name} ${e.isBoss ? '<span class="badge rarity-mythic">BOSS</span>' : ''}</h3>
          <div class="hp-bar-wrap"><div class="hp-bar-fill" style="width:${eHpPct}%"></div></div>
          <div class="hp-text">❤️ HP：${e.hp} / ${e.maxHp}</div>
          <div class="hp-text">⚔️ 攻擊力：${e.atk}</div>
        </div>
      ` : ''}
    </div>

    ${dState.phase === 'cleared' && dState.pendingChest && !dState.pendingChest.opened ? `
      <div class="card" style="text-align:center;">
        <h3>🏆 通關成功！戰利品寶箱已出現</h3>
        <button type="button" class="btn btn-accent" id="btn-open-dungeon-chest">🎁 開啟戰利品寶箱</button>
      </div>
    ` : ''}

    <div class="combat-log">
      ${dState.logs.map((line) => `<div>${line}</div>`).join('')}
    </div>
  `;

  document.getElementById('btn-dungeon-exit')?.addEventListener('click', exitDungeon);
  document.getElementById('btn-d-atk')?.addEventListener('click', playerBasicAttack);
  document.getElementById('btn-d-skill')?.addEventListener('click', () => {
    const res = playerUseSkill();
    if (res && !res.ok && res.reason) showToast(res.reason, 'warning');
  });
  document.getElementById('btn-d-potion')?.addEventListener('click', playerUsePotion);
  document.getElementById('btn-open-dungeon-chest')?.addEventListener('click', openProgressiveChestModal);
}

/* =========================================================
   核心分頁：裝備 / 倉庫（含合成彈窗）/ 鍛造爐
   ========================================================= */

export function renderEquipment() {
  const el = document.getElementById('equipment-container');
  if (!el) return;

  const stats = getPlayerStats();
  const baitsOwned = Object.values(ITEMS).filter(
    (it) => it.category === 'bait' && getItemCount(it.id) > 0
  );

  el.innerHTML = `
    <div class="section-grid">
      <div class="card">
        <h3>🗡️ 武器（當前：${stats.weapon.icon} ${stats.weapon.name}）</h3>
        ${gameState.owned.weapons.map((wId) => {
          const w = WEAPONS[wId];
          if (!w) return '';
          const equipped = gameState.equipment.weaponId === wId;
          const enhText = w.category === 'dungeon' && gameState.dungeonWeaponEnhanceLevel > 0
            ? ` (+${gameState.dungeonWeaponEnhanceLevel})`
            : '';
          return `
            <div class="item-row">
              <div class="item-info">
                <span class="item-title rarity-${w.rarity}">${w.icon} ${w.name}${enhText}</span>
                <span class="item-sub">ATK ${w.atk}｜暴擊 ${Math.round(w.critChance * 100)}%</span>
              </div>
              <button type="button" class="btn btn-sm ${equipped ? 'btn-primary' : ''}" data-eq-weapon="${wId}" ${equipped ? 'disabled' : ''}>
                ${equipped ? '已裝備' : '裝備'}
              </button>
            </div>`;
        }).join('')}
      </div>

      <div class="card">
        <h3>🛡️ 鎧甲（當前：${stats.armor ? `${stats.armor.icon} ${stats.armor.name}` : '無'}）</h3>
        ${gameState.owned.armors.length === 0 ? '<p class="muted">尚未鍛造任何鎧甲。</p>' : ''}
        ${gameState.owned.armors.map((aId) => {
          const a = ARMORS[aId];
          if (!a) return '';
          const equipped = gameState.equipment.armorId === aId;
          return `
            <div class="item-row">
              <div class="item-info">
                <span class="item-title rarity-${a.rarity}">${a.icon} ${a.name}</span>
                <span class="item-sub">+${a.hp} HP｜+${a.def} DEF</span>
              </div>
              <button type="button" class="btn btn-sm ${equipped ? 'btn-primary' : ''}" data-eq-armor="${aId}" ${equipped ? 'disabled' : ''}>
                ${equipped ? '已裝備' : '裝備'}
              </button>
            </div>`;
        }).join('')}
      </div>

      <div class="card">
        <h3>🎣 魚竿與魚餌</h3>
        ${gameState.owned.rods.map((rId) => {
          const r = FISHING_RODS[rId];
          if (!r) return '';
          const equipped = gameState.equipment.rodId === rId;
          return `
            <div class="item-row">
              <div class="item-info">
                <span class="item-title rarity-${r.rarity}">${r.icon} ${r.name}</span>
                <span class="item-sub">縮時 ${Math.round(r.waitReduction * 100)}%｜海怪 +${Math.round(r.seaCreatureBonus * 100)}%</span>
              </div>
              <button type="button" class="btn btn-sm ${equipped ? 'btn-primary' : ''}" data-eq-rod="${rId}" ${equipped ? 'disabled' : ''}>
                ${equipped ? '已裝備' : '裝備'}
              </button>
            </div>`;
        }).join('')}
        <hr style="border-color:var(--border-subtle);" />
        ${baitsOwned.length === 0 ? '<p class="muted">倉庫中無魚餌（可在倉庫用魚類合成）。</p>' : ''}
        ${baitsOwned.map((b) => {
          const equipped = gameState.equipment.baitId === b.id;
          return `
            <div class="item-row">
              <div class="item-info">
                <span class="item-title">${b.icon} ${b.name} × ${getItemCount(b.id)}</span>
                <span class="item-sub">縮時 ${Math.round(b.waitReduction * 100)}%</span>
              </div>
              <button type="button" class="btn btn-sm ${equipped ? 'btn-primary' : ''}" data-eq-bait="${b.id}">
                ${equipped ? '卸下' : '裝備'}
              </button>
            </div>`;
        }).join('')}
      </div>

      <div class="card">
        <h3>✨ 地牢主動技能（三選一）</h3>
        ${Object.keys(SKILLS).map((skId) => {
          const sk = getSkillComputedStats(skId);
          const equipped = gameState.equipment.activeSkillId === skId;
          return `
            <div class="item-row">
              <div class="item-info">
                <span class="item-title">${sk.icon} ${sk.name} ${sk.unlocked ? `(熟練 Lv.${sk.masteryLevel})` : '🔒 未解鎖'}</span>
                <span class="item-sub">${sk.unlocked ? `倍率 ${sk.multiplier}x｜${sk.mpCost} MP｜CD ${sk.cooldown} 回合` : '吸收對應屬性晶石解鎖'}</span>
              </div>
              <button type="button" class="btn btn-sm ${equipped ? 'btn-accent' : ''}" data-eq-skill="${skId}" ${!sk.unlocked || equipped ? 'disabled' : ''}>
                ${equipped ? '攜帶中' : '攜帶'}
              </button>
            </div>`;
        }).join('')}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-eq-weapon]').forEach((b) => {
    b.addEventListener('click', () => {
      gameState.equipment.weaponId = b.dataset.eqWeapon;
      saveGame();
      audio.playClick(false);
      renderAll();
    });
  });
  el.querySelectorAll('[data-eq-armor]').forEach((b) => {
    b.addEventListener('click', () => {
      gameState.equipment.armorId = b.dataset.eqArmor;
      saveGame();
      audio.playClick(false);
      renderAll();
    });
  });
  el.querySelectorAll('[data-eq-rod]').forEach((b) => {
    b.addEventListener('click', () => {
      gameState.equipment.rodId = b.dataset.eqRod;
      saveGame();
      audio.playClick(false);
      renderAll();
    });
  });
  el.querySelectorAll('[data-eq-bait]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.eqBait;
      gameState.equipment.baitId = gameState.equipment.baitId === id ? null : id;
      saveGame();
      audio.playClick(false);
      renderAll();
    });
  });
  el.querySelectorAll('[data-eq-skill]').forEach((b) => {
    b.addEventListener('click', () => {
      gameState.equipment.activeSkillId = b.dataset.eqSkill;
      saveGame();
      audio.playClick(false);
      renderAll();
    });
  });
}

/** 倉庫點擊「合成」彈窗 */
function openCraftModal(sourceItemId) {
  const recipes = WAREHOUSE_RECIPES.filter((r) =>
    r.ingredients.some((ing) => ing.itemId === sourceItemId)
  );
  if (recipes.length === 0) return;

  const html = recipes
    .map((r) => {
      const out = ITEMS[r.outputItemId];
      const canCraft = r.ingredients.every((ing) => getItemCount(ing.itemId) >= ing.amount);
      const ingText = r.ingredients
        .map((ing) => `${ITEMS[ing.itemId]?.icon || ''} ${ITEMS[ing.itemId]?.name} (${getItemCount(ing.itemId)}/${ing.amount})`)
        .join(' + ');

      return `
        <div class="item-row">
          <div class="item-info">
            <span class="item-title">${out.icon} ${out.name} × ${r.outputAmount}</span>
            <span class="item-sub">需求：${ingText}</span>
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-craft-recipe="${r.id}" ${canCraft ? '' : 'disabled'}>合成</button>
        </div>
      `;
    })
    .join('');

  openModal(`🧪 合成目標清單（來源：${ITEMS[sourceItemId]?.name || sourceItemId}）`, html);

  document.querySelectorAll('[data-craft-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const recipe = WAREHOUSE_RECIPES.find((r) => r.id === btn.dataset.craftRecipe);
      if (!recipe) return;
      if (!recipe.ingredients.every((ing) => getItemCount(ing.itemId) >= ing.amount)) return;

      recipe.ingredients.forEach((ing) => consumeItem(ing.itemId, ing.amount));
      addItem(recipe.outputItemId, recipe.outputAmount);
      audio.playEvolve();
      saveGame();
      showToast(`合成成功！獲得 ${ITEMS[recipe.outputItemId]?.name} × ${recipe.outputAmount}`, 'success');
      openCraftModal(sourceItemId);
      renderAll();
    });
  });
}

export function renderInventory() {
  const el = document.getElementById('inventory-container');
  if (!el) return;

  const entries = Object.entries(gameState.inventory).filter(([, qty]) => qty > 0);
  if (entries.length === 0) {
    el.innerHTML = '<div class="placeholder-box">倉庫目前空空如也，快去狩獵、挖礦或釣魚吧！</div>';
    return;
  }

  el.innerHTML = `
    <div class="section-grid">
      ${entries.map(([itemId, qty]) => {
        const it = ITEMS[itemId];
        if (!it) return '';
        const hasRecipe = WAREHOUSE_RECIPES.some((r) =>
          r.ingredients.some((ing) => ing.itemId === itemId)
        );
        const isCrystal = it.category === 'crystal';

        return `
          <div class="item-row">
            <div class="item-info">
              <span class="item-title rarity-${it.rarity}">${it.icon} ${it.name} × ${qty}</span>
              <span class="item-sub">${it.desc}</span>
            </div>
            <div class="btn-row">
              ${hasRecipe ? `<button type="button" class="btn btn-sm btn-primary" data-open-craft="${itemId}">合成</button>` : ''}
              ${isCrystal ? `<button type="button" class="btn btn-sm btn-accent" data-absorb-crystal="${itemId}">吸收</button>` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  el.querySelectorAll('[data-open-craft]').forEach((btn) => {
    btn.addEventListener('click', () => openCraftModal(btn.dataset.openCraft));
  });

  el.querySelectorAll('[data-absorb-crystal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = absorbCrystal(btn.dataset.absorbCrystal);
      if (!res.ok) {
        showToast(res.reason, 'error');
        return;
      }
      showToast(
        res.wasLocked
          ? `✨ 解鎖主動技能【${res.skillName}】！`
          : `✨ 【${res.skillName}】熟練度提升${res.masteryLeveledUp ? `至 Lv.${res.masteryLevel}` : ''}！`,
        'success'
      );
      renderAll();
    });
  });
}

export function renderForge() {
  const el = document.getElementById('forge-container');
  if (!el) return;

  const seq = DUNGEON_CONFIG.enhanceCostSequence;
  const enhLv = gameState.dungeonWeaponEnhanceLevel;
  const nextCost = enhLv < seq.length ? seq[enhLv] : null;
  const stoneCount = getItemCount('dungeon_enhance_stone');
  const hasDungeonWeapon = gameState.owned.weapons.some((id) => WEAPONS[id]?.category === 'dungeon');

  el.innerHTML = `
    <div class="card" style="margin-bottom:12px;">
      <h3>🔨 地牢專屬武器強化（進化後保留強化等級）</h3>
      <p class="muted">
        當前強化等級：+${enhLv}（基礎傷害 +${enhLv * 2}%）｜持有地牢淬火石：${stoneCount}
      </p>
      <div>
        <button type="button" class="btn btn-accent" id="btn-enhance-dungeon-weapon" ${!hasDungeonWeapon || nextCost === null || stoneCount < nextCost ? 'disabled' : ''}>
          ${nextCost === null ? '已達最高強化' : `強化武器（消耗 ${nextCost} 個地牢淬火石）`}
        </button>
      </div>
    </div>

    <div class="section-grid">
      ${FORGE_RECIPES.map((rec) => {
        const target =
          rec.targetType === 'weapon'
            ? WEAPONS[rec.targetId]
            : rec.targetType === 'armor'
              ? ARMORS[rec.targetId]
              : FISHING_RODS[rec.targetId];
        if (!target) return '';

        const ownedList =
          rec.targetType === 'weapon'
            ? gameState.owned.weapons
            : rec.targetType === 'armor'
              ? gameState.owned.armors
              : gameState.owned.rods;

        const alreadyOwned = ownedList.includes(rec.targetId);
        const prereqOk = !rec.requiresOwnedEquipId || ownedList.includes(rec.requiresOwnedEquipId);
        const matsOk = rec.ingredients.every((ing) => getItemCount(ing.itemId) >= ing.amount);
        const canForge = !alreadyOwned && prereqOk && matsOk;

        const ingText = rec.ingredients
          .map((ing) => `${ITEMS[ing.itemId]?.icon || ''} ${ITEMS[ing.itemId]?.name} (${getItemCount(ing.itemId)}/${ing.amount})`)
          .join(' + ');

        return `
          <div class="item-row">
            <div class="item-info">
              <span class="item-title rarity-${target.rarity}">${target.icon} ${target.name}</span>
              <span class="item-sub">${ingText}</span>
              ${!prereqOk ? '<span class="item-sub" style="color:var(--color-danger);">需先擁有前置裝備</span>' : ''}
            </div>
            <button type="button" class="btn btn-sm ${canForge ? 'btn-primary' : ''}" data-forge-id="${rec.id}" ${canForge ? '' : 'disabled'}>
              ${alreadyOwned ? '已擁有' : rec.isDungeonEvolution ? '進化' : '鍛造'}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.getElementById('btn-enhance-dungeon-weapon')?.addEventListener('click', () => {
    const res = enhanceDungeonWeapon();
    if (!res.ok) {
      showToast(res.reason, 'error');
      return;
    }
    showToast(`🔥 地牢武器強化至 +${res.newLevel}（基礎傷害 +${res.bonusPercent}%）！`, 'success');
    renderAll();
  });

  el.querySelectorAll('[data-forge-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = FORGE_RECIPES.find((r) => r.id === btn.dataset.forgeId);
      if (!rec) return;
      if (!rec.ingredients.every((ing) => getItemCount(ing.itemId) >= ing.amount)) return;

      rec.ingredients.forEach((ing) => consumeItem(ing.itemId, ing.amount));
      if (rec.targetType === 'weapon') {
        gameState.owned.weapons.push(rec.targetId);
        gameState.equipment.weaponId = rec.targetId;
      } else if (rec.targetType === 'armor') {
        gameState.owned.armors.push(rec.targetId);
        gameState.equipment.armorId = rec.targetId;
      } else if (rec.targetType === 'rod') {
        gameState.owned.rods.push(rec.targetId);
        gameState.equipment.rodId = rec.targetId;
      }

      audio.playEvolve();
      saveGame();
      showToast(`🔥 鍛造成功並自動裝備！`, 'success');
      renderAll();
    });
  });
}

/** 一次刷新所有畫面 */
export function renderAll() {
  refreshShellUI();
  renderHunting();
  renderMining();
  renderFishing();
  renderDungeon();
  renderEquipment();
  renderInventory();
  renderForge();
}
