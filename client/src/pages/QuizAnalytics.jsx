import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Users,
  Trophy,
  TrendingUp,
  Clock,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  PieChart as PieIcon,
  Award,
  BookOpen,
  Download,
  Printer,
  Sparkles,
  HelpCircle,
  AlertTriangle,
  Lightbulb,
  FileText,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Target,
  Percent,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';

const SCORE_COLORS = ['#EF4444', '#F59E0B', '#3B82F6', '#10B981'];
const PIE_COLORS = ['#10B981', '#EF4444'];

const QuizAnalytics = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const classroomId = location.state?.classroomId || '';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Active Tab: 'itemAnalysis' | 'charts' | 'roster'
  const [activeTab, setActiveTab] = useState('itemAnalysis');

  // Filter & Search for Student Roster
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('score-desc');

  // Selected Student for Modal Review
  const [selectedStudentResult, setSelectedStudentResult] = useState(null);

  // Question filter for item analysis
  const [questionSearch, setQuestionSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');

  useEffect(() => {
    fetchQuizAnalytics();
  }, [id]);

  const fetchQuizAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const url = classroomId
        ? `/quizzes/${id}/teacher-results?classroomId=${classroomId}`
        : `/quizzes/${id}/teacher-results`;

      const res = await API.get(url);
      setData(res.data);
    } catch (err) {
      console.error('Error loading quiz analytics:', err);
      setError(err.response?.data?.message || 'Failed to load teacher quiz analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!data?.studentResults || data.studentResults.length === 0) return;
    const headers = ['Student Name', 'Student Email', 'Score', 'Total Marks', 'Percentage', 'Duration', 'Submission Date', 'Status'];
    const rows = data.studentResults.map((r) => [
      `"${(r.studentName || '').replace(/"/g, '""')}"`,
      `"${(r.studentEmail || '').replace(/"/g, '""')}"`,
      r.score,
      r.totalMarks,
      `${r.percentage}%`,
      `"${r.timeTaken || ''}"`,
      `"${new Date(r.submissionTime).toLocaleString()}"`,
      r.status,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${(data.quiz.title || 'Quiz').replace(/\s+/g, '_')}_Analytics_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) return <LoadingSpinner text="Computing question-level accuracy & item analysis..." />;

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-8 text-rose-300 space-y-4 shadow-xl">
          <BarChart3 className="mx-auto h-12 w-12 text-rose-400" />
          <h2 className="text-xl font-bold">Access Denied / Analytics Unavailable</h2>
          <p className="text-sm text-slate-300">
            {error || 'You do not have permission to view analytics for this classroom quiz.'}
          </p>
          <button
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-xl bg-slate-800 text-sm font-bold text-white hover:bg-slate-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const { quiz, analytics, studentResults = [] } = data;
  const questionAnalysis = analytics.questionAnalysis || [];
  const easiestQuestion = analytics.easiestQuestion;
  const toughestQuestion = analytics.toughestQuestion;
  const timeStats = analytics.timeStats || {};

  // Filter student results roster
  const filteredResults = studentResults
    .filter((r) => {
      const matchesSearch =
        r.studentName.toLowerCase().includes(search.toLowerCase()) ||
        r.studentEmail.toLowerCase().includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' || r.status.toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'score-desc') return b.percentage - a.percentage;
      if (sortBy === 'score-asc') return a.percentage - b.percentage;
      if (sortBy === 'name-asc') return a.studentName.localeCompare(b.studentName);
      if (sortBy === 'duration-asc') return (a.timeTakenSeconds || 0) - (b.timeTakenSeconds || 0);
      return 0;
    });

  // Filter question analysis
  const filteredQuestions = questionAnalysis.filter((q) => {
    const matchesSearch =
      !questionSearch ||
      q.questionText.toLowerCase().includes(questionSearch.toLowerCase()) ||
      String(q.questionNumber).includes(questionSearch);

    const matchesDifficulty =
      difficultyFilter === 'all' ||
      q.difficultyLevel.toLowerCase() === difficultyFilter.toLowerCase();

    return matchesSearch && matchesDifficulty;
  });

  // Pie chart data for Pass vs Fail
  const passFailData = [
    { name: 'Passed (≥50%)', value: analytics.passCount || 0 },
    { name: 'Failed (<50%)', value: analytics.failCount || 0 },
  ];

  // Accuracy by question data for Recharts BarChart
  const questionAccuracyChartData = questionAnalysis.map((q) => ({
    name: `Q${q.questionNumber}`,
    accuracy: q.accuracy,
    correct: q.correctAttempts,
    total: q.totalAttempts,
  }));

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300 pb-16">
      {/* Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Quizzes & Classrooms
        </button>

        <div className="flex items-center gap-3 print:hidden">
          <button
            onClick={handleExportCSV}
            disabled={studentResults.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-bold text-slate-200 transition-colors disabled:opacity-40"
          >
            <Download className="h-4 w-4 text-indigo-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-bold text-slate-200 transition-colors"
          >
            <Printer className="h-4 w-4 text-purple-400" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Hero Banner with Quiz Context */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-r from-slate-950 via-indigo-950/70 to-purple-950/80 p-6 md:p-8 shadow-2xl space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-black uppercase tracking-wider">
            {quiz.subject?.code || quiz.subject?.name || 'MCQ Assessment'}
          </span>
          <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-300 text-xs font-bold capitalize">
            {quiz.difficulty} Difficulty
          </span>
          <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold">
            Max Attempts: {quiz.maxAttempts || 1}
          </span>
          {quiz.classroomId?.title && (
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              Class: {quiz.classroomId.title}
            </span>
          )}
          <span className="text-xs text-slate-400 ml-auto">
            Created: {new Date(quiz.createdAt || Date.now()).toLocaleDateString()}
          </span>
        </div>

        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <span>{quiz.title}</span>
            <span className="text-xs px-2.5 py-1 rounded-lg bg-indigo-500/30 text-indigo-200 font-normal">
              Quiz Analysis
            </span>
          </h1>
          <p className="text-slate-300 text-xs md:text-sm mt-1 max-w-3xl">
            {quiz.description || 'Comprehensive item response analysis, distractor effectiveness, and individual student results.'}
          </p>
        </div>
      </div>

      {/* 6 Key Analytics Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Average Score */}
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/90 shadow-md text-center space-y-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Average Score</p>
          <h3 className="text-2xl font-black text-indigo-400">
            {analytics.averageScore} <span className="text-xs font-normal text-slate-400">/ {quiz.totalQuestions}</span>
          </h3>
          <p className="text-[11px] font-bold text-indigo-300">{analytics.averagePercentage}% Accuracy</p>
        </div>

        {/* Highest Score */}
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/90 shadow-md text-center space-y-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Top Result</p>
          <h3 className="text-2xl font-black text-emerald-400">
            {analytics.highestScore} <span className="text-xs font-normal text-slate-400">/ {quiz.totalQuestions}</span>
          </h3>
          <p className="text-[11px] font-bold text-emerald-300">Highest Mark</p>
        </div>

        {/* Lowest Score */}
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/90 shadow-md text-center space-y-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Min Result</p>
          <h3 className="text-2xl font-black text-rose-400">
            {analytics.lowestScore} <span className="text-xs font-normal text-slate-400">/ {quiz.totalQuestions}</span>
          </h3>
          <p className="text-[11px] font-bold text-rose-300">Lowest Mark</p>
        </div>

        {/* Submissions & Rate */}
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/90 shadow-md text-center space-y-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Submissions</p>
          <h3 className="text-2xl font-black text-purple-400">
            {analytics.submissionsCount} <span className="text-xs font-normal text-slate-400">/ {analytics.totalEnrolled}</span>
          </h3>
          <p className="text-[11px] font-bold text-purple-300">{analytics.submissionPercentage}% Participation</p>
        </div>

        {/* Pass Rate */}
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/90 shadow-md text-center space-y-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pass Rate (≥50%)</p>
          <h3 className="text-2xl font-black text-teal-400">{analytics.passPercentage}%</h3>
          <p className="text-[11px] font-bold text-teal-300">{analytics.passCount} of {analytics.submissionsCount} Passed</p>
        </div>

        {/* Avg Completion Time */}
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/90 shadow-md text-center space-y-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Avg Duration</p>
          <h3 className="text-2xl font-black text-amber-400">{timeStats.averageTimeFormatted || '0s'}</h3>
          <p className="text-[11px] font-bold text-amber-300">Allocated: {quiz.durationMinutes}m</p>
        </div>
      </div>

      {/* Key Diagnostic Highlights (Easiest vs Toughest Question) */}
      {questionAnalysis.length > 0 && analytics.submissionsCount > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Toughest Question Alert */}
          {toughestQuestion && (
            <div className="p-5 rounded-2xl border border-rose-500/30 bg-rose-950/20 flex items-start gap-4 shadow-sm">
              <div className="p-3 rounded-xl bg-rose-500/20 text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase text-rose-400">Toughest Question</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-500/30 text-rose-200">
                    Q{toughestQuestion.questionNumber} • {toughestQuestion.accuracy}% Accuracy
                  </span>
                </div>
                <p className="text-xs text-slate-200 line-clamp-2 font-medium">"{toughestQuestion.questionText}"</p>
                <p className="text-[11px] text-rose-300/80">
                  {toughestQuestion.correctAttempts} of {toughestQuestion.totalAttempts} students answered correctly. Consider reviewing this topic in class.
                </p>
              </div>
            </div>
          )}

          {/* Easiest Question Highlight */}
          {easiestQuestion && (
            <div className="p-5 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 flex items-start gap-4 shadow-sm">
              <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase text-emerald-400">Highest Concept Mastery</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500/30 text-emerald-200">
                    Q{easiestQuestion.questionNumber} • {easiestQuestion.accuracy}% Accuracy
                  </span>
                </div>
                <p className="text-xs text-slate-200 line-clamp-2 font-medium">"{easiestQuestion.questionText}"</p>
                <p className="text-[11px] text-emerald-300/80">
                  {easiestQuestion.correctAttempts} of {easiestQuestion.totalAttempts} students mastered this item.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Analytical View Switcher Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 print:hidden">
        <button
          onClick={() => setActiveTab('itemAnalysis')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all ${
            activeTab === 'itemAnalysis'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>Item & Question Analysis ({questionAnalysis.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('charts')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all ${
            activeTab === 'charts'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Performance & Distribution Charts</span>
        </button>

        <button
          onClick={() => setActiveTab('roster')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all ${
            activeTab === 'roster'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Student Submissions Roster ({studentResults.length})</span>
        </button>
      </div>

      {/* TAB 1: ITEM ANALYSIS (QUESTION-BY-QUESTION BREAKDOWN) */}
      {activeTab === 'itemAnalysis' && (
        <div className="space-y-6">
          {/* Accuracy by Question Bar Chart */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-indigo-400" /> Question-by-Question Accuracy Benchmark (%)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Visual comparison of student accuracy across all questions on this quiz paper.
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> ≥75% (Easy)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> 50-74% (Moderate)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> &lt;50% (Challenging)</span>
              </div>
            </div>

            <div className="h-64 w-full pt-2">
              {questionAccuracyChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={questionAccuracyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(val, name, item) => [`${val}% (${item.payload.correct}/${item.payload.total} correct)`, 'Accuracy']}
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC' }}
                    />
                    <Bar dataKey="accuracy" radius={[6, 6, 0, 0]}>
                      {questionAccuracyChartData.map((entry, index) => {
                        let color = '#F59E0B';
                        if (entry.accuracy >= 75) color = '#10B981';
                        else if (entry.accuracy < 50) color = '#EF4444';
                        return <Cell key={`cell-${index}`} fill={color} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  No question submissions available yet.
                </div>
              )}
            </div>
          </div>

          {/* Filter Bar for Question Cards */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={questionSearch}
                onChange={(e) => setQuestionSearch(e.target.value)}
                placeholder="Search question text or Q number..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-semibold text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Difficulty Levels</option>
                <option value="easy">Easy (≥75% Accuracy)</option>
                <option value="moderate">Moderate (50-74% Accuracy)</option>
                <option value="challenging">Challenging (&lt;50% Accuracy)</option>
              </select>
            </div>
          </div>

          {/* Detailed Question Cards Accordion / List */}
          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const badgeColors = {
                Easy: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
                Moderate: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
                Challenging: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
              };

              return (
                <div
                  key={q.questionIndex}
                  className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 space-y-5 shadow-lg transition-all hover:border-slate-700"
                >
                  {/* Question Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 text-xs font-black flex items-center justify-center shrink-0">
                        Q{q.questionNumber}
                      </span>
                      <h4 className="text-sm md:text-base font-bold text-white leading-relaxed">
                        {q.questionText}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                      <span
                        className={`px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider ${
                          badgeColors[q.difficultyLevel] || badgeColors.Moderate
                        }`}
                      >
                        {q.difficultyLevel} • {q.accuracy}% Accuracy
                      </span>
                    </div>
                  </div>

                  {/* Options Selection Distribution Breakdown */}
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                      Student Choice Distribution & Distractor Analysis:
                    </p>

                    <div className="grid gap-2">
                      {q.optionDistribution.map((opt) => {
                        const isCorrectAnswer = opt.isCorrect;

                        return (
                          <div
                            key={opt.optionIndex}
                            className={`p-3 rounded-2xl border transition-all ${
                              isCorrectAnswer
                                ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                                : 'bg-slate-950/70 border-slate-800 text-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                    isCorrectAnswer
                                      ? 'bg-emerald-500 text-slate-950'
                                      : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {String.fromCharCode(65 + opt.optionIndex)}
                                </span>
                                <span className={isCorrectAnswer ? 'font-bold text-white' : ''}>
                                  {opt.optionText}
                                </span>
                                {isCorrectAnswer && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                                    <Check className="w-3 h-3" /> Correct Key
                                  </span>
                                )}
                              </div>

                              <div className="font-mono text-xs font-bold shrink-0">
                                {opt.count} students ({opt.percentage}%)
                              </div>
                            </div>

                            {/* Horizontal Percentage Bar */}
                            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isCorrectAnswer ? 'bg-emerald-500' : 'bg-indigo-500/70'
                                }`}
                                style={{ width: `${Math.max(opt.percentage, 0)}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Question Explanation Box */}
                  {q.explanation && (
                    <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
                      <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-amber-300">Explanation Note: </span>
                        <span>{q.explanation}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: PERFORMANCE & DISTRIBUTION CHARTS */}
      {activeTab === 'charts' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Score Distribution Histogram */}
            <div className="p-6 rounded-3xl border border-slate-800 bg-slate-900 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-indigo-400" /> Score Distribution Histogram
                </h3>
                <span className="text-xs text-slate-400">Student Bins</span>
              </div>

              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.scoreDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="range" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC' }}
                    />
                    <Bar dataKey="count" name="Students" radius={[8, 8, 0, 0]}>
                      {(analytics.scoreDistribution || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={SCORE_COLORS[index % SCORE_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pass vs Fail Ratio Donut Chart */}
            <div className="p-6 rounded-3xl border border-slate-800 bg-slate-900 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <Award className="h-5 w-5 text-amber-400" /> Pass vs Fail Ratio
                </h3>
                <span className="text-xs text-slate-400">≥50% Threshold</span>
              </div>

              <div className="h-64 w-full flex items-center justify-center">
                {analytics.submissionsCount > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={passFailData}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {passFailData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px' }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-slate-500">No submissions to plot ratio.</div>
                )}
              </div>
            </div>
          </div>

          {/* Student Performance Accuracy Bar Chart */}
          <div className="p-6 rounded-3xl border border-slate-800 bg-slate-900 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-emerald-400" /> Individual Student Performance (%)
              </h3>
              <span className="text-xs text-slate-400">Individual Accuracy</span>
            </div>

            <div className="h-64 w-full pt-2">
              {analytics.studentPerformance && analytics.studentPerformance.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.studentPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(val) => [`${val}%`, 'Accuracy']}
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC' }}
                    />
                    <Bar dataKey="percentage" name="Percentage" fill="#6366F1" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  No individual student performance recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STUDENT RESULTS ROSTER */}
      {activeTab === 'roster' && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 md:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-400" /> Student Submissions Roster ({filteredResults.length})
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Click "View Answer Sheet" on any student to inspect their submitted responses and grading details.
              </p>
            </div>

            {/* Search, Filter & Sort */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student..."
                  className="w-44 pl-9 pr-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-semibold text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Status</option>
                <option value="passed">Passed (≥50%)</option>
                <option value="failed">Failed (&lt;50%)</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-semibold text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="score-desc">Score: High to Low</option>
                <option value="score-asc">Score: Low to High</option>
                <option value="name-asc">Student Name (A-Z)</option>
                <option value="duration-asc">Fastest Completion</option>
              </select>
            </div>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto">
            {filteredResults.length > 0 ? (
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase font-extrabold tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Score</th>
                    <th className="py-3.5 px-4">Percentage</th>
                    <th className="py-3.5 px-4">Duration</th>
                    <th className="py-3.5 px-4">Submitted At</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredResults.map((r) => {
                    const isPassed = r.status === 'Passed';

                    return (
                      <tr key={r.resultId} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={r.studentAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${r.studentName}`}
                              alt={r.studentName}
                              className="h-8 w-8 rounded-full border border-slate-700 bg-slate-800"
                            />
                            <div>
                              <p className="font-bold text-white">
                                {r.studentName}{' '}
                                <span className="ml-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-indigo-300 border border-slate-700">
                                  Attempt #{r.attemptNumber || 1}
                                </span>
                              </p>
                              <p className="text-xs text-slate-500">{r.studentEmail}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono font-bold text-slate-100">
                          {r.score} / {r.totalMarks}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`font-bold ${isPassed ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {r.percentage}%
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-xs font-mono text-slate-400">
                          {r.timeTaken || 'N/A'}
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-400">
                          {new Date(r.submissionTime).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                              isPassed
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                            }`}
                          >
                            {isPassed ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                            {r.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => setSelectedStudentResult(r)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-bold transition-all"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>View Sheet</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs">
                No student submissions match your search or filter criteria.
              </div>
            )}
          </div>
        </div>
      )}

      {/* STUDENT SUBMITTED ANSWER SHEET MODAL */}
      {selectedStudentResult && (
        <Modal
          isOpen={Boolean(selectedStudentResult)}
          onClose={() => setSelectedStudentResult(null)}
          title={`Answer Sheet: ${selectedStudentResult.studentName}`}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-6">
            {/* Student Summary Top Bar */}
            <div className="p-4 rounded-2xl border border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={selectedStudentResult.studentAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedStudentResult.studentName}`}
                  alt=""
                  className="w-10 h-10 rounded-full border border-slate-700"
                />
                <div>
                  <h4 className="font-extrabold text-white text-sm">{selectedStudentResult.studentName}</h4>
                  <p className="text-xs text-slate-400">{selectedStudentResult.studentEmail}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs font-bold text-slate-400">Score Achieved</p>
                  <p className="text-lg font-black text-indigo-400 font-mono">
                    {selectedStudentResult.score} / {selectedStudentResult.totalMarks} ({selectedStudentResult.percentage}%)
                  </p>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                    selectedStudentResult.percentage >= 50
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                  }`}
                >
                  {selectedStudentResult.status}
                </span>
              </div>
            </div>

            {/* Answered Questions Breakdown */}
            <div className="space-y-4">
              <p className="text-xs font-black uppercase text-slate-400 tracking-wider">
                Question Responses ({selectedStudentResult.answers?.length || 0} Questions):
              </p>

              {selectedStudentResult.answers && selectedStudentResult.answers.length > 0 ? (
                selectedStudentResult.answers.map((ans, idx) => {
                  const isCorrect = ans.isCorrect;
                  const selectedIdx = ans.selectedOptionIndex;
                  const correctIdx = ans.correctOptionIndex;

                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isCorrect
                          ? 'border-emerald-500/30 bg-emerald-950/10'
                          : 'border-rose-500/30 bg-rose-950/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                              isCorrect ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'
                            }`}
                          >
                            Q{idx + 1}
                          </span>
                          <span className="font-bold text-white text-sm">{ans.questionText}</span>
                        </div>

                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                            isCorrect
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {isCorrect ? '+1 Mark (Correct)' : '0 Marks (Incorrect)'}
                        </span>
                      </div>

                      {/* Display Options */}
                      <div className="grid gap-1.5 pt-1 text-xs">
                        {ans.options?.map((opt, oIdx) => {
                          const wasSelected = oIdx === selectedIdx;
                          const isRight = oIdx === correctIdx;

                          let optionStyle = 'bg-slate-900 border-slate-800 text-slate-400';
                          if (wasSelected && isRight) {
                            optionStyle = 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200 font-bold';
                          } else if (wasSelected && !isRight) {
                            optionStyle = 'bg-rose-500/20 border-rose-500/40 text-rose-200 font-bold';
                          } else if (isRight) {
                            optionStyle = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
                          }

                          return (
                            <div
                              key={oIdx}
                              className={`p-2.5 rounded-xl border flex items-center justify-between ${optionStyle}`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-4 h-4 rounded-full bg-slate-800 flex items-center justify-center text-[10px]">
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                                <span>{opt}</span>
                              </div>

                              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                                {wasSelected && (
                                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px]">
                                    Student Choice
                                  </span>
                                )}
                                {isRight && (
                                  <span className="text-emerald-400 font-bold">✓ Correct Answer</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Explanation if present */}
                      {ans.explanation && (
                        <p className="text-xs text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                          <strong className="text-indigo-400">Note:</strong> {ans.explanation}
                        </p>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-slate-500 text-center py-6">
                  Detailed question responses were not recorded for this older submission.
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default QuizAnalytics;
