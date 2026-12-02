import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  Clock,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Play,
  ShieldAlert,
  FileCheck,
  X,
  BookOpen,
} from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const AttemptQuiz = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const classroomId = location.state?.classroomId || null;

  const [quizInfo, setQuizInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Attempt State
  const [isStarted, setIsStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState({}); // { [questionIndex]: optionIndex }
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Modal & Warning State
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [alreadySubmittedResultId, setAlreadySubmittedResultId] = useState(null);

  useEffect(() => {
    fetchQuizMetaData();
  }, [id]);

  const fetchQuizMetaData = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await API.get(`/quizzes/${id}`);
      setQuizInfo(data);

      if (data.isCompleted && data.existingResultId) {
        setAlreadySubmittedResultId(data.existingResultId);
      }
    } catch (err) {
      console.error('Error fetching quiz paper:', err);
      setError(err.response?.data?.message || 'Failed to load quiz details');
    } finally {
      setLoading(false);
    }
  };

  // Start Quiz Handler
  const handleStartQuiz = async () => {
    try {
      setStarting(true);
      setError(null);
      const { data } = await API.post(`/quizzes/${id}/start`);

      if (data.quiz) {
        setQuestions(data.quiz.questions || []);
        setTimeLeftSeconds((data.quiz.durationMinutes || 10) * 60);
        setIsStarted(true);
        setCurrentIdx(0);
      }
    } catch (err) {
      console.error('Error starting quiz:', err);
      setError(err.response?.data?.message || 'Failed to start quiz session.');
    } finally {
      setStarting(false);
    }
  };

  // Countdown Timer Effect
  useEffect(() => {
    if (!isStarted || timeLeftSeconds <= 0) return;

    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isStarted, timeLeftSeconds]);

  // Select Answer Option Handler
  const handleSelectOption = (qIdx, optIdx) => {
    setUserAnswers((prev) => ({
      ...prev,
      [qIdx]: optIdx,
    }));
  };

  // Auto-submit on time expiry
  const handleAutoSubmit = () => {
    if (!submitting) {
      executeSubmit(true);
    }
  };

  // Execute Submission to Backend
  const executeSubmit = async (isAuto = false) => {
    if (submitting) return;
    setSubmitting(true);
    setShowSubmitModal(false);

    try {
      const formattedAnswers = Object.keys(userAnswers).map((qIdx) => ({
        questionIndex: Number(qIdx),
        selectedOptionIndex: userAnswers[qIdx],
      }));

      const durationSecs = (quizInfo?.durationMinutes || 10) * 60;
      const timeTakenSecs = Math.max(1, durationSecs - timeLeftSeconds);

      const { data } = await API.post(`/quizzes/${id}/submit`, {
        answers: formattedAnswers,
        timeTakenSeconds: timeTakenSecs,
        classroomId,
      });

      if (isAuto) {
        alert('Time is up! Your answers have been submitted automatically.');
      }

      navigate(`/quizzes/${id}/result`, { state: { resultData: data } });
    } catch (err) {
      console.error('Error submitting quiz:', err);
      if (err.response?.data?.resultId) {
        navigate(`/quizzes/${id}/result`);
      } else {
        alert(err.response?.data?.message || 'Submission failed. Please try again.');
        setSubmitting(false);
      }
    }
  };

  if (loading) return <LoadingSpinner text="Loading assessment details..." />;

  if (error || !quizInfo) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center space-y-4">
        <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-red-300 space-y-4">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-400" />
          <h2 className="text-xl font-bold">Unable to Load Quiz</h2>
          <p className="text-sm text-slate-300">{error || 'Quiz paper not found.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-xl bg-slate-800 text-sm font-bold text-white hover:bg-slate-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // --- SCREEN 1: QUIZ INSTRUCTIONS & START PAGE ---
  if (!isStarted) {
    const maxAttempts = quizInfo.maxAttempts || 1;
    const attemptsUsed = quizInfo.attemptsUsed || 0;
    const remainingAttempts = quizInfo.remainingAttempts ?? Math.max(0, maxAttempts - attemptsUsed);
    const canAttempt = quizInfo.canAttempt ?? remainingAttempts > 0;

    return (
      <div className="max-w-3xl mx-auto space-y-8 py-4 animate-in fade-in duration-300">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard / Class
        </button>

        {/* Quiz Banner Header */}
        <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 p-8 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-extrabold uppercase tracking-wider">
              {quizInfo.subject?.code || 'Quiz'}
            </span>
            <span className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold capitalize">
              {quizInfo.difficulty} Difficulty
            </span>
          </div>

          <h1 className="text-3xl font-black text-white tracking-tight">{quizInfo.title}</h1>
          <p className="text-slate-300 text-sm leading-relaxed max-w-xl">{quizInfo.description}</p>
        </div>

        {/* Quiz Meta Info Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/80 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <HelpCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Questions</p>
              <h4 className="text-xl font-extrabold text-white">{quizInfo.totalQuestions} MCQs</h4>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/80 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Time Limit</p>
              <h4 className="text-xl font-extrabold text-white">{quizInfo.durationMinutes} Minutes</h4>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/80 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <FileCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Attempts</p>
              <h4 className="text-xl font-extrabold text-white">
                {attemptsUsed} / {maxAttempts} Used
              </h4>
              <p className="text-[11px] font-semibold text-slate-400">
                {remainingAttempts} {remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining
              </p>
            </div>
          </div>
        </div>

        {/* Attempt Limit Reached Notice */}
        {!canAttempt && (
          <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-5 flex items-start gap-3 text-amber-200">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-bold">Maximum Attempts Reached ({attemptsUsed} / {maxAttempts})</p>
              <p className="text-xs text-amber-200/80">
                You have used all attempts allowed by your teacher for this quiz. You can review your submitted answers and the correct answers below.
              </p>
            </div>
          </div>
        )}

        {/* Instructions Card */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-400" /> Assessment Rules & Guidelines
          </h3>

          <ul className="space-y-3 text-sm text-slate-300 list-disc list-inside leading-relaxed">
            <li>Once you click <strong>Start Quiz</strong>, the countdown timer will begin immediately.</li>
            <li>You are allowed <strong>{maxAttempts} {maxAttempts === 1 ? 'attempt' : 'attempts'}</strong> for this quiz ({remainingAttempts} remaining).</li>
            <li>You can navigate between questions freely using the Question Palette or Next/Prev buttons.</li>
            <li>When the timer reaches <strong>00:00</strong>, your quiz will be submitted automatically.</li>
            <li>Your attempted answers, the correct answers, and explanations are unlocked only after submitting an attempt.</li>
          </ul>
        </div>

        {/* Action Button */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {alreadySubmittedResultId && (
            <button
              type="button"
              onClick={() => navigate(`/quizzes/${id}/result`)}
              className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-6 py-3.5 text-sm font-bold text-emerald-300 transition-all"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <span>Check Attempted &amp; Correct Answers</span>
            </button>
          )}

          {canAttempt && (
            <button
              type="button"
              onClick={handleStartQuiz}
              disabled={starting}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 px-8 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-purple-600/30 transition-all disabled:opacity-50"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>
                {starting
                  ? 'Initializing Test Paper...'
                  : alreadySubmittedResultId
                    ? `Retake Quiz (${remainingAttempts} left)`
                    : 'Start Quiz Now'}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // --- SCREEN 2: ACTIVE ATTEMPT INTERFACE ---
  const currentQ = questions[currentIdx];
  const totalQ = questions.length;
  const answeredCount = Object.keys(userAnswers).length;
  const unansweredCount = totalQ - answeredCount;

  const minutes = Math.floor(timeLeftSeconds / 60);
  const seconds = timeLeftSeconds % 60;
  const isTimeCritical = timeLeftSeconds < 120; // less than 2 minutes left

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Sticky Header with Timer & Quick Actions */}
      <div className="sticky top-20 z-20 p-5 rounded-3xl bg-slate-900/95 backdrop-blur-md border border-slate-800 flex items-center justify-between shadow-2xl">
        <div className="space-y-0.5">
          <span className="text-[10px] font-extrabold tracking-wider uppercase text-purple-400">
            {quizInfo.subject?.code || 'Quiz'} • Attempt {(quizInfo.attemptsUsed || 0) + 1} of {quizInfo.maxAttempts || 1}
          </span>
          <h2 className="text-base font-bold text-white truncate max-w-xs sm:max-w-md">
            {quizInfo.title}
          </h2>
        </div>

        {/* Live Timer Widget */}
        <div className="flex items-center gap-4">
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-2xl border font-mono font-bold text-base transition-colors ${
              isTimeCritical
                ? 'bg-red-500/20 border-red-500/40 text-red-400 animate-pulse'
                : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </span>
          </div>

          <button
            onClick={() => setShowSubmitModal(true)}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50"
          >
            <span>Submit Quiz</span>
          </button>
        </div>
      </div>

      {/* Question Navigation Palette / Grid */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-400">
          <span>Question Navigator</span>
          <span className="text-purple-300">
            {answeredCount} of {totalQ} Answered
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {questions.map((q, idx) => {
            const isAnswered = userAnswers[idx] !== undefined;
            const isCurrent = idx === currentIdx;

            let btnStyle = 'border-slate-700 bg-slate-950 text-slate-400 hover:bg-slate-800';
            if (isCurrent) {
              btnStyle = 'border-purple-500 bg-purple-600 text-white font-black ring-2 ring-purple-500/40';
            } else if (isAnswered) {
              btnStyle = 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300 font-bold';
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-9 w-9 rounded-xl border text-xs transition-all flex items-center justify-center ${btnStyle}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Question View Card */}
      {currentQ && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-400">
              Question {currentIdx + 1} of {totalQ}
            </span>
            {userAnswers[currentIdx] !== undefined ? (
              <span className="inline-flex items-center text-xs font-bold text-emerald-400 gap-1">
                <CheckCircle2 className="h-4 w-4" /> Answered
              </span>
            ) : (
              <span className="text-xs font-medium text-slate-500">Unanswered</span>
            )}
          </div>

          <h3 className="text-xl font-extrabold text-white leading-relaxed">
            {currentQ.questionText}
          </h3>

          {/* Options Grid */}
          <div className="grid gap-3 pt-2">
            {currentQ.options?.map((opt, optIdx) => {
              const isSelected = userAnswers[currentIdx] === optIdx;
              const optionLetter = String.fromCharCode(65 + optIdx);

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectOption(currentIdx, optIdx)}
                  className={`group p-4 rounded-2xl border text-left text-sm font-semibold transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-purple-600/20 border-purple-500 text-white ring-2 ring-purple-500/30'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-xl text-xs font-extrabold transition-colors ${
                        isSelected
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700 group-hover:text-slate-200'
                      }`}
                    >
                      {optionLetter}
                    </span>
                    <span>{opt}</span>
                  </div>

                  <div
                    className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                      isSelected
                        ? 'border-purple-400 bg-purple-500'
                        : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Footer Prev / Next Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
              disabled={currentIdx === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" /> Previous
            </button>

            {currentIdx < totalQ - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((prev) => Math.min(totalQ - 1, prev + 1))}
                className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-xs font-bold text-white transition-all"
              >
                Next Question <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 px-6 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-600/30"
              >
                Review & Submit <CheckCircle2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" /> Confirm Submission
              </h3>
              <button
                onClick={() => setShowSubmitModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-300">
              <p>Are you sure you want to finish and submit your quiz answers?</p>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl border border-slate-800 bg-slate-950 text-center">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Answered</p>
                  <p className="text-xl font-extrabold text-emerald-400">{answeredCount} / {totalQ}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Unanswered</p>
                  <p className={`text-xl font-extrabold ${unansweredCount > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                    {unansweredCount}
                  </p>
                </div>
              </div>

              {unansweredCount > 0 && (
                <p className="text-xs text-amber-400 font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  You have {unansweredCount} unanswered {unansweredCount === 1 ? 'question' : 'questions'}.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                Continue Quiz
              </button>

              <button
                type="button"
                onClick={() => executeSubmit(false)}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-purple-600/30 disabled:opacity-50"
              >
                {submitting ? 'Evaluating...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttemptQuiz;
