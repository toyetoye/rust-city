import type { RoomManifest } from '../types/game';

/**
 * R3. Plank floor of the boiler loft. Door and high shelf on the near (west) side, a steam leak
 * across the whole walkway in the middle, the valve manifold beyond it.
 */
export const boilerLoft: RoomManifest = {
  id: 'boiler-loft',
  navPolygon: [
    { x: 100, y: 860 },
    { x: 1820, y: 855 },
    { x: 1850, y: 1000 },
    { x: 70, y: 1000 },
  ],
  depthBand: { frontY: 1010, backY: 840 },
  lowZones: [
    {
      // Wider than the floor is deep, so there is no way round at normal height.
      id: 'r3.leak',
      polygon: [
        { x: 960, y: 835 },
        { x: 1140, y: 835 },
        { x: 1160, y: 1015 },
        { x: 940, y: 1015 },
      ],
    },
  ],
  hotspots: [
    {
      // Oil can on the high shelf, near side of the leak. Tall only.
      id: 'r3.shelf',
      hitArea: [
        { x: 490, y: 530 },
        { x: 640, y: 530 },
        { x: 640, y: 630 },
        { x: 490, y: 630 },
      ],
      grabPoint: { x: 560, y: 590 },
      standPoint: { x: 540, y: 900 },
      acceptedHeights: ['tall'],
      flitPerch: { x: 660, y: 540 },
    },
    {
      // Valve manifold, far side of the leak. Stand-point is well outside the low zone.
      id: 'r3.manifold',
      hitArea: [
        { x: 1440, y: 600 },
        { x: 1640, y: 600 },
        { x: 1640, y: 800 },
        { x: 1440, y: 800 },
      ],
      grabPoint: { x: 1530, y: 710 },
      standPoint: { x: 1500, y: 900 },
      acceptedHeights: ['normal'],
      flitPerch: { x: 1410, y: 590 },
    },
  ],
  exits: [
    {
      id: 'r3.west',
      destination: 'tinkers-yard',
      hitArea: [
        { x: 0, y: 520 },
        { x: 160, y: 520 },
        { x: 160, y: 1010 },
        { x: 0, y: 1010 },
      ],
      standPoint: { x: 130, y: 940 },
    },
  ],
  arrivals: { 'r2.east': { x: 220, y: 940 } },
};
