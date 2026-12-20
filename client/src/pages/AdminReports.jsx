import React, { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle, Trash2, XCircle } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const AdminReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      const { data } = await API.get('/admin/reports');
      setReports(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleAction = async (reportId, action) => {
    try {
      await API.patch(`/admin/reports/${reportId}`, { action });
      fetchReports();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  if (loading) return <LoadingSpinner text="Fetching content moderation queue..." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
          <ShieldAlert className="w-8 h-8 text-rose-400" />
          <span>Report Moderation Queue</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Review reported resources, questions, and answers for policy violations.
        </p>
      </div>

      {reports.length > 0 ? (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div
              key={rep._id}
              className={`p-6 rounded-3xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                rep.status === 'pending'
                  ? 'bg-slate-900 border-rose-500/40 ring-1 ring-rose-500/20'
                  : 'bg-slate-900/60 border-slate-800/80 opacity-70'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-bold uppercase">
                    {rep.contentType} Reported
                  </span>
                  <span className="text-xs text-slate-500">Status: {rep.status}</span>
                </div>

                <h4 className="font-bold text-slate-100 text-base">Reason: "{rep.reason}"</h4>
                <p className="text-xs text-slate-400">
                  Reported by {rep.reporter?.name} ({rep.reporter?.email}) on {new Date(rep.createdAt).toLocaleDateString()}
                </p>
              </div>

              {rep.status === 'pending' && (
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => handleAction(rep._id, 'dismiss')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                  >
                    Dismiss Report
                  </button>
                  <button
                    onClick={() => handleAction(rep._id, 'delete_content')}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 flex items-center space-x-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Content</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No pending reports" description="The platform moderation queue is currently clear." />
      )}
    </div>
  );
};

export default AdminReports;
