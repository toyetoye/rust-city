import type {
  FlagId, GameState, GetAcceptedItem, GetRecipeResult, InteractionHotspotId, IsLampLit,
  ItemId, MiniGameId, ShouldPlayEnding, SliceManifest,
} from '../types/game';
import { checkReach } from './geometry';

export const initialFlags = {
  'wire.taken': false,
  'magnet.taken': false,
  'oilcan.taken': false,
  'grate.fished': false,
  'keeper.oiled': false,
  'manifold.wheelFitted': false,
  'steam.on': false,
  'circuit.closed': false,
  'lamp.bulbFitted': false,
} satisfies Record<FlagId, boolean>;

export const pickups: Readonly<Partial<Record<InteractionHotspotId, { item: ItemId; flag: FlagId }>>> = {
  'r1.wire': { item: 'wire', flag: 'wire.taken' },
  'r2.cart': { item: 'magnet', flag: 'magnet.taken' },
  'r3.shelf': { item: 'oilcan', flag: 'oilcan.taken' },
};

interface ItemUse {
  readonly item: ItemId;
  readonly flag: FlagId;
  readonly reward?: ItemId;
}

export const itemUses: Readonly<Partial<Record<InteractionHotspotId, ItemUse>>> = {
  'r1.grate': { item: 'magline', flag: 'grate.fished', reward: 'handwheel' },
  'r2.keeper': { item: 'oilcan', flag: 'keeper.oiled', reward: 'bulb' },
  'r3.manifold': { item: 'handwheel', flag: 'manifold.wheelFitted' },
  'r1.lamp': { item: 'bulb', flag: 'lamp.bulbFitted' },
};

interface PanelRule {
  readonly hotspot: InteractionHotspotId;
  readonly requires: FlagId;
  readonly solved: FlagId;
}

export const panels: Readonly<Record<MiniGameId, PanelRule>> = {
  'valve-manifold': { hotspot: 'r3.manifold', requires: 'manifold.wheelFitted', solved: 'steam.on' },
  'contact-board': { hotspot: 'r2.fuseboard', requires: 'steam.on', solved: 'circuit.closed' },
};

export function canReachHotspot(state: GameState, id: InteractionHotspotId, manifest: SliceManifest): boolean {
  const room = manifest.rooms[state.tock.roomId];
  const hotspot = room.hotspots.find((candidate) => candidate.id === id);
  return hotspot !== undefined && checkReach(room, state.tock, hotspot).block === null;
}

export function canOpenPanel(state: GameState, panel: MiniGameId, manifest: SliceManifest): boolean {
  const { hotspot, requires, solved } = panels[panel];
  return state.flags[requires] && !state.flags[solved] && canReachHotspot(state, hotspot, manifest);
}

export const getRecipeResult: GetRecipeResult = (first, second) =>
  (first === 'wire' && second === 'magnet') || (first === 'magnet' && second === 'wire') ? 'magline' : null;

export const getAcceptedItem: GetAcceptedItem = (state, hotspotId) => {
  const use = itemUses[hotspotId];
  return use && !state.flags[use.flag] ? use.item : null;
};

export const isLampLit: IsLampLit = (state) => state.flags['circuit.closed'] && state.flags['lamp.bulbFitted'];

export const shouldPlayEnding: ShouldPlayEnding = (state) =>
  state.tock.roomId === 'lamp-stair' && state.miniGames.active === null && !state.endingSeen && isLampLit(state);
