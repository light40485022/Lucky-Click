/**
 * js/main.js
 * =========================================================
 * 《Lucky Click》主程式入口
 * 負責：初始化所有模組、綁定導覽／設定／工具列事件與啟動主流程。
 * =========================================================
 */

import {
  gameState,
  loadGame,
  saveGame,
  exportSaveString,
  importSaveString,
  resetGame,
} from './state.js';
import { audio } from './audio.js';
import { initAdmin } from './admin.js';
import { initHunting, setEliteTarget } from './hunting.js';
import { initMining, openDwarfChest } from './mining.js';
import { initFishing } from './fishing.js';
import { initDungeon } from './dungeon.js';
import {
  showToast,
  closeModal,
  renderAll,
  renderMining,
  refreshShellUI,
} from './ui.js';

/** 綁定頂部與主導覽列切換 */
function bindNavigation() {
  const buttons = document.querySelectorAll('.nav-btn[data-view]');
  const panels = document.querySelectorAll('.view-panel');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = `view-${btn.dataset.view}`;
      buttons.forEach((b) => b.classList.remove('active'));
      panels.forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(targetId)?.classList.add('active');
      audio.playClick(false);
      renderAll();
    });
  });
}

/** 綁定設定頁（存檔／匯出／匯入／二次確認重置）與音效開關 */
function bindSettings() {
  const saveStatus = document.getElementById('save-status');
  const saveBox = document.getElementById('save-string-box');

  document.getElementById('btn-toggle-audio')?.addEventListener('click', () => {
    gameState.settings.muted = !gameState.settings.muted;
    saveGame();
    refreshShellUI();
  });

  document.getElementById('btn-save-now')?.addEventListener('click', () => {
    const ok = saveGame();
    if (saveStatus) saveStatus.textContent = ok ? '已儲存' : '存檔失敗';
    showToast(ok ? '進度已儲存至本機。' : '存檔失敗，請檢查瀏覽器權限。', ok ? 'success' : 'error');
  });

  document.getElementById('btn-export-save')?.addEventListener('click', () => {
    if (!saveBox) return;
    saveBox.value = exportSaveString();
    saveBox.select();
    showToast('已產生存檔字串，請妥善保存。', 'success');
  });

  document.getElementById('btn-import-save')?.addEventListener('click', () => {
    if (!saveBox) return;
    const ok = importSaveString(saveBox.value);
    if (ok) {
      renderAll();
      showToast('存檔匯入成功！', 'success');
    } else {
      showToast('存檔字串無效或格式錯誤。', 'error');
    }
  });

  document.getElementById('btn-reset-save')?.addEventListener('click', () => {
    if (!window.confirm('確定要重置所有遊戲進度嗎？此操作無法復原！')) return;
    if (!window.confirm('再次確認：所有等級、裝備與倉庫素材都將清空，確定繼續？')) return;
    resetGame();
    renderAll();
    showToast('進度已重置為初始狀態。', 'warning');
  });

  document.getElementById('btn-modal-close')?.addEventListener('click', closeModal);
}

/** 綁定區域工具列互動（菁英追蹤選單／矮人寶箱） */
function bindZoneToolbars() {
  document.getElementById('elite-target-select')?.addEventListener('change', (e) => {
    setEliteTarget(e.target.value);
  });

  document.getElementById('btn-open-dwarf-chest')?.addEventListener('click', () => {
    const res = openDwarfChest();
    if (!res.ok) {
      showToast(res.reason, 'error');
      return;
    }
    const lootStr = res.loot.map((l) => `${l.name}×${l.amount}`).join('、');
    showToast(
      `🎁 開啟矮人寶箱！獲得 ${lootStr}（+${res.expGain} 礦業經驗）`,
      res.gotSkyIron ? 'warning' : 'success'
    );
    if (res.leveledUp) {
      showToast(`🎉 礦業等級提升至 Lv.${res.newLevel}！`, 'success');
    }
    renderAll();
  });
}

/** 啟動遊戲主流程 */
function bootstrap() {
  loadGame();

  initHunting(() => renderAll());

  initMining(
    () => renderMining(),
    (reward) => {
      if (reward) {
        showToast(`⛏️ 獲得 ${reward.name}×${reward.amount}（+${reward.expGain} 經驗）`, 'success');
        if (reward.emeraldSpawned) {
          showToast('💚 礦脈深處閃耀綠光！額外發現「幸運翡翠」可供挖掘！', 'warning');
        }
        if (reward.leveledUp) {
          showToast(`🎉 礦業等級提升至 Lv.${reward.newLevel}！`, 'success');
        }
      }
      renderAll();
    }
  );

  initFishing(() => renderAll());
  initDungeon(() => renderAll());

  bindNavigation();
  bindSettings();
  bindZoneToolbars();

  initAdmin(() => {
    renderAll();
    showToast('管理員指令已套用。', 'success');
  });

  renderAll();
}

bootstrap();
