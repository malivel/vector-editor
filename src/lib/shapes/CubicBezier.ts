import { Shape } from './Shape';
import type { Bounds } from './Shape';
import { RasterRenderer, hexToRGBA } from '../raster/RasterRenderer';
import type { Point2D } from '../math/mat3';

export class CubicBezier extends Shape {
  p0: Point2D; // Start
  p1: Point2D; // Control 1
  p2: Point2D; // Control 2
  p3: Point2D; // End

  constructor(params: { 
    id: string; 
    p0: Point2D; p1: Point2D; p2: Point2D; p3: Point2D; 
    x?: number; y?: number; rotation?: number; scaleX?: number; scaleY?: number;
    strokeStyle?: string; strokeWidth?: number; strokeOpacity?: number 
  }) {
    super(params);
    this.p0 = params.p0;
    this.p1 = params.p1;
    this.p2 = params.p2;
    this.p3 = params.p3;
  }

  // Формула кубической Безье
  private getPointAt(t: number): Point2D {
    const mt = 1 - t;
    return {
      x: mt*mt*mt*this.p0.x + 3*mt*mt*t*this.p1.x + 3*mt*t*t*this.p2.x + t*t*t*this.p3.x,
      y: mt*mt*mt*this.p0.y + 3*mt*mt*t*this.p1.y + 3*mt*t*t*this.p2.y + t*t*t*this.p3.y
    };
  }

  private flatten(steps = 20): Point2D[] {
    const points: Point2D[] = [];
    for (let i = 0; i <= steps; i++) {
      points.push(this.getPointAt(i / steps));
    }
    return points;
  }

  getLocalBounds(): Bounds {
    const pts = this.flatten();
    const xs = pts.map(p => p.x);
    const ys = pts.map(p => p.y);
    return {
      minX: Math.min(...xs), minY: Math.min(...ys),
      maxX: Math.max(...xs), maxY: Math.max(...ys)
    };
  }

  getBounds(): Bounds {
    const localPts = this.flatten();
    const devicePts = localPts.map(p => this.transformPointToDevice(p.x, p.y));
    const xs = devicePts.map(p => p.x);
    const ys = devicePts.map(p => p.y);
    return {
      minX: Math.min(...xs), minY: Math.min(...ys),
      maxX: Math.max(...xs), maxY: Math.max(...ys)
    };
  }

  drawRaster(r: RasterRenderer): void {
    const localPts = this.flatten();
    const devicePts = localPts.map(p => this.transformPointToDevice(p.x, p.y));
    r.strokePolygon(devicePts, hexToRGBA(this.strokeStyle, Math.round(this.strokeOpacity * 255)), this.strokeWidth);
  }

  hitTest(px: number, py: number): boolean {
    const l = this.transformPointToLocal(px, py);
    const pts = this.flatten();
    const threshold = (this.strokeWidth / 2) + 5;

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
    return false;
  }

  resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number): void {
     const b = this.getLocalBounds();
     const w = maxX - minX;
     const h = maxY - minY;
     const scaleX = w / (b.maxX - b.minX) || 1;
     const scaleY = h / (b.maxY - b.minY) || 1;
     
     this.p0 = { x: this.p0.x * scaleX, y: this.p0.y * scaleY };
     this.p1 = { x: this.p1.x * scaleX, y: this.p1.y * scaleY };
     this.p2 = { x: this.p2.x * scaleX, y: this.p2.y * scaleY };
     this.p3 = { x: this.p3.x * scaleX, y: this.p3.y * scaleY };
  }

  clone(): Shape {
    return new CubicBezier({ 
      id: `${this.id}_copy`, 
      p0: {...this.p0}, p1: {...this.p1}, p2: {...this.p2}, p3: {...this.p3},
      x: this.transform[2], y: this.transform[5],
      strokeStyle: this.strokeStyle, strokeWidth: this.strokeWidth, strokeOpacity: this.strokeOpacity
    });
  }
  toJSON(): any {
    return { 
      type: 'CubicBezier', 
      id: this.id, 
      x: this.transform[2],
      y: this.transform[5],
      rotation: Math.atan2(this.transform[3], this.transform[0]),
      scaleX: Math.hypot(this.transform[0], this.transform[3]),
      scaleY: Math.hypot(this.transform[1], this.transform[4]),
      p0: this.p0, 
      p1: this.p1, 
      p2: this.p2, 
      p3: this.p3, 
      transform: this.transform, 
      strokeStyle: this.strokeStyle, 
      strokeWidth: this.strokeWidth, 
      strokeOpacity: this.strokeOpacity 
    };
  }
    getControlPoints(): Point2D[] { return [this.p0, this.p1, this.p2, this.p3]; }
  setControlPoint(idx: number, local: Point2D): void {
    if (idx === 0) this.p0 = local;
    if (idx === 1) this.p1 = local;
    if (idx === 2) this.p2 = local;
    if (idx === 3) this.p3 = local;
  }
}