/* HBD BOSS — Level 1 Sea: press and hold to dive, collect bubbles on the way down. */
(function (HBD) {
  'use strict';
  class SeaGame extends HBD.MiniGame {
    constructor(container, opts) {
      super(container, opts, 'sea', {
        title: 'ทะเลลึกดำดิ่ง',
        instruction: 'กดค้างไว้เพื่อกลั้นหายใจแล้วดำลงไป เก็บฟองอากาศให้ครบ!',
        release_hint: 'ปล่อยนิ้ว = ขึ้นมาหายใจ',
        progress: 'ฟองอากาศ {n} / {total}'
      });
      const c = this.cfg;
      this.depth = 0; // 0 = surface, 1 = deepest
      this.got = 0;

      const btn = (this.area = document.createElement('button'));
      btn.type = 'button';
      btn.className = 'hbd-hold hbd-sea';
      btn.setAttribute('aria-label', this.text.instruction);
      btn.innerHTML = '<span class="hbd-sea__surface" aria-hidden="true"></span><span class="hbd-sea__gauge" aria-hidden="true"><i></i></span><span class="hbd-sea__hint" aria-hidden="true"></span>';
      btn.querySelector('.hbd-sea__hint').textContent = this.text.release_hint;
      this.gauge = btn.querySelector('.hbd-sea__gauge i');

      this.bubbles = c.depths.slice(0, c.bubbles).map((dep) => {
        const b = HBD.assets.el('bubbles', { cls: 'hbd-sea__bubble' });
        b.style.top = (c.topPad + dep * c.travel) * 100 + '%';
        b.style.left = 30 + Math.random() * 40 + '%';
        b.dataset.depth = dep;
        btn.appendChild(b);
        return b;
      });
      this.diver = document.createElement('span');
      this.diver.className = 'hbd-sea__diver';
      this.diver.style.top = c.topPad * 100 + '%';
      const heroEl = HBD.assets.src('boss_dive_body')
        ? (() => {
            const w = document.createElement('span');
            w.className = 'hbd-sea__hero';
            w.append(
              HBD.assets.el('boss_dive_leg1', { cls: 'hbd-part hbd-dive-leg1' }),
              HBD.assets.el('boss_dive_leg2', { cls: 'hbd-part hbd-dive-leg2' }),
              HBD.assets.el('boss_dive_body', { cls: 'hbd-part' })
            );
            return w;
          })()
        : HBD.assets.el('boss_freediving');
      const pupEl = HBD.assets.src('pup_swim_body')
        ? (() => {
            const w = document.createElement('span');
            w.className = 'hbd-sea__pup';
            w.append(
              HBD.assets.el('pup_swim_tail', { cls: 'hbd-part hbd-pup-tail' }),
              HBD.assets.el('pup_swim_leg', { cls: 'hbd-part hbd-pup-leg' }),
              HBD.assets.el('pup_swim_body', { cls: 'hbd-part' })
            );
            return w;
          })()
        : HBD.assets.el('bubble_snorkel', { cls: 'hbd-sea__pup' });
      this.diver.append(heroEl, pupEl);
      btn.appendChild(this.diver);
      this.stage.appendChild(btn);

      this.hold = HBD.bindHold(this, btn, () => this.run(), () => {});
      this.setProgress(0, this.bubbles.length);
    }
    run() {
      if (this._raf) return;
      const c = this.cfg;
      this.loop((dt) => {
        const down = this.hold.isHeld();
        this.depth = Math.max(0, Math.min(1, this.depth + (down ? c.diveSpeed : -c.riseSpeed) * dt));
        this.render();
        while (this.got < this.bubbles.length && this.depth >= +this.bubbles[this.got].dataset.depth) {
          this.bubbles[this.got].classList.add('is-got');
          this.got++;
          HBD.audio.play('collect');
          this.setProgress(this.got, this.bubbles.length);
        }
        if (this.got >= this.bubbles.length) { this.complete(false); return false; }
        return down || this.depth > 0;
      });
    }
    render() {
      this.gauge.style.height = this.depth * 100 + '%';
      // Reduced motion: the diver stays put; only the small depth gauge fills.
      if (!this.reduced) this.diver.style.transform = 'translateY(' + this.depth * this.cfg.travel * this.area.clientHeight + 'px)';
    }
    onEnd() {
      this.hold && this.hold.release();
      this.bubbles && this.bubbles.forEach((b) => b.classList.add('is-got'));
      if (this.diver && !this.reduced) this.diver.style.transform = ''; // float back up (CSS transition)
      if (this.gauge) this.gauge.style.height = '0%';
    }
  }
  SeaGame.CONFIG = {
    bubbles: 5,
    depths: [0.18, 0.36, 0.54, 0.72, 0.9], // where each bubble sits (0..1 of the dive)
    diveSpeed: 0.3,   // depth per second while holding (~3.5 s to the bottom)
    riseSpeed: 0.22,  // depth per second after release
    topPad: 0.08,     // diver start, fraction of stage height
    travel: 0.68      // fraction of stage height the diver moves
  };
  HBD.games.sea = SeaGame;
})(window.HBD);
