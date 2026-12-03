import type {
  CreateGameState, GameAction, GameState, Height, ReduceGame, SliceManifest, TockPose,
} from '../types/game';
import { canWalkSegment, isPointOnNav, lowZoneAt, planWalk, samePoint } from './geometry';
import { getInitialContactRotations, isValveAligned, traceContactBoard, turnContact, turnValve } from './minigames';
import {
  canOpenPanel, canReachHotspot, getAcceptedItem, getRecipeResult, initialFlags, itemUses, panels, pickups,
  shouldPlayEnding,
} from './progression';

export const createGameState: CreateGameState = (manifest) => ({
  tock: { roomId: manifest.start.roomId, feet: { ...manifest.start.feet }, height: 'normal' },
  inventory: [],
  flags: { ...initialFlags },
  miniGames: {
    active: null,
    valveWheels: [0, 0, 0],
    contactRotations: getInitialContactRotations(manifest.contactBoard),
  },
  endingSeen: false,
});

const heightStep: Record<Height, number> = { short: 0, normal: 1, tall: 2 };

function setPose(state: GameState, pose: TockPose, manifest: SliceManifest): GameState {
  const current = state.tock;
  if (pose.roomId !== current.roomId) return state;
  const room = manifest.rooms[pose.roomId];
  if (!isPointOnNav(room, pose.feet) || (pose.height !== 'short' && lowZoneAt(room, pose.feet))) return state;

  if (samePoint(current.feet, pose.feet)) {
    if (Math.abs(heightStep[pose.height] - heightStep[current.height]) !== 1) return state;
  } else if (pose.height === 'tall' || pose.height !== current.height
    || !canWalkSegment(room, current.feet, pose.feet, pose.height)) {
    return state;
  }
  return { ...state, tock: { ...pose, feet: { ...pose.feet } } };
}

function takeExit(
  state: GameState, action: Extract<GameAction, { type: 'take-exit' }>, manifest: SliceManifest,
): GameState {
  if (action.roomId !== state.tock.roomId) return state;
  const room = manifest.rooms[action.roomId];
  const exit = room.exits.find((candidate) => candidate.id === action.exitId);
  if (!exit) return state;

  const height = state.tock.height === 'short' ? 'short' : 'normal';
  const feet = state.tock.feet;
  if (action.mode === 'walk' && !samePoint(feet, exit.standPoint)) return state;
  if (action.mode === 'skip' && planWalk(room, feet, exit.standPoint, height).kind !== 'complete') return state;

  const destination = manifest.rooms[exit.destination];
  const arrival = destination.arrivals[exit.id];
  if (!arrival || !isPointOnNav(destination, arrival) || lowZoneAt(destination, arrival)) return state;
  return { ...state, tock: { roomId: destination.id, feet: { ...arrival }, height } };
}

function interact(
  state: GameState, { hotspotId }: Extract<GameAction, { type: 'interact' }>, manifest: SliceManifest,
): GameState {
  const pickup = pickups[hotspotId];
  if (pickup && !state.flags[pickup.flag] && canReachHotspot(state, hotspotId, manifest)) {
    return {
      ...state,
      inventory: [...state.inventory, pickup.item],
      flags: { ...state.flags, [pickup.flag]: true },
    };
  }
  for (const panel of ['valve-manifold', 'contact-board'] as const) {
    if (panels[panel].hotspot === hotspotId && canOpenPanel(state, panel, manifest)) {
      return { ...state, miniGames: { ...state.miniGames, active: panel } };
    }
  }
  return state;
}

function combine(state: GameState, { first, second }: Extract<GameAction, { type: 'combine' }>): GameState {
  const result = getRecipeResult(first, second);
  const firstSlot = state.inventory.indexOf(first);
  const secondSlot = state.inventory.indexOf(second);
  if (result === null || firstSlot < 0 || secondSlot < 0) return state;

  const inventory = [...state.inventory];
  inventory[Math.min(firstSlot, secondSlot)] = result;
  inventory.splice(Math.max(firstSlot, secondSlot), 1);
  return { ...state, inventory };
}

function use(
  state: GameState, { itemId, hotspotId }: Extract<GameAction, { type: 'use' }>, manifest: SliceManifest,
): GameState {
  const rule = itemUses[hotspotId];
  const slot = state.inventory.indexOf(itemId);
  if (!rule || slot < 0 || getAcceptedItem(state, hotspotId) !== itemId
    || !canReachHotspot(state, hotspotId, manifest)) return state;

  const inventory = [...state.inventory];
  inventory.splice(slot, 1);
  if (rule.reward !== undefined) inventory.push(rule.reward);
  return { ...state, inventory, flags: { ...state.flags, [rule.flag]: true } };
}

function reduceOpenPanel(state: GameState, action: GameAction, manifest: SliceManifest): GameState {
  const current = state.miniGames;
  if (action.type === 'close-panel' && action.panel === current.active) {
    return { ...state, miniGames: { ...current, active: null } };
  }
  if (current.active === 'valve-manifold' && action.type === 'turn-valve') {
    return { ...state, miniGames: { ...current, valveWheels: turnValve(current.valveWheels, action.wheel) } };
  }
  if (current.active === 'valve-manifold' && action.type === 'valve-settled' && isValveAligned(current.valveWheels)
    && canOpenPanel(state, 'valve-manifold', manifest)) {
    return { ...state, miniGames: { ...current, active: null }, flags: { ...state.flags, 'steam.on': true } };
  }
  if (current.active === 'contact-board' && action.type === 'turn-contact') {
    const contactRotations = turnContact(current.contactRotations, action.cell);
    if (traceContactBoard(manifest.contactBoard, contactRotations).terminalPowered) {
      return {
        ...state,
        miniGames: { ...current, contactRotations, active: null },
        flags: { ...state.flags, 'circuit.closed': true },
      };
    }
    return { ...state, miniGames: { ...current, contactRotations } };
  }
  return state;
}

export const reduceGame: ReduceGame = (state, action, manifest) => {
  if (state.miniGames.active !== null) return reduceOpenPanel(state, action, manifest);

  switch (action.type) {
    case 'set-pose': return setPose(state, action.pose, manifest);
    case 'take-exit': return takeExit(state, action, manifest);
    case 'interact': return interact(state, action, manifest);
    case 'combine': return combine(state, action);
    case 'use': return use(state, action, manifest);
    case 'ending-seen': return shouldPlayEnding(state) ? { ...state, endingSeen: true } : state;
    default: return state;
  }
};
