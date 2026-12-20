import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  BarChart3,
  Users,
  School,
  HelpCircle,
  FolderDown,
  TrendingUp,
  Award,
  CheckCircle2,
  AlertTriangle,
  Download,
  Filter,
  Search,
  ArrowRight,
  Sparkles,
  Trophy,
  Clock,
  Mail,
  Flame,
  Target,
  BookOpen,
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
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/common/StatCard';

const SCORE_COLORS = ['#EF4444', '#F59E0B', '#3B82F6', '#10B981'];

const TeacherAnalytics = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Active Tab: 'overview' | 'quizzes' | 'students' | 'classes'
  const [activeTab, setActiveTab] = useState('overview');

  // Filter by Classroom
  const [selectedClassId, setSelectedClassId] = useState('all');

  // Quizzes tab search and difficulty filter
  const [quizSearch, setQuizSearch] = useState('');
  const [quizDifficultyFilter, setQuizDifficultyFilter] = useState('all');

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/teacher/analytics');
      setAnalytics(data || null);
    } catch (err) {
      console.error('Error loading teacher analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportSummaryCSV = () => {
    if (!analytics) return;
    const headers = ['Classroom', 'Section', 'Subject', 'Enrolled Students', 'Quizzes Count', 'Resources Count', 'Total Submissions', 'Average Score %', 'Pass Rate %'];
    const rows = (analytics.classAnalytics || []).map((c) => [
      `"${(c.className || '').replace(/"/g, '""')}"`,
      `"${c.section || ''}"`,
      `"${c.subject || ''}"`,
      c.students || 0,
      c.quizzes || 0,
      c.resources || 0,
      c.submissionsCount || 0,
      `${c.avgScorePct || 0}%`,
      `${c.passRate || 0}%`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Teacher_Analytics_Executive_Summary.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return <LoadingSpinner text="Aggregating classroom metrics & real-time learning analytics..." />;
  }

  const summary = analytics?.summary || {
    totalClasses: 0,
    totalStudents: 0,
    totalResources: 0,
    totalQuizzes: 0,
    totalSubmissions: 0,
    overallAverageScore: 0,
    overallPassRate: 0,
  };

  const allClassData = analytics?.classAnalytics || [];
  const scoreDistData = analytics?.scoreDistribution || [];
  const quizOverview = analytics?.quizOverview || [];
  const topStudents = analytics?.topStudents || [];
  const atRiskStudents = analytics?.atRiskStudents || [];
  const difficultyBreakdown = analytics?.difficultyBreakdown || [];
  const recentSubmissions = analytics?.recentSubmissions || [];

  // Filtered class data if specific classroom selected
  const classData = selectedClassId === 'all'
    ? allClassData
    : allClassData.filter((c) => String(c.classId) === String(selectedClassId));

  // Filtered quizzes list
  const filteredQuizzes = quizOverview.filter((q) => {
    const matchesSearch =
      !quizSearch ||
      q.title.toLowerCase().includes(quizSearch.toLowerCase()) ||
      q.className.toLowerCase().includes(quizSearch.toLowerCase());

    const matchesClass =
      selectedClassId === 'all' ||
      String(q.classroomId) === String(selectedClassId);

    const matchesDifficulty =
      quizDifficultyFilter === 'all' ||
      (q.difficulty || '').toLowerCase() === quizDifficultyFilter.toLowerCase();

    return matchesSearch && matchesClass && matchesDifficulty;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16 max-w-7xl mx-auto">
      {/* Top Header & Executive Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-black uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Learning Analytics Intelligence
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center space-x-3">
            <BarChart3 className="w-8 h-8 text-indigo-400" />
            <span>Classroom & Learning Analytics</span>
          </h1>
          <p className="text-slate-400 text-xs md:text-sm mt-1">
            Real-time insights on classroom enrollment, quiz score distributions, topic mastery, and student interventions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Class Filter Dropdown */}
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Classrooms ({allClassData.length})</option>
            {allClassData.map((cls) => (
              <option key={cls.classId} value={cls.classId}>
                {cls.className} (Sec {cls.section})
              </option>
            ))}
          </select>

          <button
            onClick={handleExportSummaryCSV}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-bold text-slate-200 transition-colors shadow-sm"
          >
            <Download className="h-4 w-4 text-indigo-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 5 Core Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Classes"
          value={`${summary.totalClasses} Active`}
          subtitle="Managed classrooms"
          icon={School}
          color="indigo"
        />
        <StatCard
          title="Total Students"
          value={`${summary.totalStudents} Enrolled`}
          subtitle="Across all classes"
          icon={Users}
          color="emerald"
        />
        <StatCard
          title="Total Quizzes"
          value={`${summary.totalQuizzes} Published`}
          subtitle={`${summary.totalSubmissions} submissions`}
          icon={HelpCircle}
          color="purple"
        />
        <StatCard
          title="Average Score"
          value={`${summary.overallAverageScore || 0}%`}
          subtitle={`${summary.overallPassRate || 0}% overall pass rate`}
          icon={TrendingUp}
          color="amber"
        />
        <StatCard
          title="Study Resources"
          value={`${summary.totalResources} Uploads`}
          subtitle="Learning materials"
          icon={FolderDown}
          color="cyan"
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Overview & Trends</span>
        </button>

        <button
          onClick={() => setActiveTab('quizzes')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all ${
            activeTab === 'quizzes'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>Quiz Performance & Analysis ({quizOverview.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('students')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all ${
            activeTab === 'students'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Student Insights & Support</span>
          {atRiskStudents.length > 0 && (
            <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white">
              {atRiskStudents.length} At Risk
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('classes')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all ${
            activeTab === 'classes'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <School className="w-4 h-4" />
          <span>Classroom Breakdown</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & TRENDS */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {classData.length > 0 ? (
            <>
              {/* Classroom Metrics Comparison Bar Chart */}
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-indigo-400" /> Per-Classroom Metrics Breakdown
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Comparison of students, shared resources, quizzes, and quiz average % per classroom.
                    </p>
                  </div>
                </div>

                <div className="h-80 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={classData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="className" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                      <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC' }}
                      />
                      <Legend wrapperStyle={{ paddingTop: '10px' }} />
                      <Bar dataKey="students" name="Students" fill="#10B981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="resources" name="Resources" fill="#6366F1" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="quizzes" name="Quizzes" fill="#A855F7" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="avgScorePct" name="Avg Score (%)" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Grid: Score Distribution & Difficulty Calibration */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Score Distribution Donut Chart */}
                <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-4 shadow-xl">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
                    <Award className="h-5 w-5 text-amber-400" /> Quiz Performance Distribution
                  </h3>

                  <div className="h-64 w-full flex items-center justify-center">
                    {summary.totalSubmissions > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={scoreDistData}
                            cx="50%"
                            cy="50%"
                            innerRadius={65}
                            outerRadius={95}
                            paddingAngle={4}
                            dataKey="count"
                            nameKey="range"
                          >
                            {scoreDistData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={SCORE_COLORS[index % SCORE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px' }}
                          />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-xs text-slate-500 text-center">
                        Quiz score distribution will populate once students submit quizzes.
                      </div>
                    )}
                  </div>
                </div>

                {/* Difficulty Performance Calibration */}
                <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-4 shadow-xl flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
                      <Target className="h-5 w-5 text-purple-400" /> Difficulty Calibration & Mastery
                    </h3>
                    <p className="text-xs text-slate-400 mt-2">
                      Analyze whether your assessments match expected student proficiency levels.
                    </p>

                    <div className="grid gap-3 mt-4">
                      {difficultyBreakdown.map((d, i) => {
                        const colors = {
                          Easy: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
                          Medium: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
                          Hard: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
                        };

                        return (
                          <div
                            key={i}
                            className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <span className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase border ${colors[d.difficulty]}`}>
                                {d.difficulty}
                              </span>
                              <div>
                                <p className="text-xs font-bold text-white">{d.quizzesCount} Quizzes Created</p>
                                <p className="text-[11px] text-slate-400">Class average performance</p>
                              </div>
                            </div>

                            <div className="text-right">
                              <span className="text-xl font-black text-white font-mono">{d.avgScore}%</span>
                              <p className="text-[10px] text-slate-400 font-bold uppercase">Avg Score</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Submissions Live Feed */}
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Clock className="h-5 w-5 text-indigo-400" /> Recent Quiz Activity Feed
                    </h3>
                    <p className="text-xs text-slate-400">Latest student quiz submissions across your classrooms</p>
                  </div>
                </div>

                {recentSubmissions.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="border-b border-slate-800 bg-slate-950/60 uppercase font-extrabold text-slate-400">
                        <tr>
                          <th className="py-2.5 px-3">Student</th>
                          <th className="py-2.5 px-3">Quiz</th>
                          <th className="py-2.5 px-3">Score</th>
                          <th className="py-2.5 px-3">Percentage</th>
                          <th className="py-2.5 px-3">Submitted</th>
                          <th className="py-2.5 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {recentSubmissions.map((sub, i) => (
                          <tr key={sub._id || i} className="hover:bg-slate-800/40">
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2">
                                <img
                                  src={sub.studentAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${sub.studentName}`}
                                  alt=""
                                  className="w-6 h-6 rounded-full border border-slate-700"
                                />
                                <span className="font-bold text-white">{sub.studentName}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-slate-300 font-medium">{sub.quizTitle}</td>
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-200">
                              {sub.score} / {sub.totalMarks}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-indigo-400">{sub.percentage}%</td>
                            <td className="py-2.5 px-3 text-slate-400">
                              {new Date(sub.submittedAt).toLocaleDateString()}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                  sub.status === 'Passed'
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                }`}
                              >
                                {sub.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-slate-500">
                    No recent submissions recorded yet.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center space-y-3">
              <BarChart3 className="mx-auto h-12 w-12 text-slate-600" />
              <h3 className="text-lg font-bold text-white">No analytics data available yet.</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Analytics will populate automatically once you create classrooms and students complete quizzes.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUIZ PERFORMANCE & ANALYSIS */}
      {activeTab === 'quizzes' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={quizSearch}
                onChange={(e) => setQuizSearch(e.target.value)}
                placeholder="Search quiz title or class..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <select
                value={quizDifficultyFilter}
                onChange={(e) => setQuizDifficultyFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-semibold text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>

              <button
                onClick={() => navigate('/teacher/quizzes/create')}
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white transition-all shrink-0"
              >
                + Create Quiz
              </button>
            </div>
          </div>

          {/* Quizzes Table */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900 overflow-hidden shadow-xl">
            {filteredQuizzes.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="border-b border-slate-800 bg-slate-950/60 uppercase font-extrabold text-slate-400">
                    <tr>
                      <th className="py-3 px-4">Quiz Title</th>
                      <th className="py-3 px-4">Classroom</th>
                      <th className="py-3 px-4">Difficulty</th>
                      <th className="py-3 px-4">Questions</th>
                      <th className="py-3 px-4">Submissions</th>
                      <th className="py-3 px-4">Avg Score</th>
                      <th className="py-3 px-4">Pass Rate</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredQuizzes.map((q) => (
                      <tr key={q._id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-white text-sm">
                          {q.title}
                        </td>
                        <td className="py-3.5 px-4 text-slate-300">
                          {q.className}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded text-[10px] font-black uppercase bg-slate-800 text-slate-300 border border-slate-700">
                            {q.difficulty}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-purple-400">
                          {q.totalQuestions}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                          {q.submissionsCount}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                          {q.avgScorePct}%
                        </td>
                        <td className="py-3.5 px-4 font-bold text-teal-400">
                          {q.passRate}%
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            to={`/teacher/quizzes/${q._id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 text-xs font-bold transition-all shadow-sm"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                            <span>Analyze Quiz</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs">
                No quizzes match your search filter.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: STUDENT INSIGHTS & AT-RISK SUPPORT */}
      {activeTab === 'students' && (
        <div className="space-y-8">
          {/* At-Risk Students Intervention Alert */}
          <div className="rounded-3xl border border-rose-500/30 bg-gradient-to-r from-rose-950/30 via-slate-900 to-slate-900 p-6 md:p-8 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>Students Needing Academic Attention</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-black">
                    {atRiskStudents.length} Students
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Identified based on quiz averages below 50% or multiple failed assessments across classrooms.
                </p>
              </div>
            </div>

            {atRiskStudents.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-2">
                {atRiskStudents.map((st) => (
                  <div
                    key={st.studentId}
                    className="p-4 rounded-2xl border border-rose-500/20 bg-slate-950/80 space-y-3 shadow-md hover:border-rose-500/40 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={st.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${st.name}`}
                        alt=""
                        className="w-10 h-10 rounded-full border border-rose-500/40"
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-xs truncate">{st.name}</h4>
                        <p className="text-[11px] text-slate-400 truncate">{st.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                      <span className="text-slate-400">Quiz Average:</span>
                      <span className="font-mono font-bold text-rose-400">{st.averageScore}%</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Failed Assessments:</span>
                      <span className="font-bold text-rose-300">{st.failedCount} failed</span>
                    </div>

                    <a
                      href={`mailto:${st.email}?subject=Study Support & Quiz Follow-up`}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-xs font-bold transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5" /> Contact Student
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>All students are currently passing with quiz averages above 50%!</span>
              </div>
            )}
          </div>

          {/* Top Academic Achievers Leaderboard */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-400" /> Top Academic Performers Leaderboard
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  High-scoring students ranked by overall MCQ quiz performance.
                </p>
              </div>
            </div>

            {topStudents.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {topStudents.map((st, idx) => {
                  const rankColors = [
                    'border-amber-500/40 bg-amber-950/10 text-amber-300',
                    'border-slate-400/40 bg-slate-800/40 text-slate-200',
                    'border-amber-700/40 bg-amber-950/20 text-amber-600',
                  ];

                  return (
                    <div
                      key={st.studentId}
                      className={`p-5 rounded-2xl border bg-slate-950/80 space-y-3 relative overflow-hidden ${
                        rankColors[idx] || 'border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="w-7 h-7 rounded-xl bg-slate-900 border border-slate-700 text-xs font-black flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-mono font-bold text-emerald-400">
                          {st.averageScore}% Avg
                        </span>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <img
                          src={st.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${st.name}`}
                          alt=""
                          className="w-10 h-10 rounded-full border border-slate-700"
                        />
                        <div className="min-w-0">
                          <h4 className="font-bold text-white text-xs truncate">{st.name}</h4>
                          <p className="text-[10px] text-slate-400 truncate">{st.classrooms}</p>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-800/80">
                        <span>Quizzes Completed:</span>
                        <span className="font-bold text-white">{st.attempts} tests</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                No student leaderboard data available yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CLASSROOM BREAKDOWN */}
      {activeTab === 'classes' && (
        <div className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {allClassData.map((cls) => (
              <div
                key={cls.classId}
                className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all space-y-4 flex flex-col justify-between shadow-xl"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-extrabold text-xs uppercase">
                      Section {cls.section}
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      {cls.passRate}% Pass Rate
                    </span>
                  </div>

                  <h3 className="font-extrabold text-white text-lg">{cls.className}</h3>
                  <p className="text-xs text-slate-400">{cls.subject}</p>
                </div>

                {/* Metrics Badges */}
                <div className="grid grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-950/70 border border-slate-800 text-center">
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase">Students</p>
                    <p className="text-xs font-extrabold text-emerald-400">{cls.students}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase">Quizzes</p>
                    <p className="text-xs font-extrabold text-purple-400">{cls.quizzes}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase">Submissions</p>
                    <p className="text-xs font-extrabold text-amber-400">{cls.submissionsCount}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase">Avg Score</p>
                    <p className="text-xs font-extrabold text-indigo-400">{cls.avgScorePct}%</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <Link
                    to={`/teacher/classes/${cls.classId}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300"
                  >
                    <span>Open Classroom</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    onClick={() => {
                      setSelectedClassId(cls.classId);
                      setActiveTab('quizzes');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-bold transition-colors"
                  >
                    View Quizzes
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherAnalytics;
