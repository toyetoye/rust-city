# Project Handoff Log

## Current Phase
- **M1 is integrated on `main` and ready for PM art and playtest review** (2026-12-04). The three-room Lamp Quarter slice plays from the first room to the lit lamp on the real state module in `src/state/`. The temporary engine adapter is gone.
- This file replaces `docs/handoff-claude.md` and `docs/handoff-codex.md`, which were rolled in here and removed.

## PM sign-off (2026-12-03)
- The audit's three review proposals are accepted: the reference contact board, the Tier 1 hint priorities, and save V1 (`SaveGameV1`, including resuming an open panel and persisting completion of the ending).
- `src/types/game.ts` is locked. It is the audit's contract draft, copied verbatim. Changes go through the PM. The M1 integration did not need to change it.
- `.forge/` is ignored: the sprite forge's spend ledger and local route proofs stay untracked.

## For PM review

1. **Playtest.** `npm run dev -- --port 5173`, then open `http://localhost:5173/`. `?fresh=1` starts a new game without reading or writing the save; `?debug=1` opens the geometry editor. Nobody has played the slice by hand on the real state module yet: the evidence so far is the automated run below.
2. **Art direction.** Two looks now sit side by side and do not match:
   - `assets/sprites/tock-master.png` and `assets/sprites/prop-oilcan.png` (Codex, image model through the forge): a two-legged Tock with painted rust texture. Review sheet: `qa-output/codex-m1-sprite-spike.png`.
   - Everything drawn in the game (rooms, the placeholder Tock on a wheeled base, Flit, items, panels, HUD): code-drawn ink and wash. `qa-output/engine-r1.png` and `engine-r1-lit.png` show it.
   The master still is not used in the game. Approving it decides Tock's body plan, how far the room art has to move toward it, and the M3 animation route (`vex` modular rig or image-to-video with a configured key).
3. **Sound.** Foley is wired (footsteps, height steps, reaches, panel turns, shrugs) but headless Chromium plays nothing, so nobody has heard it in the game.
4. **Feature statuses.** The GDD index and the four `design.md` headers still say `designed`. Changing the GDD needs PM sign-off; `in progress` or `implemented` is now the accurate status for all four.
5. **`AGENTS.md`** still names the two per-lane handoff files, which is correct for the next parallel sprint; they do not exist between sprints.

## What exists

| Area | Files | Notes |
|---|---|---|
| Design docs | `docs/GDD.md` v0.2, `docs/features/{lamp-quarter-slice,reach-and-stretch,inventory,debug-editor}/design.md` | Decisions D-001 to D-010. Docs checker was clean on 2026-12-03. |
| Contract | `src/types/game.ts` | Locked. Semantics below. |
| State module | `src/state/{index,game,geometry,hints,manifest,minigames,progression,save}.ts` | Phaser-free. The reducer owns the committed pose, ordered inventory, puzzle flags, both panels and the ending marker. |
| Swap point | `src/engine/state.ts` | `export * from '../state/index'`. Engine files import rules from here only. |
| Slice manifest | `src/rooms/{lampStair,tinkersYard,boilerLoft,contactBoard,index}.ts` | 3 rooms at 1920×1080, 10 interaction hotspots plus the `r3.leak` low zone, 4 exits, 4 arrivals plus the spawn, the reference 4×4 board. |
| Room dressing | `src/rooms/dressing.ts` | Which props and light pools show for which flags. View data only. |
| Store | `src/engine/store.ts` | Dispatches through `reduceGame`, autosaves `SaveGameV1` to `localStorage` key `rust-city.save.v1`. |
| Scene | `src/engine/RoomScene.ts`, `src/main.ts` | One scene (`room`), two cameras: the world camera carries the filters, the HUD camera is clean. |
| Tock, inventory, panels | `src/engine/{Tock,InventoryBar,panels}.ts` | Placeholder five-part rig; auto-hiding bar with drag to combine and use; valve manifold and contact board close-ups. |
| Debug editor | `src/engine/DebugEditor.ts` | `?debug=1`. |
| Helpers | `src/engine/{geometry,tuning,assets,util}.ts` | `geometry.ts` keeps only `distance` and `pointInPolygon` for the scene and the editor. Every number from the feature notes is in `tuning.ts`. |
| Background art | `assets/backgrounds/<room>/{sky,mid,fore}.png`, `prop-*.png`, `props.json`, `overlays/paper-grain.png` | Code-drawn. Sources in `assets/backgrounds/_src/`, drawing kit in `_kit/ink.mjs`. |
| Engine art | `src/engine/art/*.png` (34) | Code-drawn placeholders. `node src/engine/art/_src/build.mjs [name]` rebuilds them. |
| M1 sprite spike | `assets/sprites/tock-master.png`, `assets/sprites/prop-oilcan.png` | 1024×1024 RGBA, one forge take each through `local:codex-cli`. Not used in the game yet. |
| Foley | `src/audio/foley.cx.js` → `src/audio/out/foley.{ogg,wav,json}`, `src/audio/foley.ts` | chirp audio sprite: footstep, servo, clunk, sigh. |
| Unit tests | `tests/*.test.ts`, `tests/fixtures.ts` | 46 tests in 7 files. `authored-manifest.test.ts` runs against the real rooms. |
| Visual QA | `qa/{scaffold,engine-slice,codex-sprite-spike}.spec.ts` | 6 tests. Screenshots go to `qa-output/` (ignored). |

## M1 integration pass (2026-12-04)

### Seam between `src/state/` and `src/engine/`

| Contract point | Finding | Action |
|---|---|---|
| `reduceGame` returns the same reference when nothing changes | Holds for every refused action. `Store.dispatch` relies on it to tell a refused use from an accepted one. | None. Covered by a test on the real manifest. |
| `planWalk` waypoints | Exclude the start point. A blocked plan ends 0.01 px outside `r3.leak` (the temporary adapter stopped 4 px out). | None. The flinch still reads as outside the steam (`engine-r3-flinch.png`). |
| `set-pose` | Stricter than the adapter: one straight legal segment at unchanged height, or one height step in place, per action. The engine used to commit only where a walk ended, so any walk with a corner would have been refused. | **Engine fix:** `RoomScene.stepWalk` commits the pose at every waypoint. If the state ever refuses a pose, Tock is shown where the state kept him. |
| `take-exit`, walk mode | Needs the feet exactly on the exit's stand-point (the adapter allowed 24 px). | None: the engine's walk lands exactly on the last waypoint. |
| `take-exit`, skip mode | Needs a complete `planWalk` route at the travel height. | None: `trySkip` asks the same question first. |
| Panels | Solving a panel sets its flag and clears `miniGames.active` in one update. | None: both panels close on the flag. |

`src/state/**` and `src/types/game.ts` were not changed.

### Other changes in the pass
- `src/engine/stubState.ts` deleted; `src/engine/geometry.ts` cut down to the two helpers the scene and editor use.
- `RoomScene.debugTeleport(feet, height)`: a QA-only move that crouches, follows the short route one legal segment at a time, then takes the wanted height. `qa/engine-slice.spec.ts` uses it between scenes in place of the raw teleport the strict `set-pose` now refuses.
- `tests/authored-manifest.test.ts` (new, 7 tests on the real `src/rooms` manifest): `validateManifest` returns no issues; the board equals `referenceContactBoardLayout`; each hotspot is reachable from its stand-point at its one authored height; every exit has a safe arrival; the leak blocks a standing walk and passes a crouched one; refused actions return the same state and skip legality holds; a full playthrough with legal moves reaches the lit lamp, the save round-trips before and after the ending, and every exit still works afterwards.
- `playwright.config.ts`: `--use-angle=d3d11 --ignore-gpu-blocklist` now apply to every run (PM ruling). Without them headless Chromium renders WebGL in software at about 2 fps at 1920×1080 and walks run past the timeouts.
- `qa/scaffold.spec.ts`: expects scene `['room']`, waits for the scene to finish loading, and no longer checks for a flat `#242220` centre pixel. The WebGL, 1920×1080, canvas-fill and 16:9 centring checks are unchanged.

### Verification gate (2026-12-04, after the last change)

| Command | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run build` | pass (one 1.45 MB JS chunk, nearly all Phaser) |
| `npm test` | 46 tests in 7 files pass |
| `npx playwright test` | 6 of 6 pass in 1.4 min: sprite spike 1, engine slice 4, scaffold 1 |

The progression search over the state module (Codex) found 1,187 reachable states, including all 64 valve arrangements, with zero dead ends, on authored-style fixture geometry. The contact board search found no solution in fewer than six turns.

What the engine slice tests do at 1920×1080, with real mouse input unless noted, failing on any console or page error:
1. **R1:** walk to a clicked point; click the wire at normal height (walks under it, misses); stretch and take it; a drag started mid-walk stops Tock; vertical drag to tall; double-click the exit while tall (one transition, exact arrival pose).
2. **`?debug=1`:** overlay present, copied JSON matches the room, "manifest valid" shown; dragging the wire's stand-point off the floor raises a manifest issue.
3. **R2 and R3:** a standing walk to the manifold stops left of the leak and flinches; crouch, crawl in, head-bonk on standing; crawl through; a double-click on the far exit is refused as a skip.
4. **Mini-games and ending:** reducer-driven moves between rooms; real drags for wire onto magnet and the magnet line onto the grate (wrong height keeps the item, crouched gives the handwheel); real clicks solve the valve to `(1,2,2)` and the six contact turns; the bulb goes in and the ending runs to `endingSeen`.

Screenshots opened and checked after this run:

| File | Seen |
|---|---|
| `engine-r1.png` | R1 at new game: all layers, alcove and wire pools, Tock readable on the floor, bar hidden |
| `engine-r1-lit.png` | ending: lamp lit with a soft amber pool, Tock tall under it, Flit on his head, no blow-out |
| `engine-r2.png` | Yard: keeper's stall lit, cart with the magnet, Flit at its perch, exits readable |
| `engine-r3-flinch.png` | Tock stopped just left of the steam, clear of it |
| `engine-contact-closed.png` | live route from source to terminal glows, dead bars stay dark, lamp pictogram lit |
| `scaffold-1000x800.png` | 16:9 frame fitted to the width, centred between equal bars |
| `codex-m1-sprite-spike.png` | both sprites clean on soot charcoal, transparent borders, shared palette |

The other eight `engine-*.png` files were regenerated by the same passing run and were last inspected one by one on 2026-12-04 before the integration; they were not reopened.

## How it plays

- **Walking:** click the floor. Paths come from `planWalk`. Scale runs from 1.0 at the front of the depth band to 0.72 at the back; walk speed, shoulder height and arm length scale with it.
- **Reach:** every hotspot click goes through `checkReach`. Out of range, Tock walks to the stand-point and tries again. Right spot, wrong height: he cranes and falls short; from the second miss on the same hotspot a stretch or crouch glyph bubble shows.
- **Stretch and crouch:** hover Tock for the brass arrow handles, or drag vertically on him by 40 px. A handle that cannot act is hidden. Tall retracts to normal before any walk.
- **`r3.leak`:** at normal height the walk stops just outside the zone and Tock flinches, dropping the errand. Short, he crawls through. Asking to stand inside it plays the head-bonk and leaves him short.
- **Exits:** click to walk there. A second click on the same exit within 350 ms skips the walk only when a complete route exists at the travel height. The second click is accepted during the tall-to-normal retraction; a late one that would land in the next room is swallowed.
- **Inventory:** the bar slides down for the top 90 px, on pickup and during a drag, and hides 2.5 s later. Starting a drag stops Tock and clears his errand. Drop on a slot to combine, on a hotspot to use, anywhere else to spring back.
- **Valve manifold:** click a wheel to turn it a quarter. Gauges read A = w1+w2, B = w2+w3, C = w1+w3 against wedges at 3, 4, 3. Holding `(1,2,2)` for 600 ms dispatches `valve-settled`; turning again restarts the timer, and a saved aligned panel rearms on reopen.
- **Contact board:** click a bar to turn it. Live bars glow from `traceContactBoard`; the lamp pictogram lights when the terminal is powered.
- **Ending:** when `shouldPlayEnding` is true in R1 the lamp pools come up, Flit lands on Tock, and `ending-seen` is dispatched.
- **`?debug=1` editor:** an SVG overlay in design coordinates with the nav polygon, low zones, hit areas, grab, stand and arrival points, the depth band and Tock's live shoulder circle. Every vertex and point drags. `validateManifest` runs live and "copy room JSON" puts the current room on the clipboard. It edits an in-memory copy; a reload restores the authored manifest. The new-game spawn point is not shown there.

## Art and atmosphere

- All room, prop, panel and HUD art in the game is drawn in code: SVG shapes pushed through turbulence and displacement filters for ink wobble and wash, rasterised with headless Chromium. R1 is the finished piece; R2 and R3 are rough washes as briefed. About 24 MB of PNGs; a lossless optimiser pass would cut that.
- Atmosphere uses Phaser 4.2.1 unified filters on the world camera (`cameras.main.filters.internal`): a parallel-filter bloom, then a vignette. On top: a gloom wash, additive amber pools with a slow flicker, dust motes, and the paper grain as a MULTIPLY tile sprite. No Phaser 3 pipelines, `BitmapMask` or `setTintFill()`.
- The rooms are deliberately dim before the lamp is lit. If the playtest finds the floor too dark, lower `gloom` in `src/rooms/dressing.ts` or the vignette strength in `RoomScene.addFilters`.
- Known rough edges: Tock's shoulder is not a fixed joint on the placeholder rig; R1 has no cast shadows; in the editor an exit's stand label and the arrival label overlap where the points are close.

## Contract: `src/types/game.ts`

The locked types live in `src/types/game.ts`. The `export type` function signatures are implemented in `src/state/`.

- Coordinates are design pixels at 1920×1080, with Y increasing downward. Depth scale interpolates from 1.0 at `frontY` to 0.72 at `backY` and clamps outside the band. The reach result uses the [reach note](features/reach-and-stretch/design.md) and `block: null` means reachable. The nav boundary is walkable and low-zone boundaries are part of the low zone. A blocked plan's final point is strictly outside the zone.
- A destination's `arrivals` is keyed by the exit ID used in the source room. Lamp Stair has `r2.west`, Yard has `r1.east` and `r3.west`, and Loft has `r2.east`. The fresh spawn is `start.feet`. `r3.leak` lives only in `lowZones`; the four exits live only in `exits`.
- The reducer stores the last legal feet position. The engine owns swept movement, input, animation and gesture lifetimes, and commits the pose one legal segment or one height step at a time. `set-pose` stays in the current room. `take-exit` checks its source and applies the destination pose in one update: walk mode commits at the exit stand-point, skip mode requires a full legal route. Interact and use recheck the current room and reach before changing state. `GetAcceptedItem` reports the single candidate at that stage of the puzzle, independent of reach.
- Save after coherent state changes. The inventory array stores compact slots in order. Pickups and trade rewards append, a recipe replaces the earlier input slot, and uses compact. Flags start false. The valve starts at `(0, 0, 0)` and contacts start at the layout rotations. A latch is represented by its solved flag, and the overlay field is cleared in the same update. Board indices are zero-based in TypeScript.
- `ReadSave` takes parsed JSON and validates the state against the manifest: pose, panel eligibility, latch flags and rotations, and inventory consistency with completed steps. A valid active panel resumes. A drag, pending walk, exit pair and valve settle timer are session-only. A rejected save starts a new game.
- Lamp completion is derived from `circuit.closed` and `lamp.bulbFitted`. `ShouldPlayEnding` also requires R1, a closed overlay and `endingSeen` false. `endingSeen` is set after the ending finishes so an interrupted ending replays on reload.
- Flit uses the first eligible step in table order and returns the authored anchor for that hotspot in the current room (none in R1). The lightbulb uses the [Tier 1 rules](features/lamp-quarter-slice/design.md#rules).

## Asset pipeline

| Need | Route | State |
|---|---|---|
| Images and reference edits | Codex CLI `image_gen` through `agent-sprite-forge` 0.6.0 (`local:codex-cli`) | Proven on the two M1 sprites, one take each. Runs on the PM's quota. |
| Image-to-video (character animation option) | xAI, BytePlus or fal.ai key, or the Grok CLI | No configured route. |
| Clip processing | ffmpeg 8.1 | Ready |
| Code-drawn art | Node scripts under `_src/`, rasterised by Playwright's Chromium | Ready |
| Paper and rust overlays | `loom` CLI | Used for the paper grain |
| Foley and ambience | `chirp` CLI | Used for the four one-shots |

- Run forge Python with `C:\Python313\python.exe` and `$env:PYTHONUTF8 = '1'` as specified in `AGENTS.md`.
- The forge writes a spend ledger and route proofs to `<project>/.forge/`, which is ignored.

## Working notes

- Installed: phaser 4.2.1, vite 8.4.1, vitest 5.1.2, @playwright/test 1.65.2, typescript 7.0.2.
- `npm run dev` serves on 5173 with `strictPort`. Codex's lane runs `npm run dev -- --port 5174`. `QA_PORT` picks the port for Playwright (default 5173), which reuses a server already on the port or starts one.
- Vite reloads the page whenever a PNG under `assets/backgrounds/` or `src/engine/art/` changes. Do not rebuild art during a Playwright run.
- The Playwright GPU flags assume Windows with a Direct3D 11 GPU. A CI machine without one needs its own setting.
- In DEV the page exposes `window.game` and `window.__rustCity = { store, scene }`; the scene's `debugSync`, `debugView`, `debugTeleport` and `debugRoomJson` exist for the QA specs.
- `gh` is not installed on this machine, so pull requests cannot be opened from the command line here.
- Installed skill sets: the game-dev collection (including `phaser-core`, `puzzle`, `game-docs`, `level-design`), `chirp`, `loom`, `vex`, and `agent-sprite-forge` 0.6.0.

## Not done (M2 or later)

- Idle animations, the Tier 1 hint lightbulb UI, the gear menu and the opening cutscene. `getTier1Hint` exists in the state module but nothing draws it.
- Thought bubbles beyond the prerequisite clues and the stretch and crouch glyphs. The vent has no peek-into-the-loft close-up; it shows the wheel-outline bubble.
- The pickup "stow in chest hatch" animation is a reach followed by the fly-to-bar.
- Ambience beds and music.
- Tock's real sprite and colour-locked animations from an approved master still.

## Open Next Steps
1. PM plays the slice and reviews the art items above.
2. PM approves or redirects the Tock master still, which sets the M3 animation route and the target look for the room art.
3. PM updates the feature statuses in `docs/GDD.md` and the feature notes.
4. PM scopes M2 and assigns lanes.
