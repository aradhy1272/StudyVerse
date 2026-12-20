import React, { useState } from 'react';
import { Navigate, Outlet, Link, useNavigate } from 'react-router-dom';
import TeacherSidebar from './TeacherSidebar';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';
import { Bell, Menu, User, LogOut, GraduationCap, Sparkles } from 'lucide-react';

const TeacherLayout = () => {
  const { user, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <LoadingSpinner text="Authenticating Teacher Workspace..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'teacher' && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Teacher Sidebar */}
      <TeacherSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-16 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2">
              <span className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Teacher Workspace
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center space-x-4">
            <Link
              to="/teacher/notifications"
              className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
            </Link>

            <div className="h-5 w-px bg-slate-800"></div>

            <Link
              to="/teacher/profile"
              className="flex items-center space-x-3 p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
            >
              <img
                src={user.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Teacher'}
                alt="Teacher Avatar"
                className="w-8 h-8 rounded-full border border-indigo-500/30 bg-slate-800"
              />
              <span className="text-sm font-bold text-slate-200 hidden md:inline">{user.name}</span>
            </Link>
          </div>
        </header>

        {/* Main Content Render Area */}
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default TeacherLayout;
