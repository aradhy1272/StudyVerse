import React from 'react';
import { Megaphone } from 'lucide-react';
import AnnouncementCard from './AnnouncementCard';

const AnnouncementList = ({
  announcements = [],
  loading = false,
  isTeacherOwner = false,
  onEdit,
  onDelete,
  deletingAnnId = null,
}) => {
  if (loading) {
    return (
      <div className="space-y-4 py-6">
        {[1, 2].map((i) => (
          <div key={i} className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 rounded-full bg-slate-800" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-1/4 rounded bg-slate-800" />
                <div className="h-2 w-1/6 rounded bg-slate-800" />
              </div>
            </div>
            <div className="h-4 w-1/2 rounded bg-slate-800" />
            <div className="h-3 w-full rounded bg-slate-800" />
          </div>
        ))}
      </div>
    );
  }

  if (!announcements || announcements.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 p-8 text-center">
        <Megaphone className="mx-auto h-10 w-10 text-slate-600" />
        <h3 className="mt-3 text-base font-bold text-slate-300">
          {isTeacherOwner ? 'No announcements yet.' : 'No announcements have been posted yet.'}
        </h3>
        <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
          {isTeacherOwner
            ? 'Post an announcement above to share class updates, assignments, or news with your students.'
            : 'Check back later for updates from your instructor.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {announcements.map((ann) => (
        <AnnouncementCard
          key={ann._id}
          announcement={ann}
          isTeacherOwner={isTeacherOwner}
          onEdit={onEdit}
          onDelete={onDelete}
          isDeleting={deletingAnnId === ann._id}
        />
      ))}
    </div>
  );
};

export default AnnouncementList;
