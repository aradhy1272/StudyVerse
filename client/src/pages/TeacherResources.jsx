import React, { useState, useEffect } from 'react';
import {
  FolderDown,
  Plus,
  Search,
  FileText,
  Image as ImageIcon,
  ExternalLink,
  Trash2,
  School,
  X,
} from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ResourceUploadForm from '../components/resources/ResourceUploadForm';

const TeacherResources = () => {
  const [resources, setResources] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  useEffect(() => {
    fetchResourcesData();
  }, []);

  const fetchResourcesData = async () => {
    try {
      setLoading(true);
      const [resData, classData] = await Promise.all([
        API.get('/teacher/resources').catch(() => ({ data: [] })),
        API.get('/teacher/classes').catch(() => ({ data: [] })),
      ]);

      setResources(resData.data || []);
      setClassrooms(classData.data || []);
    } catch (err) {
      console.error('Error fetching resources data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteResource = async (resourceId, resourceTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${resourceTitle}"?`)) return;

    try {
      setDeletingId(resourceId);
      await API.delete(`/resources/${resourceId}`);
      fetchResourcesData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete resource');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredResources = resources.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      (r.description && r.description.toLowerCase().includes(search.toLowerCase()));

    const matchesClass = !classFilter || String(r.classroomId?._id || r.classroomId) === String(classFilter);

    return matchesSearch && matchesClass;
  });

  if (loading) {
    return <LoadingSpinner text="Loading study resources..." />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <FolderDown className="w-8 h-8 text-indigo-400" />
            <span>Study Resources Manager</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Upload and share PDFs, lecture notes, PowerPoint slides, and reference images with your classes.
          </p>
        </div>

        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Resource</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources by title or description..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-500 w-full md:w-auto"
          >
            <option value="">All Classrooms</option>
            {classrooms.map((cls) => (
              <option key={cls._id} value={cls._id}>
                {cls.title} (Sec {cls.section})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Resources Table */}
      {filteredResources.length > 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase font-extrabold tracking-wider text-slate-400">
                <tr>
                  <th className="py-4 px-6">Resource Title</th>
                  <th className="py-4 px-6">Classroom</th>
                  <th className="py-4 px-6">File Type</th>
                  <th className="py-4 px-6">Uploaded Date</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredResources.map((res) => {
                  const isDeleting = deletingId === res._id;
                  const isImage = ['image', 'png', 'jpg', 'jpeg'].includes(res.fileType?.toLowerCase());

                  return (
                    <tr key={res._id} className="hover:bg-slate-800/40 transition-colors">
                      {/* Title & Description */}
                      <td className="py-4 px-6">
                        <div className="space-y-0.5">
                          <p className="font-bold text-white leading-snug">{res.title}</p>
                          {res.description && (
                            <p className="text-xs text-slate-400 line-clamp-1 max-w-md">{res.description}</p>
                          )}
                        </div>
                      </td>

                      {/* Classroom */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                          <School className="w-4 h-4 text-indigo-400" />
                          <span className="font-bold text-slate-200">{res.classroomId?.title || 'General'}</span>
                        </div>
                      </td>

                      {/* File Type Badge */}
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-extrabold text-xs uppercase">
                          {isImage ? <ImageIcon className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                          {res.fileType || 'PDF'}
                        </span>
                      </td>

                      {/* Upload Date */}
                      <td className="py-4 px-6 text-xs text-slate-400">
                        {new Date(res.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <a
                            href={res.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open</span>
                          </a>
                          <button
                            onClick={() => handleDeleteResource(res._id, res.title)}
                            disabled={isDeleting}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center space-y-4">
          <FolderDown className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="text-lg font-bold text-white">No resources uploaded yet.</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Upload educational PDFs, lecture slides, and notes for your students.
          </p>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/30"
          >
            <Plus className="h-4 w-4" /> Upload Resource
          </button>
        </div>
      )}

      {/* Modal: Upload Resource */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-slate-900 p-2 shadow-2xl">
            <ResourceUploadForm
              classroomId={classrooms[0]?._id}
              onSuccess={() => {
                setIsUploadModalOpen(false);
                fetchResourcesData();
              }}
              onCancel={() => setIsUploadModalOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherResources;
