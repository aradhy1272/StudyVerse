import React from 'react';
import { FolderDown } from 'lucide-react';
import ResourceCard from './ResourceCard';

const ResourceList = ({
  resources = [],
  loading = false,
  isTeacherOwner = false,
  onDelete,
  deletingId = null,
}) => {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="h-12 w-12 rounded-2xl bg-slate-800" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-1/3 rounded bg-slate-800" />
                <div className="h-2 w-1/4 rounded bg-slate-800" />
              </div>
            </div>
            <div className="h-4 w-3/4 rounded bg-slate-800" />
            <div className="h-3 w-full rounded bg-slate-800" />
          </div>
        ))}
      </div>
    );
  }

  if (!resources || resources.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 p-8 text-center">
        <FolderDown className="mx-auto h-10 w-10 text-slate-600" />
        <h3 className="mt-3 text-base font-bold text-slate-300">No resources shared yet</h3>
        <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
          {isTeacherOwner
            ? 'Upload lecture notes, assignment PDFs, presentation slides, or reference documents for your class.'
            : 'Your instructor has not shared any study resources in this classroom yet.'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {resources.map((res) => (
        <ResourceCard
          key={res._id}
          resource={res}
          isTeacherOwner={isTeacherOwner}
          onDelete={onDelete}
          isDeleting={deletingId === res._id}
        />
      ))}
    </div>
  );
};

export default ResourceList;
