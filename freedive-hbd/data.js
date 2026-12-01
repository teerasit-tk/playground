/**
 * Freedive to Your Wish — Copy & Configuration
 * Edit the recipient name and the 4 sea creature wishes here
 * without touching layout or animation code.
 */
(function (global) {
  'use strict';

  const RECIPIENT_NAME = 'Boss';

  function withName(text) {
    return String(text).replace(/\[NAME\]/g, RECIPIENT_NAME);
  }

  global.FREEDIVE_CONFIG = {
    recipientName: RECIPIENT_NAME,
    formatText: withName,

    ui: {
      depthLabel: 'Depth',
      depthUnit: 'm',
      wishCounterTemplate: 'Wishes found {count}/4',
      soundOnLabel: 'Sound on',
      soundOffLabel: 'Sound off'
    },

    scenes: {
      scene1: {
        depthMeters: 0,
        title: 'Freedive to Your Wish',
        subtitle: withName('Happy Birthday, [NAME]!'),
        tagline: 'Take a deep breath, relax, and dive into the ocean together.',
        ctaButton: 'Start Diving'
      },
      scene2: {
        depthMeters: 8,
        mantaGreeting: withName('Welcome underwater, [NAME]!'),
        mantaGuide: 'Follow me down deep — your ocean friends have wishes waiting for you.',
        nextButton: 'Follow the Manta'
      },
      scene3: {
        depthMeters: 15,
        instruction: 'Tap each sea friend to read their birthday wish',
        nextButtonLocked: 'Dive Deeper ({count}/4)',
        nextButtonReady: 'Dive Deeper (All 4/4!)'
      },
      scene4: {
        depthMeters: 24,
        arriveTitle: 'Here it is... Your Deep-Sea Birthday Cake!',
        arriveSubtitle: 'Close your eyes, make a wish, and blow out the candle.',
        blowButton: 'Hold to Blow',
        blowHintIdle: 'Press and hold until the ring fills up',
        blowHintHolding: 'Keep blowing... almost out!',
        blowHintReleased: 'Oops, let go too soon! Try holding it again.',
        hbdHeadline: withName('Happy Birthday, [NAME]!'),
        hbdMessage: 'May every deep-sea wish you made today gently come true this year.',
        wishLabel: 'My Birthday Wish This Year',
        wishPlaceholder: 'Type a wish you want to come true...',
        screenshotHint: 'All done? Take a screenshot to keep this moment!',
        hideUiButton: 'Hide Buttons for Screenshot',
        showUiButton: 'Show Buttons',
        replayButton: 'Dive Again'
      }
    },

    creatures: [
      {
        id: 'jellyfish',
        name: 'Little Jellyfish',
        wish: withName(
          'May your year feel light and weightless — let the heavy stuff drift away and keep only peace of mind, [NAME].'
        )
      },
      {
        id: 'turtle',
        name: 'Sea Turtle',
        wish: 'No need to rush or race anyone. Travel at your own happy pace and always find gentle currents ahead.'
      },
      {
        id: 'clownfish',
        name: 'Clownfish',
        wish: 'Wishing you little moments every day that make you smile wide, surrounded by warm and kind people!'
      },
      {
        id: 'octopus',
        name: 'Baby Octopus',
        wish: 'Sending a big eight-arm hug! No matter how deep you dive, may you find joy and everything you are looking for.'
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
