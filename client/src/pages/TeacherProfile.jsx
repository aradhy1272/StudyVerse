import React, { useState, useEffect } from 'react';
import { User, Mail, Shield, Building, Award, Check, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TeacherProfile = () => {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '',
    department: '',
    designation: '',
    bio: '',
    avatar: '',
  });

  useEffect(() => {
    fetchTeacherProfile();
  }, []);

  const fetchTeacherProfile = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/teacher/profile');
      setProfile(data);
      setFormData({
        name: data.name || '',
        email: data.email || '',
        role: data.role || 'teacher',
        department: data.department || '',
        designation: data.designation || 'Instructor / Professor',
        bio: data.bio || '',
        avatar: data.avatar || '',
      });
    } catch (err) {
      console.error('Error loading teacher profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    try {
      setSubmitting(true);
      const { data } = await API.patch('/teacher/profile', {
        name: formData.name,
        department: formData.department,
        designation: formData.designation,
        bio: formData.bio,
        avatar: formData.avatar,
      });

      if (setUser) setUser(data);
      setMessage({ type: 'success', text: 'Teacher profile updated successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update profile' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading instructor profile details..." />;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
          <User className="w-8 h-8 text-indigo-400" />
          <span>Instructor Profile</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Manage your official teacher identity, academic department, and professional bio.
        </p>
      </div>

      {/* Profile Card */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-6 shadow-xl">
        <div className="flex items-center space-x-4 border-b border-slate-800 pb-6">
          <img
            src={formData.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Teacher'}
            alt="Avatar"
            className="w-16 h-16 rounded-full border-2 border-indigo-500/40 bg-slate-800"
          />
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-white">{formData.name}</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-[10px] font-extrabold uppercase">
                <Sparkles className="w-3 h-3" /> Teacher Role
              </span>
            </div>
            <p className="text-xs text-slate-400">{formData.email}</p>
          </div>
        </div>

        {message.text && (
          <div
            className={`p-4 rounded-2xl text-xs font-bold ${
              message.type === 'success'
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                : 'bg-red-500/10 border border-red-500/30 text-red-400'
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Email Address (Read-Only)
              </label>
              <input
                type="email"
                disabled
                value={formData.email}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/50 border border-slate-800 text-slate-500 text-sm cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Academic Department
              </label>
              <input
                type="text"
                placeholder="e.g. Computer Science & Engineering"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Designation / Title
              </label>
              <input
                type="text"
                placeholder="e.g. Assistant Professor"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Avatar Image URL
            </label>
            <input
              type="text"
              value={formData.avatar}
              onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
              placeholder="https://api.dicebear.com/7.x/avataaars/svg?seed=Teacher"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Professional Bio
            </label>
            <textarea
              rows={3}
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Share your academic background and teaching interests..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-indigo-500 focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Account Role (Protected)
            </label>
            <div className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-950/50 border border-slate-800 text-slate-400 text-sm">
              <Shield className="w-4 h-4 text-indigo-400" />
              <span className="font-bold capitalize">{formData.role}</span>
              <span className="text-xs text-slate-500 ml-auto">(Cannot be modified from frontend)</span>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-800">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 disabled:opacity-50 flex items-center space-x-2"
            >
              <Check className="w-4 h-4" />
              <span>{submitting ? 'Updating Profile...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TeacherProfile;
