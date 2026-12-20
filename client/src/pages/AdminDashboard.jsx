import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Users, FolderDown, MessageSquare, HelpCircle, ShieldAlert, CheckCircle } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/common/StatCard';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await API.get('/admin/stats');
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminStats();
  }, []);

  if (loading) return <LoadingSpinner text="Fetching platform administrative statistics..." />;
  if (!data) return null;

  const { kpis, recentUsers } = data;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <span className="px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-extrabold text-xs uppercase tracking-wider">
          Admin Portal
        </span>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight mt-1">
          Platform Overview & Control Center
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Monitor user signups, content moderation queue, subject performance, and platform metrics.
        </p>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard title="Total Platform Users" value={`${kpis.totalUsers}`} subtitle={`${kpis.activeUsers} active accounts`} icon={Users} color="indigo" />
        <StatCard title="Shared Study Resources" value={`${kpis.totalResources}`} subtitle="Active PDF & Image files" icon={FolderDown} color="emerald" />
        <StatCard title="Discussion Threads" value={`${kpis.totalQuestions}`} subtitle="Q&A forum questions" icon={MessageSquare} color="cyan" />
        <StatCard title="Total Quizzes Published" value={`${kpis.totalQuizzes}`} subtitle="Interactive MCQ tests" icon={HelpCircle} color="purple" />
        <StatCard title="Pending Content Reports" value={`${kpis.pendingReports}`} subtitle="Requires moderation" icon={ShieldAlert} color="rose" />
      </div>

      {/* Recent Users Table */}
      <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-100">Recent User Registrations</h3>
          <Link to="/admin/users" className="text-xs font-semibold text-amber-400 hover:underline">
            Manage All Users →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-3 px-4">User Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {recentUsers.map((u) => (
                <tr key={u._id} className="hover:bg-slate-800/40 text-slate-300">
                  <td className="py-3 px-4 font-bold text-slate-100">{u.name}</td>
                  <td className="py-3 px-4">{u.email}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold capitalize ${u.role === 'admin' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold capitalize ${u.status === 'active' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ● {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-slate-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
