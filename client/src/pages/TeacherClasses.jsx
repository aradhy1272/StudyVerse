import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  School,
  Plus,
  BookOpen,
  Users,
  FolderDown,
  HelpCircle,
  Copy,
  Check,
  Edit3,
  Trash2,
  ArrowRight,
  X,
  Search,
} from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TeacherClasses = () => {
  const navigate = useNavigate();
  const [classrooms, setClassrooms] = useState([]);
  const [resources, setResources] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    section: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    fetchTeacherClassesData();
  }, []);

  const fetchTeacherClassesData = async () => {
    try {
      setLoading(true);
      const [classRes, recRes, quizRes] = await Promise.all([
        API.get('/teacher/classes').catch(() => ({ data: [] })),
        API.get('/teacher/resources').catch(() => ({ data: [] })),
        API.get('/teacher/quizzes').catch(() => ({ data: [] })),
      ]);

      setClassrooms(classRes.data || []);
      setResources(recRes.data || []);
      setQuizzes(quizRes.data || []);
    } catch (err) {
      console.error('Error loading teacher classes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.title.trim() || !formData.subject.trim() || !formData.section.trim() || !formData.description.trim()) {
      setFormError('All fields are required.');
      return;
    }

    try {
      setSubmitting(true);
      await API.post('/classes', formData);
      setIsCreateModalOpen(false);
      setFormData({ title: '', subject: '', section: '', description: '' });
      fetchTeacherClassesData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create classroom');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingClass) return;

    try {
      setSubmitting(true);
      await API.patch(`/classes/${editingClass._id}`, formData);
      setEditingClass(null);
      fetchTeacherClassesData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update classroom');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (classId, classTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${classTitle}"? This will remove all enrollments.`)) return;

    try {
      setDeletingId(classId);
      await API.delete(`/classes/${classId}`);
      fetchTeacherClassesData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete classroom');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyCode = (code, classId) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(classId);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const openEditModal = (cls) => {
    setEditingClass(cls);
    setFormData({
      title: cls.title || '',
      subject: cls.subject || '',
      section: cls.section || '',
      description: cls.description || '',
    });
  };

  const filteredClassrooms = classrooms.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.subject.toLowerCase().includes(search.toLowerCase()) ||
      c.classCode.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <LoadingSpinner text="Loading your classrooms..." />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <School className="w-8 h-8 text-indigo-400" />
            <span>My Classrooms</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Create and manage virtual spaces for your subjects and student cohorts.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({ title: '', subject: '', section: '', description: '' });
            setIsCreateModalOpen(true);
          }}
          className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Class</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search classes by title, subject, or code..."
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
        />
      </div>

      {/* Classrooms Grid */}
      {filteredClassrooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClassrooms.map((cls) => {
            const clsResourceCount = resources.filter(
              (r) => String(r.classroomId?._id || r.classroomId) === String(cls._id)
            ).length;

            const clsQuizCount = quizzes.filter(
              (q) => String(q.classroomId?._id || q.classroomId) === String(cls._id)
            ).length;

            const isDeleting = deletingId === cls._id;

            return (
              <div
                key={cls._id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-6 transition-all duration-200 hover:border-indigo-500/50 hover:shadow-xl space-y-5"
              >
                {/* Subject & Section Badge */}
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-extrabold text-indigo-300 uppercase">
                    <BookOpen className="h-3 w-3" />
                    {cls.subject}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300">
                      Sec {cls.section}
                    </span>
                    <button
                      onClick={() => openEditModal(cls)}
                      title="Edit Class"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteClass(cls._id, cls.title)}
                      disabled={isDeleting}
                      title="Delete Class"
                      className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Title & Description */}
                <div className="space-y-1.5">
                  <h3 className="text-xl font-extrabold text-white transition-colors group-hover:text-indigo-300">
                    {cls.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-slate-400 leading-relaxed">{cls.description}</p>
                </div>

                {/* Metrics Bar */}
                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-center">
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Students</p>
                    <p className="text-sm font-extrabold text-emerald-400">{cls.students?.length || 0}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Resources</p>
                    <p className="text-sm font-extrabold text-indigo-400">{clsResourceCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Quizzes</p>
                    <p className="text-sm font-extrabold text-purple-400">{clsQuizCount}</p>
                  </div>
                </div>

                {/* Class Code & Open Action */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-lg">
                      {cls.classCode}
                    </span>
                    <button
                      onClick={() => handleCopyCode(cls.classCode, cls._id)}
                      title="Copy Class Code"
                      className="p-1 rounded-md text-slate-400 hover:text-white"
                    >
                      {copiedCodeId === cls._id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <button
                    onClick={() => navigate(`/teacher/classes/${cls._id}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white transition-all shadow-sm"
                  >
                    Open Class <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center space-y-4">
          <School className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="text-lg font-bold text-white">No classes created yet.</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Get started by creating your first classroom. You can share the class code with your students to enroll them.
          </p>
          <button
            onClick={() => {
              setFormData({ title: '', subject: '', section: '', description: '' });
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/30"
          >
            <Plus className="h-4 w-4" /> Create Your First Class
          </button>
        </div>
      )}

      {/* Modal: Create / Edit Class */}
      {(isCreateModalOpen || editingClass) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <School className="h-5 w-5 text-indigo-400" />
                {editingClass ? 'Edit Classroom' : 'Create New Classroom'}
              </h3>
              <button
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setEditingClass(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-400">
                {formError}
              </div>
            )}

            <form onSubmit={editingClass ? handleEditSubmit : handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Class Title <span className="text-indigo-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Web Development"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                    Subject <span className="text-indigo-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MERN Stack"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                    Section <span className="text-indigo-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Description <span className="text-indigo-400">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Full stack web development course covering MERN."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setEditingClass(null);
                  }}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingClass ? 'Update Class' : 'Create Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherClasses;
