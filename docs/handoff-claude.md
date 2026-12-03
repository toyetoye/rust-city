# Claude lane handoff — Phase 2 engine and rooms

**Branch:** `claude/phase2` (worktree `.worktrees/claude-phase2`, from `main` @ `7efc73a`) · **Date:** 2026-12-04 · **Dev port:** 5173

The three-room slice is playable start to finish in the browser on a temporary state adapter. Nothing in `src/state/**`, `src/types/**`, `docs/HANDOFF.md` or any other PM- or Codex-owned file was changed. Not pushed.

## What exists

| Area | Files | Notes |
|---|---|---|
| Slice manifest | `src/rooms/{lampStair,tinkersYard,boilerLoft,contactBoard,index}.ts` | 3 rooms at 1920×1080, the 11 `HotspotId`s (10 interaction hotspots plus the `r3.leak` low zone), 4 exits, 4 directed arrivals plus the spawn, the reference 4×4 board. `validateManifest` returns no issues. |
| Room dressing | `src/rooms/dressing.ts` | Which prop sprites and light pools show for which flags. View data only, not part of the contract. |
| State adapter | `src/engine/stubState.ts`, `src/engine/geometry.ts` | All 17 contract functions from `src/types/game.ts`, no Phaser or DOM imports. |
| Swap point | `src/engine/state.ts` | One line: `export * from './stubState'`. Integration changes it to re-export from `src/state/`. |
| Store | `src/engine/store.ts` | Holds the state, dispatches through `reduceGame`, autosaves `SaveGameV1` to `localStorage` key `rust-city.save.v1`. |
| Scene | `src/engine/RoomScene.ts`, `src/main.ts` | One scene (`room`), two cameras: the world camera carries the filters, the HUD camera is clean. |
| Tock | `src/engine/Tock.ts` | Five-part placeholder rig: three heights, walk bob, reach, miss, shrug, flinch, bonk, celebrate. |
| Inventory | `src/engine/InventoryBar.ts` | Auto-hiding bar, pickup fly-in, drag to combine, drag to use, spring-back. |
| Mini-games | `src/engine/panels.ts` | Valve manifold (600 ms settle) and contact board close-ups. |
| Debug editor | `src/engine/DebugEditor.ts` | `?debug=1`. |
| Tuning | `src/engine/tuning.ts` | Every number from the feature notes in one place. |
| Background art | `assets/backgrounds/<room>/{sky,mid,fore}.png`, `prop-*.png`, `props.json`, `overlays/paper-grain.png` | Sources in `assets/backgrounds/_src/`, shared drawing kit in `assets/backgrounds/_kit/ink.mjs`. |
| Sprites and UI art | `src/engine/art/*.png` (34) | Sources in `src/engine/art/_src/`; `node src/engine/art/_src/build.mjs` rebuilds them. |
| Foley | `src/audio/foley.cx.js` → `src/audio/out/foley.{ogg,wav,json}`, `src/audio/foley.ts` | chirp audio sprite: footstep, servo, clunk, sigh. |
| QA | `qa/engine-slice.spec.ts` | Four tests, real pointer input, screenshots to `qa-output/engine-*.png`. |

## How it plays

- **Walking:** click the floor. Paths come from `planWalk` (visibility graph over the nav polygon). Scale runs 1.0 at the front of the depth band to 0.72 at the back; walk speed, shoulder height and arm length scale with it.
- **Reach:** every hotspot click goes through `checkReach` (stand tolerance, shoulder circle, accepted heights). Out of range: Tock walks to the stand-point and tries again. Right spot, wrong height: he cranes and falls short; from the second miss on the same hotspot a stretch or crouch glyph bubble shows.
- **Stretch and crouch:** hover Tock for the brass arrow handles, or drag vertically on him by 40 px. A handle that cannot do anything is hidden so it never covers a hotspot above his head. Tall retracts to normal before any walk.
- **`r3.leak`:** at normal height the walk stops about 5 px short of the zone and Tock flinches, dropping the errand. Short, he crawls through. Asking to stand inside it plays the head-bonk and leaves him short.
- **Exits:** click to walk there. A second click on the same exit within 350 ms skips the walk only when `planWalk` returns a complete route at the travel height; a blocked skip leaves the ordinary walk running. The second click is accepted during the tall-to-normal retraction. A late second click that would land in the next room is swallowed.
- **Inventory:** the bar slides down for the top 90 px, on pickup and during a drag, and hides 2.5 s later. Starting a drag stops Tock where he is and clears his errand and any exit pair. Drop on a slot to combine, on a hotspot to use (same walk-and-reach rules), anywhere else to spring back.
- **Valve manifold:** click a wheel to turn it a quarter. Gauges read A = w1+w2, B = w2+w3, C = w1+w3 against painted wedges at 3, 4, 3. Holding `(1,2,2)` for 600 ms dispatches `valve-settled`; turning again restarts the timer.
- **Contact board:** click a bar to turn it. Live bars glow from `traceContactBoard`; the lamp pictogram lights when the terminal is powered.
- **Ending:** when `shouldPlayEnding` is true in R1 the lamp pools come up, Flit flies in and lands on Tock, and `ending-seen` is dispatched. Flit rides on his head from then on.
- **URL switches:** `?debug=1` opens the geometry editor. `?fresh=1` starts a new game and neither reads nor writes the save (the QA run uses it).

### `?debug=1` geometry editor
An SVG overlay in design coordinates: nav polygon, low zones, hotspot hit areas with grab and stand points, exits with stand and arrival points, the depth band, and Tock's live shoulder circle. Every vertex and point drags. Stand and arrival points are ringed when they leave the nav polygon or enter a low zone, and the `validateManifest` result is listed live. "copy room JSON" puts the current room on the clipboard; nothing is written to disk. It edits an in-memory copy, so a reload restores the authored manifest. The new-game spawn point is slice-level data and is not shown or editable there.

## Swapping in `src/state/`

1. Change `src/engine/state.ts` to re-export the 17 functions from `src/state/`.
2. Delete `src/engine/stubState.ts`. Keep `geometry.ts`: the scene and the editor use `pointInPolygon` and `distance` from it.
3. Run `npx playwright test qa/engine-slice.spec.ts`. It plays the whole slice, so any behavioural difference between the stub and Codex's implementation shows up there.

Choices the stub made where the contract leaves room. Codex's implementation may differ, and the engine depends on the first three:

- The reducer returns the **same state reference** when an action changes nothing. `Store.dispatch` reports "changed" by reference, and the scene uses that to tell a refused use from an accepted one.
- `planWalk` waypoints **exclude the start point**. A `blocked-low-zone` plan ends at a walkable point at least 4 px outside the zone.
- `take-exit` in `walk` mode needs the feet within the stand tolerance of the exit's stand-point; `skip` mode needs a complete route at the travel height.
- An open panel is modal: `set-pose`, `take-exit`, `interact` and `use` are no-ops while `miniGames.active` is set.
- `ending-seen` applies only while `shouldPlayEnding` is true.
- `readSave` rejects saves that are well-formed but impossible (flags out of dependency order, inventory that does not match the flags, a panel open out of reach).
- `getFlitPerch` reads the room argument and returns `null` in R1.

## Art: what it is and is not

All art in this branch is **drawn in code**: SVG shapes pushed through turbulence and displacement filters for ink wobble and watercolour wash, rasterised with headless Chromium. No image model was used; the Codex CLI route runs on the PM's quota and there is still no image-to-video route.

- **R1 Lamp Stair** is the finished piece: sky and viaduct, footbridge and alcove midground, interactive props, dark foreground cables.
- **R2 and R3** are rough hand-inked washes, as briefed.
- **Tock, Flit, the items and the HUD** in `src/engine/art/` are engine placeholders so the slice can be played and judged. Tock's master still and the style spike remain Codex's M1 task in `assets/sprites/**`; nothing was written there.
- The repo gains about 24 MB of PNGs (19 MB of room layers, 4 MB of sprites and panels). They are uncompressed-quality renders; a lossless optimiser pass would cut that.

Atmosphere, all Phaser 4.2.1 unified filters on the world camera (`cameras.main.filters.internal`): a parallel-filter bloom (threshold + blur, added back), then a vignette. On top: a gloom wash, additive amber `#F2B857` pools with a slow flicker, drifting dust motes (particle emitter), and the loom paper grain as a MULTIPLY tile sprite. No Phaser 3 pipelines, `BitmapMask` or `setTintFill()` anywhere.

## Verification

Run on 2026-12-04 in this worktree, after the last code change:

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run build` | pass (Vite warns that the single JS chunk is 1.45 MB, which is Phaser) |
| `npm test` | pass (1 scaffold smoke test; this lane adds no unit tests because `tests/**` is Codex's) |
| `npx playwright test qa/engine-slice.spec.ts` | 4 of 4 pass, about 80 s |
| `npx playwright test qa/scaffold.spec.ts` | **fails**, see the first item under "Needs a decision" |

What the four slice tests do, all at 1920×1080 with real mouse input unless noted:

1. **R1:** walk to a clicked floor point; click the wire at normal height (walks under it, misses, nothing taken); stretch with the brass handle and take it; start a drag mid-walk (Tock stops and stays stopped, item springs back); vertical drag to tall; double-click the exit while tall (second click lands during the retraction, one transition, exact arrival pose).
2. **`?debug=1`:** overlay present, copy-out JSON parses and matches the room, "manifest valid" shown; dragging the wire's stand-point off the floor changes the JSON and raises a manifest issue.
3. **R2 and R3:** views of both rooms; at normal height the walk to the manifold stops left of the leak; crouch, crawl in, head-bonk on stand; crawl through to the manifold (wrong height, no panel); stand; a double-click on the far exit is refused as a skip and the ordinary walk stops at the leak.
4. **Mini-games and ending:** reducer-driven setup between rooms, with real drags for wire-onto-magnet, magnet-line-onto-grate at the wrong height (item kept) and again crouched (handwheel); real clicks solve the valve panel to `(1,2,2)` and wait for the settle; real clicks make the six contact-board turns; then the bulb goes in and the ending runs to `endingSeen`.

Every test also fails on any console error or page error.

Screenshots I opened and checked (`qa-output/`, gitignored, regenerated by the spec):

| File | Shows | Checked for |
|---|---|---|
| `engine-r1.png` | R1, new game | four layers, alcove and wire pools, Tock readable against the floor, bar hidden |
| `engine-r1-tall-handles.png` | Tock tall under the wire | three-height silhouette, down handle only |
| `engine-r1-drag.png` | bar open, wire on the cursor | bar art, slot ghost, nothing clipped at the top edge |
| `engine-r1-debug.png`, `engine-r1-debug-flagged.png` | geometry editor | all layers drawn, labels inside the frame, red ring and issue text on the bad stand-point |
| `engine-r2.png`, `engine-r3.png` | room views | props, Flit at its perch, light pools, exits readable |
| `engine-r3-flinch.png`, `engine-r3-crawl.png` | leak behaviour | stop point outside the steam, short pose inside it, dimmed up handle |
| `engine-valve-panel.png`, `engine-valve-aligned.png` | valve close-up | needles on the wedges at the target, panel centred |
| `engine-contact-board.png`, `engine-contact-closed.png` | contact board | dead and live bars join across cells, lamp pictogram dark until the terminal is powered |
| `engine-r1-lit.png` | ending | lamp pools, Flit on Tock's head |

Fixed from looking at them:

- The inventory bar was open at boot, because the pointer reports (0, 0) before the mouse moves.
- The up handle covered the wire once Tock was tall. A handle that cannot act is now hidden.
- The rooms were too dark: gloom wash and vignette reduced, pool strengths rebalanced.
- The lit lamp blew out to a flat yellow blob over Tock: softer pool profile, lower strength, a wide room pool added.
- The contact board's lamp pictogram was painted lit; it is now dark in the art and lit by the engine.
- The exit label in the editor ran off the right edge.
- Crouched, Tock's resting arm hung below the ground line.

Still visibly rough, left as is:

- In the editor, an exit's "stand" label and the arrival label overlap where the two points are close together.
- Tock's shoulder is not a fixed joint: at tall the arm hangs from the lower head. It is a placeholder rig.
- R1's lighting is mostly ambient: no cast shadows from the bridge or the lamp post.
- The rooms are deliberately dim before the lamp is lit. If playtests find the floor too dark, lower `gloom` in `src/rooms/dressing.ts` or the vignette strength in `RoomScene.addFilters`.

Not verified: sound. The foley is wired to footsteps, height steps, reaches, panel turns and shrugs and the spec raises no audio errors, but headless Chromium plays nothing, so nobody has listened to it in the game.

## Needs a decision or a change outside my lane

1. **`qa/scaffold.spec.ts` (PM-owned) now fails.** It expects the running scene list to be `['boot']` and the centre pixel to be the clear colour. The game now runs scene `room` and draws a room there. Suggested change: expect `['room']` and drop the centre-pixel check, or retire the spec in favour of `qa/engine-slice.spec.ts`. I did not edit it.
2. **Headless Chromium needs GPU flags.** Without them it renders WebGL in software at about 2 fps at 1920×1080, and Phaser's delta clamp then stretches every walk past the test timeouts. `qa/engine-slice.spec.ts` passes `--use-angle=d3d11 --ignore-gpu-blocklist` through `test.use`. If Codex's specs or CI drive the real game, `playwright.config.ts` (PM-owned) may want the same flags.
3. **Vite reloads the page whenever a PNG under `assets/backgrounds/` or `src/engine/art/` changes.** Do not rebuild art while a Playwright run is in progress.

## Not done (M2 or later)

- Idle animations, the Tier 1 hint lightbulb UI, the gear menu and the opening cutscene.
- Thought-bubble coverage beyond the prerequisite clues (oilcan-for-bulb at the keeper and the bulb case, slack gauge at the fuse board, wheel outline at the manifold and the vent) and the stretch and crouch glyphs. The vent has no peek-into-the-loft close-up yet; it shows the wheel-outline bubble instead.
- The pickup "stow in chest hatch" animation is a reach followed by the fly-to-bar; the rig has no hatch.
- Ambience beds and music. Foley is four one-shots.
- Colour-locked Tock animations (`idle`, `walk`, `stretch_up`, …) from the approved master still.

## How this session was run

Three subagents worked in parallel inside this lane's folders under my review: one wrote the state stub and geometry, one drew the room backgrounds, one drew the sprites and UI art. I wrote the manifests, the drawing kit, the engine, the foley and the QA spec, and inspected every screenshot named above.
