/**
 * Temporary state adapter for the engine lane.
 *
 * It implements the function contracts at the bottom of `src/types/game.ts` so the engine can run
 * before the real `src/state/` module lands, and it is meant to be swapped for that module without
 * touching call sites. Pure TypeScript: no Phaser, no DOM, no side effects, no mutation of inputs.
 * The reducer returns the SAME state reference when an action changes nothing.
 *
 * Behaviour follows "Contract semantics" in docs/HANDOFF.md and the feature notes under
 * docs/features/.
 */
import type {
  BarKind,
  BoardCell,
  BoardIndex,
  CheckReach,
  ContactBoardLayout,
  ContactTile,
  CreateGameState,
  DepthScaleAt,
  Direction,
  ExitId,
  FlagId,
  FlitHotspotId,
  Four,
  GameState,
  GetAcceptedItem,
  GetFlitPerch,
  GetRecipeResult,
  GetTier1Hint,
  Grid4,
  Height,
  HotspotManifest,
  InteractionHotspotId,
  IsLampLit,
  IsValveAligned,
  ItemId,
  LowZoneAt,
  LowZoneId,
  MakeSave,
  ManifestIssue,
  MiniGameId,
  MiniGameState,
  PlanWalk,
  Point,
  QuarterTurn,
  ReadSave,
  ReduceGame,
  RoomId,
  RoomManifest,
  ShouldPlayEnding,
  SliceManifest,
  TockPose,
  TraceContactBoard,
  TravelHeight,
  ValidateManifest,
  ValveWheels,
} from '../types/game';
import {
  distance,
  distanceToPolygonBoundary,
  findPath,
  firstEntryIntoPolygon,
  pointAlongPath,
  pointInPolygon,
  samePoint,
  signedArea2,
} from './geometry';
import {
  ARM_LENGTH,
  DEPTH_SCALE_BACK,
  DEPTH_SCALE_FRONT,
  INVENTORY_SLOTS,
  SHOULDER_HEIGHT,
  STAND_TOLERANCE,
  VALVE_TARGET,
} from './tuning';

// ---------------------------------------------------------------------------------------------
// Slice tables (docs/features/lamp-quarter-slice/design.md)
// ---------------------------------------------------------------------------------------------

const ROOM_IDS: readonly RoomId[] = ['lamp-stair', 'tinkers-yard', 'boiler-loft'];
const HEIGHTS: readonly Height[] = ['short', 'normal', 'tall'];
const ITEM_IDS: readonly ItemId[] = ['wire', 'magnet', 'magline', 'handwheel', 'oilcan', 'bulb'];
const FLAG_IDS: readonly FlagId[] = [
  'wire.taken',
  'magnet.taken',
  'oilcan.taken',
  'grate.fished',
  'keeper.oiled',
  'manifold.wheelFitted',
  'steam.on',
  'circuit.closed',
  'lamp.bulbFitted',
];
const MINI_GAME_IDS: readonly MiniGameId[] = ['valve-manifold', 'contact-board'];
const BOARD_INDICES: Four<BoardIndex> = [0, 1, 2, 3];

/** Hotspots in the slice note's table order, with their room and the height the note asks for. */
const HOTSPOT_TABLE: readonly { readonly id: InteractionHotspotId; readonly room: RoomId; readonly height: Height }[] = [
  { id: 'r1.wire', room: 'lamp-stair', height: 'tall' },
  { id: 'r1.grate', room: 'lamp-stair', height: 'short' },
  { id: 'r1.lamp', room: 'lamp-stair', height: 'tall' },
  { id: 'r2.cart', room: 'tinkers-yard', height: 'short' },
  { id: 'r2.keeper', room: 'tinkers-yard', height: 'normal' },
  { id: 'r2.bulbcase', room: 'tinkers-yard', height: 'normal' },
  { id: 'r2.vent', room: 'tinkers-yard', height: 'tall' },
  { id: 'r2.fuseboard', room: 'tinkers-yard', height: 'normal' },
  { id: 'r3.shelf', room: 'boiler-loft', height: 'tall' },
  { id: 'r3.manifold', room: 'boiler-loft', height: 'normal' },
];

const FLIT_HOTSPOT_IDS: readonly FlitHotspotId[] = ['r2.cart', 'r2.keeper', 'r2.fuseboard', 'r3.shelf', 'r3.manifold'];

const EXIT_TABLE: Readonly<Record<ExitId, { readonly from: RoomId; readonly to: RoomId }>> = {
  'r1.east': { from: 'lamp-stair', to: 'tinkers-yard' },
  'r2.west': { from: 'tinkers-yard', to: 'lamp-stair' },
  'r2.east': { from: 'tinkers-yard', to: 'boiler-loft' },
  'r3.west': { from: 'boiler-loft', to: 'tinkers-yard' },
};
const EXIT_IDS = Object.keys(EXIT_TABLE) as ExitId[];

const LOW_ZONE_ROOM: Readonly<Record<LowZoneId, RoomId>> = { 'r3.leak': 'boiler-loft' };

const PICKUPS: Readonly<Partial<Record<InteractionHotspotId, { readonly item: ItemId; readonly flag: FlagId }>>> = {
  'r1.wire': { item: 'wire', flag: 'wire.taken' },
  'r2.cart': { item: 'magnet', flag: 'magnet.taken' },
  'r3.shelf': { item: 'oilcan', flag: 'oilcan.taken' },
};

interface ItemUse {
  readonly item: ItemId;
  readonly flag: FlagId;
  readonly reward: ItemId | null;
}

const USES: Readonly<Partial<Record<InteractionHotspotId, ItemUse>>> = {
  'r1.grate': { item: 'magline', flag: 'grate.fished', reward: 'handwheel' },
  'r3.manifold': { item: 'handwheel', flag: 'manifold.wheelFitted', reward: null },
  'r2.keeper': { item: 'oilcan', flag: 'keeper.oiled', reward: 'bulb' },
  'r1.lamp': { item: 'bulb', flag: 'lamp.bulbFitted', reward: null },
};

/** Where each panel lives and which hotspot opens it. */
const PANELS: Readonly<Record<MiniGameId, { readonly room: RoomId; readonly hotspot: InteractionHotspotId }>> = {
  'valve-manifold': { room: 'boiler-loft', hotspot: 'r3.manifold' },
  'contact-board': { room: 'tinkers-yard', hotspot: 'r2.fuseboard' },
};

/** How far short of a low zone a blocked walk stops, in design pixels. */
const LOW_ZONE_CLEARANCE = 4;
/** The slice note's floor for the contact board. */
const CONTACT_MINIMUM_TURNS = 6;

// ---------------------------------------------------------------------------------------------
// Depth, low zones, reach, walking
// ---------------------------------------------------------------------------------------------

export const depthScaleAt: DepthScaleAt = (feetY, band) => {
  const span = band.frontY - band.backY;
  if (span === 0) return DEPTH_SCALE_FRONT;
  const t = Math.max(0, Math.min(1, (band.frontY - feetY) / span));
  return DEPTH_SCALE_FRONT + (DEPTH_SCALE_BACK - DEPTH_SCALE_FRONT) * t;
};

export const lowZoneAt: LowZoneAt = (room, feet) => {
  for (const zone of room.lowZones) {
    if (pointInPolygon(feet, zone.polygon)) return zone.id;
  }
  return null;
};

export const checkReach: CheckReach = (room, pose, hotspot) => {
  const depthScale = depthScaleAt(pose.feet.y, room.depthBand);
  const shoulder: Point = { x: pose.feet.x, y: pose.feet.y - SHOULDER_HEIGHT[pose.height] * depthScale };
  const armRadius = ARM_LENGTH * depthScale;
  let block: 'stand-distance' | 'height' | 'arm-distance' | null = null;
  if (distance(pose.feet, hotspot.standPoint) > STAND_TOLERANCE) block = 'stand-distance';
  else if (hotspot.acceptedHeights && !hotspot.acceptedHeights.includes(pose.height)) block = 'height';
  else if (distance(shoulder, hotspot.grabPoint) > armRadius) block = 'arm-distance';
  return { shoulder, armRadius, depthScale, block };
};

export const planWalk: PlanWalk = (room, from, to, height) => {
  const route = findPath(room.navPolygon, from, to);
  if (!route) return { kind: 'no-path' };
  if (height === 'short' || room.lowZones.length === 0) return { kind: 'complete', waypoints: route };

  // Normal height: follow the route until it first touches a low zone (its boundary included).
  const line: Point[] = [from, ...route];
  let travelled = 0;
  let entryAt: number | null = null;
  let entryZone: (typeof room.lowZones)[number] | null = null;
  for (let i = 1; i < line.length && entryZone === null; i += 1) {
    const a = line[i - 1];
    const b = line[i];
    if (!a || !b) continue;
    const length = distance(a, b);
    let firstT = Number.POSITIVE_INFINITY;
    for (const zone of room.lowZones) {
      const t = firstEntryIntoPolygon(a, b, zone.polygon);
      if (t !== null && t < firstT) {
        firstT = t;
        entryZone = zone;
      }
    }
    if (entryZone !== null) entryAt = travelled + firstT * length;
    travelled += length;
  }
  if (entryZone === null || entryAt === null) return { kind: 'complete', waypoints: route };

  // Back off along the route until the stop keeps its clearance from the zone.
  let stopAt = entryAt - LOW_ZONE_CLEARANCE;
  let stop: Point | null = null;
  while (stopAt > 0) {
    const candidate = pointAlongPath(line, stopAt);
    if (candidate && distanceToPolygonBoundary(candidate, entryZone.polygon) >= LOW_ZONE_CLEARANCE - 1e-9) {
      stop = candidate;
      break;
    }
    stopAt -= 1;
  }
  const waypoints: Point[] = [];
  if (stop) {
    let along = 0;
    for (let i = 1; i < line.length; i += 1) {
      const a = line[i - 1];
      const b = line[i];
      if (!a || !b) continue;
      along += distance(a, b);
      if (along >= stopAt) break;
      if (!samePoint(b, stop)) waypoints.push(b);
    }
    if (!samePoint(stop, from)) waypoints.push(stop);
  }
  return { kind: 'blocked-low-zone', waypoints, lowZoneId: entryZone.id };
};

// ---------------------------------------------------------------------------------------------
// Items and panels
// ---------------------------------------------------------------------------------------------

export const getRecipeResult: GetRecipeResult = (first, second) =>
  (first === 'wire' && second === 'magnet') || (first === 'magnet' && second === 'wire') ? 'magline' : null;

export const getAcceptedItem: GetAcceptedItem = (state, hotspotId) => {
  const use = USES[hotspotId];
  return use && !state.flags[use.flag] ? use.item : null;
};

export const isValveAligned: IsValveAligned = (wheels) =>
  wheels[0] === VALVE_TARGET[0] && wheels[1] === VALVE_TARGET[1] && wheels[2] === VALVE_TARGET[2];

const DIRECTIONS: Four<Direction> = ['north', 'east', 'south', 'west'];
const STEP: Readonly<Record<Direction, { readonly row: number; readonly column: number }>> = {
  north: { row: -1, column: 0 },
  east: { row: 0, column: 1 },
  south: { row: 1, column: 0 },
  west: { row: 0, column: -1 },
};
/** Open sides at rotation 0, as indices into DIRECTIONS. Each quarter-turn shifts them clockwise. */
const BASE_PORTS: Readonly<Record<BarKind, readonly number[]>> = {
  straight: [0, 2],
  elbow: [0, 1],
  tee: [0, 1, 3],
};

function hasPort(kind: BarKind, rotation: number, facing: Direction): boolean {
  const side = DIRECTIONS.indexOf(facing);
  return BASE_PORTS[kind].some((port) => (port + rotation) % 4 === side);
}

function opposite(facing: Direction): Direction {
  return DIRECTIONS[(DIRECTIONS.indexOf(facing) + 2) % 4] ?? facing;
}

function four<T>(make: (index: BoardIndex) => T): Four<T> {
  return [make(0), make(1), make(2), make(3)];
}

function grid4<T>(make: (row: BoardIndex, column: BoardIndex) => T): Grid4<T> {
  return four((row) => four((column) => make(row, column)));
}

function isBoardIndex(value: unknown): value is BoardIndex {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

export const traceContactBoard: TraceContactBoard = (layout, rotations) => {
  const open = (row: number, column: number, facing: Direction): boolean => {
    const tile = layout.tiles[row]?.[column];
    const rotation = rotations[row]?.[column];
    return tile !== undefined && rotation !== undefined && hasPort(tile.kind, rotation, facing);
  };

  const powered: BoardCell[] = [];
  const { source, terminal } = layout;
  if (!open(source.row, source.column, source.facing)) return { powered, terminalPowered: false };

  const seen = new Set<number>([source.row * 4 + source.column]);
  powered.push({ row: source.row, column: source.column });
  // Breadth-first, so `powered` is in the order the current spreads from the source.
  for (let head = 0; head < powered.length; head += 1) {
    const cell = powered[head];
    if (!cell) continue;
    for (const facing of DIRECTIONS) {
      if (!open(cell.row, cell.column, facing)) continue;
      const row = cell.row + STEP[facing].row;
      const column = cell.column + STEP[facing].column;
      if (!isBoardIndex(row) || !isBoardIndex(column) || seen.has(row * 4 + column)) continue;
      if (!open(row, column, opposite(facing))) continue;
      seen.add(row * 4 + column);
      powered.push({ row, column });
    }
  }
  const terminalPowered =
    seen.has(terminal.row * 4 + terminal.column) && open(terminal.row, terminal.column, terminal.facing);
  return { powered, terminalPowered };
};

/**
 * Fewest clockwise quarter-turns that close the circuit from the layout's starting rotations, or
 * null when no arrangement can. Any solved board contains a simple chain of bars from the source
 * to the terminal, and bars off that chain never need to move, so it is enough to search chains.
 */
function minimumContactTurns(layout: ContactBoardLayout): number | null {
  const turnsFor = (tile: ContactTile, entry: Direction, exit: Direction): number | null => {
    for (let turns = 0; turns < 4; turns += 1) {
      const rotation = (tile.initialRotation + turns) % 4;
      if (hasPort(tile.kind, rotation, entry) && hasPort(tile.kind, rotation, exit)) return turns;
    }
    return null;
  };

  let best: number | null = null;
  const visited = new Set<number>();
  const walk = (row: number, column: number, entry: Direction, spent: number): void => {
    if (best !== null && spent >= best) return;
    const tile = layout.tiles[row]?.[column];
    if (!tile) return;
    const key = row * 4 + column;
    if (visited.has(key)) return;
    visited.add(key);
    if (row === layout.terminal.row && column === layout.terminal.column) {
      const turns = turnsFor(tile, entry, layout.terminal.facing);
      if (turns !== null && (best === null || spent + turns < best)) best = spent + turns;
    }
    for (const exit of DIRECTIONS) {
      if (exit === entry) continue;
      const turns = turnsFor(tile, entry, exit);
      if (turns === null) continue;
      walk(row + STEP[exit].row, column + STEP[exit].column, opposite(exit), spent + turns);
    }
    visited.delete(key);
  };
  walk(layout.source.row, layout.source.column, layout.source.facing, 0);
  return best;
}

// ---------------------------------------------------------------------------------------------
// Derived state
// ---------------------------------------------------------------------------------------------

export const isLampLit: IsLampLit = (state) => state.flags['circuit.closed'] && state.flags['lamp.bulbFitted'];

export const shouldPlayEnding: ShouldPlayEnding = (state) =>
  isLampLit(state) && state.tock.roomId === 'lamp-stair' && state.miniGames.active === null && !state.endingSeen;

/** Whether the hotspot's next step can be done now (slice rule 9, in the note's table order). */
function flitStepOpen(state: GameState, hotspotId: FlitHotspotId): boolean {
  const { flags, inventory } = state;
  switch (hotspotId) {
    case 'r2.cart':
      return !flags['magnet.taken'];
    case 'r2.keeper':
      return !flags['keeper.oiled'] && inventory.includes('oilcan');
    case 'r2.fuseboard':
      return flags['steam.on'] && !flags['circuit.closed'];
    case 'r3.shelf':
      return !flags['oilcan.taken'];
    case 'r3.manifold':
      return !flags['steam.on'] && (flags['manifold.wheelFitted'] || inventory.includes('handwheel'));
  }
}

export const getFlitPerch: GetFlitPerch = (state, room) => {
  for (const hotspotId of FLIT_HOTSPOT_IDS) {
    if (!flitStepOpen(state, hotspotId)) continue;
    for (const hotspot of room.hotspots) {
      if (hotspot.id === hotspotId && 'flitPerch' in hotspot) return { hotspotId, anchor: hotspot.flitPerch };
    }
  }
  return null;
};

export const getTier1Hint: GetTier1Hint = (state) => {
  if (isLampLit(state)) return null;
  const { flags, inventory } = state;
  switch (state.tock.roomId) {
    case 'lamp-stair':
      if (!flags['grate.fished']) return inventory.includes('magline') ? 'grate-fish' : 'grate-magnet-outline';
      if (!flags['lamp.bulbFitted']) return inventory.includes('bulb') ? 'lamp-fit-bulb' : 'lamp-bulb-needed';
      return flags['circuit.closed'] ? null : 'lamp-no-current';
    case 'tinkers-yard':
      if (!flags['magnet.taken']) return 'cart-magnet';
      if (!flags['keeper.oiled']) return 'keeper-oil-trade';
      if (!flags['circuit.closed']) return flags['steam.on'] ? 'fuseboard-contacts' : 'fuseboard-pressure';
      return null;
    case 'boiler-loft':
      if (!flags['oilcan.taken']) return 'shelf-oilcan';
      if (!flags['manifold.wheelFitted']) return 'manifold-wheel';
      return flags['steam.on'] ? null : 'manifold-gauges';
  }
};

// ---------------------------------------------------------------------------------------------
// New game and reducer
// ---------------------------------------------------------------------------------------------

function freshFlags(): Record<FlagId, boolean> {
  return {
    'wire.taken': false,
    'magnet.taken': false,
    'oilcan.taken': false,
    'grate.fished': false,
    'keeper.oiled': false,
    'manifold.wheelFitted': false,
    'steam.on': false,
    'circuit.closed': false,
    'lamp.bulbFitted': false,
  };
}

function initialRotations(layout: ContactBoardLayout): Grid4<QuarterTurn> {
  return grid4((row, column) => layout.tiles[row][column].initialRotation);
}

export const createGameState: CreateGameState = (manifest) => ({
  tock: {
    roomId: manifest.start.roomId,
    feet: { x: manifest.start.feet.x, y: manifest.start.feet.y },
    height: 'normal',
  },
  inventory: [],
  flags: freshFlags(),
  miniGames: {
    active: null,
    valveWheels: [0, 0, 0],
    contactRotations: initialRotations(manifest.contactBoard),
  },
  endingSeen: false,
});

/** A pose Tock may legally hold: on the room's nav polygon, and short if inside a low zone. */
function isLegalPose(manifest: SliceManifest, pose: TockPose): boolean {
  const room = manifest.rooms[pose.roomId];
  if (!room) return false;
  if (!HEIGHTS.includes(pose.height)) return false;
  if (!Number.isFinite(pose.feet.x) || !Number.isFinite(pose.feet.y)) return false;
  if (!pointInPolygon(pose.feet, room.navPolygon)) return false;
  return pose.height === 'short' || lowZoneAt(room, pose.feet) === null;
}

/** The hotspot in Tock's current room when he can touch it right now, else null. */
function reachableHotspot(
  state: GameState,
  manifest: SliceManifest,
  hotspotId: InteractionHotspotId,
): HotspotManifest | null {
  const room = manifest.rooms[state.tock.roomId];
  const hotspot = room.hotspots.find((candidate) => candidate.id === hotspotId);
  if (!hotspot) return null;
  return checkReach(room, state.tock, hotspot).block === null ? hotspot : null;
}

function withFlag(state: GameState, flag: FlagId): Readonly<Record<FlagId, boolean>> {
  return { ...state.flags, [flag]: true };
}

function withMiniGames(state: GameState, change: Partial<MiniGameState>): GameState {
  return { ...state, miniGames: { ...state.miniGames, ...change } };
}

function travelHeightOf(height: Height): TravelHeight {
  return height === 'short' ? 'short' : 'normal';
}

export const reduceGame: ReduceGame = (state, action, manifest) => {
  const { tock, flags, inventory, miniGames } = state;

  // An open panel is modal: Tock does not move or touch the room behind it.
  const worldAction =
    action.type === 'set-pose' || action.type === 'take-exit' || action.type === 'interact' || action.type === 'use';
  if (worldAction && miniGames.active !== null) return state;

  switch (action.type) {
    case 'set-pose': {
      const { pose } = action;
      if (pose.roomId !== tock.roomId || !isLegalPose(manifest, pose)) return state;
      if (pose.feet.x === tock.feet.x && pose.feet.y === tock.feet.y && pose.height === tock.height) return state;
      return {
        ...state,
        tock: { roomId: tock.roomId, feet: { x: pose.feet.x, y: pose.feet.y }, height: pose.height },
      };
    }

    case 'take-exit': {
      if (action.roomId !== tock.roomId) return state;
      const room = manifest.rooms[tock.roomId];
      const exit = room.exits.find((candidate) => candidate.id === action.exitId);
      if (!exit) return state;
      const arrival = manifest.rooms[exit.destination]?.arrivals[exit.id];
      if (!arrival) return state;
      const height = travelHeightOf(tock.height);
      if (action.mode === 'walk') {
        // The walk has already happened in the engine; commit only from the exit's stand-point.
        if (distance(tock.feet, exit.standPoint) > STAND_TOLERANCE) return state;
      } else if (action.mode === 'skip') {
        if (planWalk(room, tock.feet, exit.standPoint, height).kind !== 'complete') return state;
      } else {
        return state;
      }
      const pose: TockPose = { roomId: exit.destination, feet: { x: arrival.x, y: arrival.y }, height };
      if (!isLegalPose(manifest, pose)) return state;
      return { ...state, tock: pose };
    }

    case 'interact': {
      if (!reachableHotspot(state, manifest, action.hotspotId)) return state;
      const pickup = PICKUPS[action.hotspotId];
      if (pickup) {
        if (flags[pickup.flag] || inventory.includes(pickup.item) || inventory.length >= INVENTORY_SLOTS) return state;
        return { ...state, inventory: [...inventory, pickup.item], flags: withFlag(state, pickup.flag) };
      }
      if (action.hotspotId === 'r2.fuseboard' && flags['steam.on'] && !flags['circuit.closed']) {
        return withMiniGames(state, { active: 'contact-board' });
      }
      if (action.hotspotId === 'r3.manifold' && flags['manifold.wheelFitted'] && !flags['steam.on']) {
        return withMiniGames(state, { active: 'valve-manifold' });
      }
      return state;
    }

    case 'use': {
      const use = USES[action.hotspotId];
      if (!use || use.item !== action.itemId) return state;
      if (getAcceptedItem(state, action.hotspotId) !== action.itemId) return state;
      if (!inventory.includes(action.itemId)) return state;
      if (!reachableHotspot(state, manifest, action.hotspotId)) return state;
      // Consumption, reward and flag commit together. The gap closes; a reward takes the next slot.
      const remaining = inventory.filter((item) => item !== action.itemId);
      return {
        ...state,
        inventory: use.reward ? [...remaining, use.reward] : remaining,
        flags: withFlag(state, use.flag),
      };
    }

    case 'combine': {
      const result = getRecipeResult(action.first, action.second);
      const firstSlot = inventory.indexOf(action.first);
      const secondSlot = inventory.indexOf(action.second);
      if (result === null || firstSlot === -1 || secondSlot === -1 || firstSlot === secondSlot) return state;
      const keep = Math.min(firstSlot, secondSlot);
      const drop = Math.max(firstSlot, secondSlot);
      const combined: ItemId[] = [];
      inventory.forEach((item, slot) => {
        if (slot === keep) combined.push(result);
        else if (slot !== drop) combined.push(item);
      });
      return { ...state, inventory: combined };
    }

    case 'close-panel':
      return miniGames.active === action.panel ? withMiniGames(state, { active: null }) : state;

    case 'turn-valve': {
      if (miniGames.active !== 'valve-manifold') return state;
      if (action.wheel !== 0 && action.wheel !== 1 && action.wheel !== 2) return state;
      const wheels: [QuarterTurn, QuarterTurn, QuarterTurn] = [
        miniGames.valveWheels[0],
        miniGames.valveWheels[1],
        miniGames.valveWheels[2],
      ];
      wheels[action.wheel] = ((wheels[action.wheel] + 1) % 4) as QuarterTurn;
      return withMiniGames(state, { valveWheels: wheels });
    }

    case 'valve-settled': {
      if (miniGames.active !== 'valve-manifold' || !isValveAligned(miniGames.valveWheels)) return state;
      // The latch: the flag and the cleared overlay land in one update, wheels left at the target.
      return { ...state, flags: withFlag(state, 'steam.on'), miniGames: { ...miniGames, active: null } };
    }

    case 'turn-contact': {
      if (miniGames.active !== 'contact-board') return state;
      const { cell } = action;
      if (!isBoardIndex(cell.row) || !isBoardIndex(cell.column)) return state;
      const contactRotations = grid4((row, column) => {
        const rotation = miniGames.contactRotations[row][column];
        return row === cell.row && column === cell.column ? (((rotation + 1) % 4) as QuarterTurn) : rotation;
      });
      if (traceContactBoard(manifest.contactBoard, contactRotations).terminalPowered) {
        return {
          ...state,
          flags: withFlag(state, 'circuit.closed'),
          miniGames: { ...miniGames, contactRotations, active: null },
        };
      }
      return withMiniGames(state, { contactRotations });
    }

    case 'ending-seen':
      return shouldPlayEnding(state) ? { ...state, endingSeen: true } : state;
  }
  return state;
};

// ---------------------------------------------------------------------------------------------
// Save and load
// ---------------------------------------------------------------------------------------------

export const makeSave: MakeSave = (state) => ({ version: 1, state });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isQuarterTurn(value: unknown): value is QuarterTurn {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function isOneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

/** Shape check only. Returns a freshly built state, or null. */
function parseState(value: unknown): GameState | null {
  if (!isRecord(value)) return null;

  const { tock, inventory, flags, miniGames, endingSeen } = value;
  if (!isRecord(tock) || !isRecord(tock.feet)) return null;
  const { x, y } = tock.feet;
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (!isOneOf(tock.roomId, ROOM_IDS) || !isOneOf(tock.height, HEIGHTS)) return null;

  if (!Array.isArray(inventory) || inventory.length > INVENTORY_SLOTS) return null;
  const items: ItemId[] = [];
  for (const item of inventory as unknown[]) {
    if (!isOneOf(item, ITEM_IDS) || items.includes(item)) return null;
    items.push(item);
  }

  if (!isRecord(flags)) return null;
  const parsedFlags = freshFlags();
  for (const flag of FLAG_IDS) {
    const flagValue = flags[flag];
    if (typeof flagValue !== 'boolean') return null;
    parsedFlags[flag] = flagValue;
  }

  if (!isRecord(miniGames)) return null;
  const { active, valveWheels, contactRotations } = miniGames;
  if (active !== null && !isOneOf(active, MINI_GAME_IDS)) return null;
  if (!Array.isArray(valveWheels) || valveWheels.length !== 3) return null;
  const [wheelA, wheelB, wheelC] = valveWheels as unknown[];
  if (!isQuarterTurn(wheelA) || !isQuarterTurn(wheelB) || !isQuarterTurn(wheelC)) return null;
  if (!Array.isArray(contactRotations) || contactRotations.length !== 4) return null;
  const rows: QuarterTurn[][] = [];
  for (const row of contactRotations as unknown[]) {
    if (!Array.isArray(row) || row.length !== 4) return null;
    const cells: QuarterTurn[] = [];
    for (const cell of row as unknown[]) {
      if (!isQuarterTurn(cell)) return null;
      cells.push(cell);
    }
    rows.push(cells);
  }

  if (typeof endingSeen !== 'boolean') return null;

  return {
    tock: { roomId: tock.roomId, feet: { x, y }, height: tock.height },
    inventory: items,
    flags: parsedFlags,
    miniGames: {
      active,
      valveWheels: [wheelA, wheelB, wheelC],
      contactRotations: grid4((row, column) => rows[row]?.[column] ?? 0),
    },
    endingSeen,
  };
}

/** Whether the state could have been produced by the reducer from a new game on this manifest. */
function isConsistent(state: GameState, manifest: SliceManifest): boolean {
  const { tock, flags, inventory, miniGames } = state;
  if (!isLegalPose(manifest, tock)) return false;

  // Steps only happen in dependency order.
  const requires = (flag: FlagId, ...earlier: FlagId[]): boolean => !flags[flag] || earlier.every((id) => flags[id]);
  if (
    !requires('grate.fished', 'wire.taken', 'magnet.taken') ||
    !requires('manifold.wheelFitted', 'grate.fished') ||
    !requires('steam.on', 'manifold.wheelFitted') ||
    !requires('circuit.closed', 'steam.on') ||
    !requires('keeper.oiled', 'oilcan.taken') ||
    !requires('lamp.bulbFitted', 'keeper.oiled')
  ) {
    return false;
  }

  // Every earned, unspent item is held, and nothing else is.
  const holds = (item: ItemId): boolean => inventory.includes(item);
  const lineMade = flags['grate.fished'] || holds('magline');
  if (holds('magline') && (flags['grate.fished'] || !flags['wire.taken'] || !flags['magnet.taken'])) return false;
  if (holds('wire') !== (flags['wire.taken'] && !lineMade)) return false;
  if (holds('magnet') !== (flags['magnet.taken'] && !lineMade)) return false;
  if (holds('handwheel') !== (flags['grate.fished'] && !flags['manifold.wheelFitted'])) return false;
  if (holds('oilcan') !== (flags['oilcan.taken'] && !flags['keeper.oiled'])) return false;
  if (holds('bulb') !== (flags['keeper.oiled'] && !flags['lamp.bulbFitted'])) return false;

  // Valve: untouched before the wheel is fitted, latched at the target once the steam is on.
  const [wheelA, wheelB, wheelC] = miniGames.valveWheels;
  if (!flags['manifold.wheelFitted'] && (wheelA !== 0 || wheelB !== 0 || wheelC !== 0)) return false;
  if (flags['steam.on'] && !isValveAligned(miniGames.valveWheels)) return false;

  // Contacts: untouched before the steam is on, and closed exactly when the flag says so.
  const layout = manifest.contactBoard;
  if (!flags['steam.on']) {
    for (const row of BOARD_INDICES) {
      for (const column of BOARD_INDICES) {
        if (miniGames.contactRotations[row][column] !== layout.tiles[row][column].initialRotation) return false;
      }
    }
  } else if (traceContactBoard(layout, miniGames.contactRotations).terminalPowered !== flags['circuit.closed']) {
    return false;
  }

  // An open panel must be one that `interact` could have opened from this pose.
  if (miniGames.active !== null) {
    const panel = PANELS[miniGames.active];
    if (tock.roomId !== panel.room) return false;
    const eligible =
      miniGames.active === 'valve-manifold'
        ? flags['manifold.wheelFitted'] && !flags['steam.on']
        : flags['steam.on'] && !flags['circuit.closed'];
    if (!eligible || !reachableHotspot(state, manifest, panel.hotspot)) return false;
  }

  return !state.endingSeen || isLampLit(state);
}

export const readSave: ReadSave = (value, manifest) => {
  try {
    if (!isRecord(value)) return { kind: 'invalid' };
    const { version } = value;
    if (typeof version !== 'number' || !Number.isFinite(version)) return { kind: 'invalid' };
    if (version !== 1) return { kind: 'unsupported-version', version };
    const state = parseState(value.state);
    if (!state || !isConsistent(state, manifest)) return { kind: 'invalid' };
    return { kind: 'loaded', state };
  } catch {
    // Hostile input (throwing getters, proxies) or a broken manifest: never throw at the caller.
    return { kind: 'invalid' };
  }
};

// ---------------------------------------------------------------------------------------------
// Manifest validation
// ---------------------------------------------------------------------------------------------

function describePoint(point: Point): string {
  return `(${point.x}, ${point.y})`;
}

/** Stand-points, arrivals and the spawn: on the nav polygon and strictly outside every low zone. */
function checkStandable(room: RoomManifest, point: Point, path: string, what: string, issues: ManifestIssue[]): boolean {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    issues.push({ path, message: `${what} is not a finite point` });
    return false;
  }
  if (!pointInPolygon(point, room.navPolygon)) {
    issues.push({ path, message: `${what} ${describePoint(point)} is off the nav polygon of ${room.id}` });
    return false;
  }
  const zone = lowZoneAt(room, point);
  if (zone !== null) {
    issues.push({ path, message: `${what} ${describePoint(point)} is inside or on the edge of low zone ${zone}` });
    return false;
  }
  return true;
}

function checkPolygon(polygon: readonly Point[], path: string, issues: ManifestIssue[]): boolean {
  if (!Array.isArray(polygon) || polygon.length < 3) {
    issues.push({ path, message: 'polygon needs at least three points' });
    return false;
  }
  if (polygon.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
    issues.push({ path, message: 'polygon has a point that is not finite' });
    return false;
  }
  if (signedArea2(polygon) === 0) {
    issues.push({ path, message: 'polygon has no area' });
    return false;
  }
  return true;
}

/**
 * Whether a standing (normal-height) Tock can get from `from` to `to` without touching a low zone,
 * by flood fill over a fine grid of the nav polygon. Used to prove there is no way round a zone.
 */
function normalBypassExists(room: RoomManifest, from: Point, to: Point): boolean {
  const cell = 2;
  const xs = room.navPolygon.map((point) => point.x);
  const ys = room.navPolygon.map((point) => point.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const columns = Math.floor((Math.max(...xs) - minX) / cell) + 1;
  const rows = Math.floor((Math.max(...ys) - minY) / cell) + 1;
  const open = (column: number, row: number): boolean => {
    if (column < 0 || row < 0 || column >= columns || row >= rows) return false;
    const point = { x: minX + column * cell, y: minY + row * cell };
    return pointInPolygon(point, room.navPolygon) && lowZoneAt(room, point) === null;
  };
  const cellsNear = (point: Point): number[] => {
    const column = Math.round((point.x - minX) / cell);
    const row = Math.round((point.y - minY) / cell);
    const found: number[] = [];
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (open(column + dx, row + dy)) found.push((row + dy) * columns + column + dx);
      }
    }
    return found;
  };

  const goals = new Set(cellsNear(to));
  const queue = cellsNear(from);
  const seen = new Set(queue);
  for (let head = 0; head < queue.length; head += 1) {
    const index = queue[head];
    if (index === undefined) continue;
    if (goals.has(index)) return true;
    const column = index % columns;
    const row = Math.floor(index / columns);
    const neighbours: readonly (readonly [number, number])[] = [
      [column + 1, row],
      [column - 1, row],
      [column, row + 1],
      [column, row - 1],
    ];
    for (const [nextColumn, nextRow] of neighbours) {
      const next = nextRow * columns + nextColumn;
      if (seen.has(next) || !open(nextColumn, nextRow)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return false;
}

function validateContactBoard(layout: ContactBoardLayout, issues: ManifestIssue[]): void {
  const path = 'contactBoard';
  let shapeOk = Array.isArray(layout.tiles) && layout.tiles.length === 4;
  if (shapeOk) {
    layout.tiles.forEach((row, rowIndex) => {
      if (!Array.isArray(row) || row.length !== 4) {
        shapeOk = false;
        return;
      }
      row.forEach((tile, columnIndex) => {
        if (!isOneOf(tile?.kind, ['straight', 'elbow', 'tee'] as const) || !isQuarterTurn(tile.initialRotation)) {
          issues.push({ path: `${path}.tiles[${rowIndex}][${columnIndex}]`, message: 'tile needs a bar kind and a rotation of 0 to 3' });
          shapeOk = false;
        }
      });
    });
  }
  if (!shapeOk) {
    issues.push({ path: `${path}.tiles`, message: 'the board must be a 4×4 grid of tiles' });
    return;
  }

  for (const name of ['source', 'terminal'] as const) {
    const port = layout[name];
    if (!isBoardIndex(port.row) || !isBoardIndex(port.column) || !isOneOf(port.facing, DIRECTIONS)) {
      issues.push({ path: `${path}.${name}`, message: 'port needs a row and column of 0 to 3 and a facing' });
      return;
    }
    // An edge connection faces off the board.
    const row = port.row + STEP[port.facing].row;
    const column = port.column + STEP[port.facing].column;
    if (isBoardIndex(row) && isBoardIndex(column)) {
      issues.push({ path: `${path}.${name}`, message: `${name} faces ${port.facing} into the board instead of off its edge` });
    }
  }

  if (traceContactBoard(layout, initialRotations(layout)).terminalPowered) {
    issues.push({ path: `${path}.tiles`, message: 'the board is already solved at its starting rotations' });
    return;
  }
  const turns = minimumContactTurns(layout);
  if (turns === null) {
    issues.push({ path: `${path}.tiles`, message: 'no arrangement connects the source to the terminal' });
  } else if (turns < CONTACT_MINIMUM_TURNS) {
    issues.push({
      path: `${path}.tiles`,
      message: `the board can be solved in ${turns} turns; the slice note asks for at least ${CONTACT_MINIMUM_TURNS}`,
    });
  }
}

export const validateManifest: ValidateManifest = (manifest) => {
  const issues: ManifestIssue[] = [];
  const usableRooms = new Set<RoomId>();

  // Rooms, polygons, depth bands and low zones.
  for (const roomId of ROOM_IDS) {
    const path = `rooms.${roomId}`;
    const room = manifest.rooms[roomId];
    if (!room) {
      issues.push({ path, message: 'room is missing' });
      continue;
    }
    if (room.id !== roomId) issues.push({ path: `${path}.id`, message: `room is filed under ${roomId} but its id is ${room.id}` });
    const navOk = checkPolygon(room.navPolygon, `${path}.navPolygon`, issues);
    if (!(room.depthBand.frontY > room.depthBand.backY)) {
      issues.push({ path: `${path}.depthBand`, message: 'frontY must be below backY on screen (a larger Y)' });
    }
    let zonesOk = true;
    room.lowZones.forEach((zone, index) => {
      const zonePath = `${path}.lowZones[${index}]`;
      if (!checkPolygon(zone.polygon, `${zonePath}.polygon`, issues)) zonesOk = false;
      if (LOW_ZONE_ROOM[zone.id] !== roomId) {
        issues.push({ path: `${zonePath}.id`, message: `low zone ${zone.id} does not belong in ${roomId}` });
      }
      if (room.lowZones.findIndex((other) => other.id === zone.id) !== index) {
        issues.push({ path: `${zonePath}.id`, message: `low zone ${zone.id} is listed twice` });
      }
    });
    if (navOk && zonesOk) usableRooms.add(roomId);
  }
  for (const zoneId of Object.keys(LOW_ZONE_ROOM) as LowZoneId[]) {
    const roomId = LOW_ZONE_ROOM[zoneId];
    if (manifest.rooms[roomId] && !manifest.rooms[roomId].lowZones.some((zone) => zone.id === zoneId)) {
      issues.push({ path: `rooms.${roomId}.lowZones`, message: `low zone ${zoneId} is missing` });
    }
  }

  // Hotspots: right room, listed once, standable stand-point, reachable at the height the note asks for.
  for (const roomId of ROOM_IDS) {
    const room = manifest.rooms[roomId];
    if (!room) continue;
    room.hotspots.forEach((hotspot, index) => {
      const path = `rooms.${roomId}.hotspots[${index}]`;
      const entry = HOTSPOT_TABLE.find((row) => row.id === hotspot.id);
      if (!entry) {
        issues.push({ path: `${path}.id`, message: `${String(hotspot.id)} is not an interaction hotspot (low zones and exits have their own lists)` });
        return;
      }
      if (entry.room !== roomId) issues.push({ path: `${path}.id`, message: `${hotspot.id} belongs in ${entry.room}, not ${roomId}` });
      if (room.hotspots.findIndex((other) => other.id === hotspot.id) !== index) {
        issues.push({ path: `${path}.id`, message: `${hotspot.id} is listed twice` });
      }
      checkPolygon(hotspot.hitArea, `${path}.hitArea`, issues);
      if (!Number.isFinite(hotspot.grabPoint.x) || !Number.isFinite(hotspot.grabPoint.y)) {
        issues.push({ path: `${path}.grabPoint`, message: 'grab point is not a finite point' });
      }
      const heights: readonly Height[] = hotspot.acceptedHeights ?? HEIGHTS;
      if (heights.length === 0 || heights.some((height) => !HEIGHTS.includes(height))) {
        issues.push({ path: `${path}.acceptedHeights`, message: 'accepted heights must be a non-empty list of short, normal or tall' });
      }
      if ((FLIT_HOTSPOT_IDS as readonly string[]).includes(hotspot.id) && !('flitPerch' in hotspot && hotspot.flitPerch)) {
        issues.push({ path: `${path}.flitPerch`, message: `${hotspot.id} needs a perch anchor for Flit` });
      }
      if (!usableRooms.has(roomId)) return;
      if (!checkStandable(room, hotspot.standPoint, `${path}.standPoint`, `stand-point of ${hotspot.id}`, issues)) return;
      const reaching = heights.filter(
        (height) => checkReach(room, { roomId, feet: hotspot.standPoint, height }, hotspot).block === null,
      );
      if (reaching.length === 0) {
        const tried = heights
          .map((height) => {
            const reach = checkReach(room, { roomId, feet: hotspot.standPoint, height }, hotspot);
            return `${height}: ${distance(reach.shoulder, hotspot.grabPoint).toFixed(1)} px from the shoulder with a ${reach.armRadius.toFixed(1)} px arm`;
          })
          .join('; ');
        issues.push({ path, message: `${hotspot.id} cannot be reached from its stand-point at any accepted height (${tried})` });
      } else if (!reaching.includes(entry.height)) {
        issues.push({ path, message: `${hotspot.id} should be reachable at ${entry.height} (slice note) but only ${reaching.join(', ')} reaches it` });
      }
    });
    for (const entry of HOTSPOT_TABLE) {
      if (entry.room === roomId && !room.hotspots.some((hotspot) => hotspot.id === entry.id)) {
        issues.push({ path: `rooms.${roomId}.hotspots`, message: `hotspot ${entry.id} is missing` });
      }
    }
  }

  // Exits and their arrivals in the destination room.
  for (const roomId of ROOM_IDS) {
    const room = manifest.rooms[roomId];
    if (!room) continue;
    room.exits.forEach((exit, index) => {
      const path = `rooms.${roomId}.exits[${index}]`;
      const entry = EXIT_TABLE[exit.id] as (typeof EXIT_TABLE)[ExitId] | undefined;
      if (!entry) {
        issues.push({ path: `${path}.id`, message: `${String(exit.id)} is not an exit id` });
        return;
      }
      if (entry.from !== roomId) issues.push({ path: `${path}.id`, message: `${exit.id} belongs in ${entry.from}, not ${roomId}` });
      if (exit.destination !== entry.to) {
        issues.push({ path: `${path}.destination`, message: `${exit.id} must lead to ${entry.to}, not ${String(exit.destination)}` });
      }
      if (room.exits.findIndex((other) => other.id === exit.id) !== index) {
        issues.push({ path: `${path}.id`, message: `${exit.id} is listed twice` });
      }
      checkPolygon(exit.hitArea, `${path}.hitArea`, issues);
      if (usableRooms.has(roomId)) checkStandable(room, exit.standPoint, `${path}.standPoint`, `stand-point of ${exit.id}`, issues);
    });
    for (const exitId of EXIT_IDS) {
      const entry = EXIT_TABLE[exitId];
      if (entry.from === roomId && !room.exits.some((exit) => exit.id === exitId)) {
        issues.push({ path: `rooms.${roomId}.exits`, message: `exit ${exitId} is missing` });
      }
      // An arrival is filed in the destination room under the exit used to get there.
      const arrival = room.arrivals[exitId];
      const path = `rooms.${roomId}.arrivals.${exitId}`;
      if (entry.to === roomId) {
        if (!arrival) issues.push({ path, message: `arrival point for ${exitId} is missing` });
        else if (usableRooms.has(roomId)) checkStandable(room, arrival, path, `arrival for ${exitId}`, issues);
      } else if (arrival) {
        issues.push({ path, message: `${exitId} leads to ${entry.to}, so its arrival does not belong in ${roomId}` });
      }
    }
    for (const key of Object.keys(room.arrivals)) {
      if (!(EXIT_IDS as readonly string[]).includes(key)) {
        issues.push({ path: `rooms.${roomId}.arrivals.${key}`, message: `${key} is not an exit id` });
      }
    }
  }

  // New-game spawn.
  const startRoom = manifest.rooms[manifest.start.roomId] as RoomManifest | undefined;
  if (manifest.start.roomId !== 'lamp-stair' || !startRoom) {
    issues.push({ path: 'start.roomId', message: 'a new game starts in lamp-stair' });
  } else if (usableRooms.has(startRoom.id)) {
    checkStandable(startRoom, manifest.start.feet, 'start.feet', 'new-game spawn', issues);
  }

  // Routes. Skipped once the geometry above is already wrong, to avoid a pile of follow-on issues.
  if (issues.length === 0) {
    for (const roomId of ROOM_IDS) {
      const room = manifest.rooms[roomId];
      const entries: { readonly name: string; readonly point: Point }[] = [];
      for (const exitId of EXIT_IDS) {
        const arrival = room.arrivals[exitId];
        if (arrival) entries.push({ name: `arrival for ${exitId}`, point: arrival });
      }
      if (manifest.start.roomId === roomId) entries.push({ name: 'new-game spawn', point: manifest.start.feet });
      const targets: { readonly name: string; readonly point: Point; readonly path: string; readonly beyondLeak: boolean }[] = [
        ...room.hotspots.map((hotspot, index) => ({
          name: hotspot.id,
          point: hotspot.standPoint,
          path: `rooms.${roomId}.hotspots[${index}].standPoint`,
          // Slice rule 8: the manifold is the one stand-point a standing Tock must not reach.
          beyondLeak: hotspot.id === 'r3.manifold',
        })),
        ...room.exits.map((exit, index) => ({
          name: exit.id,
          point: exit.standPoint,
          path: `rooms.${roomId}.exits[${index}].standPoint`,
          beyondLeak: false,
        })),
      ];

      for (const entry of entries) {
        for (const target of targets) {
          // Crouched, everything connects in both directions.
          for (const [from, to, label] of [
            [entry.point, target.point, `from the ${entry.name} to ${target.name}`],
            [target.point, entry.point, `from ${target.name} back to the ${entry.name}`],
          ] as const) {
            if (planWalk(room, from, to, 'short').kind !== 'complete') {
              issues.push({ path: target.path, message: `no short route ${label}` });
            }
          }
          const standing = planWalk(room, entry.point, target.point, 'normal');
          if (!target.beyondLeak) {
            if (standing.kind !== 'complete') {
              issues.push({
                path: target.path,
                message: `a standing Tock cannot walk from the ${entry.name} to ${target.name} (${standing.kind}); only the manifold may sit beyond a low zone`,
              });
            }
          } else if (standing.kind !== 'blocked-low-zone' || standing.lowZoneId !== 'r3.leak') {
            issues.push({
              path: target.path,
              message: `${target.name} must sit beyond r3.leak, but a standing walk from the ${entry.name} ends as ${standing.kind}`,
            });
          } else if (normalBypassExists(room, entry.point, target.point)) {
            issues.push({
              path: `rooms.${roomId}.lowZones`,
              message: `a standing Tock can walk round r3.leak from the ${entry.name} to ${target.name}`,
            });
          }
        }
      }

      // The way home from beyond the leak: blocked standing, open crouched.
      for (const target of targets.filter((candidate) => candidate.beyondLeak)) {
        for (const exit of room.exits) {
          const back = planWalk(room, target.point, exit.standPoint, 'normal');
          if (back.kind !== 'blocked-low-zone') {
            issues.push({
              path: target.path,
              message: `a standing walk from ${target.name} back to ${exit.id} should stop at r3.leak but ends as ${back.kind}`,
            });
          }
          if (planWalk(room, target.point, exit.standPoint, 'short').kind !== 'complete') {
            issues.push({ path: target.path, message: `no short route from ${target.name} back to ${exit.id}` });
          }
        }
      }
    }
  }

  validateContactBoard(manifest.contactBoard, issues);
  return issues;
};
