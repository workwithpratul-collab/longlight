# Rules for everyone working on Longlight

Longlight is a concept website for a fictional township. It sells one idea to property developers: **buyers choose a home by its sunlight, and the sales team receives the exact home they want.** Every change should make that clearer, faster or more beautiful.

## Working with Pratul

- Speak English. Go one step at a time and explain new terms in a sentence.
- Everything happens in VS Code: its terminal, Claude Code and Git.
- Feedback rounds: listen until he says he's done, ask questions, then make one combined plan and do it in one go. Use `/feedback`.
- Commit when he asks. Push or publish only when he says so for that push.
- Say what you didn't test. Never report a check you didn't run.

## Code

- Plain HTML, CSS and JavaScript modules, built with Vite. No framework.
- Types live in JSDoc comments and are checked by `npm run types`.
- One job per module (SOLID, sized for this project):
  - `src/domain/` is facts and rules: sun, homes, enquiry. No page access, always unit tested.
  - `src/scene/` draws. It receives data and never changes it.
  - `src/main.js` connects the page to both.
- A real client's homes replace `buildHomes()` only. If a change breaks that, redesign the change.
- Use what the browser and existing code already do before adding a package. A new package needs a line in `DECISIONS.md`.
- Comments explain why, never what.

## Quality bar

- **Accessibility:** WCAG 2.2 AA. Everything on the tower also works from the floor buttons, the list and the keyboard. Touch targets 44px. Content is complete with reduced motion on.
- **Speed on a mid-range Android on 4G:** main content visible under 2.5s. The opening film stays under 12 MB, and loads over a still picture. Other films load only when someone reaches for them.
- **Smoothness:** 60fps desktop, 30fps or better on phones. Drawing stops when the scene is off screen.
- **Security (OWASP basics that apply to a static site):** page data goes in with `textContent`, never `innerHTML`. No keys in the repository. Links leaving the site use `rel="noopener"`. When a backend is added, validate every field on the server and limit how often a form can be sent.
- **Done means** `npm run check` and `npm run test:browser` both pass, and someone looked at it at phone and desktop size.

## Truth

- The concept label stays while `IS_DEMO` is true. Prices, homes and availability are samples.
- Sun times state their date and that they ignore nearby buildings.
- No invented testimonials, awards, client names or RERA numbers.
- Renders are not promises. On a real project they carry "Artist's impression", and the developer approves every size, price and picture in writing.

## Agents

| Agent | Owns | Hands over |
|---|---|---|
| `designer` | Look, words, motion, storyboard | A spec in `docs/` with phone and desktop layouts |
| `architect` | Structure, data shapes, budgets | A plan with files, risks and tests |
| `developer` | `src/` and unit tests | Working code with checks passing |
| `qa` | `tests/`, finding faults | A ranked list of problems, with steps to repeat them |
| `deployment` | Build, GitHub, release | A release report and the way back |

1. Work moves in that order. Small fixes go straight to `developer`, then `qa`.
2. One agent edits a file at a time. `qa` never fixes what it finds in `src/`.
3. A handover names the files, what was decided, and what is still open.
4. If two agents disagree, Pratul decides, and the answer goes in `DECISIONS.md`.
5. Use one agent at a time by default. Each one starts fresh and uses up plan usage.
