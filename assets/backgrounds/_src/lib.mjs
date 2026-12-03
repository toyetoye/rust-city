// Shared drawing helpers for the Rust City backgrounds, layered on the hand-ink kit.
// Nothing here edits the kit: extra filters (opaque wash, soft shadow, paper tone) live in
// `extraDefs` and are addressed through the kit's own group('<kind>', ..., { seed }) naming.
import { PAL, rng, wobblyPath, ink, wash, hatch, glow, group, svgDoc, renderSvgs, rectPts, ellipsePts } from '../_kit/ink.mjs';

export { PAL, rng, wobblyPath, ink, wash, hatch, glow, group, svgDoc, renderSvgs, rectPts, ellipsePts };

export const f = (n) => Math.round(n * 10) / 10;

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Mix two palette colours; every in-between tone in the art comes from PAL through this. */
export function mix(a, b, t = 0.5) {
  const A = hex(a);
  const B = hex(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Tones derived from PAL (no new hues). */
export const T = {
  night: mix(PAL.ink, PAL.tealDark, 0.18),
  shadow: mix(PAL.soot, PAL.tealDark, 0.35),
  stoneDark: mix(PAL.soot, PAL.teal, 0.28),
  stone: mix(PAL.smog, PAL.teal, 0.3),
  stoneWarm: mix(PAL.smog, PAL.sepiaDeep, 0.35),
  stoneLight: mix(PAL.smog, PAL.bone, 0.38),
  iron: mix(PAL.soot, PAL.rust, 0.3),
  ironLight: mix(PAL.smog, PAL.rust, 0.45),
  rustDark: mix(PAL.rust, PAL.soot, 0.45),
  water: mix(PAL.ink, PAL.tealDark, 0.55),
  waterLight: mix(PAL.tealDark, PAL.teal, 0.6),
  verdigris: mix(PAL.teal, PAL.bone, 0.25),
  brassDark: mix(PAL.brass, PAL.soot, 0.45),
  haze: mix(PAL.sepiaDeep, PAL.smog, 0.5),
  hazeLight: mix(PAL.sepia, PAL.smog, 0.35),
  plaster: mix(PAL.sepiaDeep, PAL.smog, 0.6),
  wood: mix(PAL.sepiaDeep, PAL.soot, 0.5),
  woodLight: mix(PAL.sepiaDeep, PAL.ochre, 0.3),
};

/** Extra filters: owash (opaque watercolour), soft (blurred shadow), tone (paper mottling). */
export function extraDefs(w, h) {
  const region = `x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse"`;
  let d = '';
  for (const s of [1, 2, 3]) {
    d += `
<filter id="owash-${s}" ${region} color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="${s * 7}" result="lo"/>
  <feDisplacementMap in="SourceGraphic" in2="lo" scale="5" xChannelSelector="R" yChannelSelector="G" result="bent"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="${s * 13}" result="hi"/>
  <feDisplacementMap in="bent" in2="hi" scale="1.8" xChannelSelector="G" yChannelSelector="R" result="shape"/>
  <feColorMatrix in="shape" type="matrix" values="0.6 0 0 0 0  0 0.62 0 0 0  0 0 0.66 0 0  0 0 0 1 0" result="base"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.021 0.034" numOctaves="4" seed="${s * 11 + 3}" result="blot"/>
  <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.6 -0.55" result="blotA"/>
  <feComposite in="shape" in2="blotA" operator="in" result="pigment"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${s * 17 + 9}" result="grain"/>
  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.1 0.45" result="grainA"/>
  <feComposite in="pigment" in2="grainA" operator="in" result="granulated"/>
  <feMorphology in="shape" operator="erode" radius="2.6" result="inner"/>
  <feGaussianBlur in="inner" stdDeviation="2.2" result="innerSoft"/>
  <feComposite in="shape" in2="innerSoft" operator="out" result="rim"/>
  <feColorMatrix in="rim" type="matrix" values="0.4 0 0 0 0  0 0.4 0 0 0  0 0 0.4 0 0  0 0 0 0.5 0" result="rimDark"/>
  <feMerge><feMergeNode in="base"/><feMergeNode in="granulated"/><feMergeNode in="rimDark"/></feMerge>
</filter>
<filter id="soft-${s}" ${region} color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="${s * 29}" result="lo"/>
  <feDisplacementMap in="SourceGraphic" in2="lo" scale="14" xChannelSelector="R" yChannelSelector="G" result="shape"/>
  <feGaussianBlur in="shape" stdDeviation="${[5, 13, 30][s - 1]}"/>
</filter>
<filter id="tone-${s}" ${region} color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.0042 0.006" numOctaves="4" seed="${s * 31 + 2}" result="big"/>
  <feColorMatrix in="big" type="matrix" values="1.5 0 0 0 0.1  1.5 0 0 0 0.1  1.5 0 0 0 0.1  0 0 0 0 1" result="bigN"/>
  <feComposite in="SourceGraphic" in2="bigN" operator="arithmetic" k1="0.36" k2="0.64" k3="0" k4="0" result="mottled"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="${s * 37 + 5}" result="fine"/>
  <feColorMatrix in="fine" type="matrix" values="1.6 0 0 0 -0.1  1.6 0 0 0 -0.1  1.6 0 0 0 -0.1  0 0 0 0 1" result="fineN"/>
  <feComposite in="mottled" in2="fineN" operator="arithmetic" k1="0.2" k2="0.8" k3="0" k4="0"/>
</filter>`;
  }
  return `<defs>${d}</defs>`;
}

/** A whole document with the kit's filters plus the extras. `tone` wraps the body in paper mottling. */
export function doc(w, h, body, { tone = 1 } = {}) {
  const inner = tone ? `<g filter="url(#tone-${tone})">${body}</g>` : body;
  return svgDoc(w, h, extraDefs(w, h) + inner);
}

export function linGrad(id, x1, y1, x2, y2, stops) {
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`)
    .join('')}</linearGradient></defs>`;
}

export function radGrad(id, cx, cy, r, stops) {
  return `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${stops
    .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`)
    .join('')}</radialGradient></defs>`;
}

/** Offset a polyline sideways by d (positive = left of travel direction in screen space). */
export function offsetLine(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + (-(b[1] - a[1]) / len) * d, p[1] + ((b[0] - a[0]) / len) * d];
  });
}

/** Points along a sagging cable from a to b. */
export function cablePts(x0, y0, x1, y1, sag, n = 14) {
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag]);
  }
  return out;
}

/** Points along a quadratic curve. */
export function curve(p0, p1, p2, n = 10) {
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return out;
}

/** Arch outline: up the left jamb, round the head, down the right jamb (open at the bottom). */
export function archPts(x0, x1, baseY, springY, topY, n = 9) {
  const cx = (x0 + x1) / 2;
  const rx = (x1 - x0) / 2;
  const out = [[x0, baseY]];
  for (let i = 0; i <= n; i += 1) {
    const a = Math.PI - (i / n) * Math.PI;
    out.push([cx + Math.cos(a) * rx, springY - Math.sin(a) * (springY - topY)]);
  }
  out.push([x1, baseY]);
  return out;
}

/**
 * A stage-based painter. Each stage collects opaque washes, translucent glazes, soft shadows and
 * ink, then `flush()` emits them as (at most) four filtered groups, back to front.
 */
export class Art {
  constructor(seed = 1) {
    this.seed = seed * 1000;
    this.rand = rng(seed * 91 + 3);
    this.out = [];
    this.n = 0;
    this.reset();
  }

  reset() {
    this.cur = { fill: [], glaze: [], soft: [], ink: [], plain: [] };
  }

  s() {
    this.seed += 13;
    return this.seed;
  }

  r(a = 1, b) {
    return b === undefined ? this.rand() * a : a + this.rand() * (b - a);
  }

  /** Signed jitter in [-a, a]. */
  j(a = 1) {
    return (this.rand() - 0.5) * 2 * a;
  }

  flush({ fillKind = 'owash', fillOpacity = 1, inkOpacity = 1, glazeOpacity = 1, softLevel = 2, softOpacity = 1 } = {}) {
    const c = this.cur;
    this.n += 1;
    const sd = (this.n % 3) + 1;
    if (c.fill.length) this.out.push(group(fillKind, c.fill, { seed: sd, opacity: fillOpacity }));
    if (c.glaze.length) this.out.push(group('wash', c.glaze, { seed: ((this.n + 1) % 3) + 1, opacity: glazeOpacity }));
    if (c.soft.length) this.out.push(group('soft', c.soft, { seed: softLevel, opacity: softOpacity }));
    if (c.ink.length) this.out.push(group('ink', c.ink, { seed: sd, opacity: inkOpacity }));
    if (c.plain.length) this.out.push(c.plain.join(''));
    this.reset();
    return this;
  }

  svg() {
    this.flush();
    return this.out.join('');
  }

  // --- basic marks -------------------------------------------------------------------------
  fill(pts, color, { amp = 3, opacity = 1, step, tension = 0.6 } = {}) {
    this.cur.fill.push(wash(pts, { fill: color, seed: this.s(), amp, opacity, step, tension }));
    return this;
  }

  glaze(pts, color, opacity = 0.4, { amp = 6, step, tension } = {}) {
    this.cur.glaze.push(wash(pts, { fill: color, seed: this.s(), amp, opacity, step, tension }));
    return this;
  }

  shadow(pts, opacity = 0.45, color = PAL.ink) {
    this.cur.soft.push(wash(pts, { fill: color, seed: this.s(), amp: 6, opacity }));
    return this;
  }

  line(pts, { w = 2.6, color = PAL.ink, amp = 1.8, closed = false, opacity = 0.9, step, tension } = {}) {
    this.cur.ink.push(ink(pts, { w, color, seed: this.s(), amp, closed, opacity, step, tension }));
    return this;
  }

  /** Small opaque fill drawn with the pen (crisp, stays registered with the ink lines). */
  solid(pts, color = PAL.ink, { amp = 1.5, opacity = 1, step, tension = 0.6 } = {}) {
    this.cur.ink.push(wash(pts, { fill: color, seed: this.s(), amp, opacity, step, tension }));
    return this;
  }

  poly(pts, color, { w = 2.8, amp = 2, ink: inkColor = PAL.ink, inkOpacity = 0.9, fillAmp, step, tension = 0.6 } = {}) {
    this.fill(pts, color, { amp: fillAmp ?? amp * 1.6, step, tension });
    this.line(pts, { w, amp, closed: true, color: inkColor, opacity: inkOpacity, step, tension });
    return this;
  }

  /** A hand-skewed rectangle. */
  box(x, y, w, h, color, opts = {}) {
    const k = opts.skew ?? 2.5;
    const pts = [
      [x + this.j(k), y + this.j(k)],
      [x + w + this.j(k), y + this.j(k)],
      [x + w + this.j(k), y + h + this.j(k)],
      [x + this.j(k), y + h + this.j(k)],
    ];
    return this.poly(pts, color, opts);
  }

  ell(cx, cy, rx, ry, color, opts = {}) {
    return this.poly(ellipsePts(cx, cy, rx, ry, opts.n ?? 14, this.r(1)), color, { amp: 1.2, tension: 0.1, ...opts });
  }

  hatch(x, y, w, h, opts = {}) {
    this.cur.ink.push(hatch({ x, y, w, h }, { seed: this.s(), ...opts }));
    return this;
  }

  /** Many short straight-ish strokes as one path (the ink filter roughens them). */
  segs(list, { w = 1.6, color = PAL.ink, opacity = 0.7 } = {}) {
    if (!list.length) return this;
    let d = '';
    for (const [x0, y0, x1, y1] of list) {
      const mx = (x0 + x1) / 2 + this.j(1.6);
      const my = (y0 + y1) / 2 + this.j(1.6);
      d += `M${f(x0)} ${f(y0)}Q${f(mx)} ${f(my)} ${f(x1)} ${f(y1)}`;
    }
    this.cur.ink.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" opacity="${opacity}"/>`);
    return this;
  }

  /** Round marks (rivets, bolts, drips): [[x, y, r], ...]. */
  dots(list, { color = PAL.ink, opacity = 0.9, light } = {}) {
    let s = '';
    for (const [x, y, r] of list) {
      s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * (0.85 + this.r(0.3)))}" ry="${f(r * (0.85 + this.r(0.3)))}" fill="${color}" opacity="${opacity}"/>`;
      if (light) s += `<circle cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.4)}" r="${f(r * 0.38)}" fill="${light}" opacity="0.75"/>`;
    }
    this.cur.ink.push(s);
    return this;
  }

  rivets(x0, y0, x1, y1, n, { r = 2.6, color = PAL.ink, light = mix(PAL.rustLight, PAL.bone, 0.3) } = {}) {
    const list = [];
    for (let i = 0; i < n; i += 1) {
      if (this.r(1) < 0.08) continue; // one has fallen out
      const t = n === 1 ? 0.5 : i / (n - 1);
      list.push([x0 + (x1 - x0) * t + this.j(1.5), y0 + (y1 - y0) * t + this.j(1.5), r * (0.8 + this.r(0.5))]);
    }
    return this.dots(list, { color, light });
  }

  raw(kind, s) {
    this.cur[kind].push(s);
    return this;
  }

  // --- compound marks ------------------------------------------------------------------------
  /** A pipe or bar along a polyline: wash body, two contour lines, a highlight, flange bands. */
  tube(pts, r, color, { bands = 0, w = 2.4, light = mix(color, PAL.bone, 0.35), cap = false, shade = true } = {}) {
    const L = offsetLine(pts, r);
    const R = offsetLine(pts, -r);
    this.fill([...L, ...R.reverse()], color, { amp: 1.5, step: 60 });
    R.reverse();
    this.line(L, { w, amp: 1.3 });
    this.line(R, { w: w * 1.15, amp: 1.3 });
    if (shade) this.line(offsetLine(pts, -r * 0.45), { w: Math.max(1, r * 0.5), color: PAL.ink, opacity: 0.28, amp: 1 });
    this.line(offsetLine(pts, r * 0.45), { w: Math.max(0.9, r * 0.22), color: light, opacity: 0.55, amp: 1 });
    if (cap) {
      this.line([L[0], R[0]], { w });
      this.line([L[L.length - 1], R[R.length - 1]], { w });
    }
    if (bands) {
      const list = [];
      for (let b = 0; b < bands; b += 1) {
        const t = (b + 0.5 + this.j(0.2)) / bands;
        const i = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
        const u = t * (pts.length - 1) - i;
        const lerp = (A, B) => [A[i][0] + (A[i + 1][0] - A[i][0]) * u, A[i][1] + (A[i + 1][1] - A[i][1]) * u];
        const a = lerp(offsetLine(pts, r * 1.35), 0);
        const c = lerp(offsetLine(pts, -r * 1.35), 0);
        list.push([a[0], a[1], c[0], c[1]]);
      }
      this.segs(list, { w: Math.max(2.5, r * 0.55), opacity: 0.85 });
    }
    return this;
  }

  /** Broken brick or stone coursing inside a box: courses and staggered joints, patchily drawn. */
  courses(x, y, w, h, { rowH = 15, bw = 36, density = 0.5, color = PAL.ink, weight = 1.3, opacity = 0.55 } = {}) {
    const list = [];
    const patches = [];
    const np = Math.max(2, Math.round((w * h) / 26000));
    for (let i = 0; i < np; i += 1) patches.push([x + this.r(w), y + this.r(h), 60 + this.r(110)]);
    let row = 0;
    for (let yy = y + rowH; yy < y + h; yy += rowH * (0.9 + this.r(0.2))) {
      row += 1;
      const off = row % 2 ? 0 : bw / 2;
      for (let xx = x - off; xx < x + w; xx += bw * (0.85 + this.r(0.3))) {
        const near = patches.some(([px, py, pr]) => Math.hypot(xx - px, (yy - py) * 1.6) < pr);
        if (this.r(1) > (near ? density + 0.4 : density * 0.35)) continue;
        const xa = Math.max(x, xx);
        const xb = Math.min(x + w, xx + bw * (0.7 + this.r(0.3)));
        if (xb - xa < 6) continue;
        list.push([xa, yy + this.j(1), xb, yy + this.j(1)]);
        if (this.r(1) < 0.7 && xb < x + w - 2) list.push([xb, yy, xb + this.j(1), yy - rowH * (0.75 + this.r(0.2))]);
      }
    }
    return this.segs(list, { w: weight, color, opacity });
  }

  /** A streak of rust or soot running down from (x, y). Translucent. */
  stain(x, y, w, len, color = PAL.rustDark, opacity = 0.45) {
    const k = this.j(w * 0.3);
    return this.glaze(
      [
        [x - w / 2, y],
        [x + w / 2, y],
        [x + w * 0.3 + k, y + len * 0.6],
        [x + k * 1.5, y + len],
        [x - w * 0.3 + k, y + len * 0.55],
      ],
      color,
      opacity,
      { amp: 3 },
    );
  }

  /** A window: frame, dark or dimly lit pane, glazing bars, sill. */
  window(x, y, w, h, { lit = 0, frame = T.iron, bars = 2, sill = true, shutter = false, arch = false } = {}) {
    const pane = lit ? mix(PAL.soot, PAL.amber, lit) : mix(T.night, PAL.tealDark, 0.3);
    const pts = arch ? archPts(x, x + w, y + h, y + w * 0.5, y, 6) : [[x + this.j(2), y + this.j(2)], [x + w + this.j(2), y + this.j(2)], [x + w + this.j(2), y + h + this.j(2)], [x + this.j(2), y + h + this.j(2)]];
    this.poly(pts, pane, { w: 2.6 });
    const list = [];
    for (let i = 1; i <= bars; i += 1) list.push([x + (w * i) / (bars + 1) + this.j(1.5), y + (arch ? w * 0.15 : 2), x + (w * i) / (bars + 1) + this.j(1.5), y + h - 2]);
    list.push([x + 2, y + h * (0.45 + this.j(0.08)), x + w - 2, y + h * (0.45 + this.j(0.08))]);
    this.segs(list, { w: 1.8, opacity: 0.8 });
    if (sill) this.poly([[x - 5, y + h + 1], [x + w + 6, y + h + this.j(2)], [x + w + 4, y + h + 8], [x - 4, y + h + 9]], frame, { w: 2 });
    if (shutter) {
      const sw = w * 0.55;
      this.poly([[x - sw - 3, y + this.j(3)], [x - 3, y + 2], [x - 4, y + h], [x - sw - 1 + this.j(3), y + h + this.j(4)]], mix(T.wood, PAL.soot, 0.35), { w: 2.2 });
      const sl = [];
      for (let yy = y + 8; yy < y + h - 4; yy += 9) sl.push([x - sw + 2, yy + this.j(1), x - 8, yy + this.j(1)]);
      this.segs(sl, { w: 1.2, opacity: 0.6 });
    }
    return this;
  }

  /** Chain of little links along a polyline. */
  chain(pts, { size = 7, color = PAL.ink, w = 2 } = {}) {
    let s = '';
    let acc = 0;
    let k = 0;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
      while (acc < len) {
        const t = acc / len;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;
        const flat = k % 2 === 0;
        s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(size * (flat ? 0.75 : 0.5))}" ry="${f(size * (flat ? 0.42 : 0.2))}" transform="rotate(${f(ang + this.j(8))} ${f(cx)} ${f(cy)})" fill="none" stroke="${color}" stroke-width="${w}"/>`;
        acc += size * 1.05;
        k += 1;
      }
      acc -= len;
    }
    this.cur.ink.push(s);
    return this;
  }

  /** An iron girder between two points with flange lines, rivets and optional lattice. */
  girder(x0, y0, x1, y1, th, color = T.iron, { lattice = false, rivetGap = 26 } = {}) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const nx = (-(y1 - y0) / len) * (th / 2);
    const ny = ((x1 - x0) / len) * (th / 2);
    const pts = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]];
    this.poly(pts, color, { w: 2.8 });
    const in1 = 0.62;
    this.segs(
      [
        [x0 + nx * in1, y0 + ny * in1, x1 + nx * in1, y1 + ny * in1],
        [x0 - nx * in1, y0 - ny * in1, x1 - nx * in1, y1 - ny * in1],
      ],
      { w: 1.4, opacity: 0.6 },
    );
    const n = Math.max(2, Math.round(len / rivetGap));
    this.rivets(x0 + nx * 0.8, y0 + ny * 0.8, x1 + nx * 0.8, y1 + ny * 0.8, n, { r: Math.max(1.6, th * 0.07) });
    if (th > 20) this.rivets(x0 - nx * 0.8, y0 - ny * 0.8, x1 - nx * 0.8, y1 - ny * 0.8, n, { r: Math.max(1.6, th * 0.07) });
    if (lattice) {
      const m = Math.max(2, Math.round(len / (th * 1.4)));
      const list = [];
      for (let i = 0; i < m; i += 1) {
        const a = i / m;
        const b = (i + 1) / m;
        const ax = x0 + (x1 - x0) * a;
        const ay = y0 + (y1 - y0) * a;
        const bx = x0 + (x1 - x0) * b;
        const by = y0 + (y1 - y0) * b;
        list.push([ax + nx * 0.55, ay + ny * 0.55, bx - nx * 0.55, by - ny * 0.55]);
        if (this.r(1) > 0.12) list.push([ax - nx * 0.55, ay - ny * 0.55, bx + nx * 0.55, by + ny * 0.55]);
      }
      this.segs(list, { w: 2, opacity: 0.75 });
    }
    return this;
  }
}

/** Job for a prop: draws `body` on a room-sized canvas and crops to the box. Returns [job, entry]. */
export function propJob(dir, name, body, box, { W = 1920, H = 1080, tone = 0 } = {}) {
  const b = { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.w), h: Math.round(box.h) };
  return {
    job: { svg: doc(W, H, body, { tone }), out: `${dir}/prop-${name}.png`, width: W, height: H, clip: { x: b.x, y: b.y, width: b.w, height: b.h } },
    entry: b,
  };
}
