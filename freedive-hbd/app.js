/**
 * Freedive to Your Wish — Main Application Logic
 * Controls 4-scene flow, Duck Dive transition, sea creature wishes,
 * hold-to-blow cake interaction, particle emissions, and sound FX.
 */
(function () {
  'use strict';

  const CONFIG = {
    holdDurationMs: 2200,
    decayDurationMs: 1500,
    blowEmitIntervalMs: 120,
    ringRadius: 52
  };

  const RING_CIRCUMFERENCE = 2 * Math.PI * CONFIG.ringRadius;

  function init() {
    const data = window.FREEDIVE_CONFIG;
    if (!data) {
      throw new Error('FREEDIVE_CONFIG not found. Ensure data.js is loaded before app.js.');
    }

    // DOM references
    const stage = document.getElementById('app-stage');
    const fxCanvas = document.getElementById('fx-canvas');
    const depthText = document.getElementById('depth-text');
    const wishCounterPill = document.getElementById('wish-counter-pill');
    const wishCounterText = document.getElementById('wish-counter-text');
    const soundToggle = document.getElementById('sound-toggle');

    const scenes = {
      1: document.getElementById('scene-1'),
      2: document.getElementById('scene-2'),
      3: document.getElementById('scene-3'),
      4: document.getElementById('scene-4')
    };

    const diverSvg = document.getElementById('freediver-svg');
    const diverMouth = document.getElementById('diver-mouth-blow');
    const cakeSvg = document.getElementById('cake-svg');

    // Scene 1
    const introTitle = document.getElementById('intro-title');
    const introSubtitle = document.getElementById('intro-subtitle');
    const introTagline = document.getElementById('intro-tagline');
    const btnStartDive = document.getElementById('btn-start-dive');

    // Scene 2
    const guideGreeting = document.getElementById('guide-greeting');
    const guideText = document.getElementById('guide-text');
    const btnFollowManta = document.getElementById('btn-follow-manta');

    // Scene 3
    const scene3Instruction = document.getElementById('scene3-instruction');
    const creatureHotspots = Array.from(document.querySelectorAll('.creature-hotspot'));
    const creatureBubble = document.getElementById('creature-bubble');
    const bubbleName = document.getElementById('bubble-name');
    const bubbleWish = document.getElementById('bubble-wish');
    const bubbleClose = document.getElementById('bubble-close');
    const btnToFinale = document.getElementById('btn-to-finale');

    // Scene 4
    const finaleTitle = document.getElementById('finale-title');
    const finaleSubtitle = document.getElementById('finale-subtitle');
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

    // Initialize Asset Modules
    const diverCtrl = new window.FreediveAssets.DuckDiveController(diverSvg);
    const particles = new window.FreediveAssets.ParticleSystem(fxCanvas);
    const sfx = new window.FreediveAssets.SoundFX();

    particles.start();
    window.addEventListener('resize', () => particles.resize());

    // App State
    let currentScene = 1;
    let isDiving = false;
    const readCreatures = new Set();

    // Hold-to-blow state
    let blowProgress = 0; // 0..1
    let isHoldingBlow = false;
    let blowCompleted = false;
    let blowRafId = null;
    let lastFrameTime = 0;
    let lastEmitTime = 0;

    // Hydrate copy from data.js
    function hydrateCopy() {
      const s1 = data.scenes.scene1;
      const s2 = data.scenes.scene2;
      const s3 = data.scenes.scene3;
      const s4 = data.scenes.scene4;

      introTitle.textContent = s1.title;
      introSubtitle.textContent = s1.subtitle;
      introTagline.textContent = s1.tagline;
      btnStartDive.textContent = s1.ctaButton;

      guideGreeting.textContent = s2.mantaGreeting;
      guideText.textContent = s2.mantaGuide;
      btnFollowManta.textContent = s2.nextButton;

      scene3Instruction.textContent = s3.instruction;

      wishLabel.textContent = s4.wishLabel;
      wishInput.placeholder = s4.wishPlaceholder;
      wishHint.textContent = s4.screenshotHint;
      btnScreenshotMode.textContent = s4.hideUiButton;
      btnRestoreUi.textContent = s4.showUiButton;
      btnReplay.textContent = s4.replayButton;
    }

    function setDepth(meters) {
      const prefix = meters > 0 ? '-' : '';
      depthText.textContent = `${data.ui.depthLabel} ${prefix}${meters} ${data.ui.depthUnit}`;
    }

    function updateWishCounterUI() {
      const count = readCreatures.size;
      wishCounterText.textContent = data.ui.wishCounterTemplate.replace('{count}', String(count));
      if (count >= data.creatures.length) {
        btnToFinale.textContent = data.scenes.scene3.nextButtonReady;
      } else {
        btnToFinale.textContent = data.scenes.scene3.nextButtonLocked.replace('{count}', String(count));
      }
    }

    function setScene(sceneNum) {
      currentScene = sceneNum;
      stage.classList.remove('scene-1', 'scene-2', 'scene-3', 'scene-4');
      stage.classList.add(`scene-${sceneNum}`);

      Object.keys(scenes).forEach((key) => {
        const num = Number(key);
        const el = scenes[num];
        const active = num === sceneNum;
        if (!active && el.contains(document.activeElement)) {
          document.activeElement.blur();
        }
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-hidden', active ? 'false' : 'true');
        el.inert = !active;
      });

      wishCounterPill.classList.toggle('is-hidden', sceneNum !== 3);

      const sceneCfg = data.scenes[`scene${sceneNum}`];
      if (sceneCfg && typeof sceneCfg.depthMeters === 'number') {
        setDepth(sceneCfg.depthMeters);
      }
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

    // Scene 1 -> Duck Dive -> Scene 2
    btnStartDive.addEventListener('click', async () => {
      if (isDiving || currentScene !== 1) return;
      isDiving = true;
      btnStartDive.disabled = true;
      sfx.playDuckDiveSplash();

      await diverCtrl.playDuckDive({
        targetDiveY: 180,
        waterLineY: 15,
        onPhaseChange: (phase) => {
          if (phase === 2) setDepth(2);
          if (phase === 3) setDepth(5);
        }
      });

      isDiving = false;
      setScene(2);
    });

    // Scene 2 -> Scene 3
    btnFollowManta.addEventListener('click', () => {
      if (currentScene !== 2) return;
      sfx.playBubblePop();
      updateWishCounterUI();
      setScene(3);
    });

    // Scene 3: Sea Creatures & Speech Bubble
    function openCreatureBubble(creatureId) {
      const idx = data.creatures.findIndex((c) => c.id === creatureId);
      if (idx === -1) return;
      const creature = data.creatures[idx];

      readCreatures.add(creature.id);
      const hotspot = creatureHotspots.find((el) => el.dataset.creature === creatureId);
      if (hotspot) {
        hotspot.classList.add('is-read');
      }
      updateWishCounterUI();
      sfx.playCreatureChime(idx);

      bubbleName.textContent = creature.name;
      bubbleWish.textContent = creature.wish;
      creatureBubble.classList.add('is-open');
      creatureBubble.setAttribute('aria-hidden', 'false');
    }

    function closeCreatureBubble() {
      if (creatureBubble.contains(document.activeElement)) {
        document.activeElement.blur();
      }
      creatureBubble.classList.remove('is-open');
      creatureBubble.setAttribute('aria-hidden', 'true');
    }

    creatureHotspots.forEach((btn) => {
      btn.addEventListener('click', () => {
        openCreatureBubble(btn.dataset.creature);
      });
    });

    bubbleClose.addEventListener('click', closeCreatureBubble);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && creatureBubble.classList.contains('is-open')) {
        closeCreatureBubble();
      }
    });

    // Scene 3 -> Scene 4
    btnToFinale.addEventListener('click', () => {
      if (currentScene !== 3) return;
      closeCreatureBubble();
      sfx.playBubblePop();
      setScene(4);
      diverCtrl.setState('swimming');
    });

    // Scene 4: Hold-to-Blow Cake
    function setCakeState(state) {
      cakeSvg.classList.remove('state-lit', 'state-flickering', 'state-extinguished');
      cakeSvg.classList.add(`state-${state}`);
    }

    function renderBlowProgress() {
      const offset = RING_CIRCUMFERENCE * (1 - blowProgress);
      blowRingFill.style.strokeDashoffset = offset.toFixed(2);
    }

    function getElementCenterOnCanvas(el) {
      const canvasRect = fxCanvas.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      return {
        x: elRect.left + elRect.width / 2 - canvasRect.left,
        y: elRect.top + elRect.height / 2 - canvasRect.top
      };
    }

    function startBlowLoopRaf() {
      if (blowRafId !== null) return;
      lastFrameTime = performance.now();
      blowRafId = requestAnimationFrame(stepBlow);
    }

    function stopBlowLoopRaf() {
      if (blowRafId !== null) {
        cancelAnimationFrame(blowRafId);
        blowRafId = null;
      }
    }

    function stepBlow(now) {
      const dt = Math.min(64, Math.max(0, now - lastFrameTime));
      lastFrameTime = now;

      if (isHoldingBlow && !blowCompleted) {
        blowProgress = Math.min(1, blowProgress + dt / CONFIG.holdDurationMs);
        renderBlowProgress();

        if (now - lastEmitTime >= CONFIG.blowEmitIntervalMs) {
          lastEmitTime = now;
          const origin = getElementCenterOnCanvas(diverMouth || diverSvg);
          particles.emitBlowStream(origin.x, origin.y, 1, 3);
        }

        if (blowProgress >= 1) {
          completeBlow();
          return;
        }
        blowRafId = requestAnimationFrame(stepBlow);
      } else if (!isHoldingBlow && !blowCompleted && blowProgress > 0) {
        blowProgress = Math.max(0, blowProgress - dt / CONFIG.decayDurationMs);
        renderBlowProgress();
        if (blowProgress > 0) {
          blowRafId = requestAnimationFrame(stepBlow);
        } else {
          blowRafId = null;
        }
      } else {
        blowRafId = null;
      }
    }

    function beginHoldBlow() {
      if (currentScene !== 4 || blowCompleted || isHoldingBlow) return;
      isHoldingBlow = true;
      btnBlow.classList.add('is-holding');
      blowRingWrap.classList.add('is-holding');
      blowHint.textContent = data.scenes.scene4.blowHintHolding;
      setCakeState('flickering');
      diverCtrl.setState('blowing');
      sfx.startBlowLoop();
      startBlowLoopRaf();
    }

    function releaseHoldBlow() {
      if (!isHoldingBlow || blowCompleted) return;
      isHoldingBlow = false;
      btnBlow.classList.remove('is-holding');
      blowRingWrap.classList.remove('is-holding');
      sfx.stopBlowLoop();
      setCakeState('lit');
      diverCtrl.setState('swimming');
      if (blowProgress > 0.03) {
        blowHint.textContent = data.scenes.scene4.blowHintReleased;
      } else {
        blowHint.textContent = data.scenes.scene4.blowHintIdle;
      }
      startBlowLoopRaf();
    }

    function completeBlow() {
      blowCompleted = true;
      isHoldingBlow = false;
      stopBlowLoopRaf();
      btnBlow.classList.remove('is-holding');
      blowRingWrap.classList.remove('is-holding');

      sfx.stopBlowLoop();
      sfx.playFinaleChime();
      setCakeState('extinguished');
      diverCtrl.setState('swimming');

      const cakeCenter = getElementCenterOnCanvas(cakeSvg);
      particles.emitFinaleFireworks(cakeCenter.x, cakeCenter.y - 16);

      finaleTitle.textContent = data.scenes.scene4.hbdHeadline;
      finaleSubtitle.textContent = data.scenes.scene4.hbdMessage;
      blowControls.classList.add('is-hidden');
      wishCard.classList.remove('is-hidden');
    }

    // Prevent context menu & text selection on mobile long-press
    btnBlow.addEventListener('contextmenu', (e) => e.preventDefault());
    btnBlow.addEventListener('selectstart', (e) => e.preventDefault());

    btnBlow.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btnBlow.setPointerCapture) {
        try {
          btnBlow.setPointerCapture(e.pointerId);
        } catch (_) {
          // Ignore if synthetic event
        }
      }
      beginHoldBlow();
    });

    btnBlow.addEventListener('pointerup', releaseHoldBlow);
    btnBlow.addEventListener('pointercancel', releaseHoldBlow);
    window.addEventListener('pointerup', releaseHoldBlow);
    window.addEventListener('pointercancel', releaseHoldBlow);
    window.addEventListener('blur', releaseHoldBlow);

    // Keyboard accessibility (Space / Enter hold)
    btnBlow.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        beginHoldBlow();
      }
    });
    btnBlow.addEventListener('keyup', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        releaseHoldBlow();
      }
    });

    // Screenshot Clean Mode
    btnScreenshotMode.addEventListener('click', () => {
      stage.classList.add('screenshot-clean');
    });

    btnRestoreUi.addEventListener('click', () => {
      stage.classList.remove('screenshot-clean');
    });

    // Replay
    btnReplay.addEventListener('click', () => {
      sfx.stopBlowLoop();
      stopBlowLoopRaf();

      blowProgress = 0;
      isHoldingBlow = false;
      blowCompleted = false;
      renderBlowProgress();

      stage.classList.remove('screenshot-clean');
      setCakeState('lit');
      finaleTitle.textContent = data.scenes.scene4.arriveTitle;
      finaleSubtitle.textContent = data.scenes.scene4.arriveSubtitle;
      blowHint.textContent = data.scenes.scene4.blowHintIdle;
      blowControls.classList.remove('is-hidden');
      wishCard.classList.add('is-hidden');
      wishInput.value = '';

      readCreatures.clear();
      creatureHotspots.forEach((el) => el.classList.remove('is-read'));
      closeCreatureBubble();

      btnStartDive.disabled = false;
      diverCtrl.setState('surface');
      setScene(1);
    });

    // Initial setup
    hydrateCopy();
    renderBlowProgress();
    setScene(1);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();