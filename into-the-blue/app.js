/**
 * Freedive to Your Wish (v4 — 2 Screens) — Application Logic
 *
 * Screen 1 'name' -> Screen 2 'dark' -> 'blowing' -> 'lightsOn' -> 'envelope' -> 'letter'
 * (screen-flow.js). Reuses the Hold-to-Blow flow and blow-scene.js unchanged in behaviour.
 * All names are inserted with textContent / attributes only.
 */
(function () {
  'use strict';

  /* ---------------- Settings ---------------- */
  const CONFIG = {
    holdDurationMs: 2000,
    decayDurationMs: 1200,
    ringRadius: 58,   // matches the SVG circle r in index.html
    screenSwapMs: 380,       // matches .screen transition (§9)
    celebrateDelayMs: 750,   // smoke/bubble transition before "Your wish is bubbling up!"
    lightsOnToEnvelopeMs: 2200, // flame out -> smoke/bubbles -> celebrate line -> envelope pops
    letterFocusDelayMs: 520,
    // Intro after the name (ms from submit): black -> "Diving down..." -> "Lighting the candle..." ->
    // silhouette -> flame spark -> warm glow -> controls
    intro: {
      text1At: 400, swapAt: 1500, text1OutAt: 1650, text2At: 2150, text2OutAt: 3500,
      blackOutAt: 3800, flameAt: 4300, glowAt: 4450, controlsAt: 5100,
      reduced: { text1At: 200, swapAt: 400, text1OutAt: 1100, text2At: 1250, text2OutAt: 2100,
        blackOutAt: 2400, flameAt: 2700, glowAt: 2750, controlsAt: 3000 }
    }
  };

  const RING_CIRCUMFERENCE = 2 * Math.PI * CONFIG.ringRadius;
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);

  function init() {
    const data = window.FREEDIVE_CONFIG;
    if (!data) throw new Error('FREEDIVE_CONFIG not found. Ensure data.js is loaded before app.js.');

    /* ---------- Elements ---------- */
    const stage = $('app-stage');
    const fxCanvas = $('fx-canvas');
    const soundToggle = $('sound-toggle');
    const screen1 = $('screen-1');
    const screen2 = $('screen-2');
    const srLive = $('sr-live');

    const screen1Img = $('screen1-img');
    const nameForm = $('name-form');
    const nameInput = $('name-input');

    const cakeWrapper = $('cake-wrapper');
    const cakeFlame = $('cake-flame');
    const sceneReady = $('scene-ready');
    const sceneBlow = $('scene-blow');
    const vignette = $('lights-vignette');
    const dimIntroText = $('dim-intro-text');
    const celebrateLine = $('celebrate-line');
    const blowControls = $('blow-controls');
    const blowRingWrap = $('blow-ring-wrap');
    const blowRingFill = $('blow-ring-fill');
    const blowProgressSvg = blowRingWrap.querySelector('.blow-progress-svg');
    const btnBlow = $('btn-blow');
    const blowHint = $('blow-hint');

    const envelopeWrap = $('envelope-wrap');
    const envelopeBtn = $('envelope-btn');
    const envelopeTo = $('envelope-to');
    const envelopeTap = $('envelope-tap');

    const letter = $('letter');
    const letterHeading = $('letter-heading');
    const letterLines = $('letter-lines');
    const letterSignoff = $('letter-signoff');
    const letterSender = $('letter-sender');
    const letterHint = $('letter-hint');
    const btnReplay = $('btn-replay');
    const btnScreenshotMode = $('btn-screenshot-mode');

    /* ---------- Systems ---------- */
    const particles = new window.FreediveAssets.ParticleSystem(fxCanvas);
    const sfx = new window.FreediveAssets.SoundFX();
    particles.start();

    const scene = window.BlowScene.create({
      wrapper: cakeWrapper,
      readyImg: sceneReady,
      blowImg: sceneBlow,
      canvas: $('blow-fx')
    });

    /* ---------- State ---------- */
    let currentName = data.defaultName;
    let blowProgress = 0; // 0..1
    let isHolding = false;
    let completed = false;
    let rafId = null;
    let lastTime = 0;
    let phaseTimer = null;
    let celebrateTimer = null;
    let letterFadeTimer = null;
    let letterTimer = null;
    let swapTimer = null;
    let introTimers = [];
    let introActive = false; // true while the "lights off" intro runs; blocks Hold to Blow

    const t = (template) => window.NameEntry.fill(template, currentName);

    /* ---------- Static copy (textContent only) ---------- */
    function hydrateCopy() {
      $('name-title').textContent = data.screen1.title;
      $('btn-next').textContent = data.screen1.nextButton;
      nameInput.setAttribute('aria-label', data.screen1.inputLabel);
      screen1.setAttribute('aria-label', data.aria.screen1);

      btnBlow.setAttribute('aria-label', data.aria.blowButton);
      blowProgressSvg.setAttribute('aria-label', data.aria.blowProgress);
      blowHint.textContent = data.blow.hintIdle;
      celebrateLine.textContent = data.celebrate.line;
      envelopeTap.textContent = data.envelope.tapLabel;
      sceneReady.alt = data.alt.blowReady;
      sceneBlow.alt = data.alt.blowActive;

      const sender = String(data.letter.sender || data.senderName || '').trim();
      const senderIsPlaceholder = !sender || /^\[.*\]$/.test(sender);
      letterSender.hidden = senderIsPlaceholder;
      letterSender.textContent = senderIsPlaceholder ? '' : sender;
      letterHint.textContent = data.letter.screenshotHint;

      btnReplay.textContent = data.buttons.blowAgain;
      btnScreenshotMode.textContent = data.buttons.hideUi;
    }

    /* ---------- Name-dependent copy, resolved at render time ---------- */
    function renderName() {
      document.title = t(data.page.documentTitle);
      screen1Img.alt = t(data.alt.screen1Character);
      screen2.setAttribute('aria-label', t(data.aria.screen2));
      envelopeTo.textContent = t(data.envelope.to);
      envelopeBtn.setAttribute('aria-label', t(data.aria.envelope));
      renderLetter();
      letter.setAttribute('aria-label', t(data.aria.letter));
    }

    /* ---------- Letter text (English-only, textContent only) ---------- */
    function renderLetter() {
      const copy = data.letter;
      letter.setAttribute('lang', 'en');
      letterHeading.textContent = t(copy.heading);
      letterLines.textContent = '';
      copy.lines.forEach((line) => {
        const p = document.createElement('p');
        p.textContent = line;
        letterLines.appendChild(p);
      });
      letterSignoff.textContent = copy.signoff;
    }

    /* ---------- Screen switch (§9 transition) ---------- */
    function showScreen(target) {
      const from = target === screen1 ? screen2 : screen1;
      clearTimeout(swapTimer);
      if (!from.hidden) {
        from.classList.remove('is-active', 'is-entering');
        from.classList.add('is-leaving');
        swapTimer = setTimeout(() => {
          from.hidden = true;
          from.classList.remove('is-leaving');
        }, reducedMotion() ? 0 : CONFIG.screenSwapMs);
      }
      target.hidden = false;
      target.classList.remove('is-leaving', 'is-active');
      target.classList.add('is-entering');
      void target.offsetWidth; // start the enter transition
      target.classList.remove('is-entering');
      target.classList.add('is-active');
    }

    /* ---------- Candle light position for the dark vignette ---------- */
    function updateCandleLight() {
      if (screen2.hidden) return;
      const s = screen2.getBoundingClientRect();
      const f = cakeFlame.getBoundingClientRect();
      if (!f.width && !f.height) return;
      vignette.style.setProperty('--candle-x', (f.left + f.width / 2 - s.left).toFixed(1) + 'px');
      vignette.style.setProperty('--candle-y', (f.top + f.height * 0.6 - s.top).toFixed(1) + 'px');
    }

    /* ---------- Hold to Blow (unchanged behaviour) ---------- */
    /** Flame flicker speed band (CSS data-band): faster as the hold progresses. */
    function setFlameBand(p) {
      cakeWrapper.dataset.band = p < 0.34 ? '1' : p < 0.67 ? '2' : '3';
    }

    function setCakeState(state) {
      delete cakeWrapper.dataset.band;
      cakeWrapper.classList.remove('state-lit', 'state-flickering', 'state-extinguished');
      cakeWrapper.classList.add('state-' + state);
    }

    function renderProgress() {
      blowRingFill.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - blowProgress)).toFixed(2);
      blowProgressSvg.setAttribute('aria-valuenow', String(Math.round(blowProgress * 100)));
    }

    function getCanvasPoint(el) {
      const c = fxCanvas.getBoundingClientRect();
      const e = el.getBoundingClientRect();
      return { x: e.left + e.width / 2 - c.left, y: e.top + e.height / 2 - c.top };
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
        setFlameBand(blowProgress);
        if (blowProgress >= 1) {
          finishBlow();
          return;
        }
        rafId = requestAnimationFrame(step);
      } else if (!isHolding && !completed && blowProgress > 0) {
        blowProgress = Math.max(0, blowProgress - dt / CONFIG.decayDurationMs);
        renderProgress();
        rafId = blowProgress > 0 ? requestAnimationFrame(step) : null;
      } else {
        rafId = null;
      }
    }

    function setPoseA11y(blowing) {
      sceneReady.setAttribute('aria-hidden', blowing ? 'true' : 'false');
      sceneBlow.setAttribute('aria-hidden', blowing ? 'false' : 'true');
    }

    function beginHold() {
      if (completed || isHolding || introActive || flow.phase !== 'dark') return;
      isHolding = true;
      flow.go('blowing');
      btnBlow.classList.add('is-holding');
      blowRingWrap.classList.add('is-holding');
      blowHint.textContent = data.blow.hintHolding;
      setCakeState('flickering');
      setFlameBand(blowProgress);
      scene.setProgress(blowProgress); // instant swap to the blow pose
      setPoseA11y(true);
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
      setPoseA11y(false);
      setCakeState('lit');
      blowHint.textContent = blowProgress > 0.03 ? data.blow.hintReleased : data.blow.hintIdle;
      if (flow.phase === 'blowing') flow.go('dark');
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
      scene.complete();             // sparks + stars at the wick
      setPoseA11y(false);
      flow.go('lightsOn');
    }

    /* ---------- Letter: fade the bottom edge only while there is more to scroll ---------- */
    const letterBodyEl = letter.querySelector('.letter-body');
    function updateLetterFade() {
      const more = letterBodyEl.scrollHeight - letterBodyEl.clientHeight - letterBodyEl.scrollTop > 2;
      letterBodyEl.classList.toggle('has-more', more);
    }
    letterBodyEl.addEventListener('scroll', updateLetterFade, { passive: true });
    window.addEventListener('resize', updateLetterFade);

    /* ---------- Phase handlers ---------- */
    const INTRO_CLASSES = [
      'is-intro-black', 'is-intro-text', 'is-intro-silhouette',
      'is-intro-flame-hold', 'is-intro-ctrl-hold', 'is-intro-igniting', 'is-intro-glow-expand'
    ];

    function clearIntro() {
      introTimers.forEach(clearTimeout);
      introTimers = [];
      introActive = false;
      INTRO_CLASSES.forEach((c) => stage.classList.remove(c));
    }

    /** Screen 1 -> candle only: fade to black, text, silhouette, flame spark, warm glow, controls. */
    function startIntro() {
      const T = reducedMotion() ? CONFIG.intro.reduced : CONFIG.intro;
      const at = (ms, fn) => introTimers.push(setTimeout(fn, ms));
      introActive = true;
      nameInput.blur();
      dimIntroText.textContent = data.intro.diveText;
      srLive.textContent = data.intro.diveText;
      stage.classList.add('is-intro-silhouette', 'is-intro-flame-hold', 'is-intro-ctrl-hold', 'is-intro-black');
      at(T.text1At, () => stage.classList.add('is-intro-text'));
      at(T.swapAt, () => { showScreen(screen2); updateCandleLight(); });
      at(T.text1OutAt, () => stage.classList.remove('is-intro-text'));
      at(T.text2At - 50, () => {
        dimIntroText.textContent = data.intro.lightText; // swapped while invisible
        srLive.textContent = data.intro.lightText;
      });
      at(T.text2At, () => stage.classList.add('is-intro-text'));
      at(T.text2OutAt, () => stage.classList.remove('is-intro-text'));
      at(T.blackOutAt, () => stage.classList.remove('is-intro-black'));
      at(T.flameAt, () => {
        stage.classList.remove('is-intro-flame-hold');
        stage.classList.add('is-intro-igniting');
      });
      at(T.glowAt, () => {
        stage.classList.remove('is-intro-silhouette');
        stage.classList.add('is-intro-glow-expand');
      });
      at(T.controlsAt, () => {
        stage.classList.remove('is-intro-ctrl-hold', 'is-intro-igniting', 'is-intro-glow-expand');
        introActive = false;
        srLive.textContent = '';
        updateCandleLight();
        try { btnBlow.focus({ preventScroll: true }); } catch (_) { btnBlow.focus(); }
      });
    }

    function clearTimers() {
      clearIntro();
      clearTimeout(phaseTimer);
      clearTimeout(celebrateTimer);
      clearTimeout(letterFadeTimer);
      clearTimeout(letterTimer);
      phaseTimer = celebrateTimer = letterTimer = null;
    }

    /** Screen 2 back to its start: dark room, candle lit, controls ready. */
    function resetScreen2() {
      clearTimers();
      stopRaf();
      sfx.stopBlowLoop();
      isHolding = false;
      completed = false;
      blowProgress = 0;
      renderProgress();
      scene.reset();
      setPoseA11y(false);
      setCakeState('lit');
      btnBlow.classList.remove('is-holding');
      blowRingWrap.classList.remove('is-holding');
      stage.classList.remove('screenshot-clean');
      stage.classList.add('is-lights-off');
      celebrateLine.hidden = true;
      envelopeWrap.hidden = true;
      envelopeWrap.classList.remove('is-open');
      letter.classList.remove('is-open');
      letter.hidden = true;
      blowControls.hidden = false;
      blowHint.textContent = data.blow.hintIdle;
      srLive.textContent = '';
    }

    function onEnter(phase, prev) {
      switch (phase) {
        case 'name':
          if (prev) {
            resetScreen2();
            stage.classList.remove('is-lights-off');
            showScreen(screen1);
          }
          // First load keeps the ?name= / stored prefill from NameEntry; coming back shows the saved name
          if (prev) {
            nameCard.prefill(window.NameEntry.loadStored() || (currentName !== data.defaultName ? currentName : ''));
            requestAnimationFrame(() => nameCard.focus());
          }
          break;

        case 'dark':
          if (prev === 'blowing') break; // early release: keep the decaying ring
          resetScreen2();
          if (prev === 'name') {
            startIntro(); // first time only; Blow Again (letter/envelope -> dark) skips it
            break;
          }
          requestAnimationFrame(() => {
            updateCandleLight();
            try { btnBlow.focus({ preventScroll: true }); } catch (_) { btnBlow.focus(); }
          });
          break;

        case 'lightsOn': {
          blowControls.hidden = true;
          stage.classList.remove('is-lights-off'); // 1.2s reveal (§10.2)
          const p = getCanvasPoint(cakeFlame);
          particles.emitFinaleFireworks(p.x, p.y);
          srLive.textContent = t(data.aria.candleOut);
          celebrateTimer = setTimeout(() => {
            celebrateLine.hidden = false;
          }, reducedMotion() ? 250 : CONFIG.celebrateDelayMs);
          phaseTimer = setTimeout(() => flow.go('envelope'), reducedMotion() ? 600 : CONFIG.lightsOnToEnvelopeMs);
          break;
        }

        case 'envelope':
          celebrateLine.hidden = true;
          envelopeWrap.hidden = false;
          requestAnimationFrame(() => {
            try { envelopeBtn.focus({ preventScroll: true }); } catch (_) { envelopeBtn.focus(); }
          });
          break;

        case 'letter':
          sfx.playBubblePop();
          envelopeWrap.classList.add('is-open');
          letter.hidden = false;
          letter.querySelector('.letter-body').scrollTop = 0;
          void letter.offsetWidth;
          letter.classList.add('is-open');
          updateLetterFade();
          letterFadeTimer = setTimeout(updateLetterFade, 700); // after the open transition
          letterTimer = setTimeout(() => {
            try { letter.focus({ preventScroll: true }); } catch (_) { letter.focus(); }
          }, reducedMotion() ? 0 : CONFIG.letterFocusDelayMs);
          break;

        default:
          break;
      }
    }

    /* ---------- Name card (Screen 1) ---------- */
    const nameCard = window.NameEntry.initInline({
      form: nameForm,
      input: nameInput,
      copy: data.screen1,
      defaultName: data.defaultName,
      maxLength: data.maxNameLength,
      onSubmit(name) {
        currentName = name;
        renderName();
        flow.go('dark');
      }
    });

    // Show the prefilled name (?name= / stored) in the title before the first submit
    currentName = nameCard.value || data.defaultName;

    hydrateCopy();
    renderName();
    renderProgress();

    /* ---------- State machine ---------- */
    const flow = window.ScreenFlow.create({ root: stage, onEnter });

    /* ---------- Events ---------- */
    soundToggle.addEventListener('click', () => {
      const nextMuted = !sfx.isMuted();
      sfx.setMuted(nextMuted);
      soundToggle.setAttribute('aria-pressed', nextMuted ? 'true' : 'false');
      soundToggle.setAttribute('aria-label', nextMuted ? data.ui.soundOnLabel : data.ui.soundOffLabel);
      if (!nextMuted) sfx.playBubblePop();
    });

    // Hold: no context menu, no text selection, pointer + Space/Enter
    btnBlow.addEventListener('contextmenu', (e) => e.preventDefault());
    btnBlow.addEventListener('selectstart', (e) => e.preventDefault());
    btnBlow.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btnBlow.setPointerCapture) {
        try { btnBlow.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
      }
      beginHold();
    });
    btnBlow.addEventListener('pointerup', releaseHold);
    btnBlow.addEventListener('pointercancel', releaseHold);
    window.addEventListener('pointerup', releaseHold);
    window.addEventListener('pointercancel', releaseHold);
    window.addEventListener('blur', releaseHold);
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

    envelopeBtn.addEventListener('click', () => {
      if (flow.phase === 'envelope') flow.go('letter');
    });

    btnReplay.addEventListener('click', () => flow.go('dark'));
    btnScreenshotMode.addEventListener('click', (e) => {
      e.stopPropagation();
      stage.classList.add('screenshot-clean');
    });
    document.addEventListener('click', (e) => {
      if (!stage.classList.contains('screenshot-clean')) return;
      if (e.target === btnScreenshotMode || btnScreenshotMode.contains(e.target)) return;
      stage.classList.remove('screenshot-clean');
      try { btnScreenshotMode.focus({ preventScroll: true }); } catch (_) { btnScreenshotMode.focus(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && stage.classList.contains('screenshot-clean')) {
        stage.classList.remove('screenshot-clean');
        try { btnScreenshotMode.focus({ preventScroll: true }); } catch (_) { btnScreenshotMode.focus(); }
      }
    });

    window.addEventListener('resize', () => {
      particles.resize();
      updateCandleLight();
    });
    if (window.ResizeObserver) new ResizeObserver(updateCandleLight).observe(cakeWrapper);
    sceneReady.addEventListener('load', updateCandleLight);

    // Screen 1 starts with focus in the name field
    requestAnimationFrame(() => nameCard.focus());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
