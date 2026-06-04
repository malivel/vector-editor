import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, FileImage, Trash2 } from 'lucide-react';
import { loadProjectIndex, saveProject, type ProjectData } from '../lib/projectStorage';

interface ProjectCard {
  id: string;
  name: string;
  date: string;
  shapesCount: number;
}

function Gallery() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const projectList = await loadProjectIndex();
      const cards: ProjectCard[] = projectList.map(p => ({
        id: p.id,
        name: p.name,
        date: new Date(p.updatedAt).toLocaleDateString('ru-RU'),
        shapesCount: p.shapes.length
      }));
      setProjects(cards);
    } catch (error) {
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const createNewProject = async () => {
    const newProject: ProjectData = {
      id: `project_${Date.now()}`,
      name: `Проект №${projects.length + 1}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lineAlg: 'bresenham',
      shapes: []
    };

    try {
      await saveProject(newProject);
      await loadProjects();
      navigate(`/editor/${newProject.id}`);
    } catch (error) {
      console.error('Failed to create project:', error);
      alert('Ошибка создания проекта');
    }
  };

  const deleteProject = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('Удалить проект?')) {
      try {
        await loadProjects();
      } catch (error) {
        console.error('Failed to delete project:', error);
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="h-screen flex flex-col bg-slate-900 text-white overflow-hidden"
    >
      {/* Фиксированный заголовок */}
      <header className="flex-shrink-0 px-6 py-5 border-b border-slate-800 bg-slate-900/95 backdrop-blur z-10">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl md:text-3xl font-bold">Мои проекты</h1>
          <button
            onClick={createNewProject}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-blue-500/25 text-sm md:text-base"
          >
            <Plus size={20} />
            <span className="hidden sm:inline">Создать проект</span>
            <span className="sm:hidden">Новый</span>
          </button>
        </div>
      </header>

      {/* Прокручиваемая область с проектами */}
      <main className="flex-1 overflow-y-auto px-6 py-6 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="flex justify-center items-center h-64 text-slate-400">
              Загрузка проектов...
            </div>
          ) : projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500">
              <FileImage size={48} className="mb-4 opacity-50" />
              <p>Пока нет проектов. Создайте первый!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pb-8">
              {projects.map((project) => (
                <Link key={project.id} to={`/editor/${project.id}`}>
                  <motion.article
                    whileHover={{ scale: 1.02, y: -4 }}
                    className="bg-slate-800 border border-slate-700 p-5 rounded-xl hover:border-blue-500 hover:shadow-xl hover:shadow-blue-500/10 transition-all cursor-pointer h-full flex flex-col group relative"
                  >
                    <div className="bg-slate-900 h-28 rounded-lg mb-4 flex items-center justify-center text-slate-600 group-hover:text-blue-500/50 transition-colors">
                      <FileImage size={40} />
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2 truncate">{project.name}</h3>
                    <p className="text-slate-500 text-sm mt-auto">
                      Фигур: {project.shapesCount} • {project.date}
                    </p>

                    <button
                      onClick={(e) => deleteProject(project.id, e)}
                      className="absolute top-3 right-3 text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </motion.article>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </motion.div>
  );
}

export default Gallery;