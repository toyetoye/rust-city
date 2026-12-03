import type { SliceManifest } from '../types/game';
import { boilerLoft } from './boilerLoft';
import { contactBoard } from './contactBoard';
import { lampStair } from './lampStair';
import { tinkersYard } from './tinkersYard';

/** The complete Lamp Quarter slice. Coordinates are design pixels at 1920×1080, Y down. */
export const sliceManifest: SliceManifest = {
  rooms: {
    'lamp-stair': lampStair,
    'tinkers-yard': tinkersYard,
    'boiler-loft': boilerLoft,
  },
  start: { roomId: 'lamp-stair', feet: { x: 300, y: 930 } },
  contactBoard,
};
