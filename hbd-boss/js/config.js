/* HBD BOSS — site settings. Change values here, not in app.js. */
window.HBD_CONFIG = {
  // Reveal instant: temporarily set to past so countdown is skipped for testing.
  // Original launch time: '2026-12-02T00:00:00+07:00' (restore before final deploy).
  revealAt: '2026-12-01T00:00:00+07:00',

  // Timezone used to read a ?now= value that has no offset (e.g. ?now=2026-12-02T00:00).
  testTimezoneOffset: '+07:00',

  // Secret code for the gift. CLIENT-SIDE ONLY — this is not security (see README).
  // Set by the user 30 Nov (brief.md §8). Compared case-insensitively, spaces trimmed (t, T, ' T ' all pass).
  secretCode: 'T',

  // localStorage keys
  storage: {
    unlocked: 'hbd-unlocked',   // '1' after the right code
    progress: 'hbd-progress'    // JSON array of finished level numbers, e.g. [1,2]
  },

  // Optional: assets manifest from the Interaction & Media Producer (task 5).
  // On file:// the fetch fails quietly and vector placeholders stay.
  // To work offline too, a sync can write js/assets-data.js with window.HBD_MANIFEST = {...}.
  manifestUrl: 'assets/assets-manifest.json',
  assetsBase: 'assets/',

  // Levels in play order. Level 5 is the finale (cake), matching copy.json screen1_map.levels.
  //  copyKey: section in copy.json
  //  game:    id registered by an interactions module (HBD.games[id]); if missing, a placeholder game is used
  //  accent:  style-guide level accent; bg: scene-fallback color
  //  cast:    placeholder keys shown in the scene before/after the mini-game
  //  icon:    prop shown in the map node
  //  node:    map node position in % of the map box (move to fit the final map art)
  levels: [
    { n: 1, id: 'sea',    copyKey: 'screen2_sea',    game: 'sea',    accent: '#7FD6E0', bg: '#2EC4D6', bgKey: 'bg1', cast: ['boss_freediving', 'bubble_snorkel'], icon: 'bubbles',    node: { x: 28, y: 88 } },
    { n: 2, id: 'onsen',  copyKey: 'screen3_onsen',  game: 'onsen',  accent: '#FFB4A8', bg: '#F4A07A', bgKey: 'bg2', cast: ['boss_onsen', 'bubble_towel'],       icon: 'steam',      node: { x: 70, y: 70 } },
    { n: 3, id: 'park',   copyKey: 'screen4_park',   game: 'gym',    accent: '#9ED9A0', bg: '#8ED081', bgKey: 'bg3', cast: ['boss_dumbbell', 'bubble_running'],  icon: 'dumbbell',   node: { x: 30, y: 51 } },
    { n: 4, id: 'games',  copyKey: 'screen5_games',  game: 'arcade', accent: '#7B4FD6', bg: '#3B1E6E', bgKey: 'bg4', cast: ['boss_standing', 'bubble_sitting'],  icon: 'controller', node: { x: 70, y: 32 } },
    { n: 5, id: 'finale', copyKey: 'screen6_finale', game: 'candle', accent: '#FFC93C', bg: '#FFE3B3', bgKey: 'bg5', cast: ['boss_party', 'bubble_party'],      icon: 'cake',       node: { x: 36, y: 11 }, finale: true }
  ]
};
