import type Phaser from 'phaser';
import bank from './out/foley.json';
import oggUrl from './out/foley.ogg?url';
import wavUrl from './out/foley.wav?url';

/** Offline chirp foley (see foley.cx.js), shipped as one audio sprite with per-play variation. */
export type FoleyName = 'footstep' | 'servo' | 'clunk' | 'sigh';

const KEY = 'foley';
const sprite = bank.sprite as unknown as Readonly<Record<FoleyName, readonly [number, number]>>;

export function preloadFoley(scene: Phaser.Scene): void {
  scene.load.audio(KEY, [oggUrl, wavUrl]);
}

export interface FoleyOptions {
  /** Linear gain, default 1. */
  readonly volume?: number;
  /** Random detune range in cents either way, default 120. */
  readonly spread?: number;
  /** Fixed detune in cents added before the random spread. */
  readonly detune?: number;
}

/** Play one foley sound. Silent (and harmless) if audio is locked or failed to load. */
export function playFoley(scene: Phaser.Scene, name: FoleyName, options: FoleyOptions = {}): void {
  const [startMs, lengthMs] = sprite[name];
  if (!scene.cache.audio.exists(KEY) || scene.sound.locked) return;
  const spread = options.spread ?? 120;
  const sound = scene.sound.add(KEY);
  sound.addMarker({ name, start: startMs / 1000, duration: lengthMs / 1000 });
  sound.once('complete', () => sound.destroy());
  sound.play(name, {
    volume: options.volume ?? 1,
    detune: (options.detune ?? 0) + (Math.random() * 2 - 1) * spread,
  });
}
