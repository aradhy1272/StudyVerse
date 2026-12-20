import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  HelpCircle,
  Plus,
  Search,
  School,
  Clock,
  Award,
  BarChart3,
  Trash2,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TeacherQuizzes = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchQuizzesData();
  }, []);

  const fetchQuizzesData = async () => {
    try {
      setLoading(true);
      const [quizRes, classRes] = await Promise.all([
        API.get('/teacher/quizzes').catch(() => ({ data: [] })),
        API.get('/teacher/classes').catch(() => ({ data: [] })),
      ]);

      setQuizzes(quizRes.data || []);
      setClassrooms(classRes.data || []);
    } catch (err) {
      console.error('Error loading teacher quizzes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuiz = async (quizId, quizTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${quizTitle}"?`)) return;

    try {
      setDeletingId(quizId);
      await API.delete(`/quizzes/${quizId}`);
      fetchQuizzesData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete quiz');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredQuizzes = quizzes.filter((q) => {
    const matchesSearch =
      q.title.toLowerCase().includes(search.toLowerCase()) ||
      (q.description && q.description.toLowerCase().includes(search.toLowerCase()));

    const matchesClass = !classFilter || String(q.classroomId?._id || q.classroomId) === String(classFilter);

    return matchesSearch && matchesClass;
  });

  if (loading) {
    return <LoadingSpinner text="Loading published MCQ quizzes..." />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <HelpCircle className="w-8 h-8 text-purple-400" />
            <span>Quizzes & Assessments</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Create, publish, and review student performance analytics for MCQ quizzes.
          </p>
        </div>

        <button
          onClick={() => navigate('/teacher/quizzes/create')}
          className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Quiz</span>
        </button>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quizzes by title..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 text-sm"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none focus:border-purple-500 w-full md:w-auto"
          >
            <option value="">All Classrooms</option>
            {classrooms.map((cls) => (
              <option key={cls._id} value={cls._id}>
                {cls.title} (Sec {cls.section})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quizzes List Grid */}
      {filteredQuizzes.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredQuizzes.map((qz) => {
            const totalQuestions = qz.questions?.length || 0;
            const isDeleting = deletingId === qz._id;

            return (
              <div
                key={qz._id}
                className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 font-extrabold text-xs uppercase">
                      {qz.difficulty || 'Medium'} Difficulty
                    </span>
                    <span className="inline-flex items-center text-xs font-semibold text-emerald-400 gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Published
                    </span>
                  </div>

                  <h3 className="font-extrabold text-white text-lg">{qz.title}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{qz.description}</p>

                  <div className="flex items-center space-x-2 text-xs text-slate-400">
                    <School className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{qz.classroomId?.title || 'General Classroom'}</span>
                  </div>
                </div>

                {/* Meta Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-950/70 border border-slate-800 text-center">
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Questions</p>
                    <p className="text-xs font-extrabold text-purple-400">{totalQuestions}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Duration</p>
                    <p className="text-xs font-extrabold text-amber-400">{qz.durationMinutes} mins</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Attempts</p>
                    <p className="text-xs font-extrabold text-indigo-400">{qz.maxAttempts || 1}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Submissions</p>
                    <p className="text-xs font-extrabold text-emerald-400">{qz.submissionCount || 0}</p>
                  </div>
                </div>

                {/* Footer Action */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <button
                    onClick={() => handleDeleteQuiz(qz._id, qz.title)}
                    disabled={isDeleting}
                    className="p-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold transition-colors disabled:opacity-50"
                    title="Delete Quiz"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <Link
                    to={`/teacher/quizzes/${qz._id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-purple-600/30 transition-all"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Results & Analytics</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center space-y-4">
          <HelpCircle className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="text-lg font-bold text-white">No quizzes created yet.</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Create MCQ quizzes to assess student progress and generate visual score analytics.
          </p>
          <button
            onClick={() => navigate('/teacher/quizzes/create')}
            className="inline-flex items-center gap-2 rounded-2xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-500 shadow-lg shadow-purple-600/30"
          >
            <Plus className="h-4 w-4" /> Create First Quiz
          </button>
        </div>
      )}
    </div>
  );
};

export default TeacherQuizzes;
