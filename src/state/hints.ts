import type { FlitHotspotId, GameState, GetFlitPerch, GetTier1Hint, HotspotManifest } from '../types/game';
import { isLampLit } from './progression';

function nextFlitHotspot(state: GameState): FlitHotspotId | null {
  const { flags, inventory } = state;
  switch (state.tock.roomId) {
    case 'lamp-stair': return null;
    case 'tinkers-yard':
      if (!flags['magnet.taken']) return 'r2.cart';
      if (!flags['keeper.oiled'] && inventory.includes('oilcan')) return 'r2.keeper';
      return flags['steam.on'] && !flags['circuit.closed'] ? 'r2.fuseboard' : null;
    case 'boiler-loft':
      if (!flags['oilcan.taken']) return 'r3.shelf';
      return !flags['steam.on'] && (flags['manifold.wheelFitted'] || inventory.includes('handwheel'))
        ? 'r3.manifold' : null;
  }
}

export const getFlitPerch: GetFlitPerch = (state, room) => {
  if (room.id !== state.tock.roomId) return null;
  const id = nextFlitHotspot(state);
  if (id === null) return null;
  const hotspot: HotspotManifest | undefined = room.hotspots.find((candidate) => candidate.id === id);
  return hotspot && 'flitPerch' in hotspot ? { hotspotId: id, anchor: hotspot.flitPerch } : null;
};

export const getTier1Hint: GetTier1Hint = (state) => {
  if (isLampLit(state)) return null;
  const { flags, inventory } = state;
  switch (state.tock.roomId) {
    case 'lamp-stair':
      if (!flags['grate.fished']) return inventory.includes('magline') ? 'grate-fish' : 'grate-magnet-outline';
      if (!flags['lamp.bulbFitted']) return inventory.includes('bulb') ? 'lamp-fit-bulb' : 'lamp-bulb-needed';
      return 'lamp-no-current';
    case 'tinkers-yard':
      if (!flags['magnet.taken']) return 'cart-magnet';
      if (!flags['keeper.oiled']) return 'keeper-oil-trade';
      if (!flags['circuit.closed']) return flags['steam.on'] ? 'fuseboard-contacts' : 'fuseboard-pressure';
      return null;
    case 'boiler-loft':
      if (!flags['oilcan.taken']) return 'shelf-oilcan';
      if (!flags['manifold.wheelFitted']) return 'manifold-wheel';
      return flags['steam.on'] ? null : 'manifold-gauges';
  }
};
