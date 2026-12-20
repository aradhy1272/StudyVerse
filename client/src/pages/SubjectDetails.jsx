import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BookOpen,
  FolderDown,
  MessageSquare,
  HelpCircle,
  Brain,
  Star,
  Download,
  Plus,
  ArrowLeft,
  Users,
  CheckCircle2,
} from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const SubjectDetails = () => {
  const { id } = useParams();
  const { user, updateProfileState } = useAuth();

  const [subjectData, setSubjectData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('resources'); // resources, discussions, quizzes, flashcards

  const fetchDetails = async () => {
    try {
      const { data } = await API.get(`/subjects/${id}`);
      setSubjectData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handleFollow = async () => {
    try {
      const { data } = await API.post(`/subjects/${id}/follow`);
      updateProfileState({ followedSubjects: data.followedSubjects });
      fetchDetails();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <LoadingSpinner text="Loading subject details..." />;
  if (!subjectData) return <EmptyState title="Subject not found" description="The requested subject module does not exist." />;

  const { subject, resources, questions, quizzes, flashcardDecks } = subjectData;
  const isFollowing = user?.followedSubjects?.includes(subject._id);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Back button */}
      <Link to="/subjects" className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Subject Catalog
      </Link>

      {/* Subject Header Card */}
      <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <span className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-extrabold text-xs uppercase">
                {subject.code}
              </span>
              <span className="text-xs font-semibold text-slate-400 flex items-center">
                <Users className="w-3.5 h-3.5 mr-1" /> {subject.followerCount} Followers
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-100">{subject.name}</h1>
            <p className="text-sm text-slate-400 max-w-3xl leading-relaxed">{subject.description}</p>
          </div>

          <button
            onClick={handleFollow}
            className={`px-5 py-2.5 rounded-2xl text-sm font-bold transition-all shrink-0 ${
              isFollowing
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
            }`}
          >
            {isFollowing ? '✓ Following Subject' : '+ Follow Subject'}
          </button>
        </div>

        {/* Topics badges */}
        {subject.topics && subject.topics.length > 0 && (
          <div className="pt-4 border-t border-slate-800 flex items-center space-x-2 overflow-x-auto">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Topics:</span>
            {subject.topics.map((t) => (
              <span key={t} className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium whitespace-nowrap">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('resources')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
            activeTab === 'resources' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FolderDown className="w-4 h-4" />
          <span>Resources ({resources.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('discussions')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
            activeTab === 'discussions' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Discussions ({questions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('quizzes')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
            activeTab === 'quizzes' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>Quizzes ({quizzes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('flashcards')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
            activeTab === 'flashcards' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Brain className="w-4 h-4" />
          <span>Flashcards ({flashcardDecks.length})</span>
        </button>
      </div>

      {/* Tab 1: Resources */}
      {activeTab === 'resources' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-100">Study Resources & Materials</h3>
            <Link to="/resources" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center space-x-1">
              <Plus className="w-4 h-4" />
              <span>Upload Document</span>
            </Link>
          </div>

          {resources.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {resources.map((res) => (
                <Link
                  key={res._id}
                  to={`/resources/${res._id}`}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[11px] font-extrabold uppercase">
                        {res.fileType}
                      </span>
                      <span className="text-xs text-amber-400 font-bold flex items-center">
                        <Star className="w-3.5 h-3.5 fill-amber-400 mr-1" /> {res.ratingAverage || '5.0'}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-200 group-hover:text-indigo-400 transition-colors text-base">
                      {res.title}
                    </h4>
                    <p className="text-xs text-slate-400 line-clamp-2">{res.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>By {res.uploader?.name}</span>
                    <span className="flex items-center text-slate-300">
                      <Download className="w-3.5 h-3.5 mr-1" /> {res.downloadsCount} downloads
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No resources shared yet" description="Be the first student to upload a PDF or study document for this subject." />
          )}
        </div>
      )}

      {/* Tab 2: Discussions */}
      {activeTab === 'discussions' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-100">Discussion Questions</h3>
            <Link to="/discussions" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center space-x-1">
              <Plus className="w-4 h-4" />
              <span>Ask Question</span>
            </Link>
          </div>

          {questions.length > 0 ? (
            <div className="space-y-3">
              {questions.map((q) => (
                <Link
                  key={q._id}
                  to={`/discussions/${q._id}`}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex items-start justify-between group"
                >
                  <div className="space-y-2 flex-1 min-w-0 pr-4">
                    <div className="flex items-center space-x-2">
                      {q.bestAnswer && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                          ✓ Solved
                        </span>
                      )}
                      <span className="text-xs text-slate-400">Topic: {q.topic}</span>
                    </div>
                    <h4 className="font-bold text-slate-200 group-hover:text-indigo-400 transition-colors text-base truncate">
                      {q.title}
                    </h4>
                    <p className="text-xs text-slate-400 line-clamp-2">{q.body}</p>
                  </div>
                  <div className="text-right text-xs shrink-0 space-y-1">
                    <span className="px-3 py-1 rounded-xl bg-slate-800 text-slate-300 font-bold block">
                      {q.answersCount} Answers
                    </span>
                    <span className="text-slate-500 block">{q.views} Views</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No questions asked yet" description="Have a doubt? Post a question to get step-by-step answers from peers." />
          )}
        </div>
      )}

      {/* Tab 3: Quizzes */}
      {activeTab === 'quizzes' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-100">Subject MCQ Quizzes</h3>
            <Link to="/quizzes/create" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center space-x-1">
              <Plus className="w-4 h-4" />
              <span>Create Quiz</span>
            </Link>
          </div>

          {quizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quizzes.map((qz) => (
                <div key={qz._id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[11px] font-extrabold uppercase">
                        {qz.difficulty}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">{qz.durationMinutes} Mins Timer</span>
                    </div>
                    <h4 className="font-bold text-slate-100 text-base">{qz.title}</h4>
                    <p className="text-xs text-slate-400 line-clamp-2">{qz.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-400">{qz.questions?.length || 0} Questions</span>
                    <Link
                      to={`/quizzes/${qz._id}/attempt`}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30"
                    >
                      Start Quiz →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No quizzes created yet" description="Create a quiz paper for your peers or test your knowledge." />
          )}
        </div>
      )}

      {/* Tab 4: Flashcards */}
      {activeTab === 'flashcards' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-100">Flashcard Study Decks</h3>
            <Link to="/flashcards" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center space-x-1">
              <Plus className="w-4 h-4" />
              <span>New Deck</span>
            </Link>
          </div>

          {flashcardDecks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {flashcardDecks.map((deck) => (
                <div key={deck._id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-100 text-base">{deck.title}</h4>
                    <p className="text-xs text-slate-400 line-clamp-2">{deck.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">{deck.cards?.length || 0} Cards</span>
                    <Link
                      to="/flashcards"
                      className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 font-bold"
                    >
                      Practice
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No flashcards created" description="Build flip flashcard decks to memorize definitions and concepts." />
          )}
        </div>
      )}
    </div>
  );
};

export default SubjectDetails;
