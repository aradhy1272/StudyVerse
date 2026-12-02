import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { HelpCircle, Plus, Trash2, ArrowLeft, Check, Sparkles } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const CreateQuiz = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const initialClassId = location.state?.classroomId || '';

  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    classroomId: initialClassId,
    durationMinutes: 15,
    maxAttempts: 1,
    difficulty: 'medium',
    questions: [
      {
        questionText: '',
        options: ['', '', '', ''],
        correctOptionIndex: 0,
        explanation: '',
      },
    ],
  });
  const [useCustomAttempts, setUseCustomAttempts] = useState(false);

  useEffect(() => {
    const fetchClassrooms = async () => {
      try {
        setLoading(true);
        const { data } = await API.get('/teacher/classes');
        setClassrooms(data || []);
        if (data && data.length > 0 && !initialClassId) {
          setForm((prev) => ({ ...prev, classroomId: data[0]._id }));
        }
      } catch (err) {
        console.error('Error fetching classrooms:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchClassrooms();
  }, []);

  const handleAddQuestion = () => {
    setForm({
      ...form,
      questions: [
        ...form.questions,
        {
          questionText: '',
          options: ['', '', '', ''],
          correctOptionIndex: 0,
          explanation: '',
        },
      ],
    });
  };

  const handleRemoveQuestion = (qIndex) => {
    if (form.questions.length <= 1) return alert('Quiz must contain at least one question');
    const updated = form.questions.filter((_, idx) => idx !== qIndex);
    setForm({ ...form, questions: updated });
  };

  const handleQuestionTextChange = (qIndex, text) => {
    const updated = [...form.questions];
    updated[qIndex].questionText = text;
    setForm({ ...form, questions: updated });
  };

  const handleOptionChange = (qIndex, oIndex, text) => {
    const updated = [...form.questions];
    updated[qIndex].options[oIndex] = text;
    setForm({ ...form, questions: updated });
  };

  const handleCorrectAnswerChange = (qIndex, oIndex) => {
    const updated = [...form.questions];
    updated[qIndex].correctOptionIndex = oIndex;
    setForm({ ...form, questions: updated });
  };

  const handleExplanationChange = (qIndex, text) => {
    const updated = [...form.questions];
    updated[qIndex].explanation = text;
    setForm({ ...form, questions: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim()) {
      setError('Quiz Title is required.');
      return;
    }
    if (!form.classroomId) {
      setError('Please select a target classroom.');
      return;
    }

    const parsedMaxAttempts = Number(form.maxAttempts);
    if (!Number.isInteger(parsedMaxAttempts) || parsedMaxAttempts < 1) {
      setError('Allowed attempts per student must be a whole number of at least 1.');
      return;
    }

    // Validate questions
    for (let i = 0; i < form.questions.length; i++) {
      const q = form.questions[i];
      if (!q.questionText.trim()) {
        setError(`Question #${i + 1} prompt text is required.`);
        return;
      }
      for (let j = 0; j < q.options.length; j++) {
        if (!q.options[j].trim()) {
          setError(`Option ${j + 1} in Question #${i + 1} cannot be empty.`);
          return;
        }
      }
    }

    try {
      setSubmitting(true);

      // Find subject from selected classroom
      const targetClass = classrooms.find((c) => c._id === form.classroomId);

      const payload = {
        title: form.title,
        description: form.description || 'Subject MCQ Assessment Quiz',
        classroomId: form.classroomId,
        subject: targetClass?.subject || 'General',
        durationMinutes: Number(form.durationMinutes) || 15,
        maxAttempts: parsedMaxAttempts,
        difficulty: form.difficulty,
        questions: form.questions,
      };

      const { data } = await API.post('/quizzes', payload);
      alert(`Quiz "${data.title}" published successfully!`);
      navigate('/teacher/quizzes');
    } catch (err) {
      console.error('Error publishing quiz:', err);
      const errorMsg = err.response?.data?.error || err.response?.data?.message || 'Failed to publish quiz';
      setError(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading quiz builder workspace..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Navigation Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/teacher/quizzes')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Quizzes
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-bold uppercase">
          <Sparkles className="h-3.5 w-3.5" /> MCQ Quiz Publisher
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Quiz Meta Card */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8 space-y-6 shadow-xl">
          <h2 className="text-xl font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-4">
            <HelpCircle className="w-5 h-5 text-purple-400" />
            <span>Quiz General Details</span>
          </h2>

          {error && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs font-bold text-red-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Quiz Title <span className="text-purple-400">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. DBMS Unit 3 Relational Algebra Quiz"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Target Classroom <span className="text-purple-400">*</span>
              </label>
              <select
                value={form.classroomId}
                onChange={(e) => setForm({ ...form, classroomId: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500 text-sm"
              >
                {classrooms.map((cls) => (
                  <option key={cls._id} value={cls._id}>
                    {cls.title} (Section {cls.section})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Duration (Minutes) <span className="text-purple-400">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="180"
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Allowed Attempts <span className="text-purple-400">*</span>
              </label>
              <select
                value={useCustomAttempts ? 'custom' : String(form.maxAttempts)}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'custom') {
                    setUseCustomAttempts(true);
                  } else {
                    setUseCustomAttempts(false);
                    setForm({ ...form, maxAttempts: Number(val) });
                  }
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm"
              >
                <option value="1">1 Attempt Only</option>
                <option value="2">2 Attempts</option>
                <option value="3">3 Attempts</option>
                <option value="5">5 Attempts</option>
                <option value="10">10 Attempts</option>
                <option value="custom">Custom Number...</option>
              </select>
              {useCustomAttempts && (
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={form.maxAttempts}
                  onChange={(e) => setForm({ ...form, maxAttempts: e.target.value })}
                  placeholder="Enter max attempts"
                  className="mt-2 w-full px-4 py-2 rounded-xl bg-slate-950 border border-purple-500/40 text-white text-sm focus:outline-none focus:border-purple-500"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Difficulty Level
              </label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Quiz Description / Instructions
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. This assessment contains multiple choice questions covering normalization and SQL queries..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 text-sm resize-none"
            />
          </div>
        </div>

        {/* Question Builder List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white">Questions Builder ({form.questions.length})</h3>

            <button
              type="button"
              onClick={handleAddQuestion}
              className="px-4 py-2 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600 hover:text-white font-bold text-xs flex items-center space-x-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Question</span>
            </button>
          </div>

          {form.questions.map((q, qIndex) => (
            <div key={qIndex} className="rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="px-3 py-1 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 font-extrabold text-xs">
                  Question #{qIndex + 1}
                </span>

                {form.questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(qIndex)}
                    className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Question Prompt Text
                </label>
                <input
                  type="text"
                  required
                  value={q.questionText}
                  onChange={(e) => handleQuestionTextChange(qIndex, e.target.value)}
                  placeholder="Enter the question prompt..."
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm"
                />
              </div>

              {/* Options Radio List */}
              <div className="space-y-2 pt-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Multiple Choice Options (Select Radio Button for Correct Answer)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {q.options.map((opt, oIndex) => (
                    <div
                      key={oIndex}
                      className={`flex items-center space-x-3 p-3 rounded-2xl border transition-all ${
                        q.correctOptionIndex === oIndex
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : 'border-slate-800 bg-slate-950/70'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`correct-${qIndex}`}
                        checked={q.correctOptionIndex === oIndex}
                        onChange={() => handleCorrectAnswerChange(qIndex, oIndex)}
                        className="accent-emerald-500 h-4 w-4"
                      />
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                        placeholder={`Option ${String.fromCharCode(65 + oIndex)}`}
                        className="w-full bg-transparent text-white text-xs font-medium focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Answer Explanation (Shown to students after submission)
                </label>
                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) => handleExplanationChange(qIndex, e.target.value)}
                  placeholder="e.g. Option B is correct because 3NF eliminates transitive functional dependencies."
                  className="w-full px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end space-x-4 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/teacher/quizzes')}
            className="px-5 py-3 rounded-2xl border border-slate-700 bg-slate-800 text-slate-300 font-bold text-sm"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-sm shadow-lg shadow-purple-600/30 disabled:opacity-50 flex items-center space-x-2"
          >
            <Check className="w-4 h-4" />
            <span>{submitting ? 'Publishing Quiz...' : 'Publish Quiz'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateQuiz;
