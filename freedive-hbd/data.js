/**
 * Freedive to Your Wish (v4 — 2 screens) — Copy & Configuration (copy-v4.md)
 * Edit any text here without touching layout or logic.
 * {Name} is filled at render time with the name from Screen 1
 * (?name= prefill / localStorage; empty -> defaultName). Insert with textContent only.
 * "{Name}!" is kept on one line by NameEntry.fill (word joiner).
 */
(function (global) {
  'use strict';

  // ===== Letter sender — fill in later. Empty (or "[Sender name]") hides the line; =====
  // ===== the letter then ends with just "With love,".                              =====
  const SENDER_NAME = '';

  global.FREEDIVE_CONFIG = {
    defaultName: 'Boss',
    maxNameLength: 24,
    senderName: SENDER_NAME,

    ui: {
      soundOnLabel: 'Turn sound on',
      soundOffLabel: 'Turn sound off'
    },


    screen1: {
      title: "Who's diving today?",
      subtitle: 'Type a name, take a deep breath.',
      label: 'Birthday diver',
      placeholder: 'Boss', // Project Lead decision: Boss as the example; empty still -> Boss
      nextButton: 'Dive to the Cake',
      emptyHint: "No name? We'll dive in as {Default}.",
      maxHint: 'Up to 24 characters'
    },

    blow: {
      hintIdle: 'Make a wish, then hold to blow.',
      button: 'Hold to\nBlow',
      hintHolding: 'Keep blowing...',
      hintReleased: 'So close! Hold a little longer.'
    },

    celebrate: {
      line: 'Your wish is bubbling up!'
    },

    envelope: {
      to: 'To {Name}',
      tapLabel: 'Tap to Open'
    },

    letter: {
      heading: 'Happy Birthday, {Name}!',
      lines: [
        'Today, the whole ocean is celebrating you.',
        'May this year bring calm water, easy breaths, and big smiles.',
        'Dive deep into what you love, and come up glowing every time.',
        "Here's to your best year yet."
      ],
      signoff: 'With love,',
      sender: SENDER_NAME, // shown only when not empty and not "[Sender name]"
      screenshotHint: 'Screenshot this to keep the moment.'
    },

    buttons: {
      blowAgain: 'Blow Again',
      hideUi: 'Hide UI for Screenshot',
      showUi: 'Show UI',
      changeName: 'Change name'
    },

    page: {
      documentTitle: 'Happy Birthday, {Name}! · Freedive to Your Wish'
    },

    aria: {
      screen1: "Choose the birthday diver's name",
      nameInput: "Birthday diver's name",
      screen2: 'Birthday candle for {Name}',
      blowButton: 'Hold to blow out the candle',
      blowProgress: 'Blowing progress',
      candleOut: 'The candle is out. Happy Birthday, {Name}!',
      envelope: 'Open your birthday letter, {Name}',
      letter: 'Birthday letter for {Name}',
      changeName: 'Change the birthday name'
    },

    alt: {
      screen1Character: '3D birthday diver in freediving gear, smiling for {Name}',
      blowReady: '3D birthday diver facing you with a cake and one lit candle',
      blowActive: '3D birthday diver puffing their cheeks to blow out the candle',
      cake: '3D birthday cake with one candle',
      envelope: ''
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
