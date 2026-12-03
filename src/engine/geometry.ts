import type { Point } from '../types/game';

/**
 * Pure polygon helpers for the walk planner and the manifest checks.
 * Coordinates are design pixels, Y down. Polygons are simple (non self-intersecting) and may be
 * concave; either winding works. Boundaries count as inside everywhere in this file.
 */

/** Tolerance in design pixels for "on the boundary" and "at the same place". */
export const GEOMETRY_EPSILON = 1e-6;

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Shortest distance from `point` to the closed segment `a`–`b`. */
export function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distance(point, a);
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
  return distance(point, { x: a.x + dx * t, y: a.y + dy * t });
}

export function pointOnSegment(point: Point, a: Point, b: Point): boolean {
  return distanceToSegment(point, a, b) <= GEOMETRY_EPSILON;
}

/** Calls `visit` once per polygon edge, including the closing edge. */
function forEachEdge(polygon: readonly Point[], visit: (a: Point, b: Point) => void): void {
  const count = polygon.length;
  for (let i = 0; i < count; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % count];
    if (a && b) visit(a, b);
  }
}

/** Even-odd test. A point on an edge or vertex counts as inside. */
export function pointInPolygon(point: Point, polygon: readonly Point[]): boolean {
  if (polygon.length < 3) return false;
  let onBoundary = false;
  let inside = false;
  forEachEdge(polygon, (a, b) => {
    if (onBoundary) return;
    if (pointOnSegment(point, a, b)) {
      onBoundary = true;
      return;
    }
    if (a.y > point.y !== b.y > point.y) {
      const xAtY = a.x + ((point.y - a.y) / (b.y - a.y)) * (b.x - a.x);
      if (point.x < xAtY) inside = !inside;
    }
  });
  return onBoundary || inside;
}

/** Shortest distance from `point` to the polygon's boundary (0 on the boundary). */
export function distanceToPolygonBoundary(point: Point, polygon: readonly Point[]): number {
  let best = Number.POSITIVE_INFINITY;
  forEachEdge(polygon, (a, b) => {
    best = Math.min(best, distanceToSegment(point, a, b));
  });
  return best;
}

/**
 * Parameters `t` in [0, 1] along `a`→`b` where the segment meets the polygon's boundary:
 * crossings, touches, and the ends of any stretch that runs along an edge. Unsorted.
 */
function boundaryParameters(a: Point, b: Point, polygon: readonly Point[]): number[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const parameters: number[] = [];
  if (lengthSquared === 0) return parameters;

  for (const vertex of polygon) {
    if (pointOnSegment(vertex, a, b)) {
      parameters.push(Math.max(0, Math.min(1, ((vertex.x - a.x) * dx + (vertex.y - a.y) * dy) / lengthSquared)));
    }
  }
  forEachEdge(polygon, (p, q) => {
    const ex = q.x - p.x;
    const ey = q.y - p.y;
    const denominator = dx * ey - dy * ex;
    if (denominator === 0) return; // Parallel: any overlap is covered by the vertex pass above.
    const t = ((p.x - a.x) * ey - (p.y - a.y) * ex) / denominator;
    const u = ((p.x - a.x) * dy - (p.y - a.y) * dx) / denominator;
    const slackT = GEOMETRY_EPSILON / Math.sqrt(lengthSquared);
    const slackU = GEOMETRY_EPSILON / Math.hypot(ex, ey);
    if (t >= -slackT && t <= 1 + slackT && u >= -slackU && u <= 1 + slackU) {
      parameters.push(Math.max(0, Math.min(1, t)));
    }
  });
  return parameters;
}

/** True when every point of the closed segment `a`–`b` is inside the polygon or on its boundary. */
export function segmentInsidePolygon(a: Point, b: Point, polygon: readonly Point[]): boolean {
  if (!pointInPolygon(a, polygon) || !pointInPolygon(b, polygon)) return false;
  const stops = [0, 1, ...boundaryParameters(a, b, polygon)].sort((x, y) => x - y);
  for (let i = 1; i < stops.length; i += 1) {
    const from = stops[i - 1];
    const to = stops[i];
    if (from === undefined || to === undefined || to - from <= 0) continue;
    if (!pointInPolygon(lerpPoint(a, b, (from + to) / 2), polygon)) return false;
  }
  return true;
}

/**
 * The smallest `t` in [0, 1] at which the segment `a`→`b` is inside the polygon or on its
 * boundary, or null when the whole segment stays strictly outside.
 */
export function firstEntryIntoPolygon(a: Point, b: Point, polygon: readonly Point[]): number | null {
  if (pointInPolygon(a, polygon)) return 0;
  const parameters = boundaryParameters(a, b, polygon);
  if (parameters.length > 0) return Math.min(...parameters);
  // No boundary contact: the segment is wholly on one side, and `a` is outside.
  return null;
}

/** Total length of the polyline through `points`. */
export function pathLength(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b) total += distance(a, b);
  }
  return total;
}

/** The point at arc length `along` on the polyline, clamped to its ends. */
export function pointAlongPath(points: readonly Point[], along: number): Point | null {
  const first = points[0];
  if (!first) return null;
  if (along <= 0) return first;
  let remaining = along;
  let last = first;
  for (let i = 1; i < points.length; i += 1) {
    const next = points[i];
    if (!next) continue;
    const length = distance(last, next);
    if (remaining <= length && length > 0) return lerpPoint(last, next, remaining / length);
    remaining -= length;
    last = next;
  }
  return last;
}

/**
 * Shortest route from `from` to `to` that stays inside the polygon (boundary walkable), found on
 * the visibility graph of the two end points and the polygon's vertices.
 *
 * Returns the points to visit in order, excluding `from` and ending at `to`. Returns null when
 * either end is outside the polygon or no route exists.
 */
export function findPath(polygon: readonly Point[], from: Point, to: Point): Point[] | null {
  if (!pointInPolygon(from, polygon) || !pointInPolygon(to, polygon)) return null;
  if (segmentInsidePolygon(from, to, polygon)) return [to];

  // Node 0 is the start, node 1 the goal, the rest are polygon vertices.
  const nodes: Point[] = [from, to, ...polygon];
  const count = nodes.length;
  const best: number[] = nodes.map(() => Number.POSITIVE_INFINITY);
  const previous: number[] = nodes.map(() => -1);
  const done: boolean[] = nodes.map(() => false);
  const visible = new Map<number, boolean>();
  const canSee = (i: number, j: number): boolean => {
    const key = i < j ? i * count + j : j * count + i;
    const cached = visible.get(key);
    if (cached !== undefined) return cached;
    const a = nodes[i];
    const b = nodes[j];
    const result = a !== undefined && b !== undefined && segmentInsidePolygon(a, b, polygon);
    visible.set(key, result);
    return result;
  };

  best[0] = 0;
  for (;;) {
    let current = -1;
    let currentCost = Number.POSITIVE_INFINITY;
    for (let i = 0; i < count; i += 1) {
      const cost = best[i];
      if (!done[i] && cost !== undefined && cost < currentCost) {
        current = i;
        currentCost = cost;
      }
    }
    if (current === -1) return null;
    if (current === 1) break;
    done[current] = true;
    const here = nodes[current];
    if (!here) return null;
    for (let next = 0; next < count; next += 1) {
      if (done[next] || next === current) continue;
      const there = nodes[next];
      if (!there || !canSee(current, next)) continue;
      const cost = currentCost + distance(here, there);
      if (cost < (best[next] ?? Number.POSITIVE_INFINITY)) {
        best[next] = cost;
        previous[next] = current;
      }
    }
  }

  const route: Point[] = [];
  for (let index = 1; index > 0; index = previous[index] ?? -1) {
    const node = nodes[index];
    if (!node) return null;
    // Skip a vertex that coincides with the point after it (for example a goal on a vertex).
    const following = route[0];
    if (!following || distance(node, following) > GEOMETRY_EPSILON) route.unshift(node);
  }
  // Drop a leading vertex that coincides with the start.
  const first = route[0];
  if (first && route.length > 1 && distance(first, from) <= GEOMETRY_EPSILON) route.shift();
  return route;
}

/** True when the points are the same place within the geometry tolerance. */
export function samePoint(a: Point, b: Point): boolean {
  return distance(a, b) <= GEOMETRY_EPSILON;
}

/** Twice the signed area of the polygon. Zero means it is degenerate. */
export function signedArea2(polygon: readonly Point[]): number {
  let sum = 0;
  forEachEdge(polygon, (a, b) => {
    sum += a.x * b.y - a.y * b.x;
  });
  return sum;
}
