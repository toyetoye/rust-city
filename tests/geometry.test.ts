import { describe, expect, it } from 'vitest';
import { canWalkSegment, checkReach, depthScaleAt, lowZoneAt, planWalk } from '../src/state/geometry';
import { validateManifest } from '../src/state/manifest';
import type { ContactTile, Grid4, QuarterTurn, RoomManifest, TockPose } from '../src/types/game';
import { contactSolution, feet, makeSliceManifest, rect } from './fixtures';

const manifest = makeSliceManifest();
const lampStair = manifest.rooms['lamp-stair'];
const loft = manifest.rooms['boiler-loft'];

describe('reach geometry', () => {
  it('clamps the depth scale and scales both the shoulder and arm', () => {
    expect([600, 700, 850, 1000, 1150].map((y) => depthScaleAt(y, lampStair.depthBand)))
      .toEqual([0.72, 0.72, 0.86, 1, 1]);
    const hotspot = lampStair.hotspots[0]!;
    const pose: TockPose = { roomId: lampStair.id, feet: hotspot.standPoint, height: 'tall' };
    const reach = checkReach(lampStair, pose, hotspot);
    expect(reach.shoulder).toEqual(hotspot.grabPoint);
    expect(reach.armRadius).toBeCloseTo(94.6);
    expect(reach.block).toBeNull();
  });

  it('applies stand distance, accepted height, then arm distance', () => {
    const hotspot = lampStair.hotspots[0]!;
    const pose: TockPose = { roomId: lampStair.id, feet: feet(455), height: 'short' };
    expect(checkReach(lampStair, pose, hotspot).block).toBe('stand-distance');
    expect(checkReach(lampStair, { ...pose, feet: feet(454) }, hotspot).block).toBe('height');
    const tall: TockPose = { ...pose, feet: hotspot.standPoint, height: 'tall' };
    expect(checkReach(lampStair, tall, { ...hotspot, grabPoint: feet(530, hotspot.grabPoint.y) }).block)
      .toBe('arm-distance');
  });
});

describe('swept walks', () => {
  it('routes around a concave notch while allowing movement on its edge', () => {
    const concave: RoomManifest = {
      ...lampStair,
      navPolygon: [
        feet(80, 700), feet(1840, 700), feet(1840, 1000), feet(1120, 1000),
        feet(1120, 800), feet(1000, 800), feet(1000, 1000), feet(80, 1000),
      ],
    };
    const start = feet(500, 900);
    const end = feet(1400, 900);
    expect(canWalkSegment(concave, start, end, 'short')).toBe(false);
    expect(planWalk(concave, start, end, 'normal')).toEqual({
      kind: 'complete', waypoints: [feet(1000, 800), feet(1120, 800), end],
    });
    expect(planWalk(concave, start, feet(1050, 900), 'short')).toEqual({ kind: 'no-path' });
  });

  it('stops normal height strictly before the leak on a sweep in either direction', () => {
    const near = feet(900);
    const far = feet(1200);
    expect(lowZoneAt(loft, feet(1000))).toBe('r3.leak');
    expect(lowZoneAt(loft, feet(1120, 1000))).toBe('r3.leak');
    for (const [start, end] of [[near, far], [far, near]] as const) {
      expect(canWalkSegment(loft, start, end, 'normal')).toBe(false);
      expect(planWalk(loft, start, end, 'short')).toEqual({ kind: 'complete', waypoints: [end] });
      const stopped = planWalk(loft, start, end, 'normal');
      expect(stopped.kind).toBe('blocked-low-zone');
      if (stopped.kind !== 'blocked-low-zone') throw new Error('Expected the leak to stop Tock.');
      const last = stopped.waypoints.at(-1)!;
      expect(lowZoneAt(loft, last)).toBeNull();
      expect(canWalkSegment(loft, start, last, 'normal')).toBe(true);
      expect(Math.abs(last.x - (start === near ? 1000 : 1120))).toBeCloseTo(0.01);
    }
    expect(planWalk(loft, feet(1000), far, 'normal')).toEqual({ kind: 'no-path' });
  });

  it('detours around a low zone that no longer spans the nav polygon', () => {
    const partial: RoomManifest = { ...loft, lowZones: [{ id: 'r3.leak', polygon: rect(1000, 800, 1120, 900) }] };
    const start = feet(900);
    const end = feet(1200);
    const plan = planWalk(partial, start, end, 'normal');
    expect(plan.kind).toBe('complete');
    if (plan.kind !== 'complete') throw new Error('Expected a normal-height detour.');
    expect(plan.waypoints.length).toBeGreaterThan(1);
    expect(plan.waypoints.at(-1)).toEqual(end);
    let previous = start;
    for (const next of plan.waypoints) {
      expect(canWalkSegment(partial, previous, next, 'normal')).toBe(true);
      previous = next;
    }
    expect(canWalkSegment(partial, feet(900, 900), feet(1100, 700), 'normal')).toBe(false);
  });
});

describe('slice manifest validation', () => {
  it('accepts the audited layout and traversable room fixture', () => {
    expect(validateManifest(manifest)).toEqual([]);
  });

  it('finds a bad spawn, exit arrival, stand-point and unreachable grab', () => {
    const wrongHotspot = { ...lampStair.hotspots[0]!, standPoint: feet(400, 650), grabPoint: feet(400, 250) };
    const issues = validateManifest({
      ...manifest,
      start: { roomId: 'lamp-stair', feet: feet(0) },
      rooms: {
        ...manifest.rooms,
        'lamp-stair': { ...lampStair, hotspots: [wrongHotspot, ...lampStair.hotspots.slice(1)] },
        'boiler-loft': { ...loft, arrivals: { 'r2.east': feet(1000) } },
      },
    });
    expect(issues.map(({ path }) => path)).toEqual(expect.arrayContaining([
      'start.feet', 'rooms.boiler-loft.arrivals.r2.east',
      'rooms.lamp-stair.hotspots.r1.wire.standPoint', 'rooms.lamp-stair.hotspots.r1.wire.grabPoint',
    ]));
  });

  it('rejects missing and duplicate room-specific IDs', () => {
    const wrong: RoomManifest = {
      ...lampStair,
      hotspots: [lampStair.hotspots[0]!, ...lampStair.hotspots.slice(0, 2)],
      exits: [],
      arrivals: {},
    };
    const issues = validateManifest({ ...manifest, rooms: { ...manifest.rooms, 'lamp-stair': wrong } });
    expect(issues.map(({ path }) => path)).toEqual(expect.arrayContaining([
      'rooms.lamp-stair.hotspots', 'rooms.lamp-stair.exits', 'rooms.lamp-stair.arrivals',
    ]));
  });

  it('rejects a normal-height bypass and a shelf on the wrong side of the leak', () => {
    const bypass: RoomManifest = { ...loft, lowZones: [{ id: 'r3.leak', polygon: rect(1000, 800, 1120, 1000) }] };
    const misplaced: RoomManifest = {
      ...loft,
      hotspots: loft.hotspots.map((spot) => spot.id === 'r3.shelf'
        ? { ...spot, standPoint: feet(1500), grabPoint: feet(1500, spot.grabPoint.y) }
        : spot),
    };
    for (const room of [bypass, misplaced]) {
      const issues = validateManifest({ ...manifest, rooms: { ...manifest.rooms, 'boiler-loft': room } });
      expect(issues.map(({ path }) => path)).toContain('rooms.boiler-loft.lowZones');
    }
  });

  it('rejects self-intersecting navigation and an inverted depth band', () => {
    const broken: RoomManifest = {
      ...lampStair,
      navPolygon: [feet(80, 700), feet(1840, 1000), feet(1840, 700), feet(80, 1000)],
      depthBand: { backY: 950, frontY: 700 },
    };
    const issues = validateManifest({ ...manifest, rooms: { ...manifest.rooms, 'lamp-stair': broken } });
    expect(issues.map(({ path }) => path)).toEqual(expect.arrayContaining([
      'rooms.lamp-stair.navPolygon', 'rooms.lamp-stair.depthBand',
    ]));
  });

  it('reports incomplete geometry and board arrays instead of evaluating missing entries', () => {
    const incompleteNav = new Array(4) as unknown as RoomManifest['navPolygon'];
    const incompleteZones = new Array(1) as RoomManifest['lowZones'];
    const incompleteTiles = new Array(4) as unknown as Grid4<ContactTile>;
    const issues = validateManifest({
      ...manifest,
      rooms: {
        ...manifest.rooms,
        'lamp-stair': { ...lampStair, navPolygon: incompleteNav },
        'boiler-loft': { ...loft, lowZones: incompleteZones },
      },
      contactBoard: { ...manifest.contactBoard, tiles: incompleteTiles },
    });
    expect(issues.map(({ path }) => path)).toEqual(expect.arrayContaining([
      'rooms.lamp-stair.navPolygon', 'rooms.boiler-loft.lowZones', 'contactBoard.tiles',
    ]));
  });

  it('rejects layouts with zero turns and layouts with no possible route', () => {
    const board = manifest.contactBoard;
    const tile = (row: number, column: number): ContactTile => {
      const initial = board.tiles[row]![column]!;
      return contactSolution.some((cell) => cell.row === row && cell.column === column)
        ? { ...initial, initialRotation: ((initial.initialRotation + 1) % 4) as QuarterTurn } : initial;
    };
    const solved: Grid4<ContactTile> = [
      [tile(0, 0), tile(0, 1), tile(0, 2), tile(0, 3)],
      [tile(1, 0), tile(1, 1), tile(1, 2), tile(1, 3)],
      [tile(2, 0), tile(2, 1), tile(2, 2), tile(2, 3)],
      [tile(3, 0), tile(3, 1), tile(3, 2), tile(3, 3)],
    ];
    const straight: ContactTile = { kind: 'straight', initialRotation: 0 };
    const row = [straight, straight, straight, straight] as const;
    expect(validateManifest({ ...manifest, contactBoard: { ...board, tiles: solved } }))
      .toContainEqual(expect.objectContaining({ message: expect.stringContaining('found 0') }));
    expect(validateManifest({ ...manifest, contactBoard: { ...board, tiles: [row, row, row, row] } }))
      .toContainEqual(expect.objectContaining({ message: expect.stringContaining('cannot be powered') }));
  });
});
