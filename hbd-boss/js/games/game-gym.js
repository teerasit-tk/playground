/* HBD BOSS — Level 3 Gym & park: tap to lift the dumbbell 10 times; the counter fills. */
(function (HBD) {
  'use strict';
  class GymGame extends HBD.MiniGame {
    constructor(container, opts) {
      super(container, opts, 'gym', {
        title: 'สวนสายฟิต',
        instruction: 'แตะเพื่อยกดัมเบลให้ครบ 10 ครั้ง!',
        progress: '{n} / {total} ครั้ง',
        cheer: 'อีกนิด! บับเบิลเชียร์อยู่นะ'
      });
      const c = this.cfg;
      this.n = 0;
      const btn = (this.area = document.createElement('button'));
      btn.type = 'button';
      btn.className = 'hbd-tap hbd-gym';
      btn.setAttribute('aria-label', this.text.instruction);
      this.lifter = document.createElement('span');
      this.lifter.className = 'hbd-gym__lifter';
      if (HBD.assets.src('boss_lift_body')) {
        const b = document.createElement('span');
        b.className = 'hbd-gym__boss';
        b.append(
          HBD.assets.el('boss_lift_body', { cls: 'hbd-part' }),
          HBD.assets.el('boss_lift_arm', { cls: 'hbd-part hbd-lift-arm' })
        );
        this.lifter.appendChild(b);
      } else {
        this.lifter.appendChild(HBD.assets.el('boss_dumbbell', { cls: 'hbd-gym__boss' }));
      }
      // The hero-lift art already holds a dumbbell; a separate one is drawn only for the placeholder (or if config.separateBell).
      if (c.separateBell != null ? c.separateBell : !HBD.assets.src('boss_dumbbell')) {
        this.lifter.appendChild(HBD.assets.el('dumbbell', { cls: 'hbd-gym__bell' }));
        this.lifter.classList.add('has-bell');
      }
      this.pup = HBD.assets.el('bubble_running', { cls: 'hbd-gym__pup' });
      this.cheerEl = document.createElement('span');
      this.cheerEl.className = 'hbd-gym__cheer';
      this.cheerEl.setAttribute('aria-hidden', 'true');
      btn.append(this.lifter, this.pup, this.cheerEl);

      const meter = (this.meter = document.createElement('div'));
      meter.className = 'hbd-meter';
      meter.setAttribute('role', 'progressbar');
      meter.setAttribute('aria-valuemin', '0');
      meter.setAttribute('aria-valuemax', String(c.reps));
      meter.setAttribute('aria-valuenow', '0');
      meter.innerHTML = '<i></i>';
      this.stage.append(btn, meter);
      this.on(btn, 'click', () => this.lift());
      this.setProgress(0, c.reps);
    }
    lift() {
      if (this.done) return;
      const now = performance.now(), c = this.cfg;
      if (now - (this._last || 0) < c.minGapMs) return;
      this._last = now;
      this.n++;
      this.lifter.classList.remove('is-up');
      this.pup.classList.remove('is-cheer');
      void this.lifter.offsetWidth; // restart the transition
      this.lifter.classList.add('is-up');
      this.pup.classList.add('is-cheer');
      clearTimeout(this._down);
      this._down = setTimeout(() => { this.lifter.classList.remove('is-up'); this.pup.classList.remove('is-cheer'); }, c.liftMs);
      this.meter.querySelector('i').style.width = (this.n / c.reps) * 100 + '%';
      this.meter.setAttribute('aria-valuenow', String(this.n));
      if (this.n === c.cheerAt) this.cheerEl.textContent = this.text.cheer;
      HBD.audio.play('lift');
      this.setProgress(this.n, c.reps);
      if (this.n >= c.reps) setTimeout(() => this.complete(false), c.liftMs);
    }
    onEnd() { clearTimeout(this._down); }
  }
  GymGame.CONFIG = { reps: 10, liftMs: 220, minGapMs: 110, cheerAt: 7, separateBell: null };
  HBD.games.gym = GymGame;
})(window.HBD);
