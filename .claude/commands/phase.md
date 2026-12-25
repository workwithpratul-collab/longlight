---
description: Build one phase from docs/PHASES.md, with approval before code
argument-hint: [phase number]
---

Build phase $ARGUMENTS from `docs/PHASES.md`.

1. Read the phase, `docs/CONCEPT.md`, `docs/DESIGN.md` and `DECISIONS.md`. Say in three sentences what will be built.
2. Use the `designer` agent to write the spec. Show Pratul a short summary and **wait for his approval**.
3. Use `architect` for the plan, then `developer` to build it.
4. Use `qa`. Send real problems back to `developer` until none that matter are left.
5. Tick finished items in `docs/PHASES.md` and add a line under Iterations in `DECISIONS.md`.
6. Tell Pratul what to look at, what was tested, and what wasn't. Don't commit or push unless he asks.
