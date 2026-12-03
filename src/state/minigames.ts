import type {
  BarKind, BoardCell, BoardIndex, ContactBoardLayout, ContactTile, Direction,
  Four, Grid4, IsValveAligned, QuarterTurn, TraceContactBoard, ValveWheel, ValveWheels,
} from '../types/game';

const directions: Four<Direction> = ['north', 'east', 'south', 'west'];
const basePorts: Record<BarKind, readonly BoardIndex[]> = {
  straight: [0, 2],
  elbow: [0, 1],
  tee: [0, 1, 3],
};
const deltas: Record<Direction, readonly [number, number]> = {
  north: [-1, 0],
  east: [0, 1],
  south: [1, 0],
  west: [0, -1],
};

function quarterTurn(value: number): QuarterTurn {
  return (value % 4) as QuarterTurn;
}

export function contactPorts(kind: BarKind, rotation: QuarterTurn): readonly Direction[] {
  return basePorts[kind].map((port) => directions[quarterTurn(port + rotation)]);
}

function straight(initialRotation: QuarterTurn): ContactTile {
  return { kind: 'straight', initialRotation };
}

function elbow(initialRotation: QuarterTurn): ContactTile {
  return { kind: 'elbow', initialRotation };
}

function tee(initialRotation: QuarterTurn): ContactTile {
  return { kind: 'tee', initialRotation };
}

export const referenceContactBoardLayout: ContactBoardLayout = {
  tiles: [
    [tee(3), straight(2), tee(2), tee(0)],
    [elbow(1), tee(0), straight(0), tee(2)],
    [straight(3), tee(0), elbow(0), elbow(3)],
    [tee(1), tee(3), elbow(2), elbow(2)],
  ],
  source: { row: 1, column: 0, facing: 'west' },
  terminal: { row: 2, column: 3, facing: 'east' },
};

function mapFour<T, U>(items: Four<T>, map: (item: T, index: BoardIndex) => U): Four<U> {
  return [map(items[0], 0), map(items[1], 1), map(items[2], 2), map(items[3], 3)];
}

export function getInitialContactRotations(layout: ContactBoardLayout): Grid4<QuarterTurn> {
  return mapFour(layout.tiles, (row) => mapFour(row, (tile) => tile.initialRotation));
}

export function turnContact(rotations: Grid4<QuarterTurn>, cell: BoardCell): Grid4<QuarterTurn> {
  return mapFour(rotations, (row, rowIndex) => rowIndex === cell.row
    ? mapFour(row, (rotation, column) => column === cell.column ? quarterTurn(rotation + 1) : rotation)
    : row);
}

export function turnValve(wheels: ValveWheels, wheel: ValveWheel): ValveWheels {
  const next: [QuarterTurn, QuarterTurn, QuarterTurn] = [...wheels];
  next[wheel] = quarterTurn(next[wheel] + 1);
  return next;
}

export const isValveAligned: IsValveAligned = ([first, second, third]) =>
  first === 1 && second === 2 && third === 2;

function isBoardIndex(value: number): value is BoardIndex {
  return Number.isInteger(value) && value >= 0 && value <= 3;
}

export const traceContactBoard: TraceContactBoard = (layout, rotations) => {
  const portsAt = ({ row, column }: BoardCell) => contactPorts(layout.tiles[row][column].kind, rotations[row][column]);
  const source = { row: layout.source.row, column: layout.source.column };
  if (!portsAt(source).includes(layout.source.facing)) {
    return { powered: [], terminalPowered: false };
  }

  // The queue is also the source-first traversal order for the glow animation.
  const powered: BoardCell[] = [source];
  const seen = new Set([source.row * 4 + source.column]);
  for (const cell of powered) {
    for (const direction of portsAt(cell)) {
      const [dy, dx] = deltas[direction];
      const row = cell.row + dy;
      const column = cell.column + dx;
      if (!isBoardIndex(row) || !isBoardIndex(column)) continue;

      const neighbor = { row, column };
      const id = row * 4 + column;
      const opposite = directions[quarterTurn(directions.indexOf(direction) + 2)];
      if (seen.has(id) || !portsAt(neighbor).includes(opposite)) continue;
      seen.add(id);
      powered.push(neighbor);
    }
  }

  const terminal = layout.terminal;
  const terminalPowered = seen.has(terminal.row * 4 + terminal.column)
    && portsAt(terminal).includes(terminal.facing);
  return { powered, terminalPowered };
};
