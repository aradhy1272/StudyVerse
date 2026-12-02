import React, { useState } from 'react';
import { UploadCloud, FileText, Image, FileCode, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import API from '../../services/api';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  'svg',
];

const ResourceUploadForm = ({ classroomId, onSuccess, onCancel }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const validateFile = (selectedFile) => {
    if (!selectedFile) return 'Please select a file to upload.';

    // Size validation
    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      const fileSizeMB = (selectedFile.size / (1024 * 1024)).toFixed(1);
      return `File size (${fileSizeMB} MB) exceeds the maximum allowed size of 25 MB.`;
    }

    // Type validation
    const ext = selectedFile.name.split('.').pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return `Unsupported file extension .${ext}. Please upload PDF, DOC/DOCX, PPT/PPTX, or Image files.`;
    }

    return '';
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setError('');
    setFileError('');

    if (selectedFile) {
      const validationErr = validateFile(selectedFile);
      if (validationErr) {
        setFileError(validationErr);
        setFile(null);
        e.target.value = null;
      } else {
        setFile(selectedFile);
        if (!title) {
          // Auto-fill title with original filename without extension
          const nameWithoutExt = selectedFile.name.substring(0, selectedFile.name.lastIndexOf('.'));
          setTitle(nameWithoutExt);
        }
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFileError('');

    if (!title.trim()) {
      setError('Please provide a resource title.');
      return;
    }

    if (!file) {
      setFileError('Please select a resource file to upload.');
      return;
    }

    const validationErr = validateFile(file);
    if (validationErr) {
      setFileError(validationErr);
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('classroomId', classroomId);
    formData.append('file', file);

    try {
      setLoading(true);
      setUploadProgress(0);

      const response = await API.post('/resources', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percentCompleted);
          }
        },
      });

      if (onSuccess) {
        onSuccess(response.data);
      }
    } catch (err) {
      console.error('Error uploading resource:', err);
      setError(err.response?.data?.message || 'Failed to upload resource. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl border border-indigo-500/30 bg-slate-900 p-6 md:p-8 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <UploadCloud className="h-5 w-5 text-indigo-400" /> Upload Class Resource
        </h3>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* File Drop / Selection Area */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          Resource File (PDF, DOC/DOCX, PPT/PPTX, Image — Max 25MB)
        </label>

        <div className="relative rounded-2xl border-2 border-dashed border-slate-800 bg-slate-950/60 p-6 text-center hover:border-indigo-500/50 transition-colors">
          <input
            type="file"
            required
            accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.webp,.svg"
            onChange={handleFileChange}
            disabled={loading}
            className="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />

          {file ? (
            <div className="flex items-center justify-between p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-left">
              <div className="flex items-center space-x-3 overflow-hidden">
                <FileText className="h-8 w-8 text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{file.name}</p>
                  <p className="text-xs text-indigo-300 font-semibold">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <span className="flex items-center text-xs font-bold text-emerald-400 shrink-0 gap-1">
                <CheckCircle2 className="h-4 w-4" /> Ready
              </span>
            </div>
          ) : (
            <div className="space-y-2 pointer-events-none">
              <UploadCloud className="mx-auto h-10 w-10 text-slate-500" />
              <p className="text-sm font-bold text-slate-300">
                Click to browse or drop file here
              </p>
              <p className="text-xs text-slate-500">
                Supports PDF, DOC/DOCX, PPT/PPTX, JPG, PNG, WEBP up to 25MB
              </p>
            </div>
          )}
        </div>

        {fileError && (
          <p className="mt-2 text-xs font-semibold text-red-400 flex items-center gap-1">
            <AlertCircle className="h-3.5 w-3.5" /> {fileError}
          </p>
        )}
      </div>

      {/* Resource Title Input */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
          Resource Title / Name
        </label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Chapter 4 Lecture Slides - Operating Systems"
          className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {/* Resource Description Input */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
          Description (Optional)
        </label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief summary of what this document or slides cover..."
          className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
        />
      </div>

      {/* Upload Progress Bar */}
      {loading && (
        <div className="space-y-2 pt-2">
          <div className="flex justify-between text-xs font-bold text-indigo-300">
            <span>Uploading to Cloudinary...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300 ease-out"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading || !file}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 disabled:opacity-50 transition-all"
        >
          <UploadCloud className="h-4 w-4" />
          <span>{loading ? `Uploading (${uploadProgress}%)` : 'Upload Resource'}</span>
        </button>
      </div>
    </form>
  );
};

export default ResourceUploadForm;
