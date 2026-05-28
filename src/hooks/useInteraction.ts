import { useRef, useState, useCallback, useEffect } from 'react';
import type { Shape } from '../lib/shapes';
import type { Point2D } from '../lib/math/mat3';
import { mat3 } from '../lib/math/mat3';
import { QuadraticBezier, CubicBezier, PathBezier } from '../lib/shapes';

export type InteractionMode = 'idle' | 'dragging' | 'resizing' | 'rotating' | 'editing_point';

// 🔥 ИСПРАВЛЕНО: добавлен 'rotate' в тип
export type ResizeHandle = 
  | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' 
  | 'top' | 'bottom' | 'left' | 'right' 
  | 'rotate'  // ← Добавлено
  | null;

interface InteractionState {
  mode: InteractionMode;
  handleType: ResizeHandle;
  startMouse: Point2D;
  startScaleX: number;
  startScaleY: number;
  startRotation: number;
  startBounds: { minX: number; minY: number; maxX: number; maxY: number } | null;
  shapeId: string | null;
  isDragging: boolean;
  controlPointIndex: number | null;
  startLocalPoint: Point2D | null;
}

export function useInteraction(
  shapes: Shape[],
  onUpdateShapes: (updater: (prev: Shape[]) => Shape[]) => void
) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const shapesRef = useRef(shapes);
  useEffect(() => { shapesRef.current = shapes; }, [shapes]);

  const interactionRef = useRef<InteractionState>({
    mode: 'idle',
    handleType: null,
    startMouse: { x: 0, y: 0 },
    startScaleX: 1, startScaleY: 1, startRotation: 0,
    startBounds: null,
    shapeId: null,
    isDragging: false,
    controlPointIndex: null,
    startLocalPoint: null
  });

  const getCanvasPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }, []);

  const getShapeById = (id: string | null): Shape | undefined => {
    return shapesRef.current.find(s => s.id === id);
  };

  // 🔥 ИСПРАВЛЕНО: проверка на наличие методов getControlPoints
  const getControlPointAt = (x: number, y: number, shape: Shape): number | null => {
    // Проверяем, является ли фигура кривой
    if (!(shape instanceof QuadraticBezier || shape instanceof CubicBezier || shape instanceof PathBezier)) {
      return null;
    }
    
    // TypeScript теперь знает, что это кривая
    const ctrlPts = shape.getControlPoints().map(p => shape.transformPointToDevice(p.x, p.y));
    for (let i = 0; i < ctrlPts.length; i++) {
      if (Math.hypot(x - ctrlPts[i].x, y - ctrlPts[i].y) < 10) {
        return i;
      }
    }
    return null;
  };

  const getHandleAt = (x: number, y: number, shape: Shape): ResizeHandle => {
    const lb = shape.getLocalBounds();
    const localCorners = [
      { x: lb.minX, y: lb.minY }, { x: lb.maxX, y: lb.minY },
      { x: lb.maxX, y: lb.maxY }, { x: lb.minX, y: lb.maxY }
    ];
    const screenCorners = localCorners.map(p => shape.transformPointToDevice(p.x, p.y));
    const midpoints = screenCorners.map((p, i) => {
      const next = screenCorners[(i + 1) % screenCorners.length];
      return { x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 };
    });

    const tolerance = 10;

    // Ручка поворота
    const localRotatePoint = { x: (lb.minX + lb.maxX) / 2, y: lb.minY - 25 };
    const screenRotatePoint = shape.transformPointToDevice(localRotatePoint.x, localRotatePoint.y);
    if (Math.hypot(x - screenRotatePoint.x, y - screenRotatePoint.y) < tolerance + 5) {
      return 'rotate'; // 🔥 Теперь это валидное значение
    }

    // Ручки ресайза
    const handles = [
      { x: screenCorners[0].x, y: screenCorners[0].y, type: 'top-left' as const },
      { x: midpoints[0].x, y: midpoints[0].y, type: 'top' as const },
      { x: screenCorners[1].x, y: screenCorners[1].y, type: 'top-right' as const },
      { x: midpoints[1].x, y: midpoints[1].y, type: 'right' as const },
      { x: screenCorners[2].x, y: screenCorners[2].y, type: 'bottom-right' as const },
      { x: midpoints[2].x, y: midpoints[2].y, type: 'bottom' as const },
      { x: screenCorners[3].x, y: screenCorners[3].y, type: 'bottom-left' as const },
      { x: midpoints[3].x, y: midpoints[3].y, type: 'left' as const }
    ];

    for (const h of handles) {
      if (Math.hypot(x - h.x, y - h.y) < tolerance) {
        return h.type;
      }
    }
    return null;
  };

  const getShapeAt = useCallback((x: number, y: number): Shape | null => {
    for (let i = shapes.length - 1; i >= 0; i--) {
      if (shapes[i].hitTest(x, y)) return shapes[i];
    }
    return null;
  }, [shapes]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pos = getCanvasPoint(e);
    const interact = interactionRef.current;

    interact.startMouse = pos;
    interact.mode = 'idle';
    interact.shapeId = null;
    interact.handleType = null;
    interact.isDragging = false;
    interact.controlPointIndex = null;
    interact.startLocalPoint = null;

    const selectedShape = getShapeById(selectedId);
    if (selectedShape) {
      // 1. Проверка контрольной точки
      const ctrlIdx = getControlPointAt(pos.x, pos.y, selectedShape);
      if (ctrlIdx !== null) {
        interact.mode = 'editing_point';
        interact.shapeId = selectedShape.id;
        interact.controlPointIndex = ctrlIdx;
        if ('getControlPoints' in selectedShape && typeof selectedShape.getControlPoints === 'function') {
          const cp = selectedShape.getControlPoints()[ctrlIdx];
          interact.startLocalPoint = cp;
        }
        return;
      }

      // 2. Проверка ручки
      const handle = getHandleAt(pos.x, pos.y, selectedShape);
      if (handle === 'rotate') {
        interact.mode = 'rotating';
        interact.handleType = 'rotate'; // 🔥 Теперь OK
        interact.shapeId = selectedShape.id;
        const m = selectedShape.transform;
        interact.startRotation = Math.atan2(m[1], m[0]);
        return;
      } else if (handle) {
        interact.mode = 'resizing';
        interact.handleType = handle;
        interact.shapeId = selectedShape.id;
        const m = selectedShape.transform;
        interact.startScaleX = m[0];
        interact.startScaleY = m[4];
        const b = selectedShape.getBounds();
        interact.startBounds = { minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
        return;
      }
    }

    // 3. Проверка тела фигуры
    const hitShape = getShapeAt(pos.x, pos.y);
    if (hitShape) {
      interact.mode = 'dragging';
      interact.shapeId = hitShape.id;
      interact.startScaleX = hitShape.transform[2];
      interact.startScaleY = hitShape.transform[5];
      setSelectedId(hitShape.id);
    } else {
      setSelectedId(null);
    }
  }, [getCanvasPoint, getShapeAt, selectedId, getShapeById]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const pos = getCanvasPoint(e);
    const interact = interactionRef.current;
    const shape = getShapeById(interact.shapeId);

    if (!shape) return;

    if (interact.mode === 'dragging') {
      const dist = Math.hypot(pos.x - interact.startMouse.x, pos.y - interact.startMouse.y);
      if (dist > 3) interact.isDragging = true;
      shape.transform[2] = interact.startScaleX + (pos.x - interact.startMouse.x);
      shape.transform[5] = interact.startScaleY + (pos.y - interact.startMouse.y);
    } 
    else if (interact.mode === 'resizing' && interact.startBounds) {
      const startB = interact.startBounds;
      const type = interact.handleType;
      let minX = startB.minX, minY = startB.minY, maxX = startB.maxX, maxY = startB.maxY;
      
      if (type?.includes('left')) minX = pos.x;
      if (type?.includes('right')) maxX = pos.x;
      if (type?.includes('top')) minY = pos.y;
      if (type?.includes('bottom')) maxY = pos.y;
      
      if (maxX - minX < 10) {
        type?.includes('right') ? maxX = minX + 10 : minX = maxX - 10;
      }
      if (maxY - minY < 10) {
        type?.includes('bottom') ? maxY = minY + 10 : minY = maxY - 10;
      }
      
      shape.setBounds(minX, minY, maxX, maxY);
    }
    else if (interact.mode === 'rotating') {
      const b = shape.getBounds();
      const cx = (b.minX + b.maxX) / 2;
      const cy = (b.minY + b.maxY) / 2;
      const angle = Math.atan2(pos.y - cy, pos.x - cx) + Math.PI / 2;
      const m = shape.transform;
      shape.transform = mat3.fromTransform(
        m[2], m[5], angle,
        Math.hypot(m[0], m[1]),
        Math.hypot(m[3], m[4])
      );
    }
    else if (interact.mode === 'editing_point' && interact.controlPointIndex !== null && interact.startLocalPoint) {
      const newLocal = shape.transformPointToLocal(pos.x, pos.y);
      // 🔥 ИСПРАВЛЕНО: проверка наличия метода
      if ('setControlPoint' in shape && typeof shape.setControlPoint === 'function') {
        shape.setControlPoint(interact.controlPointIndex, newLocal);
      }
    }
  }, [getCanvasPoint, getShapeById]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.releasePointerCapture(e.pointerId);
    const interact = interactionRef.current;
    
    if (interact.isDragging || interact.mode === 'resizing' || interact.mode === 'rotating' || interact.mode === 'editing_point') {
      onUpdateShapes(prev => [...prev]);
    }

    interact.mode = 'idle';
    interact.shapeId = null;
    interact.handleType = null;
    interact.controlPointIndex = null;
    interact.startLocalPoint = null;
  }, [onUpdateShapes]);

  return { 
    selectedId, 
    setSelectedId, 
    handlePointerDown, 
    handlePointerMove, 
    handlePointerUp,
    getIsDragging: () => interactionRef.current.isDragging,
    resetDraggingFlag: () => { interactionRef.current.isDragging = false; }
  };
}