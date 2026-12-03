# Project Handoff Log

## Current Phase
- Phase 1: Codex audited the PM-approved design on `claude/phase1-gdd` from `ed7029e`. The audit and the contract draft below are ready for PM sign-off. The scaffold and concrete room geometry are Phase 2 work.

## What exists
- `docs/GDD.md` v0.2: summary, pillars, core loop, feature index, milestones, direction, decisions D-001 to D-010.
- `docs/features/lamp-quarter-slice/design.md`: the 3 screens, hotspots, items, puzzle dependency graph, both mini-games, Flit breadcrumb, soft-lock proof.
- `docs/features/reach-and-stretch/design.md`: heights, held poses, reach test, click resolution order, double-click exit, numbers.
- `docs/features/inventory/design.md`: pickup, bar, drag, combine, use, numbers.
- `docs/features/debug-editor/design.md`: the `?debug=1` room geometry editor, part of M1.
- `AGENTS.md`: Phaser 4.2.1 rule and the PM's ownership update.
- Docs checker (`game-docs` skill, `check_docs.py docs`): 0 errors, 0 warnings on 2026-12-03.
- Verification gate: this was a docs-only review. The unit tests and headless Playwright screenshot apply once M1 gameplay and room assets exist.

## Phase 1 audit (2026-12-03)

| Check | Result |
|---|---|
| Progression | Searched all nine flags with the six items, both branches, all three rooms, and four directed exits. The 108 inventory-set states, 168 ordered-slot states, and 924 ordered-slot states with valve turns could all reach the ending in R1. Peak inventory was three. The [slice note](features/lamp-quarter-slice/design.md) covers all 11 hotspot IDs, including the traversal-only leak. Clue looks and invalid actions do not mutate progression. |
| Mini-games | The valve target `(1, 2, 2)` is unique among 64 arrangements. The proposed contact board has a six-click minimum. Either panel can recover from any unsolved arrangement. The updated rules save panel progress, rearm a saved valve target on reopen or reload, and latch solve flags with the final arrangement. |
| Cancellation and exits | A drag or replacement world click clears the old walk and action. Items are committed only on valid use. A paired exit click uses the post-retraction travel height and cannot trigger a second transition. Normal height stops outside `r3.leak`. Short can cross in either direction and can be restored there on reload. |
| Height and spawns | Fresh game starts normal. Directed arrivals preserve short or normal after tall retracts. Concrete spawn coordinates do not exist at this commit. All five spawn/arrival points must be on nav and outside low zones. R3's arrival, return exit and shelf must be on the near side, with the manifold reachable only after crossing the leak. |

The reference contact board, the Tier 1 hint priorities beyond the PM's grate ruling, and save V1 details (resume the open panel, persist completion of the ending) are review proposals for sign-off. Validate the authored geometry and repeat the soft-lock check against the real state module during M1.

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
- The forge writes a spend ledger and route proofs to `<project>/.forge/`. The PM decides whether that folder is committed or added to `.gitignore`.

## Draft for `src/types/game.ts`

The PM can copy this block into `src/types/game.ts` on `main` before spawning the Phase 2 worktrees. The `export type` function signatures describe implementations supplied by the owning lane.

```ts
export type RoomId = 'lamp-stair' | 'tinkers-yard' | 'boiler-loft';
export type ItemId = 'wire' | 'magnet' | 'magline' | 'handwheel' | 'oilcan' | 'bulb';
export type FlagId =
  | 'wire.taken'
  | 'magnet.taken'
  | 'oilcan.taken'
  | 'grate.fished'
  | 'keeper.oiled'
  | 'manifold.wheelFitted'
  | 'steam.on'
  | 'circuit.closed'
  | 'lamp.bulbFitted';

export type LowZoneId = 'r3.leak';
export type InteractionHotspotId =
  | 'r1.wire' | 'r1.grate' | 'r1.lamp'
  | 'r2.cart' | 'r2.keeper' | 'r2.bulbcase' | 'r2.vent' | 'r2.fuseboard'
  | 'r3.shelf' | 'r3.manifold';
export type HotspotId = InteractionHotspotId | LowZoneId;
export type ExitId = 'r1.east' | 'r2.west' | 'r2.east' | 'r3.west';
export type Height = 'short' | 'normal' | 'tall';
export type TravelHeight = Exclude<Height, 'tall'>;
export type TockAnimationKey =
  | 'idle' | 'walk' | 'stretch_up' | 'crouch_down'
  | 'reach_grab' | 'shrug' | 'celebrate';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type Polygon = readonly [Point, Point, Point, ...Point[]];

export interface DepthBand {
  readonly frontY: number;
  readonly backY: number;
}

export interface LowZoneManifest {
  readonly id: LowZoneId;
  readonly polygon: Polygon;
}

export type FlitHotspotId = 'r2.cart' | 'r2.keeper' | 'r2.fuseboard' | 'r3.shelf' | 'r3.manifold';

export interface HotspotGeometry {
  readonly hitArea: Polygon;
  readonly grabPoint: Point;
  readonly standPoint: Point;
  readonly acceptedHeights?: readonly [Height, ...Height[]];
}

export type HotspotManifest = HotspotGeometry & (
  | { readonly id: FlitHotspotId; readonly flitPerch: Point }
  | { readonly id: Exclude<InteractionHotspotId, FlitHotspotId> }
);

export type ExitManifest = {
  readonly hitArea: Polygon;
  readonly standPoint: Point;
} & (
  | { readonly id: 'r1.east'; readonly destination: 'tinkers-yard' }
  | { readonly id: 'r2.west'; readonly destination: 'lamp-stair' }
  | { readonly id: 'r2.east'; readonly destination: 'boiler-loft' }
  | { readonly id: 'r3.west'; readonly destination: 'tinkers-yard' }
);

export interface RoomManifest {
  readonly id: RoomId;
  readonly navPolygon: Polygon;
  readonly depthBand: DepthBand;
  readonly lowZones: readonly LowZoneManifest[];
  readonly hotspots: readonly HotspotManifest[];
  readonly exits: readonly ExitManifest[];
  readonly arrivals: Readonly<Partial<Record<ExitId, Point>>>;
}

export interface SliceManifest {
  readonly rooms: Readonly<Record<RoomId, RoomManifest>>;
  readonly start: { readonly roomId: 'lamp-stair'; readonly feet: Point };
  readonly contactBoard: ContactBoardLayout;
}

export type MiniGameId = 'valve-manifold' | 'contact-board';
export type QuarterTurn = 0 | 1 | 2 | 3;
export type ValveWheel = 0 | 1 | 2;
export type ValveWheels = readonly [QuarterTurn, QuarterTurn, QuarterTurn];
export type BoardIndex = 0 | 1 | 2 | 3;
export type Four<T> = readonly [T, T, T, T];
export type Grid4<T> = Four<Four<T>>;
export type BarKind = 'straight' | 'elbow' | 'tee';
export type Direction = 'north' | 'east' | 'south' | 'west';

export interface BoardCell {
  readonly row: BoardIndex;
  readonly column: BoardIndex;
}

export interface BoardPort extends BoardCell {
  readonly facing: Direction;
}

export interface ContactTile {
  readonly kind: BarKind;
  readonly initialRotation: QuarterTurn;
}

export interface ContactBoardLayout {
  readonly tiles: Grid4<ContactTile>;
  readonly source: BoardPort;
  readonly terminal: BoardPort;
}

export interface MiniGameState {
  readonly active: MiniGameId | null;
  readonly valveWheels: ValveWheels;
  readonly contactRotations: Grid4<QuarterTurn>;
}

export interface TockPose {
  readonly roomId: RoomId;
  readonly feet: Point;
  readonly height: Height;
}

export interface GameState {
  readonly tock: TockPose;
  readonly inventory: readonly ItemId[];
  readonly flags: Readonly<Record<FlagId, boolean>>;
  readonly miniGames: MiniGameState;
  readonly endingSeen: boolean;
}

export interface SaveGameV1 {
  readonly version: 1;
  readonly state: GameState;
}

export type SaveReadResult =
  | { readonly kind: 'loaded'; readonly state: GameState }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'unsupported-version'; readonly version: number };

export type GameAction =
  | { readonly type: 'set-pose'; readonly pose: TockPose }
  | { readonly type: 'take-exit'; readonly roomId: RoomId; readonly exitId: ExitId; readonly mode: 'walk' | 'skip' }
  | { readonly type: 'interact'; readonly hotspotId: InteractionHotspotId }
  | { readonly type: 'combine'; readonly first: ItemId; readonly second: ItemId }
  | { readonly type: 'use'; readonly itemId: ItemId; readonly hotspotId: InteractionHotspotId }
  | { readonly type: 'close-panel'; readonly panel: MiniGameId }
  | { readonly type: 'turn-valve'; readonly wheel: ValveWheel }
  | { readonly type: 'valve-settled' }
  | { readonly type: 'turn-contact'; readonly cell: BoardCell }
  | { readonly type: 'ending-seen' };

export interface ReachResult {
  readonly shoulder: Point;
  readonly armRadius: number;
  readonly depthScale: number;
  readonly block: 'stand-distance' | 'height' | 'arm-distance' | null;
}

export type WalkPlan =
  | { readonly kind: 'complete'; readonly waypoints: readonly Point[] }
  | { readonly kind: 'blocked-low-zone'; readonly waypoints: readonly Point[]; readonly lowZoneId: LowZoneId }
  | { readonly kind: 'no-path' };

export interface ManifestIssue {
  readonly path: string;
  readonly message: string;
}

export interface ContactTrace {
  readonly powered: readonly BoardCell[];
  readonly terminalPowered: boolean;
}

export interface FlitPerch {
  readonly hotspotId: FlitHotspotId;
  readonly anchor: Point;
}

export type Tier1HintId =
  | 'grate-magnet-outline' | 'grate-fish' | 'lamp-fit-bulb' | 'lamp-bulb-needed' | 'lamp-no-current'
  | 'cart-magnet' | 'keeper-oil-trade' | 'fuseboard-pressure' | 'fuseboard-contacts'
  | 'shelf-oilcan' | 'manifold-wheel' | 'manifold-gauges';

export type CreateGameState = (manifest: SliceManifest) => GameState;
export type ReduceGame = (state: GameState, action: GameAction, manifest: SliceManifest) => GameState;
export type MakeSave = (state: GameState) => SaveGameV1;
export type ReadSave = (value: unknown, manifest: SliceManifest) => SaveReadResult;
export type ValidateManifest = (manifest: SliceManifest) => readonly ManifestIssue[];
export type DepthScaleAt = (feetY: number, band: DepthBand) => number;
export type LowZoneAt = (room: RoomManifest, feet: Point) => LowZoneId | null;
export type PlanWalk = (room: RoomManifest, from: Point, to: Point, height: TravelHeight) => WalkPlan;
export type CheckReach = (room: RoomManifest, pose: TockPose, hotspot: HotspotGeometry) => ReachResult;
export type GetRecipeResult = (first: ItemId, second: ItemId) => ItemId | null;
export type GetAcceptedItem = (state: GameState, hotspotId: InteractionHotspotId) => ItemId | null;
export type IsValveAligned = (wheels: ValveWheels) => boolean;
export type TraceContactBoard = (layout: ContactBoardLayout, rotations: Grid4<QuarterTurn>) => ContactTrace;
export type IsLampLit = (state: GameState) => boolean;
export type ShouldPlayEnding = (state: GameState) => boolean;
export type GetFlitPerch = (state: GameState, room: RoomManifest) => FlitPerch | null;
export type GetTier1Hint = (state: GameState) => Tier1HintId | null;
```

### Contract semantics

- Coordinates are design pixels at 1920×1080, with Y increasing downward. Depth scale interpolates from 1.0 at `frontY` to 0.72 at `backY` and clamps outside the band. The reach result uses the [reach note](features/reach-and-stretch/design.md) and `block: null` means reachable. The nav boundary is walkable and low-zone boundaries are part of the low zone. A blocked plan's final point is strictly outside the zone.
- A destination's `arrivals` is keyed by the exit ID used in the source room. Lamp Stair has `r2.west`, Yard has `r1.east` and `r3.west`, and Loft has `r2.east`. The fresh spawn is `start.feet`. Validate all five against the nav and low-zone rules, verify the hotspot-to-room and exit-to-room mapping, and verify an accepted pose reaches each hotspot at its stand-point. R3 needs a short round trip across the leak and no normal bypass. `r3.leak` lives only in `lowZones`; the four exits live only in `exits`.
- The reducer stores the last legal feet position. The engine owns swept movement, input, animation and gesture lifetimes. `set-pose` stays in the current room. `take-exit` checks its source and applies the destination pose in one update. Walk mode commits at the exit stand-point, skip mode requires a full legal route. Interact and use recheck the current room and reach before changing state. `interact` opens an eligible unsolved panel. `GetAcceptedItem` reports the single candidate at that stage of the puzzle, independent of reach.
- Save after coherent state changes. The inventory array stores compact slots in order. Pickups and trade rewards append, a recipe replaces the earlier input slot, and uses compact. Flags start false. The valve starts at `(0, 0, 0)` and contacts start at the layout rotations. A latch is represented by its solved flag, and the overlay field is cleared in the same update. Board indices are zero-based in TypeScript. A contact trace starts at the source and walks matching ports.
- `ReadSave` takes parsed JSON and validates the state against the manifest. Check the pose, panel eligibility, latch flags and rotations, and inventory consistency with completed steps, including that all earned unspent items are present and unique. A valid active panel resumes. A drag, pending walk, exit pair and valve settle timer are session-only. The engine dispatches `valve-settled` only after the current open alignment lasts 600 ms and owns the cancellation of its timer. The reducer rechecks the active panel and alignment. Saved target alignments rearm on reload. A rejected save can start a new game.
- Lamp completion is derived from `circuit.closed` and `lamp.bulbFitted`. `ShouldPlayEnding` also requires R1, a closed overlay and `endingSeen` false. Set `endingSeen` after the ending finishes so an interrupted ending can replay on reload. It is a presentation marker outside the nine puzzle flags.
- Flit uses the first eligible step in table order and returns the authored anchor for that hotspot in the current room. The lightbulb uses the [Tier 1 rules](features/lamp-quarter-slice/design.md#rules). The M2 sketchbook key mentioned in the GDD is outside the two Phase 1 panels.

## Phase 2 ownership
- **PM, `package.json` and scaffold on `main`:** Vite + TypeScript + Phaser 4.2.1 + Vitest + Playwright. npm `latest` on 2026-12-03: vite 8.4.1, vitest 5.1.2, @playwright/test 1.65.2, typescript 7.0.2. Scripts the lanes expect: `dev` (accepting `-- --port`), `build`, `test`, and a screenshot script for the verification gate.
- **PM, `src/types/**`:** sign off and lock the complete contract above on `main`.
- **Codex, `src/state/**` and `tests/**`:**
  - the slice state machine from the slice note's Rules, and the recipe graph;
  - the reach test (reach-and-stretch rule 6) as a pure function, shared by the game and the debug editor;
  - manifest checks for reach, stand-points, spawns and low-zone traversal;
  - a pure function for where Flit perches in a room (slice rule 9) and one for the Tier 1 hint (slice rule 10 for the grate);
  - a test over the real state module that fails on a progression dead end, plus panel solver, save/reload and cancellation coverage.

## Open Next Steps
1. PM reviews the audit proposals, scaffolds on `main` and locks `src/types/game.ts` before the Phase 2 worktrees start.
2. Claude authors the three `src/rooms/` manifests and engine flow with the M1 debug editor. Codex implements the pure state and tests in its lane.
3. Early M1 art review covers one finished prop, one finished background and the Codex CLI master still and sprite style spike. The M3 animation route follows review of the still.

## Notes
- Installed skill sets: the game-dev collection (including `phaser-core`, `puzzle`, `game-docs`, `level-design`, `shader-programming`, `audio-design`, `game-feel`), `chirp`, `loom`, `vex`, and `agent-sprite-forge` 0.6.0. No `game-studio` skill is installed.
- `gh` is not installed on this machine, so pull requests cannot be opened from the command line here.
