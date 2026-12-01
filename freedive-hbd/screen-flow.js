/**
 * screen-flow.js — v4 two-screen state machine (brief.md "Scope (v4 — 2 Screens)")
 * DRAFT, NOT WIRED YET: index.html does not load it until the Project Lead's go.
 *
 * Screen 1:  'name'                       (standing character + inline name card + Next)
 * Screen 2:  'dark' -> 'blowing' -> 'lightsOn' -> 'envelope' -> 'letter'
 *            'blowing' -> 'dark'           (early release)
 *            'letter' | 'envelope' -> 'dark'  (Blow Again: candle lit again)
 *            any Screen 2 phase -> 'name'  (Change name / browser Back)
 *
 * One page, no reloads. The root element gets data-screen="1|2" and data-phase="<phase>"
 * so CSS can style each phase. Browser Back from Screen 2 returns to Screen 1
 * (one history entry for Screen 2; phases inside it add no entries).
 *
 * Usage:
 *   const flow = ScreenFlow.create({ root: document.getElementById('app-stage'),
 *     onEnter(phase, prev) { ... } });
 *   flow.go('dark');  flow.phase;  flow.screen;
 */
(function (global) {
  'use strict';

  /* ---------------- Settings ---------------- */
  const SETTINGS = {
    initial: 'name',
    useHistory: true,          // Back button: Screen 2 -> Screen 1
    historyKey: 'freediveScreen'
  };

  const SCREEN_OF = { name: 1, dark: 2, blowing: 2, lightsOn: 2, envelope: 2, letter: 2 };

  const ALLOWED = {
    name: ['dark'],
    dark: ['blowing', 'name'],
    blowing: ['dark', 'lightsOn', 'name'],
    lightsOn: ['envelope', 'name'],
    envelope: ['letter', 'dark', 'name'],
    letter: ['dark', 'name']
  };

  function create(opts) {
    const root = opts.root;
    const onEnter = typeof opts.onEnter === 'function' ? opts.onEnter : () => {};
    const cfg = Object.assign({}, SETTINGS, opts.settings || {});
    const hist = cfg.useHistory && global.history && global.history.pushState ? global.history : null;

    let phase = null;
    let pushed = false; // true while Screen 2 has its own history entry

    function render() {
      root.setAttribute('data-screen', String(SCREEN_OF[phase]));
      root.setAttribute('data-phase', phase);
    }

    function enter(next, fromHistory) {
      const prev = phase;
      const prevScreen = prev ? SCREEN_OF[prev] : null;
      phase = next;
      render();

      if (hist && !fromHistory) {
        if (prevScreen === 1 && SCREEN_OF[next] === 2) {
          hist.pushState({ [cfg.historyKey]: 2 }, '');
          pushed = true;
        }
      }
      onEnter(next, prev);
    }

    /** Move to a phase. Returns false (and does nothing) for a move the flow does not allow. */
    function go(next) {
      if (!(next in SCREEN_OF)) throw new Error('Unknown phase: ' + next);
      if (next === phase) return true;
      if (phase && ALLOWED[phase].indexOf(next) === -1) return false;

      // Leaving Screen 2 for Screen 1: pop our history entry so Back/Forward stay sensible
      if (next === 'name' && hist && pushed) {
        pushed = false;
        hist.back(); // popstate handler below enters 'name'
        return true;
      }
      enter(next, false);
      return true;
    }

    if (hist) {
      // Screen 1 is the base entry
      hist.replaceState({ [cfg.historyKey]: 1 }, '');
      global.addEventListener('popstate', (e) => {
        const target = e.state && e.state[cfg.historyKey];
        if (target === 2 && SCREEN_OF[phase] === 1) {
          // Forward after Back: re-enter Screen 2 from the start (candle lit)
          pushed = true;
          enter('dark', true);
        } else if (target !== 2 && SCREEN_OF[phase] === 2) {
          pushed = false;
          enter('name', true);
        }
      });
    }

    enter(cfg.initial, true);

    return {
      go,
      can: (next) => !!phase && ALLOWED[phase].indexOf(next) !== -1,
      get phase() { return phase; },
      get screen() { return SCREEN_OF[phase]; }
    };
  }

  global.ScreenFlow = { create, SETTINGS, ALLOWED, SCREEN_OF };
})(typeof window !== 'undefined' ? window : globalThis);
