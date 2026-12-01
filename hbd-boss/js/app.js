/* HBD BOSS — app shell: router, gate + countdown, map, shared level frame, finale.
 * Plain JS, no build step. Settings live in js/config.js, text in js/copy-data.js (from copy.json),
 * mini-games in js/games/ (from interactions/, loaded in the order of js/games/games-list.js).
 */
(function (w, d) {
  'use strict';

  /* ================= settings ================= */
  const CFG = w.HBD_CONFIG;
  const COPY = w.HBD_COPY || {};
  const LEVELS = CFG.levels;
  const TOTAL = LEVELS.length;
  const qs = new URLSearchParams(w.location.search);
  const $ = (sel, root) => (root || d).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || d).querySelectorAll(sel));
  const reducedMotion = () => (w.HBD && w.HBD.motion ? w.HBD.motion.reduced() : w.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ================= copy ================= */
  const PH = '[placeholder]';
  /** Read "a.b.c" from copy.json; missing keys return [placeholder] so gaps are visible. */
  function t(path, vars) {
    const v = path.split('.').reduce((o, k) => (o && o[k] != null ? o[k] : undefined), COPY);
    const s = typeof v === 'string' ? v : PH;
    return s.replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
  }
  /** Set text and flag leftover [placeholders] (style-guide §6.2: ink-soft italic, never hidden). */
  function setText(el, s) {
    el.textContent = s;
    el.classList.toggle('is-ph', /\[[^\]]+\]/.test(s));
    return el;
  }
  function applyCopy(root) {
    $$('[data-copy]', root).forEach((el) => setText(el, t(el.dataset.copy)));
  }

  /* ================= clock (visitor's clock vs fixed instant, ?now= override) ================= */
  const REVEAL = Date.parse(CFG.revealAt);
  let clockOffset = 0; // ms added to Date.now()
  const nowParam = qs.get('now');
  if (nowParam) {
    // Accepts 2026-12-02T00:00, 2026-12-01T23:59:50, or a full ISO string with offset/Z.
    let s = nowParam.trim().replace(' ', 'T');
    if (!/([zZ]|[+-]\d\d:?\d\d)$/.test(s)) s += (s.length <= 16 ? ':00' : '') + CFG.testTimezoneOffset;
    const fake = Date.parse(s);
    if (!isNaN(fake)) clockOffset = fake - Date.now();
    else console.warn('HBD: could not read ?now=' + nowParam);
  }
  const now = () => Date.now() + clockOffset;
  const isOpen = () => now() >= REVEAL;

  /* ================= progress (localStorage, survives reloads) ================= */
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode: progress lasts this visit only */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  let memDone = null;
  const progress = {
    done() {
      if (memDone) return memDone;
      try { memDone = JSON.parse(store.get(CFG.storage.progress) || '[]').filter(Number.isInteger); } catch (e) { memDone = []; }
      return memDone;
    },
    isDone: (n) => progress.done().includes(n),
    mark(n) { if (!progress.isDone(n)) { memDone = progress.done().concat(n).sort((a, b) => a - b); store.set(CFG.storage.progress, JSON.stringify(memDone)); } },
    /** Next playable level number (1..TOTAL), or TOTAL + 1 when all done. */
    next() { for (const l of LEVELS) if (!progress.isDone(l.n)) return l.n; return TOTAL + 1; },
    unlocked: (n) => n <= progress.next() || progress.isDone(n),
    reset() { memDone = []; store.del(CFG.storage.progress); store.del(CFG.storage.unlocked); }
  };
  let gateUnlocked = store.get(CFG.storage.unlocked) === '1';
  if (qs.get('reset') === '1') { progress.reset(); gateUnlocked = false; }

  /* ================= assets (placeholders until art arrives) ================= */
  const H = () => w.HBD;
  function asset(key, alt) {
    if (H() && H().assets) return H().assets.el(key, alt ? { alt } : {});
    const s = d.createElement('span'); // fallback when interactions/hbd-core.js is not loaded
    s.className = 'hbd-asset hbd-ph hbd-asset--' + key;
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 100 100"><rect x="8" y="8" width="84" height="84" rx="18" fill="#FFF6E5" stroke="#4A2C1D" stroke-width="4" stroke-dasharray="8 6"/></svg>';
    return s;
  }
  function fillAssets(root) {
    $$('[data-asset]', root).forEach((el) => { el.replaceChildren(asset(el.dataset.asset)); });
  }
  function setSceneBg(sceneEl, bgKey, color) {
    const scr = sceneEl.closest('.screen') || sceneEl; // art sits on the scrolling screen (QA M1)
    scr.style.setProperty('--scene-bg', color);
    const src = H() && H().assets ? H().assets.src(bgKey) : null;
    scr.style.backgroundImage = src ? 'url("' + src + '")' : '';
    scr.classList.toggle('has-art', !!src);
  }

  /* ================= icons (inline SVG, style-guide §4) ================= */
  const ic = (p) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  const ICON = {
    back: ic('<path d="M15 5l-7 7 7 7"/>'),
    lock: ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    star: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="#FFC93C" stroke="#4A2C1D" stroke-width="2" stroke-linejoin="round"/></svg>',
    sound: ic('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
    mute: ic('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>')
  };

  /* ================= mute (HBD.audio from hbd-core; audio starts only after a tap) ================= */
  function renderMute() {
    const muted = H() && H().audio ? H().audio.muted : false;
    $$('.js-mute').forEach((b) => {
      b.innerHTML = muted ? ICON.mute : ICON.sound;
      b.setAttribute('aria-pressed', String(muted));
      b.setAttribute('aria-label', t('shared.mute_aria'));
      b.title = muted ? t('shared.unmute') : t('shared.mute');
    });
  }
  function initMute() {
    $$('.js-mute').forEach((b) => b.addEventListener('click', () => { if (H() && H().audio) H().audio.toggle(); renderMute(); }));
    d.addEventListener('hbd:mute', renderMute);
    renderMute();
  }

  /** Scroll an element into view inside its screen (short / landscape screens, QA M1). */
  const reveal = (el) => { if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); };

  /* ================= screens + router (#gate, #map, #level/N) ================= */
  let current = null;
  let leaveLevel = null;
  function show(id, focusEl) {
    if (leaveLevel && id !== 'screen-level') { leaveLevel(); leaveLevel = null; }
    $$('.screen').forEach((s) => {
      const on = s.id === id;
      s.hidden = !on;
      if (on) s.scrollTop = 0;
      s.classList.toggle('is-active', on);
    });
    current = id;
    try { w.scrollTo(0, 0); } catch (e) { /* ignore */ }
    if (focusEl) focusEl.focus({ preventScroll: true });
  }
  function go(hash) {
    if (w.location.hash === hash) route(); else w.location.hash = hash;
  }
  function route() {
    const h = w.location.hash.replace(/^#\/?/, '');
    if (!isOpen() || !gateUnlocked) return showGate();
    const m = /^level\/(\d+)$/.exec(h);
    if (m) {
      const n = +m[1];
      const lvl = LEVELS.find((l) => l.n === n);
      if (lvl && progress.unlocked(n)) return showLevel(lvl);
      return go('#map'); // locked or unknown level
    }
    return showMap();
  }

  /* ================= Screen 0: gate ================= */
  let gateTimer = 0;
  let wrongCount = 0;
  const pad = (n) => String(n).padStart(2, '0');
  function showGate() {
    const scr = $('#screen-gate');
    show('screen-gate');
    if (w.location.hash && w.location.hash !== '#gate') { try { history.replaceState(null, '', '#gate'); } catch (e) { /* some browsers block this on file:// */ } }
    setSceneBg($('.scene', scr), 'bg0', '#1F2A5A');
    if (nowParam) {
      const badge = $('#test-badge');
      badge.hidden = false;
      badge.textContent = 'TEST ?now=' + nowParam;
    }
    clearInterval(gateTimer);
    tickGate();
    gateTimer = setInterval(tickGate, 1000);
    $('#gate-title').focus({ preventScroll: true });
  }
  function tickGate() {
    const open = isOpen();
    const scr = $('#screen-gate');
    setText($('#gate-title'), t(open ? 'screen0_gate.headline_open' : 'screen0_gate.headline_locked'));
    const sub = $('.gate__sub', scr);
    setText(sub, open ? '' : t('screen0_gate.sub_locked'));
    sub.hidden = open;
    $('#countdown').hidden = open;
    const form = $('#codeform');
    if (open) {
      if (form.hidden) {
        form.hidden = false;
        clearInterval(gateTimer);
        $('#gate-title').setAttribute('aria-live', 'polite'); // announce unlock once
        if (gateUnlocked) return go('#map');
      }
      return;
    }
    let s = Math.max(0, Math.floor((REVEAL - now()) / 1000));
    const v = { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
    $$('[data-unit]', scr).forEach((el) => { el.textContent = pad(v[el.dataset.unit]); });
  }
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  function initGate() {
    const form = $('#codeform');
    const input = $('#code-input');
    const err = $('#code-error');
    input.placeholder = t('screen0_gate.code_input_placeholder');
    input.addEventListener('input', () => { input.classList.remove('is-error'); err.classList.remove('is-prompt'); err.textContent = ''; });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (H() && H().audio) H().audio.unlock(); // first user tap: audio allowed from now on
      if (!isOpen()) return;
      if (!norm(input.value)) { // QA m3: empty submit is a prompt, not a wrong code
        err.classList.add('is-prompt');
        setText(err, t('screen0_gate.empty_code'));
        input.focus();
        return;
      }
      err.classList.remove('is-prompt');
      if (norm(input.value) && norm(input.value) === norm(CFG.secretCode)) {
        err.textContent = '';
        setText($('#gate-title'), t('screen0_gate.success'));
        gateUnlocked = true;
        store.set(CFG.storage.unlocked, '1');
        if (H() && H().audio) H().audio.play('success');
        const gift = $('.gate__gift-box');
        gift.replaceChildren(asset('gift_open'));
        gift.classList.add('pop');
        setTimeout(() => go('#map'), reducedMotion() ? 300 : 900);
      } else {
        wrongCount++;
        setText(err, t(wrongCount > 1 ? 'screen0_gate.wrong_code_repeat' : 'screen0_gate.wrong_code'));
        input.classList.remove('is-error');
        void input.offsetWidth; // restart shake
        input.classList.add('is-error');
        input.focus();
        reveal($('#codeform button[type=submit]')); // keep submit visible on short screens
      }
    });
  }

  /* ================= Screen 1: map ================= */
  function showMap() {
    const scr = $('#screen-map');
    setSceneBg($('.scene', scr), 'bg_map', '#7FD6E0');
    // Path through the nodes (drawn in code so it can follow the final art).
    const pts = LEVELS.map((l) => l.node);
    const dPath = pts.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
    $('#map-path').innerHTML =
      '<path d="' + dPath + '" class="map__path-under"/><path d="' + dPath + '" class="map__path-dash"/>';
    const list = $('#map-nodes');
    list.replaceChildren();
    const next = progress.next();
    LEVELS.forEach((l) => {
      const done = progress.isDone(l.n);
      const isNext = l.n === next;
      const locked = !progress.unlocked(l.n);
      const li = d.createElement('li');
      li.className = 'node' + (l.node.x < 30 ? ' hero-right' : '') + (done ? ' is-done' : '') + (isNext ? ' is-next' : '') + (locked ? ' is-locked' : '');
      li.style.left = l.node.x + '%';
      li.style.top = l.node.y + '%';
      const name = t('screen1_map.levels.' + l.n);
      const state = locked ? t('screen1_map.level_locked') : done ? t('screen1_map.level_done') : '';
      const btn = d.createElement('button');
      btn.type = 'button';
      btn.className = 'node__btn';
      btn.setAttribute('aria-label', l.n + '. ' + name + (state ? ' — ' + state : ''));
      if (isNext) btn.setAttribute('aria-current', 'step');
      if (locked) btn.setAttribute('aria-disabled', 'true');
      const iconWrap = d.createElement('span');
      iconWrap.className = 'node__icon';
      if (locked) iconWrap.innerHTML = ICON.lock; else iconWrap.appendChild(asset(l.icon));
      btn.appendChild(iconWrap);
      if (done) { const st = d.createElement('span'); st.className = 'node__star'; st.innerHTML = ICON.star; btn.appendChild(st); }
      btn.addEventListener('click', () => { if (!locked) go('#level/' + l.n); });
      const label = setText(d.createElement('span'), name);
      label.className += ' node__label';
      label.setAttribute('aria-hidden', 'true');
      li.append(btn, label);
      if (isNext) { const hero = d.createElement('span'); hero.className = 'node__hero'; hero.appendChild(asset('boss_standing')); li.appendChild(hero); }
      list.appendChild(li);
    });
    setText($('#map-progress'), t('screen1_map.progress', { n: progress.done().length }));
    show('screen-map', $('#map-title'));
    $('#map-title').setAttribute('tabindex', '-1');
    $('#map-title').focus({ preventScroll: true });
  }

  /* ================= Screens 2–6: shared level frame ================= */
  let game = null;
  function showLevel(lvl) {
    const scr = $('#screen-level');
    const c = lvl.copyKey;
    scr.dataset.level = lvl.id;
    scr.classList.toggle('is-finale', !!lvl.finale);
    scr.style.setProperty('--accent', lvl.accent);
    setSceneBg($('#level-scene'), lvl.bgKey, lvl.bg);

    // Cast (placeholder stickers). Hidden while a mini-game draws its own characters.
    const cast = $('#level-cast');
    cast.replaceChildren(...lvl.cast.map((k, i) => { const a = asset(k, t('alt.' + k)); a.classList.add(i ? 'cast__pup' : 'cast__hero'); return a; }));

    // Top bar
    $('#level-back').innerHTML = ICON.back;
    $('#level-back').setAttribute('aria-label', t('shared.back_to_map'));
    $('#level-back').title = t('shared.back_to_map');
    $('#level-back').onclick = () => go('#map');
    setText($('#level-counter span'), t('shared.level_counter', { n: lvl.n, total: TOTAL }));
    setText($('#level-title'), t(c + '.title'));

    // Message card (filled now, shown after the game)
    const card = $('#msgcard');
    card.hidden = true;
    card.classList.remove('card-up');
    setText($('#msgcard-text'), t(c + '.message'));
    const extra = $('#msgcard-extra'), sign = $('#msgcard-sign'), replay = $('#level-replay');
    extra.hidden = sign.hidden = replay.hidden = !lvl.finale;
    if (lvl.finale) { setText(extra, t(c + '.personal_line')); setText(sign, t(c + '.signature')); }
    const next = $('#level-next');
    setText(next, lvl.finale ? t(c + '.back_to_map') : lvl.n === TOTAL - 1 ? t('shared.to_finale') : t('shared.next_level'));
    next.onclick = () => go(lvl.finale ? '#map' : '#level/' + (lvl.n + 1));
    replay.onclick = () => { progress.reset(); gateUnlocked = true; store.set(CFG.storage.unlocked, '1'); go('#map'); };

    $('#fx').replaceChildren();
    scr.classList.remove('is-burst');
    show('screen-level', $('#level-title'));
    mountGame(lvl);
    leaveLevel = () => { if (game) { try { game.destroy(); } catch (e) { /* ignore */ } game = null; } };
  }

  /** HOOK: mini-game. Mounts HBD.games[lvl.game] from interactions/, or a placeholder game. */
  function mountGame(lvl) {
    const slot = $('#game-slot');
    if (game) { try { game.destroy(); } catch (e) { /* ignore */ } game = null; }
    slot.replaceChildren();
    const scr = $('#screen-level');
    scr.classList.add('is-playing');
    const text = Object.assign({ skip: t('shared.skip_game') }, COPY[lvl.copyKey] || {});
    // Finale on a device without a usable mic: hold is the only way, so use the line that does not start with "หรือ".
    const G = H() && H().games ? H().games[lvl.game] : null;
    if (lvl.finale && text.instruction_hold_only && G && G.micSupported && !G.micSupported()) text.instruction_hold = text.instruction_hold_only;
    // confetti:false — the finale's confetti is run by the app on #fx so it outlives the game element.
    const opts = { text, confetti: false, onComplete: (detail) => onLevelComplete(lvl, detail) };
    if (H() && H().games && H().games[lvl.game]) {
      try { game = H().mount(lvl.game, slot, opts); return; } catch (e) { console.error(e); slot.replaceChildren(); }
    }
    game = placeholderGame(slot, lvl, opts);
  }

  /** Stand-in until the real module arrives: one "finish" button + skip. Same API as HBD.MiniGame. */
  function placeholderGame(slot, lvl, opts) {
    const root = d.createElement('section');
    root.className = 'hbd-game hbd-game--placeholder';
    root.setAttribute('aria-label', opts.text.title || '');
    root.innerHTML = '<p class="hbd-game__instr"></p><div class="hbd-game__stage"><button type="button" class="ph-game"></button></div>' +
      '<div class="hbd-game__bar"><button type="button" class="hbd-btn hbd-btn--ghost hbd-game__skip"></button></div>';
    setText($('.hbd-game__instr', root), (opts.text.instruction || PH));
    setText($('.ph-game', root), '[placeholder] มินิเกม "' + lvl.game + '" — แตะเพื่อจบ');
    setText($('.hbd-game__skip', root), opts.text.skip);
    let done = false;
    const finish = (skipped) => { if (done) return; done = true; root.classList.add('is-done'); opts.onComplete({ game: lvl.game, skipped }); };
    $('.ph-game', root).addEventListener('click', () => finish(false));
    $('.hbd-game__skip', root).addEventListener('click', () => finish(true));
    slot.appendChild(root);
    return { destroy() { done = true; root.remove(); } };
  }

  function onLevelComplete(lvl, detail) {
    progress.mark(lvl.n);
    const scr = $('#screen-level');
    scr.classList.remove('is-playing');
    // Let a finished game fade, then remove it so the scene + card show.
    setTimeout(() => { if (game) { try { game.destroy(); } catch (e) { /* ignore */ } game = null; } }, reducedMotion() ? 0 : 600);
    const card = $('#msgcard');
    card.hidden = false;
    if (!reducedMotion()) card.classList.add('card-up');
    $('#msgcard-title').focus({ preventScroll: true });
    reveal(card);
    if (lvl.finale) {
      if (reducedMotion() || !(H() && H().confetti)) scr.classList.add('is-burst'); // static sun burst instead of confetti
      else H().confetti($('#fx'));
    }
  }

  /* ================= boot ================= */
  function loadGameModules() {
    const css = w.HBD_GAME_CSS || [];
    css.forEach((f) => { const l = d.createElement('link'); l.rel = 'stylesheet'; l.href = 'js/games/' + f; d.head.appendChild(l); });
    const files = w.HBD_GAME_FILES || [];
    return files.reduce((p, f) => p.then(() => new Promise((res) => {
      const s = d.createElement('script');
      s.src = 'js/games/' + f;
      s.onload = res;
      s.onerror = () => { console.warn('HBD: could not load ' + f); res(); };
      d.body.appendChild(s);
    })), Promise.resolve());
  }
  function loadManifest() {
    if (!H() || !H().assets) return Promise.resolve();
    if (w.HBD_MANIFEST) { H().assets.use(w.HBD_MANIFEST, CFG.assetsBase); return Promise.resolve(); }
    if (/^https?:$/.test(w.location.protocol)) return H().assets.load(CFG.manifestUrl, CFG.assetsBase);
    return Promise.resolve();
  }

  applyCopy(d);
  loadGameModules().then(loadManifest).then(() => {
    fillAssets(d);
    initMute();
    initGate();
    w.addEventListener('hashchange', route);
    route();
  });
})(window, document);
