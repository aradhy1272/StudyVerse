import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  School,
  Users,
  HelpCircle,
  Megaphone,
  BarChart3,
  Bell,
  User,
  LogOut,
  GraduationCap,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const TeacherSidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();

  const teacherLinks = [
    { name: 'Dashboard', path: '/teacher', icon: LayoutDashboard },
    { name: 'My Classes', path: '/teacher/classes', icon: School },
    { name: 'Quizzes', path: '/teacher/quizzes', icon: HelpCircle },
    { name: 'Students', path: '/teacher/students', icon: Users },
    { name: 'Analytics', path: '/teacher/analytics', icon: BarChart3 },
    { name: 'Notifications', path: '/teacher/notifications', icon: Bell },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden"
        ></div>
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-screen w-64 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-800">
          <NavLink to="/teacher" className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-400 bg-clip-text text-transparent">
                StudyVerse
              </span>
              <span className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">
                Teacher Edition
              </span>
            </div>
          </NavLink>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white lg:hidden">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          <div>
            <div className="flex items-center space-x-2 px-3 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <p className="text-xs font-black text-indigo-400 uppercase tracking-widest">
                TEACHER WORKSPACE
              </p>
            </div>

            <nav className="space-y-1.5">
              {teacherLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    end={link.path === '/teacher'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-bold text-sm transition-all ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 border border-indigo-500/30'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {/* User Footer Profile & Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 space-y-3">
          <NavLink
            to="/teacher/profile"
            className="flex items-center space-x-3 p-2 rounded-xl hover:bg-slate-800/80 transition-colors"
          >
            <img
              src={user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Teacher'}
              alt="Teacher Avatar"
              className="w-10 h-10 rounded-full border border-indigo-500/30 bg-slate-800"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-200 truncate">{user?.name || 'Teacher'}</p>
              <p className="text-[11px] font-extrabold text-indigo-400 uppercase tracking-wider">
                Instructor
              </p>
            </div>
          </NavLink>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-extrabold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default TeacherSidebar;
