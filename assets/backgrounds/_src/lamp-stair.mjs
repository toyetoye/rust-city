// R1 lamp-stair: a canal-side quay at night under an iron footbridge. The finished style proof.
// Geometry follows src/rooms/lampStair.ts (1920x1080, Y down).
import { PAL, T, Art, mix, doc, linGrad, radGrad, group, curve, archPts, cablePts, ellipsePts, propJob, wobblyPath, f } from './lib.mjs';
import { citySky } from './sky.mjs';

const W = 1920;
const H = 1080;
const FAR_INK = mix(PAL.ink, PAL.sepiaDeep, 0.3);

// --- far bank, seen under the bridge ---------------------------------------------------------
function farBank(a) {
  const blds = [
    [392, 160, 470, 'flat'],
    [548, 134, 396, 'gable'],
    [678, 120, 502, 'flat'],
    [794, 162, 440, 'tank'],
    [952, 106, 514, 'flat'],
    [1054, 150, 426, 'gable'],
    [1200, 80, 480, 'flat'],
  ];
  const lit = [];
  for (const [x, w, top, kind] of blds) {
    const col = mix(mix(PAL.smog, PAL.sepia, 0.3 + a.r(0.2)), PAL.teal, 0.1 + a.r(0.3));
    const pts = kind === 'gable' ? [[x, 648], [x + a.j(3), top + 34], [x + w / 2, top], [x + w + a.j(3), top + 36], [x + w, 648]] : [[x, 648], [x + a.j(4), top], [x + w + a.j(4), top + a.j(5)], [x + w, 648]];
    a.poly(pts, col, { w: 2.2, ink: FAR_INK, inkOpacity: 0.75 });
    if (kind === 'tank') {
      a.poly([[x + 50, top - 4], [x + 52, top - 44], [x + 104, top - 46], [x + 106, top - 2]], mix(col, PAL.rust, 0.35), { w: 2, ink: FAR_INK, inkOpacity: 0.75 });
      a.poly([[x + 46, top - 44], [x + 78, top - 66], [x + 110, top - 45]], mix(col, PAL.soot, 0.3), { w: 2, ink: FAR_INK, inkOpacity: 0.75 });
      a.segs([[x + 54, top - 30, x + 104, top - 31], [x + 54, top - 16, x + 104, top - 17]], { w: 1.3, color: FAR_INK, opacity: 0.6 });
    }
    // chimney pots and a roof pipe
    const px = x + w * (0.2 + a.r(0.5));
    const roofY = kind === 'gable' ? top + 22 : top;
    a.poly([[px, roofY + 2], [px + 1, roofY - 20 - a.r(14)], [px + 13, roofY - 21 - a.r(10)], [px + 14, roofY + 2]], mix(col, PAL.rust, 0.3), { w: 1.8, ink: FAR_INK, inkOpacity: 0.7 });
    // windows
    const cols = Math.max(2, Math.floor(w / 34));
    for (let c = 0; c < cols; c += 1) {
      for (let yy = roofY + 30 + (kind === 'gable' ? 24 : 0); yy < 618; yy += 38 + a.r(8)) {
        if (a.r(1) < 0.42) continue;
        const wx = x + 12 + (c * (w - 24)) / cols + a.j(3);
        const isLit = a.r(1) < 0.13;
        const ww = 10 + a.r(5);
        const wh = 16 + a.r(7);
        a.solid([[wx, yy], [wx + ww, yy + a.j(1)], [wx + ww, yy + wh], [wx, yy + wh]], isLit ? mix(PAL.amber, PAL.sepiaDeep, 0.25) : mix(PAL.soot, PAL.tealDark, 0.3), { opacity: isLit ? 0.95 : 0.8, amp: 0.8 });
        a.segs([[wx - 2, yy + wh + 2, wx + ww + 2, yy + wh + 2]], { w: 1.4, color: FAR_INK, opacity: 0.6 });
        if (isLit) lit.push([wx + ww / 2, yy]);
      }
    }
    a.hatch(x + w * 0.62, roofY + 20, w * 0.36, 600 - roofY, { angle: 82, gap: 7, opacity: 0.22, color: FAR_INK });
  }
  // a washing line between two roofs
  a.line(cablePts(790, 506, 960, 520, 16), { w: 1.2, color: FAR_INK, opacity: 0.6 });
  a.segs([[830, 517, 832, 534], [852, 521, 853, 540], [880, 524, 880, 538], [906, 524, 907, 541]], { w: 3.2, color: mix(PAL.bone, PAL.smog, 0.45), opacity: 0.7 });

  // far canal wall
  const wallC = mix(T.stoneWarm, PAL.soot, 0.12);
  a.poly([[376, 644], [1262, 640], [1262, 734], [376, 736]], wallC, { w: 2.4, ink: FAR_INK, inkOpacity: 0.8 });
  a.poly([[374, 632], [1264, 628], [1264, 646], [374, 650]], mix(T.stoneLight, PAL.sepia, 0.3), { w: 2.2, ink: FAR_INK, inkOpacity: 0.85 });
  a.glaze([[380, 430], [1260, 428], [1262, 650], [380, 652]], mix(PAL.sepia, PAL.smog, 0.3), 0.2, { amp: 8 });
  a.courses(380, 650, 880, 82, { rowH: 16, bw: 46, density: 0.7, color: FAR_INK, opacity: 0.5 });
  for (const [cx, cw] of [[618, 62], [1024, 50]]) {
    a.solid(archPts(cx - cw / 2, cx + cw / 2, 736, 708, 688, 6), mix(PAL.ink, PAL.tealDark, 0.3), { amp: 1 });
    a.line(archPts(cx - cw / 2 - 7, cx + cw / 2 + 7, 734, 706, 680, 6), { w: 1.8, color: FAR_INK, opacity: 0.7 });
    a.stain(cx, 730, cw * 0.5, 16, mix(PAL.teal, PAL.bone, 0.2), 0.35);
  }
  a.dots([[560, 690, 4], [760, 694, 4.4], [948, 688, 4], [1096, 692, 4.2]], { color: FAR_INK, opacity: 0.8 });
  for (const sx of [520, 706, 812, 1090, 1150]) a.stain(sx + a.j(10), 650, 12 + a.r(14), 40 + a.r(36), mix(PAL.soot, PAL.tealDark, 0.4), 0.4);
  // rungs set in the wall
  const rungs = [];
  for (let yy = 656; yy < 730; yy += 11) rungs.push([888, yy, 906, yy + a.j(1)]);
  a.segs(rungs, { w: 1.8, color: FAR_INK, opacity: 0.75 });

  // water
  a.poly([[376, 730], [1262, 728], [1262, 860], [376, 862]], T.water, { w: 1.6, ink: FAR_INK, inkOpacity: 0.5 });
  const rip = [];
  for (let i = 0; i < 70; i += 1) {
    const yy = 738 + a.r(1) ** 1.3 * 100;
    const len = 14 + a.r(60) * (0.5 + (yy - 738) / 110);
    const xx = 440 + a.r(720);
    rip.push([xx, yy, xx + len, yy + a.j(1.5)]);
  }
  a.segs(rip, { w: 1.5, color: T.waterLight, opacity: 0.5 });
  const refl = [];
  for (const [lx] of lit) for (let k = 0; k < 4; k += 1) refl.push([lx + a.j(4), 742 + k * 13 + a.r(6), lx + a.j(5), 748 + k * 13 + a.r(6)]);
  a.segs(refl, { w: 2.2, color: mix(PAL.amber, PAL.sepiaDeep, 0.35), opacity: 0.4 });
  // pale sky caught on the water
  const sheen = [];
  for (let i = 0; i < 16; i += 1) {
    const yy = 742 + a.r(40);
    const xx = 640 + a.r(330);
    sheen.push([xx, yy, xx + 30 + a.r(60), yy + a.j(1)]);
  }
  a.segs(sheen, { w: 2, color: mix(PAL.sepia, PAL.teal, 0.4), opacity: 0.32 });

  // a moored barge
  a.poly([[842, 716], [1006, 713], [992, 742], [860, 745]], mix(PAL.rust, PAL.soot, 0.4), { w: 2.6 });
  a.line([[846, 720], [1002, 717]], { w: 2, color: mix(PAL.ochre, PAL.smog, 0.4), opacity: 0.7 });
  a.poly([[896, 690], [958, 688], [960, 716], [894, 717]], mix(T.wood, PAL.teal, 0.2), { w: 2, ink: FAR_INK });
  a.poly([[890, 686], [964, 683], [966, 692], [888, 694]], mix(PAL.soot, PAL.rust, 0.3), { w: 1.8, ink: FAR_INK });
  a.solid([[906, 698], [918, 698], [918, 710], [906, 710]], mix(PAL.amber, PAL.sepiaDeep, 0.4), { opacity: 0.8, amp: 0.6 });
  a.segs([[944, 688, 945, 668], [949, 688, 950, 668], [1004, 716, 1090, 694], [846, 718, 764, 696], [866, 728, 988, 726]], { w: 1.6, color: FAR_INK, opacity: 0.75 });
  a.glaze([[380, 806], [1260, 806], [1262, 860], [380, 862]], PAL.ink, 0.4, { amp: 8 });
  a.glaze([[430, 734], [1160, 732], [1160, 752], [430, 756]], mix(PAL.sepia, PAL.teal, 0.5), 0.22, { amp: 6 });
  a.flush({ inkOpacity: 0.9 });
}

// --- the stair wall and the arch tower on the right -------------------------------------------
const STAIR = { x0: 1166, y0: 544, x1: 1706, y1: 316 };
const stairY = (x) => STAIR.y0 + ((x - STAIR.x0) / (STAIR.x1 - STAIR.x0)) * (STAIR.y1 - STAIR.y0);

function rightWall(a) {
  const wallC = mix(mix(T.plaster, PAL.tealDark, 0.45), PAL.soot, 0.15);
  const towerC = mix(T.stone, PAL.soot, 0.3);
  a.poly([[1146, 404], [1246, 399], [1248, 384], [1318, 382], [1320, 398], [1500, 394], [1704, 390], [1708, 856], [1144, 852]], wallC, { w: 3 });
  // pier that takes the bridge landing
  a.poly([[1144, 408], [1192, 406], [1196, 852], [1140, 854]], mix(T.stone, PAL.soot, 0.2), { w: 2.6 });
  a.courses(1146, 420, 46, 430, { rowH: 30, bw: 60, density: 0.9, weight: 1.6 });
  // coping and a chimney pot on the wall top
  a.poly([[1140, 398], [1250, 392], [1250, 408], [1140, 412]], mix(T.stoneLight, PAL.smog, 0.45), { w: 2.2 });
  a.poly([[1316, 392], [1712, 384], [1712, 400], [1316, 406]], mix(T.stoneLight, PAL.smog, 0.5), { w: 2.2 });
  a.poly([[1262, 386], [1264, 350], [1300, 348], [1304, 386]], mix(PAL.rust, PAL.smog, 0.3), { w: 2.2 });
  a.poly([[1258, 350], [1306, 346], [1304, 338], [1260, 341]], mix(PAL.rust, PAL.soot, 0.4), { w: 2 });
  a.courses(1200, 420, 500, 420, { rowH: 14, bw: 34, density: 0.3, opacity: 0.5 });
  // patches where the plaster has gone
  for (const [px, py, pw, ph] of [[1230, 700, 120, 90], [1500, 730, 150, 80], [1380, 440, 90, 50]]) {
    a.glaze([[px, py + a.j(8)], [px + pw * 0.5, py - 10], [px + pw, py + a.j(10)], [px + pw * 0.9, py + ph], [px + pw * 0.3, py + ph + 8], [px - 6, py + ph * 0.6]], mix(PAL.rust, PAL.soot, 0.35), 0.5, { amp: 7 });
    a.courses(px, py, pw, ph, { rowH: 13, bw: 30, density: 1, opacity: 0.6 });
  }
  // tower
  a.poly([[1700, -12], [1934, -12], [1934, 858], [1704, 856]], towerC, { w: 3 });
  a.courses(1706, 0, 220, 850, { rowH: 34, bw: 76, density: 0.75, weight: 1.6, opacity: 0.5 });
  for (let yy = 20, k = 0; yy < 840; yy += 46 + a.r(8), k += 1) {
    const qw = k % 2 ? 44 : 62;
    a.poly([[1698, yy], [1700 + qw + a.j(3), yy + a.j(2)], [1700 + qw + a.j(3), yy + 40], [1698, yy + 42]], mix(T.stoneLight, PAL.smog, 0.55 + a.r(0.2)), { w: 1.8, inkOpacity: 0.7 });
  }
  // dark doorway at the head of the stair, and a slit window
  a.poly(archPts(1752, 1824, 312, 214, 176, 6), T.night, { w: 2.8 });
  a.line(archPts(1742, 1834, 312, 212, 164, 6), { w: 1.8, opacity: 0.6 });
  a.poly([[1856, 60], [1884, 58], [1886, 132], [1856, 134]], T.night, { w: 2.2 });
  a.poly([[1850, 134], [1892, 132], [1894, 142], [1848, 144]], mix(T.stoneLight, PAL.smog, 0.5), { w: 1.8 });
  // tower downpipe
  a.tube([[1898, -10], [1900, 240], [1896, 470], [1899, 520]], 7, mix(T.iron, PAL.teal, 0.3), { bands: 4 });

  // the east arch (exit) with its ring of stones
  const arch = archPts(1778, 1962, 856, 662, 548, 10);
  a.poly(arch, T.night, { w: 3.2 });
  const ring = archPts(1748, 1992, 856, 662, 516, 10);
  a.line(ring, { w: 2.4, opacity: 0.8 });
  const jo = [];
  for (let i = 1; i < 11; i += 1) {
    if (arch[i][0] > 1925) continue;
    jo.push([arch[i][0], arch[i][1], ring[i][0], ring[i][1]]);
  }
  for (let yy = 690; yy < 850; yy += 40) jo.push([1748, yy, 1778, yy + a.j(2)]);
  a.segs(jo, { w: 1.8, opacity: 0.75 });
  a.glaze([...ring.slice(0, 7), ...arch.slice(0, 7).reverse()], mix(T.stoneLight, PAL.smog, 0.4), 0.55, { amp: 2 });

  // pipe run along the wall, with a branch and a valve
  const pipeC = mix(PAL.rust, PAL.soot, 0.45);
  a.tube([[1194, 700], [1400, 694], [1560, 698], [1700, 692]], 9, pipeC, { bands: 6 });
  a.tube([[1300, 692], [1296, 560], [1300, 470], [1298, 408]], 6, mix(T.iron, PAL.teal, 0.25), { bands: 3 });
  a.ell(1470, 696, 15, 15, mix(PAL.rust, PAL.smog, 0.2), { w: 2.2 });
  a.segs([[1458, 696, 1482, 696], [1470, 684, 1470, 708], [1462, 688, 1478, 704]], { w: 1.8 });
  // a shuttered window under the stair, a torn bill with no words on it
  a.window(1214, 580, 56, 84, { bars: 2 });
  a.poly([[1338, 742], [1384, 738], [1388, 790], [1372, 786], [1362, 806], [1340, 798]], mix(PAL.bone, PAL.smog, 0.6), { w: 1.6, inkOpacity: 0.6 });
  a.glaze([[1344, 760], [1380, 752], [1384, 784], [1348, 792]], mix(PAL.rust, PAL.smog, 0.4), 0.5, { amp: 3 });
  a.dots([[1344, 746, 1.8], [1380, 743, 1.8]], {});
  // cracks and streaks
  a.line([[1420, 404], [1432, 440], [1424, 470], [1440, 500]], { w: 1.4, opacity: 0.6, amp: 3 });
  a.line([[1620, 600], [1636, 640], [1628, 668]], { w: 1.4, opacity: 0.6, amp: 3 });
  for (const sx of [1240, 1350, 1480, 1560, 1640]) a.stain(sx + a.j(12), 708, 12 + a.r(10), 50 + a.r(60), mix(PAL.rust, PAL.soot, 0.4), 0.45);
  for (const sx of [1360, 1530, 1660]) a.stain(sx, 404, 16 + a.r(14), 70 + a.r(50), PAL.soot, 0.4);
  a.hatch(1200, 420, 500, 110, { angle: 68, gap: 9, opacity: 0.28 });
  a.hatch(1710, 20, 210, 500, { angle: 74, gap: 11, opacity: 0.25 });
  a.flush();

  // light from the yard beyond, low in the arch; and the steps
  const archPath = wobblyPath(archPts(1782, 1960, 856, 662, 554, 10), { seed: 77, amp: 1.5, closed: true });
  a.raw(
    'plain',
    `<defs><clipPath id="archclip"><path d="${archPath}"/></clipPath></defs>${radGrad('archglow', 1930, 800, 190, [[0, PAL.amber, 0.6], [0.45, mix(PAL.amber, PAL.rust, 0.5), 0.26], [1, PAL.rust, 0]])}<g clip-path="url(#archclip)"><rect x="1700" y="540" width="240" height="330" fill="url(#archglow)"/></g>`,
  );
  a.flush();
  const stepC = mix(T.stone, PAL.sepiaDeep, 0.25);
  a.poly([[1806, 800], [1934, 796], [1934, 820], [1802, 824]], mix(stepC, PAL.ochre, 0.25), { w: 2 });
  a.poly([[1792, 824], [1934, 820], [1934, 846], [1786, 850]], mix(stepC, PAL.ochre, 0.15), { w: 2.2 });
  a.poly([[1764, 850], [1934, 846], [1934, 874], [1758, 878]], mix(stepC, PAL.bone, 0.15), { w: 2.6 });
  a.segs([[1810, 803, 1930, 800], [1798, 828, 1930, 824], [1770, 853, 1930, 850]], { w: 2, color: mix(PAL.amber, PAL.bone, 0.4), opacity: 0.4 });
  a.segs([[1840, 854, 1842, 874], [1880, 828, 1881, 846], [1850, 802, 1851, 820]], { w: 1.4, opacity: 0.6 });
  // inner jamb lines hint at depth
  a.line([[1806, 810], [1808, 700], [1824, 640], [1860, 600]], { w: 1.4, opacity: 0.45, color: mix(PAL.sepiaDeep, PAL.soot, 0.4) });

  // the iron stair
  const iron = mix(T.iron, PAL.tealDark, 0.2);
  // wall brackets first (behind the stringer)
  const br = [];
  for (const bx of [1250, 1380, 1500]) {
    const by = stairY(bx);
    br.push([bx, by + 6, bx - 4, by + 62], [bx - 4, by + 62, bx + 56, stairY(bx + 56) + 8], [bx - 12, by + 62, bx + 8, by + 62]);
  }
  for (const bx of [1590, 1670]) br.push([bx, stairY(bx) + 6, bx + 2, 392]);
  a.segs(br, { w: 3.4, opacity: 0.9 });
  a.girder(STAIR.x0, STAIR.y0, STAIR.x1, STAIR.y1, 20, iron, { rivetGap: 30 });
  const treads = [];
  const bal = [];
  const n = 19;
  const railTop = [];
  for (let i = 0; i <= n; i += 1) {
    const x = STAIR.x0 + ((STAIR.x1 - STAIR.x0) * i) / n;
    const y = stairY(x) - 10;
    if (i < n) treads.push([x - 3, y - 4 + a.j(1), x + 25, y - 5 + a.j(1)], [x + 25, y - 5, x + 25 + a.j(1), y - 15]);
    if (i % 2 === 0) {
      const lean = a.j(3);
      bal.push([x + 4, y - 4, x + 4 + lean, y - 56 + a.j(3)]);
      railTop.push([x + 4 + lean, y - 57 + a.j(2.5)]);
    }
  }
  a.segs(treads, { w: 3.2, opacity: 0.95 });
  a.segs(bal, { w: 2.4, opacity: 0.9 });
  a.line(railTop, { w: 3.6, amp: 1.6 });
  a.line(railTop.map(([x, y]) => [x, y + 26 + a.j(2)]), { w: 1.8, amp: 1.6, opacity: 0.8 });
  // landing in front of the dark door
  a.girder(1696, 318, 1846, 314, 13, iron, { rivetGap: 24 });
  a.segs([[1716, 324, 1736, 366], [1736, 366, 1700, 368], [1826, 322, 1808, 364], [1808, 364, 1846, 366], [1842, 312, 1844, 258], [1700, 312, 1700, 260]], { w: 3, opacity: 0.9 });
  a.line([[1700, 260], [1750, 256]], { w: 3 });
  a.line([[1826, 258], [1846, 257]], { w: 3 });
  a.flush();
  // shadow the stair throws on the wall, and darkness gathering toward the tower top
  a.shadow([[1170, 556], [1500, 410], [1694, 406], [1694, 470], [1170, 640]], 0.42);
  a.shadow([[1740, -10], [1930, -10], [1930, 300], [1740, 190]], 0.5);
  a.shadow([[1200, 800], [1690, 800], [1690, 850], [1200, 850]], 0.3);
  a.flush();
}

// --- the canal wall with Tock's alcove on the left ---------------------------------------------
function leftWall(a) {
  const wallC = mix(mix(T.plaster, PAL.tealDark, 0.35), PAL.rust, 0.1);
  const stoneC = mix(T.stone, PAL.soot, 0.22);
  a.poly([[-12, -12], [454, -12], [448, 300], [442, 600], [-12, 606]], wallC, { w: 3 });
  a.poly([[-12, 604], [444, 598], [440, 856], [-12, 860]], stoneC, { w: 3 });
  a.poly([[-12, 590], [450, 584], [450, 604], [-12, 610]], mix(T.stoneLight, PAL.smog, 0.45), { w: 2.2 });
  a.courses(0, 612, 440, 240, { rowH: 38, bw: 88, density: 0.9, weight: 1.7, opacity: 0.55 });
  a.courses(0, 0, 440, 580, { rowH: 14, bw: 34, density: 0.3, opacity: 0.5 });
  for (const [px, py, pw, ph] of [[20, 420, 130, 110], [250, 60, 150, 90], [300, 300, 110, 70]]) {
    a.glaze([[px, py + a.j(8)], [px + pw * 0.5, py - 10], [px + pw, py + a.j(10)], [px + pw * 0.9, py + ph], [px + pw * 0.3, py + ph + 8], [px - 6, py + ph * 0.6]], mix(PAL.rust, PAL.soot, 0.3), 0.5, { amp: 7 });
    a.courses(px, py, pw, ph, { rowH: 13, bw: 30, density: 1, opacity: 0.6 });
  }
  // somebody is still awake upstairs
  a.window(92, 232, 74, 104, { lit: 0.3, shutter: true, bars: 1 });
  a.glaze([[94, 234], [124, 234], [112, 290], [96, 334]], mix(PAL.rust, PAL.sepiaDeep, 0.4), 0.55, { amp: 3 });
  a.glaze([[164, 234], [140, 236], [150, 296], [164, 334]], mix(PAL.rust, PAL.sepiaDeep, 0.4), 0.55, { amp: 3 });
  a.stain(128, 348, 40, 120, PAL.soot, 0.35);
  // round vent
  a.ell(320, 196, 22, 22, T.night, { w: 2.6 });
  a.segs([[302, 190, 338, 188], [301, 198, 339, 197], [304, 206, 336, 205]], { w: 1.8, opacity: 0.8 });
  a.stain(320, 220, 24, 90, mix(PAL.rust, PAL.soot, 0.4), 0.45);
  // door on to the bridge
  a.poly(archPts(330, 420, 514, 400, 362, 6), mix(T.stoneLight, PAL.smog, 0.55), { w: 2.4 });
  a.poly(archPts(340, 410, 514, 404, 374, 6), mix(T.wood, PAL.soot, 0.5), { w: 2.6 });
  a.segs([[362, 384, 363, 510], [387, 380, 388, 510], [342, 470, 408, 468]], { w: 1.4, opacity: 0.6 });
  a.ell(375, 426, 13, 13, T.night, { w: 2.2 });
  a.dots([[402, 462, 3.2]], { color: T.brassDark, light: PAL.brass });
  a.rivets(346, 498, 404, 497, 4, { r: 1.8 });
  // corbel under the bridge end
  a.poly([[388, 540], [450, 538], [448, 606], [420, 600], [398, 572]], mix(T.stoneLight, PAL.smog, 0.6), { w: 2.6 });
  // downpipe
  a.tube([[196, -10], [199, 180], [194, 360], [197, 540]], 8, mix(T.iron, PAL.teal, 0.3), { bands: 4 });
  a.tube(curve([197, 540], [198, 572], [222, 580], 5), 8, mix(T.iron, PAL.teal, 0.3), {});
  a.stain(226, 584, 16, 60, mix(PAL.teal, PAL.bone, 0.15), 0.4);

  // the alcove
  const arch = archPts(180, 420, 858, 646, 560, 10);
  const ring = archPts(154, 446, 858, 646, 532, 10);
  a.glaze([...ring, ...[...arch].reverse()], mix(T.stoneLight, PAL.smog, 0.35), 0.6, { amp: 2 });
  a.poly(arch, mix(T.night, PAL.tealDark, 0.25), { w: 3.4 });
  a.line(ring, { w: 2.4, opacity: 0.8 });
  const jo = [];
  for (let i = 1; i < 11; i += 1) jo.push([arch[i][0], arch[i][1], ring[i][0], ring[i][1]]);
  for (let yy = 690; yy < 850; yy += 42) jo.push([154, yy, 180, yy + a.j(2)], [420, yy + 6, 446, yy + 6 + a.j(2)]);
  a.segs(jo, { w: 1.8, opacity: 0.75 });
  // left reveal (we look into the niche from the right) and the back wall's lower courses
  a.poly([[182, 856], [182, 646], [196, 606], [222, 580], [228, 612], [218, 660], [216, 852]], mix(T.stoneDark, PAL.smog, 0.3), { w: 2, inkOpacity: 0.7 });
  a.courses(184, 600, 32, 250, { rowH: 30, bw: 40, density: 0.9, opacity: 0.5 });
  a.courses(220, 620, 196, 226, { rowH: 26, bw: 58, density: 0.6, opacity: 0.4, color: mix(PAL.smog, PAL.teal, 0.3) });
  a.flush();
  a.shadow([[216, 580], [416, 580], [418, 760], [216, 700]], 0.5);
  a.flush();
  // furnishings: switch box with a gauge, the charging hook on its cable, a shelf, a little picture
  const brassD = mix(PAL.brass, PAL.soot, 0.4);
  a.box(346, 606, 50, 62, mix(T.iron, PAL.teal, 0.2), { w: 2.4 });
  a.ell(371, 628, 14, 14, mix(PAL.bone, PAL.smog, 0.35), { w: 2 });
  a.segs([[371, 629, 380, 620], [356, 652, 386, 651], [362, 650, 370, 660]], { w: 1.8 });
  a.rivets(350, 610, 392, 610, 3, { r: 1.8 });
  a.dots([[386, 658, 2.6]], { color: PAL.amber, opacity: 0.95 });
  a.line([[371, 606], [372, 580], [368, 566]], { w: 2.4 });
  a.tube([[250, 694], [288, 696]], 5, brassD, { cap: true });
  a.box(240, 680, 14, 30, mix(T.iron, PAL.teal, 0.2), { w: 2, skew: 1.2 });
  a.tube(curve([288, 696], [322, 700], [314, 728], 6), 4, mix(PAL.brass, PAL.soot, 0.2), {});
  a.tube(curve([314, 728], [304, 742], [294, 730], 5), 3.4, mix(PAL.brass, PAL.soot, 0.2), {});
  a.line([...curve([368, 668], [372, 760], [330, 742], 7), ...curve([330, 742], [300, 730], [290, 700], 5)], { w: 2.8, color: mix(PAL.rust, PAL.soot, 0.3), amp: 1.4 });
  a.poly([[226, 778], [292, 775], [292, 785], [226, 788]], T.woodLight, { w: 2 });
  a.segs([[236, 787, 240, 806], [282, 785, 278, 804]], { w: 2 });
  a.box(238, 756, 16, 20, mix(PAL.teal, PAL.bone, 0.2), { w: 1.8, skew: 1 });
  a.poly([[264, 764], [270, 752], [280, 752], [286, 776], [262, 777]], mix(PAL.rust, PAL.ochre, 0.3), { w: 1.8 });
  a.box(360, 706, 36, 44, T.woodLight, { w: 2.2, skew: 1.5 });
  a.solid([[365, 712], [391, 711], [391, 745], [365, 745]], mix(PAL.bone, PAL.sepia, 0.4), { amp: 0.8 });
  a.solid([[369, 728], [378, 716], [387, 728]], mix(PAL.teal, PAL.soot, 0.3), { amp: 0.5 });
  a.dots([[378, 733, 4.2]], { color: mix(PAL.amber, PAL.sepiaDeep, 0.3) });
  // a folded blanket for a doormat
  a.poly([[236, 846], [404, 843], [414, 860], [228, 863]], mix(PAL.rust, PAL.soot, 0.35), { w: 2.2 });
  a.segs([[262, 847, 256, 861], [300, 846, 296, 861], [340, 845, 338, 860], [378, 845, 380, 859]], { w: 2.4, color: mix(PAL.ochre, PAL.soot, 0.3), opacity: 0.8 });
  const lad = mix(T.woodLight, PAL.smog, 0.3);
  a.tube([[52, 852], [78, 640], [96, 470]], 4.5, lad, {});
  a.tube([[112, 854], [128, 640], [140, 476]], 4.5, lad, {});
  const rungs = [];
  for (let k = 0; k < 9; k += 1) {
    const t = 0.06 + k * 0.105;
    rungs.push([52 + 44 * t + 3, 852 - 382 * t, 112 + 28 * t - 3, 854 - 378 * t + a.j(3)]);
  }
  a.segs(rungs, { w: 4, color: PAL.ink, opacity: 0.9 });
  a.segs(rungs.map(([x0, y0, x1, y1]) => [x0 + 2, y0 - 1, x1 - 2, y1 - 1]), { w: 1.6, color: lad, opacity: 0.9 });
  a.hatch(10, 20, 420, 330, { angle: 70, gap: 12, opacity: 0.26 });
  a.hatch(0, 620, 150, 230, { angle: 64, gap: 10, opacity: 0.25 });
  a.flush();
  a.raw('plain', radGrad('pilot', 386, 658, 46, [[0, PAL.amber, 0.5], [1, PAL.amber, 0]]) + `<circle cx="386" cy="658" r="46" fill="url(#pilot)"/>`);
  a.raw('plain', radGrad('winglow', 129, 284, 120, [[0, PAL.amber, 0.1], [1, PAL.amber, 0]]) + `<ellipse cx="129" cy="284" rx="100" ry="120" fill="url(#winglow)"/>`);
  a.shadow([[-10, -10], [400, -10], [380, 150], [-10, 210]], 0.45);
  a.shadow([[-10, 780], [150, 790], [150, 850], [-10, 850]], 0.35);
  a.flush();
}

// --- the footbridge -------------------------------------------------------------------------------
function bridge(a) {
  const iron = mix(T.iron, PAL.tealDark, 0.22);
  const ironL = mix(iron, PAL.rustLight, 0.3);
  // columns
  for (const [x, lean] of [[470, 3], [1130, -4]]) {
    a.girder(x, 544, x + lean, 842, 34, a.r(1) < 0.5 ? iron : mix(iron, PAL.rust, 0.2), { lattice: true, rivetGap: 22 });
    a.box(x - 27 + lean, 834, 56, 16, ironL, { w: 2.4 });
    a.box(x - 22, 540, 44, 15, ironL, { w: 2.4 });
    a.rivets(x - 20 + lean, 842, x + 22 + lean, 842, 4, { r: 2.2 });
  }
  // knee braces with ring spandrels
  a.tube(curve([486, 730], [498, 566], [650, 546], 9), 7.5, iron, { bands: 5 });
  a.tube(curve([1114, 726], [1104, 566], [956, 546], 9), 7.5, mix(iron, PAL.rust, 0.2), { bands: 4 });
  a.line(ellipsePts(513, 581, 22, 23, 14), { w: 3.6, closed: true, amp: 0.8, tension: 0.1 });
  a.line(ellipsePts(1087, 580, 23, 22, 14), { w: 3.6, closed: true, amp: 0.8, tension: 0.1 });
  a.segs([[497, 565, 529, 597], [529, 565, 497, 597], [1071, 564, 1103, 596], [1103, 564, 1071, 596]], { w: 2, opacity: 0.8 });
  a.flush();
  // deck girder, slightly cambered
  const top = [];
  const bot = [];
  for (let i = 0; i <= 8; i += 1) {
    const x = 426 + (742 * i) / 8;
    const c = Math.sin((i / 8) * Math.PI) * 5;
    top.push([x, 513 - c + a.j(1)]);
    bot.push([x, 541 - c * 0.6 + a.j(1)]);
  }
  a.poly([...top, ...[...bot].reverse()], iron, { w: 3, step: 60 });
  a.line(top.map(([x, y]) => [x, y + 6]), { w: 1.4, opacity: 0.6 });
  a.line(bot.map(([x, y]) => [x, y - 6]), { w: 1.4, opacity: 0.6 });
  const stiff = [];
  const riv = [];
  for (let x = 452; x < 1160; x += 54 + a.r(16)) {
    const c = Math.sin(((x - 426) / 742) * Math.PI) * 5;
    stiff.push([x, 519 - c, x + a.j(1.5), 535 - c * 0.6]);
    riv.push([x + 12, 527 - c * 0.8 + a.j(2), 2.2], [x + 30, 526 - c * 0.8 + a.j(2), 2]);
  }
  a.segs(stiff, { w: 2, opacity: 0.7 });
  a.dots(riv, { light: mix(PAL.rustLight, PAL.bone, 0.3) });
  // plank ends on top of the girder
  a.poly([...top.map(([x, y]) => [x, y - 8]), ...[...top].reverse()], mix(T.wood, PAL.smog, 0.3), { w: 2, step: 60 });
  const ends = [];
  for (let x = 440; x < 1160; x += 20 + a.r(8)) ends.push([x, 506 - Math.sin(((x - 426) / 742) * Math.PI) * 5, x + a.j(1), 513 - Math.sin(((x - 426) / 742) * Math.PI) * 5]);
  a.segs(ends, { w: 1.2, opacity: 0.55 });
  // cross-beam ends under the deck, and the hook the wire is snagged on
  for (const bx of [560, 660, 840, 940, 1040]) a.box(bx, 538, 15 + a.r(4), 11 + a.r(3), mix(iron, PAL.rust, 0.25), { w: 2, skew: 1.2 });
  a.line([[734, 540], [735, 552], [742, 556], [746, 549]], { w: 3, amp: 0.8 });
  a.stain(606, 542, 12, 44, mix(PAL.rust, PAL.soot, 0.3), 0.5);
  a.stain(900, 542, 10, 30, mix(PAL.rust, PAL.soot, 0.3), 0.5);

  // railing: no two posts alike
  const posts = [434, 498, 568, 636, 708, 772, 842, 906, 978, 1038, 1102, 1160];
  const tops = [];
  for (const px of posts) {
    const c = Math.sin(((px - 426) / 742) * Math.PI) * 5;
    const lean = a.j(4);
    const ty = 432 - c + a.j(4);
    const wd = 3.4 + a.r(1.6);
    a.poly([[px - wd, 506 - c], [px - wd + lean, ty], [px + wd + lean, ty + a.j(1)], [px + wd, 506 - c]], a.r(1) < 0.4 ? mix(iron, PAL.rust, 0.3) : iron, { w: 2, amp: 1 });
    if (a.r(1) < 0.6) a.dots([[px + lean, ty - 5, 4.2 + a.r(1.6)]], { color: PAL.ink, light: mix(PAL.rustLight, PAL.bone, 0.3) });
    tops.push([px + lean, ty, c]);
  }
  for (let i = 0; i < tops.length - 1; i += 1) {
    const [x0, y0, c0] = tops[i];
    const [x1, y1] = tops[i + 1];
    const broken = i === 6;
    if (!broken) a.line(cablePts(x0, y0 + 2, x1, y1 + 2, a.j(1.6), 2), { w: 4.6, amp: 0.9 });
    else a.line([[x0, y0 + 2], [x0 + 30, y0 + 9], [x0 + 44, y0 + 26]], { w: 4.2, amp: 1 }); // a rail that has let go at one end
    a.line(cablePts(x0, y0 + 40 + a.j(3), x1, y1 + 40 + a.j(3), a.j(2), 2), { w: 2.6, amp: 0.9, opacity: 0.9 });
    a.line(cablePts(x0, 498 - c0 + a.j(2), x1, 498 - c0 + a.j(2), a.j(1.5), 2), { w: 2, amp: 0.9, opacity: 0.85 });
    const bay = [];
    if (i === 2 || i === 8) {
      bay.push([x0 + 4, y0 + 42, x1 - 4, 496 - c0], [x0 + 4, 496 - c0, x1 - 4, y1 + 42]);
    } else {
      const nb = 3 + Math.floor(a.r(2));
      for (let k = 1; k <= nb; k += 1) {
        if (a.r(1) < 0.12) continue;
        const bx = x0 + ((x1 - x0) * k) / (nb + 1);
        bay.push([bx + a.j(2), y0 + 41 + a.j(2), bx + a.j(5), 497 - c0]);
      }
    }
    a.segs(bay, { w: 1.7, opacity: 0.85 });
  }
  // a rag left to dry
  a.poly([[990, 436], [1018, 434], [1022, 470], [1010, 488], [996, 468]], mix(PAL.bone, PAL.sepiaDeep, 0.55), { w: 1.8 });
  a.segs([[1000, 444, 1002, 470], [1010, 442, 1012, 476]], { w: 1.2, opacity: 0.5 });
  a.flush();
  a.shadow([[492, 546], [1108, 546], [1108, 570], [492, 572]], 0.32);
  a.flush({ softLevel: 1 });
}

// --- quay floor -----------------------------------------------------------------------------------
const GRATE = { tl: [988, 943], tr: [1102, 942], br: [1115, 990], bl: [975, 991] };

function floor(a) {
  const base = mix(mix(PAL.smog, PAL.tealDark, 0.45), PAL.soot, 0.12);
  a.fill([[-12, 849], [440, 848], [446, 845], [1150, 844], [1156, 848], [1934, 849], [1934, 1094], [-12, 1094]], base, { amp: 1.5 });
  // slab tints
  const rows = [858, 880, 906, 938, 978, 1026, 1094];
  const tints = [T.stoneWarm, T.stoneDark, mix(PAL.teal, PAL.smog, 0.5), mix(PAL.rust, PAL.smog, 0.6), T.stoneLight];
  const joints = [];
  for (let i = 0; i < rows.length - 1; i += 1) {
    const y0 = rows[i];
    const y1 = rows[i + 1];
    const gap = 74 + i * 30;
    let x = -a.r(gap);
    while (x < W + 20) {
      const w = gap * (0.7 + a.r(0.7));
      const sk = ((x - 960) / 960) * (y1 - y0) * 0.25;
      const inGrate = x + w > 962 && x < 1128 && y1 > 936 && y0 < 996;
      if (!inGrate) {
        joints.push([x, y0, x + sk + a.j(2), y1]);
        if (a.r(1) < 0.5) {
          const tint = tints[Math.floor(a.r(tints.length))];
          a.glaze([[x + 3, y0 + 2], [x + w - 3, y0 + 2], [x + w + sk - 3, y1 - 2], [x + sk + 3, y1 - 2]], tint, 0.22 + a.r(0.22), { amp: 3 });
        }
      }
      x += w;
    }
  }
  a.glaze([[-10, 858], [1930, 858], [1930, 884], [-10, 886]], T.stoneLight, 0.14, { amp: 5 });
  // the worn way between the alcove and the lamp
  a.glaze([[280, 878], [900, 872], [1580, 884], [1600, 930], [900, 944], [300, 930]], T.stoneLight, 0.16, { amp: 10 });
  // kerb along the canal
  a.poly([[440, 838], [1152, 836], [1156, 857], [436, 859]], mix(T.stoneLight, PAL.smog, 0.3), { w: 2.6 });
  const kj = [];
  for (let x = 500; x < 1140; x += 70 + a.r(50)) kj.push([x, 839, x + a.j(3), 857]);
  a.segs(kj, { w: 1.6, opacity: 0.7 });
  a.line([[444, 846], [1150, 844]], { w: 1.2, opacity: 0.4 });
  // mooring ring on the kerb
  a.line(ellipsePts(812, 858, 10, 5, 10), { w: 2.6, closed: true, amp: 0.6, tension: 0.1 });
  a.dots([[812, 852, 3.4]], { light: mix(PAL.rustLight, PAL.bone, 0.3) });
  // courses and joints
  for (const y of rows.slice(1, -1)) {
    if (y === 978) {
      a.line([[-10, y + 2], [480, y], [966, y - 1]], { w: 1.7, opacity: 0.65 });
      a.line([[1124, y - 1], [1500, y], [1930, y + 2]], { w: 1.7, opacity: 0.65 });
    } else if (y === 938) {
      a.line([[-10, y + 2], [480, y], [978, y - 1]], { w: 1.7, opacity: 0.65 });
      a.line([[1110, y - 1], [1500, y], [1930, y + 2]], { w: 1.7, opacity: 0.65 });
    } else a.line([[-10, y + 2], [640, y - 1], [1280, y], [1930, y + 2]], { w: 1.6, opacity: 0.6 });
  }
  a.segs(joints, { w: 1.6, opacity: 0.6 });
  // cracks, chipped corners
  a.line([[610, 884], [640, 902], [632, 924], [668, 946], [660, 972]], { w: 1.4, amp: 3, opacity: 0.6 });
  a.line([[1330, 940], [1356, 962], [1344, 990], [1372, 1020]], { w: 1.4, amp: 3, opacity: 0.6 });
  a.line([[236, 950], [270, 966], [262, 992]], { w: 1.3, amp: 3, opacity: 0.55 });
  // puddles
  for (const [px, py, rx, ry] of [[716, 962, 78, 11], [1286, 904, 58, 7], [1206, 1046, 120, 15], [352, 916, 54, 6], [1040, 1004, 64, 7]]) {
    a.glaze(ellipsePts(px, py, rx, ry, 12, a.r(3)), mix(PAL.ink, PAL.tealDark, 0.3), 0.6, { amp: 3, tension: 0.1 });
    a.line(curve([px - rx * 0.8, py + ry * 0.2], [px, py + ry * 1.2], [px + rx * 0.8, py + ry * 0.1], 6), { w: 1.2, opacity: 0.5 });
    a.segs([[px - rx * 0.4, py - ry * 0.2, px + rx * 0.1, py - ry * 0.3], [px + rx * 0.2, py + ry * 0.1, px + rx * 0.5, py]], { w: 1.6, color: mix(PAL.sepia, PAL.teal, 0.4), opacity: 0.45 });
  }
  // moss where wall meets floor
  for (const [mx, mw] of [[40, 90], [150, 40], [430, 30], [1210, 70], [1420, 50], [1660, 60]]) a.glaze([[mx, 850], [mx + mw * 0.5, 842], [mx + mw, 851], [mx + mw * 0.8, 866], [mx + mw * 0.2, 868]], mix(PAL.teal, PAL.tealDark, 0.3), 0.5, { amp: 4 });

  // the drain grate, exactly over r1.grate
  const { tl, tr, br, bl } = GRATE;
  a.glaze([[tl[0] - 22, tl[1] - 10], [tr[0] + 22, tr[1] - 10], [br[0] + 30, br[1] + 12], [bl[0] - 30, bl[1] + 12]], mix(PAL.ink, PAL.tealDark, 0.3), 0.4, { amp: 6 });
  a.poly([[tl[0] - 9, tl[1] - 5], [tr[0] + 9, tr[1] - 5], [br[0] + 11, br[1] + 6], [bl[0] - 11, bl[1] + 6]], mix(T.stoneLight, PAL.smog, 0.35), { w: 2.4 });
  a.flush();
  a.solid([tl, tr, br, bl], T.night, { amp: 1 });
  a.line([tl, tr, br, bl], { w: 3.2, closed: true, amp: 1 });
  const barC = mix(T.ironLight, PAL.smog, 0.25);
  for (let k = 1; k <= 7; k += 1) {
    const t = k / 8;
    const p0 = [tl[0] + (tr[0] - tl[0]) * t + a.j(1), tl[1] + 1];
    const p1 = [bl[0] + (br[0] - bl[0]) * t + a.j(1.5), bl[1] - 1];
    a.line([p0, p1], { w: 6.2, amp: 0.8, opacity: 1 });
    a.line([[p0[0] - 0.6, p0[1] + 1], [p1[0] - 0.8, p1[1] - 1]], { w: 3, color: barC, amp: 0.8, opacity: 0.95 });
  }
  a.dots([[tl[0] - 3, tl[1] - 1, 2.4], [tr[0] + 3, tr[1] - 1, 2.4], [br[0] + 4, br[1] + 1, 2.8], [bl[0] - 4, bl[1] + 1, 2.8]], { light: mix(PAL.rustLight, PAL.bone, 0.3) });
  a.stain(1046, 996, 60, 30, mix(PAL.ink, PAL.tealDark, 0.3), 0.4);
  a.flush();

  // contact shadows, and the floor falling into dark toward us
  a.shadow([[-10, 852], [436, 850], [436, 876], [-10, 884]], 0.42);
  a.shadow([[1160, 852], [1930, 854], [1930, 880], [1160, 878]], 0.42);
  a.shadow([[440, 858], [500, 858], [520, 872], [440, 874]], 0.4);
  a.shadow([[1100, 856], [1160, 856], [1166, 870], [1090, 872]], 0.4);
  a.shadow([[1500, 868], [1650, 866], [1670, 884], [1490, 886]], 0.5);
  a.flush({ softLevel: 1 });
  a.raw('plain', linGrad('floordark', 0, 960, 0, 1080, [[0, PAL.ink, 0], [1, PAL.ink, 0.5]]) + `<rect x="0" y="960" width="${W}" height="120" fill="url(#floordark)"/>`);
  a.raw('plain', linGrad('floorL', 0, 0, 260, 0, [[0, PAL.ink, 0.4], [1, PAL.ink, 0]]) + `<rect x="0" y="862" width="260" height="218" fill="url(#floorL)"/>`);
  a.flush();
}

// --- things left on the quay: barrels and a crate by the stair wall, a bollard on the kerb --------
function clutter(a) {
  const barrel = (x, y0, y1, w, col) => {
    const m = (y0 + y1) / 2;
    a.poly([[x, y0], [x + w, y0 + a.j(2)], [x + w + 6, m], [x + w, y1], [x, y1 + a.j(2)], [x - 6, m]], col, { w: 2.6, tension: 0.3 });
    a.solid(ellipsePts(x + w / 2, y0 + 1, w / 2 - 1, 5, 10), mix(col, PAL.soot, 0.45), { amp: 0.6, tension: 0.1 });
    a.line(ellipsePts(x + w / 2, y0 + 1, w / 2 - 1, 5, 10), { w: 1.8, closed: true, amp: 0.6, tension: 0.1 });
    const hoops = [];
    for (const t of [0.2, 0.5, 0.8]) hoops.push(curve([x - 4, y0 + (y1 - y0) * t], [x + w / 2, y0 + (y1 - y0) * t + 7], [x + w + 4, y0 + (y1 - y0) * t], 5));
    for (const h of hoops) a.line(h, { w: 3.2, amp: 0.6 });
    const st = [];
    for (let k = 1; k < 5; k += 1) st.push([x + (w * k) / 5, y0 + 6, x + (w * k) / 5 + a.j(2), y1 - 3]);
    a.segs(st, { w: 1.2, opacity: 0.5 });
  };
  barrel(1222, 776, 858, 50, mix(T.wood, PAL.rust, 0.25));
  barrel(1280, 792, 860, 44, mix(T.wood, PAL.teal, 0.2));
  a.box(1236, 742, 44, 36, mix(T.woodLight, PAL.smog, 0.35), { w: 2.4 });
  a.segs([[1238, 744, 1278, 776], [1278, 744, 1238, 776], [1238, 760, 1280, 759]], { w: 1.6, opacity: 0.7 });
  // bollard with a rope end
  a.poly([[944, 852], [948, 822], [942, 812], [946, 804], [972, 803], [976, 812], [970, 822], [974, 852]], mix(T.iron, PAL.tealDark, 0.3), { w: 2.6, tension: 0.4 });
  a.line(curve([946, 812], [959, 818], [974, 811], 4), { w: 1.6, opacity: 0.7 });
  a.line(curve([948, 828], [960, 836], [972, 828], 4), { w: 3.4, color: mix(PAL.ochre, PAL.soot, 0.45), amp: 0.8 });
  a.line([[972, 830], [996, 846], [1020, 852], [1034, 847]], { w: 3.2, color: mix(PAL.ochre, PAL.soot, 0.45), amp: 1.4 });
  a.hatch(1222, 790, 110, 66, { angle: 80, gap: 7, opacity: 0.3 });
  a.flush();
}

// --- the great lamp ---------------------------------------------------------------------------------
function lamp(a) {
  // verdigris-tinged iron, so the lamp stands apart from the rust-brown stair behind it
  const iron = mix(mix(PAL.tealDark, PAL.smog, 0.4), PAL.soot, 0.15);
  const ironL = mix(iron, PAL.teal, 0.55);
  // base
  a.poly([[1526, 876], [1616, 873], [1612, 856], [1530, 858]], ironL, { w: 2.8 });
  a.poly([[1538, 858], [1604, 856], [1594, 812], [1586, 774], [1557, 775], [1550, 812]], iron, { w: 2.8 });
  a.segs([[1554, 852, 1562, 782], [1570, 854, 1571, 780], [1588, 852, 1581, 782]], { w: 1.5, opacity: 0.6 });
  a.poly([[1550, 776], [1593, 774], [1592, 762], [1551, 763]], ironL, { w: 2.2 });
  // shaft
  a.poly([[1561, 764], [1583, 763], [1580, 520], [1578, 268], [1565, 268], [1563, 520]], iron, { w: 2.8, step: 70 });
  a.line([[1567, 750], [1568, 520], [1569, 280]], { w: 1.6, color: mix(PAL.bone, PAL.teal, 0.4), opacity: 0.45 });
  for (const [cy, hw] of [[640, 15], [452, 13], [300, 11]]) a.poly([[1572 - hw, cy], [1572 + hw, cy - 1], [1572 + hw - 1, cy + 11], [1572 - hw + 1, cy + 12]], ironL, { w: 2 });
  a.rivets(1558, 868, 1606, 866, 4, { r: 2.4 });
  // lamplighter's crossbar, finial
  a.tube([[1545, 338], [1600, 335]], 3.2, iron, { cap: true });
  a.dots([[1543, 338, 4.6], [1602, 335, 4.4]], { light: mix(PAL.rustLight, PAL.bone, 0.3) });
  a.ell(1571, 258, 9, 11, ironL, { w: 2.2 });
  a.line([[1571, 247], [1572, 226]], { w: 3 });
  a.dots([[1572, 224, 3]], {});
  // swan-neck arm with a scroll under it
  a.tube([[1568, 372], [1554, 326], [1524, 296], [1490, 286], [1460, 294], [1444, 320], [1440, 376]], 5.5, iron, {});
  const scroll = [[1562, 430], [1548, 396], [1528, 366]];
  for (let k = 0; k <= 14; k += 1) {
    const ang = -0.9 - k * 0.42;
    const rad = 22 - k * 1.25;
    scroll.push([1506 + Math.cos(ang) * rad, 352 + Math.sin(ang) * rad]);
  }
  a.line(scroll, { w: 3.6, amp: 0.7, tension: 0.15 });
  a.line(curve([1563, 396], [1540, 372], [1524, 338], 5), { w: 2.2, amp: 0.7 });
  a.dots([[1440, 380, 4]], {});
  a.chain([[1440, 386], [1440, 482]], { size: 8.5, w: 2.2 });
  // the feed cable, slung along the arm and down to the shade
  a.line([[1566, 300], [1540, 284], [1500, 274], [1462, 280], [1438, 304], [1432, 360], [1434, 420], [1432, 484]], { w: 1.7, amp: 1.6, opacity: 0.85, color: mix(PAL.ink, PAL.rust, 0.25) });
  a.segs([[1512, 270, 1514, 292], [1452, 284, 1466, 300], [1428, 372, 1446, 372]], { w: 2.4, opacity: 0.9 });
  // junction box at the foot, conduit running off toward the arch
  a.box(1596, 792, 30, 40, mix(T.iron, PAL.teal, 0.3), { w: 2.2, skew: 1.5 });
  a.rivets(1600, 797, 1622, 797, 2, { r: 1.8 });
  a.segs([[1604, 812, 1618, 811], [1604, 820, 1618, 819]], { w: 1.4, opacity: 0.7 });
  a.line([[1586, 800], [1596, 804]], { w: 3 });
  a.line([[1626, 814], [1680, 822], [1740, 808], [1778, 780], [1784, 700]], { w: 2.8, amp: 2, color: mix(PAL.ink, PAL.rust, 0.2) });
  a.dots([[1680, 822, 3], [1742, 807, 3]], {});

  // pendant shade: verdigris enamel, chipped, with the empty socket under it
  const shadeC = mix(T.verdigris, PAL.smog, 0.12);
  a.poly([[1427, 498], [1430, 484], [1451, 483], [1455, 498]], mix(PAL.brass, PAL.soot, 0.35), { w: 2.2, amp: 1 });
  a.poly([[1421, 498], [1460, 497], [1478, 518], [1500, 546], [1505, 556], [1375, 558], [1380, 546], [1402, 518]], shadeC, { w: 2.8, amp: 1.2, fillAmp: 1.5 });
  a.poly([[1373, 554], [1507, 552], [1508, 562], [1372, 564]], mix(shadeC, PAL.soot, 0.35), { w: 2.2, amp: 1, fillAmp: 1.2 });
  a.segs([[1432, 500, 1404, 552], [1441, 500, 1441, 552], [1450, 500, 1478, 551]], { w: 1.3, opacity: 0.5 });
  a.line([[1414, 512], [1398, 532], [1386, 548]], { w: 2.2, color: mix(PAL.bone, PAL.teal, 0.3), opacity: 0.55, amp: 1 });
  a.glaze([[1462, 520], [1484, 526], [1494, 546], [1470, 548]], mix(PAL.rust, PAL.soot, 0.2), 0.7, { amp: 2 });
  a.glaze([[1396, 536], [1410, 534], [1408, 550], [1392, 550]], mix(PAL.rust, PAL.soot, 0.2), 0.6, { amp: 2 });
  a.flush();
  a.solid(ellipsePts(1440, 562, 58, 5.5, 14), T.night, { amp: 0.6, tension: 0.1 });
  a.poly([[1429, 560], [1451, 560], [1452, 580], [1428, 580]], mix(PAL.bone, PAL.smog, 0.3), { w: 2, amp: 0.8, fillAmp: 1 });
  a.solid([[1426, 577], [1454, 577], [1453, 587], [1427, 587]], mix(PAL.brass, PAL.soot, 0.3), { amp: 0.8 });
  a.line([[1426, 577], [1454, 577], [1453, 587], [1427, 587]], { w: 1.8, closed: true, amp: 0.7 });
  a.solid(ellipsePts(1440, 588, 9, 3.2, 10), PAL.ink, { amp: 0.4, tension: 0.1 });
  a.segs([[1433, 570, 1447, 570]], { w: 1.2, opacity: 0.6 });
  a.flush();
}

// --- last touches: sky light caught on top edges, a sheen on the quay ------------------------------
function lights(a) {
  const pale = mix(PAL.bone, PAL.sepia, 0.4);
  a.glaze([[520, 872], [1380, 868], [1420, 950], [900, 968], [480, 952]], mix(PAL.sepia, PAL.teal, 0.45), 0.13, { amp: 12 });
  a.line([[446, 838], [800, 836], [1148, 836]], { w: 1.8, color: pale, opacity: 0.4 });
  a.line([[436, 503], [800, 498], [1160, 503]], { w: 1.6, color: pale, opacity: 0.38 });
  a.line([[440, 429], [640, 426], [840, 424]], { w: 1.4, color: pale, opacity: 0.4 });
  a.line([[910, 424], [1040, 427], [1158, 430]], { w: 1.4, color: pale, opacity: 0.4 });
  a.line([[1150, 396], [1246, 392]], { w: 1.6, color: pale, opacity: 0.4 });
  a.line([[1320, 388], [1500, 386], [1700, 382]], { w: 1.6, color: pale, opacity: 0.4 });
  a.line([[500, 630], [800, 628], [1100, 627]], { w: 1.4, color: pale, opacity: 0.3 });
  a.line([[1700, 306], [1846, 303]], { w: 1.4, color: pale, opacity: 0.35 });
  a.line([[1568, 760], [1569, 600]], { w: 1.4, color: pale, opacity: 0.3 });
  a.line([[1532, 856], [1610, 854]], { w: 1.4, color: pale, opacity: 0.35 });
  a.line([[2, 588], [440, 583]], { w: 1.5, color: pale, opacity: 0.3 });
  a.flush();
}

// --- whole midground -----------------------------------------------------------------------------
function mid() {
  const a = new Art(21);
  farBank(a);
  rightWall(a);
  leftWall(a);
  bridge(a);
  floor(a);
  clutter(a);
  lamp(a);
  lights(a);
  return doc(W, H, a.svg(), { tone: 2 });
}

// --- foreground silhouette (2080 wide; the screen shows x 80..2000) -------------------------------
function fore() {
  const a = new Art(31);
  const FW = 2080;
  const dark = mix(T.night, PAL.soot, 0.3);
  const dark2 = mix(PAL.soot, PAL.tealDark, 0.35);
  const rim = mix(PAL.teal, PAL.smog, 0.4);
  // eaves in the top corners
  a.poly([[-12, -12], [350, -12], [300, 26], [170, 58], [96, 150], [-12, 214]], dark, { w: 3 });
  a.segs([[20, 30, 260, 16], [14, 80, 150, 50], [30, 130, 90, 110]], { w: 1.6, color: rim, opacity: 0.4 });
  a.poly([[2092, -12], [1740, -12], [1800, 30], [1950, 66], [2020, 160], [2092, 236]], dark, { w: 3 });
  a.segs([[2060, 40, 1830, 18], [2066, 110, 1960, 76]], { w: 1.6, color: rim, opacity: 0.4 });
  // cables
  const cab = (x0, y0, x1, y1, sag, r) => {
    const pts = cablePts(x0, y0, x1, y1, sag, 16);
    a.tube(pts, r, dark, { shade: false, light: rim, w: 1.6 });
    return pts;
  };
  const c1 = cab(120, 36, 2010, 56, 150, 4.2);
  cab(250, 4, 1560, -16, 104, 3);
  const c3 = cab(800, -18, 1990, 80, 118, 3.4);
  cab(40, 126, 1120, -14, 58, 2);
  // insulators and things hung on the cables
  for (const [pts, i] of [[c1, 4], [c1, 12], [c3, 9]]) {
    const [x, y] = pts[i];
    a.poly([[x - 7, y + 3], [x + 7, y + 3], [x + 9, y + 12], [x + 5, y + 24], [x - 5, y + 24], [x - 9, y + 12]], dark2, { w: 2 });
    a.segs([[x - 8, y + 12, x + 8, y + 12], [x - 6, y + 18, x + 6, y + 18]], { w: 1.4, color: rim, opacity: 0.5 });
  }
  const [lx, ly] = c1[9];
  a.line([[lx, ly], [lx + 4, ly + 30], [lx - 6, ly + 52], [lx + 8, ly + 60], [lx + 12, ly + 50]], { w: 2.2, amp: 2 });
  const [rx, ry] = c1[6];
  a.poly([[rx - 4, ry + 2], [rx + 22, ry + 6], [rx + 18, ry + 44], [rx + 6, ry + 30], [rx - 2, ry + 48]], mix(dark2, PAL.rust, 0.25), { w: 1.8 });
  // chain and hook from the right eave
  a.chain([[1994, 150], [1990, 300]], { size: 10, w: 2.6 });
  a.line(curve([1990, 300], [1976, 344], [2000, 340], 6), { w: 5, amp: 1 });
  // downpipe on the left with the dripping outfall at the bottom corner
  a.tube([[82, 150], [88, 480], [78, 760], [84, 930]], 26, dark2, { bands: 4, light: rim, w: 3 });
  a.tube([...curve([84, 930], [82, 984], [126, 984], 7)], 25, dark2, { light: rim, w: 3 });
  a.ell(129, 984, 7, 26, PAL.ink, { w: 3 });
  a.line(curve([125, 959], [137, 984], [125, 1009], 6), { w: 2, color: rim, opacity: 0.6 });
  a.stain(128, 1010, 16, 26, mix(PAL.teal, PAL.bone, 0.2), 0.5);
  a.dots([[131, 1026, 3.2], [133, 1042, 2.6], [130, 1058, 2.2]], { color: mix(PAL.teal, PAL.bone, 0.35), opacity: 0.85 });
  for (const by of [300, 620, 880]) a.box(46, by, 78, 16, dark, { w: 2.4, skew: 2 });
  // bottom lip of the quay with a bent railing at the right
  const lip = [[-12, 1094]];
  for (let x = -12; x <= FW + 12; x += 80) lip.push([x, 1056 + a.j(7) + (x < 460 ? -8 : 0)]);
  lip.push([FW + 12, 1094]);
  a.poly(lip, dark, { w: 3, step: 60 });
  a.segs([[0, 1066, 300, 1060], [520, 1070, 900, 1066], [1180, 1068, 1500, 1064]], { w: 1.6, color: rim, opacity: 0.35 });
  a.glaze([[100, 1050], [400, 1046], [440, 1062], [380, 1078], [90, 1076]], mix(PAL.teal, PAL.smog, 0.3), 0.35, { amp: 4 });
  const railPts = [[1560, 1052], [1700, 1040], [1850, 1047], [1980, 1036], [2090, 1040]];
  a.line(railPts, { w: 7, amp: 2 });
  a.line(railPts.map(([x, y]) => [x, y - 3]), { w: 1.4, color: rim, opacity: 0.5 });
  for (const [x, y] of railPts.slice(0, 4)) {
    a.line([[x, y], [x + a.j(4), 1090]], { w: 6, amp: 1 });
    a.dots([[x, y - 4, 6]], { color: PAL.ink });
  }
  // weeds in the cracks
  const weeds = [];
  for (const wx of [520, 548, 1210, 1236, 1262, 980]) weeds.push([wx, 1060, wx + a.j(10), 1034 + a.r(10)], [wx + 6, 1060, wx + 12 + a.j(8), 1040 + a.r(8)]);
  a.segs(weeds, { w: 2.2, color: dark, opacity: 0.95 });
  return doc(FW, H, a.svg(), { tone: 3 });
}

// --- props ------------------------------------------------------------------------------------------
function props(dir) {
  const out = {};
  // copper wire coil snagged under the deck
  {
    const a = new Art(41);
    const copper = mix(PAL.copper, PAL.amber, 0.2);
    let s = '';
    const loops = [[733, 584, 30, 27, -8], [739, 588, 31, 25, 6], [735, 580, 27, 29, 14], [741, 583, 29, 24, -16], [736, 590, 26, 22, 2]];
    for (const [cx, cy, rx, ry, rot] of loops) {
      const d = wobblyPath(ellipsePts(cx, cy, rx, ry, 12), { seed: a.s(), amp: 1.4, closed: true, tension: 0.1 });
      s += `<g transform="rotate(${rot} ${cx} ${cy})"><path d="${d}" fill="none" stroke="${PAL.ink}" stroke-width="6.2" opacity="0.92"/><path d="${d}" fill="none" stroke="${a.r(1) < 0.5 ? copper : PAL.copper}" stroke-width="3.3"/></g>`;
    }
    a.raw('ink', s);
    // highlights, tie, the snagged loop and a trailing end
    a.line(curve([712, 570], [724, 558], [742, 556], 5), { w: 1.6, color: PAL.amberPale, opacity: 0.8, amp: 0.6 });
    a.line(curve([758, 600], [752, 610], [742, 613], 4), { w: 1.4, color: PAL.amberPale, opacity: 0.6, amp: 0.6 });
    a.line([[736, 558], [738, 546], [744, 546], [744, 556]], { w: 5.4, amp: 0.6 });
    a.line([[736, 558], [738, 546], [744, 546], [744, 556]], { w: 2.8, color: copper, amp: 0.6, opacity: 1 });
    a.line([[706, 584], [716, 586]], { w: 6, amp: 0.5 });
    a.line([[757, 604], [766, 612], [762, 620], [768, 616]], { w: 5, amp: 0.8 });
    a.line([[757, 604], [766, 612], [762, 620], [768, 616]], { w: 2.4, color: copper, amp: 0.8, opacity: 1 });
    out.wire = propJob(dir, 'wire', a.svg(), { x: 690, y: 520, w: 92, h: 104 }, { tone: 1 });
  }
  // the glint down between the grate bars
  {
    const a = new Art(43);
    const pale = mix(PAL.bone, PAL.brass, 0.25);
    a.line(curve([1022, 972], [1038, 958], [1058, 970], 6), { w: 3.4, color: mix(PAL.brass, PAL.bone, 0.35), amp: 0.6, opacity: 0.85 });
    a.solid([[1037, 954], [1039.4, 962], [1047, 964], [1039.4, 966], [1037, 974], [1034.6, 966], [1027, 964], [1034.6, 962]], pale, { amp: 0.3, tension: 0.9 });
    a.dots([[1037, 964, 2.2]], { color: PAL.paper });
    a.dots([[1054, 969, 1.6]], { color: pale, opacity: 0.8 });
    const body = radGrad('glintg', 1038, 964, 20, [[0, PAL.bone, 0.45], [1, PAL.bone, 0]]) + `<circle cx="1038" cy="964" r="20" fill="url(#glintg)"/>` + a.svg();
    out['grate-glint'] = propJob(dir, 'grate-glint', body, { x: 1014, y: 944, w: 52, h: 40 });
  }
  const bulbPts = [[1433, 587], [1431, 596], [1423, 606], [1420, 617], [1425, 629], [1440, 636], [1455, 629], [1460, 617], [1457, 606], [1449, 596], [1447, 587]];
  // unlit bulb seated in the socket
  {
    const a = new Art(45);
    a.solid(bulbPts, mix(PAL.soot, PAL.teal, 0.45), { amp: 0.6, opacity: 0.9, tension: 0.2 });
    a.line(bulbPts, { w: 2.2, amp: 0.6, tension: 0.2 });
    a.line(curve([1429, 606], [1425, 616], [1429, 626], 4), { w: 2, color: mix(PAL.bone, PAL.teal, 0.3), opacity: 0.7, amp: 0.4 });
    a.segs([[1436, 596, 1436, 612], [1444, 596, 1444, 612], [1436, 612, 1440, 616], [1440, 616, 1444, 612]], { w: 1.2, opacity: 0.8 });
    a.solid([[1431, 582], [1449, 582], [1448, 590], [1432, 590]], mix(PAL.brass, PAL.soot, 0.25), { amp: 0.5 });
    a.segs([[1432, 585, 1448, 585], [1432, 588, 1448, 588]], { w: 1.1, opacity: 0.8 });
    out['lamp-bulb'] = propJob(dir, 'lamp-bulb', a.svg(), { x: 1410, y: 574, w: 60, h: 68 }, { tone: 1 });
  }
  // the same bulb lit, with its halo and the warm underside of the shade
  {
    const a = new Art(47);
    const warmInk = mix(PAL.rust, PAL.amber, 0.25);
    let body = radGrad('halo', 1440, 600, 110, [[0, PAL.amberPale, 0.75], [0.25, PAL.amber, 0.5], [0.6, PAL.amber, 0.16], [1, PAL.amber, 0]]) + `<circle cx="1440" cy="600" r="110" fill="url(#halo)"/>`;
    // lit inside of the shade and a warm lip on its rim
    a.fill(ellipsePts(1440, 561, 60, 6.5, 14), PAL.amberPale, { amp: 0.8, tension: 0.1 });
    a.flush({ fillKind: 'haze' });
    a.line([[1378, 557], [1440, 558], [1504, 556]], { w: 2.4, color: PAL.amber, opacity: 0.8, amp: 0.8 });
    a.solid([[1429, 562], [1451, 562], [1452, 580], [1428, 580]], mix(PAL.amberPale, PAL.bone, 0.4), { amp: 0.6 });
    a.solid([[1427, 578], [1453, 578], [1452, 588], [1428, 588]], mix(PAL.brass, PAL.amber, 0.4), { amp: 0.6 });
    a.solid(bulbPts, PAL.amberPale, { amp: 0.6, tension: 0.2 });
    a.solid(ellipsePts(1440, 614, 11, 13, 10), mix(PAL.paper, PAL.amberPale, 0.3), { amp: 0.5, tension: 0.1 });
    a.line(bulbPts, { w: 2, amp: 0.6, color: warmInk, tension: 0.2, opacity: 0.85 });
    a.segs([[1436, 598, 1437, 612], [1444, 598, 1443, 612]], { w: 1.2, color: warmInk, opacity: 0.7 });
    // a few hand-drawn rays
    const rays = [];
    for (let k = 0; k < 9; k += 1) {
      const ang = Math.PI * (0.08 + (k / 8) * 0.84);
      const r0 = 34 + a.r(6);
      const r1 = r0 + 12 + a.r(14);
      rays.push([1440 + Math.cos(ang) * r0, 612 + Math.sin(ang) * r0, 1440 + Math.cos(ang) * r1, 612 + Math.sin(ang) * r1]);
    }
    a.segs(rays, { w: 1.8, color: PAL.amberPale, opacity: 0.55 });
    body += a.svg();
    out['lamp-lit'] = propJob(dir, 'lamp-lit', body, { x: 1330, y: 490, w: 220, h: 220 });
  }
  return out;
}

export function build(dir) {
  return {
    layers: {
      'sky.png': { svg: citySky({ seed: 3, shift: 0, moonX: 1010 }), width: 2080, height: H },
      'mid.png': { svg: mid(), width: W, height: H },
      'fore.png': { svg: fore(), width: 2080, height: H },
    },
    props: props(dir),
  };
}

export { f, group };
