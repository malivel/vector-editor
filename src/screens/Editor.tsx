import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, Save, MousePointer2, Square, 
  Circle as CircleIcon, Minus as LineIcon, 
  Triangle as TriangleIcon, PenTool as CurveIcon, Pencil as PathIcon 
} from 'lucide-react';
import { RasterRenderer, hexToRGBA, type LineAlg } from '../lib/raster/RasterRenderer';
import { Shape, Rect, Line, Oval, Triangle, QuadraticBezier, CubicBezier, PathBezier } from '../lib/shapes';
import { useInteraction } from '../hooks/useInteraction';
import { drawSelectionUI } from '../lib/shapes/ShapeUtils';
import { saveProject, loadProject } from '../lib/projectStorage';
import { shapeFromJSON } from '../lib/shapeFactory';
import type { ProjectData } from '../lib/projectStorage';

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<RasterRenderer | null>(null);

  const [lineAlg, setLineAlg] = useState<LineAlg>('bresenham');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [fillColor, setFillColor] = useState('#3b82f6');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [fillOpacity, setFillOpacity] = useState(1);
  const [strokeOpacity, setStrokeOpacity] = useState(1);
  const [selectedTool, setSelectedTool] = useState<'select' | 'rect' | 'line' | 'oval' | 'triangle' | 'quad' | 'cubic' | 'path'>('select');
  const [projectName, setProjectName] = useState('Новый проект');
  const [isLoading, setIsLoading] = useState(false);

  const [shapes, setShapes] = useState<Shape[]>([]);

  const { 
    selectedId, 
    setSelectedId, 
    handlePointerDown, 
    handlePointerMove, 
    handlePointerUp,
    getIsDragging,
    resetDraggingFlag
  } = useInteraction(shapes, setShapes);

  const shapesRef = useRef(shapes);
  const selectedIdRef = useRef(selectedId);

  useEffect(() => { shapesRef.current = shapes; }, [shapes]);
  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);

  const settingsRef = useRef({ lineAlg, strokeWidth, fillColor, strokeColor, fillOpacity, strokeOpacity });
  useEffect(() => {
    settingsRef.current = { lineAlg, strokeWidth, fillColor, strokeColor, fillOpacity, strokeOpacity };
  }, [lineAlg, strokeWidth, fillColor, strokeColor, fillOpacity, strokeOpacity]);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    loadProject(id).then(project => {
      if (project) {
        setShapes(project.shapes.map(s => shapeFromJSON(s)).filter((s): s is Shape => s !== null));
        setLineAlg(project.lineAlg);
        setProjectName(project.name);
      } else {
        // Если проект не найден, открываем пустой
        setShapes([]);
        setProjectName(`Проект ${id}`);
      }
      setIsLoading(false);
    }).catch(err => {
      console.error('Ошибка загрузки проекта:', err);
      setIsLoading(false);
    });
  }, [id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new RasterRenderer(canvas);
    rendererRef.current = renderer;
    const ctx = canvas.getContext('2d')!;

    let raf: number;
    const frame = () => {
      const r = rendererRef.current;
      if (!r || !canvas) return;

      const s = settingsRef.current;
      r.setLineAlgorithm(s.lineAlg);
      r.beginFrame(true);

      for (const shape of shapesRef.current) {
        shape.drawRaster(r);
      }
      r.commit();

      const currentId = selectedIdRef.current;
      if (currentId) {
        const shape = shapesRef.current.find(sh => sh.id === currentId);
        if (shape) drawSelectionUI(ctx, shape);
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleSave = async () => {
    const currentId = id || `project_${Date.now()}`;
    const projectData: ProjectData = {
      id: currentId,
      name: projectName || `Проект ${currentId}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lineAlg,
      shapes: shapes.map(s => s.toJSON())
    };

    try {
      await saveProject(projectData);
      alert('Проект успешно сохранен!');
    } catch (error) {
      console.error('Failed to save project:', error);
      alert('Ошибка сохранения проекта.');
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (getIsDragging() || selectedTool === 'select') {
      resetDraggingFlag();
      return;
    }
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const x = (e.clientX - rect.left) * dpr;
    const y = (e.clientY - rect.top) * dpr;
    
    let newShape: Shape | null = null;
    const shapeId = `shape_${Date.now()}`;
    const s = settingsRef.current;

    switch (selectedTool) {
      case 'rect': newShape = new Rect({ id: shapeId, w: 100, h: 100, x, y, fillStyle: s.fillColor, fillOpacity: s.fillOpacity, strokeStyle: s.strokeColor, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth }); break;
      case 'line': newShape = new Line({ id: shapeId, x1: -60, y1: -40, x2: 60, y2: 40, x, y, strokeStyle: s.strokeColor, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth }); break;
      case 'oval': newShape = new Oval({ id: shapeId, rx: 60, ry: 60, x, y, fillStyle: s.fillColor, fillOpacity: s.fillOpacity, strokeStyle: s.strokeColor, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth }); break;
      case 'triangle': newShape = new Triangle({ id: shapeId, p1: { x: 0, y: -60 }, p2: { x: -50, y: 40 }, p3: { x: 50, y: 40 }, x, y, fillStyle: s.fillColor, fillOpacity: s.fillOpacity, strokeStyle: s.strokeColor, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth }); break;
      case 'quad': newShape = new QuadraticBezier({ id: shapeId, p0: { x: -60, y: -40 }, p1: { x: 60, y: -80 }, p2: { x: 60, y: 40 }, x, y, strokeStyle: s.strokeColor, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth }); break;
      case 'cubic': newShape = new CubicBezier({ id: shapeId, p0: { x: -60, y: -40 }, p1: { x: -20, y: -80 }, p2: { x: 20, y: 80 }, p3: { x: 60, y: -40 }, x, y, strokeStyle: s.strokeColor, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth }); break;
      case 'path': {
        const knotAnchors = [{ x: -50, y: -60 }, { x: 50, y: -60 }, { x: 70, y: 10 }, { x: -30, y: 20 }, { x: -60, y: 40 }, { x: 30, y: 70 }, { x: 60, y: -20 }];
        newShape = new PathBezier({ id: shapeId, anchors: knotAnchors, mode: 'catmull', closed: true, x, y, fillStyle: s.fillColor, fillOpacity: s.fillOpacity, strokeStyle: s.strokeColor, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth });
        break;
      }
    }
    if (newShape) {
      setShapes(prev => [...prev, newShape]);
      setSelectedTool('select');
      setSelectedId(newShape.id);
    }
  };

  const deleteSelected = () => {
    if (selectedId) {
      setShapes(prev => prev.filter(s => s.id !== selectedId));
      setSelectedId(null);
    }
  };

  const moveLayer = (direction: 'up' | 'down') => {
    if (!selectedId) return;
    const idx = shapes.findIndex(s => s.id === selectedId);
    if (idx === -1) return;
    
    const newShapes = [...shapes];
    if (direction === 'up' && idx < shapes.length - 1) {
      [newShapes[idx], newShapes[idx + 1]] = [newShapes[idx + 1], newShapes[idx]];
    } else if (direction === 'down' && idx > 0) {
      [newShapes[idx], newShapes[idx - 1]] = [newShapes[idx - 1], newShapes[idx]];
    }
    setShapes(newShapes);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-screen flex flex-col bg-slate-900 text-white overflow-hidden">
      <header className="h-14 flex items-center justify-between px-4 bg-slate-800 border-b border-slate-700 flex-shrink-0">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-white px-3 py-1.5 rounded hover:bg-slate-700 transition-colors">
          <ArrowLeft size={20} /> <span>Назад</span>
        </button>
        <span className="font-semibold text-lg truncate max-w-[200px]">
          {isLoading ? 'Загрузка...' : projectName}
        </span>
        <div className="flex items-center gap-2">
          <button onClick={() => setShapes([])} className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-700 transition-colors">Очистить</button>
          {selectedId && (
            <>
              <button onClick={deleteSelected} className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-slate-700 transition-colors">Удалить</button>
              <button onClick={() => moveLayer('up')} className="text-xs text-blue-400 hover:text-blue-300 px-2 py-1 rounded hover:bg-slate-700 transition-colors">↑ Слой</button>
              <button onClick={() => moveLayer('down')} className="text-xs text-blue-400 hover:text-blue-300 px-2 py-1 rounded hover:bg-slate-700 transition-colors">↓ Слой</button>
            </>
          )}
          <button onClick={handleSave} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded text-sm transition-colors font-medium">
            <Save size={16} /> <span>Сохранить</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-16 bg-slate-800 border-r border-slate-700 flex flex-col items-center py-2 gap-2 flex-shrink-0 overflow-y-auto">
          <ToolButton icon={<MousePointer2 />} active={selectedTool === 'select'} onClick={() => setSelectedTool('select')} title="Выбор" />
          <ToolButton icon={<Square />} active={selectedTool === 'rect'} onClick={() => setSelectedTool('rect')} title="Прямоугольник" />
          <ToolButton icon={<LineIcon />} active={selectedTool === 'line'} onClick={() => setSelectedTool('line')} title="Линия" />
          <ToolButton icon={<CircleIcon />} active={selectedTool === 'oval'} onClick={() => setSelectedTool('oval')} title="Овал" />
          <div className="w-8 h-[1px] bg-slate-700 my-1"></div>
          <ToolButton icon={<TriangleIcon />} active={selectedTool === 'triangle'} onClick={() => setSelectedTool('triangle')} title="Треугольник" />
          <ToolButton icon={<CurveIcon />} active={selectedTool === 'quad'} onClick={() => setSelectedTool('quad')} title="Quad Bezier" />
          <ToolButton icon={<CurveIcon className="rotate-180" />} active={selectedTool === 'cubic'} onClick={() => setSelectedTool('cubic')} title="Cubic Bezier" />
          <ToolButton icon={<PathIcon />} active={selectedTool === 'path'} onClick={() => setSelectedTool('path')} title="Path (Catmull)" />
        </aside>

        <main className="flex-1 bg-slate-950 flex items-center justify-center overflow-hidden relative">
          <canvas 
            ref={canvasRef} 
            className="block cursor-crosshair" 
            style={{ width: '100%', height: '100%' }} 
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onClick={handleCanvasClick}
          />
          <div className="absolute bottom-4 left-4 text-xs text-slate-500 bg-slate-900/80 px-2 py-1 rounded pointer-events-none">
            {selectedTool === 'select' 
              ? `Фигур: ${shapes.length} | Выбрано: ${selectedId ? selectedId.slice(0, 10) + '...' : 'нет'}` 
              : `Кликните для создания: ${selectedTool}`}
          </div>
        </main>

        <aside className="w-72 bg-slate-800 border-l border-slate-700 p-4 flex-shrink-0 overflow-y-auto">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Параметры</h2>
          <div className="space-y-5">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Алгоритм линий</label>
              <div className="flex bg-slate-900 rounded-lg p-1">
                {(['bresenham', 'wu'] as LineAlg[]).map((alg) => (
                  <button key={alg} onClick={() => setLineAlg(alg)} className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${lineAlg === alg ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
                    {alg === 'bresenham' ? 'Брезенхем' : 'Сяолинь Ву'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1"><span>Толщина</span><span>{strokeWidth}px</span></div>
              <input type="range" min="1" max="10" step="1" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1"><span>Прозрачность заливки</span><span>{Math.round(fillOpacity * 100)}%</span></div>
              <input type="range" min="0" max="1" step="0.05" value={fillOpacity} onChange={(e) => setFillOpacity(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
            </div>
             <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1"><span>Прозрачность контура</span><span>{Math.round(strokeOpacity * 100)}%</span></div>
              <input type="range" min="0" max="1" step="0.05" value={strokeOpacity} onChange={(e) => setStrokeOpacity(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Заливка</label>
                <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-lg border border-slate-700">
                  <input type="color" value={fillColor} onChange={(e) => setFillColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer bg-transparent border-0" />
                  <span className="text-xs text-slate-300 font-mono truncate">{fillColor}</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Контур</label>
                <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-lg border border-slate-700">
                  <input type="color" value={strokeColor} onChange={(e) => setStrokeColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer bg-transparent border-0" />
                  <span className="text-xs text-slate-300 font-mono truncate">{strokeColor}</span>
                </div>
              </div>
            </div>
            {selectedId && (
              <div className="pt-4 border-t border-slate-700">
                <p className="text-xs text-slate-400 mb-2">Выбран объект: <span className="text-slate-200 font-mono">{selectedId.slice(0, 12)}...</span></p>
                <p className="text-xs text-slate-500">Порядок слоёв: {shapes.findIndex(s => s.id === selectedId) + 1} из {shapes.length}</p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}

function ToolButton({ icon, active, onClick, title }: { icon: React.ReactNode; active?: boolean; onClick?: () => void; title?: string }) {
  return (
    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClick} title={title} className={`p-3 rounded-lg transition-colors ${active ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-700 hover:text-white'}`}>
      {icon}
    </motion.button>
  );
}