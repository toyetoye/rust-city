// Rust-and-ink kit: code-drawn, hand-inked SVG helpers rasterised to PNG by headless Chromium.
// Everything drawn through here gets wobbly contours, uneven line weight and blotchy watercolour
// washes, so no shape comes out ruler-straight or flat-filled.
//
//   import { PAL, ink, wash, hatch, group, svgDoc, renderSvgs } from '../_kit/ink.mjs';
//   const svg = svgDoc(1920, 1080, [group('wash', [...]), group('ink', [...])].join(''));
//   await renderSvgs([{ svg, out: 'assets/backgrounds/lamp-stair/mid.png', width: 1920, height: 1080 }]);
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';

/** The palette from docs/GDD.md, plus the in-between tones the washes need. No neon, ever. */
export const PAL = {
  ink: '#1B1714',
  soot: '#242220',
  smog: '#4A4845',
  rust: '#7A3E26',
  rustLight: '#9A5632',
  copper: '#A8643C',
  ochre: '#B88B4A',
  brass: '#B5893E',
  teal: '#4E6B66',
  tealDark: '#31443F',
  sepia: '#C9A97A',
  sepiaDeep: '#8C6E4A',
  paper: '#E6D3B0',
  bone: '#D9C8A6',
  amber: '#F2B857',
  amberPale: '#F8DC9A',
};

/** Deterministic random numbers, so a rebuild redraws the same wobble. */
export function rng(seed = 1) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;

/** Corner points of a rectangle, clockwise from top-left. */
export const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** Points round an ellipse. */
export function ellipsePts(cx, cy, rx, ry, n = 18, start = 0) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const a = start + (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

/**
 * A hand-drawn path through `points` ([[x, y], ...]). Long segments are subdivided and every
 * vertex is nudged, then the lot is smoothed, so straight edges sag and corners soften slightly.
 * `amp` is the wobble in px, `step` the distance between nudges, `tension` 0 (round) to 1 (sharp).
 */
export function wobblyPath(points, { seed = 1, amp = 2.5, closed = false, step = 34, tension = 0.55 } = {}) {
  const rand = rng(seed);
  const src = closed ? [...points, points[0]] : points;
  const pts = [];
  for (let i = 0; i < src.length - 1; i += 1) {
    const [x0, y0] = src[i];
    const [x1, y1] = src[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.round(len / step));
    const nx = len ? -(y1 - y0) / len : 0;
    const ny = len ? (x1 - x0) / len : 0;
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      const corner = k === 0;
      const j = (rand() - 0.5) * 2 * amp * (corner ? 0.45 : 1);
      const along = (rand() - 0.5) * amp * 0.6;
      pts.push([
        x0 + (x1 - x0) * t + nx * j + (len ? ((x1 - x0) / len) * along : 0),
        y0 + (y1 - y0) * t + ny * j + (len ? ((y1 - y0) / len) * along : 0),
      ]);
    }
  }
  if (!closed) pts.push(src[src.length - 1]);
  const n = pts.length;
  const at = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const k = (1 - tension) / 2;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i += 1) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) * k)} ${f(p1[1] + (p2[1] - p0[1]) * k)} ${f(p2[0] - (p3[0] - p1[0]) * k)} ${f(p2[1] - (p3[1] - p1[1]) * k)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/**
 * An inked contour: one confident stroke plus a thinner, slightly different re-trace, the way a
 * pen goes over a line twice. Put the result inside group('ink', ...).
 */
export function ink(points, { w = 3.2, color = PAL.ink, seed = 1, amp = 2.2, closed = false, opacity = 0.92, step, tension } = {}) {
  const a = wobblyPath(points, { seed, amp, closed, step, tension });
  const b = wobblyPath(points, { seed: seed + 977, amp: amp * 1.5, closed, step, tension });
  const base = `fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round"`;
  return `<path d="${a}" ${base} stroke-width="${f(w)}" opacity="${opacity}"/><path d="${b}" ${base} stroke-width="${f(w * 0.42)}" opacity="${f(opacity * 0.7)}"/>`;
}

/** A watercolour fill with a wandering edge. Put the result inside group('wash', ...). */
export function wash(points, { fill = PAL.rust, seed = 1, amp = 5, opacity = 0.9, step, tension } = {}) {
  return `<path d="${wobblyPath(points, { seed, amp, closed: true, step, tension })}" fill="${fill}" opacity="${opacity}"/>`;
}

/** Wash and contour of the same outline in one call: returns { wash, ink } strings. */
export function shape(points, { fill = PAL.rust, seed = 1, w = 3.2, color = PAL.ink, washOpacity = 0.9, amp = 2.2 } = {}) {
  return {
    wash: wash(points, { fill, seed: seed + 31, amp: amp * 2, opacity: washOpacity }),
    ink: ink(points, { w, color, seed, amp, closed: true }),
  };
}

/**
 * Pen hatching across a box: short, uneven, nearly-parallel strokes. Use for shadow sides, soot
 * and rust streaks. Put the result inside group('ink', ...) (or 'pencil' for bubbles).
 */
export function hatch({ x, y, w, h }, { angle = -38, gap = 10, color = PAL.ink, seed = 1, weight = 1.3, opacity = 0.5, cover = 0.8 } = {}) {
  const rand = rng(seed);
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const diag = Math.hypot(w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  let out = '';
  for (let o = -diag / 2; o < diag / 2; o += gap * (0.7 + rand() * 0.6)) {
    if (rand() > cover) continue;
    const px = cx - dy * o;
    const py = cy + dx * o;
    const half = (diag / 2) * (0.35 + rand() * 0.6);
    const shift = (rand() - 0.5) * diag * 0.3;
    const a = [px + dx * (shift - half), py + dy * (shift - half)];
    const b = [px + dx * (shift + half), py + dy * (shift + half)];
    const clamp = ([qx, qy]) => [Math.max(x, Math.min(x + w, qx)), Math.max(y, Math.min(y + h, qy))];
    out += `<path d="${wobblyPath([clamp(a), clamp(b)], { seed: seed + out.length, amp: 1.4 })}" fill="none" stroke="${color}" stroke-width="${f(weight * (0.6 + rand() * 0.8))}" stroke-linecap="round" opacity="${f(opacity * (0.6 + rand() * 0.4))}"/>`;
  }
  return out;
}

/** A soft radial pool of light (lamp glow). Goes straight into the document, no group needed. */
export function glow(cx, cy, r, { color = PAL.amber, opacity = 0.8, id = `g${Math.round(cx)}_${Math.round(cy)}_${Math.round(r)}` } = {}) {
  return `<defs><radialGradient id="${id}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/><stop offset="0.45" stop-color="${color}" stop-opacity="${f(opacity * 0.35)}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(r)}" ry="${f(r)}" fill="url(#${id})"/>`;
}

/**
 * Wrap drawn items in one filtered group. Kinds:
 *   'wash'   blotchy pigment, darker pooled rim, wandering edge (fills)
 *   'ink'    rough, slightly bleeding pen line (contours, hatching)
 *   'pencil' lighter and grainier (thought bubbles, sketches)
 *   'haze'   soft and blurred (far silhouettes, smoke)
 *   'plain'  no filter
 * One group = one filter pass, so batch many items per group instead of filtering each item.
 */
export function group(kind, items, { opacity = 1, seed = 1, transform = '' } = {}) {
  const body = Array.isArray(items) ? items.join('') : items;
  const filter = kind === 'plain' ? '' : ` filter="url(#${kind}-${((seed - 1) % 3) + 1})"`;
  return `<g${filter}${opacity === 1 ? '' : ` opacity="${opacity}"`}${transform ? ` transform="${transform}"` : ''}>${body}</g>`;
}

function filterDefs(w, h) {
  const region = `x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse"`;
  let defs = '';
  for (const s of [1, 2, 3]) {
    defs += `
<filter id="ink-${s}" ${region} color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="${s * 7}" result="lo"/>
  <feDisplacementMap in="SourceGraphic" in2="lo" scale="5" xChannelSelector="R" yChannelSelector="G" result="bent"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="${s * 13}" result="hi"/>
  <feDisplacementMap in="bent" in2="hi" scale="1.8" xChannelSelector="G" yChannelSelector="R" result="rough"/>
  <feGaussianBlur in="rough" stdDeviation="0.35"/>
</filter>
<filter id="pencil-${s}" ${region} color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${s * 5}" result="lo"/>
  <feDisplacementMap in="SourceGraphic" in2="lo" scale="4" xChannelSelector="R" yChannelSelector="G" result="bent"/>
  <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${s * 19}" result="grain"/>
  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.55" result="specks"/>
  <feComposite in="bent" in2="specks" operator="in"/>
</filter>
<filter id="wash-${s}" ${region} color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="${s * 3}" result="lo"/>
  <feDisplacementMap in="SourceGraphic" in2="lo" scale="16" xChannelSelector="R" yChannelSelector="G" result="shape"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.02 0.035" numOctaves="4" seed="${s * 11}" result="blot"/>
  <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.3 0.18" result="blotA"/>
  <feComposite in="shape" in2="blotA" operator="in" result="pigment"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${s * 17}" result="grain"/>
  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0.55" result="grainA"/>
  <feComposite in="pigment" in2="grainA" operator="in" result="granulated"/>
  <feMorphology in="shape" operator="erode" radius="3.2" result="inner"/>
  <feGaussianBlur in="inner" stdDeviation="2.4" result="innerSoft"/>
  <feComposite in="shape" in2="innerSoft" operator="out" result="rim"/>
  <feColorMatrix in="rim" type="matrix" values="0.45 0 0 0 0  0 0.45 0 0 0  0 0 0.45 0 0  0 0 0 0.55 0" result="rimDark"/>
  <feMerge><feMergeNode in="granulated"/><feMergeNode in="rimDark"/></feMerge>
</filter>
<filter id="haze-${s}" ${region} color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="2" seed="${s * 23}" result="lo"/>
  <feDisplacementMap in="SourceGraphic" in2="lo" scale="22" xChannelSelector="R" yChannelSelector="G" result="shape"/>
  <feGaussianBlur in="shape" stdDeviation="2.6"/>
</filter>`;
  }
  return defs;
}

/** A complete SVG document of the given size with the kit's filters defined. Transparent ground. */
export function svgDoc(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${filterDefs(w, h)}</defs>${body}</svg>`;
}

/**
 * Rasterise SVG documents to PNG with a transparent background.
 * jobs: [{ svg, out, width, height, clip?: { x, y, width, height } }]. `clip` crops (for props).
 */
export async function renderSvgs(jobs) {
  const browser = await chromium.launch();
  try {
    for (const job of jobs) {
      const page = await browser.newPage({ viewport: { width: job.width, height: job.height }, deviceScaleFactor: 1 });
      await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden">${job.svg}</body></html>`);
      await mkdir(dirname(job.out), { recursive: true });
      await page.screenshot({ path: job.out, omitBackground: true, clip: job.clip ?? { x: 0, y: 0, width: job.width, height: job.height } });
      await page.close();
      console.log('wrote', job.out);
    }
  } finally {
    await browser.close();
  }
}
