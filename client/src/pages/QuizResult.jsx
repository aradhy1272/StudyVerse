import React, { useState, useEffect } from 'react';
import { useLocation, useParams, Link, useNavigate } from 'react-router-dom';
import {
  Trophy,
  CheckCircle2,
  XCircle,
  Clock,
  Zap,
  ArrowLeft,
  BookOpen,
  RotateCcw,
  BarChart3,
  Award,
} from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const QuizResult = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [resultData, setResultData] = useState(location.state?.resultData || null);
  const [loading, setLoading] = useState(!location.state?.resultData && !!id);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!resultData && id) {
      fetchResultFromApi();
    }
  }, [id]);

  const fetchResultFromApi = async (requestedResultId = null) => {
    try {
      setLoading(true);
      setError(null);
      const url = requestedResultId
        ? `/quizzes/${id}/result?resultId=${requestedResultId}`
        : `/quizzes/${id}/result`;
      const { data } = await API.get(url);
      setResultData(data);
    } catch (err) {
      console.error('Error fetching quiz result:', err);
      setError(err.response?.data?.message || 'Quiz result not found');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner text="Fetching your quiz result..." />;

  if (error || !resultData) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 space-y-4 shadow-xl">
          <Trophy className="mx-auto h-12 w-12 text-slate-600" />
          <h2 className="text-xl font-bold text-white">Result Not Available</h2>
          <p className="text-sm text-slate-400">
            {error || 'No result record was found for this quiz session.'}
          </p>
          <button
            onClick={() => navigate('/quizzes')}
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-bold text-white transition-all"
          >
            Explore Quizzes
          </button>
        </div>
      </div>
    );
  }

  const {
    resultId,
    quizTitle = 'Quiz Assessment',
    attemptNumber = 1,
    attemptsUsed = 1,
    maxAttempts = 1,
    remainingAttempts = 0,
    attempts = [],
    score = 0,
    totalMarks = 0,
    totalQuestions = 0,
    percentage = 0,
    timeTaken = '0s',
    xpEarned = 20,
    details = [],
    answers = [],
  } = resultData;

  const reviewList = details && details.length > 0 ? details : answers;
  const maxScore = totalMarks || totalQuestions || reviewList.length;

  let badgeColor = 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
  let statusText = 'Excellent Performance!';
  if (percentage < 50) {
    badgeColor = 'text-rose-400 border-rose-500/30 bg-rose-500/10';
    statusText = 'Needs Improvement';
  } else if (percentage < 80) {
    badgeColor = 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    statusText = 'Good Job!';
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300 pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/quizzes')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Quizzes
        </button>
      </div>

      {/* Result Hero Card */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 p-8 text-center space-y-6 shadow-2xl">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-purple-600/20 border border-purple-500/30 text-purple-400 shadow-inner">
          <Trophy className="h-10 w-10" />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider ${badgeColor}`}>
              <Award className="h-3.5 w-3.5" /> {statusText}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-extrabold text-indigo-300">
              Attempt #{attemptNumber} ({attemptsUsed} / {maxAttempts} used)
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{quizTitle}</h1>
        </div>

        {/* Attempt Switcher if student has multiple attempts */}
        {attempts.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {attempts.map((att) => {
              const isSelected = String(att._id) === String(resultId);
              return (
                <button
                  key={att._id}
                  type="button"
                  onClick={() => fetchResultFromApi(att._id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-400 text-white shadow-md shadow-indigo-600/30'
                      : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  Attempt #{att.attemptNumber} ({att.percentage}%)
                </button>
              );
            })}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Score</p>
            <h3 className="text-2xl font-black text-purple-400 mt-0.5">
              {score} / {maxScore}
            </h3>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Accuracy</p>
            <h3 className="text-2xl font-black text-emerald-400 mt-0.5">{percentage}%</h3>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Time Taken</p>
            <h3 className="text-2xl font-black text-indigo-300 mt-0.5">{timeTaken}</h3>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">XP Earned</p>
            <h3 className="text-2xl font-black text-amber-400 mt-0.5 flex items-center justify-center gap-1">
              <Zap className="h-5 w-5 fill-amber-400" /> +{xpEarned}
            </h3>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap justify-center gap-4">
          {remainingAttempts > 0 ? (
            <Link
              to={`/quizzes/${id}/attempt`}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 transition-all"
            >
              <RotateCcw className="h-4 w-4" /> Retake Quiz ({remainingAttempts} left)
            </Link>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/80 px-5 py-3 text-xs font-bold text-slate-300">
              All {maxAttempts} {maxAttempts === 1 ? 'Attempt' : 'Attempts'} Used
            </span>
          )}
          <Link
            to="/quizzes"
            className="inline-flex items-center gap-2 rounded-2xl bg-purple-600 hover:bg-purple-500 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-purple-600/30 transition-all"
          >
            <BookOpen className="h-4 w-4" /> Explore More Quizzes
          </Link>
        </div>
      </div>

      {/* Answer Explanations & Review List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-purple-400" /> Answer Key & Explanations Review
          </h3>
          <span className="text-xs text-slate-400">
            {reviewList.filter((a) => a.isCorrect).length} of {reviewList.length} Correct
          </span>
        </div>

        <div className="space-y-4">
          {reviewList.map((item, idx) => (
            <div
              key={idx}
              className={`p-6 rounded-3xl border space-y-4 transition-all ${
                item.isCorrect
                  ? 'bg-slate-900/90 border-slate-800'
                  : 'bg-rose-950/20 border-rose-500/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-400 uppercase">
                  Question {idx + 1}
                </span>

                {item.isCorrect ? (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" /> Correct (+1)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-1 text-xs font-bold text-rose-400">
                    <XCircle className="h-4 w-4" /> Incorrect
                  </span>
                )}
              </div>

              <h4 className="font-extrabold text-white text-base leading-relaxed">
                {item.questionText}
              </h4>

              {/* Options Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-medium pt-1">
                {item.options?.map((opt, oIdx) => {
                  const isUserSelection = item.selectedOptionIndex === oIdx;
                  const isCorrectOption = item.correctOptionIndex === oIdx;

                  let optionStyle = 'bg-slate-950/60 border-slate-800 text-slate-400';
                  if (isCorrectOption) {
                    optionStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-extrabold';
                  } else if (isUserSelection && !item.isCorrect) {
                    optionStyle = 'bg-rose-500/20 border-rose-500 text-rose-300 font-extrabold';
                  }

                  return (
                    <div
                      key={oIdx}
                      className={`p-3 rounded-xl border flex items-center justify-between ${optionStyle}`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-mono font-bold text-[11px] opacity-70">
                          {String.fromCharCode(65 + oIdx)}.
                        </span>
                        <span className="truncate">{opt}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {isUserSelection && (
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                              isCorrectOption
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            Your Answer
                          </span>
                        )}
                        {isCorrectOption && (
                          <span className="text-[10px] font-extrabold uppercase text-emerald-400">
                            Correct Answer
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explicit Attempted vs Correct Answer Summary */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs">
                <span className="text-slate-300">
                  <strong className="text-slate-400">Your Attempted Answer:</strong>{' '}
                  <span className={item.isCorrect ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {item.selectedOptionIndex >= 0 && item.options?.[item.selectedOptionIndex]
                      ? `${String.fromCharCode(65 + item.selectedOptionIndex)}. ${item.options[item.selectedOptionIndex]}`
                      : item.selectedOption || 'Unanswered'}
                  </span>
                </span>
                <span className="text-slate-300">
                  <strong className="text-slate-400">Correct Answer:</strong>{' '}
                  <span className="text-emerald-400 font-bold">
                    {item.correctOptionIndex >= 0 && item.options?.[item.correctOptionIndex]
                      ? `${String.fromCharCode(65 + item.correctOptionIndex)}. ${item.options[item.correctOptionIndex]}`
                      : 'N/A'}
                  </span>
                </span>
              </div>

              {/* Explanation Note */}
              {item.explanation && (
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 text-xs text-slate-300 space-y-1">
                  <span className="font-bold text-indigo-400 block uppercase tracking-wider text-[10px]">
                    Explanation
                  </span>
                  <p className="leading-relaxed">{item.explanation}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default QuizResult;
