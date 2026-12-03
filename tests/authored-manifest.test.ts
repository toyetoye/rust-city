import { describe, expect, it } from 'vitest';
import { sliceManifest } from '../src/rooms';
import {
  checkReach,
  createGameState,
  isLampLit,
  lowZoneAt,
  makeSave,
  planWalk,
  readSave,
  reduceGame,
  referenceContactBoardLayout,
  shouldPlayEnding,
  validateManifest,
} from '../src/state';
import type { ExitId, GameAction, GameState, Height, ItemId, RoomId, ValveWheel } from '../src/types/game';
import { actAtHotspot, atHotspot, contactSolution, takeExit, walkTo } from './fixtures';

// These checks run against the rooms the game really ships (`src/rooms`), not the test fixtures:
// a hotspot nudged out of reach or a stand-point dragged off the floor fails `npm test`.
const manifest = sliceManifest;
const heights: readonly Height[] = ['short', 'normal', 'tall'];

/** Apply an action that must change the state. */
function must(state: GameState, action: GameAction): GameState {
  const next = reduceGame(state, action, manifest);
  expect(next, `refused: ${JSON.stringify(action)}`).not.toBe(state);
  return next;
}

function go(state: GameState, ...exits: ExitId[]): GameState {
  for (const exit of exits) state = takeExit(state, exit, manifest);
  return state;
}

describe('the authored Lamp Quarter manifest', () => {
  it('passes manifest validation', () => {
    expect(validateManifest(manifest)).toEqual([]);
  });

  it('uses the audited reference contact board', () => {
    expect(manifest.contactBoard).toEqual(referenceContactBoardLayout);
  });

  it('lets every hotspot be reached from its stand-point at its authored heights only', () => {
    for (const room of Object.values(manifest.rooms)) {
      for (const hotspot of room.hotspots) {
        const reachable = heights.filter((height) =>
          checkReach(room, { roomId: room.id, feet: hotspot.standPoint, height }, hotspot).block === null);
        expect(reachable, hotspot.id).toHaveLength(1);
        if (hotspot.acceptedHeights) expect(reachable, hotspot.id).toEqual([...hotspot.acceptedHeights]);
      }
    }
  });

  it('pairs every exit with an arrival in its destination', () => {
    for (const room of Object.values(manifest.rooms)) {
      for (const exit of room.exits) {
        const arrival = manifest.rooms[exit.destination].arrivals[exit.id];
        expect(arrival, exit.id).toBeDefined();
        expect(lowZoneAt(manifest.rooms[exit.destination], arrival!), exit.id).toBeNull();
      }
    }
  });

  it('stops a normal-height walk short of the steam leak and lets a crouched one through', () => {
    const room = manifest.rooms['boiler-loft'];
    const from = room.arrivals['r2.east']!;
    const manifold = room.hotspots.find(({ id }) => id === 'r3.manifold')!.standPoint;
    const leak = room.lowZones.find(({ id }) => id === 'r3.leak')!;
    const leakCentre = leak.polygon.reduce((sum, { x }) => sum + x, 0) / leak.polygon.length;

    const standing = planWalk(room, from, manifold, 'normal');
    expect(standing.kind).toBe('blocked-low-zone');
    if (standing.kind !== 'blocked-low-zone') return;
    expect(standing.lowZoneId).toBe('r3.leak');
    const stop = standing.waypoints.at(-1)!;
    expect(standing.waypoints).not.toContainEqual(from);
    expect(lowZoneAt(room, stop)).toBeNull();
    // He halts on the near side, a hair outside the steam (its left edge slants).
    expect(stop.x).toBeLessThan(leakCentre);
    expect(lowZoneAt(room, { x: stop.x + 0.1, y: stop.y })).toBe('r3.leak');

    const crouched = planWalk(room, from, manifold, 'short');
    expect(crouched.kind).toBe('complete');
    if (crouched.kind !== 'complete') return;
    expect(crouched.waypoints).not.toContainEqual(from);
    expect(crouched.waypoints.at(-1)).toEqual(manifold);
  });

  it('returns the same state for refused actions and only leaves from an exit stand-point', () => {
    const start = createGameState(manifest);
    const refused: readonly GameAction[] = [
      { type: 'interact', hotspotId: 'r1.wire' }, // out of reach from the spawn
      { type: 'use', itemId: 'bulb', hotspotId: 'r1.lamp' }, // not held
      { type: 'combine', first: 'wire', second: 'magnet' },
      { type: 'take-exit', roomId: 'lamp-stair', exitId: 'r1.east', mode: 'walk' }, // not at the door
      { type: 'set-pose', pose: { ...start.tock, height: 'short', feet: { x: 900, y: 930 } } }, // moves and crouches at once
      { type: 'close-panel', panel: 'valve-manifold' },
      { type: 'ending-seen' },
    ];
    for (const action of refused) expect(reduceGame(start, action, manifest), JSON.stringify(action)).toBe(start);

    // A double-click skip is legal from anywhere with a complete route.
    const skipped = must(start, { type: 'take-exit', roomId: 'lamp-stair', exitId: 'r1.east', mode: 'skip' });
    expect(skipped.tock).toEqual({ roomId: 'tinkers-yard', feet: manifest.rooms['tinkers-yard'].arrivals['r1.east'], height: 'normal' });

    // From the far side of the leak, standing, there is no complete route: no skip.
    let loft = go(skipped, 'r2.east');
    loft = atHotspot(loft, 'r3.manifold', manifest);
    expect(loft.tock.height).toBe('normal');
    const blocked: GameAction = { type: 'take-exit', roomId: 'boiler-loft', exitId: 'r3.west', mode: 'skip' };
    expect(reduceGame(loft, blocked, manifest)).toBe(loft);
  });

  it('plays from the first room to the lit lamp with legal moves only', () => {
    const held = (state: GameState, ...items: ItemId[]) => expect(state.inventory).toEqual(items);
    const room = (state: GameState, id: RoomId) => expect(state.tock.roomId).toBe(id);
    let state = createGameState(manifest);

    // Wire (stretch), magnet (crouch), and the two make the fishing line.
    state = actAtHotspot(state, { type: 'interact', hotspotId: 'r1.wire' }, manifest);
    held(state, 'wire');
    state = go(state, 'r1.east');
    state = actAtHotspot(state, { type: 'interact', hotspotId: 'r2.cart' }, manifest);
    held(state, 'wire', 'magnet');
    state = must(state, { type: 'combine', first: 'wire', second: 'magnet' });
    held(state, 'magline');

    // Fish the handwheel out of the grate and fit it to the manifold past the leak.
    state = go(state, 'r2.west');
    state = actAtHotspot(state, { type: 'use', itemId: 'magline', hotspotId: 'r1.grate' }, manifest);
    held(state, 'handwheel');
    state = go(state, 'r1.east', 'r2.east');
    room(state, 'boiler-loft');
    state = actAtHotspot(state, { type: 'use', itemId: 'handwheel', hotspotId: 'r3.manifold' }, manifest);
    held(state);

    // Valve manifold: wheels to (1, 2, 2), then the settle that turns the steam on.
    state = must(state, { type: 'interact', hotspotId: 'r3.manifold' });
    expect(state.miniGames.active).toBe('valve-manifold');
    const turns: readonly ValveWheel[] = [0, 1, 1, 2, 2];
    for (const wheel of turns) state = must(state, { type: 'turn-valve', wheel });
    state = must(state, { type: 'valve-settled' });
    expect(state.flags['steam.on']).toBe(true);
    expect(state.miniGames.active).toBeNull();

    // Oilcan from the high shelf, then the contact board in the yard.
    state = actAtHotspot(state, { type: 'interact', hotspotId: 'r3.shelf' }, manifest);
    held(state, 'oilcan');
    state = go(state, 'r3.west');
    state = actAtHotspot(state, { type: 'interact', hotspotId: 'r2.fuseboard' }, manifest);
    expect(state.miniGames.active).toBe('contact-board');
    for (const cell of contactSolution) state = must(state, { type: 'turn-contact', cell });
    expect(state.flags['circuit.closed']).toBe(true);
    expect(state.miniGames.active).toBeNull();

    // Oil the keeper for the bulb, and fit it in the lamp.
    state = actAtHotspot(state, { type: 'use', itemId: 'oilcan', hotspotId: 'r2.keeper' }, manifest);
    held(state, 'bulb');
    expect(shouldPlayEnding(state)).toBe(false);
    state = go(state, 'r2.west');
    state = actAtHotspot(state, { type: 'use', itemId: 'bulb', hotspotId: 'r1.lamp' }, manifest);
    held(state);
    expect(isLampLit(state)).toBe(true);
    expect(shouldPlayEnding(state)).toBe(true);

    // The save the engine writes at this point loads back unchanged, before and after the ending.
    expect(readSave(JSON.parse(JSON.stringify(makeSave(state))), manifest)).toEqual({ kind: 'loaded', state });
    state = must(state, { type: 'ending-seen' });
    expect(state.endingSeen).toBe(true);
    expect(shouldPlayEnding(state)).toBe(false);
    expect(readSave(JSON.parse(JSON.stringify(makeSave(state))), manifest)).toEqual({ kind: 'loaded', state });

    // Every exit still works after the ending: the slice never locks the player in.
    state = walkTo(state, manifest.start.feet, manifest);
    room(go(state, 'r1.east', 'r2.east', 'r3.west', 'r2.west'), 'lamp-stair');
  });
});
