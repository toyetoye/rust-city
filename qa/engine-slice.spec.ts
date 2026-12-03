import { expect, test, type Page } from '@playwright/test';
import type { GameAction, Height, RoomManifest } from '../src/types/game';

/**
 * Engine-lane slice check (dev server on port 5173). It plays the three rooms with real pointer
 * input where the engine's own rules are under test (walking, reach, stretch, the leak, exits,
 * inventory drag, both panels) and drives the state reducer directly to set up later scenes.
 * Screenshots land in `qa-output/engine-*.png` at the design size, one canvas pixel per pixel.
 */
test.use({
  viewport: { width: 1920, height: 1080 },
  // Headless Chromium falls back to software WebGL (about 2 fps at this size, which stretches
  // every walk past the timeouts). These flags let it use the machine's GPU through ANGLE.
  launchOptions: { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] },
});
test.describe.configure({ mode: 'serial' });

const OUT = 'qa-output';

type Step = GameAction | { at: [number, number]; height?: Height };

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

async function boot(page: Page, query = ''): Promise<void> {
  await page.goto(`/?fresh=1${query}`);
  await page.waitForFunction(() => window.game?.isRunning === true && window.__rustCity !== undefined, null, { timeout: 20_000 });
  await page.waitForTimeout(700);
}

const view = (page: Page) => page.evaluate(() => window.__rustCity!.scene.debugView());
const state = (page: Page) => page.evaluate(() => window.__rustCity!.store.state);

async function idle(page: Page, timeout = 15_000): Promise<void> {
  // Let the click start its walk or gesture before waiting for it to finish.
  await page.waitForTimeout(120);
  await page.waitForFunction(() => window.__rustCity!.scene.debugView().idle, null, { timeout });
  await page.waitForTimeout(80);
}

/** Dispatch reducer actions without animation; every listed action must change the state. */
async function drive(page: Page, steps: readonly Step[]): Promise<void> {
  const failed = await page.evaluate((list: Step[]) => {
    const { store, scene } = window.__rustCity!;
    for (const step of list) {
      if ('at' in step) {
        const pose = { roomId: store.state.tock.roomId, feet: { x: step.at[0], y: step.at[1] }, height: step.height ?? 'normal' };
        store.dispatch({ type: 'set-pose', pose });
        const now = store.state.tock;
        if (now.feet.x !== pose.feet.x || now.feet.y !== pose.feet.y || now.height !== pose.height) return `pose refused: ${JSON.stringify(step)}`;
      } else if (!store.dispatch(step)) {
        return `no change: ${JSON.stringify(step)}`;
      }
    }
    scene.debugSync();
    return null;
  }, [...steps]);
  expect(failed).toBeNull();
  await page.waitForTimeout(250);
}

async function hoverTock(page: Page): Promise<Awaited<ReturnType<typeof view>>> {
  const before = await view(page);
  await page.mouse.move(before.box.x, before.box.middle);
  await page.waitForTimeout(120);
  return view(page);
}

async function clickHandle(page: Page, direction: 'up' | 'down'): Promise<void> {
  const seen = await hoverTock(page);
  expect(seen.handles).toBe(true);
  await page.mouse.click(seen.box.x, direction === 'up' ? seen.box.top - 42 : seen.box.bottom + 40);
  await idle(page);
}

const R1_TO_R2: readonly Step[] = [
  { at: [1790, 930] },
  { type: 'take-exit', roomId: 'lamp-stair', exitId: 'r1.east', mode: 'walk' },
];
const R2_TO_R3: readonly Step[] = [{ at: [1800, 930] }, { type: 'take-exit', roomId: 'tinkers-yard', exitId: 'r2.east', mode: 'walk' }];
const R3_TO_R2: readonly Step[] = [{ at: [130, 940] }, { type: 'take-exit', roomId: 'boiler-loft', exitId: 'r3.west', mode: 'walk' }];
const R2_TO_R1: readonly Step[] = [{ at: [120, 935] }, { type: 'take-exit', roomId: 'tinkers-yard', exitId: 'r2.west', mode: 'walk' }];

test('R1: walk, reach, stretch, pick up, combine-drag refusal and a double-click exit', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  expect(await page.evaluate(() => window.game!.scene.getScenes(true).map((scene) => scene.sys.settings.key))).toEqual(['room']);
  await page.screenshot({ path: `${OUT}/engine-r1.png` });

  // Walk on the nav polygon; Tock is drawn smaller further back.
  await page.mouse.click(1000, 870);
  await idle(page);
  const walked = await view(page);
  expect(Math.abs(walked.feet.x - 1000)).toBeLessThan(2);
  expect(Math.abs(walked.feet.y - 870)).toBeLessThan(2);

  // The wire hangs high: at normal height Tock walks under it and falls short.
  await page.mouse.click(735, 580);
  await idle(page);
  expect((await view(page)).feet).toEqual({ x: 720, y: 900 });
  expect((await state(page)).inventory).toEqual([]);

  // Brass handle up, then the same click takes it.
  await clickHandle(page, 'up');
  expect((await view(page)).height).toBe('tall');
  await page.screenshot({ path: `${OUT}/engine-r1-tall-handles.png` });
  await page.mouse.click(735, 580);
  await idle(page);
  await page.waitForTimeout(700);
  const taken = await state(page);
  expect(taken.inventory).toEqual(['wire']);
  expect(taken.flags['wire.taken']).toBe(true);

  // Inventory rule 8: starting a drag mid-walk stops Tock where he is and drops the errand.
  await page.mouse.click(1500, 930);
  await page.waitForTimeout(1100); // tall → normal retraction, then about a quarter of the walk
  await page.mouse.move(512, 40);
  await page.waitForTimeout(350);
  await page.mouse.down();
  await page.mouse.move(900, 500, { steps: 8 });
  const stopped = await view(page);
  expect(stopped.height).toBe('normal');
  expect(stopped.feet.x).toBeGreaterThan(740);
  expect(stopped.feet.x).toBeLessThan(1450);
  await page.screenshot({ path: `${OUT}/engine-r1-drag.png` });
  await page.waitForTimeout(400);
  expect((await view(page)).feet).toEqual(stopped.feet);
  // Dropped on nothing, the item springs back to its slot.
  await page.mouse.up();
  await idle(page);
  expect((await state(page)).inventory).toEqual(['wire']);
  expect((await state(page)).tock.feet).toEqual(stopped.feet);

  // Vertical drag on Tock steps his height: normal → tall.
  const body = await hoverTock(page);
  await page.mouse.down();
  await page.mouse.move(body.box.x, body.box.middle - 70, { steps: 5 });
  await page.mouse.up();
  await idle(page);
  expect((await view(page)).height).toBe('tall');

  // Double-click the exit while tall: the second click lands during the retraction, and the
  // legal route is then skipped.
  await page.mouse.click(1850, 800);
  await page.waitForTimeout(90);
  await page.mouse.click(1850, 800);
  await page.waitForFunction(() => window.__rustCity!.store.state.tock.roomId === 'tinkers-yard', null, { timeout: 1500 });
  await idle(page);
  // The pair caused exactly one transition and nothing acted in the new room.
  const arrived = await state(page);
  expect(arrived.tock).toEqual({ roomId: 'tinkers-yard', feet: { x: 210, y: 935 }, height: 'normal' });
  expect(errors).toEqual([]);
});

test('R1 with ?debug=1 shows the room geometry editor', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, '&debug=1');
  const editor = page.getByTestId('debug-editor');
  await expect(editor).toBeVisible();
  await expect(page.getByTestId('debug-issues')).toBeVisible();
  await page.mouse.move(735, 580);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/engine-r1-debug.png` });

  const json = await page.evaluate(() => window.__rustCity!.scene.debugRoomJson());
  expect(json).not.toBeNull();
  const room = JSON.parse(json!) as RoomManifest;
  expect(room.id).toBe('lamp-stair');
  expect(room.navPolygon.length).toBeGreaterThanOrEqual(4);
  expect(room.hotspots.map((hotspot) => hotspot.id)).toEqual(['r1.wire', 'r1.grate', 'r1.lamp']);
  await expect(page.getByTestId('debug-issues')).toHaveText('manifest valid');

  // Drag the wire's stand-point off the floor: the copy-out JSON follows and the editor flags it.
  await page.mouse.move(720, 900);
  await page.mouse.down();
  await page.mouse.move(720, 700, { steps: 6 });
  await page.mouse.up();
  const moved = JSON.parse((await page.evaluate(() => window.__rustCity!.scene.debugRoomJson()))!) as RoomManifest;
  expect(moved.hotspots[0]?.standPoint).toEqual({ x: 720, y: 700 });
  await expect(page.getByTestId('debug-issues')).not.toHaveText('manifest valid');
  await page.screenshot({ path: `${OUT}/engine-r1-debug-flagged.png` });
  expect(errors).toEqual([]);
});

test('R2 and R3: room views, the leak flinch, crouching through and the head-bonk', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await drive(page, R1_TO_R2);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/engine-r2.png` });

  await drive(page, R2_TO_R3);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/engine-r3.png` });

  // Normal height: the walk to the manifold stops at the steam and the errand is dropped.
  await page.mouse.click(1530, 710);
  await idle(page);
  const flinched = await view(page);
  expect(flinched.feet.x).toBeLessThan(960);
  expect(flinched.feet.x).toBeGreaterThan(880);
  expect(flinched.height).toBe('normal');
  await page.screenshot({ path: `${OUT}/engine-r3-flinch.png` });

  // Crouch, crawl into the leak, and try to stand: bonk, still short.
  await clickHandle(page, 'down');
  expect((await view(page)).height).toBe('short');
  await page.mouse.click(1050, 930);
  await idle(page);
  expect(Math.abs((await view(page)).feet.x - 1050)).toBeLessThan(2);
  await page.screenshot({ path: `${OUT}/engine-r3-crawl.png` });
  await clickHandle(page, 'up');
  expect((await view(page)).height).toBe('short');

  // Crawl on to the manifold: reachable spot, wrong height, so no panel opens.
  await page.mouse.click(1530, 710);
  await idle(page, 20_000);
  const through = await view(page);
  expect(through.feet).toEqual({ x: 1500, y: 900 });
  expect(through.panel).toBe(false);
  await clickHandle(page, 'up');
  expect((await view(page)).height).toBe('normal');

  // Double-clicking the far exit from here is not a legal standing route: no skip, and the
  // ordinary walk flinches at the leak instead.
  await page.mouse.click(60, 800);
  await page.waitForTimeout(90);
  await page.mouse.click(60, 800);
  await idle(page);
  const blocked = await state(page);
  expect(blocked.tock.roomId).toBe('boiler-loft');
  expect(blocked.tock.feet.x).toBeGreaterThan(1140);
  expect(errors).toEqual([]);
});

test('mini-games: valve manifold, contact board, and the lamp lighting', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await boot(page);

  // Reducer-driven setup up to the handwheel fitted and the manifold opened.
  await drive(page, [{ at: [720, 900], height: 'tall' }, { type: 'interact', hotspotId: 'r1.wire' }, ...R1_TO_R2]);
  await drive(page, [{ at: [450, 930], height: 'short' }, { type: 'interact', hotspotId: 'r2.cart' }]);
  expect((await state(page)).inventory).toEqual(['wire', 'magnet']);

  // Real drag: wire onto magnet makes the magnet line.
  await page.mouse.move(512, 40);
  await page.waitForTimeout(450);
  await page.mouse.down();
  await page.mouse.move(640, 58, { steps: 8 });
  await page.mouse.up();
  await idle(page);
  expect((await state(page)).inventory).toEqual(['magline']);

  await drive(page, R2_TO_R1);
  // Real drag: magnet line onto the grate. Tock walks over, but at normal height he falls short.
  await page.mouse.move(512, 40);
  await page.waitForTimeout(450);
  await page.mouse.down();
  await page.mouse.move(1040, 965, { steps: 10 });
  await page.mouse.up();
  await idle(page);
  expect((await state(page)).inventory).toEqual(['magline']);
  expect((await view(page)).feet).toEqual({ x: 1000, y: 950 });
  // Crouch and drag again: the handwheel comes up.
  await clickHandle(page, 'down');
  await page.mouse.move(512, 40);
  await page.waitForTimeout(450);
  await page.mouse.down();
  await page.mouse.move(1040, 965, { steps: 10 });
  await page.mouse.up();
  await idle(page);
  await page.waitForTimeout(700);
  expect((await state(page)).inventory).toEqual(['handwheel']);

  await drive(page, [{ at: [1000, 950] }, ...R1_TO_R2, ...R2_TO_R3]);
  await drive(page, [
    { at: [1500, 900] },
    { type: 'use', itemId: 'handwheel', hotspotId: 'r3.manifold' },
    { type: 'interact', hotspotId: 'r3.manifold' },
  ]);
  expect((await view(page)).panel).toBe(true);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/engine-valve-panel.png` });

  // Wheels sit at panel (300|600|900, 610); the panel is 1200×820, centred. Target (1,2,2).
  for (const [x, turns] of [[660, 1], [960, 2], [1260, 2]] as const) {
    for (let turn = 0; turn < turns; turn += 1) {
      await page.mouse.click(x, 740);
      await page.waitForTimeout(150);
    }
  }
  await page.screenshot({ path: `${OUT}/engine-valve-aligned.png` });
  await page.waitForFunction(() => window.__rustCity!.store.state.flags['steam.on'] === true, null, { timeout: 4000 });
  await page.waitForFunction(() => !window.__rustCity!.scene.debugView().panel, null, { timeout: 4000 });

  // Oilcan, then the fuse board in R2.
  await drive(page, [{ at: [540, 900], height: 'tall' }, { type: 'interact', hotspotId: 'r3.shelf' }, { at: [540, 900] }, ...R3_TO_R2]);
  await drive(page, [{ at: [1230, 890] }, { type: 'interact', hotspotId: 'r2.fuseboard' }]);
  expect((await view(page)).panel).toBe(true);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/engine-contact-board.png` });

  // Bars sit at panel (195 + column·170, 195 + row·170); the panel is 900×900, centred.
  for (const [row, column] of [[1, 0], [2, 0], [2, 1], [1, 1], [1, 2], [2, 3]] as const) {
    await page.mouse.click(510 + 195 + column * 170, 90 + 195 + row * 170);
    await page.waitForTimeout(160);
  }
  await page.waitForFunction(() => window.__rustCity!.store.state.flags['circuit.closed'] === true, null, { timeout: 3000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${OUT}/engine-contact-closed.png` });
  await page.waitForFunction(() => !window.__rustCity!.scene.debugView().panel, null, { timeout: 4000 });

  // Oil the keeper for the bulb, carry it home, fit it: the lamp lights and the ending plays.
  await drive(page, [{ at: [840, 900] }, { type: 'use', itemId: 'oilcan', hotspotId: 'r2.keeper' }, ...R2_TO_R1]);
  await drive(page, [{ at: [1420, 910], height: 'tall' }, { type: 'use', itemId: 'bulb', hotspotId: 'r1.lamp' }]);
  await page.waitForFunction(() => window.__rustCity!.store.state.endingSeen === true, null, { timeout: 15_000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/engine-r1-lit.png` });
  expect((await state(page)).inventory).toEqual([]);
  expect(errors).toEqual([]);
});
