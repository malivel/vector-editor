import { Shape } from './Shape';
import type { Bounds } from './Shape';
import { RasterRenderer, hexToRGBA } from '../raster/RasterRenderer';

export class Rect extends Shape {
  w: number; h: number;

  constructor(params: { id: string; w: number; h: number; x?: number; y?: number; rotation?: number; scaleX?: number; scaleY?: number; fillStyle?: string; fillOpacity?: number; strokeStyle?: string; strokeWidth?: number; strokeOpacity?: number }) {
    super(params);
    this.w = params.w; this.h = params.h;
  }

  getLocalBounds(): Bounds {
    return { minX: -this.w/2, minY: -this.h/2, maxX: this.w/2, maxY: this.h/2 };
  }

  getBounds(): Bounds {
    const corners = [
      { x: -this.w/2, y: -this.h/2 }, { x: this.w/2, y: -this.h/2 },
      { x: this.w/2, y: this.h/2 },  { x: -this.w/2, y: this.h/2 }
    ];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const c of corners) {
      const d = this.transformPointToDevice(c.x, c.y);
      minX = Math.min(minX, d.x); minY = Math.min(minY, d.y);
      maxX = Math.max(maxX, d.x); maxY = Math.max(maxY, d.y);
    }
    return { minX, minY, maxX, maxY };
  }

  drawRaster(r: RasterRenderer): void {
    const corners = [
      { x: -this.w/2, y: -this.h/2 }, { x: this.w/2, y: -this.h/2 },
      { x: this.w/2, y: this.h/2 },  { x: -this.w/2, y: this.h/2 }
    ];
    const dev = corners.map(p => this.transformPointToDevice(p.x, p.y));
    r.fillPolygon(dev, hexToRGBA(this.fillStyle, Math.round(this.fillOpacity * 255)));
    r.strokePolygon(dev, hexToRGBA(this.strokeStyle, Math.round(this.strokeOpacity * 255)), this.strokeWidth);
  }

  hitTest(px: number, py: number): boolean {
    const l = this.transformPointToLocal(px, py);
    const hw = this.w / 2, hh = this.h / 2;
    return l.x >= -hw && l.x <= hw && l.y >= -hh && l.y <= hh;
  }

  resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number): void {
    this.w = maxX - minX; this.h = maxY - minY;
  }

  clone(): Shape {
    return new Rect({ id: `${this.id}_copy`, w: this.w, h: this.h, x: this.transform[2], y: this.transform[5], fillStyle: this.fillStyle, fillOpacity: this.fillOpacity, strokeStyle: this.strokeStyle, strokeWidth: this.strokeWidth, strokeOpacity: this.strokeOpacity });
  }
  toJSON(): any { return { 
    type: 'Rect', 
    id: this.id, 
    x: this.transform[2],
    y: this.transform[5],
    rotation: Math.atan2(this.transform[3], this.transform[0]),
    scaleX: Math.hypot(this.transform[0], this.transform[3]),
    scaleY: Math.hypot(this.transform[1], this.transform[4]),
    w: this.w, 
    h: this.h, 
    transform: this.transform, 
    fillStyle: this.fillStyle, 
    fillOpacity: this.fillOpacity, 
    strokeStyle: this.strokeStyle, 
    strokeWidth: this.strokeWidth, 
    strokeOpacity: this.strokeOpacity 
  }; }
}