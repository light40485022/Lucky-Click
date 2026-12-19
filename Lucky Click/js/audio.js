/**
 * js/audio.js
 * =========================================================
 * 《Lucky Click》Web Audio API 合成音效模組
 * 規格鐵則：完全零外部音效檔，使用 OscillatorNode 與 GainNode 即時合成。
 * =========================================================
 */

import { gameState } from './state.js';

class SoundEngine {
  constructor() {
    this.ctx = null;
  }

  /** 延遲初始化 AudioContext（需於使用者互動後啟用） */
  ensureContext() {
    if (gameState.settings.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** 播放單音節合成波 */
  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.08, volume = 0.12, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  /** 一般點擊 / 攻擊音效 */
  playClick(isCrit = false) {
    if (isCrit) {
      this.playTone({ freq: 520, endFreq: 980, type: 'triangle', duration: 0.10, volume: 0.16 });
      this.playTone({ freq: 780, endFreq: 1240, type: 'sine', duration: 0.09, volume: 0.12, delay: 0.03 });
    } else {
      this.playTone({ freq: 300, endFreq: 140, type: 'square', duration: 0.06, volume: 0.08 });
    }
  }

  /** 擊殺怪物音效 */
  playKill() {
    this.playTone({ freq: 240, endFreq: 480, type: 'triangle', duration: 0.11, volume: 0.13 });
    this.playTone({ freq: 480, endFreq: 720, type: 'sine', duration: 0.14, volume: 0.12, delay: 0.06 });
  }

  /** 挖礦敲擊 / 完成音效 */
  playMine(finished = false) {
    if (finished) {
      this.playTone({ freq: 660, endFreq: 880, type: 'triangle', duration: 0.12, volume: 0.14 });
      this.playTone({ freq: 990, type: 'sine', duration: 0.15, volume: 0.11, delay: 0.07 });
    } else {
      this.playTone({ freq: 420, endFreq: 210, type: 'triangle', duration: 0.05, volume: 0.09 });
    }
  }

  /** 漁業拋竿 / 上鉤提示音效 */
  playFishHook(isRare = false) {
    this.playTone({ freq: 520, endFreq: 780, type: 'sine', duration: 0.12, volume: 0.14 });
    if (isRare) {
      this.playTone({ freq: 880, endFreq: 1320, type: 'triangle', duration: 0.20, volume: 0.14, delay: 0.09 });
    }
  }

  /** 開箱漸進式音效（chestTick / chestOpen） */
  playChestTick(step = 0) {
    const base = 320 + step * 90;
    this.playTone({ freq: base, endFreq: base * 1.15, type: 'triangle', duration: 0.09, volume: 0.12 });
  }

  playChestOpen(isRare = false) {
    const notes = isRare ? [523, 659, 784, 1046] : [440, 554, 659];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'triangle', duration: 0.20, volume: 0.14, delay: idx * 0.07 });
    });
  }

  /** 升級 / 進化音效 */
  playEvolve() {
    const notes = [392, 523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'sine', duration: 0.22, volume: 0.14, delay: idx * 0.08 });
    });
  }
}

export const audio = new SoundEngine();
