import { Shape } from './Shape';
import type { Bounds } from './Shape';
import { RasterRenderer, hexToRGBA } from '../raster/RasterRenderer';

export class Oval extends Shape {
  rx: number; ry: number;

  constructor(params: { id: string; rx: number; ry: number; x?: number; y?: number; rotation?: number; scaleX?: number; scaleY?: number; fillStyle?: string; fillOpacity?: number; strokeStyle?: string; strokeWidth?: number; strokeOpacity?: number }) {
    super(params);
    this.rx = params.rx; this.ry = params.ry;
  }

  getLocalBounds(): Bounds { return { minX: -this.rx, minY: -this.ry, maxX: this.rx, maxY: this.ry }; }

  getBounds(): Bounds {
    const angles = [0, Math.PI/2, Math.PI, 1.5*Math.PI];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const a of angles) {
      const d = this.transformPointToDevice(this.rx * Math.cos(a), this.ry * Math.sin(a));
      minX = Math.min(minX, d.x); minY = Math.min(minY, d.y);
      maxX = Math.max(maxX, d.x); maxY = Math.max(maxY, d.y);
    }
    return { minX, minY, maxX, maxY };
  }

  drawRaster(r: RasterRenderer): void {
    const pts = [];
    for (let i = 0; i <= 36; i++) {
      const t = (i / 36) * 2 * Math.PI;
      pts.push({ x: this.rx * Math.cos(t), y: this.ry * Math.sin(t) });
    }
    const dev = pts.map(p => this.transformPointToDevice(p.x, p.y));
    r.fillPolygon(dev, hexToRGBA(this.fillStyle, Math.round(this.fillOpacity * 255)));
    r.strokePolygon(dev, hexToRGBA(this.strokeStyle, Math.round(this.strokeOpacity * 255)), this.strokeWidth);
  }

  hitTest(px: number, py: number): boolean {
    const l = this.transformPointToLocal(px, py);
    return ((l.x / this.rx) ** 2 + (l.y / this.ry) ** 2) <= 1;
  }

  resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number): void {
    this.rx = (maxX - minX) / 2; this.ry = (maxY - minY) / 2;
  }
  clone(): Shape { return new Oval({ id: `${this.id}_copy`, rx: this.rx, ry: this.ry, x: this.transform[2], y: this.transform[5], fillStyle: this.fillStyle, fillOpacity: this.fillOpacity, strokeStyle: this.strokeStyle, strokeWidth: this.strokeWidth, strokeOpacity: this.strokeOpacity }); }
  toJSON(): any { 
    return { 
      type: 'Oval', 
      id: this.id, 
      x: this.transform[2],
      y: this.transform[5],
      rotation: Math.atan2(this.transform[3], this.transform[0]),
      scaleX: Math.hypot(this.transform[0], this.transform[3]),
      scaleY: Math.hypot(this.transform[1], this.transform[4]),
      rx: this.rx, 
      ry: this.ry, 
      transform: this.transform, 
      fillStyle: this.fillStyle, 
      fillOpacity: this.fillOpacity, 
      strokeStyle: this.strokeStyle, 
      strokeWidth: this.strokeWidth, 
      strokeOpacity: this.strokeOpacity 
    }; 
  }
}