// Contact sheets for eyeballing the sprites. Output goes OUTSIDE the repo:
//   node src/engine/art/_src/sheets.mjs <output-dir> [sheet ...]   sheets: all tock valve board hud stats
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { ART_DIR } from './lib.mjs';

const outDir = process.argv[2];
if (!outDir) throw new Error('usage: node sheets.mjs <output-dir> [sheet ...]');
const want = process.argv.slice(3);
const on = (name) => want.length === 0 || want.includes(name);
await mkdir(outDir, { recursive: true });

const manifest = JSON.parse(await readFile(join(ART_DIR, 'sprites.json'), 'utf8'));
const have = new Set((await readdir(ART_DIR)).filter((n) => n.endsWith('.png')).map((n) => n.slice(0, -4)));
const uri = {};
for (const name of have) uri[name] = `data:image/png;base64,${(await readFile(join(ART_DIR, `${name}.png`))).toString('base64')}`;

const BG = '#3d4f52';
const img = (name, x, y, { w, h, rot = 0, origin = '50% 50%', z = 0, zoom = 1, flip = false } = {}) => {
  if (!uri[name]) return '';
  const m = manifest[name];
  const style = [
    `position:absolute;left:${x}px;top:${y}px;width:${(w ?? m.w) * zoom}px;height:${(h ?? m.h) * zoom}px;z-index:${z}`,
    rot || flip ? `transform:rotate(${rot}deg)${flip ? ' scaleX(-1)' : ''};transform-origin:${origin}` : '',
    zoom > 1 ? 'image-rendering:pixelated' : '',
  ].join(';');
  return `<img src="${uri[name]}" style="${style}">`;
};
const page = (w, h, body, bg = BG) => ({ w, h, html: `<!doctype html><html><body style="margin:0;background:${bg};width:${w}px;height:${h}px;position:relative;overflow:hidden">${body}</body></html>` });

const sheets = {};

if (on('all')) {
  // every small sprite at 1x and 3x; big ones get their own sheets
  const small = Object.keys(manifest).filter((n) => manifest[n].w <= 330 && have.has(n));
  let x = 20;
  let y = 20;
  let rowH = 0;
  let body = '';
  for (const n of small) {
    const m = manifest[n];
    const z = m.w <= 130 ? 3 : m.w <= 260 ? 2 : 1;
    const cellW = m.w * z + m.w + 30;
    if (x + cellW > 1880) {
      x = 20;
      y += rowH + 24;
      rowH = 0;
    }
    body += img(n, x, y) + img(n, x + m.w + 10, y, { zoom: z });
    x += cellW + 16;
    rowH = Math.max(rowH, m.h * z);
  }
  sheets.all = page(1900, y + rowH + 20, body);
}

if (on('tock')) {
  const G = 400; // ground y
  const poses = [
    { cx: 160, body: -4, head: 70, arm: 70, armRot: 25 },
    { cx: 430, body: 40, head: 160, arm: 150, armRot: 35 },
    { cx: 700, body: 40, head: 270, arm: 290, armRot: -40 },
  ];
  let body = `<div style="position:absolute;left:0;top:${G}px;width:100%;height:60px;background:#2c393b"></div>`;
  for (const p of poses) {
    const neckBottom = 122 + (p.body - 40) - 6;
    const neckTop = p.head + 8;
    if (neckTop > neckBottom) body += img('tock-neck', p.cx - 20, G - neckTop, { h: neckTop - neckBottom, z: 1 });
    body += img('tock-body', p.cx - 55, G - p.body - 92, { z: 2 });
    body += img('tock-base', p.cx - 60, G - 56, { z: 3 });
    body += img('tock-head', p.cx - 48, G - p.head - 60, { z: 4 });
    body += img('tock-arm', p.cx - 12, G - p.arm - 14, { z: 5, rot: p.armRot, origin: '12px 14px' });
    // shoulder marker
    body += `<div style="position:absolute;left:${p.cx - 1}px;top:${G - p.arm - 1}px;width:2px;height:2px;background:#fff;z-index:9"></div>`;
  }
  body += img('flit', 560, 60) + img('flit', 300, 150, { flip: true });
  sheets.tock = page(880, 460, body);
}

if (on('valve')) {
  const [ox, oy] = [40, 30];
  let body = img('valve-panel', ox, oy);
  const needle = [-100, 0, 80];
  const wedge = [40, 80, 80];
  const wheelRot = [0, 72 + 36, 200];
  [300, 600, 900].forEach((x, k) => {
    body += img('gauge-face', ox + x - 128, oy + 250 - 128, { z: 2 });
    body += img('gauge-wedge', ox + x - 128, oy + 250 - 128, { z: 3, rot: wedge[k] });
    body += img('gauge-needle', ox + x - 12, oy + 250 - 104, { z: 4, rot: needle[k], origin: '12px 104px' });
    body += img('valve-wheel', ox + x - 110, oy + 610 - 110, { z: 5, rot: wheelRot[k] });
  });
  sheets.valve = page(1280, 880, img('shade', 0, 0, { w: 1280, h: 880 }) + body);
}

if (on('board')) {
  const [ox, oy] = [30, 30];
  let body = img('board-panel', ox, oy);
  // [row, col, kind, quarter-turns, lit]
  const placed = [
    [1, 0, 'tee', 1, true], [1, 1, 'straight', 1, true], [1, 2, 'elbow', 2, true], [2, 2, 'elbow', 0, true], [2, 3, 'straight', 1, true],
    [0, 0, 'elbow', 1, true], [0, 1, 'straight', 1, false], [0, 3, 'elbow', 3, false],
    [2, 0, 'straight', 0, true], [3, 0, 'elbow', 0, true], [3, 1, 'tee', 2, false], [3, 3, 'elbow', 1, false],
    [1, 3, 'tee', 3, false], [2, 1, 'elbow', 2, false],
  ];
  for (const [r, c, kind, q, lit] of placed) {
    body += img(`bar-${kind}${lit ? '-lit' : ''}`, ox + 110 + c * 170, oy + 110 + r * 170, { z: 2, rot: q * 90 });
  }
  sheets.board = page(960, 960, body);
}

if (on('parts')) {
  let body = img('gauge-face', 10, 10, { zoom: 2 }) + img('valve-wheel', 540, 10, { zoom: 2 }) + img('gauge-wedge', 1000, 10, { zoom: 2 }) + img('gauge-needle', 1000, 300, { zoom: 3 });
  ['bar-straight', 'bar-elbow', 'bar-tee', 'bar-straight-lit', 'bar-elbow-lit', 'bar-tee-lit'].forEach((n, i) => {
    body += img(n, 10 + i * 350, 540, { zoom: 2 });
  });
  body += img('shade', 1100, 300, { w: 480, h: 270 });
  sheets.parts = page(2110, 890, body);
}

if (on('hud')) {
  let body = img('bar', 0, 0, { z: 2 });
  const items = ['item-wire', 'item-magnet', 'item-magline', 'item-handwheel', 'item-oilcan', 'item-bulb'];
  items.forEach((n, i) => {
    body += img(n, 512 + i * 128 - 48, 58 - 48, { z: 3 });
  });
  items.forEach((n, i) => {
    body += img(n, 60 + i * 60, 160, { w: 48, h: 48 });
  });
  body += img('handle-up', 1700, 300) + img('handle-down', 1700, 380);
  const glyphs = ['glyph-gauge-slack', 'glyph-wheel-outline', 'glyph-stretch-up', 'glyph-crouch-down', 'glyph-balance'];
  glyphs.forEach((n, i) => {
    const bx = 40 + i * 340;
    body += img('bubble', bx, 250) + img(n, bx + 165 - 48, 250 + 100 - 48, { z: 2 });
  });
  // a two-glyph bubble and an item bubble, plus glyphs on the bare room tone
  body += img('bubble', 40, 520) + img('glyph-stretch-up', 40 + 110 - 48, 520 + 52, { z: 2 }) + img('item-handwheel', 40 + 220 - 48, 520 + 52, { z: 2 });
  glyphs.forEach((n, i) => {
    body += img(n, 420 + i * 110, 560);
  });
  body += `<div style="position:absolute;left:1000px;top:520px;width:480px;height:270px;background:linear-gradient(90deg,#c9a97a,#7a3e26,#4e6b66,#e6d3b0)"></div>` + img('shade', 1000, 520, { w: 480, h: 270, z: 2 });
  sheets.hud = page(1920, 820, body);
}

const browser = await chromium.launch();
try {
  for (const [name, s] of Object.entries(sheets)) {
    const p = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1 });
    await p.setContent(s.html);
    await p.waitForFunction(() => [...document.images].every((i) => i.complete));
    await p.screenshot({ path: join(outDir, `sheet-${name}.png`) });
    await p.close();
    console.log('wrote', join(outDir, `sheet-${name}.png`));
  }
  if (on('stats')) {
    const p = await browser.newPage();
    for (const name of Object.keys(manifest)) {
      if (!uri[name]) {
        console.log(`MISSING ${name}`);
        continue;
      }
      const r = await p.evaluate(async (src) => {
        const im = new Image();
        im.src = src;
        await im.decode();
        const c = document.createElement('canvas');
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        const g = c.getContext('2d');
        g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let [x0, y0, x1, y1, sum, edge] = [c.width, c.height, -1, -1, 0, 0];
        for (let y = 0; y < c.height; y += 1) {
          for (let x = 0; x < c.width; x += 1) {
            const a = d[(y * c.width + x) * 4 + 3];
            sum += a;
            if (a > 24) {
              if (x < x0) x0 = x;
              if (x > x1) x1 = x;
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
              if (x === 0 || y === 0 || x === c.width - 1 || y === c.height - 1) edge += 1;
            }
          }
        }
        return { w: c.width, h: c.height, bbox: [x0, y0, x1, y1], meanAlpha: Math.round((sum / (c.width * c.height) / 255) * 1000) / 1000, edgePx: edge };
      }, uri[name]);
      const m = manifest[name];
      const ok = r.w === m.w && r.h === m.h ? 'ok ' : 'BAD';
      console.log(`${ok} ${name.padEnd(22)} ${r.w}x${r.h} bbox ${r.bbox.join(',')} margins L${r.bbox[0]} T${r.bbox[1]} R${r.w - 1 - r.bbox[2]} B${r.h - 1 - r.bbox[3]} alpha ${r.meanAlpha} edgePx ${r.edgePx}`);
    }
    await p.close();
  }
} finally {
  await browser.close();
}
