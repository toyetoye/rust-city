// Sprite-side helpers on top of the shared hand-ink kit (assets/backgrounds/_kit/ink.mjs).
//
// Every sprite is its own small SVG document. Drawing code works in REAL sprite pixels; the
// document is drawn S times larger and shown at 1/S, so the kit's fixed-size filter wobble
// stays in proportion on small sprites. `pad` adds a margin that is cropped away again, for
// sprites that must run cleanly off their own edge (jumper bars, the inventory bar, the shade).
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { PAL, rng, wobblyPath, ink, wash, hatch, glow, group, svgDoc } from '../../../../assets/backgrounds/_kit/ink.mjs';

export { PAL, rng };

export const ART_DIR = fileURLToPath(new URL('..', import.meta.url));

/** Extra tones mixed from the GDD palette. Nothing neon. */
export function mix(a, b, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
export const TONE = {
  brassDark: mix(PAL.brass, PAL.ink, 0.4),
  brassLight: mix(PAL.brass, PAL.amberPale, 0.45),
  copperDark: mix(PAL.copper, PAL.ink, 0.4),
  copperLight: mix(PAL.copper, PAL.amberPale, 0.4),
  iron: mix(PAL.smog, PAL.rust, 0.3),
  ironDark: mix(PAL.soot, PAL.rust, 0.18),
  steel: mix(PAL.smog, PAL.bone, 0.55),
  steelLight: mix(PAL.bone, '#ffffff', 0.25),
  redBrown: '#8B3623',
  slate: mix(PAL.soot, PAL.tealDark, 0.5),
  slateLight: mix(PAL.smog, PAL.teal, 0.5),
  porcelain: mix(PAL.paper, '#ffffff', 0.5),
  cloth: mix(PAL.sepiaDeep, PAL.smog, 0.45),
  clothDark: mix(PAL.smog, PAL.rust, 0.25),
  graphite: '#34312e',
  verdigris: mix(PAL.teal, PAL.bone, 0.2),
};

let C = null; // the sprite being drawn

const f = (n) => Math.round(n * 10) / 10;
const X = (v) => (v + C.pad) * C.S;
const tp = (pts) => pts.map(([x, y]) => [X(x), X(y)]);
const nextSeed = (o) => o.seed ?? (C.seed += 7);

// ---- geometry (real px) ----------------------------------------------------------------------

/** Point at radius r, `deg` degrees clockwise from straight up. */
export const pol = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
};
export function ell(cx, cy, rx, ry = rx, n = 16, startDeg = 0) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const a = ((startDeg + (i / n) * 360) * Math.PI) / 180;
    out.push([cx + Math.sin(a) * rx, cy - Math.cos(a) * ry]);
  }
  return out;
}
/** Open arc, degrees clockwise from up. */
export function arc(cx, cy, rx, ry, a0, a1, n = 10) {
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([cx + Math.sin(a) * rx, cy - Math.cos(a) * ry]);
  }
  return out;
}
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Rounded rectangle outline. */
export function rr(x, y, w, h, r, n = 3) {
  const out = [];
  const corners = [[x + w - r, y + r, 0], [x + w - r, y + h - r, 90], [x + r, y + h - r, 180], [x + r, y + r, 270]];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= n; i += 1) out.push(pol(cx, cy, r, a0 + (90 * i) / n));
  }
  return out;
}
export function rot(pts, cx, cy, deg) {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}
export const move = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
export const scalePts = (pts, cx, cy, k) => pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
/** Ring sector between radii r0..r1 and angles a0..a1 (clockwise from up). */
export function sector(cx, cy, r0, r1, a0, a1, n = 8) {
  return [...arc(cx, cy, r1, r1, a0, a1, n), ...arc(cx, cy, r0, r0, a1, a0, n)];
}
/** A fat line as a quad (optionally tapered). */
export function limb(x0, y0, x1, y1, w0, w1 = w0) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [nx, ny] = [-(y1 - y0) / len, (x1 - x0) / len];
  return [
    [x0 + (nx * w0) / 2, y0 + (ny * w0) / 2],
    [x1 + (nx * w1) / 2, y1 + (ny * w1) / 2],
    [x1 - (nx * w1) / 2, y1 - (ny * w1) / 2],
    [x0 - (nx * w0) / 2, y0 - (ny * w0) / 2],
  ];
}

// ---- layers ------------------------------------------------------------------------------------

/**
 * One painted layer: an opaque underpainting (rough-edged, a shade darker), a blotchy watercolour
 * wash over it, then ink contours and small precise dabs. Layers stack back to front.
 */
export class Layer {
  constructor({ washSeed = 1, inkSeed = 1, line = 'ink', opacity = 1 } = {}) {
    this.u = [];
    this.w = [];
    this.i = [];
    this.o = { washSeed, inkSeed, line, opacity };
  }

  #path(pts, o, s, closed) {
    return wobblyPath(tp(pts), {
      seed: s,
      amp: (o.amp ?? C.amp) * C.S,
      closed,
      step: (o.step ?? C.step) * C.S,
      tension: o.tension,
    });
  }

  /** Opaque-ish watercolour fill. */
  fill(pts, fill, o = {}) {
    const s = nextSeed(o);
    if (o.under !== false) {
      this.u.push(`<path d="${this.#path(pts, o, s, true)}" fill="${o.underFill ?? mix(fill, PAL.ink, o.underMix ?? 0.3)}"/>`);
    }
    this.w.push(
      wash(tp(pts), {
        fill,
        seed: s + 31,
        amp: (o.wamp ?? (o.amp ?? C.amp) * 1.5) * C.S,
        opacity: o.opacity ?? 0.94,
        step: (o.step ?? C.step) * C.S,
        tension: o.tension,
      }),
    );
    return s;
  }

  /** Translucent wash only (shading, highlights, glass, wings). */
  glaze(pts, fill, o = {}) {
    this.fill(pts, fill, { opacity: 0.4, ...o, under: false });
    return this;
  }

  /** Closed ink contour. */
  outline(pts, o = {}) {
    return this.ink(pts, { ...o, closed: true });
  }

  /** Ink line (open unless closed: true). */
  ink(pts, o = {}) {
    this.i.push(
      ink(tp(pts), {
        w: (o.w ?? C.lw) * C.S,
        color: o.color,
        seed: nextSeed(o),
        amp: (o.amp ?? C.amp) * C.S,
        closed: o.closed,
        opacity: o.opacity,
        step: (o.step ?? C.step) * C.S,
        tension: o.tension,
      }),
    );
    return this;
  }

  /** Fill plus matching contour: the workhorse. */
  shape(pts, fill, o = {}) {
    const s = this.fill(pts, fill, o);
    if (o.line !== false) this.ink(pts, { ...o, seed: s, closed: true, w: o.w, color: o.color, opacity: o.lineOpacity });
    return this;
  }

  /** A thick painted line (pipes, wire, rims): dark underpaint, narrower wash, optional outline. */
  stroke(pts, color, w, o = {}) {
    const s = nextSeed(o);
    const d = this.#path(pts, o, s, !!o.closed);
    const base = 'fill="none" stroke-linecap="' + (o.cap ?? 'round') + '" stroke-linejoin="round"';
    if (o.edge !== false) {
      this.u.push(`<path d="${d}" ${base} stroke="${o.edgeColor ?? PAL.ink}" stroke-width="${f((w + (o.edgeW ?? C.lw) * 1.6) * C.S)}" opacity="0.93"/>`);
    }
    if (o.under !== false) {
      this.u.push(`<path d="${d}" ${base} stroke="${o.underFill ?? mix(color, PAL.ink, 0.32)}" stroke-width="${f(w * C.S)}"/>`);
    }
    this.w.push(`<path d="${d}" ${base} stroke="${color}" stroke-width="${f(w * (o.washW ?? 0.78) * C.S)}" opacity="${o.opacity ?? 0.94}"/>`);
    return this;
  }

  /** Small precise filled mark in the ink pass (rivet heads, pupils, glints). */
  dab(pts, fill, o = {}) {
    this.i.push(`<path d="${this.#path(pts, { amp: C.amp * 0.5, ...o }, nextSeed(o), true)}" fill="${fill}" opacity="${o.opacity ?? 1}"/>`);
    return this;
  }

  /** Thin unfilled pen line with full control (dashes, colour). */
  pen(pts, o = {}) {
    const d = this.#path(pts, o, nextSeed(o), !!o.closed);
    const dash = o.dash ? ` stroke-dasharray="${o.dash.map((v) => f(v * C.S)).join(' ')}"` : '';
    this.i.push(
      `<path d="${d}" fill="none" stroke="${o.color ?? PAL.ink}" stroke-width="${f((o.w ?? C.lw * 0.5) * C.S)}" stroke-linecap="${o.cap ?? 'round'}" stroke-linejoin="round"${dash} opacity="${o.opacity ?? 0.9}"/>`,
    );
    return this;
  }

  hatch(x, y, w, h, o = {}) {
    this.i.push(
      hatch(
        { x: X(x), y: X(y), w: w * C.S, h: h * C.S },
        {
          angle: o.angle,
          gap: (o.gap ?? 3.2) * C.S,
          color: o.color,
          seed: nextSeed(o),
          weight: (o.weight ?? C.lw * 0.42) * C.S,
          opacity: o.opacity ?? 0.5,
          cover: o.cover,
        },
      ),
    );
    return this;
  }

  /** Domed rivet / bolt head. */
  rivet(x, y, r = 1.6, tone = PAL.brass) {
    this.dab(ell(x, y, r, r, 8), mix(tone, PAL.ink, 0.25), { amp: 0.12 });
    this.pen(ell(x, y, r, r, 8), { closed: true, w: Math.max(0.5, r * 0.36), amp: 0.12 });
    this.dab(ell(x - r * 0.3, y - r * 0.35, r * 0.38, r * 0.38, 6), mix(tone, PAL.amberPale, 0.75), { amp: 0.05, opacity: 0.9 });
    return this;
  }

  raw(slot, str) {
    this[slot].push(str);
    return this;
  }

  render() {
    const { washSeed, inkSeed, line, opacity } = this.o;
    const g = (kind, items, seed) => (items.length ? group(kind, items, { seed, opacity }) : '');
    return g(line, this.u, inkSeed) + g('wash', this.w, washSeed) + g(line, this.i, inkSeed);
  }
}

/** Soft lamp glow (kit radial gradient), real px. */
export function lamp(cx, cy, r, o = {}) {
  return glow(X(cx), X(cy), r * C.S, { ...o, id: `gl${(C.uid += 1)}` });
}

/** A blurred, unfiltered-by-kit halo around arbitrary SVG (for live jumper bars, lamp bleed). */
export function halo(svgItems, blur = 6, opacity = 1) {
  const id = `halo${(C.uid += 1)}`;
  const w = (C.w + C.pad * 2) * C.S;
  const h = (C.h + C.pad * 2) * C.S;
  return `<defs><filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="${f(blur * C.S)}"/></filter></defs><g filter="url(#${id})" opacity="${opacity}">${svgItems}</g>`;
}
/** Raw stroke path string in real px, for halos. */
export function rawStroke(pts, color, w, o = {}) {
  const d = wobblyPath(tp(pts), { seed: o.seed ?? 3, amp: (o.amp ?? 0.4) * C.S, closed: !!o.closed, step: (o.step ?? C.step) * C.S, tension: o.tension });
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(w * C.S)}" stroke-linecap="${o.cap ?? 'butt'}" stroke-linejoin="round" opacity="${o.opacity ?? 1}"/>`;
}
export function rawFill(pts, color, o = {}) {
  const d = wobblyPath(tp(pts), { seed: o.seed ?? 3, amp: (o.amp ?? 0.4) * C.S, closed: true, step: (o.step ?? C.step) * C.S, tension: o.tension });
  return `<path d="${d}" fill="${color}" opacity="${o.opacity ?? 1}"/>`;
}
export { group };

// ---- sprite registry ---------------------------------------------------------------------------

const registry = [];

/**
 * Register a sprite. `draw()` returns SVG body (string or array of strings) using the helpers
 * above. Options: S = oversampling factor, pad = cropped margin (real px), lw = default line
 * width, amp = default wobble, step = wobble spacing (all real px).
 */
export function sprite(name, w, h, opts, draw) {
  registry.push({ name, w, h, opts, draw });
}

export function buildJobs(filter = () => true) {
  const jobs = [];
  const manifest = {};
  let index = 0;
  for (const { name, w, h, opts, draw } of registry) {
    index += 1;
    manifest[name] = { w, h };
    if (!filter(name)) continue;
    const S = opts.S ?? 3;
    const pad = opts.pad ?? 0;
    C = { S, pad, w, h, lw: opts.lw ?? 2, amp: opts.amp ?? 0.7, step: opts.step ?? 11, seed: opts.seed ?? index * 1000, uid: 0 };
    const body = draw();
    const vw = Math.round((w + pad * 2) * S);
    const vh = Math.round((h + pad * 2) * S);
    const svg = svgDoc(vw, vh, Array.isArray(body) ? body.join('') : body).replace(
      `width="${vw}" height="${vh}"`,
      `width="${w + pad * 2}" height="${h + pad * 2}"`,
    );
    jobs.push({
      svg,
      out: join(ART_DIR, `${name}.png`),
      width: w + pad * 2,
      height: h + pad * 2,
      clip: { x: pad, y: pad, width: w, height: h },
    });
  }
  return { jobs, manifest };
}
