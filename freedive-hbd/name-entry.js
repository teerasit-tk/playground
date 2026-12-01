/**
 * name-entry.js — Name rules + inline name card on Screen 1 (v4)
 *
 * Rules: trim, max 24 characters, empty -> defaultName ("Boss"),
 * render with textContent only (never innerHTML), remember in localStorage.
 * v4: ?name= only PREFILLS the input (URL wins over the stored name); it never skips Screen 1.
 *
 * Usage (app.js):
 *   const card = NameEntry.initInline({ form, input, [emptyHint], [maxHint], copy,
 *     defaultName, maxLength, onSubmit(name) {...} });
 *   card.prefill(); card.focus();
 */
(function (global) {
  'use strict';

  /* ---------------- Settings ---------------- */
  const SETTINGS = {
    defaultName: 'Boss',
    maxLength: 24, // counted in characters (code points), so emoji/Thai are not cut mid-character
    storageKey: 'freedive-hbd.name',
    urlParam: 'name',
    tokenPattern: /\{Name\}|\[NAME\]/g,
    // Control, zero-width and bidi-override characters are removed from names
    stripPattern: new RegExp('[\\u0000-\\u001F\\u007F-\\u009F\\u200B-\\u200F\\u2028-\\u202E\\u2066-\\u2069\\uFEFF]', 'g')
  };

  /** Clean user input: drop control chars, collapse spaces, trim, cap length. Returns '' when empty. */
  function sanitizeName(raw) {
    const cleaned = String(raw == null ? '' : raw)
      .replace(SETTINGS.stripPattern, '')
      .replace(/\s+/g, ' ')
      .trim();
    return Array.from(cleaned).slice(0, SETTINGS.maxLength).join('').trim();
  }

  /**
   * Fill {Name} in a template. A word joiner (U+2060) ties the name to a "!" right
   * after it, so the "!" never wraps onto a line by itself.
   */
  function fill(template, name) {
    return String(template)
      .replace(/(\{Name\}|\[NAME\])!/g, '$1⁠!')
      .replace(SETTINGS.tokenPattern, () => name); // function replacer: "$&" in a name stays literal
  }

  /* ---------------- Storage & URL ---------------- */
  function loadStored() {
    try { return sanitizeName(global.localStorage.getItem(SETTINGS.storageKey)); } catch (_) { return ''; }
  }

  function store(name) {
    try {
      if (name) global.localStorage.setItem(SETTINGS.storageKey, name);
      else global.localStorage.removeItem(SETTINGS.storageKey);
    } catch (_) { /* private mode / storage off: ignore */ }
  }

  function fromUrl() {
    try { return sanitizeName(new URLSearchParams(global.location.search).get(SETTINGS.urlParam)); } catch (_) { return ''; }
  }

  /** Prefill value: ?name= wins over the stored name. */
  function initialValue() {
    return fromUrl() || loadStored();
  }

  /* ---------------- Inline card (Screen 1) ---------------- */
  function initInline(opts) {
    const { form, input, emptyHint, maxHint, copy, onSubmit } = opts;
    if (opts.defaultName) SETTINGS.defaultName = opts.defaultName;
    if (opts.maxLength) SETTINGS.maxLength = opts.maxLength;

    input.placeholder = copy.placeholder;
    input.setAttribute('maxlength', String(SETTINGS.maxLength));
    // Hints are optional (v4.1 Screen 1 shows none)
    if (emptyHint && copy.emptyHint) emptyHint.textContent = String(copy.emptyHint).replace('{Default}', SETTINGS.defaultName);
    if (maxHint && copy.maxHint) maxHint.textContent = copy.maxHint;

    function updateHints() {
      if (emptyHint) emptyHint.hidden = input.value.trim() !== '';
      if (maxHint) maxHint.hidden = Array.from(input.value).length < SETTINGS.maxLength;
    }

    input.addEventListener('input', updateHints);

    // A <form> makes Enter submit
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const clean = sanitizeName(input.value);
      input.value = clean;
      updateHints();
      store(clean);
      if (typeof onSubmit === 'function') onSubmit(clean || SETTINGS.defaultName, clean);
    });

    const api = {
      /** Fill the input from ?name= / storage (or a given value). */
      prefill(value) {
        input.value = value != null ? sanitizeName(value) : initialValue();
        updateHints();
      },
      focus() {
        try { input.focus({ preventScroll: true }); } catch (_) { input.focus(); }
      },
      get value() { return sanitizeName(input.value); }
    };
    api.prefill();
    return api;
  }

  global.NameEntry = {
    SETTINGS, sanitizeName, fill, loadStored, store, fromUrl, initialValue, initInline
  };
})(typeof window !== 'undefined' ? window : globalThis);
