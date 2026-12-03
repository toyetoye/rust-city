# Project Handoff Log

## Current Phase
- Phase 2 ready. The PM signed off the Phase 1 audit on 2026-12-03 and authorised the scaffold, which is on `main` with a green baseline. `main` is ready for the parallel Phase 2 worktrees (`scripts/spawn-lanes.ps1`).

## PM sign-off (2026-12-03)
- The audit's three review proposals are accepted: the reference contact board, the Tier 1 hint priorities, and save V1 (`SaveGameV1`, including resuming an open panel and persisting completion of the ending).
- `src/types/game.ts` is locked. It is the audit's contract draft, copied verbatim. Changes go through the PM.
- `.forge/` is ignored: the sprite forge's spend ledger and local route proofs stay untracked.

## What exists
- `docs/GDD.md` v0.2: summary, pillars, core loop, feature index, milestones, direction, decisions D-001 to D-010.
- `docs/features/lamp-quarter-slice/design.md`: the 3 screens, hotspots, items, puzzle dependency graph, both mini-games, Flit breadcrumb, soft-lock proof.
- `docs/features/reach-and-stretch/design.md`: heights, held poses, reach test, click resolution order, double-click exit, numbers.
- `docs/features/inventory/design.md`: pickup, bar, drag, combine, use, numbers.
- `docs/features/debug-editor/design.md`: the `?debug=1` room geometry editor, part of M1.
- `AGENTS.md`: Phaser 4.2.1 rule and the PM's ownership update.
- Docs checker (`game-docs` skill, `check_docs.py docs`): 0 errors, 0 warnings on 2026-12-03.
- Scaffold on `main`: `package.json`, `package-lock.json`, `tsconfig.json` (strict), `vite.config.ts`, `playwright.config.ts`, `index.html`, `src/main.ts`, `src/types/game.ts`, `tests/smoke.test.ts`, `qa/scaffold.spec.ts`.
- Verification gate: the commands in the scaffold section below are the gate. No gameplay or room art exists yet, so the only screenshot so far is the empty canvas.

## Phase 1 audit (2026-12-03)

| Check | Result |
|---|---|
| Progression | Searched all nine flags with the six items, both branches, all three rooms, and four directed exits. The 108 inventory-set states, 168 ordered-slot states, and 924 ordered-slot states with valve turns could all reach the ending in R1. Peak inventory was three. The [slice note](features/lamp-quarter-slice/design.md) covers all 11 hotspot IDs, including the traversal-only leak. Clue looks and invalid actions do not mutate progression. |
| Mini-games | The valve target `(1, 2, 2)` is unique among 64 arrangements. The proposed contact board has a six-click minimum. Either panel can recover from any unsolved arrangement. The updated rules save panel progress, rearm a saved valve target on reopen or reload, and latch solve flags with the final arrangement. |
| Cancellation and exits | A drag or replacement world click clears the old walk and action. Items are committed only on valid use. A paired exit click uses the post-retraction travel height and cannot trigger a second transition. Normal height stops outside `r3.leak`. Short can cross in either direction and can be restored there on reload. |
| Height and spawns | Fresh game starts normal. Directed arrivals preserve short or normal after tall retracts. Concrete spawn coordinates do not exist at this commit. All five spawn/arrival points must be on nav and outside low zones. R3's arrival, return exit and shelf must be on the near side, with the manifold reachable only after crossing the leak. |

The reference contact board, the Tier 1 hint priorities beyond the PM's grate ruling, and save V1 details (resume the open panel, persist completion of the ending) were review proposals; the PM accepted all three on 2026-12-03. Validate the authored geometry and repeat the soft-lock check against the real state module during M1.

## Asset pipeline check (2026-12-03)
The initial inventory used `agent-sprite-forge` 0.6.0. The Phase 1 audit ran `codex login status`, `codex features list`, the forge's `forge_doctor.py --host-tools image_gen --probe-auth`, and `route_media.py resolve --kind image --route codex-cli`. No image was generated and no key values were read.

| Need | Route | State |
|---|---|---|
| Images and reference edits (Tock's master still, fixes) | Codex CLI 0.170.0 `image_gen` | Signed in with ChatGPT, `image_generation` enabled, Forge resolves `local:codex-cli`. Actual CLI tool exposure and file output remain to be proven on the planned M1 still. |
| | Antigravity CLI `agy` 1.5.22, second | Installed. Same: not verified |
| | Grok CLI | Not installed |
| | API keys: `OPENAI_API_KEY`, `GOOGLE_API_KEY`/`GEMINI_API_KEY`, `XAI_API_KEY`, `ARK_API_KEY`, `FAL_KEY` | None set in the environment; no user config file at `%APPDATA%\agent-sprite-forge\config.json`; no `.env` in the repo |
| Image-to-video (character animation option) | xAI, BytePlus or fal.ai key, or the Grok CLI | No configured route. |
| Clip processing (keying, slicing, looping) | ffmpeg 8.1 | Ready |
| Python tools | Python 3.13.7 with numpy, Pillow, scipy | Ready. `resvg-py` is missing, needed only for code-drawn SVG art |
| Paper and rust overlays | `loom` CLI | Runs (Node 24.13; needs 22.18 or newer) |
| Foley and ambience | `chirp` CLI, `--ogg` through ffmpeg | Runs |

- M1 uses the Codex CLI for Tock's master still and style spike in `assets/sprites/**`. After reviewing the still, choose the M3 animation path between a `vex` modular rig and an image-to-video route with a configured key. The GDD's D-006 and animation risk wording are PM-owned follow-ups if that choice changes the documented pipeline.
- Run forge Python with `C:\Python313\python.exe` and `$env:PYTHONUTF8 = '1'` as specified in `AGENTS.md`.
- The forge writes a spend ledger and route proofs to `<project>/.forge/`, which is in `.gitignore` by PM ruling.

## Scaffold baseline (2026-12-03)

Installed: phaser 4.2.1, vite 8.4.1, vitest 5.1.2, @playwright/test 1.65.2, typescript 7.0.2, @types/node 24.19.4. `npm install` reported no peer-dependency problems and 0 vulnerabilities.

| Command | Result on `main` |
|---|---|
| `npm run typecheck` | passes; covers `src`, `tests`, `qa` and both config files |
| `npm run build` | passes; one 1.37 MB bundle (357 kB gzipped), nearly all of it Phaser |
| `npm test` | 1 file, 1 test passed (`tests/smoke.test.ts`) |
| `npm run qa:visual` | 1 passed, on port 5173 and again with `QA_PORT=5174` |

- `npm run dev` serves on 5173 with `strictPort`, so a taken port is an error instead of a silent move onto the other lane's port. Codex's lane runs `npm run dev -- --port 5174`.
- `npm run qa:visual` uses the dev server already running on the port, or starts one for the run. `QA_PORT` picks the port (default 5173). It checks: no page or console errors; a WebGL renderer with a 1920×1080 config and the `boot` scene running; the canvas exactly fills a 1280×720 viewport; the centre pixel read back from the renderer is `#242220`; at 1000×800 the canvas keeps 16:9, fits the width and is centred. Screenshots go to `qa-output/`, which is ignored.
- Screenshots inspected 2026-12-03: both are a uniform soot-charcoal frame, as expected for a scaffold that draws nothing. Because the page background is the same colour, the images alone do not show the letterbox; the bounding-box assertions do.
- `src/main.ts` holds only the game config and a placeholder `boot` scene, and exposes the game as `window.game` for the visual check. It uses Phaser 4 APIs only.
- Vitest only collects `tests/**/*.test.ts`; Playwright only collects `qa/**/*.spec.ts`.

## Contract: `src/types/game.ts`

The locked types live in `src/types/game.ts`. The `export type` function signatures describe implementations supplied by the owning lane.

### Contract semantics

- Coordinates are design pixels at 1920×1080, with Y increasing downward. Depth scale interpolates from 1.0 at `frontY` to 0.72 at `backY` and clamps outside the band. The reach result uses the [reach note](features/reach-and-stretch/design.md) and `block: null` means reachable. The nav boundary is walkable and low-zone boundaries are part of the low zone. A blocked plan's final point is strictly outside the zone.
- A destination's `arrivals` is keyed by the exit ID used in the source room. Lamp Stair has `r2.west`, Yard has `r1.east` and `r3.west`, and Loft has `r2.east`. The fresh spawn is `start.feet`. Validate all five against the nav and low-zone rules, verify the hotspot-to-room and exit-to-room mapping, and verify an accepted pose reaches each hotspot at its stand-point. R3 needs a short round trip across the leak and no normal bypass. `r3.leak` lives only in `lowZones`; the four exits live only in `exits`.
- The reducer stores the last legal feet position. The engine owns swept movement, input, animation and gesture lifetimes. `set-pose` stays in the current room. `take-exit` checks its source and applies the destination pose in one update. Walk mode commits at the exit stand-point, skip mode requires a full legal route. Interact and use recheck the current room and reach before changing state. `interact` opens an eligible unsolved panel. `GetAcceptedItem` reports the single candidate at that stage of the puzzle, independent of reach.
- Save after coherent state changes. The inventory array stores compact slots in order. Pickups and trade rewards append, a recipe replaces the earlier input slot, and uses compact. Flags start false. The valve starts at `(0, 0, 0)` and contacts start at the layout rotations. A latch is represented by its solved flag, and the overlay field is cleared in the same update. Board indices are zero-based in TypeScript. A contact trace starts at the source and walks matching ports.
- `ReadSave` takes parsed JSON and validates the state against the manifest. Check the pose, panel eligibility, latch flags and rotations, and inventory consistency with completed steps, including that all earned unspent items are present and unique. A valid active panel resumes. A drag, pending walk, exit pair and valve settle timer are session-only. The engine dispatches `valve-settled` only after the current open alignment lasts 600 ms and owns the cancellation of its timer. The reducer rechecks the active panel and alignment. Saved target alignments rearm on reload. A rejected save can start a new game.
- Lamp completion is derived from `circuit.closed` and `lamp.bulbFitted`. `ShouldPlayEnding` also requires R1, a closed overlay and `endingSeen` false. Set `endingSeen` after the ending finishes so an interrupted ending can replay on reload. It is a presentation marker outside the nine puzzle flags.
- Flit uses the first eligible step in table order and returns the authored anchor for that hotspot in the current room. The lightbulb uses the [Tier 1 rules](features/lamp-quarter-slice/design.md#rules). The M2 sketchbook key mentioned in the GDD is outside the two Phase 1 panels.

## Phase 2 ownership
- **PM:** scaffold and contract are done (see above). Ruled 2026-12-03 and written into `AGENTS.md`: Claude owns `src/main.ts` and `qa/engine-*.spec.ts`; Codex owns `qa/codex-*.spec.ts`; the PM owns `qa/scaffold.spec.ts`, `scripts/**`, `.gitignore` and, while worktrees run in parallel, this file. During a parallel sprint each agent writes its handoff to `docs/handoff-claude.md` or `docs/handoff-codex.md`.
- **Codex, `src/state/**` and `tests/**`:**
  - the slice state machine from the slice note's Rules, and the recipe graph;
  - the reach test (reach-and-stretch rule 6) as a pure function, shared by the game and the debug editor;
  - manifest checks for reach, stand-points, spawns and low-zone traversal;
  - a pure function for where Flit perches in a room (slice rule 9) and one for the Tier 1 hint (slice rule 10 for the grate);
  - a test over the real state module that fails on a progression dead end, plus panel solver, save/reload and cancellation coverage.

## Open Next Steps
1. PM spawns the Phase 2 worktrees from `main`.
2. Claude authors the three `src/rooms/` manifests and engine flow with the M1 debug editor. Codex implements the pure state and tests in its lane.
3. Early M1 art review covers one finished prop, one finished background and the Codex CLI master still and sprite style spike. The M3 animation route follows review of the still.

## Notes
- Installed skill sets: the game-dev collection (including `phaser-core`, `puzzle`, `game-docs`, `level-design`, `shader-programming`, `audio-design`, `game-feel`), `chirp`, `loom`, `vex`, and `agent-sprite-forge` 0.6.0. No `game-studio` skill is installed.
- `gh` is not installed on this machine, so pull requests cannot be opened from the command line here.
