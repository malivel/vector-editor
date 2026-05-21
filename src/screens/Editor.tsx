import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, MousePointer2, Square, Circle } from 'lucide-react';
import { RasterRenderer, hexToRGBA, type LineAlg } from '../lib/raster/RasterRenderer';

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

  // Реф для мгновенной передачи настроек в цикл отрисовки
  const settingsRef = useRef({ lineAlg, strokeWidth, fillColor, strokeColor });
  useEffect(() => {
    settingsRef.current = { lineAlg, strokeWidth, fillColor, strokeColor };
  }, [lineAlg, strokeWidth, fillColor, strokeColor]);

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

      // Читаем актуальные настройки из рефа
      const s = settingsRef.current;
      r.setLineAlgorithm(s.lineAlg);
      r.beginFrame(true);

      const pts = [
        { x: 200, y: 150 },
        { x: 600, y: 150 },
        { x: 400, y: 450 }
      ];

      const fill = hexToRGBA(s.fillColor);
      const stroke = hexToRGBA(s.strokeColor);
      // Полупрозрачный красный круг для проверки alpha-blending
      const blendTest = hexToRGBA('#ef4444', 150);

      // 1. Залитый многоугольник
      r.fillPolygon(pts, fill);
      // 2. Круг на пересечении фона и фигуры (фиксированные координаты)
      r.fillCircle(400, 140, 90, blendTest);
      // 3. Линии
      r.drawLine(150, 100, 650, 450, stroke);
      r.drawLine(150, 450, 650, 100, hexToRGBA('#ffffff'));
      // 4. Толстый контур
      r.strokePolygon(pts, stroke, s.strokeWidth);

      r.commit();
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="h-screen flex flex-col bg-slate-900 text-white overflow-hidden"
    >
      {/* Хедер */}
      <header className="h-14 flex items-center justify-between px-4 bg-slate-800 border-b border-slate-700 flex-shrink-0">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-white px-3 py-1.5 rounded hover:bg-slate-700 transition-colors">
          <ArrowLeft size={20} /> <span>Назад</span>
        </button>
        <span className="font-semibold text-lg">Редактор проекта #{id ?? 'new'}</span>
        <button onClick={() => navigate('/', { replace: true })} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded text-sm transition-colors font-medium">
          <Save size={16} /> <span>Сохранить</span>
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-16 bg-slate-800 border-r border-slate-700 flex flex-col items-center py-4 gap-4 flex-shrink-0">
          <ToolButton icon={<MousePointer2 />} active />
          <ToolButton icon={<Square />} />
          <ToolButton icon={<Circle />} />
        </aside>

        <main className="flex-1 bg-slate-950 flex items-center justify-center overflow-hidden relative">
          <canvas ref={canvasRef} className="block" style={{ width: '100%', height: '100%' }} />
        </main>

        {/* Правая панель */}
        <aside className="w-64 bg-slate-800 border-l border-slate-700 p-4 flex-shrink-0 overflow-y-auto">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Параметры рендера</h2>
          
          <div className="space-y-5">
            {/* Алгоритм */}
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Алгоритм линий</label>
              <div className="flex bg-slate-900 rounded-lg p-1">
                {(['bresenham', 'wu'] as LineAlg[]).map((alg) => (
                  <button
                    key={alg}
                    onClick={() => setLineAlg(alg)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                      lineAlg === alg ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {alg === 'bresenham' ? 'Брезенхем' : 'Сяолинь Ву'}
                  </button>
                ))}
              </div>
            </div>

            {/* Толщина */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Толщина контура</span>
                <span>{strokeWidth}px</span>
              </div>
              <input 
                type="range" min="1" max="10" step="1" 
                value={strokeWidth}
                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            {/* Цвета */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Заливка</label>
                <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-lg border border-slate-700">
                  <input 
                    type="color" 
                    value={fillColor} 
                    onChange={(e) => setFillColor(e.target.value)} 
                    className="w-6 h-6 rounded cursor-pointer bg-transparent border-0" 
                  />
                  <span className="text-xs text-slate-300 font-mono truncate">{fillColor}</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Контур</label>
                <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-lg border border-slate-700">
                  <input 
                    type="color" 
                    value={strokeColor} 
                    onChange={(e) => setStrokeColor(e.target.value)} 
                    className="w-6 h-6 rounded cursor-pointer bg-transparent border-0" 
                  />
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

function ToolButton({ icon, active }: { icon: React.ReactNode; active?: boolean }) {
  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      className={`p-3 rounded-lg transition-colors ${
        active ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-700 hover:text-white'
      }`}
    >
      {icon}
    </motion.button>
  );
}