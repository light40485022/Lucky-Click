/**
 * js/admin.js
 * =========================================================
 * 《Lucky Click》管理員模式驗證與測試指令面板
 * 密碼：GAME_CONSTANTS.ADMIN_PASSWORD ('Hoshino_A_')
 * =========================================================
 */

import {
  GAME_CONSTANTS,
  ZONES,
  ITEMS,
  WEAPONS,
  ARMORS,
  FISHING_RODS,
  HUNTING_MONSTERS,
} from './data.js';
import { gameState, saveGame, addItem, consumeItem } from './state.js';

let isAdminUnlocked = false;
let onStateChangedCallback = null;

/** 驗證管理員密碼 */
export function verifyAdminPassword(input) {
  return input === GAME_CONSTANTS.ADMIN_PASSWORD;
}

/** 初始化管理員入口與面板事件 */
export function initAdmin(onStateChanged) {
  onStateChangedCallback = onStateChanged;

  const pwdInput = document.getElementById('admin-password-input');
  const loginBtn = document.getElementById('btn-admin-login');
  const lockBtn = document.getElementById('btn-admin-lock');
  const authMsg = document.getElementById('admin-auth-msg');
  const adminPanel = document.getElementById('admin-panel');

  if (!pwdInput || !loginBtn || !adminPanel) return;

  const attemptLogin = () => {
    const val = pwdInput.value;
    if (verifyAdminPassword(val)) {
      isAdminUnlocked = true;
      pwdInput.value = '';
      authMsg.textContent = '✅ 管理員驗證成功，已解鎖測試面板。';
      adminPanel.classList.remove('hidden');
      renderAdminControls();
    } else {
      authMsg.textContent = '❌ 密碼錯誤。';
    }
  };

  loginBtn.addEventListener('click', attemptLogin);
  pwdInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') attemptLogin();
  });

  if (lockBtn) {
    lockBtn.addEventListener('click', () => {
      isAdminUnlocked = false;
      adminPanel.classList.add('hidden');
      authMsg.textContent = '🔒 管理員面板已鎖定。';
    });
  }
}

/** 觸發存檔與畫面更新 */
function notifyChange() {
  saveGame();
  if (typeof onStateChangedCallback === 'function') {
    onStateChangedCallback();
  }
}

/** 渲染管理員測試控制項 */
export function renderAdminControls() {
  if (!isAdminUnlocked) return;
  const container = document.getElementById('admin-controls');
  if (!container) return;

  const itemOptions = Object.values(ITEMS)
    .map((it) => `<option value="${it.id}">${it.icon} ${it.name}</option>`)
    .join('');

  const equipOptions = [
    ...Object.values(WEAPONS).map((w) => `<option value="weapon:${w.id}">[武器] ${w.icon} ${w.name}</option>`),
    ...Object.values(ARMORS).map((a) => `<option value="armor:${a.id}">[鎧甲] ${a.icon} ${a.name}</option>`),
    ...Object.values(FISHING_RODS).map((r) => `<option value="rod:${r.id}">[魚竿] ${r.icon} ${r.name}</option>`),
  ].join('');

  const monsterOptions = Object.values(HUNTING_MONSTERS)
    .map((m) => `<option value="${m.id}">${m.icon} ${m.name}</option>`)
    .join('');

  container.innerHTML = `
    <!-- 1. 四大區域等級調整 -->
    <div class="admin-block">
      <h4>📊 四大區域等級調整</h4>
      ${Object.values(ZONES).map((z) => `
        <div class="admin-inline">
          <span>${z.icon} ${z.name}</span>
          <input type="number" id="adm-lv-${z.id}" min="1" max="${GAME_CONSTANTS.MAX_ZONE_LEVEL}" value="${gameState.zones[z.id].level}" />
          <button type="button" class="btn btn-sm" data-adm-set-lv="${z.id}">套用</button>
        </div>
      `).join('')}
    </div>

    <!-- 2. 增減任意素材 / 晶石 / 天鐵 -->
    <div class="admin-block">
      <h4>📦 增減任意素材／晶石／天鐵</h4>
      <select id="adm-item-select">${itemOptions}</select>
      <div class="admin-inline">
        <input type="number" id="adm-item-qty" min="1" value="10" />
        <button type="button" class="btn btn-sm btn-primary" id="adm-item-add">+ 增加</button>
        <button type="button" class="btn btn-sm btn-danger" id="adm-item-sub">- 減少</button>
      </div>
    </div>

    <!-- 3. 直接獲得指定裝備 -->
    <div class="admin-block">
      <h4>⚔️ 直接獲得指定裝備</h4>
      <select id="adm-equip-select">${equipOptions}</select>
      <div class="admin-inline">
        <button type="button" class="btn btn-sm btn-primary" id="adm-equip-grant">獲得並裝備</button>
      </div>
    </div>

    <!-- 4. 地牢解鎖與保底計數調整 -->
    <div class="admin-block">
      <h4>🏰 地牢解鎖與保底計數</h4>
      <div class="admin-inline">
        <button type="button" class="btn btn-sm ${gameState.dungeonProgress.forceUnlockAllFloors ? 'btn-accent' : ''}" id="adm-toggle-floors">
          ${gameState.dungeonProgress.forceUnlockAllFloors ? '✅ 已強制解鎖全地牢層數' : '強制解鎖所有地牢層數'}
        </button>
      </div>
      <div class="admin-inline">
        <span>翡翠保底計數：</span>
        <input type="number" id="adm-emerald-pity" min="0" max="249" value="${gameState.pity.miningTotalSinceEmerald}" />
        <button type="button" class="btn btn-sm" id="adm-set-emerald-pity">設定</button>
      </div>
      <div class="admin-inline">
        <select id="adm-elite-monster">${monsterOptions}</select>
        <input type="number" id="adm-elite-kills" min="0" max="200" value="50" />
        <button type="button" class="btn btn-sm" id="adm-set-elite-kills">設定擊殺數</button>
      </div>
    </div>
  `;

  // 綁定等級調整按鈕
  container.querySelectorAll('[data-adm-set-lv]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const zoneId = btn.dataset.admSetLv;
      const input = document.getElementById(`adm-lv-${zoneId}`);
      const lv = Math.min(GAME_CONSTANTS.MAX_ZONE_LEVEL, Math.max(1, Math.floor(Number(input.value) || 1)));
      gameState.zones[zoneId].level = lv;
      gameState.zones[zoneId].exp = 0;
      notifyChange();
    });
  });

  // 綁定增減物品
  document.getElementById('adm-item-add')?.addEventListener('click', () => {
    const itemId = document.getElementById('adm-item-select').value;
    const qty = Math.max(1, Math.floor(Number(document.getElementById('adm-item-qty').value) || 1));
    addItem(itemId, qty);
    notifyChange();
  });

  document.getElementById('adm-item-sub')?.addEventListener('click', () => {
    const itemId = document.getElementById('adm-item-select').value;
    const qty = Math.max(1, Math.floor(Number(document.getElementById('adm-item-qty').value) || 1));
    const current = gameState.inventory[itemId] || 0;
    consumeItem(itemId, Math.min(current, qty));
    notifyChange();
  });

  // 綁定直接獲得裝備
  document.getElementById('adm-equip-grant')?.addEventListener('click', () => {
    const val = document.getElementById('adm-equip-select').value;
    const [type, id] = val.split(':');
    if (type === 'weapon') {
      if (!gameState.owned.weapons.includes(id)) gameState.owned.weapons.push(id);
      gameState.equipment.weaponId = id;
    } else if (type === 'armor') {
      if (!gameState.owned.armors.includes(id)) gameState.owned.armors.push(id);
      gameState.equipment.armorId = id;
    } else if (type === 'rod') {
      if (!gameState.owned.rods.includes(id)) gameState.owned.rods.push(id);
      gameState.equipment.rodId = id;
    }
    notifyChange();
  });

  // 綁定強制解鎖所有地牢層數
  document.getElementById('adm-toggle-floors')?.addEventListener('click', () => {
    gameState.dungeonProgress.forceUnlockAllFloors = !gameState.dungeonProgress.forceUnlockAllFloors;
    notifyChange();
    renderAdminControls();
  });

  // 綁定翡翠保底計數
  document.getElementById('adm-set-emerald-pity')?.addEventListener('click', () => {
    const val = Math.min(249, Math.max(0, Math.floor(Number(document.getElementById('adm-emerald-pity').value) || 0)));
    gameState.pity.miningTotalSinceEmerald = val;
    notifyChange();
  });

  // 綁定菁英保底擊殺數
  document.getElementById('adm-set-elite-kills')?.addEventListener('click', () => {
    const monsterId = document.getElementById('adm-elite-monster').value;
    const val = Math.max(0, Math.floor(Number(document.getElementById('adm-elite-kills').value) || 0));
    gameState.pity.huntingKillsByType[monsterId] = val;
    notifyChange();
  });
}
