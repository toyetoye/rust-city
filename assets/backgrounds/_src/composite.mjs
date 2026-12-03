// Dev check, not part of the game: stacks a room's layers the way the engine will and writes the
// result OUTSIDE the repo.
//   node assets/backgrounds/_src/composite.mjs <room> <outDir> [--end] [--crop x,y,w,h] [--only mid,fore] [--tag name]
// --only shows just those layers over magenta (to check what is really transparent).
// Writes <room>-composite.png and <room>-overlay.png (hit areas, nav polygon and exits in red).
import { readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const BG = fileURLToPath(new URL('..', import.meta.url));
const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const SRC = { 'lamp-stair': 'lampStair', 'tinkers-yard': 'tinkersYard', 'boiler-loft': 'boilerLoft' };
const START = { 'lamp-stair': ['wire', 'grate-glint'], 'tinkers-yard': ['cart-magnet', 'keeper', 'case-bulb', 'shutter'], 'boiler-loft': ['oilcan', 'steam-leak'] };
const END = { 'lamp-stair': ['lamp-lit'], 'tinkers-yard': ['keeper', 'fuse-glow'], 'boiler-loft': ['manifold-wheel', 'generator-glow'] };

const args = process.argv.slice(2);
const room = args[0];
const outDir = args[1];
const end = args.includes('--end');
const onlyArg = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const tag = args.includes('--tag') ? `-${args[args.indexOf('--tag') + 1]}` : '';
const has = (l) => !onlyArg || onlyArg.includes(l);
const cropArg = args.includes('--crop') ? args[args.indexOf('--crop') + 1].split(',').map(Number) : null;

async function manifest() {
  const ts = await readFile(join(ROOT, 'src', 'rooms', `${SRC[room]}.ts`), 'utf8');
  const js = ts.replace(/^import type.*$/m, '').replace(/: RoomManifest/, '');
  const mod = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
  return mod[SRC[room]];
}

const m = await manifest();
const dir = join(BG, room);
const props = JSON.parse(await readFile(join(dir, 'props.json'), 'utf8'));
const url = (file) => pathToFileURL(join(dir, file)).href;
const shown = end ? END[room] : START[room];
const img = (file, x, y) => `<img src="${url(file)}" style="position:absolute;left:${x}px;top:${y}px">`;
const poly = (pts, color, w = 3, dash = '') => `<polygon points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
const cross = (p, color) => `<path d="M${p.x - 9} ${p.y}H${p.x + 9}M${p.x} ${p.y - 9}V${p.y + 9}" stroke="${color}" stroke-width="3"/>`;

function page(overlay) {
  let html = `<!doctype html><html><body style="margin:0;background:#f0f;overflow:hidden;width:1920px;height:1080px;position:relative">`;
  if (has('sky')) html += img('sky.png', -80, 0);
  if (has('mid')) html += img('mid.png', 0, 0);
  if (has('props')) for (const name of shown) html += img(`prop-${name}.png`, props[name].x, props[name].y);
  if (has('fore')) html += img('fore.png', -80, 0);
  if (overlay) {
    let s = poly(m.navPolygon, '#ff2a2a', 3, '10 6');
    for (const h of m.hotspots) s += poly(h.hitArea, '#ff2a2a') + cross(h.grabPoint, '#ffffff') + cross(h.standPoint, '#ffd000');
    for (const e of m.exits) s += poly(e.hitArea, '#ff7a00', 3, '4 5');
    for (const z of m.lowZones) s += poly(z.polygon, '#ff00ff', 2, '3 4');
    // Tock at the back and the front of the floor, for scale.
    s += `<rect x="900" y="${840 - 160}" width="70" height="160" fill="none" stroke="#00e0ff" stroke-width="2"/><rect x="600" y="${1010 - 220}" width="95" height="220" fill="none" stroke="#00e0ff" stroke-width="2"/>`;
    html += `<svg width="1920" height="1080" style="position:absolute;left:0;top:0">${s}</svg>`;
  }
  return `${html}</body></html>`;
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
try {
  for (const overlay of [false, true]) {
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    // file:// images need a file:// document.
    const { writeFile, rm } = await import('node:fs/promises');
    const tmp = join(outDir, `_${room}-${overlay ? 'o' : 'c'}.html`);
    await writeFile(tmp, page(overlay));
    await p.goto(pathToFileURL(tmp).href);
    await p.waitForLoadState('load');
    const out = join(outDir, `${room}-${overlay ? 'overlay' : 'composite'}${end ? '-end' : ''}${cropArg ? '-crop' : ''}${tag}.png`);
    await p.screenshot({ path: out, clip: cropArg ? { x: cropArg[0], y: cropArg[1], width: cropArg[2], height: cropArg[3] } : undefined });
    await rm(tmp);
    console.log('wrote', out);
    await p.close();
  }
} finally {
  await browser.close();
}
