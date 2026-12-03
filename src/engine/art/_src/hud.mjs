// HUD: inventory bar, stretch handles, thought bubble, pencil glyphs, soot shade.
import { PAL, TONE, Layer, sprite, mix, rng, ell, arc, rect, rr, limb, pol, halo, rawStroke, rawFill, group } from './lib.mjs';

// ---- inventory bar: 1920×124, 8 recessed slots at x = 512 + i·128, y = 58 ----------------------
sprite('bar', 1920, 124, { S: 1, pad: 24, lw: 3, amp: 2, step: 34 }, () => {
  const rand = rng(41);
  const deepL = 436;
  const deepR = 1484;
  // ragged bottom silhouette: shallow wings, deep slotted middle
  const bottom = [];
  for (let x = 1944; x >= -24; x -= 30 + rand() * 22) {
    let y;
    if (x > deepR + 16) y = 92 - Math.min(1, (x - deepR) / 430) * 26 + (rand() - 0.5) * 9;
    else if (x < deepL - 16) y = 92 - Math.min(1, (deepL - x) / 430) * 26 + (rand() - 0.5) * 9;
    else y = 114.5 + (rand() - 0.5) * 4.5;
    if (rand() > 0.82 && (x > deepR + 40 || x < deepL - 40)) y -= 4 + rand() * 4; // a bite out of the edge
    bottom.push([x, y]);
  }
  const plate = [[-24, -24], [1944, -24], ...bottom];
  const P = new Layer({ washSeed: 1 });
  P.fill(plate, PAL.rust, { amp: 1.6, step: 30, tension: 0.6, underFill: mix(PAL.rust, PAL.ink, 0.42) });
  P.ink(bottom, { w: 3.4, amp: 1.6, step: 30 });
  // pigment variety: lighter rust, ochre scabs, soot and a little verdigris
  for (let k = 0; k < 26; k += 1) {
    const x = rand() * 1920;
    const inWing = x < deepL || x > deepR;
    const y = 4 + rand() * (inWing ? 34 : 80);
    const tone = [PAL.rustLight, PAL.rustLight, PAL.ochre, PAL.soot, PAL.copper, PAL.tealDark][Math.floor(rand() * 6)];
    P.glaze(ell(x, y, 40 + rand() * 90, inWing ? 8 + rand() * 8 : 10 + rand() * 20, 9), tone, { opacity: 0.3 + rand() * 0.3, amp: 4 });
  }
  P.glaze(rect(-24, -24, 1968, 30), PAL.ink, { opacity: 0.4, amp: 3 });
  // plate seams
  for (const x of [deepL - 2, deepR + 2, 150, 1770]) {
    const end = x > deepL - 20 && x < deepR + 20 ? 108 : 56;
    P.ink([[x, -10], [x + (rand() - 0.5) * 4, end * 0.55], [x + (rand() - 0.5) * 4, end]], { w: 2.4, amp: 1.2 });
    P.pen([[x + 4, -10], [x + 4, end - 5]], { color: PAL.rustLight, w: 1.4, opacity: 0.4, amp: 1.2 });
  }
  for (let k = 0; k < 16; k += 1) {
    const x = rand() * 1900;
    P.hatch(x, 6 + rand() * 14, 60 + rand() * 60, 22 + rand() * 14, { angle: -70 + rand() * 30, gap: 6, opacity: 0.32, weight: 1.2 });
  }

  // recessed slots
  const R = new Layer({ washSeed: 2 });
  const well = mix(PAL.soot, PAL.sepiaDeep, 0.22);
  for (let i = 0; i < 8; i += 1) {
    const cx = 512 + i * 128;
    const [x, y, w, h] = [cx - 54, 8, 108, 100];
    R.shape(rr(x, y, w, h, 7), well, { amp: 1.3, step: 26, w: 3.2, underFill: mix(PAL.soot, PAL.ink, 0.5) });
    R.glaze(rr(x + 16, y + 20, w - 30, h - 34, 14), mix(PAL.sepiaDeep, PAL.sepia, 0.35), { opacity: 0.4, amp: 3 });
    R.glaze(rect(x + 2, y + 2, w - 4, 15), PAL.ink, { opacity: 0.55, amp: 2 }); // cast shadow of the upper lip
    R.glaze(rect(x + 2, y + 2, 13, h - 4), PAL.ink, { opacity: 0.45, amp: 2 });
    R.pen([[x + 6, y + h - 4.5], [x + w - 5, y + h - 4.5], [x + w - 4.5, y + 8]], { color: PAL.ochre, w: 1.7, opacity: 0.55, amp: 1, tension: 0.8 });
    R.hatch(x + 6, y + 6, 46, 38, { angle: -45, gap: 6, opacity: 0.4, weight: 1.2, seed: 500 + i * 13 });
    R.hatch(x + 60, y + 66, 42, 28, { angle: -45, gap: 7, opacity: 0.2, weight: 1.1, color: PAL.sepia, seed: 700 + i * 17 });
  }

  // rivets, hooks and hanging brackets
  const D = new Layer({ washSeed: 3 });
  for (let i = 0; i <= 8; i += 1) {
    const x = 448 + i * 128;
    D.rivet(x + (rand() - 0.5) * 2, 22, 4.6, PAL.rustLight);
    D.rivet(x + (rand() - 0.5) * 2, 94, 4.6, PAL.rustLight);
  }
  for (let x = 40; x < 1920; x += 86 + rand() * 10) {
    if (x > deepL - 30 && x < deepR + 30) continue;
    D.rivet(x, 16 + (rand() - 0.5) * 3, 4.2, PAL.rustLight);
    if (rand() > 0.35) D.rivet(x + 20, 42 + (rand() - 0.5) * 4, 3.6, PAL.rustLight);
  }
  // small hooks under the slots
  for (const x of [576, 832, 1088, 1344]) {
    D.stroke([[x - 6, 111], [x - 6.5, 117.5], [x, 120.5], [x + 6, 117.5], [x + 5.5, 114.5]], TONE.iron, 2.8, { amp: 0.6, step: 8, tension: 0.2, edgeW: 1.5 });
  }
  // long hanging hooks on the wings
  for (const [x, top, len] of [[236, 74, 30], [356, 84, 22], [1560, 84, 24], [1690, 72, 34]]) {
    D.shape(rr(x - 9, top - 14, 18, 16, 3), TONE.iron, { amp: 0.8, step: 10, w: 2.2 });
    D.rivet(x, top - 6, 3, PAL.rustLight);
    D.stroke([[x, top], [x + 1, top + len * 0.55], [x - 1, top + len * 0.8], [x + 5, top + len], [x + 12, top + len - 3], [x + 12.5, top + len - 10]], TONE.iron, 3.2, { amp: 0.6, step: 9, tension: 0.15, edgeW: 1.6 });
  }
  return [P.render(), R.render(), D.render()];
});

// ---- stretch / squash handles ------------------------------------------------------------------
function handle(name, pts, rivetAt, shadow, hatchBox) {
  sprite(name, 64, 64, { S: 3, lw: 2.4, amp: 0.6, step: 10 }, () => {
    const L = new Layer({ washSeed: name.endsWith('up') ? 1 : 2 });
    L.shape(pts, PAL.brass, { tension: 0.5, w: 2.6 });
    const [cx, cy] = [32, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    const inner = pts.map(([x, y]) => [cx + (x - cx) * 0.74, cy + (y - cy) * 0.76]);
    L.glaze(inner, TONE.brassLight, { opacity: 0.55, tension: 0.5 });
    L.pen(inner, { closed: true, w: 0.9, opacity: 0.55, tension: 0.5, amp: 0.4 });
    L.glaze(shadow, PAL.ink, { opacity: 0.24, amp: 0.3 });
    L.hatch(...hatchBox, { angle: -50, gap: 2.6, opacity: 0.45 });
    L.rivet(rivetAt[0], rivetAt[1], 3.4, PAL.copper);
    L.pen([[rivetAt[0] - 1.8, rivetAt[1] + 1.6], [rivetAt[0] + 1.8, rivetAt[1] - 1.6]], { w: 0.9, amp: 0.1 });
    return L.render();
  });
}
// tall and stretched, pointing up
handle('handle-up', [[32, 5.5], [53, 31], [42.5, 32], [42, 58], [22, 58], [21.5, 32], [11, 31]], [32, 45], [[33, 11], [49, 30], [41, 31.5], [40.5, 56], [33, 56]], [33, 31, 8, 24]);
// squat and squashed, pointing down
handle('handle-down', [[32, 57.5], [6, 32.5], [20, 31.5], [19.5, 13], [44.5, 13], [44, 31.5], [58, 32.5]], [32, 24], [[33, 15], [43, 15], [42.5, 32], [53, 33.5], [33, 53]], [33, 15, 10, 18]);

// ---- pencil thought bubble: 320×240, content ~220×130 centred at (165, 100) --------------------
sprite('bubble', 320, 240, { S: 2, lw: 2.2, amp: 0.9, step: 14 }, () => {
  const rand = rng(7);
  const [cx, cy, a, b] = [165, 100, 141, 85];
  const se = (th) => {
    const [c, s] = [Math.cos(th), Math.sin(th)];
    return [cx + a * Math.sign(c) * Math.abs(c) ** (2 / 3), cy + b * Math.sign(s) * Math.abs(s) ** (2 / 3)];
  };
  const N = 13;
  const cloud = [];
  for (let i = 0; i < N; i += 1) {
    const t0 = ((i + (rand() - 0.5) * 0.25) / N) * Math.PI * 2;
    const t1 = ((i + 1) / N) * Math.PI * 2;
    for (const u of [0, 0.25, 0.5, 0.75]) {
      const [x, y] = se(t0 + (t1 - t0) * u);
      const bulge = 8 * Math.sin(Math.PI * u) ** 0.8;
      const d = Math.hypot(x - cx, y - cy);
      cloud.push([x + ((x - cx) / d) * bulge, y + ((y - cy) / d) * bulge]);
    }
  }
  const dots = [[61, 203, 11], [41, 219, 7.4], [27, 230, 4.4]];
  const P = new Layer({ washSeed: 2 });
  const paperUnder = mix(PAL.paper, PAL.sepia, 0.32);
  P.fill(cloud, PAL.paper, { tension: 0.25, underFill: paperUnder, amp: 0.5 });
  for (const [x, y, r] of dots) P.fill(ell(x, y, r, r * 0.92, 10), PAL.paper, { underFill: paperUnder, amp: 0.4 });
  P.glaze(ell(150, 90, 95, 52, 12), '#f3e6c8', { opacity: 0.6, amp: 2 });
  P.glaze([[250, 150], [300, 110], [296, 150], [262, 182], [200, 186]], PAL.sepiaDeep, { opacity: 0.16, amp: 2 });

  // graphite, drawn twice the way a pencil goes over a line
  const pencil = (seed) => {
    const G = new Layer({ line: 'pencil', inkSeed: seed });
    G.outline(cloud, { color: TONE.graphite, w: 2.3, tension: 0.25, amp: 0.7 });
    for (const [x, y, r] of dots) G.outline(ell(x, y, r, r * 0.92, 10), { color: TONE.graphite, w: 2, amp: 0.5 });
    G.hatch(258, 150, 38, 30, { angle: -48, gap: 4, color: TONE.graphite, opacity: 0.5, weight: 1 });
    G.hatch(36, 150, 26, 22, { angle: -48, gap: 4.5, color: TONE.graphite, opacity: 0.35, weight: 1 });
    return G.render();
  };
  return [P.render(), pencil(1), pencil(2)];
});

// ---- pencil glyphs: graphite on transparent, 96×96 ---------------------------------------------
const GLYPH = { S: 3, lw: 2.5, amp: 0.55, step: 9 };
const gp = TONE.graphite;
/** Draw the same sketch twice with different grain and wobble: a re-traced pencil line. */
function glyph(name, draw) {
  sprite(name, 96, 96, GLYPH, () =>
    [1, 2].map((seed) => {
      const G = new Layer({ line: 'pencil', inkSeed: seed });
      const line = (pts, o = {}) => G.ink(pts, { color: gp, w: 2.5, ...o });
      const thin = (pts, o = {}) => G.pen(pts, { color: gp, w: 1.5, opacity: 1, ...o });
      draw({ G, line, thin, pass: seed });
      return G.render();
    }),
  );
}

/** The little robot, standing on (x, ground), with its head `neck` px above its kettle. */
function tinyTock({ G, line, thin }, x, ground, neck, squash = 1) {
  const bodyH = 20 * squash;
  const top = ground - 12 - bodyH;
  // carriage and wheels
  line([[x - 17, ground - 14], [x - 14, ground - 7], [x + 14, ground - 7], [x + 17, ground - 14]], { tension: 0.5 });
  line(ell(x - 9, ground - 4, 4, 4, 8), { closed: true, w: 2 });
  line(ell(x + 9, ground - 4, 4, 4, 8), { closed: true, w: 2 });
  // kettle
  line(ell(x, top + bodyH / 2, 12 + (1 - squash) * 8, bodyH / 2, 12), { closed: true });
  thin([[x + 11, top + bodyH * 0.45], [x + 17, top + bodyH * 0.2]], { w: 2 });
  // neck
  if (neck > 3) {
    line([[x - 2.6, top], [x - 2.6, top - neck]], { w: 2 });
    line([[x + 2.6, top], [x + 2.6, top - neck]], { w: 2 });
    for (let y = top - 6; y > top - neck + 2; y -= 7) thin([[x - 4, y], [x + 4, y]], { w: 1.3 });
  }
  // head and lantern eye
  const hy = top - neck - 15;
  line(rr(x - 13, hy, 27, 15, 5), { closed: true, tension: 0.4 });
  line(ell(x + 6, hy + 7.4, 3.6, 3.6, 8), { closed: true, w: 1.8 });
  G.dab(ell(x + 6.8, hy + 7.4, 1.5, 1.5, 6), gp, { amp: 0.05 });
  thin([[x - 7, hy], [x - 7, hy - 4]], { w: 2 });
  return hy;
}
function arrow({ line }, x, y0, y1) {
  const dir = Math.sign(y1 - y0);
  line([[x, y0], [x + 0.6, (y0 + y1) / 2], [x, y1]], { w: 3.4 });
  line([[x - 10, y1 - dir * 13], [x, y1], [x + 10, y1 - dir * 13]], { w: 3.4, tension: 0.9 });
}

glyph('glyph-gauge-slack', (g) => {
  const { G, line, thin } = g;
  const [cx, cy] = [48, 44];
  line(ell(cx, cy, 33, 33, 18), { closed: true, w: 2.8 });
  thin(ell(cx, cy, 27.5, 27.5, 16), { closed: true, w: 1.1 });
  for (let k = 0; k < 7; k += 1) {
    const a = -120 + k * 40;
    thin([pol(cx, cy, 20, a), pol(cx, cy, 26, a)], { w: k % 3 === 0 ? 2.2 : 1.6, amp: 0.15 });
  }
  // the needle droops below the low end of the scale
  line([[cx, cy], pol(cx, cy, 13, -146), pol(cx, cy, 24.5, -160)], { w: 3, tension: 0.2 });
  G.dab(ell(cx, cy, 3.6, 3.6, 8), gp, { amp: 0.1 });
  // stem and flange
  line([[cx - 6, cy + 33], [cx - 6, 88]], { w: 2.2 });
  line([[cx + 6, cy + 33], [cx + 6, 88]], { w: 2.2 });
  line([[cx - 13, 89], [cx + 13, 89]], { w: 2.8 });
  G.hatch(cx + 6, cy + 2, 22, 22, { angle: -50, gap: 4, color: gp, opacity: 0.55, weight: 1 });
});

glyph('glyph-wheel-outline', (g) => {
  const { thin, pass } = g;
  const [cx, cy] = [48, 48];
  let n = 0;
  // fixed seeds: identical paths in both pencil passes, so the dashes stay dashes
  const o = (extra = {}) => ({ w: 2.3, dash: [4.4, 4], amp: 0.35, cap: 'round', seed: 9100 + (n += 1), ...extra });
  thin(ell(cx, cy, 38, 38, 20), o({ closed: true }));
  thin(ell(cx, cy, 29.5, 29.5, 18), o({ closed: true }));
  thin(ell(cx, cy, 9.5, 9.5, 10), o({ closed: true, dash: [3.4, 3] }));
  for (let k = 0; k < 5; k += 1) {
    const a = k * 72 + 14;
    thin([pol(cx, cy, 11.5, a - 13), pol(cx, cy, 28, a - 5)], o({ amp: 0.15 }));
    thin([pol(cx, cy, 11.5, a + 13), pol(cx, cy, 28, a + 5)], o({ amp: 0.15 }));
  }
  if (pass === 1) thin(rect(cx - 3.6, cy - 3.6, 7.2, 7.2), { closed: true, w: 1.6, amp: 0.2 });
});

glyph('glyph-stretch-up', (g) => {
  tinyTock(g, 31, 90, 30);
  arrow(g, 74, 82, 14);
});

glyph('glyph-crouch-down', (g) => {
  const { thin } = g;
  tinyTock(g, 31, 90, 0, 0.72);
  arrow(g, 74, 14, 82);
  // squash marks either side of the kettle
  thin([[10, 60], [6, 64], [10, 68]], { w: 1.6 });
  thin([[55, 60], [59.5, 64], [55, 68]], { w: 1.6 });
});

glyph('glyph-balance', (g) => {
  const { G, line, thin } = g;
  // foot, post, level beam
  line([[32, 88], [38, 80], [58, 80], [64, 88], [32, 88]], { tension: 0.7, w: 2.6 });
  line([[48, 80], [48.4, 50], [48, 25]], { w: 3 });
  line([[15.5, 26.5], [48, 25], [80.5, 26.5]], { w: 3, tension: 0.4 });
  line(ell(48, 24, 4.2, 4.2, 8), { closed: true, w: 2 });
  G.dab(ell(48, 24, 1.6, 1.6, 6), gp, { amp: 0.05 });
  thin([[44, 16], [48, 12], [52, 16]], { w: 1.8 });
  for (const x of [17.5, 78.5]) {
    thin([[x, 27], [x - 9, 56]], { w: 1.5, amp: 0.2 });
    thin([[x, 27], [x + 9, 56]], { w: 1.5, amp: 0.2 });
    line([[x - 12, 56], [x + 12, 56]], { w: 2.4 });
    line(arc(x, 56, 11.5, 9.5, 90, 270, 8), { w: 2.6, tension: 0.2 });
    G.hatch(x - 2, 57, 12, 7, { angle: -50, gap: 3, color: gp, opacity: 0.6, weight: 1 });
  }
});

// ---- shade: blotchy soot wash stretched over the room behind a close-up ------------------------
sprite('shade', 960, 540, { S: 1, pad: 40, lw: 3, amp: 3, step: 60 }, () => {
  const rand = rng(99);
  const soot = mix(PAL.soot, PAL.tealDark, 0.18);
  const all = rect(-40, -40, 1040, 620);
  const base = group('haze', rawFill(all, soot, { amp: 0 }), { opacity: 0.46, seed: 1 });
  const L = new Layer({ washSeed: 2 });
  L.glaze(all, PAL.ink, { opacity: 0.42, amp: 0 });
  const B = new Layer({ washSeed: 3 });
  for (let k = 0; k < 16; k += 1) {
    const edge = k < 10;
    const x = edge ? (rand() < 0.5 ? rand() * 140 : 960 - rand() * 140) : 160 + rand() * 640;
    const y = edge && rand() < 0.4 ? (rand() < 0.5 ? rand() * 80 : 540 - rand() * 80) : rand() * 540;
    B.glaze(ell(x, y, 90 + rand() * 150, 60 + rand() * 110, 10), PAL.ink, { opacity: edge ? 0.3 : 0.17, amp: 8 });
  }
  const frame = halo(rawStroke(rect(-10, -10, 980, 560), PAL.ink, 150, { closed: true, amp: 12, step: 120 }), 46, 0.4);
  return [base, L.render(), B.render(), frame];
});
