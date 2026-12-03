# Codex Phase 2 handoff

Branch `codex/phase2` starts at the PM’s `7efc73a` scaffold baseline. It is ready for PM review.

## State module

- Import the complete Phaser-free API from `src/state/index.ts`. The reducer owns committed pose, ordered inventory, puzzle flags, both panels, and ending acknowledgement. `referenceContactBoardLayout` exports the approved 4×4 layout.
- Run `validateManifest` on the authored room data before play. The tests use their own room fixture and enforce the authored height, stand-point, spawn, exit and leak requirements. Live room and Phaser integration belong to the engine lane.
- The engine owns drag and walk cancellation, exit gestures, and the valve’s uninterrupted 600 ms settle interval. Submit an `interact` or `use` only for the current intent after arrival. When an open valve panel resumes in the target arrangement, start a fresh settle interval. Cancel it on any turn or dismissal. `reduceGame` rechecks the active panel and current alignment at `valve-settled`.
- Autosave with `makeSave` after each committed change. Parse the JSON before passing it to `readSave`. A loaded pose is stable, an open panel resumes, and a completed ending stays seen.

## Verification

- `npm run typecheck` passed. `npm test` passed all 39 tests across 6 files.
- Forward and reverse searches over `reduceGame` found 1,187 reachable progression states, including all 64 valve arrangements, with zero dead ends. The proof uses authored-style test geometry and factors continuous walking and the contact board’s independent rotation cycles.
- The contact board BFS checked 72,165 arrangements through depth six, found no solution in depths zero through five, and replayed a six-click solve through the reducer. Save tests cover exact slot and pose restoration, both panels, valve rearming, ending replay, and corrupt saves.

## M1 art review

- [Tock master still](../assets/sprites/tock-master.png) — `assets/sprites/tock-master.png`
- [Hand-inked oil can](../assets/sprites/prop-oilcan.png) — `assets/sprites/prop-oilcan.png`

Forge generated one take per asset through `local:codex-cli` and used Tock’s still as the oil can style reference. Both PNGs are 1024×1024 RGBA with transparent borders. The soot-charcoal review sheet displays the prop as a detail study. Its proportions on the sheet are for art review.

`npm run qa:visual -- qa/codex-sprite-spike.spec.ts` passed and captured the headless review sheet at `qa-output/codex-m1-sprite-spike.png`. The run used `QA_PORT=5184` because port 5174 was occupied. Both silhouettes and the shared palette read clearly against soot charcoal. Choose the M3 animation route after approving the still.
