/* HBD BOSS — Level 4 Game room: tap 5 stars to collect them. Each star is its own button (Tab + Enter/Space). */
(function (HBD) {
  'use strict';
  class ArcadeGame extends HBD.MiniGame {
    constructor(container, opts) {
      super(container, opts, 'arcade', {
        title: 'ห้องเกมแสงนีออน',
        instruction: 'แตะเก็บดาวให้ครบ 5 ดวงเพื่อเริ่มด่าน',
        progress: 'ดาว {n} / {total}',
        star_aria: 'ดาวดวงที่ {n}'
      });
      const c = this.cfg;
      this.got = 0;
      const field = (this.area = document.createElement('div'));
      field.className = 'hbd-arcade';
      field.appendChild(HBD.assets.el('controller', { cls: 'hbd-arcade__pad' }));
      // Pick distinct cells in a cols x rows grid so stars never overlap, then jitter inside the cell.
      const cells = Array.from({ length: c.cols * c.rows }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, c.stars);
      this.stars = cells.map((cell, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hbd-arcade__star';
        b.setAttribute('aria-label', HBD.fmt(this.text.star_aria, { n: i + 1 }));
        const col = cell % c.cols, row = Math.floor(cell / c.cols);
        b.style.left = ((col + 0.2 + Math.random() * 0.6) / c.cols) * 100 + '%';
        b.style.top = ((row + 0.2 + Math.random() * 0.6) / c.rows) * c.area * 100 + '%';
        b.style.animationDelay = (i * 0.15) + 's, ' + (Math.random() * 1.2) + 's';
        b.appendChild(HBD.assets.el('star'));
        this.on(b, 'click', () => this.collect(b));
        field.appendChild(b);
        return b;
      });
      this.stage.appendChild(field);
      this.setProgress(0, this.stars.length);
    }
    collect(b) {
      if (this.done || b.classList.contains('is-got')) return;
      const nextFocus = document.activeElement === b;
      b.classList.add('is-got');
      b.disabled = true;
      this.got++;
      HBD.audio.play('star');
      this.setProgress(this.got, this.stars.length);
      const left = this.stars.filter((s) => !s.disabled);
      if (nextFocus && left[0]) left[0].focus(); // keyboard users keep their place
      if (!left.length) setTimeout(() => this.complete(false), this.reduced ? 150 : 450);
    }
    onEnd() { this.stars && this.stars.forEach((s) => { s.disabled = true; s.classList.add('is-got'); }); }
  }
  ArcadeGame.CONFIG = { stars: 5, cols: 3, rows: 3, area: 0.82 };
  HBD.games.arcade = ArcadeGame;
})(window.HBD);
