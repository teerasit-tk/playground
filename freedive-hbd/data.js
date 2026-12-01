/**
 * Freedive to Your Wish (Minimal v3) — Copy & Configuration
 * Edit RECIPIENT_NAME or any text here without touching layout or logic.
 */
(function (global) {
  'use strict';

  const RECIPIENT_NAME = 'Boss';

  function withName(text) {
    return String(text).replace(/\[NAME\]/g, RECIPIENT_NAME);
  }

  global.FREEDIVE_CONFIG = {
    recipientName: RECIPIENT_NAME,

    ui: {
      soundOnLabel: 'Turn sound on',
      soundOffLabel: 'Turn sound off'
    },

    greeting: {
      title: withName('Happy Birthday, [NAME]!'),
      subtitle: 'Wishing you calm waters, deep breaths, and a year full of warm moments.'
    },

    blow: {
      button: 'Hold to\nBlow',
      hintIdle: 'Press and hold until the ring fills up',
      hintHolding: 'Keep blowing... almost there!',
      hintReleased: 'Almost! Hold a little longer to blow it out'
    },

    wish: {
      headline: withName('Happy Birthday, [NAME]!'),
      subtitle: 'May every quiet wish you make today surface into something wonderful.',
      label: 'Your Wish',
      placeholder: 'Make a birthday wish...',
      screenshotHint: 'Capture a screenshot to keep this moment!',
      hideUiButton: 'Hide UI for Screenshot',
      showUiButton: 'Show UI',
      replayButton: 'Blow Again'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
