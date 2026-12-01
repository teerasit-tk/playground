/**
 * Freedive to Your Wish (Minimal v3) — Application Logic
 * Handles Hold-to-Blow 0-100%, CSS candle flame states,
 * particles.js emissions, optional sound-fx.js, and screenshot mode.
 */
(function () {
  'use strict';

  const CONFIG = {
    holdDurationMs: 2000,
    decayDurationMs: 1200,
    ringRadius: 48,
    wishDelayMs: 1100 // flame out -> smoke -> sparks/stars, then the Wish card
  };

  const RING_CIRCUMFERENCE = 2 * Math.PI * CONFIG.ringRadius;

  function init() {
    const data = window.FREEDIVE_CONFIG;
    if (!data) {
      throw new Error('FREEDIVE_CONFIG not found. Ensure data.js is loaded before app.js.');
    }

    const stage = document.getElementById('app-stage');
    const fxCanvas = document.getElementById('fx-canvas');
    const soundToggle = document.getElementById('sound-toggle');

    const greetingTitle = document.getElementById('greeting-title');
    const greetingSubtitle = document.getElementById('greeting-subtitle');

    const cakeWrapper = document.getElementById('cake-wrapper');
    const cakeFlame = document.getElementById('cake-flame');
    const blowControls = document.getElementById('blow-controls');
    const blowRingWrap = document.getElementById('blow-ring-wrap');
    const blowRingFill = document.getElementById('blow-ring-fill');
    const btnBlow = document.getElementById('btn-blow');
    const blowHint = document.getElementById('blow-hint');

    const wishCard = document.getElementById('wish-card');
    const wishLabel = document.getElementById('wish-label');
    const wishInput = document.getElementById('wish-input');
    const wishHint = document.getElementById('wish-hint');
    const btnScreenshotMode = document.getElementById('btn-screenshot-mode');
    const btnRestoreUi = document.getElementById('btn-restore-ui');
    const btnReplay = document.getElementById('btn-replay');

    const scene = window.BlowScene.create({
      wrapper: cakeWrapper,
      readyImg: document.getElementById('scene-ready'),
      blowImg: document.getElementById('scene-blow'),
      canvas: document.getElementById('blow-fx')
    });

    const particles = new window.FreediveAssets.ParticleSystem(fxCanvas);
    const sfx = new window.FreediveAssets.SoundFX();

    particles.start();
    window.addEventListener('resize', () => particles.resize());

    let blowProgress = 0; // 0..1
    let isHolding = false;
    let completed = false;
    let rafId = null;
    let lastTime = 0;
    let wishTimer = null;
    const prefersReducedMotion = () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function hydrateCopy() {
      greetingTitle.textContent = data.greeting.title;
      greetingSubtitle.textContent = data.greeting.subtitle;
      blowHint.textContent = data.blow.hintIdle;

      wishLabel.textContent = data.wish.label;
      wishInput.placeholder = data.wish.placeholder;
      wishHint.textContent = data.wish.screenshotHint;
      btnScreenshotMode.textContent = data.wish.hideUiButton;
      btnRestoreUi.textContent = data.wish.showUiButton;
      btnReplay.textContent = data.wish.replayButton;
    }

    function setCakeState(state) {
      cakeWrapper.classList.remove('state-lit', 'state-flickering', 'state-extinguished');
      cakeWrapper.classList.add(`state-${state}`);
    }

    function renderProgress() {
      const offset = RING_CIRCUMFERENCE * (1 - blowProgress);
      blowRingFill.style.strokeDashoffset = offset.toFixed(2);
    }

    function getCanvasPoint(el) {
      const cRect = fxCanvas.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      return {
        x: eRect.left + eRect.width / 2 - cRect.left,
        y: eRect.top + eRect.height / 2 - cRect.top
      };
    }

    function startRaf() {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    }

    function stopRaf() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function step(now) {
      const dt = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;

      if (isHolding && !completed) {
        blowProgress = Math.min(1, blowProgress + dt / CONFIG.holdDurationMs);
        renderProgress();
        scene.setProgress(blowProgress);

        if (blowProgress >= 1) {
          finishBlow();
          return;
        }
        rafId = requestAnimationFrame(step);
      } else if (!isHolding && !completed && blowProgress > 0) {
        blowProgress = Math.max(0, blowProgress - dt / CONFIG.decayDurationMs);
        renderProgress();
        if (blowProgress > 0) {
          rafId = requestAnimationFrame(step);
        } else {
          rafId = null;
        }
      } else {
        rafId = null;
      }
    }

    function beginHold() {
      if (completed || isHolding) return;
      isHolding = true;
      btnBlow.classList.add('is-holding');
      blowRingWrap.classList.add('is-holding');
      blowHint.textContent = data.blow.hintHolding;
      setCakeState('flickering');
      scene.setProgress(blowProgress); // instant swap to the blow pose
      sfx.startBlowLoop();
      startRaf();
    }

    function releaseHold() {
      if (!isHolding || completed) return;
      isHolding = false;
      btnBlow.classList.remove('is-holding');
      blowRingWrap.classList.remove('is-holding');
      sfx.stopBlowLoop();
      scene.release(); // back to the ready pose, upright flame
      setCakeState('lit');
      blowHint.textContent = blowProgress > 0.03 ? data.blow.hintReleased : data.blow.hintIdle;
      startRaf();
    }

    function finishBlow() {
      completed = true;
      isHolding = false;
      stopRaf();
      btnBlow.classList.remove('is-holding');
      blowRingWrap.classList.remove('is-holding');

      sfx.stopBlowLoop();
      sfx.playFinaleChime();
      setCakeState('extinguished'); // flame out + smoke wisp (CSS)
      scene.complete(); // sparks + stars at the wick

      const flamePt = getCanvasPoint(cakeFlame);
      particles.emitFinaleFireworks(flamePt.x, flamePt.y);

      blowControls.classList.add('is-hidden');

      const reduceMotion = prefersReducedMotion();
      wishTimer = setTimeout(() => {
        wishTimer = null;
        greetingTitle.textContent = data.wish.headline;
        greetingSubtitle.textContent = data.wish.subtitle;
        wishCard.classList.remove('is-hidden');
        // On short screens the Wish card can sit below the fold: bring it into view
        requestAnimationFrame(() => {
          wishCard.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
        });
      }, reduceMotion ? 0 : CONFIG.wishDelayMs);
    }

    // Sound Toggle
    soundToggle.addEventListener('click', () => {
      const nextMuted = !sfx.isMuted();
      sfx.setMuted(nextMuted);
      soundToggle.setAttribute('aria-pressed', nextMuted ? 'true' : 'false');
      soundToggle.setAttribute(
        'aria-label',
        nextMuted ? data.ui.soundOnLabel : data.ui.soundOffLabel
      );
      if (!nextMuted) {
        sfx.playBubblePop();
      }
    });

    // Prevent mobile long-press context menu & text selection
    btnBlow.addEventListener('contextmenu', (e) => e.preventDefault());
    btnBlow.addEventListener('selectstart', (e) => e.preventDefault());

    btnBlow.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btnBlow.setPointerCapture) {
        try {
          btnBlow.setPointerCapture(e.pointerId);
        } catch (_) {
          // Ignore synthetic events
        }
      }
      beginHold();
    });

    btnBlow.addEventListener('pointerup', releaseHold);
    btnBlow.addEventListener('pointercancel', releaseHold);
    window.addEventListener('pointerup', releaseHold);
    window.addEventListener('pointercancel', releaseHold);
    window.addEventListener('blur', releaseHold);

    // Keyboard Space / Enter hold
    btnBlow.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        beginHold();
      }
    });
    btnBlow.addEventListener('keyup', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        releaseHold();
      }
    });

    // Screenshot Clean Mode
    btnScreenshotMode.addEventListener('click', () => {
      stage.classList.add('screenshot-clean');
    });
    btnRestoreUi.addEventListener('click', () => {
      stage.classList.remove('screenshot-clean');
    });

    // Blow Again
    btnReplay.addEventListener('click', () => {
      sfx.stopBlowLoop();
      stopRaf();
      if (wishTimer !== null) {
        clearTimeout(wishTimer);
        wishTimer = null;
      }
      scene.reset();
      completed = false;
      isHolding = false;
      blowProgress = 0;
      renderProgress();

      stage.classList.remove('screenshot-clean');
      setCakeState('lit');
      greetingTitle.textContent = data.greeting.title;
      greetingSubtitle.textContent = data.greeting.subtitle;
      blowHint.textContent = data.blow.hintIdle;
      blowControls.classList.remove('is-hidden');
      wishCard.classList.add('is-hidden');
      wishInput.value = '';
    });

    hydrateCopy();
    renderProgress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
