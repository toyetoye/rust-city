import { describe, expect, it } from 'vitest';
import type { FlagId, Height, ItemId, RoomId } from '../src/types/game';

// The unions below are checked by `npm run typecheck`; the assertions keep `npm test` honest
// about the counts the locked contract promises.
const rooms: readonly RoomId[] = ['lamp-stair', 'tinkers-yard', 'boiler-loft'];
const items: readonly ItemId[] = ['wire', 'magnet', 'magline', 'handwheel', 'oilcan', 'bulb'];
const heights: readonly Height[] = ['short', 'normal', 'tall'];
const flags: readonly FlagId[] = [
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

describe('scaffold smoke test', () => {
  it('runs the test runner against the locked contract', () => {
    expect(new Set(rooms).size).toBe(3);
    expect(new Set(items).size).toBe(6);
    expect(new Set(heights).size).toBe(3);
    expect(new Set(flags).size).toBe(9);
  });
});
