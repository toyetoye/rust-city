import { expect, test } from '@playwright/test';

const DESIGN = { width: 1920, height: 1080 };

test('scaffold mounts a 1920×1080 WebGL canvas scaled to fit the viewport', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  // The room scene counts as running once its art has loaded.
  await page.waitForFunction(
    () => window.game?.isRunning === true && window.game.scene.getScenes(true).length > 0,
    null,
    { timeout: 15_000 },
  );

  const boot = await page.evaluate(() => {
    const game = window.game!;
    return {
      webgl: game.renderer.type === 2, // Phaser.WEBGL
      width: Number(game.config.width),
      height: Number(game.config.height),
      scenes: game.scene.getScenes(true).map((scene) => scene.sys.settings.key),
    };
  });
  expect(boot).toEqual({ webgl: true, ...DESIGN, scenes: ['room'] });

  // 16:9 viewport: the canvas fills it exactly.
  const canvas = page.locator('#game canvas');
  await expect(canvas).toHaveCount(1);
  expect(await canvas.boundingBox()).toEqual({ x: 0, y: 0, width: 1280, height: 720 });

  await page.screenshot({ path: 'qa-output/scaffold-1280x720.png' });

  // Taller viewport: the canvas keeps 16:9, fits the width and is centred vertically.
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect
    .poll(async () => (await canvas.boundingBox())?.width, { timeout: 5_000 })
    .toBeCloseTo(1000, 0);
  const letterboxed = (await canvas.boundingBox())!;
  expect(Math.abs(letterboxed.height - 562.5)).toBeLessThanOrEqual(1);
  expect(Math.abs(letterboxed.x)).toBeLessThanOrEqual(1);
  // Phaser snaps the centring margin to whole pixels, so compare the two gaps instead.
  const gapBelow = 800 - (letterboxed.y + letterboxed.height);
  expect(Math.abs(letterboxed.y - gapBelow)).toBeLessThanOrEqual(2);

  await page.screenshot({ path: 'qa-output/scaffold-1000x800.png' });

  expect(errors).toEqual([]);
});
