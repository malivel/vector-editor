import type { Shape } from './Shape';
import { QuadraticBezier, CubicBezier, PathBezier } from './index';

export function drawSelectionUI(ctx: CanvasRenderingContext2D, shape: Shape, color: string = '#3b82f6') {
  const lb = shape.getLocalBounds();
  const localCorners = [
    { x: lb.minX, y: lb.minY }, { x: lb.maxX, y: lb.minY },
    { x: lb.maxX, y: lb.maxY }, { x: lb.minX, y: lb.maxY }
  ];
  const screenCorners = localCorners.map(p => shape.transformPointToDevice(p.x, p.y));

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(screenCorners[0].x, screenCorners[0].y);
  for (let i = 1; i < screenCorners.length; i++) ctx.lineTo(screenCorners[i].x, screenCorners[i].y);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  const midpoints = screenCorners.map((p, i) => {
    const next = screenCorners[(i + 1) % screenCorners.length];
    return { x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 };
  });

  const handles = [...screenCorners, ...midpoints];
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  handles.forEach(h => {
    ctx.beginPath(); ctx.rect(h.x - 4, h.y - 4, 8, 8); ctx.fill(); ctx.stroke();
  });

  const localRotatePoint = { x: (lb.minX + lb.maxX) / 2, y: lb.minY - 25 };
  const screenRotatePoint = shape.transformPointToDevice(localRotatePoint.x, localRotatePoint.y);
  const screenTopMid = shape.transformPointToDevice((lb.minX + lb.maxX) / 2, lb.minY);
  ctx.beginPath(); ctx.moveTo(screenTopMid.x, screenTopMid.y); ctx.lineTo(screenRotatePoint.x, screenRotatePoint.y);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(screenRotatePoint.x, screenRotatePoint.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#ef4444'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

  // 🔥 Контрольные точки кривых
  if (shape instanceof QuadraticBezier || shape instanceof CubicBezier || shape instanceof PathBezier) {
    const ctrlPts = shape.getControlPoints().map(p => shape.transformPointToDevice(p.x, p.y));
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctrlPts.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  }

  ctx.restore();
}