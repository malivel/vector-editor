import { NavLink } from 'react-router-dom';
import { Palette } from 'lucide-react';

function NavBar() {
  return (
    <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 text-blue-400 font-bold text-xl">
          <Palette />
          <span>VectorEditor</span>
        </div>
        <div className="flex gap-4">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `px-4 py-2 rounded-lg transition-all font-medium ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`
            }
          >
            Галерея
          </NavLink>
        </div>
      </div>
    </nav>
  );
}

export default NavBar;