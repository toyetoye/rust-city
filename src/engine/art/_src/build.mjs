// Regenerates every sprite PNG in src/engine/art/ plus sprites.json.
//   node src/engine/art/_src/build.mjs            (everything)
//   node src/engine/art/_src/build.mjs tock item  (only names containing one of these)
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { renderSvgs } from '../../../../assets/backgrounds/_kit/ink.mjs';
import { ART_DIR, buildJobs } from './lib.mjs';
import './tock.mjs';
import './items.mjs';
import './hud.mjs';
import './valve.mjs';
import './board.mjs';

const only = process.argv.slice(2);
const { jobs, manifest } = buildJobs((name) => only.length === 0 || only.some((s) => name.includes(s)));
await renderSvgs(jobs);
await writeFile(join(ART_DIR, 'sprites.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`rendered ${jobs.length} of ${Object.keys(manifest).length} sprites; wrote sprites.json`);
