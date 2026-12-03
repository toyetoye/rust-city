import { describe, expect, it } from 'vitest';
import { createGameState, makeSave, readSave, reduceGame, shouldPlayEnding } from '../src/state';
import type { GameAction, GameState, InteractionHotspotId, ItemId, SliceManifest } from '../src/types/game';
import { actAtHotspot, contactSolution, feet, makeSliceManifest, setHeight, takeExit, walkTo } from './fixtures';

const manifest = makeSliceManifest();

function dispatch(state: GameState, action: GameAction): GameState {
  return reduceGame(state, action, manifest);
}

function interact(state: GameState, hotspotId: InteractionHotspotId): GameState {
  return actAtHotspot(state, { type: 'interact', hotspotId }, manifest);
}

function useItem(state: GameState, itemId: ItemId, hotspotId: InteractionHotspotId): GameState {
  return actAtHotspot(state, { type: 'use', itemId, hotspotId }, manifest);
}

function roundTrip(state: GameState): GameState {
  const value: unknown = JSON.parse(JSON.stringify(makeSave(state)));
  const result = readSave(value, manifest);
  expect(result).toEqual({ kind: 'loaded', state });
  if (result.kind !== 'loaded') throw new Error('Could not reload a valid game state');
  return result.state;
}

function openValve(): GameState {
  let state = interact(createGameState(manifest), 'r1.wire');
  state = interact(takeExit(state, 'r1.east', manifest), 'r2.cart');
  state = dispatch(state, { type: 'combine', first: 'wire', second: 'magnet' });
  state = useItem(takeExit(state, 'r2.west', manifest), 'magline', 'r1.grate');
  state = takeExit(takeExit(state, 'r1.east', manifest), 'r2.east', manifest);
  state = interact(state, 'r3.shelf');
  state = useItem(state, 'handwheel', 'r3.manifold');
  state = interact(state, 'r3.manifold');
  expect(state.miniGames.active).toBe('valve-manifold');
  return state;
}

function alignValve(state: GameState): GameState {
  for (const wheel of [0, 1, 1, 2, 2] as const) {
    state = dispatch(state, { type: 'turn-valve', wheel });
  }
  expect(state.miniGames.valveWheels).toEqual([1, 2, 2]);
  return state;
}

function openContacts(fitBulbFirst = false): GameState {
  let state = dispatch(alignValve(openValve()), { type: 'valve-settled' });
  state = useItem(takeExit(state, 'r3.west', manifest), 'oilcan', 'r2.keeper');
  if (fitBulbFirst) {
    state = useItem(takeExit(state, 'r2.west', manifest), 'bulb', 'r1.lamp');
    state = takeExit(state, 'r1.east', manifest);
  }
  state = interact(state, 'r2.fuseboard');
  expect(state.miniGames.active).toBe('contact-board');
  return state;
}

function turnContacts(state: GameState, start: number, end: number): GameState {
  for (const cell of contactSolution.slice(start, end)) {
    state = dispatch(state, { type: 'turn-contact', cell });
  }
  return state;
}

function expectRejected(state: GameState, roomManifest = manifest): void {
  expect(readSave(makeSave(state), roomManifest)).toEqual({ kind: 'invalid' });
}

describe('save V1 round trips', () => {
  it('writes a versioned snapshot with ordered slots and only committed actions', () => {
    const wire = interact(createGameState(manifest), 'r1.wire');
    const yard = takeExit(wire, 'r1.east', manifest);
    const state = interact(yard, 'r2.cart');
    const saved = makeSave(state);
    const combined = dispatch(state, { type: 'combine', first: 'wire', second: 'magnet' });

    expect(saved).toEqual({ version: 1, state });
    expect(saved.state.inventory).toEqual(['wire', 'magnet']);
    expect(combined.inventory).toEqual(['magline']);
    expect(roundTrip(state).inventory).toEqual(['wire', 'magnet']);
  });

  it('resumes an open valve partway through adjustment', () => {
    const state = dispatch(openValve(), { type: 'turn-valve', wheel: 2 });
    const resumed = roundTrip(state);

    expect(resumed.miniGames.active).toBe('valve-manifold');
    expect(resumed.miniGames.valveWheels).toEqual([0, 0, 1]);
    expect(dispatch(resumed, { type: 'valve-settled' })).toBe(resumed);
  });

  it('accepts a new settle event after resuming an open valve saved on target', () => {
    const state = roundTrip(alignValve(openValve()));
    expect(state.flags['steam.on']).toBe(false);

    const solved = roundTrip(dispatch(state, { type: 'valve-settled' }));
    expect(solved.flags['steam.on']).toBe(true);
    expect(solved.miniGames.active).toBeNull();
    expect(solved.miniGames.valveWheels).toEqual([1, 2, 2]);
    expect(interact(solved, 'r3.manifold')).toBe(solved);
  });

  it('keeps a dismissed valve closed on reload and settles on target after reopening', () => {
    const aligned = alignValve(openValve());
    const closed = roundTrip(dispatch(aligned, { type: 'close-panel', panel: 'valve-manifold' }));
    expect(closed.miniGames.active).toBeNull();
    expect(dispatch(closed, { type: 'valve-settled' })).toBe(closed);

    const reopened = interact(closed, 'r3.manifold');
    expect(reopened.miniGames.active).toBe('valve-manifold');
    expect(reopened.miniGames.valveWheels).toEqual([1, 2, 2]);
    expect(dispatch(reopened, { type: 'valve-settled' }).flags['steam.on']).toBe(true);

    // The engine cancels old timer callbacks. The reducer rechecks the active panel and current wheels.
    const movedAway = dispatch(reopened, { type: 'turn-valve', wheel: 2 });
    expect(dispatch(movedAway, { type: 'valve-settled' })).toBe(movedAway);
  });

  it('resumes an open contact board, then persists the rotations and latch together', () => {
    const open = openContacts();
    const partial = turnContacts(open, 0, 3);
    const resumed = roundTrip(partial);

    expect(resumed.miniGames.active).toBe('contact-board');
    expect(resumed.miniGames.contactRotations).not.toEqual(open.miniGames.contactRotations);
    expect(resumed.flags['circuit.closed']).toBe(false);

    const solved = roundTrip(turnContacts(resumed, 3, contactSolution.length));
    expect(solved.flags['circuit.closed']).toBe(true);
    expect(solved.miniGames.active).toBeNull();
    expect(interact(solved, 'r2.fuseboard')).toBe(solved);
  });

  it('keeps a dismissed contact board closed and preserves its rotation changes', () => {
    const partial = turnContacts(openContacts(), 0, 3);
    const closed = roundTrip(dispatch(partial, { type: 'close-panel', panel: 'contact-board' }));

    expect(closed.miniGames.active).toBeNull();
    expect(closed.miniGames.contactRotations).toEqual(partial.miniGames.contactRotations);
    expect(interact(closed, 'r2.fuseboard')).toEqual(partial);
  });

  it('restores exact short feet on the leak boundary and lets Tock leave the zone', () => {
    const loft = takeExit(takeExit(createGameState(manifest), 'r1.east', manifest), 'r2.east', manifest);
    const onBoundary = walkTo(setHeight(loft, 'short', manifest), feet(1000), manifest);
    const resumed = roundTrip(onBoundary);

    expect(resumed.tock).toEqual({ roomId: 'boiler-loft', feet: feet(1000), height: 'short' });
    expect(setHeight(resumed, 'normal', manifest)).toBe(resumed);
    expect(setHeight(walkTo(resumed, feet(1200), manifest), 'normal', manifest).tock.height).toBe('normal');
  });

  it('replays an unfinished ending on reload in R1 and remembers a finished ending', () => {
    const litInYard = roundTrip(turnContacts(openContacts(true), 0, contactSolution.length));
    expect(litInYard.flags['lamp.bulbFitted']).toBe(true);
    expect(shouldPlayEnding(litInYard)).toBe(false);
    expect(dispatch(litInYard, { type: 'ending-seen' })).toBe(litInYard);

    const pending = roundTrip(takeExit(litInYard, 'r2.west', manifest));
    expect(shouldPlayEnding(pending)).toBe(true);

    const seen = roundTrip(dispatch(pending, { type: 'ending-seen' }));
    expect(seen.endingSeen).toBe(true);
    expect(shouldPlayEnding(seen)).toBe(false);
  });
});

describe('invalid saves', () => {
  it('distinguishes unsupported numeric versions from malformed input', () => {
    const state = createGameState(manifest);
    expect(readSave({ version: 2, state }, manifest)).toEqual({ kind: 'unsupported-version', version: 2 });
    for (const value of [null, [], {}, { version: 1 }, { version: '1', state }, { version: 1.5, state }]) {
      expect(readSave(value, manifest)).toEqual({ kind: 'invalid' });
    }
  });

  it('rejects unknown items, missing earned items, unearned items and duplicate slots', () => {
    const state = interact(createGameState(manifest), 'r1.wire');
    expect(readSave({ version: 1, state: { ...state, inventory: ['unknown'] } }, manifest)).toEqual({ kind: 'invalid' });
    expectRejected({ ...state, inventory: [] });
    expectRejected({ ...state, inventory: ['wire', 'magnet'] });
    expectRejected({ ...state, inventory: ['wire', 'wire'] });
  });

  it('rejects missing flags, impossible progression and a premature ending marker', () => {
    const state = createGameState(manifest);
    expect(readSave({ version: 1, state: { ...state, flags: {} } }, manifest)).toEqual({ kind: 'invalid' });
    expectRejected({ ...state, endingSeen: true });
    expectRejected({ ...state, flags: { ...state.flags, 'grate.fished': true }, inventory: ['handwheel'] });
    expectRejected({ ...state, flags: { ...state.flags, 'keeper.oiled': true }, inventory: ['bulb'] });
  });

  it('rejects impossible panel poses, prerequisites and rotation data', () => {
    const fresh = createGameState(manifest);
    const open = openValve();
    expectRejected({ ...fresh, miniGames: { ...fresh.miniGames, valveWheels: [0, 1, 0] } });
    expectRejected({ ...open, tock: { ...open.tock, feet: feet(1600) } });
    expectRejected({ ...open, miniGames: { ...open.miniGames, active: 'contact-board' } });
    expect(readSave({ version: 1, state: { ...open, miniGames: { ...open.miniGames, valveWheels: [0, 4, 0] } } }, manifest))
      .toEqual({ kind: 'invalid' });

    const contacts = openContacts();
    const grid = contacts.miniGames.contactRotations;
    expect(readSave({ version: 1, state: { ...contacts, miniGames: { ...contacts.miniGames, contactRotations: grid.slice(0, 3) } } }, manifest))
      .toEqual({ kind: 'invalid' });
  });

  it('rejects inconsistent valve and board latches and cannot reopen a solved panel from a save', () => {
    const open = openValve();
    expectRejected({ ...open, flags: { ...open.flags, 'steam.on': true }, miniGames: { ...open.miniGames, active: null } });

    const contacts = openContacts();
    const unsolved = dispatch(contacts, { type: 'close-panel', panel: 'contact-board' });
    expectRejected({ ...unsolved, flags: { ...unsolved.flags, 'circuit.closed': true } });

    const solved = turnContacts(contacts, 0, contactSolution.length);
    expectRejected({ ...solved, flags: { ...solved.flags, 'circuit.closed': false } });
    expectRejected({ ...solved, miniGames: { ...solved.miniGames, active: 'contact-board' } });
  });

  it('rejects off-nav feet, a non-short leak pose and invalid room manifests', () => {
    const state = createGameState(manifest);
    expectRejected({ ...state, tock: { ...state.tock, feet: feet(20) } });
    expectRejected({ ...state, tock: { roomId: 'boiler-loft', feet: feet(1000), height: 'normal' } });

    const invalid: SliceManifest = { ...manifest, start: { ...manifest.start, feet: feet(20) } };
    expectRejected(state, invalid);
  });
});
