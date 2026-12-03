import type { Point } from '../types/game';

/**
 * Hit-test helpers for the scene and the debug editor: which hotspot, exit or patch of floor is
 * under the cursor. The rules of movement (walk planning, low zones, reach) live in `src/state/`.
 * Coordinates are design pixels, Y down. Polygons are simple and may be concave.
 */

/** Tolerance in design pixels for "on the boundary". */
const EPSILON = 1e-6;

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Shortest distance from `point` to the closed segment `a`–`b`. */
function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distance(point, a);
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
  return distance(point, { x: a.x + dx * t, y: a.y + dy * t });
}

/** Even-odd test. A point on an edge or vertex counts as inside. */
export function pointInPolygon(point: Point, polygon: readonly Point[]): boolean {
  const count = polygon.length;
  if (count < 3) return false;
  let inside = false;
  for (let i = 0; i < count; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % count];
    if (a === undefined || b === undefined) continue;
    if (distanceToSegment(point, a, b) <= EPSILON) return true;
    if (a.y > point.y !== b.y > point.y) {
      const xAtY = a.x + ((point.y - a.y) / (b.y - a.y)) * (b.x - a.x);
      if (point.x < xAtY) inside = !inside;
    }
  }
  return inside;
}
