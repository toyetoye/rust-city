import Phaser from 'phaser';

export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

/** Soot charcoal from the GDD palette: canvas clear colour and letterbox. */
const SOOT_CHARCOAL = '#242220';

/** Placeholder scene so the scaffold boots. The engine lane replaces it. */
class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }
}

declare global {
  interface Window {
    /** Exposed for the Playwright visual check and console debugging. */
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
  scene: [BootScene],
});
