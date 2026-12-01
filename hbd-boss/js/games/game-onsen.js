/* HBD BOSS — Level 2 Onsen: tap 5 times to make steam rise. */
(function (HBD) {
  'use strict';
  class OnsenGame extends HBD.MiniGame {
    constructor(container, opts) {
      super(container, opts, 'onsen', {
        title: 'ออนเซ็นแช่สบาย',
        instruction: 'แตะ 5 ครั้งให้ไอน้ำลอยขึ้นมา',
        progress: 'ไอน้ำ {n} / {total}'
      });
      this.n = 0;
      const btn = (this.area = document.createElement('button'));
      btn.type = 'button';
      btn.className = 'hbd-tap hbd-onsen';
      btn.setAttribute('aria-label', this.text.instruction);
      btn.innerHTML = '<span class="hbd-onsen__pool" aria-hidden="true"></span>';
      const pals = document.createElement('span');
      pals.className = 'hbd-onsen__pals';
      pals.append(HBD.assets.el('boss_onsen'), HBD.assets.el('bubble_towel', { cls: 'hbd-onsen__pup' }));
      btn.appendChild(pals);
      this.stage.appendChild(btn);
      this.on(btn, 'click', () => this.tap());
      this.setProgress(0, this.cfg.taps);
    }
    tap() {
      if (this.done) return;
      const now = performance.now();
      if (now - (this._last || 0) < this.cfg.minGapMs) return;
      this._last = now;
      this.n++;
      const puff = HBD.assets.el('steam', { cls: 'hbd-onsen__puff' });
      // Reduced motion: puffs fade in at fixed spots and stay; otherwise they rise and fade out.
      puff.style.left = (this.reduced ? 12 + (this.n - 1) * 17 : 15 + Math.random() * 65) + '%';
      this.area.appendChild(puff);
      if (!this.reduced) puff.addEventListener('animationend', () => puff.remove(), { once: true });
      HBD.audio.play('steam');
      this.setProgress(this.n, this.cfg.taps);
      if (this.n >= this.cfg.taps) setTimeout(() => this.complete(false), this.reduced ? 200 : 700);
    }
  }
  OnsenGame.CONFIG = { taps: 5, minGapMs: 120 };
  HBD.games.onsen = OnsenGame;
})(window.HBD);
