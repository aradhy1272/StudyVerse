import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Megaphone, School, ArrowRight } from 'lucide-react';

const TeacherAnnouncements = () => {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-2xl py-16 text-center space-y-6 animate-in fade-in duration-300">
      <div className="rounded-3xl border border-indigo-500/30 bg-slate-900 p-10 space-y-6 shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          <Megaphone className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">Classroom-Scoped Announcements</h2>
          <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
            Announcements are managed inside individual classrooms. Open a classroom from <span className="font-semibold text-indigo-300">My Classes</span> and use the <span className="font-semibold text-indigo-300">Stream</span> tab to create and manage announcements.
          </p>
        </div>

        <div className="pt-4">
          <button
            onClick={() => navigate('/teacher/classes')}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-indigo-600/30 transition-all transform hover:-translate-y-0.5"
          >
            <School className="h-4 w-4" />
            <span>Go to My Classes</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default TeacherAnnouncements;
