import { describe, expect, it } from 'vitest';
import { createGameState, getAcceptedItem, getFlitPerch, getRecipeResult, getTier1Hint } from '../src/state';
import type { FlagId, GameState, ItemId, RoomId } from '../src/types/game';
import { makeSliceManifest } from './fixtures';

const manifest = makeSliceManifest();
const initial = createGameState(manifest);

function snapshot(roomId: RoomId, completed: readonly FlagId[] = [], inventory: readonly ItemId[] = []): GameState {
  const flags = { ...initial.flags };
  for (const flag of completed) flags[flag] = true;
  return { ...initial, tock: { ...initial.tock, roomId }, flags, inventory };
}

describe('Tier 1 hints', () => {
  it('reserves the magnet outline for the unfished grate before the line is made', () => {
    expect(getTier1Hint(initial)).toBe('grate-magnet-outline');
    expect(getTier1Hint(snapshot('lamp-stair', ['wire.taken', 'magnet.taken'], ['magline']))).toBe('grate-fish');
    const fished: FlagId[] = ['wire.taken', 'magnet.taken', 'grate.fished'];
    expect(getTier1Hint(snapshot('lamp-stair', fished, ['handwheel']))).toBe('lamp-bulb-needed');
    expect(getTier1Hint(snapshot('lamp-stair', [...fished, 'oilcan.taken', 'keeper.oiled'], ['handwheel', 'bulb'])))
      .toBe('lamp-fit-bulb');
    const fitted: FlagId[] = [...fished, 'oilcan.taken', 'keeper.oiled', 'lamp.bulbFitted'];
    expect(getTier1Hint(snapshot('lamp-stair', fitted, ['handwheel']))).toBe('lamp-no-current');
    expect(getTier1Hint(snapshot('lamp-stair', [...fitted, 'manifold.wheelFitted', 'steam.on', 'circuit.closed'])))
      .toBeNull();
  });

  it('follows table priority in the Yard and Loft while their goals remain open', () => {
    expect(getTier1Hint(snapshot('tinkers-yard'))).toBe('cart-magnet');
    expect(getTier1Hint(snapshot('tinkers-yard', ['magnet.taken'], ['magnet']))).toBe('keeper-oil-trade');
    const traded: FlagId[] = ['magnet.taken', 'oilcan.taken', 'keeper.oiled'];
    expect(getTier1Hint(snapshot('tinkers-yard', traded, ['magnet', 'bulb']))).toBe('fuseboard-pressure');
    const steam: FlagId[] = [...traded, 'wire.taken', 'grate.fished', 'manifold.wheelFitted', 'steam.on'];
    expect(getTier1Hint(snapshot('tinkers-yard', steam, ['bulb']))).toBe('fuseboard-contacts');
    expect(getTier1Hint(snapshot('tinkers-yard', [...steam, 'circuit.closed'], ['bulb']))).toBeNull();

    expect(getTier1Hint(snapshot('boiler-loft'))).toBe('shelf-oilcan');
    expect(getTier1Hint(snapshot('boiler-loft', ['oilcan.taken'], ['oilcan']))).toBe('manifold-wheel');
    expect(getTier1Hint(snapshot('boiler-loft', steam.filter((flag) => flag !== 'steam.on'), ['bulb'])))
      .toBe('manifold-gauges');
    expect(getTier1Hint(snapshot('boiler-loft', steam, ['bulb']))).toBeNull();
  });
});

describe('Flit and inventory lookups', () => {
  it('selects the first actionable perch and returns the authored anchor regardless of pose', () => {
    const yard = manifest.rooms['tinkers-yard'];
    const loft = manifest.rooms['boiler-loft'];
    expect(getFlitPerch(initial, manifest.rooms['lamp-stair'])).toBeNull();
    expect(getFlitPerch(initial, yard)).toBeNull();
    expect(getFlitPerch(snapshot('tinkers-yard', ['oilcan.taken'], ['oilcan']), yard))
      .toEqual({ hotspotId: 'r2.cart', anchor: { x: 480, y: 760 } });
    expect(getFlitPerch(snapshot('tinkers-yard', ['magnet.taken'], ['magnet']), yard)).toBeNull();
    expect(getFlitPerch(snapshot('tinkers-yard', ['magnet.taken', 'oilcan.taken'], ['magnet', 'oilcan']), yard))
      .toEqual({ hotspotId: 'r2.keeper', anchor: { x: 730, y: 690 } });
    const wheel: FlagId[] = ['wire.taken', 'magnet.taken', 'grate.fished'];
    const steam: FlagId[] = [...wheel, 'manifold.wheelFitted', 'steam.on'];
    expect(getFlitPerch(snapshot('tinkers-yard', steam), yard))
      .toEqual({ hotspotId: 'r2.fuseboard', anchor: { x: 1460, y: 690 } });
    expect(getFlitPerch(snapshot('boiler-loft', wheel, ['handwheel']), loft))
      .toEqual({ hotspotId: 'r3.shelf', anchor: { x: 540, y: 570 } });
    expect(getFlitPerch(snapshot('boiler-loft', [...wheel, 'oilcan.taken'], ['handwheel', 'oilcan']), loft))
      .toEqual({ hotspotId: 'r3.manifold', anchor: { x: 1480, y: 690 } });
    expect(getFlitPerch(snapshot('boiler-loft', [...steam, 'oilcan.taken'], ['oilcan']), loft)).toBeNull();
  });

  it('resolves the unordered recipe and offers a candidate until its use succeeds', () => {
    expect(getRecipeResult('wire', 'magnet')).toBe('magline');
    expect(getRecipeResult('magnet', 'wire')).toBe('magline');
    expect(getRecipeResult('wire', 'wire')).toBeNull();
    expect(getRecipeResult('oilcan', 'magnet')).toBeNull();
    expect(getAcceptedItem(initial, 'r1.grate')).toBe('magline');
    expect(getAcceptedItem(initial, 'r1.lamp')).toBe('bulb');
    expect(getAcceptedItem(initial, 'r2.keeper')).toBe('oilcan');
    expect(getAcceptedItem(initial, 'r3.manifold')).toBe('handwheel');
    expect(getAcceptedItem(initial, 'r2.vent')).toBeNull();
    expect(getAcceptedItem(snapshot('lamp-stair', ['wire.taken', 'magnet.taken', 'grate.fished'], ['handwheel']), 'r1.grate'))
      .toBeNull();
  });
});
