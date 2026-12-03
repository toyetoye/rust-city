// Inventory item icons, 96×96, object centred, readable at half size.
import { PAL, TONE, Layer, sprite, mix, ell, arc, rect, rr, rot, move, scalePts, sector, limb, pol, lamp } from './lib.mjs';

const ICON = { S: 3, lw: 2.3, amp: 0.6, step: 10 };

// ---- coil of copper wire ---------------------------------------------------------------------
sprite('item-wire', 96, 96, ICON, () => {
  const L = new Layer({ washSeed: 2 });
  // loose tail first, so the coil sits on it
  L.stroke([[70, 58], [80, 63], [86, 72], [83, 81], [76, 84]], PAL.copper, 3.4, { tension: 0.1, amp: 0.4, edgeW: 1.5 });
  const loops = [[47.5, 56, 31, 19.5], [46.5, 52.5, 31.5, 20], [48, 49, 31, 19.5], [47, 45.5, 31.5, 20], [47.5, 42, 30.5, 19]];
  loops.forEach(([cx, cy, rx, ry], k) => {
    L.stroke(ell(cx, cy, rx, ry, 18, k * 37), k % 2 ? TONE.copperLight : PAL.copper, 4.6, { closed: true, tension: 0.15, amp: 0.5, edgeW: 1.35, washW: 0.7 });
  });
  // the other end pokes up and curls
  L.stroke([[22, 36], [15, 27], [16, 17], [23, 13]], PAL.copper, 3.2, { tension: 0.1, amp: 0.4, edgeW: 1.5 });
  const T = new Layer({ washSeed: 1 });
  // tie wraps, glints and shadow
  for (const [x, y, a] of [[17.5, 49, 8], [77.5, 48, -8]]) {
    T.stroke(rot([[x - 4, y - 9.5], [x + 3, y + 9.5]], x, y, a), PAL.brass, 1.7, { amp: 0.2, edgeW: 1.1 });
    T.stroke(rot([[x - 0.5, y - 10], [x + 6.5, y + 9]], x, y, a), PAL.brass, 1.7, { amp: 0.2, edgeW: 1.1 });
  }
  T.pen(arc(47.5, 42, 30.5, 19, -75, -15, 6), { color: PAL.amberPale, w: 1.3, opacity: 0.85 });
  T.pen(arc(48, 49, 31, 19.5, 100, 150, 5), { color: PAL.amberPale, w: 1, opacity: 0.5 });
  T.hatch(52, 55, 26, 18, { angle: -50, gap: 2.6, opacity: 0.45 });
  T.glaze(ell(47, 47, 21, 10.5, 12), PAL.ink, { opacity: 0.25 });
  return [L.render(), T.render()];
});

// ---- horseshoe magnet -------------------------------------------------------------------------
/** Paint a horseshoe magnet centred on (cx, cy), scaled k, rotated deg (poles down at 0). */
function magnet(L, cx, cy, k, deg) {
  const place = (pts) => rot(move(scalePts(pts, 48, 46.5, k), cx - 48, cy - 46.5), cx, cy, deg);
  const U = [...arc(48, 40, 27, 27, -90, 90, 10), [75, 80], [60, 80], ...arc(48, 40, 12, 12, 90, -90, 8), [36, 80], [21, 80]];
  L.shape(place(U), TONE.redBrown, { tension: 0.35, amp: 0.5 * k + 0.2, w: 2.3 * (0.6 + 0.4 * k) });
  for (const x of [21, 60]) {
    L.shape(place(rect(x, 64, 15, 16)), TONE.steel, { amp: 0.3, w: 1.9 * (0.6 + 0.4 * k), underMix: 0.2 });
    L.dab(place(rect(x + 2.5, 67, 3.4, 10.5)), TONE.steelLight, { opacity: 0.85, amp: 0.15 });
  }
  L.glaze(place(sector(48, 40, 20.5, 25, -80, -5, 6)), PAL.amberPale, { opacity: 0.5 });
  L.glaze(place(sector(48, 40, 13, 19, 20, 90, 6)), PAL.ink, { opacity: 0.3 });
  // chipped paint and wear
  L.dab(place(ell(52, 15.5, 3.4, 1.8, 7)), TONE.steel, { opacity: 0.8, amp: 0.2 });
  L.dab(place(ell(28, 52, 1.8, 3.2, 7)), TONE.steel, { opacity: 0.7, amp: 0.2 });
  const [hx, hy] = place([[69, 50]])[0];
  L.hatch(hx - 6 * k, hy - 12 * k, 12 * k, 24 * k, { angle: -50 + deg, gap: 2.6, opacity: 0.4 });
}

sprite('item-magnet', 96, 96, ICON, () => {
  const L = new Layer({ washSeed: 1 });
  magnet(L, 48, 48, 1.02, -16);
  return L.render();
});

// ---- magnet on a line: the magnet tied to a dangling length of the copper wire ------------------
sprite('item-magline', 96, 96, ICON, () => {
  const W = new Layer({ washSeed: 2 });
  // finger loop at the top, wire dangling in a lazy wave
  W.stroke(ell(40, 13.5, 8.5, 6.4, 12), PAL.copper, 2.8, { closed: true, tension: 0.15, amp: 0.3, edgeW: 1.3 });
  W.stroke([[45, 18.5], [50, 16.5], [53, 12.5]], PAL.copper, 2.4, { amp: 0.2, edgeW: 1.2 });
  W.stroke([[43, 19.5], [53, 26], [55, 33], [44, 37.5], [42, 43.5], [50, 48]], PAL.copper, 2.8, { tension: 0.05, amp: 0.3, edgeW: 1.3 });
  const M = new Layer({ washSeed: 1 });
  magnet(M, 50, 66.5, 0.6, 7);
  const K = new Layer({ washSeed: 3 });
  // the knot: two turns round the arch and a short twisted end
  K.stroke([[45.5, 44], [52.5, 53.5]], TONE.copperLight, 2.6, { amp: 0.15, edgeW: 1.2 });
  K.stroke([[49.5, 43], [56.5, 52.5]], PAL.copper, 2.6, { amp: 0.15, edgeW: 1.2 });
  K.stroke([[56, 45], [61, 41], [60.5, 36.5]], PAL.copper, 2.2, { amp: 0.2, edgeW: 1.1 });
  K.pen(arc(40, 13.5, 8.5, 6.4, -80, -10, 4), { color: PAL.amberPale, w: 0.9, opacity: 0.8 });
  return [W.render(), M.render(), K.render()];
});

// ---- iron valve handwheel: spokes and a square hub hole ----------------------------------------
sprite('item-handwheel', 96, 96, ICON, () => {
  const [cx, cy] = [48, 48];
  const iron = mix(PAL.rust, PAL.smog, 0.45);
  const S = new Layer({ washSeed: 2 });
  for (let k = 0; k < 5; k += 1) {
    const a = k * 72 + 14;
    const [x0, y0] = pol(cx, cy, 8, a);
    const [x1, y1] = pol(cx, cy, 31, a);
    S.shape(limb(x0, y0, x1, y1, 6.6, 5), iron, { amp: 0.3, w: 1.8 });
  }
  const R = new Layer({ washSeed: 1 });
  R.stroke(ell(cx, cy, 33.5, 33.5, 22), iron, 8.6, { closed: true, tension: 0.2, amp: 0.45, edgeW: 1.6, washW: 0.72 });
  R.glaze(sector(cx, cy, 30, 37, -70, -15, 6), PAL.amberPale, { opacity: 0.4 });
  R.glaze(sector(cx, cy, 30, 37, 95, 170, 6), PAL.rustLight, { opacity: 0.7 });
  R.glaze(sector(cx, cy, 30, 37, 215, 262, 6), PAL.rustLight, { opacity: 0.55 });
  for (let a = 5; a < 360; a += 30) R.pen([pol(cx, cy, 30.4, a), pol(cx, cy, 36.6, a + 2)], { w: 0.7, opacity: 0.45, amp: 0.1 });
  R.hatch(54, 62, 22, 18, { angle: -48, gap: 2.4, opacity: 0.4 });
  const H = new Layer({ washSeed: 3 });
  H.shape(ell(cx, cy, 11.4, 11.4, 14), mix(iron, PAL.ochre, 0.3), { amp: 0.3, w: 2 });
  const hole = rot(rect(cx - 4.9, cy - 4.9, 9.8, 9.8), cx, cy, 14);
  H.dab(hole, PAL.ink, { amp: 0.15 });
  H.pen(hole, { closed: true, w: 1.1, amp: 0.15 });
  H.pen([hole[3], move([hole[3]], 1.6, -1.6)[0], move([hole[2]], -1, -1.6)[0]], { color: PAL.smog, w: 0.8, opacity: 0.7 });
  H.dab(arc(cx, cy, 9.4, 9.4, -70, -10, 4).concat(arc(cx, cy, 8, 8, -10, -70, 4)), PAL.amberPale, { opacity: 0.6, amp: 0.1 });
  return [S.render(), R.render(), H.render()];
});

// ---- small oil can with a long thin spout ------------------------------------------------------
sprite('item-oilcan', 96, 96, ICON, () => {
  const B = new Layer({ washSeed: 2 });
  // thumb lever
  B.stroke([[25, 57], [13, 55], [8.5, 63], [10, 74], [19, 79]], TONE.brassDark, 3.8, { tension: 0.15, amp: 0.35, edgeW: 1.5 });
  // spout with a bent tip and a hanging drop
  B.shape([[43.1, 46.3], [80.8, 18.7], [87.2, 19], [86.8, 16], [79.4, 15.6], [39.9, 41.7]], TONE.brassLight, { amp: 0.25, w: 1.8, tension: 0.5 });
  B.dab([[87.4, 21], [89.6, 26], [87.6, 28.6], [85.4, 26]], mix(PAL.rust, PAL.ink, 0.55), { amp: 0.15, tension: 0.2 });
  B.dab(ell(86.9, 25.6, 0.6, 0.9, 5), PAL.amberPale, { opacity: 0.8, amp: 0.03 });

  const C = new Layer({ washSeed: 1 });
  const can = [[34, 49.5], [46.5, 49.5], [58, 57], [64.5, 69], [63.5, 80], [56, 84.5], [26, 84.5], [18.5, 80], [17.5, 69], [23.5, 57]];
  C.shape(can, PAL.ochre, { tension: 0.3 });
  C.glaze([[24, 59], [34, 52], [37, 66], [22, 72]], PAL.amberPale, { opacity: 0.5 });
  C.glaze([[48, 60], [63, 68], [62, 82], [44, 84]], PAL.ink, { opacity: 0.28 });
  // verdigris band, rivets, cap
  const band = [[17.6, 70], [41, 72.4], [64.4, 70], [64, 76.5], [41, 79], [18, 76.5]];
  C.shape(band, TONE.verdigris, { amp: 0.3, w: 1.5, tension: 0.3 });
  for (const x of [24, 35.5, 47, 58]) C.rivet(x, 74.4 + (Math.abs(x - 41) < 10 ? 1 : 0), 1.2, TONE.verdigris);
  C.shape(rr(34, 42, 13, 9, 1.8), TONE.brassDark, { amp: 0.25, w: 1.8 });
  C.ink([[35, 46.4], [46, 46.4]], { w: 0.9, amp: 0.15 });
  C.hatch(46, 60, 16, 10, { angle: -52, gap: 2.4, opacity: 0.4 });
  C.pen([[28, 62], [31, 66], [29.5, 69]], { w: 0.7, opacity: 0.55 });
  return [B.render(), C.render()];
});

// ---- glass tungsten bulb with a brass screw base -----------------------------------------------
sprite('item-bulb', 96, 96, ICON, () => {
  const tilt = (pts) => rot(pts, 48, 50, -22);
  const glass = [[48, 9], [60, 12], [69, 21], [72, 33], [68, 45], [60, 55], [57, 64], [39, 64], [36, 55], [28, 45], [24, 33], [27, 21], [36, 12]];
  const [gx, gy] = tilt([[48, 36]])[0];
  const G = new Layer({ washSeed: 2 });
  G.fill(tilt(glass), mix(PAL.paper, PAL.amberPale, 0.5), { under: false, opacity: 0.62, tension: 0.25 });
  G.glaze(tilt(ell(48, 34, 15, 16, 12)), PAL.amberPale, { opacity: 0.55 });
  G.outline(tilt(glass), { tension: 0.25, w: 2.1 });
  // glass stem, support wires and the tungsten coil
  G.pen(tilt([[44, 64], [45, 52], [48, 49], [51, 52], [52, 64]]), { w: 1, opacity: 0.7, tension: 0.2 });
  G.pen(tilt([[46, 51], [40, 36]]), { w: 0.9 });
  G.pen(tilt([[50, 51], [56, 36]]), { w: 0.9 });
  G.pen(tilt([[40, 36], [42.5, 32], [45, 36.5], [47.5, 32], [50, 36.5], [52.5, 32], [56, 36]]), { color: mix(PAL.rust, PAL.ink, 0.3), w: 1.3, tension: 0.2, amp: 0.2 });
  G.dab(tilt(sector(48, 33, 17, 21, -62, -18, 6)), '#fff8e6', { opacity: 0.8, amp: 0.15 });
  G.dab(tilt(ell(62, 38, 1.6, 4, 7)), '#fff8e6', { opacity: 0.45, amp: 0.1 });
  const glowS = lamp(gx, gy, 20, { color: PAL.amber, opacity: 0.32 });

  const B = new Layer({ washSeed: 1 });
  B.shape(tilt([[42, 81], [54, 81], [51.5, 87.5], [44.5, 87.5]]), mix(PAL.soot, PAL.smog, 0.4), { amp: 0.25, w: 1.7 });
  B.shape(tilt(rr(38, 62.5, 20, 19.5, 2.5)), PAL.brass, { amp: 0.3, w: 2 });
  for (const y of [67.5, 72, 76.5]) {
    B.ink(tilt([[37.6, y + 1.2], [48, y + 2.6], [58.4, y - 0.6]]), { w: 1.1, amp: 0.15, tension: 0.2 });
  }
  B.glaze(tilt(rect(40.5, 64, 4.6, 16)), PAL.amberPale, { opacity: 0.6, amp: 0.2 });
  B.glaze(tilt(rect(51, 64, 6, 17)), PAL.ink, { opacity: 0.3, amp: 0.2 });
  return [glowS, G.render(), B.render()];
});
