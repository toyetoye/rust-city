import { expect, test } from '@playwright/test';

test('M1 sprite spike renders both transparent sprites on soot charcoal', async ({ page }) => {
  await page.route('**/codex-sprite-spike', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html>
      <html lang="en"><meta charset="utf-8"><title>Rust City M1 sprite review</title>
      <style>
        * { box-sizing: border-box; }
        body { margin: 0; background: #242220; color: #e9d5b2; font: 16px Georgia, serif; }
        main { width: min(1100px, calc(100% - 64px)); margin: 40px auto; }
        header { display: flex; justify-content: space-between; align-items: end; border-bottom: 1px solid #70553b; padding-bottom: 14px; }
        h1 { font-size: 34px; font-weight: normal; margin: 0; }
        header p { margin: 0; color: #d0b38c; }
        section { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 24px; }
        figure { overflow: hidden; position: relative; margin: 0; display: grid; place-items: center; min-height: 516px;
          border: 1px solid #59442f; background: radial-gradient(ellipse at 50% 62%, #49382b, #242220 74%); }
        img { display: block; max-width: 100%; height: auto; }
        figcaption { position: absolute; bottom: 0; inset-inline: 20px; padding: 14px 0 18px;
          border-top: 1px solid #59442f; background: #242220; }
      </style>
      <main>
        <header><h1>Rust City</h1><p>M1 sprite review</p></header>
        <section>
          <figure><img src="/assets/sprites/tock-master.png" alt="Tock master still" width="470"><figcaption>Tock master still</figcaption></figure>
          <figure><img src="/assets/sprites/prop-oilcan.png" alt="Hand-inked oil can" width="430"><figcaption>Oil can detail</figcaption></figure>
        </section>
      </main></html>`,
  }));

  await page.goto('/codex-sprite-spike');
  const sprites = page.getByRole('img');
  await expect(sprites).toHaveCount(2);
  const measurements = await sprites.evaluateAll(async (elements) => {
    return Promise.all(elements.map(async (element) => {
      const img = element as HTMLImageElement;
      await img.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight });
      const context = canvas.getContext('2d')!;
      context.drawImage(img, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const alpha = (x: number, y: number) => pixels[(y * canvas.width + x) * 4 + 3];
      return {
        width: canvas.width,
        height: canvas.height,
        topLeft: alpha(0, 0),
        bottomRight: alpha(canvas.width - 1, canvas.height - 1),
        hasOpaqueInk: pixels.some((value, index) => index % 4 === 3 && value === 255),
      };
    }));
  });
  const expected = { width: 1024, height: 1024, topLeft: 0, bottomRight: 0, hasOpaqueInk: true };
  expect(measurements).toEqual([expected, expected]);

  const panels = page.locator('figure');
  const left = await panels.nth(0).boundingBox();
  const right = await panels.nth(1).boundingBox();
  expect(left).not.toBeNull();
  expect(right).not.toBeNull();
  expect(right!.x).toBeGreaterThan(left!.x + left!.width);
  expect(right!.y + right!.height).toBeLessThanOrEqual(720);
  await page.screenshot({ path: 'qa-output/codex-m1-sprite-spike.png' });
});
