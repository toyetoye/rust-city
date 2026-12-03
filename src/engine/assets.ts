import type Phaser from 'phaser';
import type { RoomId } from '../types/game';

/**
 * Every PNG under assets/backgrounds/<room>/ and src/engine/art/ is bundled and loaded by name:
 *   assets/backgrounds/lamp-stair/mid.png        -> texture key  "lamp-stair/mid"
 *   assets/backgrounds/overlays/paper-grain.png  -> "overlays/paper-grain"
 *   src/engine/art/tock-head.png                 -> "art/tock-head"
 */
const backgroundUrls = import.meta.glob<string>('../../assets/backgrounds/*/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});
const artUrls = import.meta.glob<string>('./art/*.png', { eager: true, query: '?url', import: 'default' });
const propBoxes = import.meta.glob<Record<string, PropBox>>('../../assets/backgrounds/*/props.json', {
  eager: true,
  import: 'default',
});

export interface PropBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function keyed(urls: Record<string, string>, prefix: (path: string) => string): Map<string, string> {
  const out = new Map<string, string>();
  for (const [path, url] of Object.entries(urls)) out.set(prefix(path), url);
  return out;
}

const textures = new Map<string, string>([
  ...keyed(backgroundUrls, (path) => path.replace(/^.*assets\/backgrounds\//, '').replace(/\.png$/, '')),
  ...keyed(artUrls, (path) => `art/${path.replace(/^.*\/art\//, '').replace(/\.png$/, '')}`),
]);

export function preloadTextures(scene: Phaser.Scene): void {
  for (const [key, url] of textures) scene.load.image(key, url);
}

export function hasTexture(key: string): boolean {
  return textures.has(key);
}

/** Top-left position and size of a room prop, as written by the background build. */
export function propBox(room: RoomId, name: string): PropBox | null {
  for (const [path, boxes] of Object.entries(propBoxes)) {
    if (path.includes(`/backgrounds/${room}/`)) return boxes[name] ?? null;
  }
  return null;
}
