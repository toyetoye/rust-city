// Regenerates every background PNG and props.json.
//   node assets/backgrounds/_src/build.mjs                 all rooms + overlay
//   node assets/backgrounds/_src/build.mjs lamp-stair      one room
//   node assets/backgrounds/_src/build.mjs lamp-stair mid  one room, only layers whose name contains "mid"
//   node assets/backgrounds/_src/build.mjs overlay         the loom paper-grain overlay
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSvgs } from '../_kit/ink.mjs';

const BG = fileURLToPath(new URL('..', import.meta.url));
const ROOMS = {
  'lamp-stair': './lamp-stair.mjs',
  'tinkers-yard': './tinkers-yard.mjs',
  'boiler-loft': './boiler-loft.mjs',
};

async function buildRoom(name, only) {
  const mod = await import(ROOMS[name]);
  const dir = join(BG, name);
  const { layers, props } = mod.build(dir);
  const jobs = [];
  for (const [file, { svg, width, height }] of Object.entries(layers)) jobs.push({ svg, out: join(dir, file), width, height });
  const index = {};
  for (const [prop, { job, entry }] of Object.entries(props)) {
    jobs.push(job);
    index[prop] = entry;
  }
  const picked = only ? jobs.filter((j) => j.out.includes(only)) : jobs;
  const t0 = Date.now();
  await renderSvgs(picked);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'props.json'), `${JSON.stringify(index, null, 2)}\n`);
  console.log(`${name}: ${picked.length} images in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

async function buildOverlay() {
  const loom = process.env.LOOM_BIN ?? join(process.env.USERPROFILE ?? process.env.HOME ?? '', '.claude', 'skills', 'loom', 'bin', 'loom.js');
  const scratch = await mkdtemp(join(tmpdir(), 'rustcity-loom-'));
  try {
    const log = execFileSync(process.execPath, [loom, 'build', join(BG, '_src', 'overlays.tx.js'), '--out', scratch, '--no-preview'], { encoding: 'utf8' });
    console.log(log.trim());
    await mkdir(join(BG, 'overlays'), { recursive: true });
    await copyFile(join(scratch, 'paper_grain', 'paper_grain_albedo.png'), join(BG, 'overlays', 'paper-grain.png'));
    console.log('wrote', join(BG, 'overlays', 'paper-grain.png'));
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

const [target, only] = process.argv.slice(2);
if (target && target !== 'overlay' && !ROOMS[target]) {
  console.error(`unknown target "${target}". Use one of: ${Object.keys(ROOMS).join(', ')}, overlay`);
  process.exit(1);
}
for (const name of Object.keys(ROOMS)) if (!target || target === name) await buildRoom(name, only);
if (!target || target === 'overlay') await buildOverlay();
