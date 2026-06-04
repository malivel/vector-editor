import { mat3 } from './math/mat3';
import { Shape } from './shapes/Shape';
import { Rect } from './shapes/Rect';
import { Line } from './shapes/Line';
import { Oval } from './shapes/Oval';
import { Triangle } from './shapes/Triangle';
import { QuadraticBezier } from './shapes/QuadraticBezier';
import { CubicBezier } from './shapes/CubicBezier';
import { PathBezier } from './shapes/PathBezier';

export function shapeFromJSON(data: any): Shape | null {
  const rawType = (data.type || '').toString().toLowerCase();
  let type = '';

  if (rawType.includes('rect')) type = 'rect';
  else if (rawType.includes('line')) type = 'line';
  else if (rawType.includes('oval')) type = 'oval';
  else if (rawType.includes('tri')) type = 'triangle';
  else if (rawType.includes('quad')) type = 'quad';
  else if (rawType.includes('cubic')) type = 'cubic';
  else if (rawType.includes('path')) type = 'path';
  else return null;

  let shape: Shape | null = null;

  switch (type) {
    case 'rect':
      shape = new Rect({
        id: data.id,
        w: data.w, h: data.h,
        x: data.x,              
        y: data.y,
        rotation: data.rotation,
        scaleX: data.scaleX ?? 1,
        scaleY: data.scaleY ?? 1,
        fillStyle: data.fillStyle,
        fillOpacity: data.fillOpacity,
        strokeStyle: data.strokeStyle,
        strokeWidth: data.strokeWidth,
        strokeOpacity: data.strokeOpacity
      });
      break;

    case 'line':
      shape = new Line({
        id: data.id,
        x1: data.x1 ?? -50,
        y1: data.y1 ?? -50,
        x2: data.x2 ?? 50,
        y2: data.y2 ?? 50,
        x: data.x ?? 0,
        y: data.y ?? 0,
        rotation: data.rotation ?? 0,
        scaleX: data.scaleX ?? 1,
        scaleY: data.scaleY ?? 1,
        strokeStyle: data.strokeStyle,
        strokeWidth: data.strokeWidth ?? 1,
        strokeOpacity: data.strokeOpacity ?? 1
      });
      break;

    case 'oval':
      shape = new Oval({
        id: data.id,
        rx: data.rx ?? 50,
        ry: data.ry ?? 50,
        x: data.x ?? 0,
        y: data.y ?? 0,
        rotation: data.rotation ?? 0,
        scaleX: data.scaleX ?? 1,
        scaleY: data.scaleY ?? 1,
        fillStyle: data.fillStyle,
        fillOpacity: data.fillOpacity ?? 1,
        strokeStyle: data.strokeStyle,
        strokeWidth: data.strokeWidth ?? 1,
        strokeOpacity: data.strokeOpacity ?? 1
      });
      break;

    case 'triangle':
      shape = new Triangle({
        id: data.id,
        p1: data.p1 ?? { x: 0, y: -50 },
        p2: data.p2 ?? { x: -50, y: 50 },
        p3: data.p3 ?? { x: 50, y: 50 },
        x: data.x ?? 0,
        y: data.y ?? 0,
        rotation: data.rotation ?? 0,
        scaleX: data.scaleX ?? 1,
        scaleY: data.scaleY ?? 1,
        fillStyle: data.fillStyle,
        fillOpacity: data.fillOpacity ?? 1,
        strokeStyle: data.strokeStyle,
        strokeWidth: data.strokeWidth ?? 1,
        strokeOpacity: data.strokeOpacity ?? 1
      });
      break;

    case 'quad':
      shape = new QuadraticBezier({
        id: data.id,
        p0: data.p0 ?? { x: -50, y: -50 },
        p1: data.p1 ?? { x: 0, y: -100 },
        p2: data.p2 ?? { x: 50, y: -50 },
        x: data.x ?? 0,
        y: data.y ?? 0,
        rotation: data.rotation ?? 0,
        scaleX: data.scaleX ?? 1,
        scaleY: data.scaleY ?? 1,
        strokeStyle: data.strokeStyle,
        strokeWidth: data.strokeWidth ?? 1,
        strokeOpacity: data.strokeOpacity ?? 1
      });
      break;

    case 'cubic':
      shape = new CubicBezier({
        id: data.id,
        p0: data.p0 ?? { x: -50, y: -50 },
        p1: data.p1 ?? { x: -25, y: -100 },
        p2: data.p2 ?? { x: 25, y: 100 },
        p3: data.p3 ?? { x: 50, y: -50 },
        x: data.x ?? 0,
        y: data.y ?? 0,
        rotation: data.rotation ?? 0,
        scaleX: data.scaleX ?? 1,
        scaleY: data.scaleY ?? 1,
        strokeStyle: data.strokeStyle,
        strokeWidth: data.strokeWidth ?? 1,
        strokeOpacity: data.strokeOpacity ?? 1
      });
      break;

    case 'path':
      shape = new PathBezier({
        id: data.id,
        anchors: data.anchors ?? [],
        mode: data.mode ?? 'catmull',
        closed: data.closed ?? true,
        x: data.x ?? 0,
        y: data.y ?? 0,
        rotation: data.rotation ?? 0,
        scaleX: data.scaleX ?? 1,
        scaleY: data.scaleY ?? 1,
        fillStyle: data.fillStyle,
        fillOpacity: data.fillOpacity ?? 1,
        strokeStyle: data.strokeStyle,
        strokeWidth: data.strokeWidth ?? 1,
        strokeOpacity: data.strokeOpacity ?? 1
      });
      break;

    default:
      console.warn('⚠️ Unknown shape type:', data.type);
      return null;
  }

  return shape;
}