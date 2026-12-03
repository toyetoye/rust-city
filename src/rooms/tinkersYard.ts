import type { RoomManifest } from '../types/game';

/**
 * R2. Cobbled yard: wheel-less handcart on the left (a notch in the floor), the Scale-keeper's
 * booth in the middle, the boiler-house wall with fuse board and vent on the right.
 */
export const tinkersYard: RoomManifest = {
  id: 'tinkers-yard',
  navPolygon: [
    { x: 90, y: 870 },
    { x: 330, y: 860 },
    { x: 340, y: 905 },
    { x: 560, y: 905 },
    { x: 570, y: 858 },
    { x: 1840, y: 850 },
    { x: 1860, y: 995 },
    { x: 60, y: 1000 },
  ],
  depthBand: { frontY: 1010, backY: 830 },
  lowZones: [],
  hotspots: [
    {
      // Horseshoe magnet stuck to the underside of the cart. Short only (it is under the bed).
      id: 'r2.cart',
      hitArea: [
        { x: 330, y: 760 },
        { x: 580, y: 760 },
        { x: 580, y: 905 },
        { x: 330, y: 905 },
      ],
      grabPoint: { x: 470, y: 880 },
      standPoint: { x: 450, y: 930 },
      acceptedHeights: ['short'],
      flitPerch: { x: 560, y: 790 },
    },
    {
      // The Scale-keeper behind the booth counter.
      id: 'r2.keeper',
      hitArea: [
        { x: 770, y: 540 },
        { x: 930, y: 540 },
        { x: 930, y: 790 },
        { x: 770, y: 790 },
      ],
      grabPoint: { x: 880, y: 720 },
      standPoint: { x: 840, y: 900 },
      acceptedHeights: ['normal'],
      flitPerch: { x: 770, y: 620 },
    },
    {
      // Bulb in a glass case at the end of the counter.
      id: 'r2.bulbcase',
      hitArea: [
        { x: 960, y: 640 },
        { x: 1060, y: 640 },
        { x: 1060, y: 770 },
        { x: 960, y: 770 },
      ],
      grabPoint: { x: 1010, y: 715 },
      standPoint: { x: 980, y: 900 },
      acceptedHeights: ['normal'],
    },
    {
      // Fuse board on the boiler-house wall, behind a brass shutter until the steam is on.
      id: 'r2.fuseboard',
      hitArea: [
        { x: 1180, y: 600 },
        { x: 1320, y: 600 },
        { x: 1320, y: 790 },
        { x: 1180, y: 790 },
      ],
      grabPoint: { x: 1250, y: 700 },
      standPoint: { x: 1230, y: 890 },
      acceptedHeights: ['normal'],
      flitPerch: { x: 1340, y: 630 },
    },
    {
      // Vent grille high on the wall; a peek into the loft. Tall only.
      id: 'r2.vent',
      hitArea: [
        { x: 1490, y: 520 },
        { x: 1620, y: 520 },
        { x: 1620, y: 620 },
        { x: 1490, y: 620 },
      ],
      grabPoint: { x: 1555, y: 575 },
      standPoint: { x: 1540, y: 890 },
      acceptedHeights: ['tall'],
    },
  ],
  exits: [
    {
      id: 'r2.west',
      destination: 'lamp-stair',
      hitArea: [
        { x: 0, y: 540 },
        { x: 150, y: 540 },
        { x: 150, y: 1010 },
        { x: 0, y: 1010 },
      ],
      standPoint: { x: 120, y: 935 },
    },
    {
      id: 'r2.east',
      destination: 'boiler-loft',
      hitArea: [
        { x: 1730, y: 520 },
        { x: 1920, y: 520 },
        { x: 1920, y: 1010 },
        { x: 1730, y: 1010 },
      ],
      standPoint: { x: 1800, y: 930 },
    },
  ],
  arrivals: {
    'r1.east': { x: 210, y: 935 },
    'r3.west': { x: 1700, y: 930 },
  },
};
