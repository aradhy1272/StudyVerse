import React, { useState, useEffect } from 'react';
import { Trophy, Crown, Zap, Award, Medal } from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Leaderboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const res = await API.get('/leaderboard');
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  if (loading) return <LoadingSpinner text="Calculating global student rankings..." />;
  if (!data) return null;

  const { leaderboard, userRank, userTotalXP } = data;
  const top3 = leaderboard.slice(0, 3);
  const restList = leaderboard.slice(3);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <Trophy className="w-8 h-8 text-amber-400" />
            <span>Global Leaderboard</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Earn XP points by uploading resources, answering questions, and acing quizzes.
          </p>
        </div>

        {/* User Current Rank Banner */}
        <div className="px-5 py-3 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center space-x-4 shrink-0">
          <div>
            <p className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Your Rank</p>
            <p className="text-xl font-extrabold text-white">#{userRank}</p>
          </div>
          <div className="pl-4 border-l border-indigo-500/30">
            <p className="text-xs font-bold text-amber-400 uppercase tracking-wider">Your XP</p>
            <p className="text-xl font-extrabold text-amber-400">{userTotalXP} XP</p>
          </div>
        </div>
      </div>

      {/* Top 3 Podium */}
      {top3.length >= 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          {/* #2 Rank (Left) */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3 relative order-2 md:order-1">
            <div className="inline-flex w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 items-center justify-center font-bold text-slate-300 text-xl mx-auto">
              #2
            </div>
            <img src={top3[1].avatar} alt={top3[1].name} className="w-16 h-16 rounded-full mx-auto border-2 border-slate-600" />
            <div>
              <h4 className="font-bold text-slate-100">{top3[1].name}</h4>
              <p className="text-xs text-amber-400 font-extrabold mt-0.5">{top3[1].totalXP} XP</p>
            </div>
          </div>

          {/* #1 Rank (Center Podium Crown) */}
          <div className="p-8 rounded-3xl bg-gradient-to-b from-amber-500/20 via-slate-900 to-slate-900 border-2 border-amber-500/40 text-center space-y-4 relative order-1 md:order-2 shadow-2xl scale-105">
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center text-slate-950 font-bold shadow-lg">
              <Crown className="w-6 h-6 fill-slate-950" />
            </div>
            <div className="inline-flex w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 items-center justify-center font-extrabold text-amber-400 text-2xl mx-auto">
              #1
            </div>
            <img src={top3[0].avatar} alt={top3[0].name} className="w-20 h-20 rounded-full mx-auto border-4 border-amber-400 shadow-xl" />
            <div>
              <h3 className="text-xl font-extrabold text-white">{top3[0].name}</h3>
              <p className="text-sm text-amber-400 font-black mt-1">{top3[0].totalXP} XP</p>
            </div>
          </div>

          {/* #3 Rank (Right) */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3 relative order-3">
            <div className="inline-flex w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 items-center justify-center font-bold text-amber-600 text-xl mx-auto">
              #3
            </div>
            <img src={top3[2].avatar} alt={top3[2].name} className="w-16 h-16 rounded-full mx-auto border-2 border-amber-700" />
            <div>
              <h4 className="font-bold text-slate-100">{top3[2].name}</h4>
              <p className="text-xs text-amber-400 font-extrabold mt-0.5">{top3[2].totalXP} XP</p>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard Table List */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Streak</th>
                <th className="py-3 px-4 text-right">Total XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {leaderboard.map((student, index) => {
                const isCurrentUser = student._id === user?._id;
                return (
                  <tr
                    key={student._id}
                    className={`transition-colors ${
                      isCurrentUser ? 'bg-indigo-600/10 font-bold text-indigo-300' : 'hover:bg-slate-800/40 text-slate-200'
                    }`}
                  >
                    <td className="py-4 px-4 font-mono font-extrabold text-slate-400">
                      #{index + 1}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-3">
                        <img src={student.avatar} alt={student.name} className="w-8 h-8 rounded-full border border-slate-700" />
                        <div>
                          <p className="font-bold text-slate-200">{student.name}</p>
                          <p className="text-[11px] text-slate-500 capitalize">{student.role}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 text-xs font-bold">
                        <Zap className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{student.streak || 1} Days</span>
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right font-extrabold text-amber-400">
                      {student.totalXP} XP
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
