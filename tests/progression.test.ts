import { describe, expect, it } from 'vitest';
import {
  createGameState,
  isLampLit,
  makeSave,
  planWalk,
  readSave,
  reduceGame,
  shouldPlayEnding,
  validateManifest,
} from '../src/state';
import type { GameAction, GameState, SliceManifest, ValveWheel } from '../src/types/game';
import {
  actAtHotspot,
  atHotspot,
  contactSolution,
  feet,
  makeSliceManifest,
  setHeight,
  takeExit,
  walkTo,
} from './fixtures';

const valveWheels: readonly ValveWheel[] = [0, 1, 2];

function stateKey(state: GameState): string {
  // Feet and held height do not affect progression: each legal point can exit under short
  // and all interaction stand-points permit standing up. Partial contact layouts are factored below.
  return JSON.stringify([
    state.tock.roomId,
    state.inventory,
    state.flags,
    state.miniGames.active,
    state.miniGames.valveWheels,
    state.endingSeen,
  ]);
}

function completeContactBoard(state: GameState, manifest: SliceManifest): GameState {
  // This representative has never turned a contact. From any partial board the same goal
  // arrangement is reachable by clockwise turns on individual cells, unless it latches sooner.
  for (const cell of contactSolution) {
    state = reduceGame(state, { type: 'turn-contact', cell }, manifest);
  }
  expect(state.flags['circuit.closed']).toBe(true);
  expect(state.miniGames.active).toBeNull();
  return state;
}

function* successors(state: GameState, manifest: SliceManifest): Generator<GameState> {
  const apply = (action: GameAction) => reduceGame(state, action, manifest);
  const panel = state.miniGames.active;
  if (panel) {
    yield apply({ type: 'close-panel', panel });
    if (panel === 'valve-manifold') {
      for (const wheel of valveWheels) yield apply({ type: 'turn-valve', wheel });
      yield apply({ type: 'valve-settled' });
    } else {
      yield completeContactBoard(state, manifest);
    }
    return;
  }

  const room = manifest.rooms[state.tock.roomId];
  for (const { id } of room.hotspots) {
    const atTarget = atHotspot(state, id, manifest);
    yield reduceGame(atTarget, { type: 'interact', hotspotId: id }, manifest);
    for (const itemId of state.inventory) {
      yield reduceGame(atTarget, { type: 'use', itemId, hotspotId: id }, manifest);
    }
  }
  for (const first of state.inventory) {
    for (const second of state.inventory) yield apply({ type: 'combine', first, second });
  }
  for (const { id } of room.exits) yield takeExit(state, id, manifest);
  yield apply({ type: 'ending-seen' });
}

describe('reachable Lamp Quarter states through the real reducer', () => {
  it('can finish the ending from every reachable progression state', () => {
    const manifest = makeSliceManifest();
    expect(validateManifest(manifest)).toEqual([]);
    const initial = createGameState(manifest);
    const flagIds = Object.keys(initial.flags) as (keyof GameState['flags'])[];
    expect(flagIds).toHaveLength(9);
    const initialKey = stateKey(initial);
    const pending = [initialKey];
    const states = new Map<string, GameState>([[initialKey, initial]]);
    const predecessors = new Map<string, Set<string>>([[initialKey, new Set()]]);
    const canFinish = new Set<string>();

    for (const key of pending) {
      const state = states.get(key)!;
      if (state.endingSeen) {
        expect(isLampLit(state)).toBe(true);
        canFinish.add(key);
      }
      for (const next of successors(state, manifest)) {
        const nextKey = stateKey(next);
        if (key === nextKey) continue;
        if (!states.has(nextKey)) {
          states.set(nextKey, next);
          predecessors.set(nextKey, new Set());
          pending.push(nextKey);
        }
        predecessors.get(nextKey)!.add(key);
        expect(flagIds.every((id) => !state.flags[id] || next.flags[id])).toBe(true);
        expect(new Set(next.inventory).size).toBe(next.inventory.length);
        expect(next.inventory.length).toBeLessThanOrEqual(3);
      }
    }

    const finishQueue = [...canFinish];
    for (const key of finishQueue) {
      for (const previous of predecessors.get(key)!) {
        if (!canFinish.has(previous)) {
          canFinish.add(previous);
          finishQueue.push(previous);
        }
      }
    }

    const reached = [...states.values()];
    expect(reached.some((state) => state.flags['circuit.closed'] && !state.flags['lamp.bulbFitted'])).toBe(true);
    expect(reached.some((state) => state.flags['lamp.bulbFitted'] && !state.flags['circuit.closed'])).toBe(true);
    expect(new Set(reached.map((state) => state.miniGames.valveWheels.join(','))).size).toBe(64);
    expect(reached.some(shouldPlayEnding)).toBe(true);
    expect(reached.some((state) => state.endingSeen && !shouldPlayEnding(state))).toBe(true);
    expect(reached).toHaveLength(1_187);
    expect([...states.keys()].filter((key) => !canFinish.has(key))).toEqual([]);
    console.info(`Progression proof: ${states.size} reachable states, ${states.size - canFinish.size} dead ends`);
  }, 20_000);
});

describe('action boundary while walking or handling inventory', () => {
  const manifest = makeSliceManifest();

  it('keeps a canceled or replaced walk uncommitted and consumes only on the new arrival', () => {
    let state = createGameState(manifest);
    state = actAtHotspot(state, { type: 'interact', hotspotId: 'r1.wire' }, manifest);
    state = takeExit(state, 'r1.east', manifest);
    state = actAtHotspot(state, { type: 'interact', hotspotId: 'r2.cart' }, manifest);
    state = reduceGame(state, { type: 'combine', first: 'magnet', second: 'wire' }, manifest);
    state = takeExit(state, 'r2.west', manifest);
    const useLine = { type: 'use', itemId: 'magline', hotspotId: 'r1.grate' } as const;

    // A canceled command submits no world action. Save the last legal position and the untouched slot.
    const interrupted = walkTo(state, feet(1210), manifest);
    expect(interrupted.inventory).toEqual(['magline']);
    expect(readSave(JSON.parse(JSON.stringify(makeSave(interrupted))), manifest))
      .toEqual({ kind: 'loaded', state: interrupted });
    expect(reduceGame(interrupted, useLine, manifest)).toBe(interrupted);

    const redirected = walkTo(interrupted, feet(1060, 940), manifest);
    expect(redirected.inventory).toEqual(['magline']);
    expect(reduceGame(redirected, useLine, manifest)).toBe(redirected);
    const wrongHeight = setHeight(atHotspot(redirected, 'r1.grate', manifest), 'normal', manifest);
    expect(reduceGame(wrongHeight, useLine, manifest)).toBe(wrongHeight);
    const finished = actAtHotspot(wrongHeight, useLine, manifest);
    expect(finished.inventory).toEqual(['handwheel']);
    expect(finished.flags['grate.fished']).toBe(true);
    expect(reduceGame(finished, useLine, manifest)).toBe(finished);
  });

  it('uses the current room and effective height for a single exit transition', () => {
    const initial = createGameState(manifest);
    const east = { type: 'take-exit', roomId: 'lamp-stair', exitId: 'r1.east', mode: 'skip' } as const;
    expect(reduceGame(initial, { ...east, mode: 'walk' }, manifest)).toBe(initial);

    const tall = setHeight(initial, 'tall', manifest);
    const normalYard = reduceGame(tall, east, manifest);
    expect(normalYard.tock).toEqual({ roomId: 'tinkers-yard', height: 'normal', feet: feet(210) });
    expect(reduceGame(normalYard, east, manifest)).toBe(normalYard);

    const shortYard = reduceGame(setHeight(initial, 'short', manifest), east, manifest);
    expect(shortYard.tock).toEqual({ roomId: 'tinkers-yard', height: 'short', feet: feet(210) });
  });

  it('rejects normal skips and movement through the leak, then crosses short', () => {
    const yard = takeExit(createGameState(manifest), 'r1.east', manifest);
    const loft = takeExit(yard, 'r2.east', manifest);
    const atManifold = atHotspot(loft, 'r3.manifold', manifest);
    const west = { type: 'take-exit', roomId: 'boiler-loft', exitId: 'r3.west', mode: 'skip' } as const;
    expect(atManifold.tock.height).toBe('normal');
    expect(reduceGame(atManifold, west, manifest)).toBe(atManifold);
    const loftManifest = manifest.rooms['boiler-loft'];
    const exit = loftManifest.exits[0]!;
    const blocked = planWalk(loftManifest, atManifold.tock.feet, exit.standPoint, 'normal');
    expect(blocked.kind).toBe('blocked-low-zone');
    expect(reduceGame(atManifold, { type: 'set-pose', pose: { ...atManifold.tock, feet: exit.standPoint } }, manifest))
      .toBe(atManifold);

    const crawling = walkTo(setHeight(atManifold, 'short', manifest), feet(1060), manifest);
    expect(setHeight(crawling, 'normal', manifest)).toBe(crawling);
    const across = reduceGame(crawling, west, manifest);
    expect(across.tock).toEqual({ roomId: 'tinkers-yard', height: 'short', feet: feet(1670) });
  });
});
