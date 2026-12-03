# Project Handoff Log

## Current Phase
- Phase 1: GDD drafted on `claude/phase1-gdd` (docs only, no code). Waiting on PM review, then the scaffold on `main`.

## What exists
- `docs/GDD.md`: summary, pillars, core loop, feature index, milestones, direction, decisions D-001 to D-005.
- `docs/features/lamp-quarter-slice/design.md`: the 3 screens, hotspots, items, puzzle dependency graph, both mini-games, soft-lock proof.
- `docs/features/reach-and-stretch/design.md`: heights, reach test, click resolution order, numbers.
- `docs/features/inventory/design.md`: pickup, bar, drag, combine, use, numbers.
- Docs checker (`game-docs` skill, `check_docs.py docs`): 0 errors, 0 warnings on 2026-12-03.
- Verification gate: not applicable yet. Nothing gameplay or visual changed, so there are no unit tests or screenshots to report.

## Locked Contracts
- None yet. Proposed, pending PM (the PM owns `src/types/**`):
  - Room IDs: `lamp-stair`, `tinkers-yard`, `boiler-loft`.
  - Item IDs: `wire`, `magnet`, `magline`, `handwheel`, `oilcan`, `bulb`.
  - Flag IDs: `wire.taken`, `magnet.taken`, `oilcan.taken`, `grate.fished`, `keeper.oiled`, `manifold.wheelFitted`, `steam.on`, `circuit.closed`, `lamp.bulbFitted`.
  - Hotspot IDs: the 11 listed in the slice note's Hotspots table.
  - Height states: `short`, `normal`, `tall`.

## Required changes outside the Claude lane
- **PM, `package.json` and scaffold on `main`:** Vite + TypeScript + Phaser + Vitest + Playwright. npm `latest` on 2026-12-03: phaser 4.2.1, vite 8.4.1, vitest 5.1.2, @playwright/test 1.65.2, typescript 7.0.2. Scripts the lanes expect: `dev` (accepting `-- --port`), `build`, `test`, and a screenshot script for the verification gate. D-005 proposes Phaser 4; confirm or overrule.
- **PM, `src/types/**`:** the shared types for the IDs above, plus the room manifest shape (nav polygon, depth band, low zones, hotspots with grab point, stand-point and accepted heights).
- **PM, `AGENTS.md`:** no lane owns `assets/backgrounds/**`, `docs/**`, `index.html`, `vite.config.ts`, `tsconfig.json`, `playwright.config.ts` or `public/**`. Rule on these before parallel work starts.
- **Codex, `src/state/**` and `tests/**`:** the slice state machine from the slice note's Rules, the recipe graph, the reach test from reach-and-stretch rule 6 as a pure function, and a test that searches every reachable state and fails on a dead end (the design model found 108 states, 0 dead ends).

## Open Next Steps
1. PM reviews `docs/GDD.md`, answers the assumptions under its Open questions, and merges.
2. PM scaffolds on `main` and locks the contracts above.
3. Claude lane, after the scaffold: `src/rooms/` manifests for the three rooms, then `src/engine/` walk, reach and stretch on an inked greybox (milestone M1).
4. Art risk check early in M1: one finished prop and one finished background, to see whether the generated art reaches the hand-inked look.

## Notes
- The project brief pasted into the Phase 1 session was cut off partway through section 3 (after "`src/audio/` — Procedural foley"). Anything it said after that point is not reflected in the GDD.
- Installed skill sets found: the game-dev collection (including `phaser-core`, `puzzle`, `game-docs`, `level-design`, `shader-programming`, `audio-design`, `game-feel`), `chirp`, `loom`, `vex`, and `agent-sprite-forge`. No `game-studio` skill is installed.
