import type { BarKind, ContactBoardLayout, ContactTile, Four, QuarterTurn } from '../types/game';

const KIND: Readonly<Record<'S' | 'L' | 'T', BarKind>> = { S: 'straight', L: 'elbow', T: 'tee' };

function tile(code: string): ContactTile {
  const kind = KIND[code[0] as 'S' | 'L' | 'T'];
  return { kind, initialRotation: Number(code[1]) as QuarterTurn };
}

function row(a: string, b: string, c: string, d: string): Four<ContactTile> {
  return [tile(a), tile(b), tile(c), tile(d)];
}

/**
 * The audited reference board from docs/features/lamp-quarter-slice/design.md.
 * Letter = bar kind, digit = clockwise quarter-turns at the start. Six turns minimum.
 * Source enters at the west of row 2, the lamp terminal leaves at the east of row 3 (rows from 1).
 */
export const contactBoard: ContactBoardLayout = {
  tiles: [
    row('T3', 'S2', 'T2', 'T0'),
    row('L1', 'T0', 'S0', 'T2'),
    row('S3', 'T0', 'L0', 'L3'),
    row('T1', 'T3', 'L2', 'L2'),
  ],
  source: { row: 1, column: 0, facing: 'west' },
  terminal: { row: 2, column: 3, facing: 'east' },
};
