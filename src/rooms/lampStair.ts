import type { RoomManifest } from '../types/game';

/** R1. Quay under the iron footbridge; Tock's alcove on the left, the great lamp on the right. */
export const lampStair: RoomManifest = {
  id: 'lamp-stair',
  navPolygon: [
    { x: 150, y: 860 },
    { x: 620, y: 845 },
    { x: 1250, y: 845 },
    { x: 1800, y: 860 },
    { x: 1840, y: 990 },
    { x: 1300, y: 1010 },
    { x: 600, y: 1010 },
    { x: 120, y: 985 },
  ],
  depthBand: { frontY: 1010, backY: 830 },
  lowZones: [],
  hotspots: [
    {
      // Copper wire coil snagged under the footbridge railing. Tall only.
      id: 'r1.wire',
      hitArea: [
        { x: 690, y: 520 },
        { x: 782, y: 520 },
        { x: 782, y: 624 },
        { x: 690, y: 624 },
      ],
      grabPoint: { x: 735, y: 580 },
      standPoint: { x: 720, y: 900 },
      acceptedHeights: ['tall'],
    },
    {
      // Drain grate in the quay floor. Short only.
      id: 'r1.grate',
      hitArea: [
        { x: 985, y: 940 },
        { x: 1105, y: 940 },
        { x: 1118, y: 992 },
        { x: 972, y: 992 },
      ],
      grabPoint: { x: 1040, y: 965 },
      standPoint: { x: 1000, y: 950 },
      acceptedHeights: ['short'],
    },
    {
      // Socket under the pendant shade of the great lamp. Tall only.
      id: 'r1.lamp',
      hitArea: [
        { x: 1372, y: 470 },
        { x: 1508, y: 470 },
        { x: 1508, y: 640 },
        { x: 1372, y: 640 },
      ],
      grabPoint: { x: 1440, y: 585 },
      standPoint: { x: 1420, y: 910 },
      acceptedHeights: ['tall'],
    },
  ],
  exits: [
    {
      id: 'r1.east',
      destination: 'tinkers-yard',
      hitArea: [
        { x: 1770, y: 540 },
        { x: 1920, y: 540 },
        { x: 1920, y: 1010 },
        { x: 1770, y: 1010 },
      ],
      standPoint: { x: 1790, y: 930 },
    },
  ],
  arrivals: { 'r2.west': { x: 1700, y: 930 } },
};
