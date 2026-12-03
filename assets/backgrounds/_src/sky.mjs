// Layer 1 for the two outdoor rooms: sepia smog, leaning stacks, the far viaduct, a pale moon.
// The same city, seen from a little further east when `shift` grows.
import { PAL, T, Art, mix, doc, linGrad, radGrad, group, curve, ellipsePts, f } from './lib.mjs';

const W = 2080;
const H = 1080;

function stackPts(x, baseY, topY, wb, wt, lean) {
  const tx = x + lean * (baseY - topY);
  const mid = (baseY + topY) / 2;
  const mx = x + lean * (baseY - mid) * 0.9;
  const mw = (wb + wt) / 2 - 2;
  return {
    tx,
    pts: [
      [x - wb / 2, baseY],
      [mx - mw / 2, mid],
      [tx - wt / 2, topY + 10],
      [tx - wt / 2 - 5, topY + 8],
      [tx - wt / 2 - 4, topY],
      [tx + wt / 2 + 4, topY - 2],
      [tx + wt / 2 + 5, topY + 9],
      [tx + wt / 2, topY + 11],
      [mx + mw / 2, mid],
      [x + wb / 2, baseY],
    ],
  };
}

function plume(a, x, y, len, rise, w0, w1, drift = 1) {
  const top = [];
  const bot = [];
  const n = 9;
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const cx = x + drift * len * t ** 1.25;
    const cy = y - rise * Math.sin((t * Math.PI) / 1.7);
    const w = w0 + (w1 - w0) * t + a.j(w1 * 0.18);
    top.push([cx + a.j(8), cy - w / 2]);
    bot.push([cx + a.j(8), cy + w / 2]);
  }
  return [...top, ...bot.reverse()];
}

function viaductPts(deckY, springY, baseY, span, pier, x0, x1, sag = 0) {
  const top = [[x0, deckY], [x1, deckY + sag]];
  const bottom = [[x1, baseY]];
  for (let px = x1 - 30; px > x0 - span; px -= span) {
    const right = px;
    const left = px - pier;
    const nextRight = px - span;
    bottom.push([right, baseY], [left, baseY], [left, springY]);
    const cx = (left + nextRight) / 2;
    const rx = (left - nextRight) / 2;
    for (let i = 1; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI;
      bottom.push([cx + Math.cos(ang) * rx, springY - Math.sin(ang) * (springY - deckY - 34)]);
    }
    bottom.push([nextRight, springY]);
  }
  bottom.push([x0, baseY]);
  return [...top, ...bottom];
}

/**
 * @param {{ seed?: number, shift?: number, airship?: boolean, moonX?: number }} o
 * `shift` slides the city west (so R2 sees the same stacks from further east).
 */
export function citySky({ seed = 3, shift = 0, airship = false, airshipX = 1180, moonX = 1010 } = {}) {
  const a = new Art(seed);
  const top = mix(PAL.soot, PAL.sepiaDeep, 0.3);
  const upper = mix(PAL.sepiaDeep, PAL.smog, 0.35);
  const glowC = mix(PAL.sepia, PAL.paper, 0.2);
  let body =
    linGrad('skyg', 0, 0, 0, H, [
      [0, top],
      [0.16, upper],
      [0.36, mix(PAL.sepia, PAL.sepiaDeep, 0.35)],
      [0.5, glowC],
      [0.66, mix(PAL.sepia, PAL.sepiaDeep, 0.25)],
      [1, mix(PAL.sepiaDeep, PAL.smog, 0.4)],
    ]) + `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#skyg)"/>`;

  // Smog banks: long, torn washes, dark high up and pale near the glow.
  const bank = (cx, cy, len, th, color, op) => {
    const up = [];
    const dn = [];
    const n = 8;
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const taper = Math.sin(t * Math.PI) ** 0.6;
      up.push([cx - len / 2 + len * t, cy - th * taper * (0.5 + a.r(0.6)) + a.j(10)]);
      dn.push([cx - len / 2 + len * t, cy + th * taper * (0.35 + a.r(0.5)) + a.j(10)]);
    }
    a.glaze([...up, ...dn.reverse()], color, op, { amp: 14, tension: 0.2 });
  };
  bank(380, 70, 1100, 90, PAL.soot, 0.4);
  bank(1500, 40, 1300, 80, PAL.soot, 0.45);
  bank(900, 150, 900, 60, mix(PAL.smog, PAL.sepiaDeep, 0.5), 0.4);
  bank(1750, 190, 700, 50, mix(PAL.smog, PAL.sepiaDeep, 0.4), 0.35);
  bank(250, 250, 800, 60, mix(PAL.sepiaDeep, PAL.rust, 0.25), 0.3);
  bank(1200, 300, 1100, 55, PAL.paper, 0.22);
  bank(500, 420, 1000, 50, PAL.paper, 0.2);
  bank(1700, 440, 800, 60, mix(PAL.sepia, PAL.rustLight, 0.3), 0.25);
  a.flush();

  // Moon behind the smog.
  const mx = moonX - shift * 0.3;
  body += a.out.join('');
  a.out = [];
  body += radGrad('moonh', mx, 176, 190, [[0, PAL.paper, 0.5], [0.3, PAL.paper, 0.2], [1, PAL.paper, 0]]);
  body += `<circle cx="${mx}" cy="176" r="190" fill="url(#moonh)"/>`;
  a.fill(ellipsePts(mx, 176, 44, 43, 14), mix(PAL.paper, PAL.amberPale, 0.25), { amp: 1.5, tension: 0.1, opacity: 0.85 });
  a.flush({ fillKind: 'haze' });
  bank(mx + 30, 190, 300, 26, mix(PAL.sepia, PAL.smog, 0.4), 0.55);
  bank(mx - 60, 150, 220, 14, mix(PAL.sepia, PAL.smog, 0.5), 0.4);
  a.flush();

  // Farthest stacks: pale ghosts.
  const far = [
    [140, 210, 30, 20, 0.02],
    [470, 150, 36, 22, -0.03],
    [760, 250, 26, 18, 0.05],
    [1130, 120, 40, 24, 0.035],
    [1420, 230, 28, 18, -0.045],
    [1720, 170, 34, 22, 0.02],
    [2010, 240, 30, 18, -0.03],
  ];
  for (const [x, topY, wb, wt, lean] of far) {
    const s = stackPts(x - shift * 0.5, 700, topY, wb, wt, lean);
    a.fill(s.pts, mix(T.haze, PAL.sepia, 0.35), { amp: 2 });
    a.fill(plume(a, s.tx, topY - 6, 330 + a.r(200), 30 + a.r(30), 16, 80 + a.r(40)), mix(PAL.sepiaDeep, PAL.smog, 0.45), { amp: 8, opacity: 0.5, tension: 0.2 });
  }
  a.flush({ fillKind: 'haze', fillOpacity: 0.6 });

  // The far viaduct with a little steam tram on it.
  const vy = 318;
  const vshift = -shift * 0.7;
  a.fill(viaductPts(vy, vy + 96, 760, 168, 30, -60 + vshift, W + 260 + vshift, 14), mix(T.haze, PAL.sepiaDeep, 0.3), { amp: 2, step: 70 });
  const tx = 880 + vshift;
  a.fill([[tx, vy - 30], [tx + 58, vy - 32], [tx + 60, vy + 2], [tx - 2, vy + 2]], mix(T.haze, PAL.soot, 0.3), { amp: 1.5 });
  a.fill([[tx + 66, vy - 26], [tx + 132, vy - 27], [tx + 133, vy + 3], [tx + 65, vy + 2]], mix(T.haze, PAL.soot, 0.25), { amp: 1.5 });
  a.fill([[tx - 30, vy - 24], [tx - 6, vy - 26], [tx - 5, vy + 2], [tx - 34, vy + 2]], mix(T.haze, PAL.soot, 0.4), { amp: 1.5 });
  a.fill([[tx - 26, vy - 40], [tx - 17, vy - 41], [tx - 16, vy - 24], [tx - 26, vy - 24]], mix(T.haze, PAL.soot, 0.4), { amp: 1 });
  a.fill(plume(a, tx - 22, vy - 46, 190, 26, 8, 44, -1), mix(PAL.paper, PAL.sepia, 0.5), { amp: 6, opacity: 0.55, tension: 0.2 });
  a.flush({ fillKind: 'haze', fillOpacity: 0.72 });
  // Pencil-light structure lines on the viaduct so it is not a cut-out.
  const vl = [];
  for (let x = -40 + vshift; x < W + 200; x += 168) {
    vl.push([x + 140, vy + 96, x + 141, vy + 330], [x + 168, vy + 98, x + 169, vy + 330]);
    vl.push([x + 20, vy + 30, x + 120, vy + 31]);
  }
  a.segs(vl, { w: 1.4, color: mix(PAL.soot, PAL.sepiaDeep, 0.4), opacity: 0.5 });
  a.line([[-20, vy + 16 + 1], [W + 20, vy + 26]], { w: 1.4, color: mix(PAL.soot, PAL.sepiaDeep, 0.4), opacity: 0.45 });
  const lampPosts = [];
  for (let x = 30 + vshift; x < W; x += 168) lampPosts.push([x + 80, vy, x + 81 + a.j(2), vy - 20 - a.r(8)]);
  a.segs(lampPosts, { w: 1.6, color: mix(PAL.soot, PAL.sepiaDeep, 0.4), opacity: 0.6 });
  a.flush({ inkOpacity: 0.7 });

  // Middle-distance roofs.
  const roofs = (baseY, minH, maxH, color, step0, step1) => {
    const pts = [[-20, H]];
    let x = -20;
    while (x < W + 20) {
      const w = step0 + a.r(step1 - step0);
      const h = minH + a.r(maxH - minH);
      const y = baseY - h;
      const kind = a.r(1);
      if (kind < 0.3) pts.push([x, y + 14], [x + w / 2, y - 12 - a.r(16)], [x + w, y + 14]);
      else if (kind < 0.45) pts.push([x, y + 10], [x + w * 0.2, y], [x + w * 0.8, y - 3], [x + w, y + 12]);
      else pts.push([x, y + a.j(3)], [x + w, y + a.j(4)]);
      x += w;
    }
    pts.push([W + 20, H]);
    a.fill(pts, color, { amp: 2.5, step: 50, tension: 0.8 });
  };
  roofs(590, 30, 150, mix(T.haze, PAL.smog, 0.45), 40, 110);
  a.flush({ fillKind: 'haze', fillOpacity: 0.85 });

  // Nearer leaning stacks, inked.
  const near = [
    [300, 120, 58, 36, 0.045, 3],
    [640, 205, 44, 30, -0.05, 2],
    [935, 250, 38, 26, 0.03, 2],
    [1330, 86, 62, 40, -0.035, 4],
    [1560, 196, 46, 30, 0.06, 2],
    [1905, 140, 54, 34, -0.04, 3],
  ];
  const nearCol = mix(PAL.smog, PAL.sepiaDeep, 0.3);
  const stackInk = mix(PAL.ink, PAL.sepiaDeep, 0.25);
  const plumes = [];
  for (const [x0, topY, wb, wt, lean, bands] of near) {
    const x = x0 - shift;
    const s = stackPts(x, 720, topY, wb, wt, lean);
    a.poly(s.pts, a.r(1) < 0.4 ? mix(nearCol, PAL.rust, 0.25) : nearCol, { w: 2.2, ink: stackInk, inkOpacity: 0.75, step: 80 });
    const list = [];
    for (let b = 0; b < bands; b += 1) {
      const t = 0.1 + (b / bands) * 0.55 + a.r(0.06);
      const cy = topY + (720 - topY) * t;
      const cx = x + lean * (720 - cy);
      const w = wt + (wb - wt) * t;
      list.push([cx - w / 2 - 1, cy, cx + w / 2 + 1, cy + a.j(3)], [cx - w / 2 - 1, cy + 7, cx + w / 2 + 1, cy + 7 + a.j(3)]);
    }
    // a ladder up one side
    for (let yy = topY + 30; yy < 520; yy += 13) {
      const cx = x + lean * (720 - yy) + wt * 0.18;
      list.push([cx, yy, cx + 9, yy + a.j(1)]);
    }
    a.segs(list, { w: 1.5, color: stackInk, opacity: 0.6 });
    a.hatch(x + lean * 300 - wb / 2, topY + 20, wb * 0.5, 330, { angle: 78, gap: 7, opacity: 0.3, color: stackInk });
    plumes.push([s.tx, topY - 8]);
  }
  a.flush({ inkOpacity: 0.8 });
  for (const [px, py] of plumes) {
    a.fill(plume(a, px, py, 420 + a.r(260), 46 + a.r(40), 26, 120 + a.r(60)), mix(PAL.smog, PAL.sepiaDeep, 0.4), { amp: 10, opacity: 0.55, tension: 0.2 });
    a.fill(plume(a, px + 30, py - 14, 300 + a.r(160), 60 + a.r(30), 16, 70), mix(PAL.sepia, PAL.smog, 0.3), { amp: 8, opacity: 0.35, tension: 0.2 });
  }
  a.flush({ fillKind: 'haze', fillOpacity: 0.8 });

  // Near roofline with tanks and a gasholder frame.
  roofs(690, 40, 170, mix(PAL.smog, PAL.soot, 0.35), 50, 140);
  a.flush({ fillKind: 'owash' });
  const tanks = [[210, 560], [1090, 540], [1660, 575], [820, 600]];
  for (const [tx0, ty] of tanks) {
    const x = tx0 - shift;
    a.poly([[x - 26, ty - 34], [x + 27, ty - 36], [x + 30, ty], [x - 28, ty + 2]], mix(PAL.smog, PAL.rust, 0.3), { w: 2, ink: stackInk });
    a.poly([[x - 30, ty - 36], [x, ty - 54], [x + 32, ty - 37]], mix(PAL.smog, PAL.soot, 0.3), { w: 2, ink: stackInk });
    a.segs([[x - 22, ty, x - 26, ty + 50], [x + 24, ty, x + 28, ty + 50], [x - 22, ty + 8, x + 26, ty + 40], [x + 22, ty + 8, x - 24, ty + 40]], { w: 1.8, color: stackInk, opacity: 0.7 });
  }
  const win = [];
  for (let i = 0; i < 60; i += 1) win.push([a.r(W), 560 + a.r(140), 1.6 + a.r(1.4)]);
  a.dots(win, { color: mix(PAL.amber, PAL.sepiaDeep, 0.35), opacity: 0.6 });
  a.flush({ inkOpacity: 0.85 });

  if (airship) {
    const ax = airshipX;
    const ay = 170;
    const hull = [];
    for (let i = 0; i < 20; i += 1) {
      const t = (i / 20) * Math.PI * 2;
      const rx = 150 * (1 - 0.12 * Math.cos(t));
      hull.push([ax + Math.cos(t) * rx, ay + Math.sin(t) * 38 * (1 + 0.1 * Math.cos(t))]);
    }
    const shipInk = mix(PAL.ink, PAL.sepiaDeep, 0.3);
    a.poly(hull, mix(T.haze, PAL.rust, 0.25), { w: 2.2, ink: shipInk, amp: 1.5, tension: 0.2 });
    a.poly([[ax + 120, ay - 8], [ax + 176, ay - 40], [ax + 172, ay - 4]], mix(T.haze, PAL.soot, 0.3), { w: 2, ink: shipInk });
    a.poly([[ax + 120, ay + 8], [ax + 178, ay + 38], [ax + 170, ay + 4]], mix(T.haze, PAL.soot, 0.3), { w: 2, ink: shipInk });
    a.poly([[ax - 46, ay + 50], [ax + 40, ay + 49], [ax + 30, ay + 68], [ax - 38, ay + 69]], mix(PAL.smog, PAL.rust, 0.35), { w: 2, ink: shipInk });
    const ribs = [];
    for (let k = -3; k <= 3; k += 1) ribs.push(curve([ax + k * 38, ay - 37 + Math.abs(k) * 2.5], [ax + k * 46, ay], [ax + k * 38, ay + 37 - Math.abs(k) * 2.5], 6));
    for (const rib of ribs) a.line(rib, { w: 1.2, color: shipInk, opacity: 0.55 });
    a.segs(
      [
        [ax - 60, ay + 30, ax - 42, ay + 50],
        [ax - 10, ay + 38, ax - 8, ay + 50],
        [ax + 50, ay + 32, ax + 36, ay + 50],
        [ax - 20, ay + 56, ax - 8, ay + 57],
        [ax + 4, ay + 56, ax + 18, ay + 57],
      ],
      { w: 1.4, color: shipInk, opacity: 0.7 },
    );
    a.dots([[ax - 30, ay + 58, 2.4], [ax + 26, ay + 58, 2.2]], { color: mix(PAL.amber, PAL.sepia, 0.3), opacity: 0.85 });
    a.hatch(ax - 130, ay + 4, 250, 30, { angle: 8, gap: 6, opacity: 0.3, color: shipInk });
    a.flush({ inkOpacity: 0.8 });
    a.fill(plume(a, ax + 50, ay + 66, 240, 10, 8, 40), mix(PAL.sepia, PAL.smog, 0.4), { amp: 6, opacity: 0.4, tension: 0.2 });
    a.flush({ fillKind: 'haze' });
  }

  // Low smog swallowing the city's feet.
  body += a.out.join('');
  body += linGrad('lowsmog', 0, 470, 0, 820, [[0, PAL.sepia, 0], [0.55, mix(PAL.sepia, PAL.smog, 0.35), 0.5], [1, mix(PAL.sepiaDeep, PAL.smog, 0.5), 0.75]]);
  body += `<rect x="0" y="470" width="${W}" height="${H - 470}" fill="url(#lowsmog)"/>`;
  return doc(W, H, group('plain', body), { tone: 1 });
}

export const SKY_W = W;
export const SKY_H = H;
export { f };
