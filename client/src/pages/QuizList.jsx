import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, Search, Plus, Clock, Award, ArrowRight } from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

const QuizList = () => {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [difficulty, setDifficulty] = useState('');

  // Create Quiz Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [diffChoice, setDiffChoice] = useState('medium');
  const [questions, setQuestions] = useState([
    { questionText: '', options: ['', '', '', ''], correctOptionIndex: 0, explanation: '' },
  ]);

  const fetchQuizzes = async () => {
    try {
      const { data } = await API.get(
        `/quizzes?search=${search}&subject=${subjectFilter}&difficulty=${difficulty}`
      );
      setQuizzes(data);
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
    fetchQuizzes();
  }, [search, subjectFilter, difficulty]);

  const handleAddQuestionField = () => {
    setQuestions([
      ...questions,
      { questionText: '', options: ['', '', '', ''], correctOptionIndex: 0, explanation: '' },
    ]);
  };

  const handleQuestionChange = (index, field, value) => {
    const updated = [...questions];
    updated[index][field] = value;
    setQuestions(updated);
  };

  const handleOptionChange = (qIndex, oIndex, value) => {
    const updated = [...questions];
    updated[qIndex].options[oIndex] = value;
    setQuestions(updated);
  };

  const handleCreateQuizSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.post('/quizzes', {
        title,
        description,
        subject: selectedSubject,
        durationMinutes: Number(durationMinutes),
        maxAttempts: Math.max(1, parseInt(maxAttempts, 10) || 1),
        difficulty: diffChoice,
        questions,
      });

      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      setMaxAttempts(1);
      fetchQuizzes();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create quiz');
    }
  };

  if (loading) return <LoadingSpinner text="Fetching subject quiz assessments..." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <HelpCircle className="w-8 h-8 text-purple-400" />
            <span>Subject Quiz Arena</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Test your subject knowledge under timed pressure and earn XP rewards.
          </p>
        </div>

        {(user?.role === 'teacher' || user?.role === 'admin') && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create MCQ Quiz</span>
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
            placeholder="Search quizzes..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none focus:border-purple-500"
          >
            <option value="">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.code} - {sub.name}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none focus:border-purple-500"
          >
            <option value="">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      {/* Quizzes Cards Grid */}
      {quizzes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {quizzes.map((qz) => (
            <div
              key={qz._id}
              className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 transition-all flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 font-extrabold text-xs uppercase">
                    {qz.difficulty}
                  </span>
                  <span className="text-xs text-slate-400 font-medium flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1" /> {qz.durationMinutes} Mins
                  </span>
                </div>

                <h3 className="text-xl font-bold text-slate-100">{qz.title}</h3>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{qz.description}</p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-semibold">{qz.questions?.length || 0} Questions</span>
                <Link
                  to={(user?.role === 'teacher' || user?.role === 'admin') ? `/quizzes/${qz._id}/analytics` : `/quizzes/${qz._id}/attempt`}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/30 flex items-center space-x-1"
                >
                  <span>{(user?.role === 'teacher' || user?.role === 'admin') ? 'View Analytics' : 'Start Quiz'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No quizzes found"
          description="Try adjusting your search criteria or difficulty filter."
          actionText={(user?.role === 'teacher' || user?.role === 'admin') ? "Create MCQ Quiz" : undefined}
          onAction={(user?.role === 'teacher' || user?.role === 'admin') ? () => setIsModalOpen(true) : undefined}
        />
      )}

      {/* Modal for Creating Quiz */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Subject MCQ Quiz" maxWidth="max-w-3xl">
        <form onSubmit={handleCreateQuizSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Quiz Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Operating Systems Memory Virtualization"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Subject
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 focus:outline-none focus:border-purple-500 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} - {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Duration (Minutes)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Allowed Attempts
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Difficulty Level
              </label>
              <select
                value={diffChoice}
                onChange={(e) => setDiffChoice(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Dynamic MCQ Questions Editor */}
          <div className="space-y-6 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-200 text-base">Questions List ({questions.length})</h4>
              <button
                type="button"
                onClick={handleAddQuestionField}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 text-xs font-bold"
              >
                + Add Question
              </button>
            </div>

            {questions.map((q, qIndex) => (
              <div key={qIndex} className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                <p className="text-xs font-bold text-purple-400">Question #{qIndex + 1}</p>
                <input
                  type="text"
                  required
                  value={q.questionText}
                  onChange={(e) => handleQuestionChange(qIndex, 'questionText', e.target.value)}
                  placeholder="Enter question prompt..."
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {q.options.map((opt, oIndex) => (
                    <div key={oIndex} className="flex items-center space-x-2">
                      <input
                        type="radio"
                        name={`correct-${qIndex}`}
                        checked={q.correctOptionIndex === oIndex}
                        onChange={() => handleQuestionChange(qIndex, 'correctOptionIndex', oIndex)}
                        className="accent-purple-500"
                      />
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                        placeholder={`Option ${oIndex + 1}`}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30"
            >
              Publish Quiz
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default QuizList;
