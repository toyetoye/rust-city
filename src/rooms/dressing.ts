import type { GameState, RoomId } from '../types/game';

/**
 * How each room is dressed: which prop sprites exist and when they show, and where the warm
 * tungsten pools fall. Geometry (where things can be touched) lives in the room manifests;
 * this file is only about what is drawn. Layer art is assets/backgrounds/<room>/{sky,mid,fore}.png.
 */
export interface PropDressing {
  /** `assets/backgrounds/<room>/prop-<name>.png`, placed from that room's props.json. */
  readonly name: string;
  readonly visible: (state: GameState) => boolean;
  /** Additive glow sprites pulse gently. */
  readonly glow?: boolean;
  /** Slow breathing motion (steam, the keeper). */
  readonly sway?: 'steam' | 'idle';
}

export interface LightPool {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** 0..1 peak brightness. */
  readonly strength: number;
  readonly on: (state: GameState) => boolean;
}

export interface RoomDressing {
  readonly props: readonly PropDressing[];
  readonly lights: readonly LightPool[];
  /** Ambient darkness multiplied over the room before lights: 0 none, 1 black. */
  readonly gloom: number;
}

const lit = (state: GameState): boolean => state.flags['lamp.bulbFitted'] && state.flags['circuit.closed'];
const always = (): boolean => true;

export const dressing: Readonly<Record<RoomId, RoomDressing>> = {
  'lamp-stair': {
    gloom: 0.12,
    props: [
      { name: 'wire', visible: (s) => !s.flags['wire.taken'] },
      { name: 'grate-glint', visible: (s) => !s.flags['grate.fished'], glow: true },
      { name: 'lamp-bulb', visible: (s) => s.flags['lamp.bulbFitted'] && !lit(s) },
      { name: 'lamp-lit', visible: lit, glow: true },
    ],
    lights: [
      // Tock's alcove: the small lamp over his charging hook.
      { x: 300, y: 780, radius: 320, strength: 0.6, on: always },
      // A weak pool by the wire so the first hotspot reads.
      { x: 735, y: 600, radius: 200, strength: 0.36, on: (s) => !s.flags['wire.taken'] },
      // The great lamp, once it has a bulb and current.
      { x: 1440, y: 640, radius: 700, strength: 0.72, on: lit },
      { x: 1440, y: 940, radius: 560, strength: 0.42, on: lit },
      // The whole stair warms a little: the quarter is no longer dark.
      { x: 1300, y: 720, radius: 1500, strength: 0.3, on: lit },
    ],
  },
  'tinkers-yard': {
    gloom: 0.1,
    props: [
      { name: 'cart-magnet', visible: (s) => !s.flags['magnet.taken'] },
      { name: 'keeper', visible: always, sway: 'idle' },
      { name: 'case-bulb', visible: (s) => !s.flags['keeper.oiled'] },
      { name: 'shutter', visible: (s) => !s.flags['steam.on'] },
      { name: 'fuse-glow', visible: (s) => s.flags['circuit.closed'], glow: true },
    ],
    lights: [
      { x: 900, y: 660, radius: 400, strength: 0.8, on: always },
      { x: 1250, y: 690, radius: 240, strength: 0.55, on: (s) => s.flags['steam.on'] },
      { x: 460, y: 860, radius: 210, strength: 0.32, on: (s) => !s.flags['magnet.taken'] },
    ],
  },
  'boiler-loft': {
    gloom: 0.1,
    props: [
      { name: 'oilcan', visible: (s) => !s.flags['oilcan.taken'] },
      { name: 'manifold-wheel', visible: (s) => s.flags['manifold.wheelFitted'] },
      { name: 'generator-glow', visible: (s) => s.flags['steam.on'], glow: true },
      { name: 'steam-leak', visible: always, sway: 'steam' },
    ],
    lights: [
      { x: 560, y: 610, radius: 250, strength: 0.55, on: (s) => !s.flags['oilcan.taken'] },
      { x: 1540, y: 700, radius: 350, strength: 0.75, on: always },
      { x: 1000, y: 520, radius: 440, strength: 0.35, on: (s) => s.flags['steam.on'] },
    ],
  },
};
