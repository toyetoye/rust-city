import type { GameAction, GameState, SliceManifest } from '../types/game';
import { createGameState, makeSave, readSave, reduceGame } from './state';

const SAVE_KEY = 'rust-city.save.v1';

export type StoreListener = (state: GameState, previous: GameState, action: GameAction | null) => void;

/** Holds the one GameState, runs the reducer, autosaves after every change that sticks. */
export class Store {
  private current: GameState;
  private readonly listeners = new Set<StoreListener>();

  constructor(
    public manifest: SliceManifest,
    private readonly persist: boolean,
  ) {
    this.current = (persist ? this.load() : null) ?? createGameState(manifest);
  }

  get state(): GameState {
    return this.current;
  }

  /** Returns true when the action changed the state. */
  dispatch(action: GameAction): boolean {
    const previous = this.current;
    const next = reduceGame(previous, action, this.manifest);
    if (next === previous) return false;
    this.current = next;
    this.save();
    for (const listener of this.listeners) listener(next, previous, action);
    return true;
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Start over: wipes the save and resets to a fresh game. */
  reset(): void {
    const previous = this.current;
    this.current = createGameState(this.manifest);
    this.save();
    for (const listener of this.listeners) listener(this.current, previous, null);
  }

  private load(): GameState | null {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw === null) return null;
      const result = readSave(JSON.parse(raw) as unknown, this.manifest);
      return result.kind === 'loaded' ? result.state : null;
    } catch {
      return null;
    }
  }

  private save(): void {
    if (!this.persist) return;
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(makeSave(this.current)));
    } catch {
      // Storage full or blocked: the game still plays, it just will not resume.
    }
  }
}
