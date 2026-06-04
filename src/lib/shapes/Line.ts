import { Shape } from './Shape';
import type { Bounds } from './Shape';
import { RasterRenderer, hexToRGBA } from '../raster/RasterRenderer';

export class Line extends Shape {
  x1: number; y1: number; x2: number; y2: number;

  constructor(params: { id: string; x1: number; y1: number; x2: number; y2: number; x?: number; y?: number; rotation?: number; scaleX?: number; scaleY?: number; strokeStyle?: string; strokeWidth?: number; strokeOpacity?: number }) {
    super(params);
    this.x1 = params.x1; this.y1 = params.y1; this.x2 = params.x2; this.y2 = params.y2;
  }

  getLocalBounds(): Bounds {
    return { minX: Math.min(this.x1, this.x2), minY: Math.min(this.y1, this.y2), maxX: Math.max(this.x1, this.x2), maxY: Math.max(this.y1, this.y2) };
  }

  getBounds(): Bounds {
    const p1 = this.transformPointToDevice(this.x1, this.y1);
    const p2 = this.transformPointToDevice(this.x2, this.y2);
    return { minX: Math.min(p1.x, p2.x), minY: Math.min(p1.y, p2.y), maxX: Math.max(p1.x, p2.x), maxY: Math.max(p1.y, p2.y) };
  }

  drawRaster(r: RasterRenderer): void {
    const p1 = this.transformPointToDevice(this.x1, this.y1);
    const p2 = this.transformPointToDevice(this.x2, this.y2);
    r.strokeLine(p1.x, p1.y, p2.x, p2.y, hexToRGBA(this.strokeStyle, Math.round(this.strokeOpacity * 255)), this.strokeWidth);
  }

  hitTest(px: number, py: number): boolean {
    const l = this.transformPointToLocal(px, py);
    // Расстояние от точки до отрезка
    const A = l.x - this.x1, B = l.y - this.y1;
    const C = this.x2 - this.x1, D = this.y2 - this.y1;
    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = lenSq !== 0 ? dot / lenSq : -1;
    let xx, yy;
    if (param < 0) { xx = this.x1; yy = this.y1; }
    else if (param > 1) { xx = this.x2; yy = this.y2; }
    else { xx = this.x1 + param * C; yy = this.y1 + param * D; }
    return ((l.x - xx) ** 2 + (l.y - yy) ** 2) <= (this.strokeWidth / 2) ** 2;
  }

  resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number): void {
  const localStart = this.transformPointToLocal(minX, minY);
  const localEnd = this.transformPointToLocal(maxX, maxY);
    this.x1 = localStart.x;
  this.y1 = localStart.y;
  this.x2 = localEnd.x;
  this.y2 = localEnd.y;
}
  clone(): Shape { return new Line({ id: `${this.id}_copy`, x1: this.x1, y1: this.y1, x2: this.x2, y2: this.y2, x: this.transform[2], y: this.transform[5], strokeStyle: this.strokeStyle, strokeWidth: this.strokeWidth, strokeOpacity: this.strokeOpacity }); }
  toJSON(): any { 
    return { 
      type: 'Line', 
      id: this.id, 
      x: this.transform[2],
      y: this.transform[5],
      rotation: Math.atan2(this.transform[3], this.transform[0]),
      scaleX: Math.hypot(this.transform[0], this.transform[3]),
      scaleY: Math.hypot(this.transform[1], this.transform[4]),
      x1: this.x1, 
      y1: this.y1, 
      x2: this.x2, 
      y2: this.y2, 
      transform: this.transform, 
      strokeStyle: this.strokeStyle, 
      strokeWidth: this.strokeWidth, 
      strokeOpacity: this.strokeOpacity 
    }; 
  }
}