import { describe, expect, it } from 'vitest';
import { createGameState, isValveAligned, reduceGame, traceContactBoard } from '../src/state';
import type { BoardIndex, ContactBoardLayout, GameState, Grid4, QuarterTurn, SliceManifest } from '../src/types/game';
import { actAtHotspot, contactSolution, makeSliceManifest, takeExit } from './fixtures';

const indices = [0, 1, 2, 3] as const;
const cells = indices.flatMap((row) => indices.map((column) => ({ row, column })));

function openContactBoard(manifest: SliceManifest): GameState {
  let state = createGameState(manifest);
  state = actAtHotspot(state, { type: 'interact', hotspotId: 'r1.wire' }, manifest);
  state = takeExit(state, 'r1.east', manifest);
  state = actAtHotspot(state, { type: 'interact', hotspotId: 'r2.cart' }, manifest);
  state = reduceGame(state, { type: 'combine', first: 'wire', second: 'magnet' }, manifest);
  state = takeExit(state, 'r2.west', manifest);
  state = actAtHotspot(state, { type: 'use', hotspotId: 'r1.grate', itemId: 'magline' }, manifest);
  state = takeExit(state, 'r1.east', manifest);
  state = takeExit(state, 'r2.east', manifest);
  state = actAtHotspot(state, { type: 'use', hotspotId: 'r3.manifold', itemId: 'handwheel' }, manifest);
  state = actAtHotspot(state, { type: 'interact', hotspotId: 'r3.manifold' }, manifest);
  for (const wheel of [0, 1, 1, 2, 2] as const) state = reduceGame(state, { type: 'turn-valve', wheel }, manifest);
  state = reduceGame(state, { type: 'valve-settled' }, manifest);
  state = takeExit(state, 'r3.west', manifest);
  return actAtHotspot(state, { type: 'interact', hotspotId: 'r2.fuseboard' }, manifest);
}

function encode(rotations: Grid4<QuarterTurn>): number {
  let code = 0;
  for (const { row, column } of cells) code |= rotations[row][column] << (2 * (4 * row + column));
  return code >>> 0;
}

function decode(code: number): Grid4<QuarterTurn> {
  const at = (row: BoardIndex, column: BoardIndex) => ((code >>> (2 * (4 * row + column))) & 3) as QuarterTurn;
  const row = (index: BoardIndex) => [at(index, 0), at(index, 1), at(index, 2), at(index, 3)] as const;
  return [row(0), row(1), row(2), row(3)];
}

function rotate(code: number, position: number): number {
  const shift = 2 * position;
  const next = ((code >>> shift) + 1) & 3;
  return ((code & ~(3 << shift)) | (next << shift)) >>> 0;
}

describe('4×4 contact board', () => {
  it('proves the first powered terminal is six turns away by breadth-first search', () => {
    const manifest = makeSliceManifest();
    const initial = createGameState(manifest);
    let frontier = new Set([encode(initial.miniGames.contactRotations)]);
    const seen = new Set(frontier);
    const winningCounts: number[] = [];
    for (let depth = 0; depth <= 6; depth++) {
      let wins = 0;
      const next = new Set<number>();
      for (const code of frontier) {
        if (traceContactBoard(manifest.contactBoard, decode(code)).terminalPowered) wins++;
        if (depth === 6) continue;
        for (let position = 0; position < cells.length; position++) {
          const following = rotate(code, position);
          if (seen.has(following)) continue;
          seen.add(following);
          next.add(following);
        }
      }
      winningCounts.push(wins);
      frontier = next;
    }
    expect(winningCounts).toEqual([0, 0, 0, 0, 0, 0, 1]);
    expect(seen.size).toBe(72_165);
  });

  it('moves one cell clockwise at a time and latches on the reference witness', () => {
    const manifest = makeSliceManifest();
    const initial = openContactBoard(manifest);
    expect(initial.miniGames.active).toBe('contact-board');
    const initialCode = encode(initial.miniGames.contactRotations);

    // Each independent four-state cycle can reach any orientation. If a solve latches while
    // rotating toward the winning board from an arbitrary partial layout, success is already reached.
    for (const cell of cells) {
      let state = initial;
      let code = initialCode;
      for (let step = 1; step <= 4; step++) {
        code = rotate(code, 4 * cell.row + cell.column);
        state = reduceGame(state, { type: 'turn-contact', cell }, manifest);
        expect(encode(state.miniGames.contactRotations)).toBe(code);
        expect(state.miniGames.active).toBe('contact-board');
      }
      expect(state).toEqual(initial);
    }

    let solved = initial;
    for (const [turn, cell] of contactSolution.entries()) {
      solved = reduceGame(solved, { type: 'turn-contact', cell }, manifest);
      expect(solved.flags['circuit.closed']).toBe(turn === 5);
    }
    expect(traceContactBoard(manifest.contactBoard, solved.miniGames.contactRotations).terminalPowered).toBe(true);
    expect(solved.miniGames.active).toBeNull();
    expect(reduceGame(solved, { type: 'turn-contact', cell: { row: 0, column: 0 } }, manifest)).toBe(solved);
    expect(actAtHotspot(solved, { type: 'interact', hotspotId: 'r2.fuseboard' }, manifest)).toBe(solved);
  });

  it('requires a source-facing port and reciprocal ports between neighbors', () => {
    const straight = { kind: 'straight', initialRotation: 0 } as const;
    const tileRow = [straight, straight, straight, straight] as const;
    const layout: ContactBoardLayout = {
      tiles: [tileRow, tileRow, tileRow, tileRow],
      source: { row: 0, column: 0, facing: 'west' },
      terminal: { row: 0, column: 3, facing: 'east' },
    };
    const vertical = [0, 0, 0, 0] as const;
    const connected = traceContactBoard(layout, [[1, 1, 1, 1], vertical, vertical, vertical]);
    expect(connected.terminalPowered).toBe(true);
    expect(connected.powered).toEqual(indices.map((column) => ({ row: 0, column })));
    expect(traceContactBoard(layout, [[1, 0, 1, 1], vertical, vertical, vertical])).toEqual({
      powered: [{ row: 0, column: 0 }], terminalPowered: false,
    });
    expect(traceContactBoard(layout, [[0, 1, 1, 1], vertical, vertical, vertical])).toEqual({
      powered: [], terminalPowered: false,
    });
  });
});

describe('valve manifold', () => {
  it('has one aligned configuration among all 64 arrangements', () => {
    const aligned = indices.flatMap((first) => indices.flatMap((second) => indices
      .filter((third) => isValveAligned([first, second, third]))
      .map((third) => [first, second, third])));
    expect(aligned).toEqual([[1, 2, 2]]);
  });
});
