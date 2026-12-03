// Close-up panel 2: the contact board and its cloth-wrapped jumper bars (dead and live).
import { PAL, TONE, Layer, sprite, mix, rng, ell, arc, rect, rr, move, limb, lamp, halo, rawStroke } from './lib.mjs';

const CELL = 170;
const ORIGIN = 110;
const centre = (i) => ORIGIN + CELL / 2 + i * CELL;

sprite('board-panel', 900, 900, { S: 1, pad: 16, lw: 3.2, amp: 2, step: 34 }, () => {
  const rand = rng(23);
  // ---- brass frame and slate ----
  const F = new Layer({ washSeed: 1 });
  F.shape(rr(10, 10, 880, 880, 26, 4), PAL.brass, { amp: 2.2, w: 4.4, underFill: mix(PAL.brass, PAL.ink, 0.38) });
  for (let k = 0; k < 22; k += 1) {
    const side = Math.floor(rand() * 4);
    const t = 150 + rand() * 600;
    const [x, y] = [[t, 52], [t, 848], [52, t], [848, t]][side];
    const tone = [PAL.ochre, PAL.amberPale, PAL.rust, PAL.soot, PAL.tealDark, PAL.copper][Math.floor(rand() * 6)];
    F.glaze(side < 2 ? ell(x, y, 50 + rand() * 60, 10 + rand() * 10, 8) : ell(x, y, 10 + rand() * 10, 50 + rand() * 60, 8), tone, { opacity: 0.2 + rand() * 0.25, amp: 3 });
  }
  F.pen(rr(22, 22, 856, 856, 20, 4), { closed: true, color: PAL.amberPale, w: 2, opacity: 0.4, amp: 1.5, tension: 0.6 });
  for (const [x, y, w, h] of [[30, 800, 300, 60], [560, 30, 300, 50], [820, 600, 50, 240], [30, 100, 50, 200]]) {
    F.hatch(x, y, w, h, { angle: -50, gap: 7, opacity: 0.3, weight: 1.2 });
  }

  const B = new Layer({ washSeed: 2 });
  const slate = TONE.slate;
  B.shape(rr(94, 94, 712, 712, 8), slate, { amp: 1.6, w: 4, underFill: mix(slate, PAL.ink, 0.45) });
  for (let k = 0; k < 20; k += 1) {
    const tone = [TONE.slateLight, TONE.slateLight, PAL.smog, PAL.ink, PAL.tealDark, PAL.bone][Math.floor(rand() * 6)];
    B.glaze(ell(150 + rand() * 600, 150 + rand() * 600, 50 + rand() * 110, 30 + rand() * 70, 9), tone, { opacity: tone === PAL.bone ? 0.07 : 0.14 + rand() * 0.16, amp: 5 });
  }
  // shadow cast by the frame onto the slate
  B.glaze(rect(96, 96, 708, 18), PAL.ink, { opacity: 0.5, amp: 2 });
  B.glaze(rect(96, 96, 18, 708), PAL.ink, { opacity: 0.42, amp: 2 });
  B.pen([[100, 801], [801, 801], [801, 100]], { color: PAL.amberPale, w: 2, opacity: 0.35, amp: 1.2, tension: 0.85 });
  // scribed cell boundaries
  for (let k = 0; k <= 4; k += 1) {
    const v = ORIGIN + k * CELL;
    const o = { color: PAL.bone, w: 1.4, opacity: k % 4 === 0 ? 0.3 : 0.38, amp: 1.3, step: 60 };
    B.pen([[v, ORIGIN - 4], [v, ORIGIN + 4 * CELL + 4]], o);
    B.pen([[ORIGIN - 4, v], [ORIGIN + 4 * CELL + 4, v]], o);
    B.pen([[v + 2, ORIGIN], [v + 2, ORIGIN + 4 * CELL]], { color: PAL.ink, w: 1.2, opacity: 0.4, amp: 1.3, step: 60 });
    B.pen([[ORIGIN, v + 2], [ORIGIN + 4 * CELL, v + 2]], { color: PAL.ink, w: 1.2, opacity: 0.4, amp: 1.3, step: 60 });
  }
  for (let k = 0; k < 9; k += 1) {
    B.hatch(130 + rand() * 560, 130 + rand() * 560, 70 + rand() * 60, 50 + rand() * 40, { angle: -70 + rand() * 50, gap: 8, color: PAL.bone, opacity: 0.12, weight: 1 });
  }

  // ---- porcelain posts at the cell centres ----
  const P = new Layer({ washSeed: 3 });
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const [x, y] = [centre(c), centre(r)];
      P.glaze(ell(x + 4, y + 6, 16, 15, 10), PAL.ink, { opacity: 0.55, amp: 1 });
      P.shape(ell(x, y, 13.5, 13.5, 14), TONE.porcelain, { amp: 0.7, step: 10, w: 2.4, underFill: mix(PAL.bone, PAL.smog, 0.25) });
      P.dab(arc(x, y, 10.6, 10.6, -80, -10, 5).concat(arc(x, y, 7.6, 7.6, -10, -80, 5)), '#ffffff', { opacity: 0.8, amp: 0.2 });
      P.dab(ell(x, y, 5, 5, 8), TONE.brassDark, { amp: 0.3 });
      P.pen(ell(x, y, 5, 5, 8), { closed: true, w: 1.1, amp: 0.3 });
      P.pen([[x - 3, y + 2.2], [x + 3, y - 2.2]], { w: 1.2, amp: 0.2 });
    }
  }

  // ---- terminals: source on the west frame at row 1, lamp on the east frame at row 2 ----
  const T = new Layer({ washSeed: 1 });
  const cable = (pts) => {
    T.stroke(pts, TONE.clothDark, 25, { cap: 'butt', amp: 1.2, tension: 0.25, edgeW: 2.4, washW: 0.6 });
    T.pen(move(pts, -3, -5), { color: PAL.sepia, w: 2, opacity: 0.35, amp: 1.2, tension: 0.25 });
  };
  const lug = (x0, x1, y, nutX) => {
    T.shape(rr(Math.min(x0, x1), y - 32, Math.abs(x1 - x0), 64, 13), mix(PAL.brass, PAL.amberPale, 0.25), { amp: 1, step: 20, w: 3.4 });
    T.glaze(rect(Math.min(x0, x1) + 6, y + 9, Math.abs(x1 - x0) - 12, 19), PAL.ink, { opacity: 0.25, amp: 1 });
    T.shape(ell(nutX, y, 22.5, 22.5, 6, 30), TONE.steel, { amp: 0.7, step: 30, w: 2.8, tension: 0.75 });
    T.shape(ell(nutX, y, 10, 10, 10), TONE.brassDark, { amp: 0.4, step: 10, w: 2 });
    T.pen([[nutX - 5, y + 3], [nutX + 5, y - 3]], { w: 1.4, amp: 0.2 });
  };
  const [wy, ey] = [centre(1), centre(2)];
  // west: cable in from the left edge
  cable([[-16, wy - 22], [10, wy - 14], [30, wy - 2], [50, wy]]);
  T.shape(rr(34, wy - 15, 20, 30, 4), TONE.brassDark, { amp: 0.8, step: 12, w: 2.6 });
  lug(44, 116, wy, 76);
  T.rivet(104, wy, 4.2, PAL.copper);
  // east: cable out to the right edge
  cable([[850, ey], [872, ey + 3], [894, ey + 14], [916, ey + 24]]);
  T.shape(rr(846, ey - 15, 20, 30, 4), TONE.brassDark, { amp: 0.8, step: 12, w: 2.6 });
  lug(784, 856, ey, 824);
  T.rivet(796, ey, 4.2, PAL.copper);
  // cable wraps
  for (const [x, y, a] of [[4, wy - 16, 0.5], [18, wy - 9, 0.5], [880, ey + 6, 0.45], [898, ey + 16, 0.55]]) {
    T.pen([[x - 4 + a * 6, y - 11], [x + 4 - a * 6, y + 11]], { w: 1.2, opacity: 0.6, amp: 0.5 });
  }

  // ---- lamp pictogram on an enamel plaque beside the east terminal ----
  const [px, py] = [846, 446];
  T.shape(ell(px, py, 27, 32, 16), TONE.porcelain, { amp: 0.8, step: 14, w: 2.6, underFill: mix(PAL.paper, PAL.sepia, 0.4) });
  T.rivet(px, py - 26.5, 2.4);
  T.rivet(px, py + 26.5, 2.4);
  T.ink([[px - 4.5, py + 6], [px - 6, py + 2], [px - 10.5, py - 4], [px - 8, py - 12.5], [px, py - 15.5], [px + 8, py - 12.5], [px + 10.5, py - 4], [px + 6, py + 2], [px + 4.5, py + 6]], { w: 2, amp: 0.4, step: 9, tension: 0.2 });
  T.ink([[px - 5, py + 7], [px + 5, py + 7], [px + 4.4, py + 14], [px - 4.4, py + 14], [px - 5, py + 7]], { w: 1.8, amp: 0.3, step: 9, tension: 0.8 });
  T.pen([[px - 4.6, py + 10.5], [px + 4.6, py + 10.5]], { w: 1.1, amp: 0.2 });
  for (const a of [-70, -35, 0, 35, 70]) {
    const s = Math.sin((a * Math.PI) / 180);
    const c = Math.cos((a * Math.PI) / 180);
    T.pen([[px + s * 18.5, py - 5 - c * 18.5], [px + s * 23.5, py - 5 - c * 23.5]], { w: 1.5, amp: 0.2 });
  }
  T.pen([[px - 6, py + 31], [px - 12, py + 46], [px - 14, ey - 32]], { w: 1.8, opacity: 0.8, amp: 0.8, tension: 0.2 });

  // frame rivets, skipping the terminals and plaque
  const R = new Layer({ washSeed: 2 });
  for (let v = 120; v <= 780; v += 110) {
    R.rivet(v, 52, 6);
    R.rivet(v, 848, 6);
    if (Math.abs(v - wy) > 60) R.rivet(52, v, 6);
    if (Math.abs(v - ey) > 60 && Math.abs(v - py) > 50) R.rivet(848, v, 6);
  }
  for (const [x, y] of [[40, 40], [860, 40], [40, 860], [860, 860]]) R.rivet(x, y, 8, PAL.copper);
  return [F.render(), B.render(), P.render(), T.render(), R.render()];
});

// ---- jumper bars: 170×170, rotation zero, hub at (85, 85) ----------------------------------------
const DIR = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

function bar(name, legs, lit, seed) {
  sprite(name, 170, 170, { S: 3, pad: 10, lw: 2.2, amp: 0.5, step: 12, seed }, () => {
    const c = 85;
    const at = ([dx, dy], along, across = 0) => [c + dx * along - dy * across, c + dy * along + dx * across];
    const cloth = lit ? mix(PAL.amber, PAL.ochre, 0.2) : TONE.cloth;
    const under = lit ? mix(PAL.amber, PAL.rust, 0.4) : mix(TONE.cloth, PAL.ink, 0.35);
    const thread = lit ? mix(PAL.rust, PAL.ink, 0.2) : PAL.ink;
    const out = [];

    if (lit) {
      // soft halo behind, running off the cell edge so neighbouring live bars join up
      const glowLines = legs.map((k) => rawStroke([at(DIR[k], 0), at(DIR[k], 96)], PAL.amber, 44, { amp: 0 })).join('');
      out.push(halo(glowLines, 8, 0.5));
    }

    const C = new Layer({ washSeed: 2 });
    for (const k of legs) {
      const d = DIR[k];
      C.shape([at(d, 6, -12), at(d, 70, -12), at(d, 70, 12), at(d, 6, 12)], cloth, { underFill: under, amp: 0.55 });
      if (lit) {
        C.glaze([at(d, 10, -6), at(d, 68, -6), at(d, 68, 6), at(d, 10, 6)], PAL.amberPale, { opacity: 0.9, amp: 0.4 });
        C.glaze([at(d, 12, -2.5), at(d, 66, -2.5), at(d, 66, 2.5), at(d, 12, 2.5)], '#fff1c4', { opacity: 0.8, amp: 0.4 });
      } else {
        C.glaze([at(d, 10, -8), at(d, 68, -8), at(d, 68, -2), at(d, 10, -2)], PAL.sepia, { opacity: 0.4, amp: 0.4 });
        C.glaze([at(d, 10, 4), at(d, 68, 4), at(d, 68, 11), at(d, 10, 11)], PAL.ink, { opacity: 0.25, amp: 0.4 });
      }
      // spiral cloth wrap and a few frayed threads
      for (let t = 21; t < 66; t += 5.6) {
        C.pen([at(d, t - 2.6, -11.6), at(d, t + 2.6, 11.6)], { color: thread, w: 0.9, opacity: lit ? 0.55 : 0.6, amp: 0.25 });
      }
      C.pen([at(d, 33, -12), at(d, 36, -15.5), at(d, 39.5, -15)], { color: thread, w: 0.7, opacity: 0.7 });
      C.pen([at(d, 52, 12), at(d, 54, 15.5)], { color: thread, w: 0.7, opacity: 0.7 });
    }
    out.push(C.render());
    if (lit) {
      const core = legs.map((k) => rawStroke([at(DIR[k], 14), at(DIR[k], 64)], '#fff1c4', 9, { amp: 0.3, cap: 'round' })).join('');
      out.push(halo(core, 3.2, 0.6));
    }

    // brass ferrules at the cell edges and the clamp hub over the porcelain post
    const M = new Layer({ washSeed: 1 });
    for (const k of legs) {
      const d = DIR[k];
      M.shape([at(d, 66, -14.5), at(d, 97, -14.5), at(d, 97, 14.5), at(d, 66, 14.5)], PAL.brass, { amp: 0.35 });
      M.glaze([at(d, 68, -9), at(d, 96, -9), at(d, 96, -3), at(d, 68, -3)], PAL.amberPale, { opacity: 0.6, amp: 0.3 });
      M.glaze([at(d, 68, 6), at(d, 96, 6), at(d, 96, 13.5), at(d, 68, 13.5)], PAL.ink, { opacity: 0.25, amp: 0.3 });
      M.ink([at(d, 71, -14), at(d, 71.4, 14)], { w: 1.1, amp: 0.2 });
      M.ink([at(d, 79.5, -14), at(d, 79.9, 14)], { w: 1.1, amp: 0.2 });
    }
    M.shape(ell(c, c, 18, 18, 16), mix(PAL.brass, PAL.amberPale, 0.2), { amp: 0.4, w: 2.4 });
    M.pen(ell(c, c, 12.6, 12.6, 12), { closed: true, w: 1, opacity: 0.65, amp: 0.25 });
    M.dab(arc(c, c, 16, 16, -75, -15, 5).concat(arc(c, c, 13.6, 13.6, -15, -75, 5)), PAL.amberPale, { opacity: 0.7, amp: 0.1 });
    M.shape(ell(c, c, 6.4, 6.4, 10), TONE.brassDark, { amp: 0.2, w: 1.6 });
    M.pen([[c - 4, c + 3], [c + 4, c - 3]], { w: 1.3, amp: 0.1 });
    M.hatch(c + 2, c + 3, 14, 12, { angle: -48, gap: 2.4, opacity: 0.35 });
    out.push(M.render());
    if (lit) out.push(lamp(c, c, 34, { color: PAL.amber, opacity: 0.3 }));
    return out;
  });
}

[
  ['straight', ['N', 'S']],
  ['elbow', ['N', 'E']],
  ['tee', ['N', 'E', 'W']],
].forEach(([kind, legs], k) => {
  bar(`bar-${kind}`, legs, false, 50000 + k * 1000);
  bar(`bar-${kind}-lit`, legs, true, 50000 + k * 1000);
});
