// Placeholder Tock (separate parts, facing right) and Flit the moth.
import { PAL, TONE, Layer, sprite, mix, ell, arc, rect, rr, rot, limb, lamp } from './lib.mjs';

const lipY = (t, y0, dip) => y0 + dip * Math.sin(Math.PI * t);
const curve = (x0, x1, y0, dip, n = 8) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, lipY(i / n, y0, dip)]);

function wheel(L, cx, cy, r) {
  L.shape(ell(cx, cy, r, r, 14), TONE.ironDark, { amp: 0.35, w: 1.9 });
  L.dab(ell(cx, cy, r - 3.4, r - 3.4, 12), mix(PAL.smog, PAL.rust, 0.45), { amp: 0.2 });
  L.pen(ell(cx, cy, r - 3.4, r - 3.4, 12), { closed: true, w: 0.9, amp: 0.2 });
  for (let k = 0; k < 6; k += 1) {
    const a = (k * Math.PI) / 3 + 0.3;
    L.pen([[cx + Math.cos(a) * 2, cy + Math.sin(a) * 2], [cx + Math.cos(a) * (r - 3.6), cy + Math.sin(a) * (r - 3.6)]], { w: 1, amp: 0.15 });
  }
  L.rivet(cx, cy, 2.6, PAL.brass);
}

// ---- base: wheeled carriage, open socket on top, bottom edge = ground --------------------------
sprite('tock-base', 120, 56, { S: 3, lw: 2.1, amp: 0.6, step: 10 }, () => {
  const back = new Layer({ washSeed: 2 });
  // tail pipe at the back (left) and buffer at the front (right)
  back.stroke([[17, 31], [8, 31], [6.5, 29], [6.5, 23]], TONE.copperDark, 4.2, { amp: 0.3, edgeW: 1.5 });
  back.stroke([[103, 30], [113, 30]], TONE.iron, 3.2, { amp: 0.2, edgeW: 1.5 });
  back.shape(ell(114.2, 30, 2.6, 6.2, 10), PAL.brass, { amp: 0.25, w: 1.6 });
  // axle beam
  back.shape(rr(23, 36, 74, 17.5, 3), TONE.ironDark, { amp: 0.5, w: 1.8 });
  back.hatch(42, 42, 36, 10, { angle: -50, gap: 2.6, opacity: 0.4, color: PAL.smog });

  const tub = new Layer({ washSeed: 1 });
  const lip = curve(10, 110, 5, 5.5, 10);
  const lower = curve(11, 109, 12.5, 5.5, 10);
  tub.shape([...lip, [109.5, 15], [104, 34], [98, 40.5], [22, 40.5], [16, 34], [10.5, 15]], PAL.copper, { tension: 0.4 });
  tub.shape([...lip, ...[...lower].reverse()], PAL.brass, { amp: 0.45, w: 1.7 });
  tub.glaze([[12, 22], [58, 26], [60, 40], [20, 40]], PAL.ink, { opacity: 0.3 });
  tub.glaze([[64, 21], [100, 17], [100, 25], [66, 28]], PAL.amberPale, { opacity: 0.35 });
  for (const t of [0.06, 0.19, 0.33, 0.5, 0.67, 0.81, 0.94]) tub.rivet(10.5 + 99 * t, lipY(t, 8.8, 5.5), 1.5);
  // riveted verdigris patch, dents and soot
  tub.dab(rr(70, 26, 17, 10, 1.5), TONE.verdigris, { opacity: 0.92, amp: 0.4 });
  tub.pen(rr(70, 26, 17, 10, 1.5), { closed: true, w: 1.1, amp: 0.4 });
  for (const [x, y] of [[72.3, 28.2], [84.6, 28.2], [72.3, 33.8], [84.6, 33.8]]) tub.rivet(x, y, 0.95, TONE.verdigris);
  tub.hatch(16, 25, 40, 14, { angle: -52, gap: 2.6, opacity: 0.5 });
  tub.hatch(92, 24, 12, 12, { angle: -52, gap: 2.4, opacity: 0.35 });
  tub.pen([[40, 22], [47, 29], [45, 35]], { w: 0.8, opacity: 0.6 });

  const wheels = new Layer({ washSeed: 3 });
  wheel(wheels, 31, 43.4, 10.4);
  wheel(wheels, 89, 43.4, 10.4);
  wheels.shape(ell(60, 46, 5.6, 5.6, 10), TONE.ironDark, { amp: 0.25, w: 1.6 });
  wheels.rivet(60, 46, 1.8, PAL.brass);
  return [back.render(), tub.render(), wheels.render()];
});

// ---- body: riveted kettle torso with chest hatch; lower piston slides into the base -----------
sprite('tock-body', 110, 92, { S: 3, lw: 2.2, amp: 0.65, step: 10 }, () => {
  const back = new Layer({ washSeed: 2 });
  // carrying handle at the back
  back.stroke([[27, 19], [14, 20], [8, 31], [10, 44], [22, 52]], TONE.brassDark, 4.4, { amp: 0.4, tension: 0.2, edgeW: 1.5 });
  // piston that sinks into the carriage
  back.shape(rr(30, 64, 50, 23.6, 3), TONE.copperDark, { amp: 0.5 });
  back.glaze(rect(34, 68, 10, 18), PAL.amberPale, { opacity: 0.22 });
  for (const y of [73, 80.5]) back.ink(curve(30.5, 79.5, y, 1.6, 4), { w: 1.2, amp: 0.3 });
  back.hatch(60, 68, 19, 18, { angle: -60, gap: 2.6, opacity: 0.45 });
  // spout (nose) at the front
  back.shape(limb(83, 37, 100.5, 23.5, 13, 6.5), PAL.copper, { amp: 0.4 });
  back.shape(rot(ell(101, 23, 2.5, 4.8, 10), 101, 23, 52), PAL.brass, { amp: 0.2, w: 1.5 });

  const pot = new Layer({ washSeed: 1 });
  const belly = [[43, 10], [67, 10], [79, 15.5], [87.5, 27], [91, 43], [88, 57], [82, 66], [74, 70], [36, 70], [28, 66], [22, 57], [19, 43], [22.5, 27], [31, 15.5]];
  pot.shape(belly, PAL.copper, { tension: 0.25 });
  pot.glaze([[26, 20], [44, 13], [46, 36], [24, 42]], PAL.amberPale, { opacity: 0.4 });
  pot.glaze([[62, 48], [90, 40], [86, 62], [70, 69], [50, 69]], PAL.ink, { opacity: 0.3 });
  pot.glaze([[30, 46], [44, 50], [40, 62], [30, 60]], TONE.verdigris, { opacity: 0.45 });
  // neck collar
  pot.shape(rr(41, 4.6, 28, 7.6, 2.2), PAL.brass, { amp: 0.35, w: 1.8 });
  pot.ink([[42.5, 8], [67.5, 8]], { w: 0.9, amp: 0.2 });
  // belt band with rivets
  const bandTop = curve(19.6, 90.4, 53.5, 2.4, 8);
  const bandBot = curve(21.2, 88.8, 59.5, 2.6, 8);
  pot.shape([...bandTop, ...[...bandBot].reverse()], PAL.brass, { amp: 0.35, w: 1.6 });
  for (let k = 0; k < 8; k += 1) {
    const t = 0.06 + (k * 0.88) / 7;
    pot.rivet(20.5 + 69 * t, lipY(t, 56.4, 2.5), 1.35);
  }
  // top seam rivets
  for (const [x, y] of [[33, 17.5], [39.5, 14.2], [70.5, 14.2], [77, 17.5], [83.5, 25]]) pot.rivet(x, y, 1.2, PAL.copper);
  pot.hatch(64, 60, 20, 9, { angle: -55, gap: 2.4, opacity: 0.5 });
  pot.hatch(70, 18, 16, 14, { angle: -55, gap: 3, opacity: 0.3 });

  // chest hatch
  const door = new Layer({ washSeed: 3 });
  door.shape(rr(46, 21, 27, 27, 4.5), TONE.brassLight, { amp: 0.4, w: 2 });
  door.pen(rr(49, 24, 21, 21, 3), { closed: true, w: 0.8, opacity: 0.7, amp: 0.3 });
  door.glaze(rect(58, 34, 13, 12), PAL.ink, { opacity: 0.22 });
  for (const y of [26.5, 42.5]) {
    door.dab(rr(43.6, y - 2.6, 5, 5.2, 1.2), TONE.brassDark, { amp: 0.15 });
    door.pen(rr(43.6, y - 2.6, 5, 5.2, 1.2), { closed: true, w: 0.9, amp: 0.15 });
  }
  door.rivet(67.5, 34.5, 2.3, PAL.amber);
  for (const [x, y] of [[50.5, 25.5], [68.5, 25.5], [50.5, 43.5], [68.5, 43.5]]) door.rivet(x, y, 0.9, PAL.brass);
  door.hatch(50, 36, 12, 9, { angle: -50, gap: 2.2, opacity: 0.35 });
  return [back.render(), pot.render(), door.render()];
});


// ---- neck: telescoping tube; the engine stretches it vertically, so only horizontal bands -----
sprite('tock-neck', 40, 100, { S: 3, lw: 2, amp: 0.45, step: 12 }, () => {
  const out = [];
  const tubes = [
    { x: 13, w: 14, y0: 4, y1: 41, tone: TONE.brassLight },
    { x: 10.4, w: 19.2, y0: 35, y1: 71, tone: PAL.brass },
    { x: 7.8, w: 24.4, y0: 65, y1: 96, tone: mix(PAL.brass, PAL.copper, 0.5) },
  ];
  tubes.forEach((t, k) => {
    const L = new Layer({ washSeed: k + 1 });
    L.shape(rr(t.x, t.y0, t.w, t.y1 - t.y0, 1.5), t.tone, { amp: 0.3, w: 1.9 });
    L.glaze(rect(t.x + t.w * 0.14, t.y0 + 2, t.w * 0.24, t.y1 - t.y0 - 4), PAL.amberPale, { opacity: 0.45, amp: 0.3 });
    L.glaze(rect(t.x + t.w * 0.66, t.y0 + 1, t.w * 0.32, t.y1 - t.y0 - 2), PAL.ink, { opacity: 0.3, amp: 0.3 });
    const n = 3;
    for (let b = 1; b <= n; b += 1) {
      const y = t.y0 + ((t.y1 - t.y0) * b) / (n + 1) + 2;
      L.ink(curve(t.x + 0.6, t.x + t.w - 0.6, y, 1.1, 4), { w: 1, amp: 0.2, opacity: 0.8 });
      L.pen(curve(t.x + 1.5, t.x + t.w - 1.5, y + 1.7, 1.1, 4), { w: 0.6, opacity: 0.45, amp: 0.2 });
    }
    // lip ring at the top of each tube
    L.shape(rr(t.x - 1.6, t.y0 - 0.5, t.w + 3.2, 6.4, 1.8), mix(t.tone, PAL.amberPale, 0.35), { amp: 0.2, w: 1.25 });
    L.dab(rect(t.x + 1.5, t.y0 + 1.6, t.w * 0.3, 1.2), PAL.amberPale, { opacity: 0.7, amp: 0.1 });
    out.push(L.render());
  });
  return out;
});

// ---- head: one lantern eye looking right, collar below, tiny chimney ---------------------------
sprite('tock-head', 96, 60, { S: 3, lw: 2.2, amp: 0.6, step: 10 }, () => {
  const back = new Layer({ washSeed: 2 });
  // chimney with a little cowl
  back.shape(rr(24.5, 7.5, 7.5, 9, 1), TONE.copperDark, { amp: 0.3, w: 1.7 });
  back.shape([[22, 8.6], [28.2, 5], [34.5, 8.6], [33, 10.2], [23.5, 10.2]], PAL.brass, { amp: 0.25, w: 1.5 });
  // collar
  back.shape(rr(32, 46.5, 32, 9, 2), PAL.brass, { amp: 0.35, w: 1.9 });
  back.ink([[33, 51.6], [63, 51.6]], { w: 1, amp: 0.25 });
  back.glaze(rect(50, 48, 13, 8), PAL.ink, { opacity: 0.28 });
  for (const x of [37, 44, 51, 58]) back.rivet(x, 53.6, 0.85);

  const shell = new Layer({ washSeed: 1 });
  const dome = [[17, 21], [25, 14], [40, 10.5], [61, 10.5], [75, 14.5], [84, 23.5], [86.5, 35], [82.5, 45], [71, 49.5], [26, 49.5], [14.5, 45.5], [10.5, 36], [11.5, 27]];
  shell.shape(dome, PAL.copper, { tension: 0.25 });
  shell.glaze([[16, 22], [28, 14], [44, 12], [42, 24], [20, 32]], PAL.amberPale, { opacity: 0.42 });
  shell.glaze([[14, 40], [46, 43], [80, 40], [78, 48], [24, 49]], PAL.ink, { opacity: 0.3 });
  // back plate seam, ear bolt, jaw seam and vent slits
  shell.ink([[40.5, 11], [38.6, 24], [39.4, 38], [41.5, 49]], { w: 1.2, amp: 0.3, tension: 0.2 });
  for (const y of [16.5, 24, 31.5, 39, 45.5]) shell.rivet(35.4 - Math.abs(y - 30) * 0.03, y, 1.05, PAL.copper);
  shell.shape(ell(23.5, 32, 4.6, 4.6, 10), PAL.brass, { amp: 0.2, w: 1.5 });
  shell.pen([[21, 34], [26, 30]], { w: 1, amp: 0.1 });
  shell.ink([[45, 44.2], [64, 45.2], [82, 42.5]], { w: 1, amp: 0.3, tension: 0.2, opacity: 0.8 });
  shell.hatch(13, 36, 22, 11, { angle: -55, gap: 2.4, opacity: 0.45 });

  // eye: brass bezel, amber lens, pupil pushed right
  const eye = new Layer({ washSeed: 3 });
  const [ex, ey] = [63, 29.5];
  eye.stroke(arc(ex, ey, 17.5, 16.5, -62, 58, 8), TONE.brassDark, 3, { amp: 0.25, tension: 0.2, edgeW: 1.3 }); // brow visor
  eye.shape(ell(ex, ey, 14.6, 14.6, 16), TONE.brassLight, { amp: 0.3, w: 2 });
  eye.shape(ell(ex, ey, 10.6, 10.6, 14), PAL.amber, { amp: 0.22, w: 1.7, underFill: mix(PAL.amber, PAL.rust, 0.35) });
  eye.glaze(ell(ex + 1.5, ey + 0.5, 6.5, 6.5, 10), PAL.amberPale, { opacity: 0.85, amp: 0.2 });
  for (const a of [20, 110, 200, 290]) eye.rivet(ex + Math.sin((a * Math.PI) / 180) * 12.6, ey - Math.cos((a * Math.PI) / 180) * 12.6, 0.9);
  const glowS = lamp(ex + 2, ey, 23, { color: PAL.amber, opacity: 0.55 });
  const top = new Layer({ washSeed: 1 });
  top.dab(ell(ex + 3.4, ey + 0.6, 3.1, 3.4, 9), mix(PAL.rust, PAL.ink, 0.55), { amp: 0.12 });
  top.dab(ell(ex + 2.2, ey - 0.8, 1, 1, 6), PAL.amberPale, { amp: 0.05 });
  top.dab(arc(ex, ey, 8.3, 8.3, -70, -20, 5).concat(arc(ex, ey, 6.6, 6.6, -20, -70, 5)), '#fff6dc', { amp: 0.05, opacity: 0.85 });
  return [back.render(), shell.render(), eye.render(), glowS, top.render()];
});

// ---- arm: horizontal, pointing right, shoulder pivot at (12, 14), three-finger claw -----------
sprite('tock-arm', 116, 28, { S: 3, lw: 1.9, amp: 0.4, step: 10 }, () => {
  const [px, py] = [12, 14];
  const a = new Layer({ washSeed: 2 });
  // claw fingers (behind the wrist)
  a.stroke([[95, 11.5], [101.5, 6.6], [107.5, 6.4], [110.3, 9.8]], TONE.iron, 2.7, { amp: 0.2, tension: 0.15, edgeW: 1.3 });
  a.stroke([[95, 16.5], [101.5, 21.4], [107.5, 21.6], [110.3, 18.2]], TONE.iron, 2.7, { amp: 0.2, tension: 0.15, edgeW: 1.3 });
  a.stroke([[97, 14], [104, 13.6], [110.2, 14]], TONE.iron, 2.5, { amp: 0.15, edgeW: 1.3 });
  // forearm slides out of the upper arm
  a.shape(limb(54, py, 93, py, 6.4, 5.4), TONE.brassLight, { amp: 0.25 });
  a.shape(limb(px, py, 55, py, 9.4, 8), PAL.copper, { amp: 0.3 });
  a.glaze(limb(18, py - 2, 52, py - 1.8, 2.2, 1.8), PAL.amberPale, { opacity: 0.5, amp: 0.15 });
  a.glaze(limb(18, py + 2.6, 90, py + 1.6, 2.4, 1.6), PAL.ink, { opacity: 0.3, amp: 0.15 });
  for (const x of [25, 29, 46]) a.ink([[x, py - 4.4], [x + 0.5, py + 4.4]], { w: 1, amp: 0.15 });
  for (const x of [66, 70, 86]) a.ink([[x, py - 3], [x + 0.3, py + 3]], { w: 0.9, amp: 0.1 });

  const j = new Layer({ washSeed: 1 });
  j.shape(ell(px, py, 8.2, 8.2, 14), PAL.brass, { amp: 0.25, w: 1.9 });
  j.pen(ell(px, py, 5.2, 5.2, 10), { closed: true, w: 1, amp: 0.15 });
  j.rivet(px, py, 2.4, PAL.copper);
  j.hatch(px + 1, py + 1, 7, 7, { angle: -50, gap: 2, opacity: 0.4 });
  j.shape(ell(55, py, 6.2, 6.2, 12), TONE.copperDark, { amp: 0.2, w: 1.8 });
  j.rivet(55, py, 1.9, PAL.brass);
  j.shape(ell(94, py, 4.4, 4.8, 10), PAL.brass, { amp: 0.18, w: 1.6 });
  j.rivet(94, py, 1.2, PAL.copper);
  return [a.render(), j.render()];
});

// ---- Flit: small mechanical moth, side view, wings up, pale amber glow -------------------------
sprite('flit', 56, 40, { S: 4, lw: 1.3, amp: 0.3, step: 7 }, () => {
  const glowS = lamp(30, 14, 17, { color: PAL.amberPale, opacity: 0.6 });
  const wingInk = mix(PAL.rust, PAL.ink, 0.45);
  const rear = new Layer({ washSeed: 2 });
  const rw = [[28, 25.5], [21.5, 17], [15.5, 8.5], [18.5, 4.8], [26, 7], [31, 14.5], [31, 24.5]];
  rear.fill(rw, mix(PAL.amber, PAL.amberPale, 0.45), { opacity: 0.88, under: false, tension: 0.2 });
  rear.outline(rw, { color: wingInk, w: 1, tension: 0.2 });
  for (const [x, y] of [[18, 8], [22, 7.5], [26.5, 11]]) rear.pen([[28.5, 24], [x, y]], { color: wingInk, w: 0.5, opacity: 0.6, amp: 0.2 });

  const front = new Layer({ washSeed: 1 });
  const fw = [[31, 25.5], [27.5, 15], [27.5, 6], [32.5, 4], [40.5, 6.5], [44.5, 13], [41.5, 20], [35.5, 25.5]];
  front.fill(fw, PAL.amberPale, { opacity: 0.93, under: false, tension: 0.2 });
  front.glaze([[30, 10], [36, 7], [41, 11], [36, 16]], '#fff6dc', { opacity: 0.6 });
  front.outline(fw, { color: wingInk, w: 1.1, tension: 0.2 });
  for (const [x, y] of [[29.5, 7.5], [33.5, 5.5], [38.5, 7.5], [42.5, 12.5], [40, 19]]) front.pen([[32, 24.5], [x, y]], { color: wingInk, w: 0.5, opacity: 0.65, amp: 0.2 });
  front.pen(arc(34.5, 13, 5, 5.6, -40, 200, 8), { color: wingInk, w: 0.45, opacity: 0.5 });
  front.dab(ell(36.5, 11.5, 1.5, 1.5, 7), PAL.amber, { opacity: 0.8, amp: 0.08 });

  const body = new Layer({ washSeed: 3 });
  // antennae and legs
  body.pen([[39.5, 24.5], [43, 19.5], [47.5, 16.5], [50.5, 17.5]], { w: 0.7, tension: 0.1 });
  body.pen([[40.5, 25.5], [45, 22.5], [49.5, 21.5], [51.5, 23]], { w: 0.7, tension: 0.1 });
  for (const [x0, x1, y1] of [[27.5, 26.5, 36], [31, 32, 36.5], [34.5, 37, 35.5]]) body.pen([[x0, 31.5], [x1, y1]], { w: 0.7 });
  // abdomen, thorax, head
  body.shape([[27, 25], [15, 27], [9.5, 29.6], [15, 32], [27, 32.5]], PAL.brass, { amp: 0.25, tension: 0.3 });
  for (const x of [14.5, 18.5, 22.5]) body.pen([[x, 27.2 - (x - 14) * 0.12], [x + 0.4, 32 + (x - 14) * 0.03]], { w: 0.6, amp: 0.1 });
  body.shape(ell(30.5, 28.4, 6, 4.6, 12), PAL.copper, { amp: 0.2 });
  body.shape(ell(38, 27.2, 3.5, 3.4, 10), TONE.brassLight, { amp: 0.15, w: 1.1 });
  body.rivet(30.5, 28.2, 1.2, PAL.brass);
  body.dab(ell(39.3, 26.6, 1.25, 1.25, 7), PAL.amber, { amp: 0.05 });
  body.dab(ell(39.6, 26.4, 0.5, 0.5, 5), PAL.ink, { amp: 0.03 });
  return [glowS, rear.render(), front.render(), lamp(33, 13, 11, { color: '#fff3cf', opacity: 0.4 }), body.render()];
});
