import type Phaser from 'phaser';

/** Run a tween and resolve when it completes (or immediately if the scene is shutting down). */
export function tweenTo(
  scene: Phaser.Scene,
  targets: object,
  props: Record<string, number>,
  duration: number,
  ease = 'Sine.easeInOut',
  onUpdate?: () => void,
): Promise<void> {
  return new Promise((resolve) => {
    scene.tweens.add({ targets, ...props, duration, ease, onUpdate, onComplete: () => resolve(), onStop: () => resolve() });
  });
}

export function wait(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise((resolve) => {
    scene.time.delayedCall(ms, () => resolve());
  });
}
