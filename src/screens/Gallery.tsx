import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, FileImage } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  date: string;
}

function Gallery() {
  const [projects, setProjects] = useState<Project[]>([
    { id: '1', name: 'Мой первый проект', date: '2026-04-11' },
  ]);

  const addProject = () => {
    const newProject: Project = {
      id: Date.now().toString(),
      name: `Проект №${projects.length + 1}`,
      date: new Date().toLocaleDateString(),
    };
    setProjects([...projects, newProject]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="container mx-auto"
    >
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">Мои проекты</h1>
        <button
          onClick={addProject}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-blue-500/25"
        >
          <Plus size={20} />
          Создать проект
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {projects.map((project) => (
          <Link key={project.id} to={`/editor/${project.id}`}>
            <motion.article
              whileHover={{ scale: 1.02, y: -5 }}
              className="bg-slate-800 border border-slate-700 p-6 rounded-xl hover:border-blue-500 hover:shadow-xl hover:shadow-blue-500/10 transition-all cursor-pointer h-full flex flex-col group"
            >
              <div className="bg-slate-900 h-32 rounded-lg mb-4 flex items-center justify-center text-slate-600 group-hover:text-blue-500/50 transition-colors">
                <FileImage size={48} />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">{project.name}</h3>
              <p className="text-slate-500 text-sm mt-auto">Последнее изменение: {project.date}</p>
            </motion.article>
          </Link>
        ))}
      </div>

      {projects.length === 0 && (
        <p className="text-center text-slate-500 mt-20">Пока нет проектов. Создайте первый!</p>
      )}
    </motion.div>
  );
}

export default Gallery;