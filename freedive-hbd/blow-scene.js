/**
 * blow-scene.js — Front-facing Blow scene
 *
 * Images: assets/boss-front-ready.png + assets/boss-front-blow.png
 * (845x1175, identical framing; positions from assets/assets-manifest.json).
 *
 * API (used by app.js):
 *   const scene = BlowScene.create({ wrapper, readyImg, blowImg, canvas });
 *   scene.setProgress(p)  // 0..1 while holding: blow pose, wind + bubbles, flame flattens/flickers
 *   scene.release()       // early release: ready pose, upright flame
 *   scene.complete()      // 100%: sparks and stars at the wick (flame-out/smoke are CSS states in app.js)
 *   scene.reset()         // Blow Again: ready pose, clear particles
 */
(function (global) {
  'use strict';

  /* ---------------- Settings ---------------- */
  const SETTINGS = {
    // Percent of the image box (assets-manifest.json)
    mouth: { x: 49.97, y: 42.09 },
    wick: { x: 49.44, y: 44.09 },
    flameBase: { x: 49.44, y: 44.8 },

    // Flame (CSS vars on the wrapper). The mouth sits just above the wick,
    // so the flame mostly flattens and squashes; the sideways lean stays small.
    maxLeanDeg: 16,

    // Wind / bubbles: short and subtle. Sizes are in % of image height.
    windPerSecond: [8, 22],      // at 0% .. 100%
    bubblesPerSecond: [3, 9],
    windLength: [1.2, 2.4],      // streak length
    bubbleRadius: [0.25, 0.6],
    travel: 4.5,                 // how far past the mouth the air travels (downward)
    spread: 2.2,                 // sideways spread at the end of the path
    particleLifeMs: [380, 620],

    // Finale
    poseHoldAfterMs: 700,
    sparkCount: 18,
    starCount: 8,
    sparkColors: ['#FFD480', '#FFF3C4', '#FFB347'],
    starColor: '#FFF6D6'
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const reducedMotion = () =>
    !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function create(opts) {
    const wrapper = opts.wrapper;
    const readyImg = opts.readyImg;
    const blowImg = opts.blowImg;
    const canvas = opts.canvas;
    const cfg = Object.assign({}, SETTINGS, opts.settings || {});
    const ctx = canvas.getContext('2d');

    let particles = [];
    let progress = 0;
    let holding = false;
    let rafId = 0;
    let lastT = 0;
    let acc = { wind: 0, bubble: 0 };
    let poseTimer = 0;
    let w = 0;
    let h = 0;

    // Decode both images up front so the pose swap never flashes
    [readyImg, blowImg].forEach((img) => {
      if (img && img.decode) img.decode().catch(() => {});
    });

    function sizeCanvas() {
      const r = wrapper.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const px = (pt) => ({ x: (w * pt.x) / 100, y: (h * pt.y) / 100 });
    const unit = () => h / 100; // 1% of image height in px

    function setPose(blowing) {
      wrapper.classList.toggle('is-blowing', blowing);
    }

    function setFlame(p) {
      // Air moves from mouth to wick; lean the flame away from that direction
      const dir = cfg.wick.x - cfg.mouth.x >= 0 ? 1 : -1;
      wrapper.style.setProperty('--p', p.toFixed(3));
      wrapper.style.setProperty('--lean', (dir * cfg.maxLeanDeg * p).toFixed(2) + 'deg');
    }

    function spawn(kind) {
      const m = px(cfg.mouth);
      const u = unit();
      const dx = (px(cfg.wick).x - m.x) || 0;
      const life = rand(cfg.particleLifeMs[0], cfg.particleLifeMs[1]);
      particles.push({
        kind,
        t: 0,
        life,
        x0: m.x + rand(-0.6, 0.6) * u,
        y0: m.y + rand(0, 0.4) * u,
        x1: m.x + dx + rand(-cfg.spread, cfg.spread) * u,
        y1: m.y + cfg.travel * u * rand(0.8, 1.15),
        len: rand(cfg.windLength[0], cfg.windLength[1]) * u,
        r: Math.max(0.8, rand(cfg.bubbleRadius[0], cfg.bubbleRadius[1]) * u)
      });
    }

    function spawnFinale() {
      const c = px(cfg.flameBase);
      const u = unit();
      for (let i = 0; i < cfg.sparkCount; i++) {
        const a = rand(-Math.PI, 0); // upward half
        const sp = rand(14, 34) * u;
        particles.push({
          kind: 'spark', t: 0, life: rand(600, 1000), x: c.x, y: c.y - u,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.max(1, rand(0.3, 0.6) * u),
          c: cfg.sparkColors[i % cfg.sparkColors.length]
        });
      }
      for (let i = 0; i < cfg.starCount; i++) {
        const a = rand(-Math.PI, 0);
        const d = rand(6, 16) * u;
        particles.push({
          kind: 'star', t: 0, life: rand(900, 1400), delay: rand(120, 420),
          x: c.x + Math.cos(a) * d, y: c.y - 2 * u + Math.sin(a) * d, r: Math.max(2, rand(0.8, 1.4) * u)
        });
      }
      // Clear rising smoke puffs from the extinguished wick
      for (let i = 0; i < 8; i++) {
        particles.push({
          kind: 'smoke', t: 0, life: rand(900, 1400), delay: i * 85,
          x: c.x + rand(-1.2, 1.2) * u, y: c.y - u,
          vx: rand(-3, 4) * u, vy: rand(-16, -9) * u,
          r: Math.max(2.5, rand(1.1, 2.2) * u)
        });
      }
      // Underwater bubbles rising up from the candle
      for (let i = 0; i < 12; i++) {
        particles.push({
          kind: 'finaleBubble', t: 0, life: rand(800, 1300), delay: rand(60, 500),
          x: c.x + rand(-3, 3) * u, y: c.y - 0.5 * u,
          vx: rand(-4, 4) * u, vy: rand(-22, -11) * u,
          r: Math.max(1.5, rand(0.5, 1.1) * u)
        });
      }
    }

    function drawStar(x, y, r) {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.fill();
    }

    function draw(dt) {
      ctx.clearRect(0, 0, w, h);
      particles = particles.filter((q) => (q.t += dt) < q.life + (q.delay || 0));
      for (const q of particles) {
        const t = Math.max(0, q.t - (q.delay || 0));
        const k = t / q.life;
        if (q.kind === 'spark') {
          const s = t / 1000;
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = q.c;
          ctx.beginPath();
          ctx.arc(q.x + q.vx * s, q.y + q.vy * s + 40 * unit() * s * s, q.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (q.kind === 'star') {
          if (q.t < (q.delay || 0)) continue;
          ctx.globalAlpha = Math.sin(Math.PI * k);
          ctx.fillStyle = cfg.starColor;
          drawStar(q.x, q.y - k * 2 * unit(), q.r * (0.6 + 0.6 * Math.sin(Math.PI * k)));
        } else if (q.kind === 'smoke') {
          if (q.t < (q.delay || 0)) continue;
          const s = t / 1000;
          ctx.globalAlpha = Math.sin(Math.PI * k) * 0.52;
          ctx.fillStyle = 'rgba(224, 245, 255, 0.9)';
          ctx.beginPath();
          ctx.arc(q.x + q.vx * s + Math.sin(k * 5) * unit() * 0.8, q.y + q.vy * s, q.r * (0.7 + k * 1.1), 0, Math.PI * 2);
          ctx.fill();
        } else if (q.kind === 'finaleBubble') {
          if (q.t < (q.delay || 0)) continue;
          const s = t / 1000;
          ctx.globalAlpha = Math.sin(Math.PI * k) * 0.85;
          ctx.strokeStyle = 'rgba(205, 244, 255, 1)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(q.x + q.vx * s + Math.sin(k * 7) * unit() * 0.7, q.y + q.vy * s, q.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const x = lerp(q.x0, q.x1, k);
          const y = lerp(q.y0, q.y1, k);
          const alpha = Math.sin(Math.PI * k) * 0.85;
          if (q.kind === 'wind') {
            const ang = Math.atan2(q.y1 - q.y0, q.x1 - q.x0);
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = 'rgba(230, 248, 255, 1)';
            ctx.lineWidth = Math.max(1, unit() * 0.25);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - Math.cos(ang) * q.len, y - Math.sin(ang) * q.len);
            ctx.stroke();
          } else {
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = 'rgba(205, 242, 255, 1)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x + Math.sin(k * 6) * 0.6, y, q.r, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      const dt = lastT ? Math.min(now - lastT, 50) : 16;
      lastT = now;
      if (holding && !reducedMotion()) {
        acc.wind += (lerp(cfg.windPerSecond[0], cfg.windPerSecond[1], progress) * dt) / 1000;
        acc.bubble += (lerp(cfg.bubblesPerSecond[0], cfg.bubblesPerSecond[1], progress) * dt) / 1000;
        while (acc.wind >= 1) { spawn('wind'); acc.wind -= 1; }
        while (acc.bubble >= 1) { spawn('bubble'); acc.bubble -= 1; }
      }
      draw(dt);
      if (holding || particles.length) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = 0;
        lastT = 0;
      }
    }

    function kick() {
      if (!rafId) rafId = requestAnimationFrame(loop);
    }

    sizeCanvas();
    global.addEventListener('resize', sizeCanvas);
    if (global.ResizeObserver) new ResizeObserver(sizeCanvas).observe(wrapper);
    readyImg.addEventListener('load', sizeCanvas);

    return {
      setProgress(p) {
        progress = Math.max(0, Math.min(1, p));
        holding = true;
        setPose(true);
        setFlame(progress);
        kick();
      },
      release() {
        holding = false;
        progress = 0;
        acc = { wind: 0, bubble: 0 };
        setPose(false);
        setFlame(0);
      },
      complete() {
        holding = false;
        progress = 0;
        setFlame(0);
        // Hold the blow pose a moment after the flame goes out, then relax
        clearTimeout(poseTimer);
        poseTimer = setTimeout(() => setPose(false), cfg.poseHoldAfterMs);
        if (!reducedMotion()) {
          spawnFinale();
          kick();
        }
      },
      reset() {
        clearTimeout(poseTimer);
        particles = [];
        ctx.clearRect(0, 0, w, h);
        this.release();
      }
    };
  }

  global.BlowScene = { create, SETTINGS };
})(window);
