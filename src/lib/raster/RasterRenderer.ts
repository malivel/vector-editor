// src/lib/raster/RasterRenderer.ts

export type RGBA = { r: number; g: number; b: number; a: number };
export type LineAlg = 'bresenham' | 'wu';

export function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

export function hexToRGBA(hex: string, alpha = 255): RGBA {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  if (hex.length === 4) {
    alpha = parseInt(hex[3] + hex[3], 16);
    hex = hex.slice(0, 3).split('').map(c => c + c).join('');
  } else if (hex.length === 8) {
    alpha = parseInt(hex.slice(6, 8), 16);
    hex = hex.slice(0, 6);
  }
  const num = parseInt(hex, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255, a: alpha };
}

export class RasterRenderer {
  private ctx: CanvasRenderingContext2D;
  private imageData: ImageData | null = null;
  public buf!: Uint8ClampedArray;
  public width = 0;
  public height = 0;
  public dpr = 1;

  private canvas: HTMLCanvasElement;
  private _onWindowResize: () => void;
  private lineAlg: LineAlg = 'bresenham';
  private resizeObserver: ResizeObserver | null = null;
  private dprMediaQuery: MediaQueryList | null = null;
  private _onDprChange: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No 2D context');
    this.ctx = ctx;
    
    this._onWindowResize = () => this.resize();
    this._onDprChange = () => this.resize();
    
    window.addEventListener('resize', this._onWindowResize);
    
    // 🔥 Отслеживаем изменение DPR (Ctrl +/-)
    this.dprMediaQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    if (this.dprMediaQuery) {
      this.dprMediaQuery.addEventListener('change', this._onDprChange);
    }
    
    // ResizeObserver для изменения размера canvas
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    
    this.resize();
  }

  dispose() {
    window.removeEventListener('resize', this._onWindowResize);
    
    if (this.dprMediaQuery) {
      this.dprMediaQuery.removeEventListener('change', this._onDprChange);
    }
    
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  setLineAlgorithm(a: LineAlg) { this.lineAlg = a; }
  getLineAlgorithm(): LineAlg { return this.lineAlg; }

  drawLine(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
    if (this.lineAlg === 'wu') this.drawLineWu(x0, y0, x1, y1, color);
    else this.drawLineBresenham(x0, y0, x1, y1, color);
  }

  // === УТИЛИТЫ ПАМЯТИ ===
  private idx(x: number, y: number): number {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return -1;
    return (y * this.width + x) * 4;
  }

  setPixel(x: number, y: number, color: RGBA) {
    const i = this.idx(x, y);
    if (i === -1) return;
    this.buf[i] = color.r;
    this.buf[i + 1] = color.g;
    this.buf[i + 2] = color.b;
    this.buf[i + 3] = color.a;
  }

  private blendPixel(x: number, y: number, color: RGBA, alphaFactor = 1) {
    const srcA = Math.round(color.a * alphaFactor);
    if (srcA <= 0) return;
    const i = this.idx(x, y);
    if (i === -1) return;

    const dstR = this.buf[i], dstG = this.buf[i+1], dstB = this.buf[i+2], dstA = this.buf[i+3];
    if (srcA === 255) {
      this.buf[i] = color.r; this.buf[i+1] = color.g; this.buf[i+2] = color.b; this.buf[i+3] = 255;
      return;
    }

    const invSrcA = (255 - srcA) / 255;
    const outA = srcA + dstA * invSrcA;
    if (outA === 0) return;

    this.buf[i]   = clampByte((color.r * srcA + dstR * dstA * invSrcA) / outA);
    this.buf[i+1] = clampByte((color.g * srcA + dstG * dstA * invSrcA) / outA);
    this.buf[i+2] = clampByte((color.b * srcA + dstB * dstA * invSrcA) / outA);
    this.buf[i+3] = clampByte(outA);
  }

  resize() {
    this.dpr = window.devicePixelRatio || 1;
    const cssWidth = this.canvas.clientWidth;
    const cssHeight = this.canvas.clientHeight;
    this.width = Math.floor(cssWidth * this.dpr);
    this.height = Math.floor(cssHeight * this.dpr);
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.imageData = this.ctx.createImageData(this.width, this.height);
    this.buf = this.imageData.data;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  beginFrame(clear = true) {
    if (clear) this.buf.fill(0);
  }

  commit() {
    if (this.imageData) this.ctx.putImageData(this.imageData, 0, 0);
  }

  drawLineBresenham(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      this.setPixel(Math.round(x0), Math.round(y0), color);
      if (Math.round(x0) === Math.round(x1) && Math.round(y0) === Math.round(y1)) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  drawLineWu(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
    const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    if (steep) { [x0, y0] = [y0, x0]; [x1, y1] = [y1, x1]; }
    if (x0 > x1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }

    const dx = x1 - x0, dy = y1 - y0;
    const gradient = dx === 0 ? 1 : dy / dx;

    const drawEnds = (x: number, y: number, factor: number) => {
      const yInt = Math.floor(y);
      this.blendPixel(steep ? yInt : x, steep ? x : yInt, color, factor * (1 - (y - yInt)));
      this.blendPixel(steep ? yInt + 1 : x, steep ? x : yInt + 1, color, factor * (y - yInt));
    };

    let intery = y0;
    drawEnds(x0, y0, 1);
    drawEnds(x1, y1, 1);

    for (let x = Math.floor(x0) + 1; x < Math.floor(x1); x++) {
      intery += gradient;
      const yInt = Math.floor(intery);
      const weight = intery - yInt;
      this.blendPixel(steep ? yInt : x, steep ? x : yInt, color, 1 - weight);
      this.blendPixel(steep ? yInt + 1 : x, steep ? x : yInt + 1, color, weight);
    }
  }

    private drawHSpan(y: number, x0: number, x1: number, color: RGBA) {
    const yInt = Math.round(y);
    let xStart = Math.max(0, Math.round(Math.min(x0, x1)));
    let xEnd = Math.min(this.width - 1, Math.round(Math.max(x0, x1)));
    for (let x = xStart; x <= xEnd; x++) {
      this.blendPixel(x, yInt, color);
    }
  }

  fillCircle(cx: number, cy: number, radius: number, color: RGBA) {
    const r2 = radius * radius;
    for (let y = Math.ceil(cy - radius); y <= Math.floor(cy + radius); y++) {
      const dy = y - cy;
      const dx = Math.sqrt(r2 - dy * dy);
      if (isNaN(dx)) continue;
      this.drawHSpan(y, cx - dx, cx + dx, color);
    }
  }

  fillPolygon(points: { x: number; y: number }[], color: RGBA) {
    if (points.length < 3) return;
    let minY = Infinity, maxY = -Infinity;
    for (const p of points) { minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }

    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const intersections: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const p1 = points[i], p2 = points[(i + 1) % points.length];
        if ((p1.y > y) !== (p2.y > y)) {
          const x = p1.x + (y - p1.y) / (p2.y - p1.y) * (p2.x - p1.x);
          intersections.push(x);
        }
      }
      intersections.sort((a, b) => a - b);
      for (let i = 0; i < intersections.length - 1; i += 2) {
        this.drawHSpan(y, intersections[i], intersections[i + 1], color);
      }
    }
  }

  strokeLine(x0: number, y0: number, x1: number, y1: number, color: RGBA, width = 1) {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) return;
    const nx = -dy / len, ny = dx / len;
    const half = width / 2;

    const quad = [
      { x: x0 + nx * half, y: y0 + ny * half },
      { x: x0 - nx * half, y: y0 - ny * half },
      { x: x1 - nx * half, y: y1 - ny * half },
      { x: x1 + nx * half, y: y1 + ny * half }
    ];
    this.fillPolygon(quad, color);
    this.fillCircle(x0, y0, half, color);
    this.fillCircle(x1, y1, half, color);
  }

  strokePolygon(points: { x: number; y: number }[], color: RGBA, width = 1) {
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i], p2 = points[(i + 1) % points.length];
      this.strokeLine(p1.x, p1.y, p2.x, p2.y, color, width);
    }
  }
}