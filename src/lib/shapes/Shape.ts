import { mat3 } from '../math/mat3';
import type { Mat3, Point2D } from '../math/mat3';
import { RasterRenderer } from '../raster/RasterRenderer';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export abstract class Shape {
  id: string;
  transform: Mat3;
  fillStyle: string;
  fillOpacity: number;
  strokeStyle: string;
  strokeWidth: number;
  strokeOpacity: number;

  constructor(params: {
    id: string;
    x?: number; y?: number;
    rotation?: number;
    scaleX?: number; scaleY?: number;
    fillStyle?: string;
    fillOpacity?: number;
    strokeStyle?: string;
    strokeWidth?: number;
    strokeOpacity?: number;
  }) {
    this.id = params.id;
    // Используем fromTransform из ЛР-3 для сборки матрицы
    this.transform = mat3.fromTransform(
      params.x ?? 0,
      params.y ?? 0,
      params.rotation ?? 0,
      params.scaleX ?? 1,
      params.scaleY ?? 1
    );
    this.fillStyle = params.fillStyle ?? '#000000';
    this.fillOpacity = params.fillOpacity ?? 1;
    this.strokeStyle = params.strokeStyle ?? '#000000';
    this.strokeWidth = params.strokeWidth ?? 1;
    this.strokeOpacity = params.strokeOpacity ?? 1;
  }

  getLocalToDeviceMatrix(): Mat3 { return this.transform; }
  
  getDeviceToLocalMatrix(): Mat3 | null { return mat3.invert(this.transform); }

  transformPointToDevice(px: number, py: number): Point2D {
    return mat3.transformPoint(this.transform, px, py);
  }

  transformPointToLocal(px: number, py: number): Point2D {
    const inv = this.getDeviceToLocalMatrix();
    return inv ? mat3.transformPoint(inv, px, py) : { x: px, y: py };
  }

  getCenter(): Point2D {
    const b = this.getBounds();
    return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  }

  setBounds(minX: number, minY: number, maxX: number, maxY: number): void {
    this.resizeFromDeviceAABB(minX, minY, maxX, maxY);
  }

  abstract resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number): void;
  abstract drawRaster(r: RasterRenderer): void;
  abstract hitTest(px: number, py: number): boolean;
  abstract getBounds(): Bounds;
  abstract getLocalBounds(): Bounds;
  abstract clone(): Shape;
  abstract toJSON(): any;

  protected toJSONBase(): any {
  const m = this.transform;
  return {
    id: this.id,
    x: m[2], y: m[5],
    rotation: Math.atan2(m[1], m[0]),
    scaleX: Math.hypot(m[0], m[1]),
    scaleY: Math.hypot(m[3], m[4]),
    fillStyle: this.fillStyle, fillOpacity: this.fillOpacity,
    strokeStyle: this.strokeStyle, strokeWidth: this.strokeWidth, strokeOpacity: this.strokeOpacity
  };
}
}