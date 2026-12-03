import Phaser from 'phaser';
import type { Height, Point } from '../types/game';
import { BODY_HEIGHT, SHOULDER_HEIGHT, STRETCH_STEP_MS } from './tuning';
import { tweenTo, wait } from './util';

/**
 * Placeholder Tock: five inked parts (base, body, neck, head, arm) assembled into a telescoping
 * rig. The final animated sprite comes from the sprite lane; this stands in for it and keeps the
 * same footprint: body height 130 / 220 / 330 and shoulder 70 / 150 / 290 at depth scale 1.
 */
interface Rig {
  /** Bottom of the body above the ground line. Short sinks the body into the base. */
  body: number;
  /** Bottom of the head above the ground line. */
  head: number;
  /** Arm pivot above the ground line. */
  shoulder: number;
}

const HEAD_HEIGHT = 60;
const NECK_FOOT = 118;
const POSES: Readonly<Record<Height, Rig>> = {
  short: { body: -4, head: BODY_HEIGHT.short - HEAD_HEIGHT, shoulder: SHOULDER_HEIGHT.short },
  normal: { body: 40, head: BODY_HEIGHT.normal - HEAD_HEIGHT, shoulder: SHOULDER_HEIGHT.normal },
  tall: { body: 40, head: BODY_HEIGHT.tall - HEAD_HEIGHT, shoulder: SHOULDER_HEIGHT.tall },
};
const ARM_REST = Phaser.Math.DegToRad(72);

export class Tock {
  readonly container: Phaser.GameObjects.Container;
  height: Height = 'normal';
  /** 1 facing right, -1 facing left. */
  facing: 1 | -1 = 1;
  /** Depth scale at the feet, set by the scene. */
  scale = 1;

  private readonly base: Phaser.GameObjects.Image;
  private readonly body: Phaser.GameObjects.Image;
  private readonly neck: Phaser.GameObjects.Image;
  private readonly head: Phaser.GameObjects.Image;
  private readonly arm: Phaser.GameObjects.Image;
  private readonly rig: Rig = { ...POSES.normal };
  /** Transient offsets layered on the rig by gestures. */
  private reaching = false;
  private readonly fx = { bob: 0, headTilt: 0, lean: 0, squash: 0, armAngle: ARM_REST };

  constructor(private readonly scene: Phaser.Scene) {
    this.body = scene.add.image(0, 0, 'art/tock-body').setOrigin(0.5, 1);
    this.neck = scene.add.image(0, 0, 'art/tock-neck').setOrigin(0.5, 1);
    this.base = scene.add.image(0, 0, 'art/tock-base').setOrigin(0.5, 1);
    this.head = scene.add.image(0, 0, 'art/tock-head').setOrigin(0.5, 1);
    this.arm = scene.add.image(0, 0, 'art/tock-arm').setOrigin(12 / 116, 0.5);
    this.container = scene.add.container(0, 0, [this.neck, this.body, this.base, this.head, this.arm]);
    this.apply();
  }

  get feet(): Point {
    return { x: this.container.x, y: this.container.y };
  }

  /** World position of the arm pivot. */
  get shoulder(): Point {
    return { x: this.container.x, y: this.container.y - this.rig.shoulder * this.scale };
  }

  /** World-space box around the body, for hover and drag. */
  bounds(): Phaser.Geom.Rectangle {
    const w = 130 * this.scale;
    const h = (this.rig.head + HEAD_HEIGHT) * this.scale;
    return new Phaser.Geom.Rectangle(this.container.x - w / 2, this.container.y - h, w, h);
  }

  place(feet: Point, scale: number): void {
    this.scale = scale;
    this.container.setPosition(feet.x, feet.y);
    this.container.setDepth(100 + feet.y);
    this.apply();
  }

  face(direction: number): void {
    if (direction !== 0) this.facing = direction > 0 ? 1 : -1;
    this.apply();
  }

  /** Snap to a height with no animation (load, room arrival). */
  snapHeight(height: Height): void {
    this.height = height;
    Object.assign(this.rig, POSES[height]);
    this.apply();
  }

  /** One telescoping step; takes the stretch step time. */
  async stepHeight(height: Height): Promise<void> {
    this.height = height;
    await tweenTo(this.scene, this.rig, { ...POSES[height] }, STRETCH_STEP_MS, 'Back.easeOut', () => this.apply());
    this.apply();
  }

  /** Call every frame while walking: a rolling bob. */
  walkCycle(timeMs: number): void {
    this.fx.bob = Math.sin(timeMs / 70) * 3;
    this.fx.headTilt = Math.sin(timeMs / 140) * 0.05;
    this.fx.armAngle = ARM_REST + Math.sin(timeMs / 140) * 0.3;
    this.apply();
  }

  rest(): void {
    this.fx.bob = 0;
    this.fx.headTilt = 0;
    this.fx.lean = 0;
    this.fx.squash = 0;
    this.fx.armAngle = ARM_REST;
    this.apply();
  }

  /** Swing the arm out toward a world point and back. `hold` runs at full extension. */
  async reach(target: Point, hold?: () => void): Promise<void> {
    const pivot = this.shoulder;
    this.face(target.x - pivot.x || this.facing);
    const local = Math.atan2(target.y - pivot.y, (target.x - pivot.x) * this.facing);
    this.reaching = true;
    await tweenTo(this.scene, this.fx, { armAngle: local }, 220, 'Cubic.easeOut', () => this.apply());
    hold?.();
    await wait(this.scene, 140);
    await tweenTo(this.scene, this.fx, { armAngle: ARM_REST }, 260, 'Sine.easeInOut', () => this.apply());
    this.reaching = false;
    this.apply();
  }

  /** Crane toward something out of reach, then sag: the wordless "can't reach". */
  async miss(target: Point): Promise<void> {
    const pivot = this.shoulder;
    this.face(target.x - pivot.x || this.facing);
    const local = Math.atan2(target.y - pivot.y, (target.x - pivot.x) * this.facing);
    this.reaching = true;
    await tweenTo(this.scene, this.fx, { armAngle: local, headTilt: target.y < pivot.y ? -0.22 : 0.2 }, 260, 'Cubic.easeOut', () => this.apply());
    await wait(this.scene, 220);
    await tweenTo(this.scene, this.fx, { armAngle: ARM_REST, headTilt: 0 }, 320, 'Sine.easeInOut', () => this.apply());
    this.reaching = false;
    this.apply();
  }

  async shrug(): Promise<void> {
    await tweenTo(this.scene, this.fx, { bob: 9, armAngle: ARM_REST - 0.9, headTilt: 0.16 }, 200, 'Cubic.easeOut', () => this.apply());
    await wait(this.scene, 260);
    await tweenTo(this.scene, this.fx, { bob: 0, armAngle: ARM_REST, headTilt: 0 }, 300, 'Sine.easeInOut', () => this.apply());
  }

  /** Recoil from the steam leak. */
  async flinch(): Promise<void> {
    await tweenTo(this.scene, this.fx, { lean: -0.3, squash: 0.12, armAngle: ARM_REST - 1.6 }, 110, 'Cubic.easeOut', () => this.apply());
    await wait(this.scene, 180);
    await tweenTo(this.scene, this.fx, { lean: 0, squash: 0, armAngle: ARM_REST }, 320, 'Bounce.easeOut', () => this.apply());
  }

  /** Head meets low ceiling. */
  async bonk(): Promise<void> {
    await tweenTo(this.scene, this.fx, { bob: 16 }, 90, 'Cubic.easeOut', () => this.apply());
    await tweenTo(this.scene, this.fx, { bob: -6, squash: 0.16, headTilt: 0.2 }, 90, 'Cubic.easeIn', () => this.apply());
    await wait(this.scene, 160);
    await tweenTo(this.scene, this.fx, { bob: 0, squash: 0, headTilt: 0 }, 260, 'Sine.easeOut', () => this.apply());
  }

  async celebrate(): Promise<void> {
    for (let hop = 0; hop < 3; hop += 1) {
      await tweenTo(this.scene, this.fx, { bob: 26, armAngle: ARM_REST - 2.4, headTilt: -0.15 }, 190, 'Cubic.easeOut', () => this.apply());
      await tweenTo(this.scene, this.fx, { bob: 0, armAngle: ARM_REST - 1.9 }, 170, 'Cubic.easeIn', () => this.apply());
    }
    await tweenTo(this.scene, this.fx, { armAngle: ARM_REST, headTilt: 0 }, 300, 'Sine.easeInOut', () => this.apply());
  }

  private apply(): void {
    const { rig, fx } = this;
    const squashY = 1 - fx.squash;
    this.container.setScale(this.scale * this.facing * (1 + fx.squash * 0.5), this.scale * squashY);
    this.container.setRotation(fx.lean * 0.25 * this.facing);
    this.base.setPosition(0, 0);
    this.body.setPosition(0, -rig.body - fx.bob * 0.5);
    const headY = -rig.head - fx.bob;
    this.head.setPosition(2, headY).setRotation(fx.headTilt);
    const neckLength = Math.max(0, rig.head + 10 - NECK_FOOT);
    this.neck.setVisible(neckLength > 4);
    this.neck.setPosition(0, -NECK_FOOT + 6 - fx.bob * 0.5);
    this.neck.setDisplaySize(40, Math.max(1, neckLength + fx.bob * 0.5));
    // A hanging arm never dips below the ground line: crouched, it rests further forward.
    const droop = Math.asin(Math.min(1, Math.max(0, rig.shoulder + fx.bob - 10) / 104));
    // A deliberate reach may point at the floor (the grate); a resting arm may not.
    this.arm.setPosition(4, -rig.shoulder - fx.bob).setRotation(this.reaching ? fx.armAngle : Math.min(fx.armAngle, droop));
  }
}
