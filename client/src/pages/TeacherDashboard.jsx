import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  BookOpen,
  School,
  Users,
  FolderDown,
  HelpCircle,
  Plus,
  ArrowRight,
  TrendingUp,
  Activity,
  Sparkles,
  BarChart3,
  X,
  Megaphone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/common/StatCard';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [classrooms, setClassrooms] = useState([]);
  const [resources, setResources] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);

  // Create Class Form State
  const [classForm, setClassForm] = useState({
    title: '',
    subject: '',
    section: '',
    description: '',
  });
  const [submittingClass, setSubmittingClass] = useState(false);
  const [classError, setClassError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [classRes, recRes, quizRes, annRes, analyticsRes] = await Promise.all([
        API.get('/teacher/classes').catch(() => ({ data: [] })),
        API.get('/teacher/resources').catch(() => ({ data: [] })),
        API.get('/teacher/quizzes').catch(() => ({ data: [] })),
        API.get('/teacher/announcements').catch(() => ({ data: [] })),
        API.get('/teacher/analytics').catch(() => ({ data: null })),
      ]);

      setClassrooms(classRes.data || []);
      setResources(recRes.data || []);
      setQuizzes(quizRes.data || []);
      setAnnouncements(annRes.data || []);
      setAnalytics(analyticsRes.data || null);
    } catch (err) {
      console.error('Error loading teacher dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Create Classroom Handler
  const handleCreateClassSubmit = async (e) => {
    e.preventDefault();
    setClassError('');

    if (!classForm.title.trim() || !classForm.subject.trim() || !classForm.section.trim() || !classForm.description.trim()) {
      setClassError('All fields are required.');
      return;
    }

    try {
      setSubmittingClass(true);
      const res = await API.post('/classes', classForm);
      setClassrooms([res.data, ...classrooms]);
      setIsClassModalOpen(false);
      setClassForm({ title: '', subject: '', section: '', description: '' });
      fetchDashboardData();
    } catch (err) {
      console.error('Error creating class:', err);
      setClassError(err.response?.data?.message || 'Failed to create classroom');
    } finally {
      setSubmittingClass(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Building your Teacher Workspace & real database metrics..." />;
  }

  // 100% Real Database Metrics
  const totalClasses = classrooms.length;
  const totalStudents = classrooms.reduce((acc, c) => acc + (c.students?.length || 0), 0);
  const totalResources = resources.length;
  const totalQuizzes = quizzes.length;

  // Real Database Analytics for Recharts BarChart
  const chartData = analytics?.classAnalytics
    ? analytics.classAnalytics.map((c) => ({
        name: c.className.length > 14 ? c.className.substring(0, 14) + '...' : c.className,
        students: c.students,
        resources: c.resources,
        quizzes: c.quizzes,
        avgScorePct: c.avgScorePct,
      }))
    : [];

  // Recent Real Activity Logs
  const recentActivities = [
    ...announcements.map((a) => ({
      type: 'announcement',
      title: `Posted announcement: "${a.title}"`,
      time: a.createdAt,
      classTitle: a.classroomId?.title || 'Classroom',
    })),
    ...resources.map((r) => ({
      type: 'resource',
      title: `Uploaded resource: "${r.title}"`,
      time: r.createdAt,
      classTitle: r.classroomId?.title || 'Classroom',
    })),
    ...classrooms.map((c) => ({
      type: 'classroom',
      title: `Created classroom: "${c.title}"`,
      time: c.createdAt,
      classTitle: `Section ${c.section}`,
    })),
  ]
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 5);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      {/* Teacher Workspace Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-black uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" /> Teacher Workspace
            </div>
            <h1 className="text-3xl font-black text-white sm:text-4xl">
              Welcome back, {user?.name || 'Instructor'} 👋
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Manage your classrooms, monitor student progress analytics, publish MCQ assessments, and share study resources within your classes.
            </p>
          </div>

          {/* Quick Action Header Buttons (Class Context Aware) */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsClassModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/30 transition-all transform hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" /> Create Class
            </button>
            <button
              onClick={() => navigate('/teacher/quizzes/create')}
              className="inline-flex items-center gap-2 rounded-2xl bg-purple-600 hover:bg-purple-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-600/30 transition-all transform hover:-translate-y-0.5"
            >
              <HelpCircle className="h-4 w-4" /> Create Quiz
            </button>
            <button
              onClick={() => navigate('/teacher/analytics')}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 px-4 py-2.5 text-xs font-extrabold text-white transition-all transform hover:-translate-y-0.5"
            >
              <BarChart3 className="h-4 w-4 text-indigo-400" /> Analytics Portal
            </button>
          </div>
        </div>
      </section>

      {/* 4 Database-Driven Aggregate Read-Only Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Classes"
          value={`${totalClasses} ${totalClasses === 1 ? 'Class' : 'Classes'}`}
          subtitle="Your classrooms"
          icon={School}
          color="indigo"
        />
        <StatCard
          title="Total Students"
          value={`${totalStudents} Enrolled`}
          subtitle="Across classes"
          icon={Users}
          color="emerald"
        />
        <StatCard
          title="Total Resources"
          value={`${totalResources} Uploaded`}
          subtitle="Uploaded by you"
          icon={FolderDown}
          color="purple"
        />
        <StatCard
          title="Total Quizzes"
          value={`${totalQuizzes} Created`}
          subtitle="Created by you"
          icon={HelpCircle}
          color="amber"
        />
      </div>

      {/* Real Database Classroom Analytics Section */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-400" /> Classroom Analytics Overview
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Real-time database metrics showing student count, uploaded resources, quizzes, and quiz average % per class.
            </p>
          </div>

          <Link
            to="/teacher/analytics"
            className="inline-flex items-center gap-2 text-xs font-bold text-indigo-400 hover:text-indigo-300"
          >
            <span>View Full Analytics</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Recharts Bar Chart */}
        <div className="h-72 w-full pt-2">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC' }}
                />
                <Legend wrapperStyle={{ paddingTop: '10px' }} />
                <Bar dataKey="students" name="Enrolled Students" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="resources" name="Resources Shared" fill="#6366F1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="quizzes" name="Quizzes Created" fill="#A855F7" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avgScorePct" name="Avg Score (%)" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-500">
              No classroom analytics available. Create a classroom to begin tracking.
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: My Classrooms on Left, Recent Activity on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Teacher Classrooms Grid */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <School className="h-6 w-6 text-indigo-400" /> My Classrooms ({classrooms.length})
              </h2>
              <p className="text-xs text-slate-400">Manage content, resources, and quizzes inside each classroom</p>
            </div>

            <button
              onClick={() => setIsClassModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300"
            >
              <Plus className="h-4 w-4" /> Create Class
            </button>
          </div>

          {classrooms.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {classrooms.map((cls) => {
                const clsResourceCount = resources.filter(
                  (r) => String(r.classroomId?._id || r.classroomId) === String(cls._id)
                ).length;

                const clsQuizCount = quizzes.filter(
                  (q) => String(q.classroomId?._id || q.classroomId) === String(cls._id)
                ).length;

                return (
                  <div
                    key={cls._id}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/90 p-6 transition-all duration-200 hover:-translate-y-1 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-500/10 space-y-5"
                  >
                    {/* Badges */}
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-extrabold text-indigo-300 uppercase">
                        <BookOpen className="h-3 w-3" />
                        {cls.subject}
                      </span>
                      <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300">
                        Sec {cls.section}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-1.5">
                      <h3 className="text-xl font-extrabold text-white transition-colors group-hover:text-indigo-300">
                        {cls.title}
                      </h3>
                      <p className="line-clamp-2 text-xs text-slate-400 leading-relaxed">{cls.description}</p>
                    </div>

                    {/* Metrics Bar */}
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-center">
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase">Students</p>
                        <p className="text-sm font-extrabold text-emerald-400">{cls.students?.length || 0}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase">Resources</p>
                        <p className="text-sm font-extrabold text-indigo-400">{clsResourceCount}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase">Quizzes</p>
                        <p className="text-sm font-extrabold text-purple-400">{clsQuizCount}</p>
                      </div>
                    </div>

                    {/* Open Class Action */}
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                      <span className="text-xs text-slate-500 font-mono">Code: {cls.classCode}</span>

                      <button
                        onClick={() => navigate(`/teacher/classes/${cls._id}`)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white transition-all shadow-sm"
                      >
                        Open Class <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
              <School className="mx-auto h-12 w-12 text-slate-600" />
              <h3 className="mt-4 text-lg font-bold text-white">No Classes Created Yet</h3>
              <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">
                Create your first classroom to begin enrolling students, publishing quizzes, and sharing study materials.
              </p>
              <button
                onClick={() => setIsClassModalOpen(true)}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/20"
              >
                <Plus className="h-4 w-4" /> Create Class
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Recent Activity Feed */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl border border-slate-800 bg-slate-900 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="font-bold text-white flex items-center gap-2">
                <Activity className="h-5 w-5 text-indigo-400" /> Recent Activity
              </h3>
              <span className="text-xs text-slate-400 font-semibold">{recentActivities.length} Logs</span>
            </div>

            {recentActivities.length > 0 ? (
              <div className="space-y-4">
                {recentActivities.map((act, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-extrabold uppercase">
                        {act.type}
                      </span>
                      <span className="text-slate-500">
                        {new Date(act.time).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-slate-200 leading-snug">{act.title}</p>
                    <p className="text-[11px] text-slate-400 truncate">{act.classTitle}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                No recent activity yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Create Class Modal */}
      {isClassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-indigo-500/30 bg-slate-900 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Plus className="h-5 w-5 text-indigo-400" /> Create New Classroom
              </h3>
              <button
                onClick={() => setIsClassModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {classError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-400">
                {classError}
              </div>
            )}

            <form onSubmit={handleCreateClassSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Class Name / Title <span className="text-indigo-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Web Development"
                  value={classForm.title}
                  onChange={(e) => setClassForm({ ...classForm, title: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                    Subject <span className="text-indigo-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MERN Stack"
                    value={classForm.subject}
                    onChange={(e) => setClassForm({ ...classForm, subject: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                    Section <span className="text-indigo-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A"
                    value={classForm.section}
                    onChange={(e) => setClassForm({ ...classForm, section: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Description <span className="text-indigo-400">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Course covering MongoDB, Express, React, Node."
                  value={classForm.description}
                  onChange={(e) => setClassForm({ ...classForm, description: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingClass}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                >
                  {submittingClass ? 'Creating Class...' : 'Create Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
