import React, { useState, useEffect } from 'react';
import { Send, Edit3, X, AlertCircle } from 'lucide-react';

const AnnouncementForm = ({
  classroomId,
  initialData = null,
  onSubmit,
  onCancel,
  isEditing = false,
  loading = false,
}) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [content, setContent] = useState(initialData?.content || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setContent(initialData.content || '');
    }
  }, [initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || !trimmedContent) {
      setError('Please provide both a headline title and announcement content.');
      return;
    }

    try {
      await onSubmit({
        classroomId,
        title: trimmedTitle,
        content: trimmedContent,
      });
      if (!isEditing) {
        setTitle('');
        setContent('');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save announcement');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
          Announcement Title / Headline
        </label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Midterm Exam Schedule & Room Assignments"
          className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
        />
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
          Content / Details
        </label>
        <textarea
          required
          rows={isEditing ? 4 : 3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your detailed announcement message for the class..."
          className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none transition-colors"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        {isEditing && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
            <span>Cancel</span>
          </button>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 disabled:opacity-50 transition-all transform active:scale-95"
        >
          {isEditing ? <Edit3 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          <span>{loading ? (isEditing ? 'Saving...' : 'Posting...') : isEditing ? 'Save Changes' : 'Post Announcement'}</span>
        </button>
      </div>
    </form>
  );
};

export default AnnouncementForm;
