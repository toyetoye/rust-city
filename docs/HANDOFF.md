# Project Handoff Log

## Current Phase
- Phase 1: GDD approved by the PM with rulings, all applied on `claude/phase1-gdd` (docs and `AGENTS.md` only, no game code). Next: Codex's Phase 1 audit, then the scaffold on `main`.

## What exists
- `docs/GDD.md` v0.2: summary, pillars, core loop, feature index, milestones, direction, decisions D-001 to D-010.
- `docs/features/lamp-quarter-slice/design.md`: the 3 screens, hotspots, items, puzzle dependency graph, both mini-games, Flit breadcrumb, soft-lock proof.
- `docs/features/reach-and-stretch/design.md`: heights, held poses, reach test, click resolution order, double-click exit, numbers.
- `docs/features/inventory/design.md`: pickup, bar, drag, combine, use, numbers.
- `docs/features/debug-editor/design.md`: the `?debug=1` room geometry editor, part of M1.
- `AGENTS.md`: Phaser 4.2.1 rule and the PM's ownership update.
- Docs checker (`game-docs` skill, `check_docs.py docs`): 0 errors, 0 warnings on 2026-12-03.
- Verification gate: not applicable yet. Nothing gameplay or visual changed, so there are no unit tests or screenshots to report.

## Asset pipeline check (2026-12-03)
Run with `agent-sprite-forge` 0.6.0's `forge_doctor.py --host-tools none` from the project root, plus a look at the environment. Read-only: no generation call was made and no key value was read or printed.

| Need | Route | State |
|---|---|---|
| Images and reference edits (Tock's master still, fixes) | Codex CLI 0.170.0 `image_gen`, first in order | Installed. Sign-in and tool exposure not verified; verifying costs one quota call |
| | Antigravity CLI `agy` 1.5.22, second | Installed. Same: not verified |
| | Grok CLI | Not installed |
| | API keys: `OPENAI_API_KEY`, `GOOGLE_API_KEY`/`GEMINI_API_KEY`, `XAI_API_KEY`, `ARK_API_KEY`, `FAL_KEY` | None set in the environment; no user config file at `%APPDATA%\agent-sprite-forge\config.json`; no `.env` in the repo |
| **Image-to-video (character animation)** | xAI, BytePlus or fal.ai key, or the Grok CLI | **No route.** The forge makes each character animation from one video clip of the master still, so `idle`, `walk`, `stretch_up`, `crouch_down`, `reach_grab`, `shrug` and `celebrate` cannot be generated yet |
| Clip processing (keying, slicing, looping) | ffmpeg 8.1 | Ready |
| Python tools | Python 3.13.7 with numpy, Pillow, scipy | Ready. `resvg-py` is missing, needed only for code-drawn SVG art |
| Paper and rust overlays | `loom` CLI | Runs (Node 24.13; needs 22.18 or newer) |
| Foley and ambience | `chirp` CLI, `--ogg` through ffmpeg | Runs |

- To unblock the animations, the PM sets one of `XAI_API_KEY`, `ARK_API_KEY` or `FAL_KEY` (environment or the forge's user config file, never in the repo), or installs and signs in to the Grok CLI. A configured API key is treated by the forge as consent to spend on it.
- Doctor warnings: a second `python.exe` (the WindowsApps alias) is on PATH, so run the forge with `C:\Python313\python.exe`; Python's default file encoding is cp1252, so set `PYTHONUTF8=1`.
- The Claude session has no image tool of its own; images would go through the Codex or Antigravity CLI on the PM's sign-in and subscription quota.
- Tock's sprites land in `assets/sprites/**`, which is Codex's lane.
- The forge writes a spend ledger and route proofs to `<project>/.forge/`. The PM decides whether that folder is committed or added to `.gitignore`.

## Locked Contracts
- Locked by PM ruling: Phaser 4.2.1; mouse-only desktop; 1920×1080 design resolution; asset pipeline (D-006); lane ownership as written in `AGENTS.md`.
- Proposed, pending the PM (the PM owns `src/types/**`):
  - Room IDs: `lamp-stair`, `tinkers-yard`, `boiler-loft`.
  - Item IDs: `wire`, `magnet`, `magline`, `handwheel`, `oilcan`, `bulb`.
  - Flag IDs: `wire.taken`, `magnet.taken`, `oilcan.taken`, `grate.fished`, `keeper.oiled`, `manifold.wheelFitted`, `steam.on`, `circuit.closed`, `lamp.bulbFitted`.
  - Hotspot IDs: the 11 listed in the slice note's Hotspots table.
  - Height states: `short`, `normal`, `tall`.
  - Animation keys for Tock: `idle`, `walk`, `stretch_up`, `crouch_down`, `reach_grab`, `shrug`, `celebrate`.

## Required changes outside the Claude lane
- **PM, `package.json` and scaffold on `main`:** Vite + TypeScript + Phaser 4.2.1 + Vitest + Playwright. npm `latest` on 2026-12-03: vite 8.4.1, vitest 5.1.2, @playwright/test 1.65.2, typescript 7.0.2. Scripts the lanes expect: `dev` (accepting `-- --port`), `build`, `test`, and a screenshot script for the verification gate.
- **PM, `src/types/**`:** the shared types for the IDs above, plus the room manifest shape (nav polygon, depth band, low zones, hotspots with grab point, stand-point and accepted heights).
- **Codex, `src/state/**` and `tests/**`:**
  - the slice state machine from the slice note's Rules, and the recipe graph;
  - the reach test (reach-and-stretch rule 6) as a pure function, shared by the game and the debug editor;
  - a manifest check that no stand-point lies inside a low zone (reach-and-stretch rule 4);
  - a pure function for where Flit perches in a room (slice rule 9) and one for the Tier 1 hint (slice rule 10 for the grate);
  - a test that searches every reachable state and fails on a dead end (the design model found 108 states, 0 dead ends).

## Open Next Steps
1. Codex runs its Phase 1 audit of the docs on this branch.
2. PM merges, scaffolds on `main`, locks the proposed contracts, and chooses an image-to-video route.
3. Claude lane, after the scaffold: `src/rooms/` manifests for the three rooms, then `src/engine/` walk, reach and stretch on an inked greybox, with the `?debug=1` editor (milestone M1).
4. Art risk check early in M1: one finished prop and one finished background, to see whether the generated art reaches the hand-inked look.

## Notes
- Installed skill sets: the game-dev collection (including `phaser-core`, `puzzle`, `game-docs`, `level-design`, `shader-programming`, `audio-design`, `game-feel`), `chirp`, `loom`, `vex`, and `agent-sprite-forge` 0.6.0. No `game-studio` skill is installed.
- `gh` is not installed on this machine, so pull requests cannot be opened from the command line here.
