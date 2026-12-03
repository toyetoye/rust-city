import Phaser from 'phaser';
import type { ItemId, Point } from '../types/game';
import { playFoley } from '../audio/foley';
import {
  BAR_HIDE_DELAY_MS,
  BAR_REVEAL_BAND,
  BAR_SLIDE_MS,
  FLY_TO_BAR_MS,
  INVENTORY_SLOTS,
  SPRING_BACK_MS,
} from './tuning';

/** What the bar needs from the scene that owns it. */
export interface BarHost {
  /** Registers an object with the HUD camera only. */
  ui<T extends Phaser.GameObjects.GameObject>(object: T): T;
  /** False during pickups, gestures, mini-games and room transitions (inventory rule 8). */
  canDrag(): boolean;
  /** A drag is starting: stop any walk and drop its pending action. */
  onDragStart(): void;
  /** Dropped on another slot. Returns true if the pair combined. */
  onCombine(first: ItemId, second: ItemId): boolean;
  /** Dropped on the world. Returns true if the scene took the item toward a hotspot. */
  onDropWorld(item: ItemId, at: Point): boolean;
}

const BAR_HEIGHT = 124;
const SLOT_Y = 58;
const slotX = (index: number): number => 512 + index * 128;
const ICON_SCALE = 0.86;

/** The rusty bar along the top edge: auto-hiding, drag to combine, drag to use. */
export class InventoryBar {
  private readonly root: Phaser.GameObjects.Container;
  private readonly icons: Phaser.GameObjects.Image[] = [];
  private items: readonly ItemId[] = [];
  private shown = false;
  private hideAt = 0;
  private drag: { item: ItemId; index: number; ghost: Phaser.GameObjects.Image } | null = null;
  private flying = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly host: BarHost,
  ) {
    const plate = scene.add.image(0, 0, 'art/bar').setOrigin(0, 0).setInteractive();
    this.root = host.ui(scene.add.container(0, -BAR_HEIGHT, [plate])).setDepth(5000);
    for (let index = 0; index < INVENTORY_SLOTS; index += 1) {
      const icon = scene.add.image(slotX(index), SLOT_Y, 'art/item-wire').setScale(ICON_SCALE).setVisible(false);
      icon.setInteractive();
      icon.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.startDrag(index, pointer));
      this.icons.push(icon);
      this.root.add(icon);
    }
    scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => this.onMove(pointer));
    scene.input.on('pointerup', (pointer: Phaser.Input.Pointer) => this.endDrag(pointer, true));
    scene.input.on('gameout', () => this.cancelDrag());
    scene.game.events.on(Phaser.Core.Events.BLUR, () => this.cancelDrag());
  }

  get dragging(): boolean {
    return this.drag !== null;
  }

  /** True while an item is still flying to its slot. */
  get busy(): boolean {
    return this.flying > 0;
  }

  /** Redraw the slots from the saved order. */
  sync(items: readonly ItemId[]): void {
    this.items = items;
    this.icons.forEach((icon, index) => {
      const item = items[index];
      icon.setVisible(item !== undefined);
      if (item !== undefined) icon.setTexture(`art/item-${item}`).setAlpha(1).setPosition(slotX(index), SLOT_Y).setScale(ICON_SCALE);
    });
  }

  /** A new item flies from the world into its slot. Call after the state already holds it. */
  flyIn(item: ItemId, from: Point, items: readonly ItemId[]): void {
    this.sync(items);
    const index = items.lastIndexOf(item);
    const icon = this.icons[index];
    if (icon === undefined) return;
    this.reveal();
    icon.setVisible(false);
    this.flying += 1;
    const ghost = this.host.ui(this.scene.add.image(from.x, from.y, `art/item-${item}`).setScale(0.5).setDepth(5100));
    this.scene.tweens.add({
      targets: ghost,
      x: slotX(index),
      y: SLOT_Y,
      scale: ICON_SCALE,
      duration: FLY_TO_BAR_MS,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        ghost.destroy();
        this.flying -= 1;
        this.sync(this.items);
        playFoley(this.scene, 'clunk', { volume: 0.5, detune: 500 });
      },
    });
  }

  /** Per-frame: slide in and out. */
  update(pointer: Phaser.Input.Pointer, allowReveal: boolean): void {
    const now = this.scene.time.now;
    // Before the mouse first moves the pointer reports (0, 0), which is not the player aiming at the bar.
    const aimed = (pointer.x !== 0 || pointer.y !== 0) && pointer.y < BAR_REVEAL_BAND;
    const wanted = allowReveal && (aimed || this.drag !== null || this.flying > 0);
    if (wanted) this.reveal();
    else if (this.shown && now > this.hideAt) this.slide(false);
  }

  reveal(): void {
    this.hideAt = this.scene.time.now + BAR_HIDE_DELAY_MS;
    if (!this.shown) this.slide(true);
  }

  private slide(show: boolean): void {
    this.shown = show;
    this.scene.tweens.add({ targets: this.root, y: show ? 0 : -BAR_HEIGHT, duration: BAR_SLIDE_MS, ease: 'Cubic.easeOut' });
  }

  private startDrag(index: number, pointer: Phaser.Input.Pointer): void {
    const item = this.items[index];
    if (item === undefined || this.drag !== null || this.flying > 0 || !this.host.canDrag()) return;
    this.host.onDragStart();
    const ghost = this.host.ui(
      this.scene.add.image(pointer.x, pointer.y, `art/item-${item}`).setScale(ICON_SCALE * 1.1).setDepth(5200),
    );
    this.icons[index]?.setAlpha(0.25);
    this.drag = { item, index, ghost };
  }

  private onMove(pointer: Phaser.Input.Pointer): void {
    this.drag?.ghost.setPosition(pointer.x, pointer.y);
  }

  private endDrag(pointer: Phaser.Input.Pointer, resolve: boolean): void {
    const drag = this.drag;
    if (drag === null) return;
    this.drag = null;
    let handled = false;
    if (resolve) {
      const target = this.slotAt(pointer);
      if (target !== null && target !== drag.index) {
        const other = this.items[target];
        if (other !== undefined) {
          handled = this.host.onCombine(drag.item, other);
          if (!handled) this.wobble(drag.index, target);
        }
      } else if (target === null && pointer.y > BAR_HEIGHT) {
        handled = this.host.onDropWorld(drag.item, { x: pointer.x, y: pointer.y });
      }
    }
    if (handled) {
      drag.ghost.destroy();
      return;
    }
    // Spring back to the slot it came from; the item never left the inventory.
    this.scene.tweens.add({
      targets: drag.ghost,
      x: slotX(drag.index),
      y: SLOT_Y + this.root.y,
      scale: ICON_SCALE,
      duration: SPRING_BACK_MS,
      ease: 'Back.easeOut',
      onComplete: () => {
        drag.ghost.destroy();
        this.sync(this.items);
      },
    });
  }

  private cancelDrag(): void {
    if (this.drag !== null) this.endDrag(this.scene.input.activePointer, false);
  }

  private slotAt(pointer: Phaser.Input.Pointer): number | null {
    if (pointer.y > BAR_HEIGHT) return null;
    for (let index = 0; index < INVENTORY_SLOTS; index += 1) {
      if (Math.abs(pointer.x - slotX(index)) <= 56 && Math.abs(pointer.y - SLOT_Y) <= 54) return index;
    }
    return null;
  }

  private wobble(first: number, second: number): void {
    playFoley(this.scene, 'clunk', { volume: 0.45, detune: -700 });
    for (const index of [first, second]) {
      const icon = this.icons[index];
      if (icon === undefined) continue;
      this.scene.tweens.add({ targets: icon, angle: { from: -9, to: 9 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => icon.setAngle(0) });
    }
  }
}
