# Skills and tools audit

Rule: **one skill leads each job.** Several design skills at once give mixed instructions and an average result.

## Who leads what
| Job | Lead | Support, only if needed |
|---|---|---|
| Direction and look | Taste Skill | awesome-design-md for examples |
| Layout and words | landing-page-design | none |
| Scroll film and handover | scroll-craft | GSAP skills for correct code |
| Critique and polish | Impeccable | none |
| Final interface check | web-design-guidelines | none |
| Keeping code small | Ponytail | none |
| Shorter terminal output | RTK | none |

`docs/DESIGN.md` beats every skill. If a skill suggests a different palette or font, ignore it.

## What was confirmed
| Item | Status |
|---|---|
| web-design-guidelines, ui-ux-pro-max, design-system, ui-styling, design, brand, banner-design, slides, agent-reach | Folder names seen on your PC in `.agents\skills`. Contents not read. |
| Impeccable, claude-mem | Their folders exist on your PC. Whether they're switched on wasn't checked. |
| scroll-craft, genjutsu, Taste Skill, GSAP skills, landing-page-design, awesome-design-md | You said they're installed. Claude's own folder can't be viewed from outside, so check below. |
| Ponytail | From the video. Real, MIT licence. Not known to be installed. |
| RTK | From the video. Real, works natively on Windows. Not known to be installed. |

Leave out for this project: ui-ux-pro-max, design-system, ui-styling, brand and genjutsu (they overlap with the leads), slides and banner-design (not needed).

## Check yours
In Claude Code, type `/plugin` and look at Installed, then ask: "List every skill you can use, and mark any in docs/SKILLS-AUDIT.md that is missing."

## Optional installs
Ponytail, as two separate messages in Claude Code:
```
/plugin marketplace add DietrichGebert/ponytail
/plugin install ponytail@ponytail
```
RTK, in the VS Code terminal:
```
winget install rtk-ai.rtk
rtk init -g --agent claude
rtk gain
```
Restart Claude Code afterwards. The second command adds a hook to your global Claude settings, so it affects every project. Another tool is also called rtk; if `rtk gain` fails, you have the wrong one.

## Connected tools (MCP)
None required. Playwright already covers browser testing here. Add one only when a phase needs it.
