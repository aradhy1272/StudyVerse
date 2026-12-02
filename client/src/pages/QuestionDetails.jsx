import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  CheckCircle2,
  Send,
  ArrowLeft,
  ShieldAlert,
  Award,
  Zap,
} from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const QuestionDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();

  const [thread, setThread] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answerBody, setAnswerBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchQuestionThread = async () => {
    try {
      const { data } = await API.get(`/questions/${id}`);
      setThread(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestionThread();
  }, [id]);

  const handleVoteQuestion = async (type) => {
    try {
      await API.post(`/questions/${id}/vote`, { type });
      fetchQuestionThread();
    } catch (err) {
      console.error(err);
    }
  };

  const handleVoteAnswer = async (answerId, type) => {
    try {
      await API.post(`/questions/${id}/answers/${answerId}/vote`, { type });
      fetchQuestionThread();
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostAnswer = async (e) => {
    e.preventDefault();
    if (!answerBody.trim()) return;

    setSubmitting(true);
    try {
      await API.post(`/questions/${id}/answers`, { body: answerBody });
      setAnswerBody('');
      fetchQuestionThread();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to post answer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkBestAnswer = async (answerId) => {
    try {
      await API.patch(`/questions/${id}/answers/${answerId}/best`);
      fetchQuestionThread();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  if (loading) return <LoadingSpinner text="Loading discussion thread..." />;
  if (!thread || !thread.question) return <EmptyState title="Question Thread Not Found" description="This question may have been removed." />;

  const { question, answers } = thread;
  const isQuestionAuthor = question.author?._id === user?._id || user?.role === 'admin';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Link to="/discussions" className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Q&A Discussions
      </Link>

      {/* Main Question Card */}
      <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-extrabold text-xs">
                {question.subject?.code}
              </span>
              <span className="text-xs text-slate-400">Topic: {question.topic}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-100">{question.title}</h1>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => handleVoteQuestion('upvote')}
              className={`p-2.5 rounded-xl border flex items-center space-x-1.5 text-xs font-bold transition-all ${
                question.upvotes?.includes(user?._id)
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <ThumbsUp className="w-4 h-4" />
              <span>{question.upvotes?.length || 0}</span>
            </button>
            <button
              onClick={() => handleVoteQuestion('downvote')}
              className={`p-2.5 rounded-xl border flex items-center space-x-1.5 text-xs font-bold transition-all ${
                question.downvotes?.includes(user?._id)
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <ThumbsDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-sm text-slate-200 leading-relaxed whitespace-pre-line font-mono">
          {question.body}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400">
          <div className="flex items-center space-x-2">
            <img
              src={question.author?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
              alt="Author"
              className="w-6 h-6 rounded-full"
            />
            <span className="font-semibold text-slate-300">{question.author?.name}</span>
            <span>• Asked {new Date(question.createdAt).toLocaleDateString()}</span>
          </div>
          <span>{question.views} Views</span>
        </div>
      </div>

      {/* Answer Submission Box */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="font-bold text-slate-100 text-base flex items-center space-x-2">
          <Send className="w-4 h-4 text-indigo-400" />
          <span>Your Answer (+15 XP)</span>
        </h3>

        <form onSubmit={handlePostAnswer} className="space-y-4">
          <textarea
            required
            rows={4}
            value={answerBody}
            onChange={(e) => setAnswerBody(e.target.value)}
            placeholder="Write a clear, detailed step-by-step solution or explanation..."
            className="w-full px-4 py-3 rounded-2xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center space-x-2 disabled:opacity-50"
            >
              <span>{submitting ? 'Posting Answer...' : 'Post Answer (+15 XP)'}</span>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Answers Feed */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-slate-100">
          Answers & Explanations ({answers.length})
        </h3>

        {answers.length > 0 ? (
          answers.map((ans) => (
            <div
              key={ans._id}
              className={`p-6 rounded-3xl border transition-all space-y-4 ${
                ans.isBestAnswer
                  ? 'bg-emerald-950/20 border-emerald-500/40 ring-1 ring-emerald-500/30'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              {/* Answer Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img
                    src={ans.author?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
                    alt="Author"
                    className="w-8 h-8 rounded-full border border-slate-700"
                  />
                  <div>
                    <h5 className="font-bold text-slate-200 text-sm flex items-center space-x-2">
                      <span>{ans.author?.name}</span>
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 text-[10px]">
                        {ans.author?.totalXP || 0} XP
                      </span>
                    </h5>
                    <span className="text-[11px] text-slate-500">
                      Answered {new Date(ans.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  {ans.isBestAnswer && (
                    <span className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-extrabold text-xs flex items-center">
                      <Award className="w-4 h-4 mr-1 text-emerald-400" /> Best Answer Selected
                    </span>
                  )}

                  {isQuestionAuthor && !ans.isBestAnswer && (
                    <button
                      onClick={() => handleMarkBestAnswer(ans._id)}
                      className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-emerald-600 hover:text-white text-emerald-400 text-xs font-bold transition-all border border-emerald-500/30"
                    >
                      ✓ Mark Best Answer (+50 XP)
                    </button>
                  )}
                </div>
              </div>

              {/* Answer Body */}
              <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line pl-2 font-sans">
                {ans.body}
              </div>

              {/* Answer Footer Voting */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center space-x-2 text-xs">
                <button
                  onClick={() => handleVoteAnswer(ans._id, 'upvote')}
                  className={`px-3 py-1.5 rounded-xl border flex items-center space-x-1.5 font-bold ${
                    ans.upvotes?.includes(user?._id)
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{ans.upvotes?.length || 0}</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <EmptyState title="No answers posted yet" description="Be the first peer to provide a helpful answer." />
        )}
      </div>
    </div>
  );
};

export default QuestionDetails;
