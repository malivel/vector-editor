// src/lib/shapes/PathBezier.ts
import { Shape } from './Shape';
import type { Bounds } from './Shape';
import { RasterRenderer, hexToRGBA } from '../raster/RasterRenderer';
import type { Point2D } from '../math/mat3';

export type PathMode = 'polyline' | 'bezier' | 'catmull';

export class PathBezier extends Shape {
  anchors: Point2D[];
  mode: PathMode;
  closed: boolean;

  constructor(params: {
    id: string;
    anchors: Point2D[];
    mode?: PathMode;
    closed?: boolean;
    x?: number; y?: number; rotation?: number; scaleX?: number; scaleY?: number;
    fillStyle?: string; fillOpacity?: number; strokeStyle?: string; strokeWidth?: number; strokeOpacity?: number
  }) {
    super(params);
    this.anchors = params.anchors;
    this.mode = params.mode ?? 'polyline';
    this.closed = params.closed ?? false;
  }

  private catmullToCubic(p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D): [Point2D, Point2D, Point2D, Point2D] {
    return [
      p1,
      { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 },
      { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 },
      p2
    ];
  }

  private getFlattenedPoints(stepsPerSegment = 20): Point2D[] {
  if (this.anchors.length < 2) return [...this.anchors];

  const result: Point2D[] = [];

  if (this.mode === 'polyline') {
    return [...this.anchors];
  } 
  else if (this.mode === 'catmull') {
    if (this.anchors.length < 2) return [...this.anchors];
    const pts = this.closed 
      ? [
          this.anchors[this.anchors.length - 1],
          ...this.anchors,
          this.anchors[0],
          this.anchors[1]
        ]
      : this.anchors;

    const segmentCount = this.closed ? this.anchors.length : pts.length - 3;
    const startIndex = this.closed ? 0 : 0;

    for (let i = startIndex; i < startIndex + segmentCount; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const p2 = pts[i + 2];
      const p3 = pts[i + 3];

      const [cp0, cp1, cp2, cp3] = this.catmullToCubic(p0, p1, p2, p3);
      

      for (let t = 0; t <= 1; t += 1 / stepsPerSegment) {
        const mt = 1 - t;
        result.push({
          x: mt*mt*mt*cp0.x + 3*mt*mt*t*cp1.x + 3*mt*t*t*cp2.x + t*t*t*cp3.x,
          y: mt*mt*mt*cp0.y + 3*mt*mt*t*cp1.y + 3*mt*t*t*cp2.y + t*t*t*cp3.y
        });
      }
    }
    

    if (this.closed && result.length > 0) {
    }
  } 
  else if (this.mode === 'bezier') {
    // Цепочка кубических Безье
    for (let i = 0; i < this.anchors.length - 3; i += 3) {
      const p0 = this.anchors[i];
      const p1 = this.anchors[i+1];
      const p2 = this.anchors[i+2];
      const p3 = this.anchors[i+3];
      
      for (let t = 0; t <= 1; t += 1 / stepsPerSegment) {
        const mt = 1 - t;
        result.push({
          x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x,
          y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y
        });
      }
    }
    if (!this.closed && this.anchors.length > 0) {
      result.push(this.anchors[this.anchors.length - 1]);
    }
  }

  return result;
}

  getLocalBounds(): Bounds {
    const pts = this.getFlattenedPoints();
    const xs = pts.map(p => p.x);
    const ys = pts.map(p => p.y);
    return {
      minX: Math.min(...xs), minY: Math.min(...ys),
      maxX: Math.max(...xs), maxY: Math.max(...ys)
    };
  }

  getBounds(): Bounds {
    const localPts = this.getFlattenedPoints();
    const devicePts = localPts.map(p => this.transformPointToDevice(p.x, p.y));
    const xs = devicePts.map(p => p.x);
    const ys = devicePts.map(p => p.y);
    return {
      minX: Math.min(...xs), minY: Math.min(...ys),
      maxX: Math.max(...xs), maxY: Math.max(...ys)
    };
  }

  drawRaster(r: RasterRenderer): void {
    const pts = this.getFlattenedPoints().map(p => this.transformPointToDevice(p.x, p.y));
    if (pts.length < 2) return;

    const color = hexToRGBA(this.strokeStyle, Math.round(this.strokeOpacity * 255));
    if (this.closed) {
      r.fillPolygon(pts, hexToRGBA(this.fillStyle, Math.round(this.fillOpacity * 255)));
      r.strokePolygon(pts, color, this.strokeWidth);
    } else {
      r.strokePolygon(pts, color, this.strokeWidth);
    }
  }

    // Проверка попадания точки внутрь полигона (алгоритм Ray Casting)
  private isPointInPolygon(px: number, py: number, polygon: Point2D[]): boolean {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x, yi = polygon[i].y;
      const xj = polygon[j].x, yj = polygon[j].y;
      const intersect = ((yi > py) !== (yj > py)) &&
          (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  hitTest(px: number, py: number): boolean {
    const l = this.transformPointToLocal(px, py);
    const pts = this.getFlattenedPoints();
    if (pts.length < 2) return false;

    // 1. Проверка попадания внутрь залитой области (только для замкнутых путей)
    if (this.closed && this.isPointInPolygon(l.x, l.y, pts)) {
      return true;
    }

    // 2. Проверка попадания на контур (обводку) с допуском
    const threshold = (this.strokeWidth / 2) + 5;
    
    // Проверяем все сегменты ломаной
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i];
      const B = pts[i + 1];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) continue;

      const t = Math.max(0, Math.min(1, ((l.x - A.x) * dx + (l.y - A.y) * dy) / lenSq));
      const closestX = A.x + t * dx;
      const closestY = A.y + t * dy;
      const distSq = (l.x - closestX) ** 2 + (l.y - closestY) ** 2;
      if (distSq <= threshold * threshold) return true;
    }

    // Для замкнутых путей проверяем замыкающий сегмент (последняя точка -> первая)
    if (this.closed && pts.length > 2) {
      const A = pts[pts.length - 1];
      const B = pts[0];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq > 0) {
        const t = Math.max(0, Math.min(1, ((l.x - A.x) * dx + (l.y - A.y) * dy) / lenSq));
        const closestX = A.x + t * dx;
        const closestY = A.y + t * dy;
        const distSq = (l.x - closestX) ** 2 + (l.y - closestY) ** 2;
        if (distSq <= threshold * threshold) return true;
      }
    }

    return false;
  }
  resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number): void {
     const b = this.getLocalBounds();
     const w = maxX - minX;
     const h = maxY - minY;
     const scaleX = w / (b.maxX - b.minX) || 1;
     const scaleY = h / (b.maxY - b.minY) || 1;
     
     this.anchors = this.anchors.map(p => ({ x: p.x * scaleX, y: p.y * scaleY }));
  }

  clone(): Shape {
    return new PathBezier({ 
      id: `${this.id}_copy`, 
      anchors: this.anchors.map(p => ({...p})),
      mode: this.mode,
      closed: this.closed,
      x: this.transform[2], y: this.transform[5],
      fillStyle: this.fillStyle, fillOpacity: this.fillOpacity,
      strokeStyle: this.strokeStyle, strokeWidth: this.strokeWidth, strokeOpacity: this.strokeOpacity
    });
  }

  toJSON(): any {
    return { 
      type: 'PathBezier', 
      id: this.id, 
      x: this.transform[2],
      y: this.transform[5],
      rotation: Math.atan2(this.transform[3], this.transform[0]),
      scaleX: Math.hypot(this.transform[0], this.transform[3]),
      scaleY: Math.hypot(this.transform[1], this.transform[4]),
      anchors: this.anchors, 
      mode: this.mode, 
      closed: this.closed, 
      transform: this.transform, 
      fillStyle: this.fillStyle, 
      fillOpacity: this.fillOpacity, 
      strokeStyle: this.strokeStyle, 
      strokeWidth: this.strokeWidth, 
      strokeOpacity: this.strokeOpacity 
    };
  }
    getControlPoints(): Point2D[] { return [...this.anchors]; }
  setControlPoint(idx: number, local: Point2D): void {
    if (idx >= 0 && idx < this.anchors.length) this.anchors[idx] = local;
  }
}