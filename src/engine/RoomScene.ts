import Phaser from 'phaser';
import { playFoley, preloadFoley } from '../audio/foley';
import { sliceManifest } from '../rooms';
import { dressing, type LightPool, type PropDressing } from '../rooms/dressing';
import type {
  ExitManifest,
  Height,
  HotspotManifest,
  InteractionHotspotId,
  ItemId,
  MiniGameId,
  Point,
  ReachResult,
  RoomManifest,
  SliceManifest,
  TockPose,
  TravelHeight,
} from '../types/game';
import { preloadTextures, propBox } from './assets';
import { DebugEditor, type DebugHost } from './DebugEditor';
import { distance, pointInPolygon } from './geometry';
import { InventoryBar, type BarHost } from './InventoryBar';
import { ContactPanel, ValvePanel, type PanelHost } from './panels';
import { checkReach, depthScaleAt, getFlitPerch, lowZoneAt, planWalk, shouldPlayEnding } from './state';
import { Store } from './store';
import { Tock } from './Tock';
import {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  DOUBLE_CLICK_MS,
  DRAG_THRESHOLD,
  MISSES_BEFORE_BUBBLE,
  WALK_SPEED,
} from './tuning';
import { tweenTo, wait } from './util';

type Pending =
  | { readonly kind: 'hotspot'; readonly id: InteractionHotspotId; readonly item: ItemId | null }
  | { readonly kind: 'exit'; readonly exit: ExitManifest };

interface Walk {
  readonly points: Point[];
  /** The plan stops at the edge of a low zone: flinch on arrival. */
  readonly blocked: boolean;
}

interface LiveProp {
  readonly sprite: Phaser.GameObjects.Image;
  readonly dressing: PropDressing;
  readonly home: Point;
}

interface LiveLight {
  readonly sprite: Phaser.GameObjects.Image;
  readonly pool: LightPool;
  level: number;
}

const HEIGHTS: readonly Height[] = ['short', 'normal', 'tall'];
const AMBER = 0xf2b857;
const DEPTH = { sky: 0, mid: 10, prop: 20, flit: 60, fore: 2000, gloom: 2100, light: 2200, motes: 2300, grain: 2400 } as const;

declare global {
  interface Window {
    /** Dev-server only: lets the Playwright slice check drive and read the game. */
    __rustCity?: { readonly store: Store; readonly scene: RoomScene };
  }
}

/**
 * The one gameplay scene: draws the current room in layers, walks Tock, resolves clicks through
 * the reach rules, and owns the HUD (inventory bar, stretch handles, bubbles, close-up panels).
 * World objects render through the main camera (which carries the bloom and vignette filters);
 * HUD objects render through a second, unfiltered camera.
 */
export class RoomScene extends Phaser.Scene implements BarHost, PanelHost, DebugHost {
  store!: Store;
  manifest!: SliceManifest;
  private uiCam!: Phaser.Cameras.Scene2D.Camera;
  private tock!: Tock;
  private bar!: InventoryBar;
  private editor: DebugEditor | null = null;
  private panel: ValvePanel | ContactPanel | null = null;

  private roomObjects: Phaser.GameObjects.GameObject[] = [];
  private sky: Phaser.GameObjects.Image | null = null;
  private fore: Phaser.GameObjects.Image | null = null;
  private props: LiveProp[] = [];
  private pools: LiveLight[] = [];
  private gloom!: Phaser.GameObjects.Image;
  private flit!: Phaser.GameObjects.Image;
  private flitAnchor: Point | null = null;
  /** After the ending Flit has come home and rides on Tock's head. */
  private flitHome = false;
  private handleUp!: Phaser.GameObjects.Image;
  private handleDown!: Phaser.GameObjects.Image;
  private bubble: Phaser.GameObjects.Container | null = null;

  private walk: Walk | null = null;
  private pending: Pending | null = null;
  /** True while a gesture, pickup, height step or transition is playing: input is ignored. */
  private locked = false;
  private retracting = false;
  private ending = false;
  private tockPress: { readonly y: number } | null = null;
  private exitPair: { readonly id: string; readonly room: string; readonly at: number; used: boolean } | null = null;
  private skipAfterRetract: ExitManifest | null = null;
  private swallowUntil = 0;
  private misses: { id: string; count: number } = { id: '', count: 0 };
  private lastStep = 0;

  constructor() {
    super('room');
  }

  get canvas(): HTMLCanvasElement {
    return this.game.canvas;
  }

  preload(): void {
    preloadTextures(this);
    preloadFoley(this);
  }

  create(): void {
    const params = new URLSearchParams(window.location.search);
    // `?fresh=1` starts a new game and leaves the stored save alone (used by the QA run).
    const fresh = params.get('fresh') === '1';
    this.manifest = structuredClone(sliceManifest);
    this.store = new Store(this.manifest, !fresh);

    this.uiCam = this.cameras.add(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
    this.makeFxTextures();
    this.addFilters();
    this.addAtmosphere();

    this.tock = new Tock(this);
    this.world(this.tock.container);
    this.flit = this.world(this.add.image(0, 0, 'art/flit').setDepth(DEPTH.flit).setAlpha(0.8).setVisible(false));

    this.bar = new InventoryBar(this, this);
    this.handleUp = this.makeHandle('art/handle-up', 1);
    this.handleDown = this.makeHandle('art/handle-down', -1);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => this.onPointerDown(pointer, over));
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => this.onPointerUp(pointer));
    this.store.subscribe(() => this.refresh());

    this.loadRoom();
    if (params.get('debug') === '1') this.editor = new DebugEditor(this);
    if (import.meta.env.DEV) window.__rustCity = { store: this.store, scene: this };
    this.openPanelFromState();
    this.checkEnding();
  }

  // ---------------------------------------------------------------- cameras and layers

  /** Register an object with the filtered world camera only. */
  world<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.uiCam.ignore(object);
    return object;
  }

  /** Register an object with the HUD camera only. */
  ui<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.cameras.main.ignore(object);
    return object;
  }

  private makeFxTextures(): void {
    const glow = this.textures.createCanvas('fx/glow', 256, 256);
    if (glow !== null) {
      const ctx = glow.getContext();
      const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      gradient.addColorStop(0, 'rgba(255,255,255,0.62)');
      gradient.addColorStop(0.35, 'rgba(255,255,255,0.34)');
      gradient.addColorStop(0.7, 'rgba(255,255,255,0.1)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 256);
      glow.refresh();
    }
    const mote = this.textures.createCanvas('fx/mote', 16, 16);
    if (mote !== null) {
      const ctx = mote.getContext();
      const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
      gradient.addColorStop(0, 'rgba(255,244,214,0.9)');
      gradient.addColorStop(1, 'rgba(255,244,214,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 16, 16);
      mote.refresh();
    }
  }

  /** Phaser 4 unified filters on the world camera: warm bloom, then a soot vignette. */
  private addFilters(): void {
    const filters = this.cameras.main.filters.internal;
    const bloom = filters.addParallelFilters();
    bloom.top.addThreshold(0.6, 0.95);
    bloom.top.addBlur(1, 2, 2, 1.3, 0xffffff, 6);
    bloom.blend.blendMode = Phaser.BlendModes.ADD;
    bloom.blend.amount = 0.5;
    filters.addVignette(0.5, 0.5, 0.86, 0.36, 0x100c0a);
  }

  /** Things that stay through every room: gloom wash, dust motes, paper grain. */
  private addAtmosphere(): void {
    this.gloom = this.world(
      this.add.image(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, 'art/shade').setDisplaySize(DESIGN_WIDTH, DESIGN_HEIGHT).setDepth(DEPTH.gloom),
    );
    const motes = this.add.particles(0, 0, 'fx/mote', {
      x: { min: 0, max: DESIGN_WIDTH },
      y: { min: 260, max: 1000 },
      lifespan: { min: 7000, max: 12000 },
      speedX: { min: -9, max: 9 },
      speedY: { min: -7, max: 3 },
      scale: { min: 0.25, max: 0.9 },
      alpha: { start: 0, end: 0.55, ease: (t: number) => Math.sin(Math.PI * t) },
      frequency: 240,
      quantity: 1,
      tint: 0xf5dca6,
      blendMode: Phaser.BlendModes.ADD,
      advance: 9000,
    });
    this.world(motes.setDepth(DEPTH.motes));
    if (this.textures.exists('overlays/paper-grain')) {
      const grain = this.add.tileSprite(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, DESIGN_WIDTH, DESIGN_HEIGHT, 'overlays/paper-grain');
      this.world(grain.setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(0.9).setDepth(DEPTH.grain));
    }
  }

  private makeHandle(key: string, direction: 1 | -1): Phaser.GameObjects.Image {
    const handle = this.ui(this.add.image(0, 0, key).setDepth(4000).setVisible(false).setInteractive());
    handle.on('pointerdown', () => void this.requestHeight(direction));
    return handle;
  }

  // ---------------------------------------------------------------- room build and refresh

  room(): RoomManifest {
    return this.manifest.rooms[this.store.state.tock.roomId];
  }

  pose(): TockPose {
    return { roomId: this.store.state.tock.roomId, feet: this.tock.feet, height: this.tock.height };
  }

  reach(hotspotId: string): ReachResult | null {
    const hotspot = this.room().hotspots.find((entry) => entry.id === hotspotId);
    return hotspot === undefined ? null : checkReach(this.room(), this.pose(), hotspot);
  }

  panelOpen(): boolean {
    return this.panel !== null;
  }

  onGeometryChanged(): void {
    this.placeTock(this.tock.feet);
    this.refresh();
  }

  private loadRoom(): void {
    for (const object of this.roomObjects) object.destroy();
    this.roomObjects = [];
    this.props = [];
    this.pools = [];
    this.walk = null;
    this.pending = null;
    this.bubble?.destroy();
    this.bubble = null;

    const state = this.store.state;
    const id = state.tock.roomId;
    const look = dressing[id];
    const layer = (name: string, depth: number): Phaser.GameObjects.Image | null => {
      if (!this.textures.exists(`${id}/${name}`)) return null;
      const image = this.world(this.add.image(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, `${id}/${name}`).setDepth(depth));
      this.roomObjects.push(image);
      return image;
    };
    this.sky = layer('sky', DEPTH.sky);
    layer('mid', DEPTH.mid);
    this.fore = layer('fore', DEPTH.fore);

    for (const prop of look.props) {
      const box = propBox(id, prop.name);
      const key = `${id}/prop-${prop.name}`;
      if (box === null || !this.textures.exists(key)) continue;
      const sprite = this.world(this.add.image(box.x, box.y, key).setOrigin(0, 0).setDepth(DEPTH.prop));
      this.roomObjects.push(sprite);
      this.props.push({ sprite, dressing: prop, home: { x: box.x, y: box.y } });
    }
    for (const pool of look.lights) {
      const sprite = this.world(
        this.add.image(pool.x, pool.y, 'fx/glow').setDisplaySize(pool.radius * 2, pool.radius * 2).setTint(AMBER).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.light).setAlpha(0),
      );
      this.roomObjects.push(sprite);
      this.pools.push({ sprite, pool, level: pool.on(state) ? pool.strength : 0 });
    }
    this.gloom.setAlpha(look.gloom);
    this.tock.snapHeight(state.tock.height);
    this.tock.rest();
    this.placeTock(state.tock.feet);
    this.refresh();
  }

  /** Bring everything drawn in line with the state. Safe to call at any time. */
  private refresh(): void {
    const state = this.store.state;
    for (const prop of this.props) prop.sprite.setVisible(prop.dressing.visible(state));
    if (!this.bar.busy && !this.bar.dragging) this.bar.sync(state.inventory);
    const perch = getFlitPerch(state, this.room());
    this.flitHome = state.endingSeen;
    this.flitAnchor = perch === null || this.flitHome ? null : perch.anchor;
    if (!this.ending) this.flit.setVisible(this.flitAnchor !== null || this.flitHome).setDepth(this.flitHome ? DEPTH.fore - 1 : DEPTH.flit);
  }

  private placeTock(feet: Point): void {
    this.tock.place(feet, depthScaleAt(feet.y, this.room().depthBand));
  }

  // ---------------------------------------------------------------- input

  private hotspotAt(point: Point): HotspotManifest | null {
    return this.room().hotspots.find((hotspot) => pointInPolygon(point, hotspot.hitArea)) ?? null;
  }

  private exitAt(point: Point): ExitManifest | null {
    return this.room().exits.find((exit) => pointInPolygon(point, exit.hitArea)) ?? null;
  }

  private onPointerDown(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]): void {
    if (over.length > 0 || this.panel !== null || this.ending) return;
    if (this.time.now < this.swallowUntil) {
      // The second click of an exit pair that already arrived: it must not act in the new room.
      this.swallowUntil = 0;
      return;
    }
    const point = { x: pointer.x, y: pointer.y };
    const exit = this.exitAt(point);
    if (exit !== null) {
      this.clickExit(exit);
      return;
    }
    this.exitPair = null;
    if (this.locked) return;
    if (this.tock.bounds().contains(point.x, point.y)) {
      this.tockPress = { y: point.y };
      return;
    }
    const hotspot = this.hotspotAt(point);
    if (hotspot !== null) {
      void this.approach(hotspot.id, null);
      return;
    }
    if (pointInPolygon(point, this.room().navPolygon)) void this.walkTo(point, null);
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    const press = this.tockPress;
    this.tockPress = null;
    if (press === null || this.bar.dragging) return;
    const dy = pointer.y - press.y;
    if (dy <= -DRAG_THRESHOLD) void this.requestHeight(1);
    else if (dy >= DRAG_THRESHOLD) void this.requestHeight(-1);
  }

  // ---------------------------------------------------------------- BarHost

  canDrag(): boolean {
    return !this.locked && this.panel === null && !this.ending;
  }

  onDragStart(): void {
    // Inventory rule 8: a drag stops the walk where Tock is and clears the pending action.
    this.stopWalk();
    this.exitPair = null;
    this.tockPress = null;
  }

  onCombine(first: ItemId, second: ItemId): boolean {
    const combined = this.store.dispatch({ type: 'combine', first, second });
    if (combined) {
      playFoley(this, 'clunk', { detune: 300 });
      this.bar.sync(this.store.state.inventory);
      this.bar.reveal();
    }
    return combined;
  }

  onDropWorld(item: ItemId, at: Point): boolean {
    if (!this.canDrag()) return false;
    const hotspot = this.hotspotAt(at);
    if (hotspot === null) return false;
    void this.approach(hotspot.id, item);
    return true;
  }

  // ---------------------------------------------------------------- walking

  /** Stop where Tock stands, drop whatever he was on his way to do, and record the pose. */
  private stopWalk(): void {
    this.pending = null;
    if (this.walk === null) return;
    this.walk = null;
    this.tock.rest();
    this.commitPose();
  }

  /**
   * Record where Tock stands. The state accepts one straight legal segment (or one height step in
   * place) per commit, so walking commits at every waypoint. If it refuses, show what it kept.
   */
  private commitPose(): void {
    const pose = this.pose();
    this.store.dispatch({ type: 'set-pose', pose });
    const kept = this.store.state.tock;
    if (kept.roomId !== pose.roomId) return;
    if (kept.feet.x !== pose.feet.x || kept.feet.y !== pose.feet.y) this.placeTock(kept.feet);
  }

  private async walkTo(target: Point, pending: Pending | null): Promise<void> {
    this.stopWalk();
    this.pending = pending;
    if (this.tock.height === 'tall') {
      // Walking retracts tall to normal first. A matching second exit click is still accepted.
      this.locked = true;
      this.retracting = true;
      playFoley(this, 'servo', { detune: -300 });
      await this.tock.stepHeight('normal');
      this.commitPose();
      this.retracting = false;
      this.locked = false;
      const skip = this.skipAfterRetract;
      this.skipAfterRetract = null;
      if (skip !== null && this.trySkip(skip)) return;
    }
    const plan = planWalk(this.room(), this.tock.feet, target, this.tock.height as TravelHeight);
    if (plan.kind === 'no-path') {
      this.pending = null;
      await this.gesture(async () => {
        playFoley(this, 'sigh');
        await this.tock.shrug();
      });
      return;
    }
    this.walk = { points: [...plan.waypoints], blocked: plan.kind === 'blocked-low-zone' };
  }

  private stepWalk(time: number, delta: number): void {
    const walk = this.walk;
    if (walk === null) return;
    const height = this.tock.height as TravelHeight;
    let budget = WALK_SPEED[height] * this.tock.scale * (delta / 1000);
    let feet = this.tock.feet;
    while (budget > 0) {
      const next = walk.points[0];
      if (next === undefined) break;
      const gap = distance(feet, next);
      if (gap <= budget) {
        budget -= gap;
        walk.points.shift();
        this.placeTock(next);
        this.commitPose();
        feet = this.tock.feet;
        if (feet !== next && (feet.x !== next.x || feet.y !== next.y)) {
          // The state refused the segment: stop where it kept him.
          walk.points.length = 0;
          break;
        }
      } else {
        this.tock.face(next.x - feet.x);
        feet = { x: feet.x + ((next.x - feet.x) / gap) * budget, y: feet.y + ((next.y - feet.y) / gap) * budget };
        budget = 0;
      }
    }
    this.placeTock(feet);
    this.tock.walkCycle(time);
    if (time - this.lastStep > (height === 'short' ? 430 : 270)) {
      this.lastStep = time;
      playFoley(this, 'footstep', { volume: height === 'short' ? 0.5 : 0.8 });
    }
    if (walk.points.length === 0) void this.arrive(walk);
  }

  private async arrive(walk: Walk): Promise<void> {
    if (this.walk !== walk) return;
    this.walk = null;
    this.tock.rest();
    this.commitPose();
    const pending = this.pending;
    this.pending = null;
    if (walk.blocked) {
      // Normal height at the edge of the steam: flinch, and the errand is forgotten.
      await this.gesture(async () => {
        playFoley(this, 'servo', { detune: 700, volume: 0.8 });
        await this.tock.flinch();
      });
      return;
    }
    if (pending === null) return;
    if (pending.kind === 'exit') await this.takeExit(pending.exit, 'walk');
    else await this.approach(pending.id, pending.item, true);
  }

  /** Run a short locked animation. */
  private async gesture(play: () => Promise<void>): Promise<void> {
    this.locked = true;
    try {
      await play();
    } finally {
      this.locked = false;
    }
  }

  // ---------------------------------------------------------------- height

  private async requestHeight(direction: 1 | -1): Promise<void> {
    if (this.locked || this.panel !== null || this.ending || this.bar.dragging) return;
    // A height step stops the walk and clears its action before anything else.
    this.stopWalk();
    this.exitPair = null;
    const next = HEIGHTS[HEIGHTS.indexOf(this.tock.height) + direction];
    if (next === undefined) return;
    if (direction > 0 && this.tock.height === 'short' && lowZoneAt(this.room(), this.tock.feet) !== null) {
      await this.gesture(async () => {
        playFoley(this, 'clunk', { detune: 500 });
        await this.tock.bonk();
      });
      return;
    }
    await this.gesture(async () => {
      playFoley(this, 'servo', { detune: direction > 0 ? 200 : -400 });
      await this.tock.stepHeight(next);
      this.commitPose();
      // The state has the last word: if it refused the pose, show what it kept.
      const kept = this.store.state.tock.height;
      if (kept !== this.tock.height) this.tock.snapHeight(kept);
    });
  }

  // ---------------------------------------------------------------- hotspots

  /**
   * Click resolution (reach-and-stretch rule 7): interact if reachable; otherwise walk to the
   * stand-point; at the stand-point with the wrong height, crane and fall short.
   */
  private async approach(id: InteractionHotspotId, item: ItemId | null, arrived = false): Promise<void> {
    const hotspot = this.room().hotspots.find((entry) => entry.id === id);
    if (hotspot === undefined) return;
    if (!arrived) this.stopWalk();
    const reach = checkReach(this.room(), this.pose(), hotspot);
    if (reach.block === null) {
      await this.interact(hotspot, item);
      return;
    }
    if (reach.block !== 'stand-distance' || arrived) {
      await this.miss(hotspot);
      return;
    }
    await this.walkTo(hotspot.standPoint, { kind: 'hotspot', id, item });
  }

  private async miss(hotspot: HotspotManifest): Promise<void> {
    this.misses = this.misses.id === hotspot.id ? { id: hotspot.id, count: this.misses.count + 1 } : { id: hotspot.id, count: 1 };
    await this.gesture(async () => {
      await this.tock.miss(hotspot.grabPoint);
      playFoley(this, 'sigh', { volume: 0.7 });
    });
    const accepted = hotspot.acceptedHeights;
    if (this.misses.count >= MISSES_BEFORE_BUBBLE && accepted !== undefined && accepted[0] !== undefined) {
      const wanted = HEIGHTS.indexOf(accepted[0]);
      const have = HEIGHTS.indexOf(this.tock.height);
      if (wanted !== have) this.showBubble([wanted > have ? 'art/glyph-stretch-up' : 'art/glyph-crouch-down']);
    }
  }

  private async interact(hotspot: HotspotManifest, item: ItemId | null): Promise<void> {
    this.misses = { id: '', count: 0 };
    const before = this.store.state;
    let changed = false;
    this.locked = true;
    await this.tock.reach(hotspot.grabPoint, () => {
      changed = this.store.dispatch(
        item === null ? { type: 'interact', hotspotId: hotspot.id } : { type: 'use', itemId: item, hotspotId: hotspot.id },
      );
      if (changed) playFoley(this, 'clunk');
    });
    const after = this.store.state;
    if (changed) {
      const gained = after.inventory.find((entry) => !before.inventory.includes(entry));
      if (gained !== undefined) this.bar.flyIn(gained, hotspot.grabPoint, after.inventory);
      else this.bar.sync(after.inventory);
    } else if (item !== null) {
      // Wrong item for this thing: a head-shake, and the item is still in its slot.
      playFoley(this, 'sigh');
      await this.tock.shrug();
    } else {
      this.showClue(hotspot.id);
    }
    this.locked = false;
    this.openPanelFromState();
    this.checkEnding();
  }

  /** Wordless prerequisite cues for hotspots that did nothing when touched. */
  private showClue(id: InteractionHotspotId): void {
    const flags = this.store.state.flags;
    if ((id === 'r2.keeper' || id === 'r2.bulbcase') && !flags['keeper.oiled']) this.showBubble(['art/item-oilcan', 'art/glyph-balance', 'art/item-bulb']);
    else if (id === 'r2.fuseboard' && !flags['steam.on']) this.showBubble(['art/glyph-gauge-slack']);
    else if ((id === 'r3.manifold' || id === 'r2.vent') && !flags['manifold.wheelFitted']) this.showBubble(['art/glyph-wheel-outline']);
  }

  private showBubble(keys: readonly string[]): void {
    this.bubble?.destroy();
    const head = this.tock.bounds();
    const x = Phaser.Math.Clamp(head.centerX + 150, 180, DESIGN_WIDTH - 180);
    const y = Phaser.Math.Clamp(head.top - 110, 140, DESIGN_HEIGHT - 140);
    const parts: Phaser.GameObjects.GameObject[] = [this.add.image(0, 0, 'art/bubble')];
    const spacing = keys.length > 2 ? 66 : 84;
    keys.forEach((key, index) => {
      const offset = (index - (keys.length - 1) / 2) * spacing;
      parts.push(this.add.image(5 + offset, -20, key).setScale(keys.length > 2 ? 0.6 : 0.8));
    });
    const bubble = this.ui(this.add.container(x, y, parts)).setDepth(4500).setAlpha(0).setScale(0.8);
    this.bubble = bubble;
    this.tweens.add({ targets: bubble, alpha: 1, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.time.delayedCall(2600, () => {
      if (this.bubble !== bubble) return;
      this.tweens.add({ targets: bubble, alpha: 0, duration: 300, onComplete: () => bubble.destroy() });
      this.bubble = null;
    });
  }

  // ---------------------------------------------------------------- exits

  private clickExit(exit: ExitManifest): void {
    const now = this.time.now;
    const roomId = this.room().id;
    const pair = this.exitPair;
    if (pair !== null && !pair.used && pair.id === exit.id && pair.room === roomId && now - pair.at <= DOUBLE_CLICK_MS) {
      // Second click of the pair: skip the walk if the whole route is legal. One pair, one transition.
      pair.used = true;
      if (this.retracting) this.skipAfterRetract = exit;
      else if (!this.locked) this.trySkip(exit);
      return;
    }
    if (this.locked) return;
    this.exitPair = { id: exit.id, room: roomId, at: now, used: false };
    void this.walkTo(exit.standPoint, { kind: 'exit', exit });
  }

  /** Honour a double-click skip only when a complete route exists at the travel height. */
  private trySkip(exit: ExitManifest): boolean {
    if (this.tock.height === 'tall') return false;
    const plan = planWalk(this.room(), this.tock.feet, exit.standPoint, this.tock.height);
    if (plan.kind !== 'complete') return false; // the ordinary walk from the first click carries on
    this.walk = null;
    this.pending = null;
    this.tock.rest();
    this.commitPose();
    void this.takeExit(exit, 'skip');
    return true;
  }

  private async takeExit(exit: ExitManifest, mode: 'walk' | 'skip'): Promise<void> {
    if (this.locked) return;
    this.locked = true;
    const moved = this.store.dispatch({ type: 'take-exit', roomId: this.room().id, exitId: exit.id, mode });
    if (moved) {
      // A late second click of this pair lands in the next room: swallow it.
      const pair = this.exitPair;
      if (pair !== null && !pair.used) this.swallowUntil = pair.at + DOUBLE_CLICK_MS;
      this.exitPair = null;
      this.cameras.main.fadeOut(170, 16, 12, 10);
      await wait(this, 180);
      this.loadRoom();
      this.cameras.main.fadeIn(220, 16, 12, 10);
      await wait(this, 120);
    }
    this.locked = false;
    this.checkEnding();
  }

  // ---------------------------------------------------------------- panels

  private openPanelFromState(): void {
    const active = this.store.state.miniGames.active;
    if (active === null || this.panel !== null) return;
    this.stopWalk();
    this.bubble?.destroy();
    this.bubble = null;
    this.panel = active === 'valve-manifold' ? new ValvePanel(this, this) : new ContactPanel(this, this);
  }

  onPanelClosed(_panel: MiniGameId): void {
    this.panel = null;
    this.refresh();
    this.checkEnding();
  }

  // ---------------------------------------------------------------- ending

  private checkEnding(): void {
    if (this.ending || this.panel !== null || this.locked) return;
    if (shouldPlayEnding(this.store.state)) void this.playEnding();
  }

  /** The lamp catches, the pool spreads, Flit comes home. */
  private async playEnding(): Promise<void> {
    this.ending = true;
    this.locked = true;
    this.stopWalk();
    this.refresh();
    playFoley(this, 'clunk', { detune: -1000 });
    await wait(this, 1400);
    const head = this.tock.bounds();
    this.flit.setVisible(true).setDepth(DEPTH.fore - 1).setPosition(DESIGN_WIDTH + 60, 420);
    await tweenTo(this, this.flit, { x: head.centerX, y: head.top - 14 }, 2200, 'Sine.easeInOut');
    await this.tock.celebrate();
    this.store.dispatch({ type: 'ending-seen' });
    this.locked = false;
    this.ending = false;
  }

  // ---------------------------------------------------------------- frame

  override update(time: number, delta: number): void {
    this.stepWalk(time, delta);
    const pointer = this.input.activePointer;
    const state = this.store.state;

    // Subtle parallax tied to where Tock stands: far layers lag, near silhouettes lead.
    const lean = (this.tock.feet.x - DESIGN_WIDTH / 2) / (DESIGN_WIDTH / 2);
    this.sky?.setX(DESIGN_WIDTH / 2 + lean * 26);
    this.fore?.setX(DESIGN_WIDTH / 2 - lean * 34);

    for (const light of this.pools) {
      const target = light.pool.on(state) ? light.pool.strength : 0;
      light.level += (target - light.level) * Math.min(1, delta / 900);
      const flicker = 0.94 + 0.04 * Math.sin(time / 97 + light.pool.x) + 0.02 * Math.sin(time / 31 + light.pool.y);
      light.sprite.setAlpha(light.level * flicker);
    }
    for (const prop of this.props) {
      if (!prop.sprite.visible) continue;
      if (prop.dressing.glow === true) prop.sprite.setAlpha(0.86 + 0.14 * Math.sin(time / 260 + prop.home.x));
      if (prop.dressing.sway === 'steam') {
        prop.sprite.setAlpha(0.72 + 0.2 * Math.sin(time / 180));
        prop.sprite.setPosition(prop.home.x + Math.sin(time / 240) * 5, prop.home.y + Math.sin(time / 330) * 4);
      } else if (prop.dressing.sway === 'idle') {
        prop.sprite.setY(prop.home.y + Math.sin(time / 900) * 2.5);
      }
    }
    if (this.flitAnchor !== null && !this.ending) {
      this.flit.setPosition(this.flitAnchor.x + Math.cos(time / 900) * 40, this.flitAnchor.y + Math.sin(time / 610) * 18);
      this.flit.setFlipX(Math.sin(time / 900) > 0);
    }
    this.flit.setScale(1, this.flitHome && !this.ending ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(time / 70)));

    // Stretch handles: shown while the cursor is on or near Tock.
    const box = this.tock.bounds();
    if (this.flitHome && !this.ending) this.flit.setPosition(box.centerX + 8, box.top - 12 + Math.sin(time / 520) * 1.5);
    const near = Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(box), 46, 84).contains(pointer.x, pointer.y);
    const handles = near && !this.locked && this.panel === null && !this.ending && !this.bar.dragging && this.walk === null;
    const lowCeiling = this.tock.height === 'short' && lowZoneAt(this.room(), this.tock.feet) !== null;
    // A handle that cannot do anything is hidden, so it never covers a hotspot above his head.
    this.handleUp.setVisible(handles && this.tock.height !== 'tall').setPosition(box.centerX, box.top - 42).setAlpha(lowCeiling ? 0.45 : 1);
    this.handleDown.setVisible(handles && this.tock.height !== 'short').setPosition(box.centerX, box.bottom + 40);

    this.bar.update(pointer, this.panel === null && !this.ending);
    const point = { x: pointer.x, y: pointer.y };
    const hot = this.panel === null && (this.hotspotAt(point) !== null || this.exitAt(point) !== null);
    this.canvas.style.cursor = hot ? 'pointer' : 'default';
    this.editor?.update();
  }

  // ---------------------------------------------------------------- QA hook

  /** Rebuild the view after the state was driven from outside (Playwright), without animation. */
  debugSync(): void {
    this.panel?.destroy();
    this.panel = null;
    this.locked = false;
    this.ending = false;
    this.loadRoom();
    this.openPanelFromState();
    this.checkEnding();
  }

  /**
   * Move Tock for the QA check by the state's own rules, without animation: crouch, follow the
   * short route one legal segment at a time, then step to the wanted height. False if refused.
   */
  debugTeleport(feet: Point, height: Height): boolean {
    const store = this.store;
    const stepHeight = (target: Height): boolean => {
      while (store.state.tock.height !== target) {
        const now = store.state.tock;
        const have = HEIGHTS.indexOf(now.height);
        const next = HEIGHTS[have + (HEIGHTS.indexOf(target) > have ? 1 : -1)];
        if (next === undefined || !store.dispatch({ type: 'set-pose', pose: { ...now, height: next } })) return false;
      }
      return true;
    };
    if (!stepHeight('short')) return false;
    const { roomId, feet: from } = store.state.tock;
    const plan = planWalk(this.manifest.rooms[roomId], from, feet, 'short');
    if (plan.kind !== 'complete') return false;
    for (const point of plan.waypoints) {
      if (!store.dispatch({ type: 'set-pose', pose: { roomId, feet: point, height: 'short' } })) return false;
    }
    return stepHeight(height);
  }

  /** What the QA check needs to aim real pointer input and wait for animations. */
  debugView(): {
    idle: boolean;
    feet: Point;
    height: Height;
    box: { x: number; top: number; bottom: number; middle: number };
    handles: boolean;
    panel: boolean;
    ending: boolean;
  } {
    const box = this.tock.bounds();
    return {
      idle: !this.locked && this.walk === null && !this.bar.busy && !this.bar.dragging,
      feet: this.tock.feet,
      height: this.tock.height,
      box: { x: box.centerX, top: box.top, bottom: box.bottom, middle: box.centerY },
      handles: this.handleUp.visible || this.handleDown.visible,
      panel: this.panel !== null,
      ending: this.ending,
    };
  }

  /** The JSON the debug editor's copy button would produce, for the QA check. */
  debugRoomJson(): string | null {
    return this.editor?.roomJson() ?? null;
  }
}
