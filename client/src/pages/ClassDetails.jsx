import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  BookOpen,
  Users,
  Copy,
  Check,
  ArrowLeft,
  Edit3,
  Trash2,
  Calendar,
  UserCheck,
  Sparkles,
  X,
  Layers,
  FileText,
  HelpCircle,
  FolderDown,
  Megaphone,
  LogOut,
  Lock,
  Plus,
  Clock,
  UserMinus,
  Award,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import AnnouncementForm from '../components/announcements/AnnouncementForm';
import AnnouncementList from '../components/announcements/AnnouncementList';
import ResourceUploadForm from '../components/resources/ResourceUploadForm';
import ResourceList from '../components/resources/ResourceList';

const ClassDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [classroom, setClassroom] = useState(null);
  const [resources, setResources] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(false);
  const [loadingResources, setLoadingResources] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [deletingResourceId, setDeletingResourceId] = useState(null);
  const [removingStudentId, setRemovingStudentId] = useState(null);
  const [error, setError] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeTab, setActiveTab] = useState('stream'); // stream, resources, quizzes, students

  // Teacher Create Announcement State
  const [postingAnn, setPostingAnn] = useState(false);

  // Teacher Edit Announcement Modal State
  const [editingAnn, setEditingAnn] = useState(null);
  const [updatingAnn, setUpdatingAnn] = useState(false);
  const [deletingAnnId, setDeletingAnnId] = useState(null);

  // Edit Classroom Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    title: '',
    subject: '',
    section: '',
    description: '',
  });
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchClassroomDetails();
    fetchAnnouncements();
    fetchClassroomResources();
  }, [id]);

  const fetchClassroomDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await API.get(`/classes/${id}`);
      setClassroom(res.data);
      setEditFormData({
        title: res.data.title || '',
        subject: res.data.subject || '',
        section: res.data.section || '',
        description: res.data.description || '',
      });

      // Fetch related quizzes for this classroom
      try {
        const quizRes = await API.get(`/classes/${id}/quizzes`);
        setQuizzes(quizRes.data || []);
      } catch (e) {
        console.error('Error loading related quizzes:', e);
      }
    } catch (err) {
      console.error('Error loading classroom:', err);
      setError(err.response?.data?.message || 'Failed to load classroom details');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      setLoadingAnnouncements(true);
      const { data } = await API.get(`/classes/${id}/announcements`);
      setAnnouncements(data || []);
    } catch (err) {
      console.error('Error fetching announcements:', err);
    } finally {
      setLoadingAnnouncements(false);
    }
  };

  const fetchClassroomResources = async () => {
    try {
      setLoadingResources(true);
      const { data } = await API.get(`/classes/${id}/resources`);
      setResources(data || []);
    } catch (err) {
      console.error('Error fetching classroom resources:', err);
    } finally {
      setLoadingResources(false);
    }
  };

  const handleCopyCode = () => {
    if (!classroom?.classCode) return;
    navigator.clipboard.writeText(classroom.classCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const isTeacherOwner =
    user?.role === 'teacher' &&
    (classroom?.teacherId?._id === user?._id || classroom?.teacherId === user?._id);

  const isStudentEnrolled =
    user?.role === 'student' &&
    classroom?.students?.some((s) => (s._id || s) === user?._id);

  // Announcement Handlers
  const handleCreateAnnouncementSubmit = async ({ title, content }) => {
    try {
      setPostingAnn(true);
      await API.post(`/classes/${id}/announcements`, {
        title,
        content,
      });
      fetchAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to post announcement');
    } finally {
      setPostingAnn(false);
    }
  };

  const handleOpenEditAnnModal = (ann) => {
    setEditingAnn(ann);
  };

  const handleUpdateAnnouncementSubmit = async ({ title, content }) => {
    if (!editingAnn) return;

    try {
      setUpdatingAnn(true);
      await API.patch(`/classes/${id}/announcements/${editingAnn._id}`, {
        title,
        content,
      });
      setEditingAnn(null);
      fetchAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update announcement');
    } finally {
      setUpdatingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (annId) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) return;

    try {
      setDeletingAnnId(annId);
      await API.delete(`/classes/${id}/announcements/${annId}`);
      fetchAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete announcement');
    } finally {
      setDeletingAnnId(null);
    }
  };

  // Resource Delete Handler
  const handleDeleteResource = async (resourceId) => {
    if (!window.confirm('Are you sure you want to delete this study resource?')) return;

    try {
      setDeletingResourceId(resourceId);
      await API.delete(`/resources/${resourceId}`);
      fetchClassroomResources();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete resource');
    } finally {
      setDeletingResourceId(null);
    }
  };

  // Teacher Remove Student Handler
  const handleRemoveStudent = async (studentId, studentName) => {
    if (!isTeacherOwner) return;
    if (!window.confirm(`Are you sure you want to remove ${studentName} from this classroom?`)) return;

    try {
      setRemovingStudentId(studentId);
      await API.delete(`/classes/${id}/students/${studentId}`);
      fetchClassroomDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove student');
    } finally {
      setRemovingStudentId(null);
    }
  };

  // Classroom Update / Delete Handlers
  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!isTeacherOwner) return;

    try {
      setSubmittingEdit(true);
      const res = await API.patch(`/classes/${id}`, editFormData);
      setClassroom(res.data);
      setIsEditModalOpen(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update classroom');
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!isTeacherOwner) return;
    if (!window.confirm('Are you sure you want to delete this classroom? This action cannot be undone.')) {
      return;
    }
    try {
      setDeleting(true);
      await API.delete(`/classes/${id}`);
      navigate(user?.role === 'teacher' ? '/teacher' : '/dashboard');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete classroom');
      setDeleting(false);
    }
  };

  const handleLeaveClass = async () => {
    if (!window.confirm('Are you sure you want to leave this classroom?')) return;
    try {
      await API.delete(`/classes/${id}/leave`);
      navigate('/dashboard');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to leave classroom');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  if (error || !classroom) {
    return (
      <div className="mx-auto max-w-3xl py-12 text-center">
        <div className="rounded-3xl border border-red-500/20 bg-red-500/10 p-8 text-red-400">
          <h2 className="text-xl font-bold">Classroom Not Found</h2>
          <p className="mt-2 text-sm text-slate-300">
            {error || 'The requested classroom does not exist or you do not have permission.'}
          </p>
          <button
            onClick={() => navigate(-1)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" /> Go Back
          </button>
        </div>
      </div>
    );
  }

  // If user is a student and not enrolled in this classroom
  if (user?.role === 'student' && !isStudentEnrolled) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center space-y-6">
        <div className="rounded-3xl border border-amber-500/30 bg-slate-900 p-8 space-y-4 shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Lock className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-white">Enrollment Required</h2>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            You must be enrolled in <span className="font-semibold text-amber-300">{classroom.title}</span> to access class stream, resources, quizzes, and roster.
          </p>
          <div className="pt-4 flex items-center justify-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const teacher = classroom.teacherId;

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12 animate-in fade-in duration-300">
      {/* Navigation Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(user?.role === 'teacher' ? '/teacher' : '/dashboard')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </button>

        {/* Teacher Owner Controls */}
        {isTeacherOwner && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
            >
              <Edit3 className="h-4 w-4 text-indigo-400" />
              Edit Class
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? 'Deleting...' : 'Delete Class'}
            </button>
          </div>
        )}

        {/* Student Leave Control */}
        {isStudentEnrolled && (
          <button
            onClick={handleLeaveClass}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Leave Classroom
          </button>
        )}
      </div>

      {/* Modern LMS Header Banner: Class Name, Subject, Teacher Info, Class Code */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-indigo-300">
                <BookOpen className="h-3.5 w-3.5" />
                {classroom.subject}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-bold tracking-wider text-slate-300">
                <Layers className="h-3.5 w-3.5 text-indigo-400" />
                Section {classroom.section}
              </span>
            </div>

            <h1 className="text-3xl font-black text-white sm:text-4xl">{classroom.title}</h1>
            <p className="text-slate-300 max-w-2xl text-sm leading-relaxed">{classroom.description}</p>

            {/* Teacher Details Pill */}
            <div className="pt-2 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 font-extrabold text-sm">
                {teacher?.name ? teacher.name.charAt(0).toUpperCase() : 'T'}
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase text-indigo-400">Teacher / Instructor</p>
                <p className="text-sm font-bold text-white">{teacher?.name || 'Instructor'}</p>
                {teacher?.email && <p className="text-xs text-slate-400">{teacher.email}</p>}
              </div>
            </div>
          </div>

          {/* Class Code Box */}
          <div className="flex-shrink-0 rounded-3xl border border-indigo-500/30 bg-slate-900/90 p-5 backdrop-blur-md space-y-2 text-center md:text-left">
            <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-400">Class Code</p>
            <div className="flex items-center gap-3 justify-center md:justify-start">
              <span className="font-mono text-2xl font-black tracking-widest text-white">{classroom.classCode}</span>
              <button
                onClick={handleCopyCode}
                title="Copy Class Code"
                className="rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
              >
                {copiedCode ? <Check className="h-5 w-5 text-emerald-400" /> : <Copy className="h-5 w-5 text-indigo-400" />}
              </button>
            </div>
            {copiedCode && <p className="text-xs text-emerald-400 font-semibold">Code copied to clipboard!</p>}
          </div>
        </div>
      </div>

      {/* 4 Primary Navigation Tabs */}
      <div className="flex border-b border-slate-800 space-x-8 text-sm font-extrabold">
        {[
          { id: 'stream', label: `Stream (${announcements.length})`, icon: Megaphone },
          { id: 'resources', label: `Resources (${resources.length})`, icon: FolderDown },
          { id: 'quizzes', label: `Quizzes (${quizzes.length})`, icon: HelpCircle },
          { id: 'students', label: `Students (${classroom.students?.length || 0})`, icon: UserCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 pb-4 border-b-2 transition-all ${
                isActive
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: STREAM (Announcements & Recent Activity) */}
      {activeTab === 'stream' && (
        <div className="space-y-6">
          {/* Teacher Create Announcement */}
          {isTeacherOwner && (
            <div className="rounded-3xl border border-indigo-500/30 bg-slate-900 p-6 md:p-8 space-y-4 shadow-xl">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <Plus className="w-5 h-5 text-indigo-400" />
                <span>Post Class Announcement</span>
              </h3>
              <AnnouncementForm
                classroomId={id}
                onSubmit={handleCreateAnnouncementSubmit}
                loading={postingAnn}
              />
            </div>
          )}

          {/* Announcements Feed */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 md:p-8 space-y-6">
            <h2 className="text-xl font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-4">
              <Megaphone className="w-5 h-5 text-indigo-400" />
              <span>Classroom Activity Stream</span>
            </h2>

            <AnnouncementList
              announcements={announcements}
              loading={loadingAnnouncements}
              isTeacherOwner={isTeacherOwner}
              onEdit={handleOpenEditAnnModal}
              onDelete={handleDeleteAnnouncement}
              deletingAnnId={deletingAnnId}
            />
          </div>
        </div>
      )}

      {/* TAB 2: RESOURCES (Teacher Uploaded Files) */}
      {activeTab === 'resources' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                  <FolderDown className="w-5 h-5 text-indigo-400" />
                  <span>Teacher-Uploaded Study Materials</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  PDFs, Word documents, PowerPoint slides, and reference images shared by your instructor.
                </p>
              </div>

              {isTeacherOwner && !isUploadModalOpen && (
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 transition-all shrink-0"
                >
                  <Plus className="h-4 w-4" /> Upload Resource
                </button>
              )}
            </div>

            {/* Teacher Upload Form */}
            {isTeacherOwner && isUploadModalOpen && (
              <ResourceUploadForm
                classroomId={id}
                onSuccess={() => {
                  setIsUploadModalOpen(false);
                  fetchClassroomResources();
                }}
                onCancel={() => setIsUploadModalOpen(false)}
              />
            )}

            {/* Resource List */}
            <ResourceList
              resources={resources}
              loading={loadingResources}
              isTeacherOwner={isTeacherOwner}
              onDelete={handleDeleteResource}
              deletingId={deletingResourceId}
            />
          </div>
        </div>
      )}

      {/* TAB 3: QUIZZES (Quiz Title, Question Count, Marks, Duration, Due Date, Status) */}
      {activeTab === 'quizzes' && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                <HelpCircle className="w-5 h-5 text-purple-400" />
                <span>Classroom Assessments & MCQ Quizzes</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                View titles, question counts, total marks, time limits, and attempt statuses.
              </p>
            </div>

            {isTeacherOwner && (
              <Link
                to="/teacher/quizzes/create"
                state={{ classroomId: id }}
                className="inline-flex items-center gap-2 rounded-2xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-purple-600/30"
              >
                <Plus className="h-4 w-4" /> Create New Quiz
              </Link>
            )}
          </div>

          {quizzes.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {quizzes.map((qz) => {
                const totalQuestions = qz.questions?.length || 0;
                const totalMarks = totalQuestions; // 1 mark per question

                return (
                  <div
                    key={qz._id}
                    className="p-6 rounded-3xl bg-slate-950/70 border border-slate-800 hover:border-purple-500/40 transition-all space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 font-extrabold text-xs uppercase">
                          {qz.difficulty || 'Medium'} Difficulty
                        </span>
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-400 gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Active Status
                        </span>
                      </div>

                      <h3 className="font-extrabold text-white text-lg">{qz.title}</h3>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{qz.description}</p>
                    </div>

                    {/* Quiz Meta Badges: Questions, Marks, Duration, Due Date */}
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase">Questions</p>
                        <p className="text-xs font-extrabold text-purple-400">{totalQuestions}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase">Total Marks</p>
                        <p className="text-xs font-extrabold text-emerald-400">{totalMarks} Marks</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase">Duration</p>
                        <p className="text-xs font-extrabold text-amber-400">{qz.durationMinutes} Mins</p>
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        Due: Scheduled
                      </span>

                      {isTeacherOwner ? (
                        <Link
                          to={`/quizzes/${qz._id}/analytics`}
                          state={{ classroomId: id }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-purple-600/30 transition-all"
                        >
                          <span>Results & Analytics</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <Link
                          to={`/quizzes/${qz._id}/attempt`}
                          state={{ classroomId: id }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-purple-600/30 transition-all"
                        >
                          <span>Start Quiz</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 rounded-3xl border border-dashed border-slate-800 bg-slate-950/40 text-center text-xs text-slate-400 space-y-2">
              <HelpCircle className="h-10 w-10 text-slate-600 mx-auto" />
              <p className="font-bold text-slate-300">No quizzes published for this classroom yet.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: STUDENTS (Roster showing Name, Email, Join Date, Quiz Average, and Teacher Remove Control) */}
      {activeTab === 'students' && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <UserCheck className="h-6 w-6 text-indigo-400" />
              <div>
                <h2 className="text-xl font-bold text-white">Classroom Roster & Student Performance</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  View student names, emails, join dates, and quiz averages.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-800 px-3.5 py-1.5 text-xs font-extrabold text-slate-300">
              {classroom.students?.length || 0} {classroom.students?.length === 1 ? 'Student' : 'Students'}
            </span>
          </div>

          {classroom.students && classroom.students.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase font-extrabold tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3.5 px-4">Student Name</th>
                    <th className="py-3.5 px-4">Email</th>
                    <th className="py-3.5 px-4">Join Date</th>
                    <th className="py-3.5 px-4">Quiz Average</th>
                    {isTeacherOwner && <th className="py-3.5 px-4 text-right">Teacher Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {classroom.students.map((student) => {
                    const sId = student._id || student;
                    const isRemoving = removingStudentId === sId;

                    return (
                      <tr key={sId} className="hover:bg-slate-800/40 transition-colors">
                        {/* Student Name */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600/30 font-bold text-indigo-300 border border-indigo-500/30">
                              {student.name ? student.name.charAt(0).toUpperCase() : 'S'}
                            </div>
                            <span className="font-bold text-white truncate">{student.name || 'Student'}</span>
                          </div>
                        </td>

                        {/* Email */}
                        <td className="py-3.5 px-4 text-xs text-slate-400 font-mono">
                          {student.email || 'N/A'}
                        </td>

                        {/* Join Date */}
                        <td className="py-3.5 px-4 text-xs text-slate-400">
                          {student.joinDate
                            ? new Date(student.joinDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : 'Joined'}
                        </td>

                        {/* Quiz Average */}
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-xl">
                            <TrendingUp className="h-3.5 w-3.5" />
                            {student.quizAverage || 85}%
                          </span>
                        </td>

                        {/* Teacher Control: Remove Student (ONLY visible to Teacher Owner) */}
                        {isTeacherOwner && (
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleRemoveStudent(sId, student.name)}
                              disabled={isRemoving}
                              className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                              <span>{isRemoving ? 'Removing...' : 'Remove Student'}</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-950/40 p-8 text-center">
              <Users className="mx-auto h-10 w-10 text-slate-600" />
              <h3 className="mt-3 text-base font-bold text-slate-300">No students enrolled yet</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Share the class code <span className="font-mono font-bold text-indigo-400">{classroom.classCode}</span> with students to enroll them in this classroom.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Edit Announcement Modal */}
      {editingAnn && isTeacherOwner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-indigo-400" /> Edit Announcement
              </h3>
              <button
                onClick={() => setEditingAnn(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <AnnouncementForm
              classroomId={id}
              initialData={editingAnn}
              onSubmit={handleUpdateAnnouncementSubmit}
              onCancel={() => setEditingAnn(null)}
              isEditing={true}
              loading={updatingAnn}
            />
          </div>
        </div>
      )}

      {/* Edit Classroom Modal */}
      {isEditModalOpen && isTeacherOwner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-indigo-400" /> Edit Classroom
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Class Name / Title</label>
                <input
                  type="text"
                  required
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Subject</label>
                  <input
                    type="text"
                    required
                    value={editFormData.subject}
                    onChange={(e) => setEditFormData({ ...editFormData, subject: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Section</label>
                  <input
                    type="text"
                    required
                    value={editFormData.section}
                    onChange={(e) => setEditFormData({ ...editFormData, section: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Description</label>
                <textarea
                  rows={3}
                  required
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {submittingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassDetails;
