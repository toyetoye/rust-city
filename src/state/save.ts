import type { GameState, ItemId, MakeSave, ReadSave, SliceManifest } from '../types/game';
import { isPointOnNav, lowZoneAt } from './geometry';
import { validateManifest } from './manifest';
import { getInitialContactRotations, isValveAligned, traceContactBoard } from './minigames';
import { canOpenPanel, initialFlags, isLampLit } from './progression';

const flagIds = Object.keys(initialFlags);
const heights = ['short', 'normal', 'tall'];
const roomIds = ['lamp-stair', 'tinkers-yard', 'boiler-loft'];
const items: readonly ItemId[] = ['wire', 'magnet', 'magline', 'handwheel', 'oilcan', 'bulb'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return isRecord(value) && Object.keys(value).length === fields.length
    && fields.every((key) => Object.hasOwn(value, key));
}

function isQuarterTurn(value: unknown): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 3;
}

function isList(value: unknown, length: number, isEntry: (entry: unknown) => boolean): boolean {
  return Array.isArray(value) && value.length === length && [...value].every(isEntry);
}

function hasStateShape(value: unknown): value is GameState {
  if (!hasFields(value, ['tock', 'inventory', 'flags', 'miniGames', 'endingSeen'])) return false;
  const { tock, inventory, flags, miniGames, endingSeen } = value;

  return hasFields(tock, ['roomId', 'feet', 'height'])
    && typeof tock.roomId === 'string' && roomIds.includes(tock.roomId)
    && typeof tock.height === 'string' && heights.includes(tock.height)
    && hasFields(tock.feet, ['x', 'y']) && Number.isFinite(tock.feet.x) && Number.isFinite(tock.feet.y)
    && Array.isArray(inventory) && inventory.length <= items.length
    && [...inventory].every((item) => items.includes(item))
    && hasFields(flags, flagIds) && flagIds.every((flag) => typeof flags[flag] === 'boolean')
    && hasFields(miniGames, ['active', 'valveWheels', 'contactRotations'])
    && (miniGames.active === null || miniGames.active === 'valve-manifold' || miniGames.active === 'contact-board')
    && isList(miniGames.valveWheels, 3, isQuarterTurn)
    && isList(miniGames.contactRotations, 4, (row) => isList(row, 4, isQuarterTurn))
    && typeof endingSeen === 'boolean';
}

function matchesProgression({ flags, inventory }: GameState): boolean {
  const held = new Set(inventory);
  if (held.size !== inventory.length) return false;

  const lineMade = held.has('magline') || flags['grate.fished'];
  if ((lineMade && !(flags['wire.taken'] && flags['magnet.taken']))
    || (flags['manifold.wheelFitted'] && !flags['grate.fished'])
    || (flags['steam.on'] && !flags['manifold.wheelFitted'])
    || (flags['circuit.closed'] && !flags['steam.on'])
    || (flags['keeper.oiled'] && !flags['oilcan.taken'])
    || (flags['lamp.bulbFitted'] && !flags['keeper.oiled'])) return false;

  const expected: Record<ItemId, boolean> = {
    wire: flags['wire.taken'] && !lineMade,
    magnet: flags['magnet.taken'] && !lineMade,
    magline: lineMade && !flags['grate.fished'],
    handwheel: flags['grate.fished'] && !flags['manifold.wheelFitted'],
    oilcan: flags['oilcan.taken'] && !flags['keeper.oiled'],
    bulb: flags['keeper.oiled'] && !flags['lamp.bulbFitted'],
  };
  return items.every((item) => held.has(item) === expected[item]);
}

function matchesPanels(state: GameState, manifest: SliceManifest): boolean {
  const { flags, miniGames: { active, valveWheels, contactRotations } } = state;
  if (active !== null && !canOpenPanel(state, active, manifest)) return false;
  if (!flags['manifold.wheelFitted'] && valveWheels.some((wheel) => wheel !== 0)) return false;
  if (flags['steam.on'] && !isValveAligned(valveWheels)) return false;

  const initial = getInitialContactRotations(manifest.contactBoard);
  if (!flags['steam.on'] && contactRotations.some((row, y) => row.some((turn, x) => turn !== initial[y]?.[x]))) {
    return false;
  }
  return flags['circuit.closed'] === traceContactBoard(manifest.contactBoard, contactRotations).terminalPowered;
}

export const makeSave: MakeSave = (state) => ({ version: 1, state });

export const readSave: ReadSave = (value, manifest) => {
  if (!isRecord(value) || !Object.hasOwn(value, 'version') || typeof value.version !== 'number'
    || !Number.isSafeInteger(value.version) || value.version < 0) return { kind: 'invalid' };
  if (value.version !== 1) return { kind: 'unsupported-version', version: value.version };
  if (!hasFields(value, ['version', 'state']) || !hasStateShape(value.state) || validateManifest(manifest).length > 0) {
    return { kind: 'invalid' };
  }

  const state = value.state;
  const { tock, endingSeen } = state;
  const room = manifest.rooms[tock.roomId];
  if (!isPointOnNav(room, tock.feet) || (tock.height !== 'short' && lowZoneAt(room, tock.feet))
    || (endingSeen && !isLampLit(state)) || !matchesProgression(state) || !matchesPanels(state, manifest)) {
    return { kind: 'invalid' };
  }
  return { kind: 'loaded', state };
};
