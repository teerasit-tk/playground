# HBD BOSS — static site

Plain HTML/CSS/JS, no build step. Opens straight from the folder (double-click `index.html`) or from any static host.
Status: all 7 screens work; all 30 images (including Boss, look B), fonts and the secret code are in. Three copy placeholders remain (see Known limitations).

## Folder

```
site/
  index.html            all screens (loading, gate, map, one shared level frame)
  css/style.css         tokens + components from style-guide.md
  js/config.js          ALL settings: reveal time, secret code, level list, map node positions
  js/app.js             router, gate/countdown, map, level frame, finale
  js/copy-data.js       GENERATED from ../copy.json  (do not edit here)
  js/assets-data.js     GENERATED from ../assets-manifest.json
  js/games/             COPIED from ../interactions/ (mini-games + hbd-games.css) + games-list.js
  assets/               web-ready images (WebP), all 30 files from assets-manifest.json
  fonts/                self-hosted .woff2: Mali 600/700, IBM Plex Sans Thai Looped 400/600, Thai + Latin subsets; OFL licenses in fonts/licenses/
  robots.txt, _headers  noindex via _headers (Netlify) + meta tag; robots.txt allows crawling so noindex can be read
  .nojekyll             GitHub Pages: serve files as-is
```

## Edit text, art, mini-games

Files are edited in the project folder, then copied in:

```sh
sh tools/sync-site.sh      # run from hbd-boss/ (needs Node)
```

- Text: edit `hbd-boss/copy.json`, then sync. Any text still containing `[...]` shows in grey italics so it is easy to spot.
- Mini-games: edit `hbd-boss/interactions/`, then sync. Each level mounts `HBD.games[level.game]` (sea, onsen, gym, arcade, candle). If a module is missing, a placeholder "tap to finish" game appears.
- Art: put WebP files in `site/assets/`, fill in `file`/`width`/`height` in `assets-manifest.json`, then sync. Backgrounds use the keys `bg0`, `bg_map`, `bg1`–`bg5`.
- Fonts: already in `site/fonts/` (from Google Fonts, SIL OFL 1.1) and declared at the top of `css/style.css`. No font requests go to Google at runtime.
- Secret code: `secretCode` in `js/config.js` (set by the user; case and leading/trailing spaces do not matter). Hint text: `screen0_gate.hint` in copy.json.
- Map node positions: `node: { x, y }` (in %) per level in `js/config.js`.

## Test

| URL | What you get |
| --- | --- |
| `index.html` | Real clock. Before 2 Dec 2026 00:00 (Bangkok time) the gate stays locked with a countdown. |
| `index.html?now=2026-12-01T23:59:50` | Pretend it is 10 s before the reveal: watch the countdown hit zero and the code field appear. |
| `index.html?now=2026-12-02T00:00` | Gate already open: type the code from `secretCode` in `js/config.js` (case and spaces around it do not matter). |
| `index.html?reset=1&now=2026-12-02T00:00` | Same, and clears saved progress and the unlocked state first. |
| `...#map`, `...#level/3` | Jump to a screen. Locked levels and a locked gate send you back. |

- `?now=` without a timezone means Bangkok time (+07:00). A full ISO value such as `2026-12-01T17:00:00Z` also works. The clock keeps running from that point. A yellow `TEST` badge on the gate shows that an override is active.
- `?now=` only moves the clock forward or back. It does not get past the code.
- Progress is saved in `localStorage` (`hbd-progress`, `hbd-unlocked`). To start fresh, use `?reset=1` or a private window.
- Levels unlock in order. Each mini-game can be skipped. A finished level gets a star on the map. Level 5 is the finale. After it, "เล่นอีกรอบ" (play again) resets the progress.
- Check widths 360, 390, 430, 768 and 1280 px. From 600 px wide the site shows a centered phone column.
- With reduced motion turned on, the confetti, bobbing, shake and pulse are off, and the finale shows a static sun burst instead.

## Deploy (not done yet — only after the user approves the host)

Deploy **only the `site/` folder**. Run `sh tools/sync-site.sh` first. Everything else in `hbd-boss/` stays local — in particular `art-src/` (raw Gemini PNGs, including the Boss sheet) must never be uploaded. Leave out any `.claude/` folder too. This README is inside `site/` and would be served as well; remove it from the uploaded copy if you prefer.

**Netlify (drag and drop)**
1. Sign in at app.netlify.com → *Add new site* → *Deploy manually*.
2. Drag the `site/` folder onto the page. You get a random `*.netlify.app` URL (keep it unguessable; do not rename it to anything personal).
3. `_headers` adds `X-Robots-Tag: noindex` automatically. To update, drag the folder again on the site's *Deploys* tab.

**GitHub Pages**
1. Create a repository. On a free plan Pages needs a public repo, so everything in `site/` becomes public: keep personal data out.
2. Put the *contents* of `site/` at the repo root (or in `/docs`) and push.
3. Repo *Settings → Pages* → Source: *Deploy from a branch* → `main` / root (or `/docs`). The URL is `https://<user>.github.io/<repo>/`.
4. GitHub Pages ignores `_headers`; the `<meta name="robots" content="noindex">` tag still applies.

`robots.txt` deliberately allows crawling: a crawler must be able to fetch the page to read its `noindex`. Blocking it with `Disallow: /` could let the bare URL show up in search results if the link is shared somewhere.

## Known limitations

- **The secret code is not security.** It is checked in the browser and is readable in `js/config.js`; anyone with the link can get past it (or read copy-data.js). Put nothing sensitive in the site.
- The reveal uses the visitor's device clock. A phone with a wrong clock opens early or late; `?now=` also bypasses the wait by design.
- No analytics, no external requests (fonts are self-hosted). `noindex` asks search engines not to list the page; it does not hide it.
- Three copy placeholders remain in copy.json and must be filled (or the optional line removed) before the link goes to Boss:
  - `screen0_gate.hint` = `[คำใบ้รหัสลับ]` (gate: code hint)
  - `screen6_finale.signature` = `จาก [ชื่อผู้ส่ง]` (finale card: sender name)
  - `screen6_finale.personal_line` = `[ข้อความส่วนตัวเพิ่มเติม — ไม่บังคับ]` (finale card: optional personal message)
- The secret code and all art (Boss look B, Bubble, props, backgrounds) are final.
- On short or landscape screens each screen scrolls vertically; the skip button sticks to the bottom edge while a mini-game is taller than the screen.
- localStorage can be unavailable (some private modes); progress then lasts only until the tab is closed.
