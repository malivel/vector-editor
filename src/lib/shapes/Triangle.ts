import { Shape  } from './Shape';
import type { Bounds } from './Shape';
import { RasterRenderer, hexToRGBA } from '../raster/RasterRenderer';
import type { Point2D } from '../math/mat3';

export class Triangle extends Shape {
  p1: Point2D;
  p2: Point2D;
  p3: Point2D;

  constructor(params: { 
    id: string; 
    p1: Point2D; p2: Point2D; p3: Point2D; 
    x?: number; y?: number; rotation?: number; scaleX?: number; scaleY?: number;
    fillStyle?: string; fillOpacity?: number; strokeStyle?: string; strokeWidth?: number; strokeOpacity?: number 
  }) {
    super(params);
    this.p1 = params.p1;
    this.p2 = params.p2;
    this.p3 = params.p3;
  }

  getLocalBounds(): Bounds {
    const xs = [this.p1.x, this.p2.x, this.p3.x];
    const ys = [this.p1.y, this.p2.y, this.p3.y];
    return {
      minX: Math.min(...xs), minY: Math.min(...ys),
      maxX: Math.max(...xs), maxY: Math.max(...ys)
    };
  }

  getBounds(): Bounds {
    const pts = [this.p1, this.p2, this.p3].map(p => this.transformPointToDevice(p.x, p.y));
    const xs = pts.map(p => p.x);
    const ys = pts.map(p => p.y);
    return {
      minX: Math.min(...xs), minY: Math.min(...ys),
      maxX: Math.max(...xs), maxY: Math.max(...ys)
    };
  }

  drawRaster(r: RasterRenderer): void {
    const pts = [this.p1, this.p2, this.p3].map(p => this.transformPointToDevice(p.x, p.y));
    r.fillPolygon(pts, hexToRGBA(this.fillStyle, Math.round(this.fillOpacity * 255)));
    r.strokePolygon(pts, hexToRGBA(this.strokeStyle, Math.round(this.strokeOpacity * 255)), this.strokeWidth);
  }

  hitTest(px: number, py: number): boolean {
    const l = this.transformPointToLocal(px, py);
    const A = this.p1, B = this.p2, C = this.p3;
    const P = l;

    const v0 = { x: C.x - A.x, y: C.y - A.y };
    const v1 = { x: B.x - A.x, y: B.y - A.y };
    const v2 = { x: P.x - A.x, y: P.y - A.y };

    const dot00 = v0.x * v0.x + v0.y * v0.y;
    const dot01 = v0.x * v1.x + v0.y * v1.y;
    const dot02 = v0.x * v2.x + v0.y * v2.y;
    const dot11 = v1.x * v1.x + v1.y * v1.y;
    const dot12 = v1.x * v2.x + v1.y * v2.y;

    const invDenom = 1 / (dot00 * dot11 - dot01 * dot01);
    const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
    const v = (dot00 * dot12 - dot01 * dot02) * invDenom;

    return (u >= 0) && (v >= 0) && (u + v <= 1);
  }

  resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number): void {
    const b = this.getLocalBounds();
    const w = maxX - minX;
    const h = maxY - minY;
    const scaleX = w / (b.maxX - b.minX) || 1;
    const scaleY = h / (b.maxY - b.minY) || 1;
    
    this.p1 = { x: this.p1.x * scaleX, y: this.p1.y * scaleY };
    this.p2 = { x: this.p2.x * scaleX, y: this.p2.y * scaleY };
    this.p3 = { x: this.p3.x * scaleX, y: this.p3.y * scaleY };
  }

  clone(): Shape {
    return new Triangle({ 
      id: `${this.id}_copy`, 
      p1: {...this.p1}, p2: {...this.p2}, p3: {...this.p3},
      x: this.transform[2], y: this.transform[5],
      fillStyle: this.fillStyle, fillOpacity: this.fillOpacity,
      strokeStyle: this.strokeStyle, strokeWidth: this.strokeWidth, strokeOpacity: this.strokeOpacity
    });
  }

  toJSON(): any {
    return { 
      type: 'Triangle', 
      id: this.id, 
      x: this.transform[2],
      y: this.transform[5],
      rotation: Math.atan2(this.transform[3], this.transform[0]),
      scaleX: Math.hypot(this.transform[0], this.transform[3]),
      scaleY: Math.hypot(this.transform[1], this.transform[4]),
      p1: this.p1, 
      p2: this.p2, 
      p3: this.p3, 
      transform: this.transform, 
      fillStyle: this.fillStyle, 
      fillOpacity: this.fillOpacity, 
      strokeStyle: this.strokeStyle, 
      strokeWidth: this.strokeWidth, 
      strokeOpacity: this.strokeOpacity 
    };
  }
}