import React, { useState, useEffect } from 'react';
import { LineChart as LineChartIcon, Trophy, Zap, HelpCircle, CalendarCheck, Award, Brain, FolderDown } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/common/StatCard';

const Progress = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const { data } = await API.get('/progress');
        setStats(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProgress();
  }, []);

  if (loading) return <LoadingSpinner text="Analyzing your learning progress data..." />;
  if (!stats) return null;

  const { metrics, charts, user } = stats;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
          <LineChartIcon className="w-8 h-8 text-indigo-400" />
          <span>Progress & Performance Analytics</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Track your quiz scores over time, XP earnings growth, and mastered study concepts.
        </p>
      </div>

      {/* Stats Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Average Quiz Score"
          value={`${metrics.averageQuizScore}%`}
          subtitle={`${metrics.quizzesTaken} quizzes completed`}
          icon={HelpCircle}
          color="indigo"
        />
        <StatCard
          title="Task Completion Rate"
          value={`${metrics.taskCompletionRate}%`}
          subtitle={`${metrics.tasksCompleted} of ${metrics.totalTasks} study goals`}
          icon={CalendarCheck}
          color="emerald"
        />
        <StatCard
          title="Flashcards Mastered"
          value={`${metrics.totalCardsMastered}`}
          subtitle={`Out of ${metrics.totalCardsAvailable} available cards`}
          icon={Brain}
          color="purple"
        />
        <StatCard
          title="Resources Shared"
          value={`${metrics.resourcesUploaded}`}
          subtitle={`${metrics.questionsAsked} questions posted`}
          icon={FolderDown}
          color="amber"
        />
      </div>

      {/* Recharts Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quiz Performance Chart */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h3 className="font-bold text-slate-100 text-base">Quiz Score Trends (%)</h3>
            <span className="text-xs text-indigo-400 font-semibold">Latest 10 Quizzes</span>
          </div>

          <div className="h-64 w-full pt-2">
            {charts.quizTrendChart && charts.quizTrendChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.quizTrendChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="quizTitle" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                    itemStyle={{ color: '#818cf8' }}
                  />
                  <Line type="monotone" dataKey="percentage" stroke="#6366f1" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Attempt more quizzes to generate performance trend charts.
              </div>
            )}
          </div>
        </div>

        {/* XP Growth Chart */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h3 className="font-bold text-slate-100 text-base">Cumulative XP Growth</h3>
            <span className="text-xs text-amber-400 font-semibold">Gamification Progression</span>
          </div>

          <div className="h-64 w-full pt-2">
            {charts.xpChart && charts.xpChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.xpChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                    itemStyle={{ color: '#fbbf24' }}
                  />
                  <Area type="monotone" dataKey="xp" stroke="#f59e0b" fill="#f59e0b20" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Earn XP by completing tasks and answering peer questions.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Badges Showcase Grid */}
      <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <Award className="w-6 h-6 text-amber-400" />
            <span>Unlocked Badges & Achievements</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Badges unlocked through consistent learning, high quiz scores, and streak milestones.
          </p>
        </div>

        {user.badges && user.badges.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {user.badges.map((b) => (
              <div key={b._id} className="p-4 rounded-2xl bg-slate-800/60 border border-amber-500/20 flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 font-bold">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200 text-sm">{b.name}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{b.description}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No badges unlocked yet. Keep studying to earn your first badge!</p>
        )}
      </div>
    </div>
  );
};

export default Progress;
