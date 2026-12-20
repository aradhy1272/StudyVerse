import React, { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import LoadingSpinner from './LoadingSpinner';
import { Award, Zap } from 'lucide-react';

const ProtectedLayout = () => {
  const { user, loading } = useAuth();
  const { earnedXPAlert, setEarnedXPAlert } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <LoadingSpinner text="Authenticating StudyVerse environment..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Toast Notification Alert for Live XP Earned */}
      {earnedXPAlert && (
        <div className="fixed top-20 right-6 z-50 flex items-center space-x-3 px-5 py-3.5 rounded-2xl bg-indigo-600 text-white shadow-2xl shadow-indigo-600/40 border border-indigo-400/30 animate-bounce">
          <Zap className="w-5 h-5 fill-amber-300 text-amber-300" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">XP Awarded!</p>
            <p className="text-sm font-extrabold">+{earnedXPAlert.amount} XP gained</p>
          </div>
          <button
            onClick={() => setEarnedXPAlert(null)}
            className="ml-3 text-xs bg-indigo-700 hover:bg-indigo-800 px-2 py-1 rounded-lg"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ProtectedLayout;
