import type { Point, ReachResult, RoomManifest, SliceManifest, TockPose } from '../types/game';
import { pointInPolygon } from './geometry';
import { lowZoneAt, validateManifest } from './state';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from './tuning';

/**
 * `?debug=1` room geometry editor (docs/features/debug-editor/design.md).
 * A DOM/SVG layer over the canvas: shows the nav polygon, depth band, low zones, hotspots,
 * stand-points and Tock's reach circle, lets points be dragged live, and copies the room
 * manifest out as JSON. It never writes files. This is the one place text and plain shapes
 * are allowed; nothing here exists without the flag.
 */
export interface DebugHost {
  readonly canvas: HTMLCanvasElement;
  /** The live, mutable manifest the running game reads. */
  readonly manifest: SliceManifest;
  room(): RoomManifest;
  pose(): TockPose;
  reach(hotspotId: string): ReachResult | null;
  panelOpen(): boolean;
  /** Geometry was edited: re-plan, re-place, re-light. */
  onGeometryChanged(): void;
}

type Layer = 'nav' | 'low' | 'hotspots' | 'reach';
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type MutablePoint = Mutable<Point>;

const SVG_NS = 'http://www.w3.org/2000/svg';
const COLOURS = { nav: '#7fd6c2', band: '#c9a97a', low: '#ff8a5c', hotspot: '#f2b857', reachable: '#9be36b', exit: '#b9a0ff', flag: '#ff4d4d' };

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>, parent: Element): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  parent.appendChild(node);
  return node;
}

export class DebugEditor {
  private readonly root: HTMLDivElement;
  private readonly svg: SVGSVGElement;
  private readonly readout: HTMLSpanElement;
  private readonly issues: HTMLDivElement;
  private readonly visible: Record<Layer, boolean> = { nav: true, low: true, hotspots: true, reach: true };
  private readonly reachCircle: SVGCircleElement;
  private readonly reachDot: SVGCircleElement;
  private readonly statusNodes = new Map<string, SVGElement[]>();
  private readonly geometry: SVGGElement;
  private dragging = false;
  private roomId = '';

  constructor(private readonly host: DebugHost) {
    this.root = document.createElement('div');
    this.root.dataset.testid = 'debug-editor';
    this.root.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:10;font:12px/1.35 ui-monospace,Consolas,monospace;color:#f4e6c8;';
    document.body.appendChild(this.root);

    this.svg = document.createElementNS(SVG_NS, 'svg');
    this.svg.setAttribute('viewBox', `0 0 ${DESIGN_WIDTH} ${DESIGN_HEIGHT}`);
    this.svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;';
    this.root.appendChild(this.svg);
    this.geometry = el('g', {}, this.svg);
    this.reachCircle = el('circle', { fill: 'rgba(155,227,107,0.08)', stroke: COLOURS.reachable, 'stroke-width': 2, 'stroke-dasharray': '10 6' }, this.svg);
    this.reachDot = el('circle', { r: 5, fill: COLOURS.reachable }, this.svg);

    const bar = document.createElement('div');
    bar.style.cssText = 'position:absolute;left:8px;bottom:8px;pointer-events:auto;background:rgba(20,17,14,0.86);border:1px solid #6b5a3c;padding:6px 8px;max-width:46%;';
    this.root.appendChild(bar);
    for (const layer of ['nav', 'low', 'hotspots', 'reach'] as const) {
      const label = document.createElement('label');
      label.style.marginRight = '10px';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = true;
      box.dataset.layer = layer;
      box.addEventListener('change', () => {
        this.visible[layer] = box.checked;
        this.rebuild();
      });
      label.append(box, ` ${layer}`);
      bar.appendChild(label);
    }
    const copy = document.createElement('button');
    copy.textContent = 'copy room JSON';
    copy.dataset.testid = 'debug-copy';
    copy.style.cssText = 'font:inherit;margin-right:10px;';
    copy.addEventListener('click', () => void this.copy(copy));
    bar.appendChild(copy);
    this.readout = document.createElement('span');
    this.readout.dataset.testid = 'debug-readout';
    bar.appendChild(this.readout);
    this.issues = document.createElement('div');
    this.issues.dataset.testid = 'debug-issues';
    this.issues.style.cssText = 'margin-top:4px;color:#ff9a8a;white-space:pre-wrap;';
    bar.appendChild(this.issues);

    window.addEventListener('pointermove', (event) => {
      const p = this.toDesign(event.clientX, event.clientY);
      this.readout.textContent = `x ${Math.round(p.x)}  y ${Math.round(p.y)}`;
    });
  }

  /** The JSON the copy button puts on the clipboard. */
  roomJson(): string {
    return JSON.stringify(this.host.room(), null, 2);
  }

  /** Call every frame. */
  update(): void {
    const rect = this.host.canvas.getBoundingClientRect();
    this.root.style.left = `${rect.left}px`;
    this.root.style.top = `${rect.top}px`;
    this.root.style.width = `${rect.width}px`;
    this.root.style.height = `${rect.height}px`;
    this.root.style.display = this.host.panelOpen() ? 'none' : 'block';

    const room = this.host.room();
    if (room.id !== this.roomId) {
      this.roomId = room.id;
      this.rebuild();
    }
    const pose = this.host.pose();
    let shoulder: Point | null = null;
    let radius = 0;
    for (const hotspot of room.hotspots) {
      const reach = this.host.reach(hotspot.id);
      if (reach === null) continue;
      shoulder = reach.shoulder;
      radius = reach.armRadius;
      const colour = reach.block === null ? COLOURS.reachable : COLOURS.hotspot;
      for (const node of this.statusNodes.get(hotspot.id) ?? []) node.setAttribute('stroke', colour);
    }
    const show = this.visible.reach && shoulder !== null;
    this.reachCircle.style.display = show ? '' : 'none';
    this.reachDot.style.display = show ? '' : 'none';
    if (shoulder !== null) {
      this.reachCircle.setAttribute('cx', String(shoulder.x));
      this.reachCircle.setAttribute('cy', String(shoulder.y));
      this.reachCircle.setAttribute('r', String(radius));
      this.reachDot.setAttribute('cx', String(pose.feet.x));
      this.reachDot.setAttribute('cy', String(pose.feet.y));
    }
  }

  private toDesign(clientX: number, clientY: number): Point {
    const rect = this.host.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * DESIGN_WIDTH,
      y: ((clientY - rect.top) / rect.height) * DESIGN_HEIGHT,
    };
  }

  private async copy(button: HTMLButtonElement): Promise<void> {
    const json = this.roomJson();
    try {
      await navigator.clipboard.writeText(json);
      button.textContent = 'copied';
    } catch {
      // Clipboard blocked (no focus or permission): show the JSON so it can be copied by hand.
      window.prompt('Room manifest JSON', json);
    }
    window.setTimeout(() => {
      button.textContent = 'copy room JSON';
    }, 1200);
  }

  /** Redraw every shape from the manifest. Cheap: a few dozen nodes. */
  private rebuild(): void {
    this.geometry.replaceChildren();
    this.statusNodes.clear();
    const room = this.host.room();
    const g = this.geometry;
    const pts = (polygon: readonly Point[]): string => polygon.map((p) => `${p.x},${p.y}`).join(' ');

    if (this.visible.nav) {
      el('polygon', { points: pts(room.navPolygon), fill: 'rgba(127,214,194,0.10)', stroke: COLOURS.nav, 'stroke-width': 2 }, g);
      for (const [name, y] of [['front 1.00', room.depthBand.frontY], ['back 0.72', room.depthBand.backY]] as const) {
        el('line', { x1: 0, x2: DESIGN_WIDTH, y1: y, y2: y, stroke: COLOURS.band, 'stroke-width': 1.5, 'stroke-dasharray': '4 8' }, g);
        this.label(`depth ${name}`, 12, y - 6, COLOURS.band);
      }
      room.navPolygon.forEach((vertex) => this.handle(vertex as MutablePoint, COLOURS.nav));
    }
    if (this.visible.low) {
      for (const zone of room.lowZones) {
        el('polygon', { points: pts(zone.polygon), fill: 'rgba(255,138,92,0.16)', stroke: COLOURS.low, 'stroke-width': 2, 'stroke-dasharray': '12 6' }, g);
        const first = zone.polygon[0];
        this.label(`low zone ${zone.id}`, first.x + 6, first.y + 16, COLOURS.low);
        zone.polygon.forEach((vertex) => this.handle(vertex as MutablePoint, COLOURS.low));
      }
    }
    if (this.visible.hotspots) {
      for (const hotspot of room.hotspots) {
        const nodes: SVGElement[] = [];
        nodes.push(el('polygon', { points: pts(hotspot.hitArea), fill: 'none', stroke: COLOURS.hotspot, 'stroke-width': 1.5 }, g));
        nodes.push(el('line', { x1: hotspot.standPoint.x, y1: hotspot.standPoint.y, x2: hotspot.grabPoint.x, y2: hotspot.grabPoint.y, stroke: COLOURS.hotspot, 'stroke-width': 1.5, 'stroke-dasharray': '3 5' }, g));
        this.statusNodes.set(hotspot.id, nodes);
        const first = hotspot.hitArea[0];
        this.label(`${hotspot.id} [${(hotspot.acceptedHeights ?? ['any']).join(',')}]`, first.x, first.y - 8, COLOURS.hotspot);
        this.handle(hotspot.grabPoint as MutablePoint, COLOURS.hotspot, 'grab');
        this.handle(hotspot.standPoint as MutablePoint, COLOURS.hotspot, 'stand', true);
        if ('flitPerch' in hotspot) this.handle(hotspot.flitPerch as MutablePoint, '#e9d7a5', 'flit');
        hotspot.hitArea.forEach((vertex) => this.handle(vertex as MutablePoint, COLOURS.hotspot));
      }
      for (const exit of room.exits) {
        el('polygon', { points: pts(exit.hitArea), fill: 'rgba(185,160,255,0.07)', stroke: COLOURS.exit, 'stroke-width': 1.5 }, g);
        const first = exit.hitArea[0];
        this.label(`exit ${exit.id} → ${exit.destination}`, first.x + 4, first.y + 16, COLOURS.exit);
        this.handle(exit.standPoint as MutablePoint, COLOURS.exit, 'stand', true);
      }
      for (const [from, point] of Object.entries(room.arrivals)) {
        if (point === undefined) continue;
        this.handle(point as MutablePoint, COLOURS.exit, `arrive ${from}`, true);
      }
    }
    const problems = validateManifest(this.host.manifest);
    this.issues.style.color = problems.length === 0 ? '#9fd6a0' : '#ff9a8a';
    this.issues.textContent = problems.length === 0 ? 'manifest valid' : problems.map((issue) => `${issue.path}: ${issue.message}`).join('\n');
  }

  private label(text: string, x: number, y: number, colour: string): void {
    // Labels near the right edge are right-aligned so they are never cut off.
    const end = x > 1560;
    const node = el('text', { x: end ? Math.min(x + 140, 1912) : x, y, 'text-anchor': end ? 'end' : 'start', fill: colour, 'font-size': 15, 'font-family': 'ui-monospace,Consolas,monospace', stroke: '#14110e', 'stroke-width': 3, 'paint-order': 'stroke' }, this.geometry);
    node.textContent = text;
  }

  /** A draggable point. `standing` points are flagged when off the nav polygon or in a low zone. */
  private handle(point: MutablePoint, colour: string, caption?: string, standing = false): void {
    const room = this.host.room();
    const bad = standing && (!pointInPolygon(point, room.navPolygon) || lowZoneAt(room, point) !== null);
    if (bad) el('circle', { cx: point.x, cy: point.y, r: 18, fill: 'none', stroke: COLOURS.flag, 'stroke-width': 4 }, this.geometry);
    const dot = el('circle', { cx: point.x, cy: point.y, r: 8, fill: standing ? colour : '#14110e', stroke: colour, 'stroke-width': 2.5 }, this.geometry);
    dot.dataset.handle = caption ?? 'vertex';
    dot.style.pointerEvents = 'all';
    dot.style.cursor = 'grab';
    if (caption !== undefined) this.label(caption, point.x + 12, point.y + 5, bad ? COLOURS.flag : colour);
    dot.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      dot.setPointerCapture(event.pointerId);
      this.dragging = true;
    });
    dot.addEventListener('pointermove', (event) => {
      if (!this.dragging || !dot.hasPointerCapture(event.pointerId)) return;
      const p = this.toDesign(event.clientX, event.clientY);
      point.x = Math.round(p.x);
      point.y = Math.round(p.y);
      dot.setAttribute('cx', String(point.x));
      dot.setAttribute('cy', String(point.y));
      this.host.onGeometryChanged();
    });
    const release = (event: PointerEvent): void => {
      if (!this.dragging) return;
      this.dragging = false;
      if (dot.hasPointerCapture(event.pointerId)) dot.releasePointerCapture(event.pointerId);
      this.rebuild();
    };
    dot.addEventListener('pointerup', release);
    dot.addEventListener('pointercancel', release);
  }
}
