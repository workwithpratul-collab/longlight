# Workflows

## First time
1. Open VS Code, then File > Open Folder > `F:\longlight\website`.
2. Terminal > New Terminal.
3. `npm install`
4. `npx playwright install chromium` (one time, for browser tests)
5. `npm run dev`, then open the address it shows.

## Build a phase
1. In Claude Code: `/phase 1`
2. Designer writes the spec. **You approve it before any code.**
3. Architect plans, developer builds, qa tests.
4. Look at it on your own phone: `npm run dev -- --host`, then open the "Network" address on the same Wi-Fi.
5. Say "commit this" when you're happy.

## Give feedback
Type `/feedback`, then talk as long as you like. Say "done" when finished. You get questions, then one plan.

## Test
| Command | Checks |
|---|---|
| `npm run lint` | Mistakes and unsafe patterns |
| `npm run types` | Wrong data passed around |
| `npm test` | Sun, homes and enquiry rules |
| `npm run test:browser` | Real taps on phone and desktop, plus accessibility |
| `npm run project` | Required files, pasted keys, media size, concept label |
| `npm run security` | Known holes in packages |
| `npm run check` | All of the above except the browser |

## Debug
1. Make it happen again and write the exact steps.
2. Find the cause before changing anything.
3. Write a test that fails because of it.
4. Fix it, see the test pass, run `npm run check`.
5. If two fixes failed, stop and explain what is known.

## Change the pictures or films
The model and its tools are in `render/model`. Read the README there first. A small preview takes seconds; the full set takes about 8 hours on an RTX 3050.

## Deploy
1. Commit, then push to `main`.
2. GitHub runs every check. If they pass, the site goes live in a few minutes.
3. Way back: `git revert <commit>`, then push.

## Turn the demo into a client project
1. Get in writing: RERA number, approved plans, prices, availability, pictures.
2. Replace `buildHomes()`, `SITE`, `PLOTS`, `src/domain/plots.js`, `src/domain/layouts.js` and the place in `sun.js`.
3. Set the WhatsApp number and `IS_DEMO = false`, and remove the `noindex` line.
4. Show the RERA number and authority website clearly, plus the QR code where the state requires it.
5. The developer checks and signs off every page.
