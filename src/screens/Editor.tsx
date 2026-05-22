import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, MousePointer2, Square, Circle as CircleIcon, Minus as LineIcon } from 'lucide-react';
import { RasterRenderer, hexToRGBA, type LineAlg } from '../lib/raster/RasterRenderer';
import { Shape, Rect, Line, Oval } from '../lib/shapes';

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<RasterRenderer | null>(null);

  // Состояния UI
  const [lineAlg, setLineAlg] = useState<LineAlg>('bresenham');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [fillColor, setFillColor] = useState('#3b82f6');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [fillOpacity, setFillOpacity] = useState(1);
  const [strokeOpacity, setStrokeOpacity] = useState(1);
  const [selectedTool, setSelectedTool] = useState<'select' | 'rect' | 'line' | 'oval'>('select');

  // Массив фигур
  const [shapes, setShapes] = useState<Shape[]>([]);

  // Реф для мгновенной передачи настроек в цикл отрисовки
  const settingsRef = useRef({ lineAlg, strokeWidth, fillColor, strokeColor, fillOpacity, strokeOpacity, shapes });
  useEffect(() => {
    settingsRef.current = { lineAlg, strokeWidth, fillColor, strokeColor, fillOpacity, strokeOpacity, shapes };
  }, [lineAlg, strokeWidth, fillColor, strokeColor, fillOpacity, strokeOpacity, shapes]);

  // Инициализация растеризатора и цикл отрисовки
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new RasterRenderer(canvas);
    rendererRef.current = renderer;

    let raf: number;
    const frame = () => {
      const r = rendererRef.current;
      if (!r) return;

      const s = settingsRef.current;
      r.setLineAlgorithm(s.lineAlg);
      r.beginFrame(true);

      // Отрисовка всех фигур
      for (const shape of s.shapes) {
        shape.drawRaster(r);
      }

      r.commit();
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, []);

  // Создание фигур по клику
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (selectedTool === 'select') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const x = (e.clientX - rect.left) * dpr;
    const y = (e.clientY - rect.top) * dpr;

    let newShape: Shape | null = null;
    const id = `shape_${Date.now()}`;

    switch (selectedTool) {
      case 'rect':
        newShape = new Rect({ id, w: 120, h: 80, x, y, fillStyle: fillColor, fillOpacity, strokeStyle: strokeColor, strokeOpacity, strokeWidth });
        break;
      case 'line':
        newShape = new Line({ id, x1: -60, y1: -40, x2: 60, y2: 40, x, y, strokeStyle: strokeColor, strokeOpacity, strokeWidth });
        break;
      case 'oval':
        newShape = new Oval({ id, rx: 60, ry: 40, x, y, fillStyle: fillColor, fillOpacity, strokeStyle: strokeColor, strokeOpacity, strokeWidth });
        break;
    }

    if (newShape) {
      setShapes(prev => [...prev, newShape]);
      setSelectedTool('select');
    }
  };

  const clearShapes = () => setShapes([]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-screen flex flex-col bg-slate-900 text-white overflow-hidden">
      {/* Хедер */}
      <header className="h-14 flex items-center justify-between px-4 bg-slate-800 border-b border-slate-700 flex-shrink-0">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-white px-3 py-1.5 rounded hover:bg-slate-700 transition-colors">
          <ArrowLeft size={20} /> <span>Назад</span>
        </button>
        <span className="font-semibold text-lg">Редактор проекта #{id ?? 'new'}</span>
        <div className="flex items-center gap-2">
          <button onClick={clearShapes} className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-700 transition-colors">Очистить</button>
          <button onClick={() => navigate('/', { replace: true })} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded text-sm transition-colors font-medium">
            <Save size={16} /> <span>Сохранить</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Левая панель */}
        <aside className="w-16 bg-slate-800 border-r border-slate-700 flex flex-col items-center py-4 gap-4 flex-shrink-0">
          <ToolButton icon={<MousePointer2 />} active={selectedTool === 'select'} onClick={() => setSelectedTool('select')} title="Выбор" />
          <ToolButton icon={<Square />} active={selectedTool === 'rect'} onClick={() => setSelectedTool('rect')} title="Прямоугольник" />
          <ToolButton icon={<LineIcon />} active={selectedTool === 'line'} onClick={() => setSelectedTool('line')} title="Линия" />
          <ToolButton icon={<CircleIcon />} active={selectedTool === 'oval'} onClick={() => setSelectedTool('oval')} title="Овал" />
        </aside>

        {/* Холст */}
        <main className="flex-1 bg-slate-950 flex items-center justify-center overflow-hidden relative">
          <canvas ref={canvasRef} className="block cursor-crosshair" style={{ width: '100%', height: '100%' }} onClick={handleCanvasClick} />
          <div className="absolute bottom-4 left-4 text-xs text-slate-500 bg-slate-900/80 px-2 py-1 rounded pointer-events-none">
            {selectedTool === 'select' ? `Фигур: ${shapes.length}` : `Кликните для создания: ${selectedTool}`}
          </div>
        </main>

        {/* Правая панель */}
        <aside className="w-72 bg-slate-800 border-l border-slate-700 p-4 flex-shrink-0 overflow-y-auto">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Параметры</h2>
          <div className="space-y-5">
            {/* Алгоритм */}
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

            {/* Толщина */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Толщина контура</span><span>{strokeWidth}px</span>
              </div>
              <input type="range" min="1" max="10" step="1" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
            </div>

            {/* Прозрачность заливки */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Прозрачность заливки</span><span>{Math.round(fillOpacity * 100)}%</span>
              </div>
              <input type="range" min="0" max="1" step="0.05" value={fillOpacity} onChange={(e) => setFillOpacity(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
            </div>

            {/* Прозрачность контура */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Прозрачность контура</span><span>{Math.round(strokeOpacity * 100)}%</span>
              </div>
              <input type="range" min="0" max="1" step="0.05" value={strokeOpacity} onChange={(e) => setStrokeOpacity(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
            </div>

            {/* Цвета */}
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