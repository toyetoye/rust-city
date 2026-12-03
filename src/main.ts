import Phaser from 'phaser';
import { RoomScene } from './engine/RoomScene';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from './engine/tuning';

/** Soot charcoal from the GDD palette: canvas clear colour and letterbox. */
const SOOT_CHARCOAL = '#242220';

declare global {
  interface Window {
    /** Exposed for the Playwright visual checks and console debugging. */
    game?: Phaser.Game;
  }
}

window.game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: DESIGN_WIDTH,
  height: DESIGN_HEIGHT,
  backgroundColor: SOOT_CHARCOAL,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [RoomScene],
});
