import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, MousePointer2, Square, Circle } from 'lucide-react';

function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();

  return (
    // ГЛАВНЫЙ КОНТЕЙНЕР: на весь экран
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="h-screen flex flex-col bg-slate-900 text-white overflow-hidden"
    >
      {/* 1. ВЕРХНЯЯ ПАНЕЛЬ */}
      <header className="h-14 flex items-center justify-between px-4 bg-slate-800 border-b border-slate-700 flex-shrink-0">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded hover:bg-slate-700"
        >
          <ArrowLeft size={20} />
          <span>Назад</span>
        </button>

        <span className="font-semibold text-lg">
          Редактор проекта #{id ?? 'new'}
        </span>

        <button 
          onClick={() => navigate('/', { replace: true })}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded text-sm transition-colors font-medium"
        >
          <Save size={16} />
          <span>Сохранить</span>
        </button>
      </header>

      {/* 2. ОСНОВНАЯ ОБЛАСТЬ */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* 🔹 ЛЕВАЯ ПАНЕЛЬ */}
        <aside className="w-16 bg-slate-800 border-r border-slate-700 flex flex-col items-center py-4 gap-4 flex-shrink-0">
          <ToolButton icon={<MousePointer2 />} active />
          <ToolButton icon={<Square />} />
          <ToolButton icon={<Circle />} />
        </aside>

        {/* 🔹 ЦЕНТРАЛЬНАЯ ЗОНА: Холст теперь занимает всё место */}
        <main className="flex-1 bg-slate-950 flex items-center justify-center p-4 overflow-auto">
          
          <motion.div
            initial={{ scale: 0.98, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", damping: 20, stiffness: 100 }}
            // Изменили размеры на 100% доступного пространства
            className="bg-white shadow-2xl rounded-sm relative w-full h-full"
            style={{ 
              border: '1px solid #cbd5e1',
              maxWidth: '100%', // На всякий случай ограничиваем
              maxHeight: '100%'
            }}
          >
          </motion.div>

        </main>

        {/* 🔹 ПРАВАЯ ПАНЕЛЬ */}
        <aside className="w-64 bg-slate-800 border-l border-slate-700 p-4 flex-shrink-0 hidden lg:block">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
            Свойства
          </h2>
          <div className="space-y-4 text-slate-500 text-sm">
            <div className="flex justify-between">
              <span>X:</span>
              <span className="text-slate-300">0</span>
            </div>
            <div className="flex justify-between">
              <span>Y:</span>
              <span className="text-slate-300">0</span>
            </div>
            <div className="flex justify-between">
              <span>Width:</span>
              <span className="text-slate-300">100</span>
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
        active 
          ? 'bg-blue-600 text-white shadow-lg' 
          : 'text-slate-400 hover:bg-slate-700 hover:text-white'
      }`}
    >
      {icon}
    </motion.button>
  );
}

export default Editor;