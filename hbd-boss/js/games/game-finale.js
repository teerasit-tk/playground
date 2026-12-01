/* HBD BOSS — Finale: blow out 3 candles.
 * One round control (88 px, style-guide §6.3):
 *   - mic supported: first press asks for the microphone; then blowing into it puts candles out.
 *   - mic denied / unavailable / not yet answered: press and hold the control (or the cake) to blow; a ring fills.
 * The mic stream is read for loudness only — nothing is recorded or sent — and stopped when the game ends.
 * Registered as HBD.games.finale and HBD.games.candle.
 */
(function (HBD) {
  'use strict';
  const RING = '<svg class="hbd-ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="44" pathLength="1"/><circle class="hbd-ring__fill" cx="50" cy="50" r="44" pathLength="1"/></svg>';
  const MIC = '<svg class="hbd-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const HAND = '<svg class="hbd-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5A5.5 5.5 0 0 1 5 17l-1.5-3a1.5 1.5 0 0 1 2.6-1.5L8 15"/></svg>';

  class FinaleGame extends HBD.MiniGame {
    constructor(container, opts) {
      super(container, opts, 'finale', {
        title: 'สุขสันต์วันเกิดนะ บอส! 🎂',
        instruction: 'อธิษฐานก่อนเป่าเทียนนะ ✨',
        instruction_mic: 'เป่าใส่ไมค์ได้เลย!',
        instruction_hold: 'หรือกดค้างที่เค้กเพื่อเป่าเทียน',
        mic_button: 'เป่าเลย',
        hold_button: 'กดค้างเพื่อเป่า',
        mic_request: 'ขอใช้ไมค์เพื่อเป่าเทียนนะ (ไม่มีการอัดเสียง)',
        mic_denied: 'ไม่เป็นไร! กดค้างที่เค้กแทนได้เลย',
        candles_left: 'เหลือเทียนอีก {n} เล่ม',
        candles_out: 'เย้! ดับครบแล้ว 🎉'
      });
      const c = this.cfg;
      this.lit = c.candles;
      this.charge = 0; // 0..1 on the current candle
      this.mic = null;
      this.mode = FinaleGame.micSupported() && this.opts.mic !== false ? 'ask' : 'hold';

      // Cake (pointer hold only; the keyboard uses the round control)
      const cake = (this.cake = document.createElement('div'));
      cake.className = 'hbd-hold hbd-cake';
      const box = document.createElement('span'); // flames are placed in % of this box, which matches the cake art
      box.className = 'hbd-cake__box';
      box.style.aspectRatio = c.cakeAspect;
      box.appendChild(HBD.assets.el('cake', { cls: 'hbd-cake__img' }));
      cake.appendChild(box);
      this.flames = c.flameSpots.slice(0, c.candles).map(([x, y]) => {
        const f = HBD.assets.el('flame', { cls: 'hbd-cake__flame' });
        f.style.left = x + '%'; f.style.top = y + '%';
        box.appendChild(f);
        return f;
      });

      // Round control + notes
      const ctr = document.createElement('div');
      ctr.className = 'hbd-finale__controls';
      const btn = (this.btn = document.createElement('button'));
      btn.type = 'button';
      btn.className = 'hbd-blow';
      btn.innerHTML = RING + '<span class="hbd-blow__icon"></span><span class="hbd-blow__label"></span>';
      this.note = document.createElement('p');
      this.note.className = 'hbd-finale__note';
      this.holdHint = document.createElement('p');
      this.holdHint.className = 'hbd-finale__hold';
      this.holdHint.textContent = this.text.instruction_hold;
      ctr.append(btn, this.note, this.holdHint);
      this.stage.append(cake, ctr);

      const blowStart = () => { if (this.mode === 'ask') { this.startMic(); return false; } this.run(); };
      this.holdCake = HBD.bindHold(this, cake, () => this.run(), () => {});
      this.holdBtn = HBD.bindHold(this, btn, blowStart, () => {});
      this.setMode(this.mode);
      this.status(HBD.fmt(this.text.candles_left, { n: this.lit }));
    }
    static micSupported() {
      return !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia &&
        (window.AudioContext || window.webkitAudioContext));
    }
    held() { return this.holdCake.isHeld() || this.holdBtn.isHeld(); }
    setMode(mode, denied) {
      this.mode = mode;
      const b = this.btn;
      b.dataset.mode = mode;
      b.querySelector('.hbd-blow__icon').innerHTML = mode === 'hold' ? HAND : MIC;
      b.querySelector('.hbd-blow__label').textContent = mode === 'hold' ? this.text.hold_button : this.text.mic_button;
      b.setAttribute('aria-label', mode === 'ask' ? this.text.mic_button + ' — ' + this.text.mic_request
        : mode === 'mic' ? this.text.instruction_mic : this.text.hold_button);
      b.setAttribute('aria-pressed', String(mode === 'mic'));
      this.note.textContent = mode === 'ask' ? this.text.mic_request : mode === 'mic' ? this.text.instruction_mic : '';
      this.note.hidden = mode === 'hold';
      if (denied) this.holdHint.textContent = this.text.mic_denied;
      this.holdHint.classList.toggle('is-main', mode === 'hold');
    }
    status(s) { this.progressEl.textContent = s; this.emit('progress', { n: this.cfg.candles - this.lit, total: this.cfg.candles }); }
    async startMic() {
      if (this.mic || this.done || this._asking) return;
      this._asking = true;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        if (this.done) { stream.getTracks().forEach((t) => t.stop()); return; }
        const AC = window.AudioContext || window.webkitAudioContext;
        const ctx = new AC();
        if (ctx.state === 'suspended') await ctx.resume();
        const an = ctx.createAnalyser();
        an.fftSize = 1024;
        ctx.createMediaStreamSource(stream).connect(an);
        this.mic = { stream, ctx, an, buf: new Float32Array(an.fftSize), floor: 0, samples: 0, t0: performance.now() };
        this.setMode('mic');
        this.instrEl.textContent = this.text.instruction_mic;
        this.run();
      } catch (e) {
        this.setMode('hold', true);
        this.emit('micerror', { name: e && e.name });
      } finally {
        this._asking = false;
      }
    }
    micBlowing() {
      const m = this.mic, c = this.cfg;
      if (!m) return false;
      m.an.getFloatTimeDomainData(m.buf);
      let s = 0;
      for (let i = 0; i < m.buf.length; i++) s += m.buf[i] * m.buf[i];
      const lvl = Math.sqrt(s / m.buf.length); // RMS 0..~1
      if (performance.now() - m.t0 < c.calibrateMs) { // learn the room's noise first
        m.floor = (m.floor * m.samples + lvl) / (m.samples + 1); m.samples++;
        return false;
      }
      return lvl > Math.max(c.micMin, m.floor * c.micFactor);
    }
    run() {
      if (this._raf) return;
      const c = this.cfg;
      this.loop((dt) => {
        const hold = this.held();
        const on = hold || this.micBlowing();
        const flame = this.flames[c.candles - this.lit];
        this.cake.classList.toggle('is-blowing', on);
        this.charge = on ? this.charge + (dt * 1000) / (hold ? c.holdMsPerCandle : c.micMsPerCandle)
          : Math.max(0, this.charge - dt * c.decayPerSec);
        if (flame) flame.style.setProperty('--blow', String(Math.min(1, this.charge)));
        if (this.charge >= 1 && flame) {
          flame.classList.add('is-out');
          this.lit--; this.charge = 0;
          HBD.audio.play('out');
          if (this.lit <= 0) { this.ring(1); this.finish(); return false; }
          this.status(HBD.fmt(this.text.candles_left, { n: this.lit }));
        }
        this.ring((c.candles - this.lit + Math.min(1, this.charge)) / c.candles);
        return !!this.mic || hold || this.charge > 0;
      });
    }
    ring(p) { this.btn.style.setProperty('--p', String(p)); }
    finish() {
      this.cake.classList.remove('is-blowing');
      this.status(this.text.candles_out);
      this.complete(false);
      if (this.opts.confetti !== false) HBD.confetti(this.opts.confettiHost || this.root); // no-op under reduced motion
    }
    stopMic() {
      if (!this.mic) return;
      this.mic.stream.getTracks().forEach((t) => t.stop());
      this.mic.ctx.close().catch(() => {});
      this.mic = null;
    }
    onEnd(skipped) {
      this.stopMic();
      if (this.holdCake) { this.holdCake.release(); this.holdBtn.release(); }
      if (this.btn) { this.btn.disabled = true; this.btn.setAttribute('aria-pressed', 'false'); this.note.hidden = true; this.holdHint.hidden = true; }
      if (this.flames) this.flames.forEach((f) => f.classList.add('is-out'));
      if (skipped) this.lit = 0;
      this.root.classList.add('is-celebrate'); // hook for the static sun burst in reduced motion
    }
  }
  FinaleGame.CONFIG = {
    candles: 3,
    cakeAspect: '480 / 452',                 // width / height of the cake image
    flameSpots: [[38.2, 0.5], [51.3, -3.5], [64.6, 0.5]], // flame centre per candle, % of cake.webp
    holdMsPerCandle: 500,  // hold fallback: 1.5 s for all 3 (style-guide §6.3)
    micMsPerCandle: 350,   // sustained blowing needed per candle
    decayPerSec: 0.6,      // progress on the current candle fades when you stop
    calibrateMs: 500,      // listen to room noise before counting a blow
    micMin: 0.06,          // minimum RMS that counts as blowing
    micFactor: 3           // ...or 3x the room noise, whichever is higher
  };
  HBD.games.finale = FinaleGame;
  HBD.games.candle = FinaleGame;
})(window.HBD);
