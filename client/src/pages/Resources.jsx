import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FolderDown, Search, Plus, Star, Download, Bookmark, Tag, FileText, Image as ImageIcon } from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

const Resources = () => {
  const { user } = useAuth();
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [sort, setSort] = useState('latest');

  // Upload Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [topic, setTopic] = useState('General');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchResources = async () => {
    try {
      const { data } = await API.get(
        `/resources?search=${search}&subject=${subjectFilter}&sort=${sort}`
      );
      setResources(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchSubjectsList = async () => {
      try {
        const { data } = await API.get('/subjects');
        setSubjects(data);
        if (data.length > 0) setSelectedSubject(data[0]._id);
      } catch (e) {
        console.error(e);
      }
    };
    fetchSubjectsList();
  }, []);

  useEffect(() => {
    fetchResources();
  }, [search, subjectFilter, sort]);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) return alert('Please attach a PDF document or image file');

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('subject', selectedSubject);
      formData.append('topic', topic);
      formData.append('tags', tags);
      formData.append('file', file);

      await API.post('/resources', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      setTags('');
      setFile(null);
      fetchResources();
    } catch (err) {
      alert(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleBookmarkToggle = async (e, resourceId) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await API.post('/bookmarks/toggle', { itemType: 'Resource', itemRef: resourceId });
      alert('Bookmark updated!');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <LoadingSpinner text="Loading study resource hub..." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <FolderDown className="w-8 h-8 text-indigo-400" />
            <span>Resource Hub</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Access peer notes, PDFs, textbook summaries, and visual infographics.
          </p>
        </div>

        {(user?.role === 'teacher' || user?.role === 'admin') && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Study Resource</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or tags..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Subject Filter */}
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.code} - {sub.name}
              </option>
            ))}
          </select>

          {/* Sort Filter */}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-500"
          >
            <option value="latest">Latest Uploads</option>
            <option value="popular">Most Downloaded</option>
            <option value="top-rated">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Resources Cards Grid */}
      {resources.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resources.map((res) => (
            <Link
              key={res._id}
              to={`/resources/${res._id}`}
              className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all group flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-extrabold text-xs uppercase flex items-center space-x-1">
                    {res.fileType === 'pdf' ? <FileText className="w-3.5 h-3.5 mr-1" /> : <ImageIcon className="w-3.5 h-3.5 mr-1" />}
                    <span>{res.fileType}</span>
                  </span>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => handleBookmarkToggle(e, res._id)}
                      title="Bookmark Resource"
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-amber-400 transition-colors"
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-bold text-amber-400 flex items-center">
                      <Star className="w-3.5 h-3.5 fill-amber-400 mr-1" /> {res.ratingAverage || '5.0'}
                    </span>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-slate-100 group-hover:text-indigo-400 transition-colors line-clamp-2">
                  {res.title}
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{res.description}</p>
              </div>

              {/* Tags list */}
              {res.tags && res.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {res.tags.slice(0, 3).map((tag, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 text-[10px] font-medium">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center space-x-2">
                  <img
                    src={res.uploader?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
                    alt="Uploader"
                    className="w-5 h-5 rounded-full"
                  />
                  <span>{res.uploader?.name}</span>
                </div>
                <span className="font-semibold text-slate-300 flex items-center">
                  <Download className="w-3.5 h-3.5 mr-1" /> {res.downloadsCount}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No resources found"
          description="Try adjusting your search criteria or filters."
          actionText={(user?.role === 'teacher' || user?.role === 'admin') ? "Upload Study Resource" : undefined}
          onAction={(user?.role === 'teacher' || user?.role === 'admin') ? () => setIsModalOpen(true) : undefined}
        />
      )}

      {/* Modal for Uploading Resource */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Upload Study Resource">
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Resource Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Operating Systems Process Synchronization Notes"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 focus:outline-none focus:border-indigo-500 text-sm"
            >
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.code} - {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Topic / Chapter
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Memory Virtualization"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Tags (Comma separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Cheatsheet, Notes, Exam, Graphs"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Description
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what concepts this document or infographic covers..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Attach Document (PDF or Image)
            </label>
            <input
              type="file"
              required
              accept="application/pdf,image/*"
              onChange={(e) => setFile(e.target.files[0])}
              className="w-full text-sm text-slate-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 file:cursor-pointer cursor-pointer"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 disabled:opacity-50"
            >
              {uploading ? 'Uploading & Awarding XP...' : 'Upload (+25 XP)'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Resources;
