import Phaser from 'phaser';
import type { BoardIndex, GameState, MiniGameId, QuarterTurn, SliceManifest, ValveWheel } from '../types/game';
import { playFoley } from '../audio/foley';
import { isValveAligned, traceContactBoard } from './state';
import type { Store } from './store';
import { DESIGN_HEIGHT, DESIGN_WIDTH, VALVE_SETTLE_MS } from './tuning';

export interface PanelHost {
  ui<T extends Phaser.GameObjects.GameObject>(object: T): T;
  readonly store: Store;
  readonly manifest: SliceManifest;
  /** Called after the overlay has gone, solved or dismissed. */
  onPanelClosed(panel: MiniGameId): void;
}

const CX = DESIGN_WIDTH / 2;
const CY = DESIGN_HEIGHT / 2;
const DEPTH = 6000;

/** A close-up brass panel over the dimmed room. Leave any time by clicking outside it. */
abstract class Panel {
  protected readonly objects: Phaser.GameObjects.GameObject[] = [];
  protected closing = false;
  private readonly unsubscribe: () => void;

  constructor(
    protected readonly scene: Phaser.Scene,
    protected readonly host: PanelHost,
    readonly id: MiniGameId,
  ) {
    const shade = this.add(scene.add.image(CX, CY, 'art/shade').setDisplaySize(DESIGN_WIDTH, DESIGN_HEIGHT).setDepth(DEPTH));
    shade.setInteractive();
    shade.on('pointerdown', () => this.dismiss());
    this.unsubscribe = host.store.subscribe((state) => this.onState(state));
  }

  protected add<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.objects.push(object);
    return this.host.ui(object);
  }

  /** Slide the plate in. Call at the end of the subclass constructor. */
  protected enter(): void {
    for (const object of this.objects) {
      const item = object as unknown as Phaser.GameObjects.Image;
      const alpha = item.alpha;
      item.setAlpha(0);
      this.scene.tweens.add({ targets: item, alpha, duration: 220, ease: 'Sine.easeOut' });
    }
    playFoley(this.scene, 'clunk', { volume: 0.7, detune: -300 });
  }

  /** The player leaves without solving: the arrangement is kept by the state. */
  dismiss(): void {
    if (this.closing) return;
    this.host.store.dispatch({ type: 'close-panel', panel: this.id });
    this.close(0);
  }

  protected close(delayMs: number): void {
    if (this.closing) return;
    this.closing = true;
    this.beforeClose();
    this.scene.time.delayedCall(delayMs, () => {
      this.unsubscribe();
      this.scene.tweens.add({
        targets: this.objects,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          for (const object of this.objects) object.destroy();
          this.host.onPanelClosed(this.id);
        },
      });
    });
  }

  /** Tear down at once (scene shutdown or debug resync). */
  destroy(): void {
    this.closing = true;
    this.beforeClose();
    this.unsubscribe();
    for (const object of this.objects) object.destroy();
  }

  protected beforeClose(): void {}
  protected abstract onState(state: GameState): void;
}

/** R3: three handwheels, three gauges with painted wedges, no numbers. */
export class ValvePanel extends Panel {
  private readonly wheels: Phaser.GameObjects.Image[] = [];
  private readonly needles: Phaser.GameObjects.Image[] = [];
  private settle: Phaser.Time.TimerEvent | null = null;
  private shown: readonly QuarterTurn[];

  constructor(scene: Phaser.Scene, host: PanelHost) {
    super(scene, host, 'valve-manifold');
    const left = CX - 600;
    const top = CY - 410;
    this.add(scene.add.image(CX, CY, 'art/valve-panel').setDepth(DEPTH + 1));
    // Gauge value 0..6 maps to -120°..+120° clockwise from straight up.
    const angleOf = (value: number): number => -120 + value * 40;
    const targets = [3, 4, 3];
    [300, 600, 900].forEach((x, index) => {
      this.add(scene.add.image(left + x, top + 250, 'art/gauge-face').setDepth(DEPTH + 2));
      this.add(scene.add.image(left + x, top + 250, 'art/gauge-wedge').setDepth(DEPTH + 3).setAngle(angleOf(targets[index] ?? 3)));
      const needle = scene.add.image(left + x, top + 250, 'art/gauge-needle').setOrigin(0.5, 104 / 120).setDepth(DEPTH + 4);
      this.needles.push(this.add(needle));
      const wheel = scene.add.image(left + x, top + 610, 'art/valve-wheel').setDepth(DEPTH + 4).setInteractive();
      wheel.on('pointerdown', () => this.turn(index as ValveWheel));
      this.wheels.push(this.add(wheel));
    });
    this.shown = host.store.state.miniGames.valveWheels;
    this.wheels.forEach((wheel, index) => wheel.setAngle((this.shown[index] ?? 0) * 90));
    this.readGauges(false);
    this.enter();
    this.armSettle();
  }

  private turn(wheel: ValveWheel): void {
    if (this.closing) return;
    this.cancelSettle();
    this.host.store.dispatch({ type: 'turn-valve', wheel });
  }

  protected onState(state: GameState): void {
    const wheels = state.miniGames.valveWheels;
    wheels.forEach((turns, index) => {
      if (turns === this.shown[index]) return;
      const sprite = this.wheels[index];
      if (sprite === undefined) return;
      playFoley(this.scene, 'clunk', { volume: 0.8, detune: index * 150 });
      // Always clockwise: 3 -> 0 goes on round, not back.
      const from = sprite.angle;
      this.scene.tweens.addCounter({ from: 0, to: 90, duration: 240, ease: 'Back.easeOut', onUpdate: (tween) => sprite.setAngle(from + (tween.getValue() ?? 0)) });
    });
    this.shown = wheels;
    this.readGauges(true);
    if (state.flags['steam.on']) {
      // Latched: the pawl drops, the generator catches, the overlay closes itself.
      playFoley(this.scene, 'clunk', { volume: 1, detune: -900 });
      playFoley(this.scene, 'servo', { volume: 0.7, detune: -600 });
      this.close(700);
      return;
    }
    this.armSettle();
  }

  private readGauges(animate: boolean): void {
    const [a = 0, b = 0, c = 0] = this.shown;
    const readings = [a + b, b + c, a + c];
    this.needles.forEach((needle, index) => {
      const angle = -120 + (readings[index] ?? 0) * 40;
      if (!animate) needle.setAngle(angle);
      else this.scene.tweens.add({ targets: needle, angle, duration: 380, ease: 'Back.easeOut' });
    });
  }

  /** A fresh settle interval whenever the open panel sits on the target (also on open and reload). */
  private armSettle(): void {
    this.cancelSettle();
    if (this.closing || !isValveAligned(this.host.store.state.miniGames.valveWheels)) return;
    const timer = this.scene.time.delayedCall(VALVE_SETTLE_MS, () => {
      if (this.settle !== timer || this.closing) return; // stale callback
      this.settle = null;
      this.host.store.dispatch({ type: 'valve-settled' });
    });
    this.settle = timer;
  }

  private cancelSettle(): void {
    this.settle?.remove(false);
    this.settle = null;
  }

  protected override beforeClose(): void {
    this.cancelSettle();
  }
}

/** R2: a 4×4 board of jumper bars; turn them until current reaches the lamp terminal. */
export class ContactPanel extends Panel {
  private readonly bars: Phaser.GameObjects.Image[][] = [];
  private shown: readonly (readonly QuarterTurn[])[];
  /** Warm light on the lamp pictogram beside the terminal, once current reaches it. */
  private readonly lamp: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, host: PanelHost) {
    super(scene, host, 'contact-board');
    const left = CX - 450;
    const top = CY - 450;
    this.add(scene.add.image(CX, CY, 'art/board-panel').setDepth(DEPTH + 1));
    const layout = host.manifest.contactBoard;
    this.shown = host.store.state.miniGames.contactRotations;
    layout.tiles.forEach((row, r) => {
      const sprites: Phaser.GameObjects.Image[] = [];
      row.forEach((tile, c) => {
        const bar = scene.add.image(left + 195 + c * 170, top + 195 + r * 170, `art/bar-${tile.kind}`).setDepth(DEPTH + 2);
        bar.setAngle((this.shown[r]?.[c] ?? 0) * 90).setInteractive();
        bar.on('pointerdown', () => {
          if (!this.closing) host.store.dispatch({ type: 'turn-contact', cell: { row: r as BoardIndex, column: c as BoardIndex } });
        });
        sprites.push(this.add(bar));
      });
      this.bars.push(sprites);
    });
    this.lamp = this.add(
      scene.add.image(left + 846, top + 441, 'fx/glow').setDisplaySize(120, 120).setTint(0xf2b857).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH + 3).setVisible(false),
    );
    this.light();
    this.enter();
  }

  protected onState(state: GameState): void {
    const rotations = state.miniGames.contactRotations;
    rotations.forEach((row, r) => {
      row.forEach((turns, c) => {
        if (turns === this.shown[r]?.[c]) return;
        const sprite = this.bars[r]?.[c];
        if (sprite === undefined) return;
        playFoley(this.scene, 'clunk', { volume: 0.75, detune: (r * 4 + c) * 40 - 300 });
        const from = sprite.angle;
        this.scene.tweens.addCounter({ from: 0, to: 90, duration: 200, ease: 'Back.easeOut', onUpdate: (tween) => sprite.setAngle(from + (tween.getValue() ?? 0)) });
      });
    });
    this.shown = rotations;
    this.light();
    if (state.flags['circuit.closed']) {
      playFoley(this.scene, 'clunk', { volume: 1, detune: -900 });
      this.close(1000);
    }
  }

  /** Live bars glow amber; the trace comes from the state layer. */
  private light(): void {
    const layout = this.host.manifest.contactBoard;
    const trace = traceContactBoard(layout, this.host.store.state.miniGames.contactRotations);
    const live = new Set(trace.powered.map((cell) => `${cell.row},${cell.column}`));
    this.lamp.setVisible(trace.terminalPowered);
    layout.tiles.forEach((row, r) => {
      row.forEach((tile, c) => {
        this.bars[r]?.[c]?.setTexture(live.has(`${r},${c}`) ? `art/bar-${tile.kind}-lit` : `art/bar-${tile.kind}`);
      });
    });
  }
}
