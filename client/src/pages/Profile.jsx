import React, { useState } from 'react';
import { User, Trophy, Zap, Award, Edit3, Target, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';
import Modal from '../components/common/Modal';

const Profile = () => {
  const { user, updateProfileState } = useAuth();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [studyGoal, setStudyGoal] = useState(user?.studyGoal || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { data } = await API.put('/auth/profile', {
        name,
        bio,
        studyGoal,
        avatar,
      });

      updateProfileState(data);
      setIsModalOpen(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Profile update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Header Profile Card */}
      <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 text-center sm:text-left">
          <img
            src={user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
            alt="Profile Avatar"
            className="w-24 h-24 rounded-full border-4 border-indigo-500/30 bg-slate-800 shadow-xl"
          />

          <div className="space-y-2 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-100">{user?.name}</h1>
                <p className="text-xs text-indigo-400 font-bold uppercase tracking-wider capitalize">
                  {user?.role || 'Student'} Member
                </p>
              </div>

              <button
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors self-center sm:self-auto"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
            </div>

            <p className="text-sm text-slate-300 max-w-xl">{user?.bio}</p>

            <div className="pt-2 flex items-center space-x-4 text-xs font-bold">
              <span className="flex items-center text-amber-400">
                <Trophy className="w-4 h-4 mr-1" /> {user?.totalXP || 0} Total XP
              </span>
              <span className="flex items-center text-amber-500">
                <Zap className="w-4 h-4 mr-1 fill-amber-400" /> {user?.streak || 1} Days Streak
              </span>
            </div>
          </div>
        </div>

        {/* Study Goal Banner */}
        <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/20 flex items-start space-x-3">
          <Target className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Current Target Study Goal</p>
            <p className="text-sm text-slate-200 font-medium mt-0.5">{user?.studyGoal || 'Set your study goal in profile settings.'}</p>
          </div>
        </div>
      </div>

      {/* Badges Section */}
      <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
        <h3 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
          <Award className="w-6 h-6 text-amber-400" />
          <span>Unlocked Milestone Badges</span>
        </h3>

        {user?.badges && user.badges.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {user.badges.map((badge) => (
              <div key={badge._id} className="p-4 rounded-2xl bg-slate-800/60 border border-amber-500/20 flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200 text-sm">{badge.name}</h4>
                  <p className="text-[11px] text-slate-400">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No badges unlocked yet. Keep taking quizzes & answering questions to unlock badges.</p>
        )}
      </div>

      {/* Edit Profile Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Edit Profile Details">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Avatar Image Seed URL
            </label>
            <input
              type="text"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              placeholder="https://api.dicebear.com/7.x/avataaars/svg?seed=Alex"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Personal Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell your peers about your major and interests..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Target Study Goal
            </label>
            <input
              type="text"
              value={studyGoal}
              onChange={(e) => setStudyGoal(e.target.value)}
              placeholder="e.g. Master algorithms & maintain 5-day study streak"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Profile;
