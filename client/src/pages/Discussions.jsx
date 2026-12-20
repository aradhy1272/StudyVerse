import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Search, Plus, ThumbsUp, Eye, CheckCircle2 } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

const Discussions = () => {
  const [questions, setQuestions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [filter, setFilter] = useState('all'); // all, solved, unanswered

  // Post Question Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [topic, setTopic] = useState('General');
  const [tags, setTags] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchQuestions = async () => {
    try {
      const { data } = await API.get(
        `/questions?search=${search}&subject=${subjectFilter}&filter=${filter}`
      );
      setQuestions(data);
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
    fetchQuestions();
  }, [search, subjectFilter, filter]);

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await API.post('/questions', {
        title,
        body,
        subject: selectedSubject,
        topic,
        tags,
      });

      setIsModalOpen(false);
      setTitle('');
      setBody('');
      setTags('');
      fetchQuestions();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to post question');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading Q&A discussion forum..." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <MessageSquare className="w-8 h-8 text-indigo-400" />
            <span>Peer Discussion Forum</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Ask technical questions, help peers with step-by-step answers, and earn XP.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Ask Question (+10 XP)</span>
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
            placeholder="Search discussion threads..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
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

          <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-xl">
            {['all', 'solved', 'unanswered'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                  filter === f ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Questions Thread List */}
      {questions.length > 0 ? (
        <div className="space-y-4">
          {questions.map((q) => (
            <Link
              key={q._id}
              to={`/discussions/${q._id}`}
              className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center space-x-3">
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-extrabold">
                    {q.subject?.code}
                  </span>
                  {q.bestAnswer && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Best Answer Selected
                    </span>
                  )}
                  <span className="text-xs text-slate-500">Topic: {q.topic}</span>
                </div>

                <h3 className="text-xl font-bold text-slate-100 group-hover:text-indigo-400 transition-colors truncate">
                  {q.title}
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{q.body}</p>

                <div className="flex items-center space-x-4 pt-2 text-xs text-slate-500">
                  <div className="flex items-center space-x-1.5">
                    <img
                      src={q.author?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
                      alt="Author"
                      className="w-5 h-5 rounded-full"
                    />
                    <span>{q.author?.name}</span>
                  </div>
                  <span>Asked {new Date(q.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Stats Counters */}
              <div className="flex md:flex-col items-center justify-end space-x-4 md:space-x-0 md:space-y-2 text-right shrink-0 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-6">
                <span className="px-4 py-2 rounded-2xl bg-slate-800 text-indigo-300 font-bold text-xs block">
                  {q.answersCount} Answers
                </span>
                <span className="text-xs text-slate-500 flex items-center">
                  <Eye className="w-3.5 h-3.5 mr-1" /> {q.views} Views
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No questions found"
          description="Have a study question or curiosity? Start a thread to get step-by-step help."
          actionText="Ask Question"
          onAction={() => setIsModalOpen(true)}
        />
      )}

      {/* Post Question Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Ask Question (+10 XP)">
        <form onSubmit={handlePostSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Question Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. How does Floyd buildHeap run in O(N) time complexity?"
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
              Topic / Tag
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Heaps, Process Sync, SQL"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Question Description & Context
            </label>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Describe your question in detail, including code snippets or assumptions..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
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
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 disabled:opacity-50"
            >
              {submitting ? 'Posting...' : 'Post Question (+10 XP)'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Discussions;
