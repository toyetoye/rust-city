import type {
  CheckReach, DepthScaleAt, Height, LowZoneAt, PlanWalk, Point, Polygon, RoomManifest, TravelHeight,
} from '../types/game';

const epsilon = 1e-8;
const shoulderHeight: Readonly<Record<Height, number>> = { short: 70, normal: 150, tall: 290 };
const standTolerance = 24;
const armLength = 110;

type Edge = readonly [Point, Point];

export function isFinitePoint(point: Point | undefined): point is Point {
  return point != null && Number.isFinite(point.x) && Number.isFinite(point.y);
}

export function samePoint(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon;
}

function offset(from: Point, to: Point): Point {
  return { x: to.x - from.x, y: to.y - from.y };
}

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

function dot(a: Point, b: Point): number {
  return a.x * b.x + a.y * b.y;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function atFraction(from: Point, to: Point, fraction: number): Point {
  return { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction };
}

function edges(polygon: Polygon): Edge[] {
  return polygon.map((point, index) => [point, polygon[index + 1] ?? polygon[0]]);
}

function onSegment(point: Point, [from, to]: Edge): boolean {
  if (samePoint(from, to)) return samePoint(point, from);
  const vector = offset(from, to);
  const relative = offset(from, point);
  const length = Math.hypot(vector.x, vector.y);
  const projection = dot(vector, relative) / length;
  return Math.abs(cross(vector, relative)) <= epsilon * length
    && projection >= -epsilon && projection <= length + epsilon;
}

function containsPoint(polygon: Polygon, point: Point): boolean {
  if (!isFinitePoint(point)) return false;
  let inside = false;
  for (const edge of edges(polygon)) {
    if (onSegment(point, edge)) return true;
    const [a, b] = edge;
    if ((a.y > point.y) !== (b.y > point.y)
      && point.x < a.x + (point.y - a.y) * (b.x - a.x) / (b.y - a.y)) inside = !inside;
  }
  return inside;
}

// Fractions on the first segment, including endpoints of collinear overlap.
function intersections([from, to]: Edge, [a, b]: Edge): number[] {
  const u = offset(from, to);
  const v = offset(a, b);
  const relative = offset(from, a);
  const length = distance(from, to);
  const determinant = cross(u, v);
  if (length <= epsilon) return onSegment(from, [a, b]) ? [0] : [];
  if (Math.abs(determinant) <= epsilon * length) {
    if (Math.abs(cross(u, relative)) > epsilon * length) return [];
    const begin = dot(u, relative) / (length * length);
    const end = dot(u, offset(from, b)) / (length * length);
    const lo = Math.max(0, Math.min(begin, end));
    const hi = Math.min(1, Math.max(begin, end));
    return lo <= hi ? [lo, hi] : [];
  }
  const t = cross(relative, v) / determinant;
  const s = cross(relative, u) / determinant;
  const tolerance = epsilon / length;
  const otherTolerance = epsilon / distance(a, b);
  return t >= -tolerance && t <= 1 + tolerance && s >= -otherTolerance && s <= 1 + otherTolerance
    ? [Math.max(0, Math.min(1, t))] : [];
}

export function isSimplePolygon(polygon: Polygon): boolean {
  if (!Array.isArray(polygon) || polygon.length < 3 || !Array.from(polygon).every(isFinitePoint)) return false;
  const boundary = edges(polygon);
  let twiceArea = 0;
  for (let i = 0; i < boundary.length; i++) {
    const edge = boundary[i]!;
    if (samePoint(...edge)) return false;
    twiceArea += cross(edge[0], edge[1]);
    const next = boundary[(i + 1) % boundary.length]!;
    if (onSegment(next[1], edge) || onSegment(edge[0], next)) return false;
    for (let j = i + 2; j < boundary.length; j++) {
      if (i === 0 && j === boundary.length - 1) continue;
      if (intersections(edge, boundary[j]!).length > 0) return false;
    }
  }
  return Math.abs(twiceArea) > epsilon;
}

function segmentInside(polygon: Polygon, from: Point, to: Point): boolean {
  if (!containsPoint(polygon, from) || !containsPoint(polygon, to)) return false;
  const cuts = [0, ...edges(polygon).flatMap((edge) => intersections([from, to], edge)), 1];
  cuts.sort((a, b) => a - b);
  return cuts.slice(1).every((t, i) => containsPoint(polygon, atFraction(from, to, (cuts[i]! + t) / 2)));
}

function firstContact(polygon: Polygon, from: Point, to: Point): number | undefined {
  if (containsPoint(polygon, from)) return 0;
  const cuts = edges(polygon).flatMap((edge) => intersections([from, to], edge));
  return cuts.length > 0 ? Math.min(...cuts) : containsPoint(polygon, to) ? 1 : undefined;
}

export function isPointOnNav(room: RoomManifest, point: Point): boolean {
  return containsPoint(room.navPolygon, point);
}

export const lowZoneAt: LowZoneAt = (room, feet) =>
  room.lowZones.find((zone) => containsPoint(zone.polygon, feet))?.id ?? null;

export function canWalkSegment(room: RoomManifest, from: Point, to: Point, height: TravelHeight): boolean {
  return segmentInside(room.navPolygon, from, to)
    && (height === 'short' || room.lowZones.every((zone) => firstContact(zone.polygon, from, to) === undefined));
}

function shortestPath(
  from: Point,
  to: Point,
  corners: readonly Point[],
  clear: (a: Point, b: Point) => boolean,
): readonly Point[] | null {
  if (clear(from, to)) return samePoint(from, to) ? [] : [to];
  const nodes = [from, to, ...corners.filter((point) => !samePoint(point, from) && !samePoint(point, to))];
  const distances = nodes.map((_, i) => i === 0 ? 0 : Infinity);
  const previous = nodes.map(() => -1);
  const visited = new Set<number>();
  while (true) {
    let nearest = -1;
    let cost = Infinity;
    for (const [i, value] of distances.entries()) {
      if (!visited.has(i) && value < cost) {
        nearest = i;
        cost = value;
      }
    }
    if (nearest === -1) return null;
    if (nearest === 1) {
      const path: Point[] = [];
      for (let index = nearest; index !== 0; index = previous[index]!) path.push(nodes[index]!);
      return path.reverse();
    }
    visited.add(nearest);
    const current = nodes[nearest]!;
    for (const [i, point] of nodes.entries()) {
      const candidate = cost + distance(current, point);
      if (!visited.has(i) && candidate < distances[i]! && clear(current, point)) {
        distances[i] = candidate;
        previous[i] = nearest;
      }
    }
  }
}

function distanceToEdge(point: Point, [a, b]: Edge): number {
  const vector = offset(a, b);
  const squaredLength = dot(vector, vector);
  const fraction = squaredLength === 0 ? 0 : dot(offset(a, point), vector) / squaredLength;
  return distance(point, atFraction(a, b, Math.max(0, Math.min(1, fraction))));
}

function normalPathCorners(room: RoomManifest): Point[] {
  const navBoundary = edges(room.navPolygon);
  const lowBoundary = room.lowZones.flatMap((zone) => edges(zone.polygon));
  const boundary = [...navBoundary, ...lowBoundary];
  const clean = (point: Point) => isPointOnNav(room, point) && lowZoneAt(room, point) === null;
  const corners = room.navPolygon.filter(clean);
  const contacts = room.lowZones.flatMap((zone) => [...zone.polygon]);

  for (const edge of navBoundary) {
    for (const lowEdge of lowBoundary) {
      for (const t of intersections(edge, lowEdge)) contacts.push(atFraction(...edge, t));
    }
  }

  // Adjacent boundaries partition each contact into free and blocked sectors.
  // Offset into free sectors so a path never rests on a closed low-zone edge.
  for (const point of contacts) {
    if (!isPointOnNav(room, point)) continue;
    const angles: number[] = [];
    let clearance = 0.01;
    for (const edge of boundary) {
      if (onSegment(point, edge)) {
        for (const end of edge) {
          if (!samePoint(point, end)) angles.push(Math.atan2(end.y - point.y, end.x - point.x));
        }
      } else {
        clearance = Math.min(clearance, distanceToEdge(point, edge) / 4);
      }
    }
    angles.sort((a, b) => a - b);
    for (const [i, angle] of angles.entries()) {
      const end = angles[i + 1] ?? angles[0]! + 2 * Math.PI;
      if (end - angle <= epsilon) continue;
      for (const direction of [angle, (angle + end) / 2]) {
        const candidate = {
          x: point.x + clearance * Math.cos(direction),
          y: point.y + clearance * Math.sin(direction),
        };
        if (clean(candidate)) corners.push(candidate);
      }
    }
  }
  return corners;
}

export const planWalk: PlanWalk = (room, from, to, height) => {
  if (!isPointOnNav(room, from) || !isPointOnNav(room, to)) return { kind: 'no-path' };
  if (height === 'normal' && lowZoneAt(room, from) !== null) return { kind: 'no-path' };
  const shortPath = shortestPath(from, to, room.navPolygon, (a, b) => canWalkSegment(room, a, b, 'short'));
  if (!shortPath) return { kind: 'no-path' };
  if (height === 'short' || room.lowZones.length === 0) return { kind: 'complete', waypoints: shortPath };

  const legal = (a: Point, b: Point) => canWalkSegment(room, a, b, 'normal');
  const prefix: Point[] = [];
  let current = from;
  for (const waypoint of shortPath) {
    const reached = room.lowZones.flatMap((zone) => {
      const time = firstContact(zone.polygon, current, waypoint);
      return time === undefined ? [] : [{ zoneId: zone.id, time }];
    }).sort((a, b) => a.time - b.time)[0];
    if (reached) {
      const bypass = lowZoneAt(room, to) === null
        ? shortestPath(from, to, normalPathCorners(room), legal) : null;
      if (bypass) return { kind: 'complete', waypoints: bypass };
      // Approach the first intersection without ever standing on the low-zone boundary.
      const fraction = Math.max(0, reached.time - 0.01 / distance(current, waypoint));
      const stop = atFraction(current, waypoint, fraction);
      if (!samePoint(current, stop) && legal(current, stop)) prefix.push(stop);
      return { kind: 'blocked-low-zone', waypoints: prefix, lowZoneId: reached.zoneId };
    }
    prefix.push(waypoint);
    current = waypoint;
  }
  return { kind: 'complete', waypoints: prefix };
};

export const depthScaleAt: DepthScaleAt = (feetY, { frontY, backY }) => {
  const depth = Math.max(0, Math.min(1, (feetY - backY) / (frontY - backY)));
  return 0.72 + 0.28 * depth;
};

export const checkReach: CheckReach = (room, pose, hotspot) => {
  const depthScale = depthScaleAt(pose.feet.y, room.depthBand);
  const shoulder = { x: pose.feet.x, y: pose.feet.y - shoulderHeight[pose.height] * depthScale };
  const armRadius = armLength * depthScale;
  const block = distance(pose.feet, hotspot.standPoint) > standTolerance ? 'stand-distance'
    : hotspot.acceptedHeights && !hotspot.acceptedHeights.includes(pose.height) ? 'height'
      : distance(shoulder, hotspot.grabPoint) > armRadius ? 'arm-distance' : null;
  return { shoulder, armRadius, depthScale, block };
};
