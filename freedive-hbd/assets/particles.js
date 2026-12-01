/**
 * Underwater Particle Effects Module
 * Renders ambient bubbles, golden sparkles, cake-blowing bubble streams,
 * and finale bubble fireworks + glowing mini-jellyfish motes on an HTML5 <canvas>.
 */
(function (global) {
  'use strict';

  const CONFIG = {
    maxAmbientBubbles: 24,
    maxAmbientSparkles: 16,
    reducedMotionFactor: 0.25,
    colors: {
      bubbleRim: 'rgba(216, 244, 255, 0.7)',
      bubbleFill: 'rgba(168, 226, 250, 0.18)',
      starGold: '#F4AC20',
      starPale: '#E8C07C',
      glowAqua: '#7AE8E0',
      glowLilac: '#E0C3FC'
    }
  };

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  class ParticleSystem {
    constructor(canvas, customConfig) {
      if (!canvas) {
        throw new Error('ParticleSystem requires a <canvas> element.');
      }
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cfg = Object.assign({}, CONFIG, customConfig || {});
      this.particles = [];
      this.running = false;
      this._rafId = null;
      this._reduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.resize();
    }

    resize() {
      const rect = this.canvas.parentElement
        ? this.canvas.parentElement.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    start() {
      if (this.running) return;
      this.running = true;
      this._seedAmbient();
      const loop = () => {
        if (!this.running) return;
        this._updateAndDraw();
        this._rafId = requestAnimationFrame(loop);
      };
      this._rafId = requestAnimationFrame(loop);
    }

    stop() {
      this.running = false;
      if (this._rafId !== null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    /** Emit a directional bubble stream (used when Freediver blows the cake) */
    emitBlowStream(originX, originY, dirX, count) {
      const n = this._reduced ? Math.max(1, Math.floor((count || 3) * 0.4)) : count || 3;
      const dx = typeof dirX === 'number' ? dirX : 1;
      for (let i = 0; i < n; i++) {
        this.particles.push({
          kind: 'bubble',
          ambient: false,
          x: originX + rand(-4, 4),
          y: originY + rand(-4, 4),
          vx: dx * rand(1.4, 3.2),
          vy: rand(-1.6, -0.4),
          r: rand(2.5, 6.5),
          alpha: 0.9,
          life: 0,
          maxLife: rand(42, 75),
          wobblePhase: rand(0, Math.PI * 2)
        });
      }
    }

    /** Emit finale celebration: bubble burst + golden stars + glowing aqua motes */
    emitFinaleFireworks(centerX, centerY) {
      const burstCount = this._reduced ? 18 : 55;
      for (let i = 0; i < burstCount; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(1.2, 5.2);
        const roll = Math.random();
        const kind = roll < 0.45 ? 'bubble' : roll < 0.8 ? 'star' : 'glow';
        this.particles.push({
          kind: kind,
          ambient: false,
          x: centerX + rand(-16, 16),
          y: centerY + rand(-16, 16),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          r: kind === 'star' ? rand(4, 9) : rand(3, 8),
          color:
            kind === 'star'
              ? Math.random() < 0.6
                ? this.cfg.colors.starGold
                : this.cfg.colors.starPale
              : Math.random() < 0.6
                ? this.cfg.colors.glowAqua
                : this.cfg.colors.glowLilac,
          alpha: 1,
          life: 0,
          maxLife: rand(70, 130),
          wobblePhase: rand(0, Math.PI * 2)
        });
      }
    }

    _seedAmbient() {
      const factor = this._reduced ? this.cfg.reducedMotionFactor : 1;
      const bubbles = Math.round(this.cfg.maxAmbientBubbles * factor);
      const sparkles = Math.round(this.cfg.maxAmbientSparkles * factor);

      for (let i = 0; i < bubbles; i++) {
        this.particles.push(this._makeAmbientBubble(true));
      }
      for (let i = 0; i < sparkles; i++) {
        this.particles.push(this._makeAmbientSparkle(true));
      }
    }

    _makeAmbientBubble(randomY) {
      return {
        kind: 'bubble',
        ambient: true,
        x: rand(0, this.width),
        y: randomY ? rand(0, this.height) : this.height + rand(10, 40),
        vx: rand(-0.15, 0.15),
        vy: this._reduced ? rand(-0.35, -0.15) : rand(-1.1, -0.45),
        r: rand(2.5, 7),
        alpha: rand(0.35, 0.75),
        wobblePhase: rand(0, Math.PI * 2)
      };
    }

    _makeAmbientSparkle(randomY) {
      return {
        kind: 'star',
        ambient: true,
        x: rand(0, this.width),
        y: randomY ? rand(0, this.height) : rand(0, this.height),
        vx: rand(-0.12, 0.12),
        vy: rand(-0.2, 0.12),
        r: rand(3, 6.5),
        color: Math.random() < 0.5 ? this.cfg.colors.starGold : this.cfg.colors.glowAqua,
        alpha: rand(0.2, 0.7),
        wobblePhase: rand(0, Math.PI * 2)
      };
    }

    _updateAndDraw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.wobblePhase += 0.04;
        p.x += p.vx + Math.sin(p.wobblePhase) * 0.25;
        p.y += p.vy;

        if (!p.ambient) {
          p.life += 1;
          p.vx *= 0.985;
          p.vy -= 0.015; // slight buoyancy
          p.alpha = Math.max(0, 1 - p.life / p.maxLife);
          if (p.life >= p.maxLife) {
            this.particles.splice(i, 1);
            continue;
          }
        } else {
          if (p.y < -20) {
            p.y = this.height + 15;
            p.x = rand(0, this.width);
          } else if (p.y > this.height + 25) {
            p.y = -15;
          }
          if (p.kind === 'star') {
            p.alpha = 0.35 + Math.sin(p.wobblePhase) * 0.3;
          }
        }

        this._drawParticle(ctx, p);
      }
    }

    _drawParticle(ctx, p) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));

      if (p.kind === 'bubble') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = this.cfg.colors.bubbleFill;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = this.cfg.colors.bubbleRim;
        ctx.stroke();
        // tiny specular highlight
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.32, p.y - p.r * 0.32, Math.max(1, p.r * 0.22), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fill();
      } else if (p.kind === 'star') {
        this._drawFourPointStar(ctx, p.x, p.y, p.r, p.color);
      } else {
        // glowing bioluminescent mote
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2);
        grad.addColorStop(0, p.color);
        grad.addColorStop(1, 'rgba(122, 232, 224, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawFourPointStar(ctx, x, y, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.closePath();
      ctx.fill();
    }
  }

  global.FreediveAssets = global.FreediveAssets || {};
  global.FreediveAssets.ParticleSystem = ParticleSystem;
  global.FreediveAssets.PARTICLE_CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
