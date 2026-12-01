/**
 * Optional Web Audio API Sound Effects
 * Zero external audio files. Safe fallback if muted or AudioContext unavailable.
 */
(function (global) {
  'use strict';

  const CONFIG = {
    masterGain: 0.18
  };

  class SoundFX {
    constructor(customConfig) {
      this.cfg = Object.assign({}, CONFIG, customConfig || {});
      this.muted = false;
      this.ctx = null;
      this._blowInterval = null;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.muted) {
        this.stopBlowLoop();
      }
    }

    isMuted() {
      return this.muted;
    }

    _ensureContext() {
      if (this.muted || typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    }

    playBubblePop() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      gain.gain.setValueAtTime(this.cfg.masterGain * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    playDuckDiveSplash() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      // Soft filtered noise splash + descending sub-tone
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.35);
      gain.gain.setValueAtTime(this.cfg.masterGain * 0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }

    playCreatureChime(index) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const notes = [523.25, 587.33, 659.25, 783.99]; // C5, D5, E5, G5
      const freq = notes[(index || 0) % notes.length];
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(this.cfg.masterGain * 0.5, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    }

    startBlowLoop() {
      this.stopBlowLoop();
      if (this.muted) return;
      this.playBubblePop();
      this._blowInterval = setInterval(() => {
        if (!this.muted) this.playBubblePop();
      }, 220);
    }

    stopBlowLoop() {
      if (this._blowInterval !== null) {
        clearInterval(this._blowInterval);
        this._blowInterval = null;
      }
    }

    playFinaleChime() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const chord = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      chord.forEach((freq, idx) => {
        const now = ctx.currentTime + idx * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(this.cfg.masterGain * 0.45, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
      });
    }
  }

  global.FreediveAssets = global.FreediveAssets || {};
  global.FreediveAssets.SoundFX = SoundFX;
})(typeof window !== 'undefined' ? window : globalThis);
