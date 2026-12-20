import React from 'react';
import { Clock, Edit3, Trash2, ShieldCheck, User } from 'lucide-react';

const AnnouncementCard = ({
  announcement,
  isTeacherOwner = false,
  onEdit,
  onDelete,
  isDeleting = false,
}) => {
  if (!announcement) return null;

  const author = announcement.teacherId;
  const authorName = author?.name || 'Instructor';
  const authorAvatar = author?.avatar;
  const initial = authorName ? authorName.charAt(0).toUpperCase() : 'T';

  const createdDate = new Date(announcement.createdAt);
  const updatedDate = announcement.updatedAt ? new Date(announcement.updatedAt) : null;
  const isEdited = updatedDate && updatedDate.getTime() - createdDate.getTime() > 1000;

  const formatDate = (date) => {
    if (!date || isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="group relative rounded-2xl border border-slate-800 bg-slate-950/80 p-6 shadow-md transition-all hover:border-indigo-500/40 hover:bg-slate-900/90 space-y-4">
      {/* Top Header Row: Author Info & Controls */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center space-x-3">
          {authorAvatar ? (
            <img
              src={authorAvatar}
              alt={authorName}
              className="h-10 w-10 rounded-full border border-indigo-500/30 object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-indigo-500/30 bg-indigo-600/30 font-bold text-indigo-300 text-sm">
              {initial}
            </div>
          )}

          <div>
            <div className="flex items-center space-x-2">
              <h4 className="text-sm font-bold text-slate-100">{authorName}</h4>
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-400">
                <ShieldCheck className="h-3 w-3" /> Instructor
              </span>
            </div>

            <div className="mt-0.5 flex items-center space-x-2 text-xs text-slate-400">
              <span className="flex items-center space-x-1">
                <Clock className="h-3 w-3 text-slate-500" />
                <span>{formatDate(createdDate)}</span>
              </span>
              {isEdited && (
                <span className="text-[11px] italic text-slate-500">
                  (Edited {formatDate(updatedDate)})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls for Classroom Teacher */}
        {isTeacherOwner && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onEdit && onEdit(announcement)}
              title="Edit Announcement"
              className="rounded-lg bg-slate-800 p-2 text-slate-300 transition-colors hover:bg-slate-700 hover:text-indigo-400"
            >
              <Edit3 className="h-4 w-4" />
            </button>

            <button
              onClick={() => onDelete && onDelete(announcement._id)}
              disabled={isDeleting}
              title="Delete Announcement"
              className="rounded-lg bg-slate-800 p-2 text-slate-300 transition-colors hover:bg-red-500/20 hover:text-red-400 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="space-y-2 pt-1 border-t border-slate-800/60">
        <h3 className="text-base font-extrabold text-white tracking-tight">{announcement.title}</h3>
        <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
          {announcement.content}
        </p>
      </div>
    </div>
  );
};

export default AnnouncementCard;
