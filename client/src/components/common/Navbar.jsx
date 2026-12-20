import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Zap,
  Trophy,
  LogOut,
  User,
  Search,
  CheckCheck,
  Megaphone,
  FolderDown,
  HelpCircle,
  UserCheck,
  ArrowRight,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import API from '../../services/api';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { socket, latestNotification } = useSocket();
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [toastNotif, setToastNotif] = useState(null);
  const dropdownRef = useRef(null);

  const fetchUnreadAndNotifications = async () => {
    if (!user) return;
    try {
      const { data } = await API.get('/notifications?limit=5');
      setRecentNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (e) {
      // silent fallback
    }
  };

  useEffect(() => {
    fetchUnreadAndNotifications();
  }, [user?._id]);

  // Handle incoming real-time socket notifications
  useEffect(() => {
    if (latestNotification) {
      setUnreadCount((prev) => prev + 1);
      setRecentNotifications((prev) => [latestNotification, ...prev.slice(0, 4)]);

      // Display real-time toast alert
      setToastNotif(latestNotification);
      const timer = setTimeout(() => setToastNotif(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [latestNotification]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async (e) => {
    e.stopPropagation();
    try {
      await API.patch('/notifications/read-all');
      setUnreadCount(0);
      setRecentNotifications(recentNotifications.map((n) => ({ ...n, isRead: true, read: true })));
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleNotificationClick = async (notif) => {
    setIsDropdownOpen(false);

    // Mark as read on backend if unread
    if (!notif.isRead && !notif.read) {
      try {
        await API.patch(`/notifications/${notif._id}/read`);
        setUnreadCount((prev) => Math.max(0, prev - 1));
        setRecentNotifications(
          recentNotifications.map((n) => (n._id === notif._id ? { ...n, isRead: true, read: true } : n))
        );
      } catch (err) {
        console.error('Error marking notification read:', err);
      }
    }

    // Class-aware routing based on type & classroomId
    const cId = notif.classroomId?._id || notif.classroomId;

    if (notif.type === 'STUDENT_JOINED_CLASS' || notif.type === 'STUDENT_JOINED') {
      navigate(cId ? `/teacher/classes/${cId}` : '/teacher/classes');
    } else if (notif.type === 'RESOURCE_UPLOADED') {
      navigate(cId ? `/student/classes/${cId}` : '/student/classes');
    } else if (notif.type === 'ANNOUNCEMENT_POSTED') {
      navigate(cId ? `/student/classes/${cId}` : '/student/classes');
    } else if (notif.type === 'QUIZ_CREATED' || notif.type === 'QUIZ_PUBLISHED') {
      navigate(cId ? `/student/classes/${cId}` : '/student/classes');
    } else if (notif.link) {
      navigate(notif.link);
    } else {
      navigate('/notifications');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'STUDENT_JOINED_CLASS':
      case 'STUDENT_JOINED':
        return <UserCheck className="w-4 h-4 text-emerald-400" />;
      case 'RESOURCE_UPLOADED':
        return <FolderDown className="w-4 h-4 text-blue-400" />;
      case 'ANNOUNCEMENT_POSTED':
        return <Megaphone className="w-4 h-4 text-amber-400" />;
      case 'QUIZ_CREATED':
      case 'QUIZ_PUBLISHED':
        return <HelpCircle className="w-4 h-4 text-purple-400" />;
      default:
        return <Bell className="w-4 h-4 text-indigo-400" />;
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
        >
          <Menu className="w-6 h-6" />
        </button>

        {/* Global Search shortcut */}
        <div className="relative hidden md:block w-72">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search joined classes..."
            onClick={() => navigate(user?.role === 'teacher' ? '/teacher/classes' : '/student/classes')}
            className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/60 text-sm text-slate-200 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
          />
        </div>
      </div>

      {/* Right Header Stats & Profile Actions */}
      <div className="flex items-center space-x-4">
        {/* Streak Counter */}
        <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-bold">
          <Zap className="w-4 h-4 fill-amber-400" />
          <span>{user?.streak || 1} Day Streak</span>
        </div>

        {/* XP Counter */}
        <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-bold">
          <Trophy className="w-4 h-4" />
          <span>{user?.totalXP || 0} XP</span>
        </div>

        {/* Notifications Icon with Interactive Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold ring-4 ring-slate-900 leading-none">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown Popover */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-3xl border border-slate-800 bg-slate-900 p-4 shadow-2xl z-50 space-y-3 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Bell className="w-4 h-4 text-indigo-400" />
                  <span className="font-bold text-white text-sm">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-extrabold text-[11px]">
                      {unreadCount} unread
                    </span>
                  )}
                </div>

                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
                  >
                    <CheckCheck className="w-3 h-3" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              {recentNotifications.length > 0 ? (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {recentNotifications.map((n) => {
                    const isUnread = !n.isRead && !n.read;
                    return (
                      <div
                        key={n._id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3 ${
                          isUnread
                            ? 'bg-slate-800/90 border-indigo-500/40 shadow-sm'
                            : 'bg-slate-950/50 border-slate-800/80 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="p-2 rounded-xl bg-slate-800 shrink-0 mt-0.5">
                          {getNotifIcon(n.type)}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between">
                            <h4
                              className={`text-xs truncate ${
                                isUnread ? 'font-black text-white' : 'font-semibold text-slate-300'
                              }`}
                            >
                              {n.title}
                            </h4>
                            {isUnread && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></span>}
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                            {n.message}
                          </p>
                          <span className="text-[10px] text-slate-500 block">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-500">
                  No notifications yet. You're all caught up!
                </div>
              )}

              <div className="pt-2 border-t border-slate-800 text-center">
                <NavLink
                  to="/notifications"
                  onClick={() => setIsDropdownOpen(false)}
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300 inline-flex items-center space-x-1"
                >
                  <span>View all notifications</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </NavLink>
              </div>
            </div>
          )}
        </div>

        {/* User Quick Menu */}
        <div className="flex items-center space-x-2 border-l border-slate-800 pl-4">
          <NavLink
            to="/profile"
            className="flex items-center space-x-2 text-slate-300 hover:text-white text-sm font-medium"
          >
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">{user?.name?.split(' ')[0]}</span>
          </NavLink>
          <button
            onClick={handleLogout}
            title="Logout"
            className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Real-time Socket Toast Alert */}
      {toastNotif && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-slate-900 border border-indigo-500/40 rounded-3xl p-4 shadow-2xl flex items-start space-x-3 animate-in slide-in-from-bottom duration-300">
          <div className="p-2.5 rounded-2xl bg-indigo-600 text-white shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-white truncate">{toastNotif.title}</h4>
            <p className="text-xs text-slate-300 line-clamp-2 mt-0.5">{toastNotif.message}</p>
          </div>
          <button onClick={() => setToastNotif(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
