// R2 tinkers-yard: rough inked greybox wash. Geometry follows src/rooms/tinkersYard.ts.
import { PAL, T, Art, mix, doc, linGrad, radGrad, curve, archPts, cablePts, ellipsePts, propJob, wobblyPath, f } from './lib.mjs';
import { citySky } from './sky.mjs';

const W = 1920;
const H = 1080;

function shops(a) {
  const wallC = mix(mix(T.plaster, PAL.tealDark, 0.3), PAL.ochre, 0.08);
  a.poly([[150, 336], [420, 326], [432, 262], [560, 186], [690, 256], [700, 322], [1134, 312], [1134, 862], [150, 864]], wallC, { w: 3 });
  a.poly([[416, 270], [560, 172], [706, 266], [698, 280], [560, 196], [426, 284]], mix(PAL.rust, PAL.soot, 0.5), { w: 2.4 });
  a.poly([[144, 326], [424, 316], [424, 334], [144, 346]], mix(T.stoneLight, PAL.smog, 0.5), { w: 2 });
  a.poly([[696, 312], [1138, 302], [1138, 320], [696, 330]], mix(T.stoneLight, PAL.smog, 0.5), { w: 2 });
  a.poly([[900, 306], [904, 250], [940, 248], [944, 304]], mix(PAL.rust, PAL.smog, 0.3), { w: 2.2 });
  a.courses(160, 340, 960, 500, { rowH: 15, bw: 36, density: 0.26, opacity: 0.45 });
  a.window(250, 384, 62, 92, { lit: 0.28, bars: 1, shutter: true });
  a.window(532, 262, 54, 72, { bars: 1, arch: true });
  a.window(840, 370, 60, 86, { bars: 2 });
  // shop window with tools hung in it, the shop door, the awning and a gear for a sign
  a.poly([[214, 566], [432, 560], [434, 748], [212, 752]], mix(T.night, PAL.tealDark, 0.4), { w: 3 });
  a.segs([[322, 564, 323, 748], [216, 640, 432, 636]], { w: 2.2, opacity: 0.8 });
  // wares as filled silhouettes (nothing that could be read as a letter): kettle, saw, plumb weights, cog
  const ware = mix(PAL.brass, PAL.soot, 0.35);
  const steel = mix(PAL.smog, PAL.bone, 0.3);
  a.solid(ellipsePts(266, 612, 23, 16, 10), ware, { amp: 1, tension: 0.1, opacity: 0.9 });
  a.line(curve([286, 608], [304, 602], [306, 588], 4), { w: 5, color: ware, amp: 0.8, opacity: 0.9 });
  a.line(curve([250, 600], [266, 574], [282, 600], 5), { w: 3, color: ware, amp: 0.8, opacity: 0.9 });
  a.solid([[350, 582], [416, 600], [414, 614], [350, 606]], steel, { amp: 1, opacity: 0.8 });
  a.solid(ellipsePts(344, 594, 10, 13, 8), T.woodLight, { amp: 0.8, tension: 0.1, opacity: 0.9 });
  a.segs([[246, 642, 247, 684], [272, 642, 273, 704], [298, 642, 298, 676]], { w: 1.8, color: steel, opacity: 0.7 });
  a.solid([[240, 684], [254, 684], [250, 704], [244, 704]], ware, { amp: 0.6, opacity: 0.9 });
  a.solid([[264, 704], [282, 704], [277, 730], [269, 730]], ware, { amp: 0.6, opacity: 0.9 });
  a.solid(ellipsePts(298, 684, 8, 9, 8), ware, { amp: 0.6, tension: 0.1, opacity: 0.9 });
  a.solid(ellipsePts(380, 692, 22, 22, 12), ware, { amp: 1, tension: 0.1, opacity: 0.9 });
  const cog = [];
  for (let k = 0; k < 9; k += 1) {
    const ang = (k / 9) * Math.PI * 2;
    cog.push([380 + Math.cos(ang) * 20, 692 + Math.sin(ang) * 20, 380 + Math.cos(ang) * 30, 692 + Math.sin(ang) * 30]);
  }
  a.segs(cog, { w: 6, color: ware, opacity: 0.9 });
  a.solid(ellipsePts(380, 692, 8, 8, 8), mix(T.night, PAL.tealDark, 0.4), { amp: 0.5, tension: 0.1 });
  a.poly([[206, 752], [440, 746], [442, 762], [204, 768]], T.woodLight, { w: 2.2 });
  a.poly([[610, 596], [700, 592], [702, 862], [608, 864]], mix(T.wood, PAL.rust, 0.2), { w: 3 });
  a.segs([[640, 600, 641, 858], [670, 598, 671, 858], [612, 730, 700, 727]], { w: 1.4, opacity: 0.6 });
  a.poly([[626, 616], [686, 613], [686, 680], [626, 683]], mix(T.night, PAL.tealDark, 0.4), { w: 2 });
  a.dots([[692, 742, 3.4]], { color: T.brassDark, light: PAL.brass });
  a.poly([[196, 520], [722, 508], [748, 552], [176, 566]], mix(PAL.rust, PAL.sepiaDeep, 0.35), { w: 2.8 });
  const st = [];
  for (let x = 216; x < 720; x += 44) st.push([x, 520, x - 8 + a.j(3), 562]);
  a.segs(st, { w: 5, color: mix(PAL.bone, PAL.sepiaDeep, 0.55), opacity: 0.5 });
  a.line([[176, 566], [240, 574], [300, 564], [370, 572], [440, 562], [520, 570], [600, 560], [680, 566], [748, 552]], { w: 2.4, amp: 1.5 });
  a.line([[560, 402], [562, 372], [620, 368]], { w: 3.4 });
  a.line(ellipsePts(590, 424, 26, 26, 12), { w: 5, closed: true, amp: 1, tension: 0.1, color: PAL.ink });
  a.line(ellipsePts(590, 424, 24, 24, 12), { w: 2.4, closed: true, amp: 1, tension: 0.1, color: mix(PAL.brass, PAL.soot, 0.25), opacity: 1 });
  const teeth = [];
  for (let k = 0; k < 10; k += 1) {
    const ang = (k / 10) * Math.PI * 2;
    teeth.push([590 + Math.cos(ang) * 26, 424 + Math.sin(ang) * 26, 590 + Math.cos(ang) * 36, 424 + Math.sin(ang) * 36]);
  }
  a.segs(teeth, { w: 5, opacity: 0.9 });
  a.segs([[590, 372, 590, 398]], { w: 2 });
  a.tube([[470, 340], [474, 500]], 7, mix(T.iron, PAL.teal, 0.3), { bands: 2 });
  for (const sx of [300, 500, 800, 1000]) a.stain(sx + a.j(20), 336, 18 + a.r(14), 80 + a.r(80), PAL.soot, 0.35);
  a.hatch(160, 350, 960, 150, { angle: 72, gap: 12, opacity: 0.22 });
  a.flush();
  a.shadow([[180, 568], [746, 556], [740, 610], [186, 620]], 0.4);
  a.shadow([[150, 800], [1130, 800], [1130, 860], [150, 860]], 0.3);
  a.flush();
  a.raw('plain', radGrad('r2win', 281, 430, 90, [[0, PAL.amber, 0.14], [1, PAL.amber, 0]]) + `<circle cx="281" cy="430" r="90" fill="url(#r2win)"/>`);
  a.flush();
}

function westArch(a) {
  const c = mix(T.stone, PAL.soot, 0.3);
  a.poly([[-12, -12], [196, -12], [192, 400], [190, 866], [-12, 868]], c, { w: 3 });
  a.courses(0, 0, 186, 860, { rowH: 34, bw: 78, density: 0.7, weight: 1.6, opacity: 0.5 });
  const arch = archPts(-60, 150, 866, 650, 546, 10);
  const ring = archPts(-90, 180, 866, 650, 516, 10);
  a.poly(arch, T.night, { w: 3.2 });
  a.line(ring, { w: 2.4, opacity: 0.8 });
  const jo = [];
  for (let i = 4; i < 11; i += 1) jo.push([arch[i][0], arch[i][1], ring[i][0], ring[i][1]]);
  for (let yy = 690; yy < 850; yy += 42) jo.push([150, yy, 180, yy + a.j(2)]);
  a.segs(jo, { w: 1.8, opacity: 0.75 });
  a.tube([[176, -10], [174, 300], [178, 480]], 7, mix(T.iron, PAL.teal, 0.3), { bands: 3 });
  a.hatch(0, 20, 180, 480, { angle: 70, gap: 11, opacity: 0.28 });
  a.flush();
  const archPath = wobblyPath(archPts(-56, 146, 866, 650, 552, 10), { seed: 55, amp: 1.5, closed: true });
  a.raw('plain', `<defs><clipPath id="r2archclip"><path d="${archPath}"/></clipPath></defs>${radGrad('r2archglow', 0, 800, 200, [[0, mix(PAL.sepia, PAL.teal, 0.5), 0.3], [1, PAL.teal, 0]])}<g clip-path="url(#r2archclip)"><rect x="-20" y="540" width="200" height="330" fill="url(#r2archglow)"/></g>`);
  a.flush();
  a.poly([[-12, 846], [128, 842], [150, 866], [-12, 872]], mix(T.stone, PAL.sepiaDeep, 0.2), { w: 2.4 });
  a.shadow([[-10, -10], [190, -10], [190, 300], [-10, 380]], 0.45);
  a.flush();
}

function boilerHouse(a) {
  const brick = mix(mix(PAL.rust, PAL.soot, 0.55), PAL.smog, 0.2);
  const plate = mix(T.iron, PAL.tealDark, 0.35);
  a.poly([[1116, -12], [1934, -12], [1934, 864], [1120, 862]], brick, { w: 3 });
  a.poly([[1112, -12], [1934, -12], [1934, 470], [1114, 480]], plate, { w: 2.8 });
  a.courses(1124, 486, 800, 370, { rowH: 15, bw: 38, density: 0.4, opacity: 0.5 });
  const seams = [];
  for (let x = 1260; x < 1920; x += 150 + a.r(30)) seams.push([x, 0, x + a.j(4), 474]);
  seams.push([1118, 240, 1930, 232]);
  a.segs(seams, { w: 2, opacity: 0.7 });
  for (let x = 1140; x < 1920; x += 160) a.rivets(x, 460, x + 130, 458, 6, { r: 2.6 });
  a.rivets(1128, 20, 1128, 440, 14, { r: 2.6 });
  a.poly([[1108, 470], [1934, 462], [1934, 484], [1108, 492]], mix(T.ironLight, PAL.smog, 0.3), { w: 2.4 });
  // fuse board recess, OPEN: dark porcelain posts on a slate back
  a.poly([[1170, 590], [1330, 587], [1332, 800], [1168, 802]], mix(T.ironLight, PAL.smog, 0.3), { w: 2.8 });
  a.poly([[1182, 602], [1318, 600], [1320, 790], [1180, 791]], mix(T.night, PAL.tealDark, 0.35), { w: 2.6 });
  a.rivets(1176, 594, 1326, 592, 5, { r: 2.2 });
  a.rivets(1176, 797, 1326, 796, 5, { r: 2.2 });
  const posts = [];
  for (let r = 0; r < 4; r += 1) for (let c = 0; c < 3; c += 1) posts.push([1206 + c * 44 + a.j(2), 628 + r * 44 + a.j(2), 7.5]);
  a.dots(posts, { color: mix(PAL.smog, PAL.bone, 0.25), light: mix(PAL.bone, PAL.smog, 0.3), opacity: 0.9 });
  a.dots(posts.map(([x, y]) => [x, y, 2.6]), { color: PAL.ink });
  // vent grille high up
  a.poly([[1484, 514], [1626, 511], [1628, 626], [1482, 628]], mix(T.ironLight, PAL.smog, 0.35), { w: 2.8 });
  a.poly([[1494, 524], [1616, 522], [1617, 617], [1493, 618]], T.night, { w: 2.2 });
  const lou = [];
  for (let yy = 536; yy < 612; yy += 13) lou.push([1496, yy, 1614, yy - 4 + a.j(1.5)]);
  a.segs(lou, { w: 4, color: mix(T.ironLight, PAL.smog, 0.35), opacity: 0.95 });
  a.dots([[1489, 519, 2.4], [1621, 517, 2.4], [1622, 621, 2.4], [1488, 622, 2.4]], { light: mix(PAL.rustLight, PAL.bone, 0.3) });
  // pipes and a slack gauge
  a.tube([[1400, -10], [1404, 300], [1398, 520], [1402, 860]], 12, mix(PAL.rust, PAL.soot, 0.45), { bands: 6 });
  a.tube([[1414, 700], [1560, 696], [1700, 702]], 7, mix(T.iron, PAL.teal, 0.3), { bands: 3 });
  a.ell(1440, 560, 24, 24, mix(PAL.bone, PAL.smog, 0.4), { w: 2.8 });
  a.line(ellipsePts(1440, 560, 30, 30, 12), { w: 3, closed: true, amp: 0.8, tension: 0.1 });
  a.segs([[1440, 562, 1426, 574], [1424, 548, 1428, 552], [1440, 540, 1440, 545], [1456, 548, 1452, 552]], { w: 2 });
  // the door up to the loft, at the right edge
  a.poly([[1744, 512], [1934, 508], [1934, 806], [1746, 808]], mix(T.stoneLight, PAL.smog, 0.5), { w: 2.8 });
  a.poly([[1764, 530], [1934, 526], [1934, 804], [1766, 806]], mix(T.iron, PAL.rust, 0.25), { w: 3 });
  a.rivets(1776, 544, 1920, 541, 6, { r: 2.6 });
  a.rivets(1776, 790, 1920, 788, 6, { r: 2.6 });
  a.poly([[1800, 570], [1890, 568], [1891, 640], [1801, 642]], T.night, { w: 2.2 });
  a.segs([[1830, 572, 1831, 640], [1860, 571, 1861, 640], [1770, 680, 1930, 677]], { w: 1.8, opacity: 0.8 });
  a.ell(1786, 700, 9, 9, T.brassDark, { w: 2 });
  a.poly([[1736, 804], [1934, 800], [1934, 826], [1730, 830]], mix(T.stone, PAL.sepiaDeep, 0.25), { w: 2.4 });
  a.poly([[1722, 828], [1934, 824], [1934, 850], [1714, 854]], mix(T.stone, PAL.sepiaDeep, 0.15), { w: 2.4 });
  a.poly([[1706, 852], [1934, 848], [1934, 876], [1698, 880]], mix(T.stone, PAL.bone, 0.12), { w: 2.6 });
  for (const sx of [1250, 1560, 1680]) a.stain(sx + a.j(10), 492, 16 + a.r(12), 70 + a.r(60), PAL.soot, 0.4);
  a.stain(1556, 628, 60, 70, PAL.soot, 0.4);
  a.hatch(1130, 20, 780, 430, { angle: 76, gap: 12, opacity: 0.24 });
  a.flush();
  a.shadow([[1500, -10], [1930, -10], [1930, 300], [1500, 200]], 0.45);
  a.shadow([[1130, 806], [1700, 806], [1700, 860], [1130, 860]], 0.3);
  a.flush();
}

function booth(a) {
  const wood = mix(T.wood, PAL.rust, 0.15);
  // interior
  a.poly([[756, 536], [1074, 532], [1076, 744], [754, 746]], mix(T.night, PAL.tealDark, 0.3), { w: 2.6 });
  a.segs([[800, 560, 802, 720], [860, 556, 861, 600], [940, 556, 941, 640], [1000, 556, 1001, 600]], { w: 1.6, opacity: 0.35, color: mix(PAL.smog, PAL.teal, 0.4) });
  // roof, posts, lintel
  a.poly([[708, 528], [724, 458], [1108, 448], [1122, 520]], mix(PAL.rust, PAL.soot, 0.45), { w: 3 });
  const cor = [];
  for (let x = 740; x < 1110; x += 24) cor.push([x - 6, 462, x + a.j(2), 522]);
  a.segs(cor, { w: 1.6, opacity: 0.55 });
  a.poly([[728, 518], [1102, 510], [1104, 542], [730, 548]], wood, { w: 2.8 });
  a.poly([[734, 544], [762, 544], [764, 864], [736, 866]], wood, { w: 2.8 });
  a.poly([[1066, 540], [1094, 540], [1096, 862], [1068, 864]], mix(wood, PAL.soot, 0.2), { w: 2.8 });
  // counter
  a.poly([[752, 750], [1082, 748], [1080, 864], [754, 866]], mix(wood, PAL.soot, 0.25), { w: 2.8 });
  a.segs([[830, 756, 831, 860], [920, 754, 921, 860], [1004, 754, 1004, 860]], { w: 1.5, opacity: 0.6 });
  a.poly([[738, 734], [1094, 730], [1098, 752], [734, 756]], T.woodLight, { w: 2.8 });
  // the glass case, EMPTY: frame, pale glass, a bare little stand
  a.poly([[956, 738], [1064, 736], [1066, 752], [954, 754]], mix(PAL.brass, PAL.soot, 0.4), { w: 2.2 });
  a.poly([[964, 648], [1056, 646], [1058, 738], [962, 739]], mix(PAL.tealDark, PAL.soot, 0.3), { w: 2.6 });
  a.glaze([[966, 650], [1054, 648], [1056, 736], [964, 737]], mix(PAL.teal, PAL.bone, 0.4), 0.3, { amp: 2 });
  a.segs([[972, 660, 990, 700], [980, 656, 1004, 706]], { w: 2, color: mix(PAL.bone, PAL.teal, 0.3), opacity: 0.4 });
  a.poly([[958, 640], [1062, 638], [1060, 650], [960, 652]], mix(PAL.brass, PAL.soot, 0.35), { w: 2.2 });
  a.segs([[1000, 734, 1002, 724], [1020, 734, 1018, 724], [998, 724, 1022, 723]], { w: 2.4, color: mix(PAL.brass, PAL.soot, 0.2), opacity: 0.9 });
  a.hatch(756, 760, 320, 100, { angle: 80, gap: 9, opacity: 0.25 });
  a.flush();
  a.shadow([[758, 540], [1072, 538], [1072, 600], [758, 606]], 0.5);
  a.flush({ softLevel: 1 });
}

function yardFloor(a) {
  const base = mix(mix(PAL.smog, PAL.tealDark, 0.4), PAL.sepiaDeep, 0.12);
  a.fill([[-12, 852], [1934, 846], [1934, 1094], [-12, 1094]], base, { amp: 1.5 });
  const tints = [T.stoneWarm, T.stoneDark, mix(PAL.teal, PAL.smog, 0.5), mix(PAL.rust, PAL.smog, 0.6), T.stoneLight];
  let d = '';
  let y = 858;
  let row = 0;
  while (y < 1090) {
    const hgt = 15 + (y - 858) * 0.11;
    const wd = hgt * 2.1;
    for (let x = -wd * (row % 2 ? 0.5 : 0) - a.r(8); x < W + wd; x += wd * (0.88 + a.r(0.24))) {
      if (a.r(1) < 0.14) continue;
      const w = wd * (0.8 + a.r(0.2));
      d += `M${f(x)} ${f(y + hgt * 0.8)}q${f(w * 0.08)} ${f(-hgt * 0.7)} ${f(w * 0.5)} ${f(-hgt * 0.72 + a.j(1.5))}q${f(w * 0.42)} ${f(a.j(1.5))} ${f(w * 0.5)} ${f(hgt * 0.7)}`;
      if (a.r(1) < 0.3) a.glaze([[x + 2, y + hgt * 0.2], [x + w - 2, y + hgt * 0.2], [x + w, y + hgt * 0.9], [x, y + hgt * 0.9]], tints[Math.floor(a.r(tints.length))], 0.2 + a.r(0.2), { amp: 2.5 });
    }
    y += hgt * 0.92;
    row += 1;
  }
  a.raw('ink', `<path d="${d}" fill="none" stroke="${PAL.ink}" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>`);
  a.glaze([[300, 880], [1000, 872], [1700, 884], [1700, 940], [1000, 950], [300, 940]], T.stoneLight, 0.14, { amp: 10 });
  for (const [px, py, rx, ry] of [[1120, 960, 90, 12], [700, 1036, 110, 14], [1560, 916, 60, 7]]) {
    a.glaze(ellipsePts(px, py, rx, ry, 12, a.r(3)), mix(PAL.ink, PAL.tealDark, 0.3), 0.55, { amp: 3, tension: 0.1 });
    a.segs([[px - rx * 0.4, py - ry * 0.2, px + rx * 0.2, py - ry * 0.3]], { w: 1.6, color: mix(PAL.sepia, PAL.teal, 0.4), opacity: 0.45 });
  }
  a.flush();
  a.shadow([[-10, 852], [1930, 848], [1930, 878], [-10, 884]], 0.4);
  a.flush({ softLevel: 1 });
  a.raw('plain', linGrad('r2floordark', 0, 960, 0, 1080, [[0, PAL.ink, 0], [1, PAL.ink, 0.5]]) + `<rect x="0" y="960" width="${W}" height="120" fill="url(#r2floordark)"/>`);
  a.flush();
}

function cart(a) {
  const wood = mix(T.woodLight, PAL.smog, 0.35);
  const woodD = mix(T.wood, PAL.rust, 0.2);
  // the dark gap under the bed, and what props it up
  a.solid([[352, 858], [560, 856], [566, 906], [346, 908]], mix(T.night, PAL.ink, 0.4), { amp: 1.5 });
  a.poly([[334, 862], [368, 860], [370, 908], [332, 910]], mix(PAL.rust, PAL.smog, 0.3), { w: 2.4 });
  a.segs([[336, 876, 368, 875], [336, 892, 368, 891], [352, 862, 352, 875], [344, 877, 344, 891]], { w: 1.4, opacity: 0.7 });
  a.poly([[540, 860], [578, 858], [580, 906], [542, 908]], mix(T.wood, PAL.smog, 0.3), { w: 2.4 });
  a.segs([[544, 862, 576, 904], [576, 862, 546, 904]], { w: 1.4, opacity: 0.6 });
  // axle stub where a wheel used to be
  a.ell(456, 866, 9, 6, mix(T.iron, PAL.teal, 0.2), { w: 2 });
  // bed and boards
  a.poly([[326, 796], [584, 790], [582, 862], [330, 864]], woodD, { w: 3 });
  a.poly([[330, 762], [580, 756], [584, 796], [326, 800]], wood, { w: 2.8 });
  a.segs([[332, 780, 582, 775], [390, 764, 391, 860], [456, 762, 457, 860], [522, 760, 523, 860], [332, 830, 580, 826]], { w: 1.5, opacity: 0.6 });
  a.rivets(340, 808, 574, 803, 7, { r: 2.2 });
  // iron strap along the underside (what the magnet clings to)
  a.poly([[340, 856], [572, 853], [572, 864], [340, 866]], mix(T.iron, PAL.teal, 0.25), { w: 2.2 });
  // handles
  a.tube([[334, 800], [270, 770], [214, 756]], 5, wood, { cap: true });
  a.tube([[334, 836], [262, 812], [210, 804]], 5, woodD, { cap: true });
  // load: a crate, a coil of hose, a pipe offcut
  a.box(360, 706, 70, 56, mix(T.woodLight, PAL.smog, 0.45), { w: 2.4 });
  a.segs([[362, 724, 428, 722], [362, 742, 428, 740]], { w: 1.4, opacity: 0.6 });
  a.line(ellipsePts(486, 736, 30, 22, 12), { w: 8, closed: true, amp: 1, tension: 0.1 });
  a.line(ellipsePts(486, 736, 30, 22, 12), { w: 4, closed: true, amp: 1, tension: 0.1, color: mix(PAL.teal, PAL.smog, 0.3), opacity: 1 });
  a.tube([[520, 760], [570, 700]], 8, mix(PAL.rust, PAL.smog, 0.25), { cap: true });
  a.hatch(330, 800, 250, 60, { angle: 82, gap: 8, opacity: 0.25 });
  a.flush();
  a.shadow([[200, 902], [600, 900], [620, 918], [190, 920]], 0.4);
  a.flush({ softLevel: 1 });
}

function mid() {
  const a = new Art(51);
  shops(a);
  westArch(a);
  boilerHouse(a);
  booth(a);
  yardFloor(a);
  cart(a);
  return doc(W, H, a.svg(), { tone: 3 });
}

function fore() {
  const a = new Art(61);
  const FW = 2080;
  const dark = mix(T.night, PAL.soot, 0.3);
  const dark2 = mix(PAL.soot, PAL.tealDark, 0.35);
  const rim = mix(PAL.teal, PAL.smog, 0.4);
  // a slice of awning along the top with its chains
  const aw = [[-12, -12], [FW + 12, -12], [FW + 12, 60]];
  for (let x = FW; x >= 0; x -= 130) aw.push([x, 70 + a.j(6)], [x - 65, 104 + a.j(8)]);
  aw.push([-12, 80]);
  a.poly(aw, dark, { w: 3, step: 60 });
  const stripes = [];
  for (let x = 40; x < FW; x += 130) stripes.push([x, 0, x + a.j(6), 84]);
  a.segs(stripes, { w: 2, color: rim, opacity: 0.3 });
  for (const [x, len] of [[330, 250], [700, 170], [1500, 210], [1960, 300]]) {
    a.chain([[x, 90], [x + a.j(8), 90 + len]], { size: 10, w: 2.6 });
    a.line(curve([x, 90 + len], [x - 14, 130 + len], [x + 12, 126 + len], 6), { w: 5, amp: 1 });
  }
  a.tube(cablePts(60, 96, 1300, 100, 60, 14), 2.6, dark, { shade: false, light: rim, w: 1.6 });
  // bent railing across the bottom
  const rail = [[-12, 1054], [240, 1048], [520, 1060], [760, 1046], [1040, 1070], [1100, 1094]];
  a.line(rail, { w: 8, amp: 2 });
  a.line(rail.map(([x, y]) => [x, y - 3]), { w: 1.5, color: rim, opacity: 0.5 });
  for (const [x, y] of rail.slice(1, 4)) {
    a.line([[x, y], [x + a.j(6), 1094]], { w: 7, amp: 1 });
    a.dots([[x, y - 5, 7]], { color: PAL.ink });
  }
  const lip = [[1100, 1094]];
  for (let x = 1100; x <= FW + 12; x += 90) lip.push([x, 1058 + a.j(7)]);
  lip.push([FW + 12, 1094]);
  a.poly(lip, dark2, { w: 3, step: 60 });
  return doc(FW, H, a.svg(), { tone: 2 });
}

function props(dir) {
  const out = {};
  // horseshoe magnet clinging under the cart
  {
    const a = new Art(71);
    const u = [[455, 866], [454, 880], [460, 892], [470, 897], [480, 892], [486, 880], [485, 866]];
    a.line(u, { w: 14, amp: 0.6, tension: 0.2, opacity: 1 });
    a.line(u, { w: 9.5, amp: 0.6, tension: 0.2, color: mix(PAL.rust, PAL.rustLight, 0.5), opacity: 1 });
    a.line([[455, 865], [455, 873]], { w: 9.5, color: mix(PAL.bone, PAL.smog, 0.25), opacity: 1, amp: 0.3 });
    a.line([[485, 865], [485, 873]], { w: 9.5, color: mix(PAL.bone, PAL.smog, 0.25), opacity: 1, amp: 0.3 });
    a.line(curve([461, 884], [470, 892], [479, 884], 4), { w: 1.6, color: PAL.amberPale, opacity: 0.6, amp: 0.4 });
    out['cart-magnet'] = propJob(dir, 'cart-magnet', a.svg(), { x: 440, y: 854, w: 60, h: 52 }, { tone: 1 });
  }
  // the Scale-keeper: squat bust behind the counter, a balance for arms
  {
    const a = new Art(73);
    const brass = mix(PAL.brass, PAL.smog, 0.25);
    const brassD = mix(PAL.brass, PAL.soot, 0.4);
    // body
    a.poly([[800, 742], [796, 690], [808, 664], [892, 662], [904, 690], [900, 742]], mix(PAL.ochre, PAL.smog, 0.3), { w: 3, tension: 0.4 });
    a.segs([[812, 700, 890, 698], [814, 722, 888, 720]], { w: 1.6, opacity: 0.6 });
    a.rivets(812, 676, 888, 674, 5, { r: 2.2 });
    a.ell(850, 708, 11, 11, mix(PAL.bone, PAL.smog, 0.35), { w: 2 });
    a.segs([[850, 708, 857, 701]], { w: 1.6 });
    // neck and head
    a.box(838, 644, 24, 20, brassD, { w: 2.2, skew: 1 });
    a.poly([[808, 646], [804, 590], [816, 574], [886, 572], [896, 588], [892, 646]], brass, { w: 3, tension: 0.4 });
    a.ell(832, 608, 17, 17, mix(PAL.bone, PAL.smog, 0.2), { w: 2.6 });
    a.dots([[834, 610, 7]], { color: PAL.ink, light: PAL.bone });
    a.ell(872, 612, 8, 8, mix(PAL.bone, PAL.smog, 0.3), { w: 2 });
    a.dots([[872, 613, 3]], { color: PAL.ink });
    a.segs([[826, 632, 876, 630], [836, 632, 836, 638], [848, 632, 848, 638], [860, 631, 860, 637]], { w: 1.8, opacity: 0.8 });
    // cap with a little flue
    a.poly([[800, 578], [820, 560], [884, 558], [900, 576]], mix(PAL.rust, PAL.smog, 0.25), { w: 2.6 });
    a.box(866, 544, 12, 16, brassD, { w: 2, skew: 1 });
    // balance arms
    a.line([[778, 672], [850, 660], [924, 664]], { w: 6.5, amp: 0.8 });
    a.line([[778, 672], [850, 660], [924, 664]], { w: 3.2, amp: 0.8, color: brass, opacity: 1 });
    a.dots([[850, 661, 6]], { color: PAL.ink, light: PAL.brass });
    a.segs([[780, 674, 772, 706], [780, 674, 796, 706], [922, 666, 912, 700], [922, 666, 930, 700]], { w: 1.4, opacity: 0.9 });
    a.poly([[770, 706], [798, 706], [794, 716], [774, 716]], brassD, { w: 2, amp: 0.8 });
    a.poly([[909, 700], [931, 700], [928, 710], [912, 710]], brassD, { w: 2, amp: 0.8 });
    a.hatch(860, 664, 40, 76, { angle: 78, gap: 6, opacity: 0.3 });
    out.keeper = propJob(dir, 'keeper', a.svg(), { x: 764, y: 540, w: 172, h: 208 }, { tone: 1 });
  }
  // the bulb in the glass case
  {
    const a = new Art(75);
    const b = [[1003, 722], [1001, 714], [994, 706], [992, 696], [997, 686], [1010, 681], [1023, 686], [1028, 696], [1026, 706], [1019, 714], [1017, 722]];
    a.solid(b, mix(PAL.bone, PAL.teal, 0.35), { amp: 0.5, opacity: 0.85, tension: 0.2 });
    a.line(b, { w: 2.2, amp: 0.5, tension: 0.2 });
    a.line(curve([998, 692], [996, 700], [1000, 708], 4), { w: 2, color: PAL.paper, opacity: 0.75, amp: 0.3 });
    a.segs([[1007, 712, 1007, 698], [1013, 712, 1013, 698], [1007, 698, 1010, 694], [1010, 694, 1013, 698]], { w: 1.2, opacity: 0.8 });
    a.solid([[1002, 720], [1018, 720], [1017, 728], [1003, 728]], mix(PAL.brass, PAL.soot, 0.2), { amp: 0.4 });
    a.segs([[1003, 723, 1017, 723]], { w: 1.1, opacity: 0.8 });
    out['case-bulb'] = propJob(dir, 'case-bulb', a.svg(), { x: 984, y: 674, w: 52, h: 60 }, { tone: 1 });
  }
  // brass roll-shutter over the fuse board
  {
    const a = new Art(77);
    const brass = mix(PAL.brass, PAL.smog, 0.2);
    a.poly([[1178, 598], [1322, 596], [1323, 792], [1177, 793]], brass, { w: 3 });
    const slats = [];
    for (let y = 612; y < 786; y += 13) slats.push([1181, y + a.j(1), 1320, y - 1 + a.j(1)]);
    a.segs(slats, { w: 1.8, opacity: 0.7 });
    a.segs(slats.map(([x0, y0, x1, y1]) => [x0 + 2, y0 + 3, x1 - 2, y1 + 3]), { w: 1.2, color: PAL.amberPale, opacity: 0.3 });
    a.poly([[1176, 594], [1324, 592], [1324, 610], [1176, 612]], mix(PAL.brass, PAL.soot, 0.35), { w: 2.4 });
    a.poly([[1228, 770], [1272, 769], [1272, 782], [1228, 783]], mix(PAL.brass, PAL.soot, 0.45), { w: 2 });
    a.dots([[1190, 603, 2.6], [1310, 601, 2.6], [1250, 776, 3]], { light: PAL.amberPale });
    a.glaze([[1180, 700], [1240, 690], [1250, 760], [1184, 780]], mix(PAL.rust, PAL.soot, 0.3), 0.3, { amp: 4 });
    a.hatch(1260, 614, 60, 170, { angle: 80, gap: 7, opacity: 0.25 });
    out.shutter = propJob(dir, 'shutter', a.svg(), { x: 1166, y: 584, w: 168, h: 220 }, { tone: 1 });
  }
  // live contacts glowing
  {
    const a = new Art(79);
    let body = radGrad('fuseg', 1250, 695, 130, [[0, PAL.amber, 0.6], [0.4, PAL.amber, 0.3], [1, PAL.amber, 0]]) + `<ellipse cx="1250" cy="695" rx="110" ry="130" fill="url(#fuseg)"/>`;
    const pts = [];
    for (let r = 0; r < 4; r += 1) for (let c = 0; c < 3; c += 1) pts.push([1206 + c * 44, 628 + r * 44, 4.5]);
    a.dots(pts, { color: PAL.amberPale, opacity: 0.95 });
    a.flush({ inkOpacity: 0.9 });
    body += a.svg();
    out['fuse-glow'] = propJob(dir, 'fuse-glow', body, { x: 1140, y: 565, w: 220, h: 260 });
  }
  return out;
}

export function build(dir) {
  return {
    layers: {
      'sky.png': { svg: citySky({ seed: 3, shift: 260, airship: true, airshipX: 830, moonX: 520 }), width: 2080, height: H },
      'mid.png': { svg: mid(), width: W, height: H },
      'fore.png': { svg: fore(), width: 2080, height: H },
    },
    props: props(dir),
  };
}
