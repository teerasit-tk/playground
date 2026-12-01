/* HBD BOSS — interaction core (plain JS, no build step, no dependencies).
 * Load order: hbd-core.js, then any game-*.js files. Exposes window.HBD.
 * See ../interactions.md for the API.
 */
(function (w, d) {
  'use strict';
  const HBD = (w.HBD = w.HBD || {});
  HBD.version = '1.0.0';
  HBD.games = HBD.games || {};

  /* ---------------- motion ---------------- */
  const mq = w.matchMedia ? w.matchMedia('(prefers-reduced-motion: reduce)') : null;
  HBD.motion = {
    force: null, // set true/false to override the OS setting (demo / QA)
    reduced() { return this.force != null ? !!this.force : !!(mq && mq.matches); }
  };

  /* ---------------- text ---------------- */
  HBD.fmt = (s, vars) => String(s == null ? '' : s)
    .replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));

  /* ---------------- placeholders (swap for art via assets-manifest.json) ---------------- */
  const INK = '#4A2C1D'; // style-guide --ink
  const svg = (vb, body) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;
  const boss = (extra = '') => svg('0 0 100 120',
    `<rect x="28" y="62" width="44" height="46" rx="14" fill="#5b8def" stroke="${INK}" stroke-width="4"/>` +
    `<circle cx="50" cy="40" r="30" fill="#ffd9b8" stroke="${INK}" stroke-width="4"/>` +
    `<path d="M22 34q28-26 56 0v-6q-28-22-56 0z" fill="#2b2b2b"/>` +
    `<circle cx="40" cy="42" r="3.5" fill="${INK}"/><circle cx="60" cy="42" r="3.5" fill="${INK}"/>` +
    `<circle cx="33" cy="52" r="5" fill="#ff9aa8" opacity=".7"/><circle cx="67" cy="52" r="5" fill="#ff9aa8" opacity=".7"/>` +
    `<path d="M44 54q6 5 12 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` + extra);
  const pup = (extra = '') => svg('0 0 100 100',
    `<ellipse cx="22" cy="44" rx="11" ry="20" fill="#c98a2e" stroke="${INK}" stroke-width="4"/>` +
    `<ellipse cx="78" cy="44" rx="11" ry="20" fill="#c98a2e" stroke="${INK}" stroke-width="4"/>` +
    `<circle cx="50" cy="52" r="32" fill="#f2b84b" stroke="${INK}" stroke-width="4"/>` +
    `<circle cx="39" cy="48" r="4" fill="${INK}"/><circle cx="61" cy="48" r="4" fill="${INK}"/>` +
    `<ellipse cx="50" cy="62" rx="7" ry="5" fill="${INK}"/>` + extra);
  const P = {
    boss_standing: boss(), boss_freediving: boss(`<rect x="30" y="34" width="40" height="16" rx="7" fill="#9fe3ff" stroke="${INK}" stroke-width="4" opacity=".9"/>`),
    boss_onsen: boss(`<rect x="30" y="6" width="40" height="12" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/>`),
    boss_dumbbell: boss(), boss_jogging: boss(),
    boss_party: boss(`<path d="M38 14l12-26 12 26z" fill="#ff6fa3" stroke="${INK}" stroke-width="3"/>`),
    bubble_sitting: pup(), bubble_snorkel: pup(`<rect x="28" y="38" width="44" height="16" rx="7" fill="#9fe3ff" stroke="${INK}" stroke-width="4" opacity=".9"/>`),
    bubble_towel: pup(`<rect x="30" y="14" width="40" height="12" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/>`),
    bubble_running: pup(), bubble_peeking: pup(),
    bubble_party: pup(`<path d="M40 24l10-22 10 22z" fill="#ff6fa3" stroke="${INK}" stroke-width="3"/>`),
    bubbles: svg('0 0 60 60', `<circle cx="30" cy="30" r="24" fill="#dff6ff" fill-opacity=".55" stroke="#ffffff" stroke-width="4"/><circle cx="22" cy="21" r="6" fill="#fff"/>`),
    steam: svg('0 0 60 80', `<path d="M30 76c-14-12 14-22 0-36s14-24 0-36" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity=".9"/>`),
    dumbbell: svg('0 0 120 50', `<rect x="20" y="21" width="80" height="8" rx="4" fill="#8a8f99" stroke="${INK}" stroke-width="3"/><rect x="6" y="6" width="22" height="38" rx="6" fill="#3d4352" stroke="${INK}" stroke-width="4"/><rect x="92" y="6" width="22" height="38" rx="6" fill="#3d4352" stroke="${INK}" stroke-width="4"/>`),
    star: svg('0 0 100 100', `<path d="M50 6l13 28 30 4-22 21 6 30-27-15-27 15 6-30L7 38l30-4z" fill="#ffd23f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`),
    controller: svg('0 0 120 70', `<rect x="6" y="10" width="108" height="50" rx="24" fill="#7a5cff" stroke="${INK}" stroke-width="4"/><path d="M30 28v18M21 37h18" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="84" cy="30" r="6" fill="#ff6fa3"/><circle cx="96" cy="42" r="6" fill="#ffd23f"/>`),
    cake: svg('0 0 200 170', `<rect x="20" y="96" width="160" height="62" rx="12" fill="#ffb5c8" stroke="${INK}" stroke-width="5"/><rect x="40" y="54" width="120" height="46" rx="10" fill="#fff1d6" stroke="${INK}" stroke-width="5"/><path d="M20 112q20 12 40 0t40 0 40 0 40 0" fill="none" stroke="#fff" stroke-width="6"/>` +
      [70, 100, 130].map((x) => `<rect x="${x - 5}" y="22" width="10" height="34" rx="4" fill="#7ad3ff" stroke="${INK}" stroke-width="4"/>`).join('')),
    flame: svg('0 0 40 60', `<path d="M20 4C30 20 36 30 36 40a16 16 0 0 1-32 0C4 30 10 20 20 4z" fill="#ffb020" stroke="${INK}" stroke-width="3"/><path d="M20 24c5 8 8 12 8 18a8 8 0 0 1-16 0c0-6 3-10 8-18z" fill="#fff3a0"/>`),
    gift_closed: svg('0 0 100 100', `<rect x="12" y="40" width="76" height="52" rx="8" fill="#ff7f6e" stroke="${INK}" stroke-width="5"/><rect x="44" y="40" width="12" height="52" fill="#ffd23f"/>`),
    confetti: svg('0 0 40 40', `<rect x="8" y="8" width="10" height="16" fill="#ff6fa3"/><circle cx="28" cy="26" r="6" fill="#ffd23f"/>`),
    _generic: svg('0 0 100 100', `<rect x="8" y="8" width="84" height="84" rx="18" fill="#eee" stroke="${INK}" stroke-width="4" stroke-dasharray="8 6"/>`)
  };
  HBD.placeholders = P;

  /* ---------------- assets ---------------- */
  let manifest = {};
  let basePath = '';
  HBD.assets = {
    /** Use a parsed assets-manifest.json object. */
    use(m, base) {
      manifest = (m && m.assets) || m || {};
      basePath = base != null ? base : (m && m.basePath) || '';
    },
    /** Fetch and use assets-manifest.json. Never rejects: on failure placeholders stay. */
    load(url, base) {
      return fetch(url).then((r) => (r.ok ? r.json() : null)).then((m) => {
        if (m) this.use(m, base != null ? base : (m.basePath != null ? m.basePath : url.replace(/[^/]*$/, '')));
        return !!m;
      }).catch(() => false);
    },
    /** URL for a key, or null when no file is ready yet. */
    src(key) {
      const a = manifest[key];
      return a && a.file ? basePath + a.file : null;
    },
    /** Element for an asset: <img> when the manifest has a file, else the SVG placeholder.
     *  Images inside interactive controls are decorative by default (alt=""). */
    el(key, opts = {}) {
      const cls = 'hbd-asset hbd-asset--' + key + (opts.cls ? ' ' + opts.cls : '');
      const ph = () => {
        const s = d.createElement('span');
        s.className = cls + ' hbd-ph';
        s.innerHTML = P[key] || P._generic;
        if (opts.alt) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', opts.alt); } else s.setAttribute('aria-hidden', 'true');
        return s;
      };
      const src = this.src(key);
      if (!src) return ph();
      const img = d.createElement('img');
      img.className = cls;
      img.src = src;
      img.alt = opts.alt || '';
      img.draggable = false;
      img.decoding = 'async';
      const a = manifest[key];
      if (a.width && a.height) { img.width = a.width; img.height = a.height; }
      img.addEventListener('error', () => img.replaceWith(ph()), { once: true });
      return img;
    }
  };

  /* ---------------- audio (starts only after a user tap; mute saved in localStorage) ---------------- */
  const MUTE_KEY = 'hbd-muted';
  const store = {
    get() { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; } },
    set(v) { try { localStorage.setItem(MUTE_KEY, v ? '1' : '0'); } catch (e) { /* private mode */ } }
  };
  const NOTES = {
    tap: [[660, 0.06]], collect: [[880, 0.07], [1320, 0.09]], lift: [[392, 0.05], [523, 0.08]],
    star: [[1047, 0.06], [1568, 0.1]], steam: [[330, 0.12]], out: [[523, 0.05], [392, 0.12]],
    success: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.22]]
  };
  const audio = {
    ctx: null, unlocked: false, muted: store.get(), volume: 0.25, music: null,
    /** Call from a user gesture (games do this on the first pointerdown / keydown). */
    unlock() {
      if (this.unlocked) return;
      const AC = w.AudioContext || w.webkitAudioContext;
      if (AC) { try { this.ctx = new AC(); } catch (e) { this.ctx = null; } }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      this.unlocked = true;
      if (this.music && !this.muted) this.music.play().catch(() => {});
    },
    /** Play a sound effect: a file from the manifest (key "sfx_<name>") if present, else a tiny synth beep. */
    play(name) {
      if (this.muted || !this.unlocked) return;
      const file = HBD.assets.src('sfx_' + name);
      if (file) { const a = new Audio(file); a.volume = this.volume * 2 > 1 ? 1 : this.volume * 2; a.play().catch(() => {}); return; }
      const ctx = this.ctx, seq = NOTES[name];
      if (!ctx || !seq) return;
      let t = ctx.currentTime;
      seq.forEach(([f, dur]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(this.volume, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(ctx.destination);
        o.start(t); o.stop(t + dur + 0.02);
        t += dur * 0.9;
      });
    },
    /** Optional looping background music. Plays only after unlock() and when not muted. */
    setMusic(src, vol = 0.35) {
      if (this.music) this.music.pause();
      if (!src) { this.music = null; return; }
      this.music = new Audio(src);
      this.music.loop = true; this.music.volume = vol; this.music.preload = 'none';
      if (this.unlocked && !this.muted) this.music.play().catch(() => {});
    },
    setMuted(m) {
      this.muted = !!m; store.set(this.muted);
      if (this.music) { if (this.muted) this.music.pause(); else if (this.unlocked) this.music.play().catch(() => {}); }
      d.dispatchEvent(new CustomEvent('hbd:mute', { detail: { muted: this.muted } }));
    },
    toggle() { this.unlock(); this.setMuted(!this.muted); return this.muted; },
    /** Wire any <button> as the mute control. labels = { mute, unmute, aria } (copy.json shared.*). */
    bindMuteButton(btn, labels = {}) {
      const L = Object.assign({ mute: 'ปิดเสียง', unmute: 'เปิดเสียง' }, labels);
      const render = () => {
        btn.textContent = this.muted ? L.unmute : L.mute;
        btn.setAttribute('aria-pressed', String(this.muted));
        if (L.aria) btn.setAttribute('aria-label', L.aria);
      };
      btn.addEventListener('click', () => this.toggle());
      d.addEventListener('hbd:mute', render);
      render();
    }
  };
  HBD.audio = audio;
  if (w.HBD_MANIFEST) HBD.assets.use(w.HBD_MANIFEST); // site/js/assets-data.js (written by tools/sync-site.sh)

  /* ---------------- confetti (canvas, ~2.5 s, skipped under reduced motion) ---------------- */
  HBD.confetti = function (host, opts = {}) {
    if (HBD.motion.reduced()) return Promise.resolve(false);
    const cfg = Object.assign({ count: 110, duration: 2600, colors: ['#ff6fa3', '#ffd23f', '#5b8def', '#7ad3ff', '#8be38b', '#ff9f43'] }, opts);
    const c = d.createElement('canvas');
    c.className = 'hbd-confetti'; c.setAttribute('aria-hidden', 'true');
    host.appendChild(c);
    const dpr = Math.min(w.devicePixelRatio || 1, 2);
    const W = (c.width = host.clientWidth * dpr), H = (c.height = host.clientHeight * dpr);
    const g = c.getContext('2d');
    const parts = Array.from({ length: cfg.count }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.45,
      vx: (Math.random() - 0.5) * 9 * dpr, vy: (-Math.random() * 10 - 5) * dpr,
      s: (5 + Math.random() * 6) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
      col: cfg.colors[(Math.random() * cfg.colors.length) | 0]
    }));
    return new Promise((res) => {
      const t0 = performance.now();
      const step = (t) => {
        const k = (t - t0) / cfg.duration;
        g.clearRect(0, 0, W, H);
        g.globalAlpha = k > 0.75 ? Math.max(0, (1 - k) * 4) : 1;
        parts.forEach((p) => {
          p.vy += 0.32 * dpr; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
          g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col;
          g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
        });
        if (k < 1 && c.isConnected) requestAnimationFrame(step); else { c.remove(); res(true); }
      };
      requestAnimationFrame(step);
    });
  };

  /* ---------------- base class for every mini-game ---------------- */
  class MiniGame {
    constructor(container, opts, id, defaults) {
      if (!container) throw new Error('HBD: container element required');
      this.id = id;
      this.opts = opts || {};
      this.cfg = Object.assign({}, this.constructor.CONFIG, this.opts.config);
      this.text = Object.assign({}, MiniGame.TEXT, defaults, this.opts.text);
      this.reduced = HBD.motion.reduced();
      this.done = false;
      this.t0 = performance.now();
      this._off = [];
      this._raf = 0;

      const root = (this.root = d.createElement('section'));
      root.className = 'hbd-game hbd-game--' + id + (this.reduced ? ' is-reduced' : '');
      if (this.text.title) root.setAttribute('aria-label', this.text.title);
      root.innerHTML =
        '<p class="hbd-game__instr"></p>' +
        '<p class="hbd-game__progress" aria-live="polite"></p>' +
        '<div class="hbd-game__stage"></div>' +
        '<div class="hbd-game__bar"><button type="button" class="hbd-btn hbd-btn--ghost hbd-game__skip"></button></div>';
      this.instrEl = root.querySelector('.hbd-game__instr');
      this.progressEl = root.querySelector('.hbd-game__progress');
      this.stage = root.querySelector('.hbd-game__stage');
      this.skipBtn = root.querySelector('.hbd-game__skip');
      this.instrEl.textContent = this.text.instruction || '';
      this.skipBtn.textContent = this.text.skip;
      if (this.opts.showSkip === false) this.skipBtn.hidden = true;

      this.on(root, 'pointerdown', () => audio.unlock(), true);
      this.on(root, 'keydown', () => audio.unlock(), true);
      this.on(this.skipBtn, 'click', () => this.skip());
      container.appendChild(root);
    }
    on(el, type, fn, opt) { el.addEventListener(type, fn, opt); this._off.push(() => el.removeEventListener(type, fn, opt)); }
    emit(type, detail) {
      const ev = new CustomEvent(type, { bubbles: true, detail: Object.assign({ game: this.id }, detail) });
      this.root.dispatchEvent(ev);
      return ev;
    }
    setProgress(n, total) {
      this.progressEl.textContent = HBD.fmt(this.text.progress, { n, total });
      this.emit('progress', { n, total });
    }
    loop(fn) { // rAF loop with dt in seconds; fn returns false to stop
      cancelAnimationFrame(this._raf);
      let last = performance.now();
      const tick = (t) => {
        const dt = Math.min(0.5, (t - last) / 1000); last = t; // real time, so slow phones are not slower to finish
        if (fn(dt) !== false && !this.done) this._raf = requestAnimationFrame(tick); else this._raf = 0;
      };
      this._raf = requestAnimationFrame(tick);
    }
    /** Ends the game. Fires 'complete' once: detail { game, skipped, ms }. */
    complete(skipped = false) {
      if (this.done) return;
      this.done = true;
      this.onEnd && this.onEnd(skipped);
      this.root.classList.add('is-done');
      this.skipBtn.hidden = true;
      if (!skipped) audio.play('success');
      const detail = { skipped: !!skipped, ms: Math.round(performance.now() - this.t0) };
      this.emit('complete', detail);
      if (typeof this.opts.onComplete === 'function') this.opts.onComplete(Object.assign({ game: this.id }, detail));
    }
    skip() { this.complete(true); }
    destroy() {
      cancelAnimationFrame(this._raf);
      this.done = true;
      this.onEnd && this.onEnd(true);
      this._off.forEach((f) => f()); this._off = [];
      this.root.remove();
    }
  }
  MiniGame.TEXT = { skip: 'ข้ามมินิเกม', progress: '{n} / {total}' };
  HBD.MiniGame = MiniGame;

  /** Press-and-hold on an element with pointer (touch/mouse/pen) and keyboard (Space/Enter). */
  HBD.bindHold = function (game, el, onStart, onEnd) {
    let held = false;
    const start = (e) => {
      if (held || game.done) return;
      if (onStart() === false) return; // onStart may refuse (e.g. finale asks for the mic first)
      held = true; el.classList.add('is-holding');
      if (e && e.pointerId != null && el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } }
    };
    const end = () => { if (!held) return; held = false; el.classList.remove('is-holding'); onEnd(); };
    game.on(el, 'pointerdown', (e) => { if (e.button === 0 || e.pointerType !== 'mouse') { e.preventDefault(); start(e); } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => game.on(el, t, end));
    game.on(el, 'contextmenu', (e) => e.preventDefault());
    game.on(el, 'keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); } });
    game.on(el, 'keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); end(); } });
    game.on(el, 'blur', end);
    game.on(w, 'blur', end);
    return { isHeld: () => held, release: end };
  };

  /** Mount a registered game: HBD.mount('sea', el, { text, config, showSkip, onComplete }). */
  HBD.mount = function (id, container, opts) {
    const G = HBD.games[id];
    if (!G) throw new Error('HBD: unknown game "' + id + '" (did you load game-' + id + '.js?)');
    return new G(container, opts);
  };
})(window, document);
