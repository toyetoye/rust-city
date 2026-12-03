import type {
  BarKind, ContactBoardLayout, Direction, ExitId, Height, InteractionHotspotId, ManifestIssue,
  Point, QuarterTurn, RoomId, RoomManifest, ValidateManifest,
} from '../types/game';
import { checkReach, isFinitePoint, isPointOnNav, isSimplePolygon, lowZoneAt, planWalk } from './geometry';
import { contactPorts } from './minigames';

const roomIds = ['lamp-stair', 'tinkers-yard', 'boiler-loft'] as const;
const heights = ['short', 'normal', 'tall'] as const;
const directions = ['north', 'east', 'south', 'west'] as const;
const rotations = [0, 1, 2, 3] as const;
const barKinds: readonly BarKind[] = ['straight', 'elbow', 'tee'];

const hotspotsByRoom: Readonly<Record<RoomId, readonly InteractionHotspotId[]>> = {
  'lamp-stair': ['r1.wire', 'r1.grate', 'r1.lamp'],
  'tinkers-yard': ['r2.cart', 'r2.keeper', 'r2.bulbcase', 'r2.vent', 'r2.fuseboard'],
  'boiler-loft': ['r3.shelf', 'r3.manifold'],
};

const hotspotHeights: Readonly<Record<InteractionHotspotId, Height>> = {
  'r1.wire': 'tall', 'r1.grate': 'short', 'r1.lamp': 'tall',
  'r2.cart': 'short', 'r2.keeper': 'normal', 'r2.bulbcase': 'normal', 'r2.vent': 'tall', 'r2.fuseboard': 'normal',
  'r3.shelf': 'tall', 'r3.manifold': 'normal',
};

const perchHotspots: readonly InteractionHotspotId[] = [
  'r2.cart', 'r2.keeper', 'r2.fuseboard', 'r3.shelf', 'r3.manifold',
];

const exitsByRoom: Readonly<Record<RoomId, readonly ExitId[]>> = {
  'lamp-stair': ['r1.east'], 'tinkers-yard': ['r2.west', 'r2.east'], 'boiler-loft': ['r3.west'],
};

const destinationRooms: Readonly<Record<ExitId, RoomId>> = {
  'r1.east': 'tinkers-yard', 'r2.west': 'lamp-stair', 'r2.east': 'boiler-loft', 'r3.west': 'tinkers-yard',
};

const arrivalsByRoom: Readonly<Record<RoomId, readonly ExitId[]>> = {
  'lamp-stair': ['r2.west'], 'tinkers-yard': ['r1.east', 'r3.west'], 'boiler-loft': ['r2.east'],
};

type Report = (path: string, message: string) => void;
type AuthoredPoint = { readonly path: string; readonly point: Point | undefined };

function isArray(value: unknown): boolean {
  return Array.isArray(value);
}

function verifyIds(actual: readonly string[], expected: readonly string[], path: string, report: Report): void {
  if (actual.length !== expected.length || expected.some((id) => !actual.includes(id))) {
    report(path, `Expected exactly ${expected.length > 0 ? expected.join(', ') : 'no IDs'}.`);
  }
}

function validateRoom(room: RoomManifest, roomId: RoomId, start: Point | undefined, report: Report): void {
  const path = `rooms.${roomId}`;
  if (room.id !== roomId) report(`${path}.id`, `Expected ${roomId}.`);
  const goodNav = isSimplePolygon(room.navPolygon);
  if (!goodNav) report(`${path}.navPolygon`, 'Expected a finite, simple polygon.');
  const band = room.depthBand;
  const goodBand = band != null && Number.isFinite(band.backY) && Number.isFinite(band.frontY) && band.backY < band.frontY;
  if (!goodBand) report(`${path}.depthBand`, 'Expected finite back and front coordinates with backY < frontY.');

  if (!isArray(room.lowZones) || !isArray(room.hotspots) || !isArray(room.exits)
    || !room.arrivals || typeof room.arrivals !== 'object' || Array.isArray(room.arrivals)) {
    report(path, 'Missing hotspots, exits, low zones, or arrivals.');
    return;
  }
  const goodZones = Array.from(room.lowZones).every((zone) => zone != null && isSimplePolygon(zone.polygon));
  verifyIds(room.lowZones.map((zone) => zone?.id), roomId === 'boiler-loft' ? ['r3.leak'] : [], `${path}.lowZones`, report);
  if (!goodZones) report(`${path}.lowZones`, 'Expected finite, simple low-zone polygons.');

  const validPoint = (point: Point | undefined): point is Point => isFinitePoint(point)
    && (!goodNav || isPointOnNav(room, point)) && (!goodZones || lowZoneAt(room, point) === null);
  const verifyPoint = ({ path: pointPath, point }: AuthoredPoint) => {
    if (!validPoint(point)) report(pointPath, 'Expected a point on the navigation polygon and outside every low zone.');
  };

  const stands: AuthoredPoint[] = [];
  verifyIds(room.hotspots.map((spot) => spot?.id), hotspotsByRoom[roomId], `${path}.hotspots`, report);
  for (const hotspot of room.hotspots) {
    if (!hotspot || !hotspotsByRoom[roomId].includes(hotspot.id)) continue;
    const spotPath = `${path}.hotspots.${hotspot.id}`;
    stands.push({ path: `${spotPath}.standPoint`, point: hotspot.standPoint });
    if (!isSimplePolygon(hotspot.hitArea)) report(`${spotPath}.hitArea`, 'Expected a finite, simple hit area.');
    const goodGrab = isFinitePoint(hotspot.grabPoint);
    if (!goodGrab) report(`${spotPath}.grabPoint`, 'Expected finite grab coordinates.');
    if (perchHotspots.includes(hotspot.id) && (!('flitPerch' in hotspot) || !isFinitePoint(hotspot.flitPerch))) {
      report(`${spotPath}.flitPerch`, 'Expected a finite Flit perch.');
    }
    const accepted = hotspot.acceptedHeights;
    if (accepted !== undefined && (!Array.isArray(accepted) || accepted.length === 0
      || Array.from(accepted).some((height) => !heights.includes(height)) || new Set(accepted).size !== accepted.length)) {
      report(`${spotPath}.acceptedHeights`, 'Expected a nonempty list of distinct supported heights.');
      continue;
    }
    if (goodBand && goodGrab && isFinitePoint(hotspot.standPoint)) {
      const reachable = heights.filter((height) => checkReach(room, { roomId, feet: hotspot.standPoint, height }, hotspot).block === null);
      if (reachable.length !== 1 || reachable[0] !== hotspotHeights[hotspot.id]) {
        report(`${spotPath}.grabPoint`, `Expected reach from the stand-point at ${hotspotHeights[hotspot.id]} height only.`);
      }
    }
  }

  verifyIds(room.exits.map((exit) => exit?.id), exitsByRoom[roomId], `${path}.exits`, report);
  for (const exit of room.exits) {
    if (!exit || !exitsByRoom[roomId].includes(exit.id)) continue;
    const exitPath = `${path}.exits.${exit.id}`;
    if (exit.destination !== destinationRooms[exit.id]) report(`${exitPath}.destination`, `Expected ${destinationRooms[exit.id]}.`);
    if (!isSimplePolygon(exit.hitArea)) report(`${exitPath}.hitArea`, 'Expected a finite, simple hit area.');
    stands.push({ path: `${exitPath}.standPoint`, point: exit.standPoint });
  }

  verifyIds(Object.keys(room.arrivals), arrivalsByRoom[roomId], `${path}.arrivals`, report);
  const arrivals: AuthoredPoint[] = arrivalsByRoom[roomId].map((id) => ({
    path: `${path}.arrivals.${id}`, point: room.arrivals[id],
  }));
  if (roomId === 'lamp-stair') arrivals.push({ path: 'start.feet', point: start });
  [...stands, ...arrivals].forEach(verifyPoint);

  if (!goodNav || !goodZones) return;
  for (const arrival of arrivals) {
    for (const stand of stands) {
      if (validPoint(arrival.point) && validPoint(stand.point)
        && planWalk(room, arrival.point, stand.point, 'short').kind !== 'complete') {
        report(stand.path, `No short route from ${arrival.path}.`);
      }
    }
  }

  if (roomId === 'boiler-loft') {
    const arrival = room.arrivals['r2.east'];
    const exit = room.exits.find((entry) => entry?.id === 'r3.west')?.standPoint;
    const shelf = room.hotspots.find((entry) => entry?.id === 'r3.shelf')?.standPoint;
    const manifold = room.hotspots.find((entry) => entry?.id === 'r3.manifold')?.standPoint;
    if (!validPoint(arrival)) return;
    for (const stand of [exit, shelf]) {
      if (validPoint(stand) && planWalk(room, arrival, stand, 'normal').kind !== 'complete') {
        report(`${path}.lowZones`, 'The Loft arrival, west exit, and shelf must be on the same side of the leak.');
        break;
      }
    }
    if (validPoint(manifold) && planWalk(room, arrival, manifold, 'normal').kind !== 'blocked-low-zone') {
      report(`${path}.lowZones`, 'The leak must separate the arrival from the manifold with no normal-height bypass.');
    }
  }
}

// Every conducting route contains a simple path. Each cell on that path
// can independently turn to the least-cost rotation with both required ports.
function minimumBoardTurns(board: ContactBoardLayout): number {
  const tiles = board.tiles.flat();
  const turnCosts = tiles.map((tile) => {
    const portsByTurns = rotations.map((turns) => contactPorts(tile.kind, ((tile.initialRotation + turns) % 4) as QuarterTurn));
    return directions.map((incoming) => directions.map((outgoing) => portsByTurns.findIndex((ports) =>
      ports.includes(incoming) && ports.includes(outgoing))));
  });
  const source = board.source.row * 4 + board.source.column;
  const terminal = board.terminal.row * 4 + board.terminal.column;
  const offsets = [-4, 1, 4, -1];
  let best = Infinity;

  function search(cell: number, incoming: Direction, visited: number, cost: number): void {
    if (cost >= best) return;
    const costs = turnCosts[cell]![directions.indexOf(incoming)]!;
    if (cell === terminal) {
      const finalTurns = costs[directions.indexOf(board.terminal.facing)]!;
      if (finalTurns >= 0) best = Math.min(best, cost + finalTurns);
      return;
    }
    const row = Math.floor(cell / 4);
    const column = cell % 4;
    const atBoundary = [row === 0, column === 3, row === 3, column === 0];
    for (const [index, turns] of costs.entries()) {
      const next = cell + offsets[index]!;
      if (turns >= 0 && !atBoundary[index] && (visited & (1 << next)) === 0) {
        search(next, directions[(index + 2) % 4]!, visited | (1 << next), cost + turns);
      }
    }
  }

  search(source, board.source.facing, 1 << source, 0);
  return best;
}

function validateBoard(board: ContactBoardLayout, report: Report): void {
  if (!board || !Array.isArray(board.tiles) || board.tiles.length !== 4
    || Array.from(board.tiles).some((row) => !Array.isArray(row) || row.length !== 4
      || Array.from(row).some((tile) => !tile || !barKinds.includes(tile.kind) || !rotations.includes(tile.initialRotation)))) {
    report('contactBoard.tiles', 'Expected a 4×4 layout of valid bars and rotations.');
    return;
  }
  if (board.source?.row !== 1 || board.source.column !== 0 || board.source.facing !== 'west') {
    report('contactBoard.source', 'Expected the source to the west of row 2.');
    return;
  }
  if (board.terminal?.row !== 2 || board.terminal.column !== 3 || board.terminal.facing !== 'east') {
    report('contactBoard.terminal', 'Expected the terminal to the east of row 3.');
    return;
  }
  const minimum = minimumBoardTurns(board);
  if (minimum === Infinity) report('contactBoard.tiles', 'The terminal cannot be powered from the source.');
  else if (minimum < 6) report('contactBoard.tiles', `Expected at least six turns to power the terminal; found ${minimum}.`);
}

export const validateManifest: ValidateManifest = (manifest) => {
  const issues: ManifestIssue[] = [];
  const report: Report = (path, message) => { issues.push({ path, message }); };
  if (!manifest || !manifest.rooms) return [{ path: 'rooms', message: 'Missing room manifests.' }];

  verifyIds(Object.keys(manifest.rooms), roomIds, 'rooms', report);
  if (manifest.start?.roomId !== 'lamp-stair') report('start.roomId', 'Expected the new game to start in Lamp Stair.');
  for (const roomId of roomIds) {
    const room = manifest.rooms[roomId];
    if (room) validateRoom(room, roomId, manifest.start?.feet, report);
    else report(`rooms.${roomId}`, 'Missing room manifest.');
  }
  validateBoard(manifest.contactBoard, report);
  return issues;
};
