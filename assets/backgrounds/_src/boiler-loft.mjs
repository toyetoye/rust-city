// R3 boiler-loft: rough inked greybox wash, indoors. Geometry follows src/rooms/boilerLoft.ts.
// The "sky" layer is the soot-streaked skylight with the city's glow behind it, plus the dim far wall.
import { PAL, T, Art, mix, doc, linGrad, radGrad, group, curve, cablePts, ellipsePts, propJob, wobblyPath, f } from './lib.mjs';

const W = 1920;
const H = 1080;

function sky() {
  const SW = 2080;
  const a = new Art(81);
  const wallTop = mix(PAL.soot, PAL.tealDark, 0.3);
  let body = linGrad('r3wall', 0, 0, 0, H, [[0, mix(PAL.ink, PAL.soot, 0.6)], [0.45, wallTop], [0.7, mix(wallTop, PAL.smog, 0.25)], [1, mix(PAL.ink, PAL.soot, 0.5)]]) + `<rect x="0" y="0" width="${SW}" height="${H}" fill="url(#r3wall)"/>`;
  // the glass
  const P = [[250, 56], [1850, 48], [1796, 412], [300, 420]];
  const clip = wobblyPath(P, { seed: 5, amp: 2, closed: true });
  body += `<defs><clipPath id="skyl"><path d="${clip}"/></clipPath></defs>`;
  body += radGrad('glassg', 1060, 330, 900, [[0, mix(PAL.sepia, PAL.paper, 0.2)], [0.45, mix(PAL.sepia, PAL.sepiaDeep, 0.45)], [1, mix(PAL.sepiaDeep, PAL.soot, 0.45)]]);
  body += `<g clip-path="url(#skyl)"><rect x="200" y="20" width="1700" height="420" fill="url(#glassg)"/></g>`;
  // the city, ghostly through dirty glass
  const stack = (x, top, w, lean) => [[x - w / 2, 440], [x - w / 2 + lean * 200, top + 8], [x - w / 2 - 4 + lean * 200, top], [x + w / 2 + 4 + lean * 200, top], [x + w / 2 + lean * 200, top + 8], [x + w / 2, 440]];
  for (const [x, top, w, lean] of [[520, 150, 44, 0.05], [780, 220, 34, -0.04], [1090, 110, 52, 0.03], [1380, 200, 38, -0.05], [1620, 160, 44, 0.04]]) {
    a.fill(stack(x, top, w, lean), mix(PAL.sepiaDeep, PAL.smog, 0.5), { amp: 2, opacity: 0.75 });
    a.fill([[x + lean * 200, top - 6], [x + 120, top - 50], [x + 320, top - 60], [x + 330, top - 10], [x + 140, top + 6]], mix(PAL.sepiaDeep, PAL.smog, 0.35), { amp: 8, opacity: 0.45, tension: 0.2 });
  }
  const roof = [[280, 440]];
  for (let x = 280; x < 1840; x += 70 + a.r(60)) roof.push([x, 330 + a.r(70)], [x + 50, 334 + a.r(60)]);
  roof.push([1840, 440]);
  a.fill(roof, mix(PAL.sepiaDeep, PAL.soot, 0.4), { amp: 3, opacity: 0.8 });
  a.flush({ fillKind: 'haze' });
  // soot streaks and grime on the panes
  for (let i = 0; i < 16; i += 1) {
    const x = 300 + a.r(1480);
    a.stain(x, 50, 26 + a.r(50), 150 + a.r(230), PAL.soot, 0.3 + a.r(0.25));
  }
  a.glaze([[250, 56], [520, 54], [380, 180], [280, 300]], PAL.soot, 0.55, { amp: 10 });
  a.glaze([[1850, 48], [1600, 50], [1740, 200], [1810, 330]], PAL.soot, 0.55, { amp: 10 });
  a.glaze([[300, 420], [1796, 412], [1790, 370], [1000, 392], [306, 380]], PAL.soot, 0.45, { amp: 8 });
  a.flush();
  body += `<g clip-path="url(#skyl)">${a.out.join('')}</g>`;
  a.out = [];
  // glazing bars, a boarded pane, the frame
  const bar = mix(PAL.soot, PAL.tealDark, 0.3);
  const n = 11;
  for (let i = 1; i < n; i += 1) {
    const t = i / n;
    const x0 = P[0][0] + (P[1][0] - P[0][0]) * t + a.j(4);
    const x1 = P[3][0] + (P[2][0] - P[3][0]) * t + a.j(4);
    a.line([[x0, 52], [(x0 + x1) / 2 + a.j(3), 235], [x1, 416]], { w: 7, color: PAL.ink, amp: 1.5 });
    a.line([[x0 - 2, 56], [x1 - 2, 412]], { w: 1.6, color: mix(PAL.sepia, PAL.smog, 0.5), opacity: 0.35 });
  }
  a.line([[268, 178], [1050, 172], [1832, 170]], { w: 6, amp: 2 });
  a.line([[284, 300], [1050, 296], [1814, 292]], { w: 6, amp: 2 });
  a.poly([[834, 176], [976, 174], [974, 296], [832, 298]], mix(T.wood, PAL.soot, 0.3), { w: 2.6 });
  a.segs([[838, 216, 972, 214], [836, 256, 972, 254]], { w: 1.6, opacity: 0.6 });
  a.line(P, { w: 13, closed: true, amp: 2, color: PAL.ink });
  a.line(P, { w: 4, closed: true, amp: 2, color: bar, opacity: 0.9 });
  // far wall below: faint coursing, ghost pipes
  a.courses(0, 440, SW, 420, { rowH: 16, bw: 40, density: 0.3, opacity: 0.3, color: mix(PAL.smog, PAL.teal, 0.3) });
  a.tube([[0, 520], [700, 514], [1400, 522], [SW, 516]], 9, mix(PAL.soot, PAL.teal, 0.3), { bands: 8 });
  a.tube([[1120, 440], [1124, 700], [1118, 900]], 7, mix(PAL.soot, PAL.rust, 0.3), { bands: 3 });
  a.hatch(0, 440, SW, 300, { angle: 74, gap: 14, opacity: 0.2, color: mix(PAL.ink, PAL.tealDark, 0.4) });
  a.flush({ inkOpacity: 0.85 });
  body += a.out.join('');
  // glow falling from the glass into the dusty room
  body += linGrad('shaft', 0, 400, 0, 900, [[0, PAL.sepia, 0.22], [1, PAL.sepia, 0]]) + `<polygon points="300,416 1796,410 1960,900 140,900" fill="url(#shaft)"/>`;
  return doc(SW, H, group('plain', body), { tone: 1 });
}

function leftWall(a) {
  const c = mix(mix(T.plaster, PAL.tealDark, 0.45), PAL.soot, 0.2);
  a.poly([[-12, -12], [702, -12], [696, 300], [692, 864], [-12, 866]], c, { w: 3 });
  a.courses(170, 0, 520, 860, { rowH: 15, bw: 36, density: 0.3, opacity: 0.45 });
  // the door to the yard
  a.poly([[-12, 506], [170, 502], [172, 864], [-12, 866]], mix(T.wood, PAL.smog, 0.3), { w: 3 });
  a.poly([[-12, 526], [150, 523], [152, 862], [-12, 864]], T.night, { w: 2.8 });
  a.poly([[100, 530], [148, 526], [150, 860], [104, 862]], mix(T.iron, PAL.rust, 0.2), { w: 2.4 });
  a.rivets(110, 546, 112, 846, 8, { r: 2.2 });
  a.dots([[112, 700, 4]], { color: T.brassDark, light: PAL.brass });
  // high shelf (EMPTY here; the oil can is a prop) on two brackets
  a.poly([[466, 619], [664, 616], [666, 631], [468, 634]], T.woodLight, { w: 2.8 });
  a.segs([[492, 634, 493, 676], [493, 676, 528, 634], [638, 632, 639, 674], [639, 674, 606, 632]], { w: 3.2, opacity: 0.9 });
  // tools on pegs, a bench with a vice
  const tool = mix(PAL.smog, PAL.bone, 0.3);
  // filled tool silhouettes (ring spanner, saw, funnel, wire coil): nothing letter-like
  a.segs([[474, 706, 476, 750]], { w: 4.5, color: tool, opacity: 0.85 });
  a.line(ellipsePts(474, 699, 7, 7, 8), { w: 3.4, closed: true, color: tool, amp: 0.5, tension: 0.1, opacity: 0.85 });
  a.line(ellipsePts(476, 757, 6, 6, 8), { w: 3.4, closed: true, color: tool, amp: 0.5, tension: 0.1, opacity: 0.85 });
  a.solid([[504, 706], [532, 710], [522, 768], [508, 770]], tool, { amp: 1, opacity: 0.75 });
  a.solid(ellipsePts(517, 700, 14, 9, 8), T.woodLight, { amp: 0.8, tension: 0.1 });
  a.solid([[550, 702], [588, 701], [573, 726], [564, 726]], mix(PAL.brass, PAL.soot, 0.35), { amp: 0.8 });
  a.segs([[568, 726, 568, 750]], { w: 4.5, color: mix(PAL.brass, PAL.soot, 0.35), opacity: 0.95 });
  a.line(ellipsePts(628, 728, 20, 22, 10), { w: 6, closed: true, amp: 0.8, tension: 0.1 });
  a.line(ellipsePts(628, 728, 20, 22, 10), { w: 3, closed: true, amp: 0.8, tension: 0.1, color: mix(PAL.copper, PAL.soot, 0.2), opacity: 1 });
  a.line(ellipsePts(629, 729, 13, 15, 10), { w: 2.4, closed: true, amp: 0.8, tension: 0.1, color: mix(PAL.copper, PAL.soot, 0.2), opacity: 1 });
  a.dots([[474, 692, 3], [517, 692, 3], [568, 696, 3], [628, 704, 3]], {});
  a.poly([[400, 786], [686, 782], [688, 800], [398, 804]], T.woodLight, { w: 2.8 });
  a.poly([[414, 802], [434, 802], [436, 864], [416, 866]], T.wood, { w: 2.4 });
  a.poly([[656, 800], [676, 800], [678, 862], [658, 864]], T.wood, { w: 2.4 });
  a.segs([[436, 836, 656, 832]], { w: 3, opacity: 0.8 });
  a.box(446, 754, 44, 30, mix(T.iron, PAL.teal, 0.3), { w: 2.4 });
  a.segs([[468, 754, 468, 738], [454, 738, 484, 737]], { w: 3 });
  // conduit, a caged lamp that is out, a pipe down from the roof
  a.tube([[172, 470], [400, 466], [694, 472]], 6, mix(T.iron, PAL.teal, 0.3), { bands: 4 });
  a.tube([[300, -10], [304, 240], [298, 466]], 9, mix(PAL.rust, PAL.soot, 0.45), { bands: 3 });
  a.ell(380, 400, 20, 26, mix(PAL.tealDark, PAL.smog, 0.3), { w: 2.4 });
  a.segs([[362, 392, 398, 390], [362, 408, 398, 406], [380, 374, 380, 426], [380, 374, 380, 360]], { w: 1.8, opacity: 0.85 });
  for (const sx of [240, 420, 600]) a.stain(sx + a.j(20), 478, 16 + a.r(14), 80 + a.r(80), PAL.soot, 0.4);
  a.hatch(180, 20, 500, 420, { angle: 72, gap: 12, opacity: 0.26 });
  a.flush();
  const doorPath = wobblyPath([[-12, 530], [98, 528], [100, 860], [-12, 862]], { seed: 9, amp: 1.5, closed: true });
  a.raw('plain', `<defs><clipPath id="r3door"><path d="${doorPath}"/></clipPath></defs>${radGrad('r3doorg', 0, 780, 180, [[0, mix(PAL.sepia, PAL.teal, 0.45), 0.4], [1, PAL.teal, 0]])}<g clip-path="url(#r3door)"><rect x="-20" y="520" width="140" height="350" fill="url(#r3doorg)"/></g>`);
  a.shadow([[-10, -10], [690, -10], [690, 200], [-10, 320]], 0.5);
  a.shadow([[470, 636], [662, 634], [660, 672], [472, 676]], 0.35);
  a.shadow([[170, 806], [690, 806], [690, 862], [170, 862]], 0.32);
  a.flush();
}

const STEMS = [1484, 1540, 1596];

function rightWall(a) {
  const c = mix(mix(T.plaster, PAL.tealDark, 0.5), PAL.soot, 0.22);
  a.poly([[1424, -12], [1934, -12], [1934, 866], [1428, 864]], c, { w: 3 });
  a.courses(1436, 0, 490, 860, { rowH: 15, bw: 36, density: 0.3, opacity: 0.45 });
  // backing plate
  a.poly([[1446, 606], [1634, 603], [1636, 796], [1444, 798]], mix(T.iron, PAL.tealDark, 0.35), { w: 3 });
  a.rivets(1454, 614, 1626, 611, 7, { r: 2.4 });
  a.rivets(1452, 790, 1628, 788, 7, { r: 2.4 });
  // header pipe and risers
  const rust = mix(PAL.rust, PAL.smog, 0.2);
  a.tube([[1420, 766], [1640, 762], [1934, 768]], 11, rust, { bands: 5 });
  for (const x of STEMS) {
    a.tube([[x, 606], [x + a.j(2), 400], [x + a.j(3), -10]], 5, mix(T.iron, PAL.teal, 0.3), { bands: 2 });
    a.tube([[x, 756], [x, 724]], 7, rust, {});
    a.box(x - 15, 716, 30, 26, mix(PAL.brass, PAL.soot, 0.35), { w: 2.4, skew: 1.2 });
    a.rivets(x - 10, 722, x + 10, 722, 2, { r: 1.8 });
  }
  // outer two valves keep their handwheels; the middle stem is BARE and square
  for (const x of [STEMS[0], STEMS[2]]) {
    a.line([[x, 716], [x, 700]], { w: 5 });
    a.line(ellipsePts(x, 692, 21, 20, 12), { w: 8, closed: true, amp: 0.8, tension: 0.1 });
    a.line(ellipsePts(x, 692, 21, 20, 12), { w: 4, closed: true, amp: 0.8, tension: 0.1, color: mix(PAL.teal, PAL.smog, 0.3), opacity: 1 });
    a.segs([[x - 19, 692, x + 19, 692], [x, 673, x, 711]], { w: 3 });
    a.dots([[x, 692, 5]], { light: mix(PAL.bone, PAL.teal, 0.3) });
  }
  a.poly([[STEMS[1] - 6, 716], [STEMS[1] - 6, 682], [STEMS[1] + 6, 681], [STEMS[1] + 6, 716]], mix(PAL.bone, PAL.smog, 0.35), { w: 2.4, amp: 0.8, fillAmp: 1 });
  a.segs([[STEMS[1] - 6, 690, STEMS[1] + 6, 690]], { w: 1.4 });
  // slack gauge, ladder
  a.ell(1700, 556, 26, 26, mix(PAL.bone, PAL.smog, 0.4), { w: 2.8 });
  a.line(ellipsePts(1700, 556, 32, 32, 12), { w: 3, closed: true, amp: 0.8, tension: 0.1 });
  a.segs([[1700, 558, 1684, 572], [1700, 588, 1702, 752]], { w: 2.4 });
  a.tube([[1812, 864], [1818, 400], [1822, -10]], 5, T.wood, {});
  a.tube([[1880, 864], [1884, 400], [1886, -10]], 5, T.wood, {});
  const rungs = [];
  for (let y = 60; y < 850; y += 52) rungs.push([1816, y, 1884, y - 2 + a.j(3)]);
  a.segs(rungs, { w: 4, opacity: 0.9 });
  for (const sx of [1500, 1660, 1760]) a.stain(sx + a.j(12), 776, 14 + a.r(10), 50 + a.r(40), mix(PAL.rust, PAL.soot, 0.4), 0.45);
  a.hatch(1440, 20, 480, 420, { angle: 72, gap: 12, opacity: 0.26 });
  a.flush();
  a.shadow([[1430, -10], [1930, -10], [1930, 320], [1430, 200]], 0.5);
  a.shadow([[1430, 808], [1930, 808], [1930, 862], [1430, 862]], 0.32);
  a.flush();
}

function backLow(a) {
  a.poly([[684, 650], [1436, 644], [1436, 864], [684, 866]], mix(T.iron, PAL.tealDark, 0.45), { w: 3 });
  a.poly([[680, 640], [1440, 634], [1440, 654], [680, 660]], mix(T.ironLight, PAL.smog, 0.35), { w: 2.4 });
  const seams = [];
  for (let x = 760; x < 1430; x += 120 + a.r(30)) seams.push([x, 660, x + a.j(3), 860]);
  a.segs(seams, { w: 1.8, opacity: 0.7 });
  a.rivets(696, 674, 1426, 668, 26, { r: 2.2 });
  a.hatch(690, 670, 740, 180, { angle: 78, gap: 11, opacity: 0.25 });
  // roof tie beam and braces, in front of the skylight
  a.girder(680, 22, 1440, 18, 44, mix(T.iron, PAL.soot, 0.2), { lattice: true, rivetGap: 40 });
  a.girder(700, 200, 850, 44, 18, mix(T.iron, PAL.soot, 0.2), {});
  a.girder(1422, 196, 1280, 42, 18, mix(T.iron, PAL.soot, 0.2), {});
  a.flush();
}

function boiler(a) {
  const shell = mix(mix(PAL.rust, PAL.soot, 0.45), PAL.smog, 0.2);
  a.tube([[800, -10], [804, 180], [800, 336]], 26, mix(T.iron, PAL.tealDark, 0.3), { bands: 3, w: 3 });
  a.poly([[664, 424], [672, 382], [722, 344], [800, 328], [880, 342], [930, 380], [938, 424], [940, 846], [662, 848]], shell, { w: 3.4, tension: 0.4 });
  for (const y of [432, 566, 704]) {
    const band = curve([664, y], [800, y + 16], [938, y], 8);
    a.line(band, { w: 2.2 });
    a.line(band.map(([x, yy]) => [x, yy + 12]), { w: 1.6, opacity: 0.7 });
    a.dots(band.map(([x, yy]) => [x, yy + 6, 2.6]), { light: mix(PAL.rustLight, PAL.bone, 0.3) });
  }
  // fire door, gauge, sight glass, manhole
  a.poly([[736, 838], [738, 760], [760, 732], [840, 730], [862, 758], [864, 838]], mix(T.iron, PAL.soot, 0.3), { w: 3, tension: 0.4 });
  a.poly([[756, 824], [758, 768], [774, 750], [826, 749], [842, 766], [844, 824]], T.night, { w: 2.2, tension: 0.4 });
  a.segs([[770, 760, 771, 822], [786, 752, 787, 822], [802, 750, 802, 822], [818, 752, 818, 822], [832, 760, 832, 822]], { w: 3.4, opacity: 0.95 });
  a.dots([[778, 812, 2.6], [810, 816, 2.2]], { color: mix(PAL.amber, PAL.rust, 0.4), opacity: 0.8 });
  a.ell(724, 500, 24, 24, mix(PAL.bone, PAL.smog, 0.4), { w: 2.8 });
  a.segs([[724, 502, 710, 514]], { w: 2.2 });
  a.tube([[896, 470], [898, 560]], 5, mix(PAL.bone, PAL.teal, 0.4), { cap: true });
  a.ell(800, 630, 40, 28, mix(shell, PAL.soot, 0.3), { w: 2.6 });
  a.dots(ellipsePts(800, 630, 33, 22, 8).map(([x, y]) => [x, y, 2.2]), {});
  a.poly([[652, 842], [950, 838], [954, 864], [648, 866]], mix(T.iron, PAL.soot, 0.3), { w: 2.8 });
  a.stain(720, 440, 30, 160, PAL.soot, 0.4);
  a.stain(880, 580, 24, 120, mix(PAL.rust, PAL.soot, 0.3), 0.45);
  a.hatch(850, 400, 86, 430, { angle: 80, gap: 8, opacity: 0.34 });
  a.line([[684, 440], [682, 640], [684, 830]], { w: 2.4, color: mix(PAL.bone, PAL.rust, 0.5), opacity: 0.3 });
  a.flush();
}

function leakPipe(a) {
  const c = mix(PAL.rust, PAL.smog, 0.3);
  a.line([[1050, 772], [1052, 858]], { w: 6 });
  a.poly([[1034, 852], [1070, 851], [1074, 864], [1030, 866]], mix(T.iron, PAL.soot, 0.2), { w: 2.2 });
  a.tube([[934, 762], [1050, 758], [1168, 762]], 11, c, { bands: 2 });
  a.segs([[958, 746, 959, 776], [1140, 746, 1141, 776]], { w: 5, opacity: 0.9 });
  // the crack, and a rag someone tied round it once
  a.line([[1040, 750], [1046, 757], [1041, 762], [1049, 768], [1045, 773]], { w: 2.6, amp: 0.6, tension: 0.9 });
  a.poly([[1070, 746], [1090, 745], [1092, 776], [1082, 790], [1074, 776]], mix(PAL.bone, PAL.sepiaDeep, 0.5), { w: 2 });
  a.flush();
}

function generator(a) {
  const body = mix(mix(PAL.teal, PAL.soot, 0.45), PAL.smog, 0.15);
  a.poly([[1148, 810], [1424, 806], [1428, 862], [1146, 864]], mix(T.iron, PAL.soot, 0.3), { w: 3 });
  a.rivets(1160, 820, 1414, 816, 9, { r: 2.4 });
  a.poly([[1192, 652], [1380, 648], [1398, 690], [1400, 772], [1384, 810], [1192, 812], [1174, 772], [1172, 694]], body, { w: 3.2, tension: 0.4 });
  a.line(ellipsePts(1194, 732, 20, 78, 12), { w: 2.4, closed: true, amp: 1, tension: 0.1 });
  // copper windings
  const copper = mix(PAL.copper, PAL.soot, 0.2);
  for (let x = 1236; x < 1334; x += 12) {
    const arc = curve([x, 656], [x + 14, 732], [x, 808], 6);
    a.line(arc, { w: 6, amp: 0.8 });
    a.line(arc, { w: 3.2, amp: 0.8, color: copper, opacity: 1 });
  }
  // flywheel
  a.line(ellipsePts(1378, 744, 44, 46, 14), { w: 10, closed: true, amp: 1, tension: 0.1 });
  a.line(ellipsePts(1378, 744, 44, 46, 14), { w: 5, closed: true, amp: 1, tension: 0.1, color: mix(T.ironLight, PAL.smog, 0.3), opacity: 1 });
  a.segs([[1336, 744, 1420, 742], [1378, 700, 1379, 788], [1348, 712, 1408, 776], [1408, 712, 1348, 776]], { w: 3, opacity: 0.9 });
  a.dots([[1378, 744, 8]], { light: mix(PAL.bone, PAL.teal, 0.3) });
  // terminals with two dark tell-tale lamps, cable off to the wall
  a.box(1216, 630, 110, 22, mix(T.iron, PAL.soot, 0.2), { w: 2.4 });
  for (const [x, y] of [[1238, 618], [1300, 616]]) {
    a.ell(x, y, 9, 11, mix(PAL.soot, PAL.teal, 0.4), { w: 2 });
    a.segs([[x - 6, y + 10, x + 6, y + 10]], { w: 3 });
  }
  a.line([...cablePts(1326, 640, 1440, 560, 30, 6), [1446, 400], [1444, 200]], { w: 3, color: mix(PAL.ink, PAL.rust, 0.25), amp: 1.5 });
  a.hatch(1180, 740, 210, 66, { angle: 82, gap: 8, opacity: 0.3 });
  a.flush();
}

function plankFloor(a) {
  const base = mix(mix(T.wood, PAL.smog, 0.3), PAL.tealDark, 0.15);
  a.fill([[-12, 858], [1934, 853], [1934, 1094], [-12, 1094]], base, { amp: 1.5 });
  const tints = [T.woodLight, T.wood, mix(PAL.rust, PAL.smog, 0.5), mix(PAL.teal, PAL.smog, 0.5), T.stoneDark];
  const edges = [];
  const ends = [];
  const nails = [];
  let prev = -700;
  for (let xb = -640; xb < 2700; xb += 52 + a.r(22)) {
    const back = 960 + (xb - 960) * 0.62;
    const front = xb;
    edges.push([back, 858, front + a.j(3), 1092]);
    const pb = 960 + (prev - 960) * 0.62;
    if (a.r(1) < 0.45) a.glaze([[pb + 2, 859], [back - 2, 859], [front - 3, 1092], [prev + 3, 1092]], tints[Math.floor(a.r(tints.length))], 0.18 + a.r(0.2), { amp: 2.5 });
    if (a.r(1) < 0.6) {
      const t = 0.1 + a.r(0.8);
      const y = 858 + t * 234;
      const xa = pb + (prev - pb) * t;
      const xc = back + (front - back) * t;
      ends.push([xa, y, xc, y + a.j(2)]);
      nails.push([xa + 6, y - 5, 1.6], [xc - 6, y - 5, 1.6], [xa + 6, y + 6, 1.6], [xc - 6, y + 6, 1.6]);
    }
    prev = xb;
  }
  a.segs(edges, { w: 1.8, opacity: 0.6 });
  a.segs(ends, { w: 1.6, opacity: 0.6 });
  a.dots(nails, { opacity: 0.6 });
  a.glaze([[200, 884], [960, 876], [1760, 886], [1780, 950], [960, 962], [180, 950]], mix(PAL.sepia, PAL.smog, 0.4), 0.13, { amp: 10 });
  a.glaze(ellipsePts(1050, 930, 120, 30, 12, 1), mix(PAL.ink, PAL.tealDark, 0.3), 0.4, { amp: 6, tension: 0.1 }); // damp boards under the leak
  a.flush();
  a.shadow([[-10, 856], [1930, 852], [1930, 882], [-10, 888]], 0.42);
  a.flush({ softLevel: 1 });
  a.raw('plain', linGrad('r3floordark', 0, 960, 0, 1080, [[0, PAL.ink, 0], [1, PAL.ink, 0.5]]) + `<rect x="0" y="960" width="${W}" height="120" fill="url(#r3floordark)"/>`);
  a.flush();
}

function mid() {
  const a = new Art(91);
  backLow(a);
  leftWall(a);
  rightWall(a);
  boiler(a);
  generator(a);
  leakPipe(a);
  plankFloor(a);
  return doc(W, H, a.svg(), { tone: 2 });
}

function fore() {
  const a = new Art(101);
  const FW = 2080;
  const dark = mix(T.night, PAL.soot, 0.3);
  const dark2 = mix(PAL.soot, PAL.tealDark, 0.35);
  const rim = mix(PAL.teal, PAL.smog, 0.4);
  // rafter along the top
  a.poly([[-12, -12], [FW + 12, -12], [FW + 12, 40], [1400, 54], [700, 46], [-12, 70]], dark, { w: 3 });
  a.segs([[0, 44, 600, 30], [800, 34, 1500, 38]], { w: 1.6, color: rim, opacity: 0.35 });
  // the big pipe elbow in the top-right corner
  const elbow = curve([1660, -40], [1720, 270], [2110, 300], 10);
  a.tube(elbow, 46, dark2, { bands: 3, light: rim, w: 3.4 });
  a.stain(1790, 250, 20, 60, mix(PAL.teal, PAL.bone, 0.2), 0.4);
  a.dots([[1792, 330, 3], [1794, 352, 2.4]], { color: mix(PAL.teal, PAL.bone, 0.35), opacity: 0.8 });
  // hanging chains, one with a hook, one with a pulley block
  a.chain([[400, 60], [396, 300]], { size: 11, w: 2.8 });
  a.line(curve([396, 300], [378, 350], [408, 346], 6), { w: 6, amp: 1 });
  a.chain([[1180, 50], [1184, 210]], { size: 10, w: 2.6 });
  a.poly([[1166, 210], [1202, 208], [1206, 250], [1186, 266], [1164, 250]], dark2, { w: 2.6 });
  a.dots([[1185, 232, 7]], { color: PAL.ink, light: rim });
  a.chain([[640, 50], [644, 150]], { size: 9, w: 2.4 });
  // plank lip along the bottom (nothing rises into the play space or over the west door)
  const lip = [[-12, 1094]];
  for (let x = -12; x <= FW + 12; x += 100) lip.push([x, 1060 + a.j(6)]);
  lip.push([FW + 12, 1094]);
  a.poly(lip, dark, { w: 3, step: 60 });
  const gaps = [];
  for (let x = 200; x < FW; x += 120 + a.r(60)) gaps.push([x, 1062, x + a.j(4), 1090]);
  a.segs(gaps, { w: 1.6, color: rim, opacity: 0.35 });
  return doc(FW, H, a.svg(), { tone: 3 });
}

function props(dir) {
  const out = {};
  // long-spouted oil can on the high shelf
  {
    const a = new Art(111);
    const brass = mix(PAL.brass, PAL.bone, 0.2);
    a.poly([[536, 620], [534, 594], [552, 576], [576, 575], [594, 592], [592, 620]], brass, { w: 2.8, amp: 1, tension: 0.4 });
    a.poly([[556, 577], [560, 566], [570, 566], [573, 576]], mix(PAL.brass, PAL.soot, 0.3), { w: 2, amp: 0.6 });
    a.tube(curve([570, 572], [588, 550], [628, 543], 6), 3, mix(PAL.brass, PAL.soot, 0.2), {});
    a.line(curve([536, 594], [514, 596], [520, 614], 5), { w: 5.5, amp: 0.6 });
    a.line(curve([536, 594], [514, 596], [520, 614], 5), { w: 2.6, amp: 0.6, color: brass, opacity: 1 });
    a.segs([[538, 606, 590, 604]], { w: 1.6, opacity: 0.7 });
    a.line([[544, 598], [546, 612]], { w: 2, color: PAL.amberPale, opacity: 0.6, amp: 0.4 });
    a.glaze([[566, 596], [588, 598], [588, 616], [570, 616]], mix(PAL.rust, PAL.soot, 0.3), 0.4, { amp: 2 });
    out.oilcan = propJob(dir, 'oilcan', a.svg(), { x: 504, y: 530, w: 136, h: 96 }, { tone: 1 });
  }
  // the handwheel fitted on the middle stem
  {
    const a = new Art(113);
    const red = mix(PAL.rust, PAL.rustLight, 0.6);
    const ring = ellipsePts(1540, 694, 22, 21, 12);
    a.line(ring, { w: 9, closed: true, amp: 0.8, tension: 0.1 });
    a.line(ring, { w: 5, closed: true, amp: 0.8, tension: 0.1, color: red, opacity: 1 });
    a.segs([[1520, 694, 1560, 694], [1540, 674, 1540, 714], [1526, 680, 1554, 708], [1554, 680, 1526, 708]], { w: 3.4 });
    a.dots([[1540, 694, 6]], { light: mix(PAL.bone, PAL.rust, 0.3) });
    a.line(curve([1524, 682], [1532, 674], [1544, 673], 4), { w: 1.6, color: PAL.amberPale, opacity: 0.55, amp: 0.4 });
    out['manifold-wheel'] = propJob(dir, 'manifold-wheel', a.svg(), { x: 1508, y: 662, w: 64, h: 64 }, { tone: 1 });
  }
  // steam jetting from the cracked pipe across the walkway
  {
    const a = new Art(115);
    const pale = mix(PAL.paper, PAL.bone, 0.4);
    const blob = (cx, cy, rx, ry, op) => a.shadow(ellipsePts(cx, cy, rx, ry, 10, a.r(3)), op, pale);
    blob(1046, 770, 18, 16, 0.9);
    blob(1040, 800, 40, 30, 0.7);
    blob(1060, 830, 56, 26, 0.55);
    blob(1020, 838, 50, 22, 0.5);
    blob(1090, 800, 34, 34, 0.45);
    blob(1000, 790, 30, 28, 0.4);
    blob(1054, 734, 30, 22, 0.45);
    blob(1080, 716, 26, 16, 0.3);
    blob(1112, 838, 30, 18, 0.4);
    blob(984, 834, 28, 18, 0.38);
    blob(1118, 780, 22, 20, 0.28);
    blob(978, 770, 20, 18, 0.25);
    a.flush({ softLevel: 2 });
    blob(1046, 780, 14, 26, 0.7);
    blob(1034, 812, 22, 16, 0.4);
    blob(1066, 818, 20, 14, 0.4);
    a.flush({ softLevel: 1 });
    // a few pencil curls so it is drawn steam, not fog
    for (const [x, y, r] of [[1010, 800, 16], [1078, 792, 18], [1040, 836, 20], [1066, 728, 12]]) a.line(curve([x - r, y + 4], [x, y - r], [x + r, y + 2], 5), { w: 1.4, color: mix(PAL.smog, PAL.bone, 0.5), opacity: 0.45, amp: 1.2 });
    a.flush({ inkOpacity: 0.8 });
    out['steam-leak'] = propJob(dir, 'steam-leak', a.svg(), { x: 936, y: 684, w: 228, h: 192 });
  }
  // the generator running: warm glow, tell-tales lit
  {
    const a = new Art(117);
    let body = radGrad('geng', 1285, 715, 175, [[0, PAL.amber, 0.5], [0.4, PAL.amber, 0.26], [1, PAL.amber, 0]]) + `<circle cx="1285" cy="715" r="175" fill="url(#geng)"/>`;
    a.shadow(ellipsePts(1238, 618, 16, 18, 10), 0.9, PAL.amberPale);
    a.shadow(ellipsePts(1300, 616, 16, 18, 10), 0.9, PAL.amberPale);
    a.flush({ softLevel: 1 });
    a.solid(ellipsePts(1238, 618, 8, 10, 10), PAL.amberPale, { amp: 0.5, tension: 0.1 });
    a.solid(ellipsePts(1300, 616, 8, 10, 10), PAL.amberPale, { amp: 0.5, tension: 0.1 });
    a.line(ellipsePts(1238, 618, 8, 10, 10), { w: 1.8, closed: true, color: mix(PAL.rust, PAL.amber, 0.3), amp: 0.5, tension: 0.1 });
    a.line(ellipsePts(1300, 616, 8, 10, 10), { w: 1.8, closed: true, color: mix(PAL.rust, PAL.amber, 0.3), amp: 0.5, tension: 0.1 });
    body += a.svg();
    out['generator-glow'] = propJob(dir, 'generator-glow', body, { x: 1105, y: 535, w: 360, h: 360 });
  }
  return out;
}

export function build(dir) {
  return {
    layers: {
      'sky.png': { svg: sky(), width: 2080, height: H },
      'mid.png': { svg: mid(), width: W, height: H },
      'fore.png': { svg: fore(), width: 2080, height: H },
    },
    props: props(dir),
  };
}

export { f };
