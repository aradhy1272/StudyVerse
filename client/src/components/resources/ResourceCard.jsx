import React from 'react';
import {
  FileText,
  FileCode,
  Image,
  Download,
  Trash2,
  ExternalLink,
  Clock,
  HardDrive,
  FileSpreadsheet,
  Presentation,
} from 'lucide-react';
import API from '../../services/api';

const ResourceCard = ({
  resource,
  isTeacherOwner = false,
  onDelete,
  isDeleting = false,
}) => {
  if (!resource) return null;

  const {
    _id,
    title,
    description,
    fileUrl,
    fileType = 'pdf',
    fileSize = 0,
    fileName,
    uploadedBy,
    uploader,
    createdAt,
    downloadsCount = 0,
  } = resource;

  const author = uploadedBy || uploader;
  const authorName = author?.name || 'Instructor';

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getFileBadgeDetails = (type, name) => {
    const ext = (type || name?.split('.').pop() || '').toLowerCase();

    if (ext.includes('pdf')) {
      return {
        label: 'PDF',
        bgColor: 'bg-red-500/10',
        borderColor: 'border-red-500/30',
        textColor: 'text-red-400',
        icon: FileText,
      };
    }
    if (ext.includes('doc')) {
      return {
        label: ext.toUpperCase(),
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-blue-500/30',
        textColor: 'text-blue-400',
        icon: FileText,
      };
    }
    if (ext.includes('ppt')) {
      return {
        label: ext.toUpperCase(),
        bgColor: 'bg-amber-500/10',
        borderColor: 'border-amber-500/30',
        textColor: 'text-amber-400',
        icon: Presentation,
      };
    }
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'image'].some((t) => ext.includes(t))) {
      return {
        label: 'IMAGE',
        bgColor: 'bg-purple-500/10',
        borderColor: 'border-purple-500/30',
        textColor: 'text-purple-400',
        icon: Image,
      };
    }

    return {
      label: ext.toUpperCase() || 'FILE',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/30',
      textColor: 'text-indigo-400',
      icon: FileText,
    };
  };

  const badge = getFileBadgeDetails(fileType, fileName);
  const BadgeIcon = badge.icon;

  const handleDownload = async () => {
    try {
      await API.post(`/resources/${_id}/download`);
    } catch (err) {
      console.error('Error tracking download count:', err);
    }
    // Open file URL in new tab or download
    window.open(fileUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/80 p-6 shadow-md transition-all hover:border-indigo-500/40 hover:bg-slate-900/90 space-y-4">
      {/* Card Header & Type Badge */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${badge.bgColor} ${badge.borderColor} ${badge.textColor} font-bold text-xs shadow-sm`}>
            <BadgeIcon className="h-6 w-6" />
          </div>
          <div>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider ${badge.bgColor} ${badge.borderColor} ${badge.textColor}`}>
              {badge.label}
            </span>
            <div className="mt-1 flex items-center space-x-2 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3 text-slate-500" />
                {new Date(createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
              {fileSize > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <HardDrive className="h-3 w-3 text-slate-500" />
                    {formatFileSize(fileSize)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Delete button for Teacher Owner */}
        {isTeacherOwner && (
          <button
            onClick={() => onDelete && onDelete(_id)}
            disabled={isDeleting}
            title="Delete Resource"
            className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-colors disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="space-y-2 pt-1">
        <h3 className="text-base font-extrabold text-white tracking-tight group-hover:text-indigo-300 transition-colors">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {/* Footer Info & Download Action */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
        <div className="text-xs text-slate-400">
          Uploaded by <span className="font-semibold text-slate-200">{authorName}</span>
        </div>

        <button
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-600/20 px-3.5 py-2 text-xs font-bold text-indigo-300 hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Open / Download</span>
        </button>
      </div>
    </div>
  );
};

export default ResourceCard;
