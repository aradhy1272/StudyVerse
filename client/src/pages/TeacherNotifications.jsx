import React, { useState, useEffect } from 'react';
import { Bell, Check, CheckCheck, UserCheck, HelpCircle, Megaphone, Info } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TeacherNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/teacher/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      console.error('Error loading notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await API.patch(`/notifications/${id}/read`);
      setNotifications(
        notifications.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await API.patch('/notifications/read-all/read');
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all read:', err);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading notifications feed..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <Bell className="w-8 h-8 text-indigo-400" />
            <span>Teacher Notifications</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Real-time updates on student enrollments, quiz submissions, and classroom activity logs.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            className="px-4 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-600 hover:text-white font-bold text-xs flex items-center space-x-2 transition-all shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All as Read</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      {notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-5 rounded-3xl border transition-all flex items-start justify-between gap-4 ${
                !n.isRead
                  ? 'border-indigo-500/40 bg-slate-900 shadow-lg shadow-indigo-500/5'
                  : 'border-slate-800 bg-slate-950/60 opacity-80'
              }`}
            >
              <div className="flex items-start space-x-3.5">
                <div
                  className={`p-2.5 rounded-2xl shrink-0 ${
                    !n.isRead ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Bell className="w-5 h-5" />
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-bold text-white leading-snug">{n.message || n.title}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(n.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>

              {!n.isRead && (
                <button
                  onClick={() => handleMarkAsRead(n._id)}
                  className="p-1.5 rounded-xl border border-slate-700 bg-slate-800 text-slate-400 hover:text-emerald-400 shrink-0"
                  title="Mark as read"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center space-y-3">
          <Bell className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="text-lg font-bold text-white">No notifications yet.</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            You're all caught up! New alerts will appear here as students interact with your classrooms.
          </p>
        </div>
      )}
    </div>
  );
};

export default TeacherNotifications;
