import { planWalk, reduceGame, referenceContactBoardLayout } from '../src/state';
import type {
  BoardCell,
  ExitId,
  ExitManifest,
  GameAction,
  GameState,
  Height,
  HotspotGeometry,
  HotspotManifest,
  InteractionHotspotId,
  Point,
  Polygon,
  RoomManifest,
  SliceManifest,
} from '../src/types/game';

export function feet(x: number, y = 850): Point {
  return { x, y };
}

export function rect(left: number, top: number, right: number, bottom: number): Polygon {
  return [feet(left, top), feet(right, top), feet(right, bottom), feet(left, bottom)];
}

function hotspotGeometry(x: number, height: Height): HotspotGeometry {
  const shoulders = { short: 70, normal: 150, tall: 290 };
  const y = 850 - shoulders[height] * 0.86;
  return {
    standPoint: feet(x),
    grabPoint: feet(x, y),
    hitArea: rect(x - 25, y - 25, x + 25, y + 25),
    acceptedHeights: [height],
  };
}

function exitGeometry(x: number): Pick<ExitManifest, 'standPoint' | 'hitArea'> {
  return { standPoint: feet(x), hitArea: rect(x - 30, 750, x + 30, 900) };
}

export function makeSliceManifest(): SliceManifest {
  const layout = {
    navPolygon: rect(80, 700, 1840, 1000),
    depthBand: { frontY: 1000, backY: 700 },
    lowZones: [],
  } satisfies Pick<RoomManifest, 'navPolygon' | 'depthBand' | 'lowZones'>;

  return {
    start: { roomId: 'lamp-stair', feet: feet(200) },
    contactBoard: referenceContactBoardLayout,
    rooms: {
      'lamp-stair': {
        ...layout,
        id: 'lamp-stair',
        hotspots: [
          { id: 'r1.wire', ...hotspotGeometry(430, 'tall') },
          { id: 'r1.grate', ...hotspotGeometry(680, 'short') },
          { id: 'r1.lamp', ...hotspotGeometry(900, 'tall') },
        ],
        exits: [{ id: 'r1.east', destination: 'tinkers-yard', ...exitGeometry(1740) }],
        arrivals: { 'r2.west': feet(1670) },
      },
      'tinkers-yard': {
        ...layout,
        id: 'tinkers-yard',
        hotspots: [
          { id: 'r2.cart', ...hotspotGeometry(430, 'short'), flitPerch: feet(480, 760) },
          { id: 'r2.keeper', ...hotspotGeometry(680, 'normal'), flitPerch: feet(730, 690) },
          { id: 'r2.bulbcase', ...hotspotGeometry(910, 'normal') },
          { id: 'r2.vent', ...hotspotGeometry(1140, 'tall') },
          { id: 'r2.fuseboard', ...hotspotGeometry(1410, 'normal'), flitPerch: feet(1460, 690) },
        ],
        exits: [
          { id: 'r2.west', destination: 'lamp-stair', ...exitGeometry(140) },
          { id: 'r2.east', destination: 'boiler-loft', ...exitGeometry(1740) },
        ],
        arrivals: { 'r1.east': feet(210), 'r3.west': feet(1670) },
      },
      'boiler-loft': {
        ...layout,
        id: 'boiler-loft',
        lowZones: [{ id: 'r3.leak', polygon: rect(1000, 700, 1120, 1000) }],
        hotspots: [
          { id: 'r3.shelf', ...hotspotGeometry(490, 'tall'), flitPerch: feet(540, 570) },
          { id: 'r3.manifold', ...hotspotGeometry(1430, 'normal'), flitPerch: feet(1480, 690) },
        ],
        exits: [{ id: 'r3.west', destination: 'tinkers-yard', ...exitGeometry(140) }],
        arrivals: { 'r2.east': feet(200) },
      },
    },
  };
}

export function setHeight(state: GameState, height: Height, manifest: SliceManifest): GameState {
  if (state.tock.height !== 'normal' && height !== 'normal' && state.tock.height !== height) {
    state = setHeight(state, 'normal', manifest);
  }
  return reduceGame(state, { type: 'set-pose', pose: { ...state.tock, height } }, manifest);
}

export function walkTo(state: GameState, destination: Point, manifest: SliceManifest): GameState {
  if (state.tock.feet.x === destination.x && state.tock.feet.y === destination.y) return state;

  const room = manifest.rooms[state.tock.roomId];
  if (state.tock.height === 'tall') state = setHeight(state, 'normal', manifest);
  const height = state.tock.height === 'short' ? 'short' : 'normal';
  let plan = planWalk(room, state.tock.feet, destination, height);
  if (plan.kind === 'blocked-low-zone') {
    state = setHeight(state, 'short', manifest);
    plan = planWalk(room, state.tock.feet, destination, 'short');
  }
  if (plan.kind !== 'complete') throw new Error(`No legal route in ${room.id}`);

  for (const waypoint of plan.waypoints) {
    state = reduceGame(state, { type: 'set-pose', pose: { ...state.tock, feet: waypoint } }, manifest);
    if (state.tock.feet.x !== waypoint.x || state.tock.feet.y !== waypoint.y) {
      throw new Error(`Reducer rejected a legal waypoint in ${room.id}`);
    }
  }
  if (state.tock.feet.x !== destination.x || state.tock.feet.y !== destination.y) {
    throw new Error(`Walk plan never arrived in ${room.id}`);
  }
  return state;
}

export function atHotspot(
  state: GameState,
  hotspotId: InteractionHotspotId,
  manifest: SliceManifest,
): GameState {
  const hotspot: HotspotManifest | undefined = manifest.rooms[state.tock.roomId].hotspots
    .find(({ id }) => id === hotspotId);
  if (!hotspot) throw new Error(`Hotspot ${hotspotId} is missing from ${state.tock.roomId}`);
  return setHeight(walkTo(state, hotspot.standPoint, manifest), hotspot.acceptedHeights?.[0] ?? 'normal', manifest);
}

export function takeExit(state: GameState, exitId: ExitId, manifest: SliceManifest): GameState {
  const roomId = state.tock.roomId;
  const exit = manifest.rooms[roomId].exits.find(({ id }) => id === exitId);
  if (!exit) throw new Error(`Exit ${exitId} is missing from ${roomId}`);

  const ended = reduceGame(walkTo(state, exit.standPoint, manifest), { type: 'take-exit', roomId, exitId, mode: 'walk' }, manifest);
  if (ended.tock.roomId !== exit.destination) throw new Error(`Walking through ${exitId} did not transfer rooms`);
  return ended;
}

export function actAtHotspot(
  state: GameState,
  action: Extract<GameAction, { hotspotId: InteractionHotspotId }>,
  manifest: SliceManifest,
): GameState {
  return reduceGame(atHotspot(state, action.hotspotId, manifest), action, manifest);
}

export const contactSolution: readonly BoardCell[] = [
  { row: 1, column: 0 },
  { row: 2, column: 0 },
  { row: 2, column: 1 },
  { row: 1, column: 1 },
  { row: 1, column: 2 },
  { row: 2, column: 3 },
];
