import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  FolderDown,
  Download,
  Star,
  Bookmark,
  ShieldAlert,
  ArrowLeft,
  MessageSquare,
  Send,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const ResourceDetails = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [userRating, setUserRating] = useState(5);
  const [reportReason, setReportReason] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);

  const fetchResourceDetails = async () => {
    try {
      const res = await API.get(`/resources/${id}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResourceDetails();
  }, [id]);

  const handleDownload = async () => {
    try {
      const { data: dlData } = await API.post(`/resources/${id}/download`);
      window.open(dlData.fileUrl, '_blank');
      fetchResourceDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRate = async (ratingVal) => {
    try {
      setUserRating(ratingVal);
      await API.post(`/resources/${id}/rate`, { rating: ratingVal });
      fetchResourceDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      await API.post(`/resources/${id}/comments`, { text: commentText });
      setCommentText('');
      fetchResourceDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    try {
      await API.post(`/resources/${id}/report`, { reason: reportReason });
      alert('Report submitted for admin review.');
      setShowReportModal(false);
      setReportReason('');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <LoadingSpinner text="Fetching document preview..." />;
  const resource = data?.resource || data;
  const comments = data?.comments || [];
  if (!resource || !resource._id) return <EmptyState title="Resource Not Found" description="This resource may have been deleted by moderator." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Link to="/resources" className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Resources
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Main Preview & Viewer */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <span className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-extrabold text-xs uppercase inline-flex items-center">
                  {resource.fileType === 'pdf' ? <FileText className="w-3.5 h-3.5 mr-1" /> : <ImageIcon className="w-3.5 h-3.5 mr-1" />}
                  {resource.fileType} • {resource.subject?.code}
                </span>
                <h1 className="text-2xl font-extrabold text-slate-100">{resource.title}</h1>
                <p className="text-xs text-slate-400">Topic: {resource.topic}</p>
              </div>

              <button
                onClick={handleDownload}
                className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center space-x-2 shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Download File</span>
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/50 p-4 rounded-2xl border border-slate-800/80">
              {resource.description}
            </p>

            {/* Document Viewer Frame */}
            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 min-h-[400px] flex items-center justify-center">
              {resource.fileType === 'image' ? (
                <img src={resource.fileUrl} alt={resource.title} className="w-full max-h-[600px] object-contain" />
              ) : (
                <iframe
                  src={resource.fileUrl}
                  title={resource.title}
                  className="w-full h-[550px] border-none"
                />
              )}
            </div>
          </div>

          {/* Comments Section */}
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
            <h3 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
              <MessageSquare className="w-5 h-5 text-indigo-400" />
              <span>Discussion & Feedback ({comments.length})</span>
            </h3>

            <form onSubmit={handleAddComment} className="flex gap-3">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Leave feedback or ask a question about this resource..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-md"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-4 pt-2">
              {comments.map((c) => (
                <div key={c._id} className="p-4 rounded-2xl bg-slate-800/50 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <img
                        src={c.author?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
                        alt="Avatar"
                        className="w-6 h-6 rounded-full"
                      />
                      <span className="font-bold text-slate-200">{c.author?.name}</span>
                    </div>
                    <span className="text-slate-500">{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-slate-300 pl-8">{c.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Metadata, Rating, Uploader Card */}
        <div className="space-y-6">
          {/* Rating Widget */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h4 className="font-bold text-slate-100 text-base">Rate This Resource</h4>
            <div className="flex items-center space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => handleRate(star)}
                  className="p-1 text-amber-400 hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= (userRating || Math.round(resource.ratingAverage))
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              Average Rating: <strong className="text-amber-400">{resource.ratingAverage || '5.0'} / 5.0</strong> ({resource.ratingCount} ratings)
            </p>
          </div>

          {/* Stats Card */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 text-sm">
            <h4 className="font-bold text-slate-100 text-base">Document Info</h4>
            <div className="space-y-2 text-slate-300">
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-500">Downloads</span>
                <span className="font-bold text-slate-200">{resource.downloadsCount}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-500">Uploaded On</span>
                <span className="font-bold text-slate-200">{new Date(resource.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-500">Subject Code</span>
                <span className="font-bold text-indigo-400">{resource.subject?.code}</span>
              </div>
            </div>

            <button
              onClick={() => setShowReportModal(true)}
              className="w-full py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 font-semibold text-xs flex items-center justify-center space-x-2 hover:bg-rose-500/20 transition-colors"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Report Inappropriate Resource</span>
            </button>
          </div>

          {/* Uploader Card */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 flex items-center space-x-4">
            <img
              src={resource.uploader?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
              alt="Uploader"
              className="w-12 h-12 rounded-full border border-slate-700"
            />
            <div>
              <p className="text-xs text-slate-400 uppercase font-semibold">Shared By</p>
              <h5 className="font-bold text-slate-100">{resource.uploader?.name}</h5>
              <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{resource.uploader?.bio}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-100">Report Resource</h3>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="State reason for report (e.g. copyright, spam, misleading)..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-sm"
            />
            <div className="flex justify-end space-x-2">
              <button onClick={() => setShowReportModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold">
                Cancel
              </button>
              <button onClick={handleReport} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold">
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourceDetails;
