/**
 * Freedive Duck Dive & Character State Controller
 * Implements the 3-phase freediving duck dive:
 *   1. Hip Hinge (90deg downward pike at hips; legs stay on surface, NO fin kick)
 *   2. Vertical Pike (legs lift straight up above surface to drive descent, NO fin kick)
 *   3. Submerge & Kick (begins steady fin kicking ONLY after fins are completely underwater)
 */
(function (global) {
  'use strict';

  const CONFIG = {
    phase1DurationMs: 650,     // Hip hinge 0° -> 90°
    phase2DurationMs: 700,     // Legs lift to vertical pike + initial sink
    phase3SinkDurationMs: 650, // Finish submerging fins below waterLineY before kick
    reducedMotionMs: 450,      // Gentle fade/slide fallback
    surfacePitchDeg: 90,       // 90deg = prone facing right
    swimPitchDeg: 112,         // Slight downward glide angle
    blowPitchDeg: 78,          // Slightly head-up hover facing cake
    finTipOffsetFromHip: 165   // Distance in SVG units from hip (120,185) to fin tips (348)
  };

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class DuckDiveController {
    constructor(svgElement, customConfig) {
      if (!svgElement) {
        throw new Error('DuckDiveController requires a freediver SVG element.');
      }
      this.svg = svgElement;
      this.cfg = Object.assign({}, CONFIG, customConfig || {});
      this.root = svgElement.querySelector('#diver-root');
      this.torso = svgElement.querySelector('#diver-torso');
      this.head = svgElement.querySelector('#diver-head');
      this.armLeft = svgElement.querySelector('#diver-arm-left');
      this.armRight = svgElement.querySelector('#diver-arm-right');
      this.legLeft = svgElement.querySelector('#diver-leg-left');
      this.legRight = svgElement.querySelector('#diver-leg-right');
      this.calfLeft = svgElement.querySelector('#diver-calf-left');
      this.calfRight = svgElement.querySelector('#diver-calf-right');
      this.finLeft = svgElement.querySelector('#diver-fin-left');
      this.finRight = svgElement.querySelector('#diver-fin-right');

      this._rafId = null;
      this._state = 'surface';
      this.setState('surface');
    }

    getState() {
      return this._state;
    }

    setState(state) {
      this.cancelAnimation();
      this._state = state;
      this.svg.classList.remove('state-surface', 'state-duck-dive', 'state-swimming', 'state-blowing');
      this.svg.classList.add('state-' + state);

      // Clear inline joint overrides so CSS animations take over cleanly
      this._clearJointTransforms();

      if (state === 'surface') {
        this._setRootTransform(0, 0, this.cfg.surfacePitchDeg);
      } else if (state === 'swimming') {
        this._setRootTransform(0, 0, this.cfg.swimPitchDeg);
      } else if (state === 'blowing') {
        this._setRootTransform(0, 0, this.cfg.blowPitchDeg);
      }
    }

    /**
     * Play the 3-phase Duck Dive sequence.
     * @param {Object} options
     * @param {number} [options.targetDiveY=180] - Vertical descent distance in SVG units
     * @param {number} [options.waterLineY=20] - Water surface Y relative to starting hip Y
     * @param {Function} [options.onPhaseChange] - Callback(phaseNumber: 1|2|3)
     * @param {Function} [options.onComplete] - Callback when submerged and swimming starts
     * @returns {Promise<void>}
     */
    playDuckDive(options) {
      const opts = options || {};
      const targetDiveY = typeof opts.targetDiveY === 'number' ? opts.targetDiveY : 180;
      const waterLineY = typeof opts.waterLineY === 'number' ? opts.waterLineY : 15;
      const onPhaseChange = typeof opts.onPhaseChange === 'function' ? opts.onPhaseChange : function () {};
      const onComplete = typeof opts.onComplete === 'function' ? opts.onComplete : function () {};

      this.cancelAnimation();
      this._state = 'duck-dive';
      this.svg.classList.remove('state-surface', 'state-swimming', 'state-blowing');
      this.svg.classList.add('state-duck-dive');

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        return new Promise((resolve) => {
          onPhaseChange(1);
          this._setRootTransform(0, targetDiveY * 0.6, this.cfg.swimPitchDeg);
          setTimeout(() => {
            onPhaseChange(3);
            this.setState('swimming');
            onComplete();
            resolve();
          }, this.cfg.reducedMotionMs);
        });
      }

      const d1 = this.cfg.phase1DurationMs;
      const d2 = this.cfg.phase2DurationMs;
      const d3 = this.cfg.phase3SinkDurationMs;
      const total = d1 + d2 + d3;

      let lastPhase = 0;

      return new Promise((resolve) => {
        const start = performance.now();

        const step = (now) => {
          const elapsed = now - start;

          if (elapsed < d1) {
            // PHASE 1: Hip Hinge (torso bends 90deg down; legs stay flat on surface; NO kicking)
            if (lastPhase !== 1) {
              lastPhase = 1;
              onPhaseChange(1);
            }
            const t = easeInOutCubic(elapsed / d1);
            const torsoAngle = lerp(0, 90, t);
            const armAngle = lerp(-18, -162, t); // Arms reach overhead downward
            this._setRootTransform(0, lerp(0, 12, t), this.cfg.surfacePitchDeg);
            this.torso.style.transform = `rotate(${torsoAngle}deg)`;
            this.head.style.transform = `rotate(${lerp(0, -10, t)}deg)`;
            this.armLeft.style.transform = `rotate(${armAngle}deg)`;
            this.armRight.style.transform = `rotate(${lerp(12, 162, t)}deg)`;
            this.legLeft.style.transform = 'rotate(0deg)';
            this.legRight.style.transform = 'rotate(0deg)';
          } else if (elapsed < d1 + d2) {
            // PHASE 2: Pike / Vertical Legs (legs lift 90deg straight up above water; NO kicking)
            if (lastPhase !== 2) {
              lastPhase = 2;
              onPhaseChange(2);
            }
            const t = easeInOutCubic((elapsed - d1) / d2);
            const legAngle = lerp(0, 90, t); // Straight in line with downward torso
            const sinkY = lerp(12, targetDiveY * 0.48, t);
            this._setRootTransform(0, sinkY, this.cfg.surfacePitchDeg);
            this.torso.style.transform = 'rotate(90deg)';
            this.head.style.transform = 'rotate(-6deg)';
            this.armLeft.style.transform = 'rotate(-165deg)';
            this.armRight.style.transform = 'rotate(165deg)';
            this.legLeft.style.transform = `rotate(${legAngle}deg)`;
            this.legRight.style.transform = `rotate(${legAngle}deg)`;
          } else if (elapsed < total) {
            // PHASE 3: Submerge completely until fin tips are below waterLineY, then start kick
            if (lastPhase !== 3) {
              lastPhase = 3;
              onPhaseChange(3);
            }
            const t = easeInOutCubic((elapsed - d1 - d2) / d3);
            const sinkY = lerp(targetDiveY * 0.48, targetDiveY, t);
            // Smoothly normalize root pitch to 180deg (straight down) and torso back to 0deg
            const rootPitch = lerp(this.cfg.surfacePitchDeg, 180, t);
            const torsoReset = lerp(90, 0, t);
            const legReset = lerp(90, 0, t);

            this._setRootTransform(0, sinkY, rootPitch);
            this.torso.style.transform = `rotate(${torsoReset}deg)`;
            this.legLeft.style.transform = `rotate(${legReset}deg)`;
            this.legRight.style.transform = `rotate(${legReset}deg)`;
            this.armLeft.style.transform = `rotate(${lerp(-165, -20, t)}deg)`;
            this.armRight.style.transform = `rotate(${lerp(165, 14, t)}deg)`;

            // Only kick once fin tips are underwater (sinkY > waterLineY + finTipOffsetFromHip * 0.85)
            const finsSubmerged = sinkY > waterLineY + this.cfg.finTipOffsetFromHip * 0.72;
            if (finsSubmerged) {
              const kickPhase = ((elapsed - (d1 + d2)) / 1000) * Math.PI * 2 * 1.1;
              const kickDeg = Math.sin(kickPhase) * 10;
              this.legLeft.style.transform = `rotate(${legReset + kickDeg}deg)`;
              this.legRight.style.transform = `rotate(${legReset - kickDeg}deg)`;
              this.finLeft.style.transform = `rotate(${Math.sin(kickPhase - 0.5) * 16}deg)`;
              this.finRight.style.transform = `rotate(${-Math.sin(kickPhase - 0.5) * 16}deg)`;
            }
          } else {
            this._rafId = null;
            this.setState('swimming');
            onComplete();
            resolve();
            return;
          }

          this._rafId = requestAnimationFrame(step);
        };

        this._rafId = requestAnimationFrame(step);
      });
    }

    cancelAnimationFrame() {
      if (this._rafId !== null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    cancelAnimation() {
      this.cancelAnimationFrame();
    }

    destroy() {
      this.cancelAnimation();
      this._clearJointTransforms();
    }

    _setRootTransform(tx, ty, angleDeg) {
      if (!this.root) return;
      this.root.setAttribute(
        'transform',
        `translate(${120 + tx}, ${185 + ty}) rotate(${angleDeg}) translate(-120, -185)`
      );
    }

    _clearJointTransforms() {
      const joints = [
        this.torso,
        this.head,
        this.armLeft,
        this.armRight,
        this.legLeft,
        this.legRight,
        this.calfLeft,
        this.calfRight,
        this.finLeft,
        this.finRight
      ];
      for (let i = 0; i < joints.length; i++) {
        if (joints[i]) {
          joints[i].style.transform = '';
        }
      }
    }
  }

  global.FreediveAssets = global.FreediveAssets || {};
  global.FreediveAssets.DuckDiveController = DuckDiveController;
  global.FreediveAssets.DUCK_DIVE_CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);