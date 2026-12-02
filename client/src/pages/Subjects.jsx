import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search, Plus, ArrowRight, GraduationCap, Users, ShieldAlert } from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

const Subjects = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Join Class Modal state
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [classCode, setClassCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/classes');
      setClasses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching enrolled classes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleJoinClass = async (e) => {
    e.preventDefault();
    setJoinError('');
    if (!classCode.trim()) {
      setJoinError('Please enter a valid class code');
      return;
    }

    try {
      setJoining(true);
      const { data } = await API.post('/classes/join', { classCode: classCode.trim() });
      setIsJoinModalOpen(false);
      setClassCode('');
      fetchClasses();
    } catch (err) {
      setJoinError(err.response?.data?.message || 'Failed to join classroom. Invalid code or already enrolled.');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <LoadingSpinner text="Fetching your enrolled classrooms..." />;

  const filteredClasses = classes.filter(
    (c) =>
      c.title?.toLowerCase().includes(search.toLowerCase()) ||
      c.subject?.toLowerCase().includes(search.toLowerCase()) ||
      c.classCode?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <BookOpen className="w-8 h-8 text-indigo-400" />
            <span>My Classes</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Access stream announcements, course resources, and quizzes for your enrolled classrooms.
          </p>
        </div>

        <button
          onClick={() => setIsJoinModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center space-x-2 shrink-0 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>+ Join New Class</span>
        </button>
      </div>

      {/* Search Filter Bar */}
      <div className="flex items-center justify-between bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search joined classes by name, subject, or code..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
          />
        </div>

        <div className="text-xs text-slate-400 font-semibold hidden md:block">
          Total Enrolled: <span className="text-indigo-400 font-bold">{classes.length}</span>
        </div>
      </div>

      {/* Enrolled Classes Grid */}
      {filteredClasses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClasses.map((cls) => (
            <div
              key={cls._id}
              className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all group flex flex-col justify-between space-y-5 shadow-md"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-extrabold text-xs tracking-wider">
                    {cls.classCode}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400 font-medium text-[11px]">
                    {cls.section ? `Section ${cls.section}` : cls.subject}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-slate-100 group-hover:text-indigo-400 transition-colors">
                  {cls.title}
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {cls.description || 'No description provided for this classroom.'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center space-x-2">
                    <GraduationCap className="w-4 h-4 text-indigo-400" />
                    <span>Teacher: {cls.teacherId?.name || 'Instructor'}</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-slate-500">
                    <Users className="w-3.5 h-3.5" />
                    <span>{cls.students?.length || 0}</span>
                  </div>
                </div>

                <Link
                  to={`/student/classes/${cls._id}`}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600/10 border border-indigo-500/30 hover:bg-indigo-600 text-indigo-300 hover:text-white font-bold text-xs flex items-center justify-center space-x-2 transition-all group/btn"
                >
                  <span>Enter Class</span>
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No joined classes found"
          description="You haven't joined any classrooms yet. Enter a class code provided by your teacher to get started."
          actionText="+ Join New Class"
          onAction={() => setIsJoinModalOpen(true)}
        />
      )}

      {/* Join Class Code Modal */}
      <Modal isOpen={isJoinModalOpen} onClose={() => setIsJoinModalOpen(false)} title="Join a Classroom">
        <form onSubmit={handleJoinClass} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Class Code
            </label>
            <input
              type="text"
              required
              value={classCode}
              onChange={(e) => setClassCode(e.target.value.toUpperCase())}
              placeholder="e.g. WEB8K2"
              className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-lg font-mono font-bold tracking-widest text-center uppercase"
            />
            <p className="text-[11px] text-slate-500 mt-1.5">
              Ask your teacher for the 6-8 character classroom code.
            </p>
          </div>

          {joinError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{joinError}</span>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={() => setIsJoinModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={joining}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 disabled:opacity-50"
            >
              {joining ? 'Joining...' : 'Join Classroom'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Subjects;
