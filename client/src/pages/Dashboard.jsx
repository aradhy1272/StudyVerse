import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Zap,
  Trophy,
  BookOpen,
  FolderDown,
  HelpCircle,
  ArrowRight,
  Sparkles,
  School,
  Plus,
  X,
  Users,
  Megaphone,
  Clock,
  TrendingUp,
  FileText,
  LogOut,
  BarChart3,
  ShieldAlert,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/common/StatCard';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [myClassrooms, setMyClassrooms] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [availableQuizzes, setAvailableQuizzes] = useState([]);
  const [recentResources, setRecentResources] = useState([]);
  const [quizResults, setQuizResults] = useState([]);

  // Join Class Modal state
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [joinSuccess, setJoinSuccess] = useState('');

  useEffect(() => {
    fetchStudentDashboardData();
  }, []);

  const fetchStudentDashboardData = async () => {
    try {
      setLoading(true);

      // 1. Fetch strictly enrolled classrooms
      const classRes = await API.get('/classes').catch(() => ({ data: [] }));
      const enrolledClasses = Array.isArray(classRes.data) ? classRes.data : [];
      setMyClassrooms(enrolledClasses);

      const classIds = enrolledClasses.map((c) => c._id);

      // 2. Fetch announcements strictly from enrolled classrooms
      const annRes = await API.get('/announcements').catch(() => ({ data: [] }));
      const enrolledAnnouncements = (annRes.data || []).filter((a) => {
        const cId = (a.classroomId?._id || a.classroomId)?.toString();
        return classIds.includes(cId);
      });
      setAnnouncements(enrolledAnnouncements);

      // 3. Fetch user's own quiz results
      const resultRes = await API.get('/student/quiz-results').catch(() => ({ data: [] }));
      const userResults = Array.isArray(resultRes.data) ? resultRes.data : [];
      setQuizResults(userResults);

      // 4. Fetch quizzes from enrolled classrooms only
      if (classIds.length > 0) {
        const quizPromises = classIds.map((cId) =>
          API.get(`/classes/${cId}/quizzes`).catch(() => ({ data: [] }))
        );
        const resourcePromises = classIds.map((cId) =>
          API.get(`/classes/${cId}/resources`).catch(() => ({ data: [] }))
        );

        const quizResponses = await Promise.all(quizPromises);
        const resourceResponses = await Promise.all(resourcePromises);

        const allClassQuizzes = quizResponses.flatMap((r) => r.data || []);
        const allClassResources = resourceResponses.flatMap((r) => r.data || []);

        setAvailableQuizzes(allClassQuizzes.slice(0, 4));
        setRecentResources(allClassResources.slice(0, 4));
      } else {
        setAvailableQuizzes([]);
        setRecentResources([]);
      }
    } catch (err) {
      console.error('Error fetching student dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinClassSubmit = async (e) => {
    e.preventDefault();
    setJoinError('');
    setJoinSuccess('');

    if (!joinCode.trim()) {
      setJoinError('Please enter a class code');
      return;
    }

    try {
      setJoining(true);
      const res = await API.post('/classes/join', { classCode: joinCode.trim() });
      setJoinSuccess(res.data.message || 'Successfully joined classroom!');
      setJoinCode('');

      await fetchStudentDashboardData();

      setTimeout(() => {
        setIsJoinModalOpen(false);
        setJoinSuccess('');
      }, 1200);
    } catch (err) {
      console.error('Error joining class:', err);
      setJoinError(err.response?.data?.message || 'Failed to join classroom. Check code and try again.');
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveClass = async (e, classId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to leave this classroom?')) return;

    try {
      await API.delete(`/classes/${classId}/leave`);
      fetchStudentDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to leave classroom');
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading your classroom dashboard..." />;
  }

  // Calculate Average Score based ONLY on current student's quiz attempts
  const totalScoresPct = quizResults.map((r) => r.percentage || 0);
  const averageScore =
    totalScoresPct.length > 0
      ? Math.round(totalScoresPct.reduce((a, b) => a + b, 0) / totalScoresPct.length)
      : 0;

  // Prepare Performance Chart Data
  const performanceChartData = [...quizResults]
    .reverse()
    .slice(-6)
    .map((r, i) => ({
      name: r.quiz?.title ? r.quiz.title.substring(0, 10) + '...' : `Quiz ${i + 1}`,
      percentage: r.percentage,
      score: r.score,
    }));

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 p-8 border border-indigo-500/20 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Student Learning Workspace</span>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">
              Welcome back, {user?.name || 'Student'} 👋
            </h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Access announcements, resources, and quizzes strictly for your enrolled classrooms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsJoinModalOpen(true)}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm transition-all shadow-lg shadow-emerald-600/30 shrink-0 flex items-center space-x-2 transform hover:-translate-y-0.5"
            >
              <Plus className="w-4 h-4" />
              <span>+ Join New Class</span>
            </button>
            <Link
              to="/student/classes"
              className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm transition-all shadow-lg shadow-purple-600/30 shrink-0 flex items-center space-x-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>My Classes ({myClassrooms.length})</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Classes Joined"
          value={`${myClassrooms.length} ${myClassrooms.length === 1 ? 'Class' : 'Classes'}`}
          subtitle="Enrolled active classrooms"
          icon={School}
          color="emerald"
        />
        <StatCard
          title="Average Score"
          value={`${averageScore}%`}
          subtitle="Your personal quiz average"
          icon={TrendingUp}
          color="purple"
        />
        <StatCard
          title="Total Experience"
          value={`${user?.totalXP || 0} XP`}
          subtitle="Earned learning rewards"
          icon={Trophy}
          color="indigo"
        />
        <StatCard
          title="Active Daily Streak"
          value={`${user?.streak || 1} Days`}
          subtitle="Continuous study streak"
          icon={Zap}
          color="amber"
        />
      </div>

      {/* Main Grid: My Classes & Performance on Left, Announcements & Resources on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: My Classes, Available Quizzes, Performance Chart */}
        <div className="lg:col-span-2 space-y-8">
          {/* 1. MY CLASSES */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
                <School className="w-5 h-5 text-emerald-400" />
                <span>My Joined Classes ({myClassrooms.length})</span>
              </h2>
              <button
                onClick={() => setIsJoinModalOpen(true)}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Join New Class</span>
              </button>
            </div>

            {myClassrooms.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {myClassrooms.map((cls) => (
                  <div
                    key={cls._id}
                    onClick={() => navigate(`/student/classes/${cls._id}`)}
                    className="group relative cursor-pointer overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/90 p-6 transition-all duration-200 hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-500/10 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-extrabold text-xs uppercase">
                          {cls.subject}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-bold">
                          Code: {cls.classCode}
                        </span>
                      </div>

                      <h3 className="mt-3 text-xl font-extrabold text-white group-hover:text-emerald-300 transition-colors">
                        {cls.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {cls.description || 'Enrolled classroom workspace.'}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center text-xs font-bold text-indigo-300">
                          {cls.teacherId?.name ? cls.teacherId.name.charAt(0).toUpperCase() : 'T'}
                        </div>
                        <span className="text-xs font-semibold text-slate-300 truncate max-w-[120px]">
                          {cls.teacherId?.name || 'Instructor'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => handleLeaveClass(e, cls._id)}
                          title="Leave classroom"
                          className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold text-emerald-400 group-hover:translate-x-1 transition-transform flex items-center">
                          Enter Class →
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 text-center space-y-3">
                <School className="w-10 h-10 text-slate-600 mx-auto" />
                <h3 className="text-base font-bold text-slate-200">No classes joined yet</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Join a class using the class code provided by your teacher to access resources and quizzes.
                </p>
                <button
                  onClick={() => setIsJoinModalOpen(true)}
                  className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Join New Class</span>
                </button>
              </div>
            )}
          </div>

          {/* 2. AVAILABLE CLASS QUIZZES */}
          {myClassrooms.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
                  <HelpCircle className="w-5 h-5 text-purple-400" />
                  <span>Classroom Quizzes</span>
                </h2>
              </div>

              {availableQuizzes.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {availableQuizzes.map((qz) => (
                    <div
                      key={qz._id}
                      className="p-5 rounded-3xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 transition-all space-y-4 flex flex-col justify-between shadow-md"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-0.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 font-extrabold text-[10px] uppercase">
                            Quiz
                          </span>
                          <span className="text-xs text-slate-400 font-mono flex items-center">
                            <Clock className="w-3.5 h-3.5 mr-1 text-slate-500" /> {qz.durationMinutes || 10} Mins
                          </span>
                        </div>

                        <h4 className="font-extrabold text-white text-base leading-snug">{qz.title}</h4>
                        <p className="text-xs text-slate-400 line-clamp-2">{qz.description}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-400">
                          {qz.questions?.length || 0} Questions
                        </span>
                        <Link
                          to={`/student/classes/${qz.classroomId}/quizzes/${qz._id}/attempt`}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all"
                        >
                          <span>Attempt Quiz</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 text-center text-xs text-slate-400">
                  No active quizzes published in your joined classrooms yet.
                </div>
              )}
            </div>
          )}

          {/* 3. PERFORMANCE CHART */}
          <div className="p-6 md:p-8 rounded-3xl border border-slate-800 bg-slate-900 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5 text-purple-400" />
                  <span>My Quiz Performance Trend</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Calculated solely from your personal quiz submissions.
                </p>
              </div>

              <div className="px-4 py-2 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-300 font-extrabold text-sm self-start sm:self-auto">
                Average Score: {averageScore}%
              </div>
            </div>

            {/* Recharts Area Chart */}
            {performanceChartData.length > 0 ? (
              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={performanceChartData}>
                    <defs>
                      <linearGradient id="scoreColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="percentage"
                      name="Score (%)"
                      stroke="#8B5CF6"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#scoreColor)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500">
                No quiz attempts yet. Complete classroom quizzes to track your performance trend.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Recent Classroom Announcements & Resources */}
        <div className="space-y-8">
          {/* RECENT ANNOUNCEMENTS FROM JOINED CLASSES */}
          <div className="p-6 rounded-3xl border border-slate-800 bg-slate-900 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="font-bold text-white flex items-center space-x-2">
                <Megaphone className="w-5 h-5 text-indigo-400" />
                <span>Enrolled Announcements</span>
              </h3>
              <span className="text-xs text-slate-400 font-semibold">{announcements.length} Feed</span>
            </div>

            {announcements.length > 0 ? (
              <div className="space-y-4">
                {announcements.slice(0, 4).map((ann) => (
                  <div
                    key={ann._id}
                    className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-bold text-[10px]">
                        {ann.classroomId?.title || 'Classroom'}
                      </span>
                      <span className="text-slate-500">
                        {new Date(ann.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-100 text-sm leading-snug">{ann.title}</h4>
                    <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">{ann.content}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                No announcements posted in your joined classrooms yet.
              </div>
            )}
          </div>

          {/* RECENT RESOURCES FROM JOINED CLASSES */}
          <div className="p-6 rounded-3xl border border-slate-800 bg-slate-900 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="font-bold text-white flex items-center space-x-2">
                <FolderDown className="w-5 h-5 text-indigo-400" />
                <span>Classroom Resources</span>
              </h3>
            </div>

            {recentResources.length > 0 ? (
              <div className="space-y-3">
                {recentResources.map((res) => (
                  <div
                    key={res._id}
                    onClick={() => navigate(`/student/classes/${res.classroomId}`)}
                    className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-indigo-500/40 transition-all flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0 font-bold text-xs uppercase">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-200 group-hover:text-indigo-300 truncate text-xs">
                          {res.title}
                        </h4>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {res.fileName || res.fileType?.toUpperCase()}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-bold text-indigo-400 shrink-0 ml-2">
                      View →
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                No course resources uploaded in your joined classrooms yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Join Classroom Modal */}
      {isJoinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-emerald-500/30 bg-slate-900 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <School className="w-5 h-5 text-emerald-400" />
                <span>Join Classroom</span>
              </h3>
              <button
                onClick={() => setIsJoinModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {joinError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
                {joinError}
              </div>
            )}

            {joinSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                {joinSuccess}
              </div>
            )}

            <form onSubmit={handleJoinClassSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Classroom Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MERN8K2"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center text-lg font-mono font-bold tracking-widest text-emerald-300 placeholder-slate-600 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 uppercase"
                />
                <p className="mt-2 text-xs text-slate-400 text-center">
                  Enter the 6-character code provided by your teacher.
                </p>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsJoinModalOpen(false)}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joining}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 shadow-lg shadow-emerald-600/30 disabled:opacity-50"
                >
                  {joining ? 'Joining...' : 'Join Classroom'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
