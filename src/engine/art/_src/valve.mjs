// Close-up panel 1: the valve manifold. Plate, handwheel, gauge face, target wedge, needle.
import { PAL, TONE, Layer, sprite, mix, rng, ell, arc, rect, rr, rot, move, sector, limb, pol, halo, rawStroke } from './lib.mjs';

const GAUGES = [300, 600, 900];
const GY = 250;
const WY = 610;
// which wheel feeds which gauge is painted on the plate in three pipe tones
const PIPE = [PAL.copper, mix(PAL.sepia, PAL.bone, 0.4), mix(PAL.teal, PAL.bone, 0.12)];

sprite('valve-panel', 1200, 820, { S: 1, lw: 3.2, amp: 2, step: 34 }, () => {
  const rand = rng(17);
  const bronze = mix(PAL.brass, PAL.soot, 0.56);

  // ---- the plate ----
  const P = new Layer({ washSeed: 1 });
  const outline = rr(13, 13, 1174, 794, 30, 4);
  P.shape(outline, bronze, { amp: 2.4, w: 4.4, underFill: mix(bronze, PAL.ink, 0.38) });
  for (let k = 0; k < 34; k += 1) {
    const tone = [PAL.brass, PAL.brass, PAL.ochre, PAL.rust, PAL.soot, PAL.tealDark, PAL.sepiaDeep][Math.floor(rand() * 7)];
    P.glaze(ell(190 + rand() * 820, 112 + rand() * 596, 50 + rand() * 90, 24 + rand() * 56, 9), tone, { opacity: 0.16 + rand() * 0.22, amp: 5 });
  }
  // raised brass frame
  P.stroke(rr(36, 36, 1128, 748, 20, 4), PAL.brass, 30, { closed: true, amp: 1.6, edgeW: 2.2, washW: 0.7, tension: 0.6 });
  P.pen(rr(27, 27, 1146, 766, 24, 4), { closed: true, color: PAL.amberPale, w: 2, opacity: 0.35, amp: 1.5, tension: 0.6 });
  // lower seam with its own rivet row
  P.ink([[54, 752], [400, 748], [800, 751], [1146, 748]], { w: 2.6, amp: 1.4 });
  P.pen([[54, 756.5], [400, 752.5], [800, 755.5], [1146, 752.5]], { color: PAL.brass, w: 1.6, opacity: 0.45, amp: 1.4 });
  for (let k = 0; k < 14; k += 1) {
    P.hatch(70 + rand() * 920, 70 + rand() * 600, 70 + rand() * 70, 40 + rand() * 40, { angle: -65 + rand() * 40, gap: 7, opacity: 0.28, weight: 1.2 });
  }
  // scuffed circles where the wheels turn
  for (const x of GAUGES) P.glaze(ell(x, WY, 106, 106, 16), PAL.ink, { opacity: 0.3, amp: 3 });

  // ---- pipes ----
  const riser = (x) => [[x, WY - 48], [x + 1, 500], [x, GY + 136]];
  const branchLeft = (x, gx, y) => [[x, y], [gx + 20, y], [gx + 6, y - 4], [gx, y - 18], [gx, GY + 124]];
  const lanes = [
    { k: 1, pts: riser(600) },
    { k: 1, pts: branchLeft(600, 340, 436) },
    { k: 2, pts: riser(900) },
    { k: 2, pts: branchLeft(900, 640, 436) },
  ];
  const over = [
    { k: 0, pts: riser(300) },
    { k: 0, pts: [[300, 478], [920, 478], [934, 474], [940, 460], [940, GY + 124]] },
  ];
  const PW = 18;
  const paint = (L, { k, pts }) => {
    L.stroke(pts, PIPE[k], PW, { cap: 'butt', amp: 1, step: 44, tension: 0.4, edgeW: 2.3, washW: 0.64 });
    L.pen(move(pts, -4, -4), { color: mix(PIPE[k], '#fff2d0', 0.6), w: 2.2, opacity: 0.5, amp: 1, step: 44, tension: 0.4 });
  };
  const coupling = (L, k, x, y, vertical) => {
    const [w, h] = vertical ? [PW + 8, 11] : [11, PW + 8];
    L.shape(rr(x - w / 2, y - h / 2, w, h, 2.5), mix(PIPE[k], PAL.ink, 0.22), { amp: 0.7, step: 12, w: 2.2 });
  };
  const shadow = (list) => halo(list.map(({ pts }) => rawStroke(move(pts, 6, 8), PAL.ink, PW + 4, { amp: 1, step: 44, tension: 0.4 })).join(''), 4, 0.42);

  const A = new Layer({ washSeed: 2 });
  lanes.forEach((l) => paint(A, l));
  for (const [k, x] of [[1, 600], [2, 900]]) {
    A.shape(rr(x - 16, 436 - 16, 32, 32, 6), mix(PIPE[k], PAL.ink, 0.2), { amp: 0.8, step: 14, w: 2.4 });
    A.rivet(x, 436, 4, PIPE[k]);
    coupling(A, k, x, 532, true);
    coupling(A, k, x - 110, 436, false);
    coupling(A, k, x - 200, 436, false);
    coupling(A, k, x - 260, 404, true);
  }
  const B = new Layer({ washSeed: 3 });
  over.forEach((l) => paint(B, l));
  B.shape(rr(300 - 16, 478 - 16, 32, 32, 6), mix(PIPE[0], PAL.ink, 0.2), { amp: 0.8, step: 14, w: 2.4 });
  B.rivet(300, 478, 4, PIPE[0]);
  coupling(B, 0, 300, 532, true);
  coupling(B, 0, 300, 420, true);
  // saddle clamps either side of each crossing make the over-pass read
  for (const x of [566, 634, 866, 940 - 1]) {
    if (x > 930) coupling(B, 0, 940, 410, true);
    else coupling(B, 0, x, 478, false);
  }
  for (const x of [400, 480, 760]) coupling(B, 0, x, 478, false);

  // ---- gauge seats and valve bosses ----
  const G = new Layer({ washSeed: 1 });
  for (const x of GAUGES) {
    G.shape(ell(x, GY, 144, 144, 30), PAL.brass, { amp: 1.2, step: 30, w: 3.6 });
    G.glaze(sector(x, GY, 130, 143, -80, -10, 8), PAL.amberPale, { opacity: 0.4, amp: 1 });
    G.glaze(sector(x, GY, 130, 143, 80, 190, 10), PAL.ink, { opacity: 0.3, amp: 1 });
    G.shape(ell(x, GY, 129, 129, 28), mix(PAL.soot, PAL.tealDark, 0.35), { amp: 1, step: 30, w: 3, underFill: PAL.ink });
    for (let a = 30; a < 360; a += 60) G.rivet(...pol(x, GY, 136.5, a), 4.4);
    G.hatch(x + 30, GY + 96, 100, 44, { angle: -40, gap: 6, opacity: 0.3, weight: 1.2 });
    // boss, packing nut and stem end
    G.shape(ell(x, WY, 57, 57, 20), mix(PAL.brass, PAL.ochre, 0.4), { amp: 1.1, step: 26, w: 3.4 });
    G.pen(ell(x, WY, 46, 46, 18), { closed: true, w: 1.6, opacity: 0.7, amp: 1 });
    G.glaze(sector(x, WY, 30, 55, 70, 200, 8), PAL.ink, { opacity: 0.3, amp: 1 });
    for (let a = 45; a < 360; a += 90) G.rivet(...pol(x, WY, 50, a), 3.6);
    G.shape(ell(x, WY, 27, 27, 6, 30), TONE.iron, { amp: 0.8, step: 30, w: 2.8, tension: 0.75 });
    G.shape(ell(x, WY, 12, 12, 10), mix(PAL.soot, PAL.smog, 0.3), { amp: 0.5, step: 12, w: 2.2 });
  }
  // frame rivets
  const R = new Layer({ washSeed: 2 });
  for (let x = 84; x <= 1116; x += 86) {
    R.rivet(x, 36, 6.2);
    R.rivet(x, 784, 6.2);
  }
  for (let y = 122; y <= 700; y += 82.5) {
    R.rivet(36, y, 6.2);
    R.rivet(1164, y, 6.2);
  }
  for (const [x, y] of [[38, 38], [1162, 38], [38, 782], [1162, 782]]) R.rivet(x, y, 7.5, PAL.copper);
  for (let x = 110; x <= 1090; x += 140) R.rivet(x, 766, 4, mix(PAL.brass, PAL.soot, 0.3));
  return [P.render(), shadow(lanes), A.render(), shadow(over), B.render(), G.render(), R.render()];
});

// ---- handwheel: centred at (110, 110); one amber spoke shows the rotation -----------------------
sprite('valve-wheel', 220, 220, { S: 2, lw: 2.8, amp: 0.8, step: 16 }, () => {
  const [cx, cy] = [110, 110];
  const iron = mix(PAL.rust, PAL.soot, 0.4);
  const S = new Layer({ washSeed: 2 });
  for (let k = 1; k < 5; k += 1) {
    const [x0, y0] = pol(cx, cy, 18, k * 72);
    const [x1, y1] = pol(cx, cy, 88, k * 72);
    S.shape(limb(x0, y0, x1, y1, 15, 11), iron, { amp: 0.5, w: 2.4 });
    S.pen([pol(cx, cy, 30, k * 72 - 6), pol(cx, cy, 80, k * 72 - 3)], { color: PAL.rustLight, w: 1.6, opacity: 0.5 });
  }
  const R = new Layer({ washSeed: 1 });
  R.stroke(ell(cx, cy, 91, 91, 30), iron, 17, { closed: true, tension: 0.2, amp: 0.7, edgeW: 2.2, washW: 0.7 });
  R.glaze(sector(cx, cy, 84, 98, -75, -20, 8), PAL.rustLight, { opacity: 0.6 });
  R.glaze(sector(cx, cy, 84, 98, 110, 165, 8), PAL.rustLight, { opacity: 0.45 });
  R.glaze(sector(cx, cy, 84, 98, 200, 250, 8), PAL.ochre, { opacity: 0.3 });
  R.pen(arc(cx, cy, 95.5, 95.5, -70, 10, 10), { color: PAL.amberPale, w: 1.6, opacity: 0.45 });
  for (let a = 12; a < 360; a += 24) R.pen([pol(cx, cy, 83.5, a), pol(cx, cy, 98.5, a + 1.5)], { w: 0.9, opacity: 0.35, amp: 0.2 });
  R.hatch(128, 150, 50, 44, { angle: -48, gap: 4.2, opacity: 0.35 });

  // the marked spoke, over the rim so it reads from hub to edge
  const M = new Layer({ washSeed: 3 });
  const [mx0, my0] = pol(cx, cy, 18, 0);
  const [mx1, my1] = pol(cx, cy, 97, 0);
  M.shape(limb(mx0, my0, mx1, my1, 16, 13), PAL.amber, { amp: 0.4, w: 2.4, underFill: mix(PAL.amber, PAL.rust, 0.45) });
  M.glaze(limb(cx - 2.5, cy - 30, cx - 2.5, cy - 92, 4, 3.5), PAL.amberPale, { opacity: 0.8, amp: 0.3 });
  M.pen([[cx - 6, cy - 60], [cx + 6, cy - 59]], { w: 0.9, opacity: 0.5 });
  M.pen([[cx - 6, cy - 82.5], [cx + 6, cy - 82]], { w: 0.9, opacity: 0.5 });
  for (let k = 1; k < 5; k += 1) M.rivet(...pol(cx, cy, 91, k * 72), 3.2, PAL.rustLight);

  const H = new Layer({ washSeed: 1 });
  H.shape(ell(cx, cy, 25, 25, 18), mix(iron, PAL.ochre, 0.35), { amp: 0.5, w: 2.8 });
  H.pen(ell(cx, cy, 19.5, 19.5, 14), { closed: true, w: 1, opacity: 0.6, amp: 0.3 });
  const nut = rot(rect(cx - 10.5, cy - 10.5, 21, 21), cx, cy, 45);
  H.shape(nut, PAL.brass, { amp: 0.35, w: 2.2 });
  H.rivet(cx, cy, 4, PAL.copper);
  H.dab(arc(cx, cy, 23, 23, -70, -15, 5).concat(arc(cx, cy, 20.5, 20.5, -15, -70, 5)), PAL.amberPale, { opacity: 0.55, amp: 0.1 });
  return [S.render(), R.render(), M.render(), H.render()];
});

// ---- gauge face: centred (128, 128); ticks only, -120°..+120° clockwise from up, 7 majors ------
sprite('gauge-face', 256, 256, { S: 2, lw: 2.6, amp: 0.7, step: 16 }, () => {
  const [cx, cy] = [128, 128];
  const enamel = mix(PAL.paper, '#ffffff', 0.28);
  const F = new Layer({ washSeed: 2 });
  F.shape(ell(cx, cy, 121, 121, 34), PAL.brass, { amp: 0.6, w: 3 });
  F.glaze(sector(cx, cy, 107, 120, -85, -15, 10), PAL.amberPale, { opacity: 0.55 });
  F.glaze(sector(cx, cy, 107, 120, 75, 200, 12), PAL.ink, { opacity: 0.3 });
  F.shape(ell(cx, cy, 105, 105, 32), enamel, { amp: 0.5, w: 2.6, underFill: mix(PAL.paper, PAL.sepia, 0.45) });
  // age: tea stains toward the bottom, a hairline crack, fly specks
  F.glaze(sector(cx, cy, 40, 103, 130, 235, 10), PAL.sepia, { opacity: 0.45 });
  F.glaze(ell(cx - 30, cy - 20, 40, 34, 10), '#fffaf0', { opacity: 0.55 });
  F.glaze(ell(cx + 52, cy + 30, 22, 30, 9), PAL.sepia, { opacity: 0.25 });
  F.glaze(sector(cx, cy, 96, 104, -180, 180, 30), PAL.sepiaDeep, { opacity: 0.3, amp: 0.4 });
  for (let a = 20; a < 360; a += 45) F.rivet(...pol(cx, cy, 113.2, a), 2.4);
  F.hatch(150, 196, 50, 30, { angle: -42, gap: 4, opacity: 0.3 });

  const T = new Layer({ washSeed: 1 });
  T.pen(arc(cx, cy, 101, 101, -123, 123, 30), { w: 1.3, opacity: 0.8, amp: 0.25, tension: 0.2 });
  for (let k = 0; k <= 24; k += 1) {
    const a = -120 + k * 10;
    if (k % 4 === 0) {
      const [x0, y0] = pol(cx, cy, 82, a);
      const [x1, y1] = pol(cx, cy, 101, a);
      T.dab(limb(x0, y0, x1, y1, 3.6, 5), PAL.ink, { amp: 0.25, opacity: 0.95 });
    } else {
      T.pen([pol(cx, cy, k % 2 === 0 ? 89 : 93, a), pol(cx, cy, 100.5, a)], { w: k % 2 === 0 ? 1.7 : 1.1, amp: 0.15 });
    }
  }
  T.pen([[cx - 44, cy + 30], [cx - 30, cy + 46], [cx - 33, cy + 58], [cx - 22, cy + 70]], { w: 0.7, opacity: 0.5, tension: 0.1 });
  for (const [x, y] of [[cx - 22, cy + 62], [cx + 22, cy + 62]]) {
    T.rivet(x, y, 3.2, PAL.brass);
    T.pen([[x - 1.8, y + 1.2], [x + 1.8, y - 1.2]], { w: 0.8, amp: 0.05 });
  }
  T.dab(sector(cx, cy, 62, 70, -62, -34, 6), '#ffffff', { opacity: 0.4, amp: 0.2 });
  return [F.render(), T.render()];
});

// ---- target wedge: amber, straight up, about ±17°, radius 62..104; the engine rotates it -------
sprite('gauge-wedge', 256, 256, { S: 2, lw: 2, amp: 0.7, step: 12 }, () => {
  const [cx, cy] = [128, 128];
  const W = new Layer({ washSeed: 3 });
  const U = new Layer({ washSeed: 1 });
  U.fill(sector(cx, cy, 63, 103, -16.5, 16.5, 8), mix(PAL.amber, PAL.rustLight, 0.3), { under: false, opacity: 0.6, amp: 0.6 });
  W.fill(sector(cx, cy, 62, 104, -17, 17, 8), PAL.amber, { under: false, opacity: 0.95, amp: 0.6 });
  W.glaze(sector(cx, cy, 72, 96, -9, 5, 6), PAL.amberPale, { opacity: 0.35 });
  // dry-brush edges
  W.pen([pol(cx, cy, 63, -17), pol(cx, cy, 103, -17)], { color: PAL.rust, w: 1.4, opacity: 0.7 });
  W.pen([pol(cx, cy, 63, 17), pol(cx, cy, 103, 17)], { color: PAL.rust, w: 1.4, opacity: 0.7 });
  W.pen(arc(cx, cy, 104, 104, -16, 16, 6), { color: PAL.rust, w: 1, opacity: 0.35 });
  W.hatch(cx - 14, cy - 100, 30, 34, { angle: -62, gap: 4, color: PAL.rust, opacity: 0.28, weight: 0.8 });
  return [U.render(), W.render()];
});

// ---- needle: 24×120, points straight up, pivot at (12, 104) --------------------------------------
sprite('gauge-needle', 24, 120, { S: 4, lw: 1.1, amp: 0.2, step: 14 }, () => {
  const [cx, cy] = [12, 104];
  const N = new Layer({ washSeed: 2 });
  const dark = mix(PAL.soot, PAL.ink, 0.4);
  N.shape([[cx, 5], [cx + 1.5, 40], [cx + 2.7, 96], [cx + 2.2, 114], [cx - 2.2, 114], [cx - 2.7, 96], [cx - 1.5, 40]], dark, { w: 1, underFill: PAL.ink, tension: 0.7 });
  N.pen([[cx - 0.7, 16], [cx - 1.3, 92]], { color: PAL.smog, w: 0.7, opacity: 0.8, amp: 0.1 });
  N.dab(limb(cx, 6, cx, 20, 0.8, 2.2), mix(PAL.rust, PAL.rustLight, 0.5), { amp: 0.05, opacity: 0.9 });
  N.shape(ell(cx, cy, 7, 7, 14), TONE.ironDark, { w: 1.1, amp: 0.15 });
  N.rivet(cx, cy, 3.1, PAL.brass);
  return N.render();
});
