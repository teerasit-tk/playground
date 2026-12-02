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
      title: 'Name your character',
      inputLabel: 'Birthday diver', // aria-label only (no visible label, v4.1)
      placeholder: 'Boss',          // empty input still -> Boss
      nextButton: 'Dive to the Cake'
    },

    // Shown on a black screen after the name is set (Screen 1 -> candle)
    intro: {
      dimText: 'ขออนุญาตปิดไฟนะครับ'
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

    // Letter text from card-draft.md: English block first, Thai block after it
    letter: {
      heading: 'Happy Birthday, {Name}!',
      lines: [
        'Wishing you a calm, happy year.',
        'May all your plans go smoothly.',
        'Thank you for being you. Enjoy your day!'
      ],
      signoff: 'With love,',
      sender: SENDER_NAME, // shown only when not empty and not "[Sender name]"
      screenshotHint: 'Screenshot this to keep the moment.',
      th: {
        heading: 'สุขสันต์วันเกิดนะ {Name}!',
        lines: [
          'ขอให้ปีนี้เป็นปีที่สบายใจ มีความสุข',
          'ทำอะไรก็ราบรื่นทุกอย่าง',
          'ขอบคุณที่เป็นตัวของตัวเองนะ ขอให้วันนี้เป็นวันที่ดีนะ'
        ],
        signoff: 'ด้วยรักและคิดถึง,'
      }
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
