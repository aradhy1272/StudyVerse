import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Megaphone,
  FolderDown,
  HelpCircle,
  UserCheck,
  ArrowRight,
  Filter,
  Trash2,
} from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const Notifications = () => {
  const { user } = useAuth();
  const { socket, latestNotification } = useSocket();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, unread, read

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/notifications?filter=${filter}`);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  // Real-time socket listener to prepend incoming notifications live
  useEffect(() => {
    if (latestNotification) {
      setNotifications((prev) => [latestNotification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    }
  }, [latestNotification]);

  const handleMarkAllRead = async () => {
    try {
      await API.patch('/notifications/read-all');
      setNotifications(notifications.map((n) => ({ ...n, isRead: true, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all read:', err);
    }
  };

  const handleMarkSingleRead = async (e, id) => {
    e.stopPropagation();
    try {
      await API.patch(`/notifications/${id}/read`);
      setNotifications(
        notifications.map((n) => (n._id === id ? { ...n, isRead: true, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking read:', err);
    }
  };

  const handleDeleteNotification = async (e, id) => {
    e.stopPropagation();
    try {
      await API.delete(`/notifications/${id}`);
      setNotifications(notifications.filter((n) => n._id !== id));
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  const handleOpenAction = async (n) => {
    // Mark as read if unread
    if (!n.isRead && !n.read) {
      try {
        await API.patch(`/notifications/${n._id}/read`);
      } catch (err) {
        console.error(err);
      }
    }

    const cId = n.classroomId?._id || n.classroomId;

    if (n.type === 'STUDENT_JOINED_CLASS' || n.type === 'STUDENT_JOINED') {
      navigate(cId ? `/teacher/classes/${cId}` : '/teacher/classes');
    } else if (n.type === 'RESOURCE_UPLOADED') {
      navigate(cId ? `/student/classes/${cId}` : '/student/classes');
    } else if (n.type === 'ANNOUNCEMENT_POSTED') {
      navigate(cId ? `/student/classes/${cId}` : '/student/classes');
    } else if (n.type === 'QUIZ_CREATED' || n.type === 'QUIZ_PUBLISHED') {
      navigate(cId ? `/student/classes/${cId}` : '/student/classes');
    } else if (n.link) {
      navigate(n.link);
    }
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'STUDENT_JOINED_CLASS':
      case 'STUDENT_JOINED':
        return <UserCheck className="w-5 h-5 text-emerald-400" />;
      case 'RESOURCE_UPLOADED':
        return <FolderDown className="w-5 h-5 text-blue-400" />;
      case 'ANNOUNCEMENT_POSTED':
        return <Megaphone className="w-5 h-5 text-amber-400" />;
      case 'QUIZ_CREATED':
      case 'QUIZ_PUBLISHED':
        return <HelpCircle className="w-5 h-5 text-purple-400" />;
      default:
        return <Bell className="w-5 h-5 text-indigo-400" />;
    }
  };

  if (loading) return <LoadingSpinner text="Fetching your notifications feed..." />;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <Bell className="w-8 h-8 text-indigo-400" />
            <span>Notifications Feed</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Real-time updates for joined classrooms, resources, announcements, and quizzes.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="px-4 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-600 hover:text-white font-bold text-xs flex items-center space-x-2 transition-all shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All as Read</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
        <Filter className="w-4 h-4 text-slate-500 mr-2" />
        {['all', 'unread', 'read'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
              filter === f
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {f} {f === 'unread' && unreadCount > 0 ? `(${unreadCount})` : ''}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((n) => {
            const isUnread = !n.isRead && !n.read;
            const classNameTitle = n.classroomId?.title || 'Classroom';

            return (
              <div
                key={n._id}
                onClick={() => handleOpenAction(n)}
                className={`p-5 rounded-3xl border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md ${
                  isUnread
                    ? 'bg-slate-900 border-indigo-500/40 shadow-indigo-500/5'
                    : 'bg-slate-950/60 border-slate-800/80 opacity-80'
                }`}
              >
                <div className="flex items-start space-x-4 min-w-0">
                  <div className="p-3 rounded-2xl bg-slate-800 shrink-0 mt-1 sm:mt-0">
                    {getNotifIcon(n.type)}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-extrabold text-[10px] uppercase">
                        {classNameTitle}
                      </span>
                      {isUnread && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold text-[10px]">
                          New
                        </span>
                      )}
                    </div>

                    <h4 className="font-bold text-slate-100 text-base leading-snug">{n.title}</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">{n.message}</p>
                    <span className="text-[11px] text-slate-500 block pt-1">
                      {new Date(n.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {/* Right Action Controls */}
                <div className="flex items-center space-x-2 self-end sm:self-center shrink-0">
                  <button
                    onClick={(e) => handleOpenAction(n)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center space-x-1 shadow-md"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {isUnread && (
                    <button
                      onClick={(e) => handleMarkSingleRead(e, n._id)}
                      className="p-2 rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:text-emerald-400"
                      title="Mark as read"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    onClick={(e) => handleDeleteNotification(e, n._id)}
                    className="p-2 rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:text-rose-400"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No notifications found"
          description="You have no notifications in this view. New updates from your joined classrooms will appear here."
        />
      )}
    </div>
  );
};

export default Notifications;
