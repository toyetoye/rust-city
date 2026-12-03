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
