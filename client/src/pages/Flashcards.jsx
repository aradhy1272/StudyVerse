import React, { useState, useEffect } from 'react';
import { Brain, Search, Plus, CheckCircle2, RotateCw, Lightbulb, ChevronLeft, ChevronRight } from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

const Flashcards = () => {
  const { user } = useAuth();
  const [decks, setDecks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');


  const [activeDeck, setActiveDeck] = useState(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // Create Deck Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [cards, setCards] = useState([
    { front: '', back: '', hint: '' },
    { front: '', back: '', hint: '' },
  ]);

  const fetchDecks = async () => {
    try {
      const { data } = await API.get(`/flashcards?search=${search}`);
      setDecks(data);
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
    fetchDecks();
  }, [search]);

  const handleStartPractice = (deck) => {
    setActiveDeck(deck);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  };

  const handleToggleMastered = async (cardId) => {
    if (!activeDeck) return;
    try {
      const { data } = await API.patch(`/flashcards/${activeDeck._id}/master`, { cardId });
      setActiveDeck({ ...activeDeck, masteredCardIds: data.masteredCardIds });
      fetchDecks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddCardField = () => {
    setCards([...cards, { front: '', back: '', hint: '' }]);
  };

  const handleCardChange = (idx, field, val) => {
    const updated = [...cards];
    updated[idx][field] = val;
    setCards(updated);
  };

  const handleCreateDeckSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.post('/flashcards', {
        title,
        description,
        subject: selectedSubject,
        cards,
      });

      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      fetchDecks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create deck');
    }
  };

  if (loading) return <LoadingSpinner text="Preparing flashcard study decks..." />;

  const currentCard = activeDeck?.cards?.[currentCardIndex];
  const isMastered = activeDeck?.masteredCardIds?.includes(currentCard?._id || currentCardIndex.toString());

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <Brain className="w-8 h-8 text-indigo-400" />
            <span>Interactive Flashcard Practice</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Memorize definitions, key formulas, and exam concepts with 3D flip flashcards.
          </p>
        </div>

        {(user?.role === 'teacher' || user?.role === 'admin') && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Flashcard Deck</span>
          </button>
        )}
      </div>

      {/* Active Practice Screen Viewer */}
      {activeDeck ? (
        <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6 max-w-3xl mx-auto shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <span className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold text-xs uppercase">
                {activeDeck.subject?.code}
              </span>
              <h2 className="text-xl font-bold text-slate-100 mt-1">{activeDeck.title}</h2>
            </div>
            <button
              onClick={() => setActiveDeck(null)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-xs font-bold"
            >
              Exit Practice
            </button>
          </div>

          {/* 3D Flip Card Container */}
          <div className="perspective-1000 w-full min-h-[300px]">
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              className={`relative w-full h-[320px] rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-950/80 border-2 border-indigo-500/30 p-8 flex flex-col justify-between cursor-pointer transition-transform duration-500 transform-style-3d shadow-2xl ${isFlipped ? 'rotate-y-180' : ''
                }`}
            >
              {/* Front Side */}
              <div className="backface-hidden flex flex-col justify-between h-full">
                <div className="flex items-center justify-between text-xs font-bold text-indigo-400 uppercase tracking-wider">
                  <span>Card {currentCardIndex + 1} of {activeDeck.cards.length}</span>
                  <span>Click Card to Flip 🔄</span>
                </div>
                <div className="text-center my-auto">
                  <h3 className="text-2xl font-extrabold text-slate-100 leading-snug">{currentCard?.front}</h3>
                </div>
                {currentCard?.hint && (
                  <div className="text-center pt-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint(!showHint);
                      }}
                      className="text-xs text-amber-400 font-semibold inline-flex items-center"
                    >
                      <Lightbulb className="w-3.5 h-3.5 mr-1" /> {showHint ? currentCard.hint : 'Show Hint'}
                    </button>
                  </div>
                )}
              </div>

              {/* Back Side */}
              <div className="absolute inset-0 p-8 rounded-3xl bg-indigo-900 border-2 border-indigo-400/50 flex flex-col justify-between backface-hidden rotate-y-180">
                <div className="flex items-center justify-between text-xs font-bold text-indigo-200 uppercase tracking-wider">
                  <span>Answer / Concept</span>
                  <span>Click Card to Flip 🔄</span>
                </div>
                <div className="text-center my-auto">
                  <p className="text-xl font-bold text-white leading-relaxed whitespace-pre-line">{currentCard?.back}</p>
                </div>
                <div className="text-center text-xs text-indigo-300">Mastery Card View</div>
              </div>
            </div>
          </div>

          {/* Card Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => {
                setCurrentCardIndex(Math.max(0, currentCardIndex - 1));
                setIsFlipped(false);
              }}
              disabled={currentCardIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40 text-slate-200 text-xs font-bold flex items-center space-x-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              onClick={() => handleToggleMastered(currentCard?._id || currentCardIndex.toString())}
              className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all ${isMastered
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{isMastered ? '✓ Concept Mastered (+5 XP)' : 'Mark Mastered'}</span>
            </button>

            <button
              onClick={() => {
                setCurrentCardIndex(Math.min(activeDeck.cards.length - 1, currentCardIndex + 1));
                setIsFlipped(false);
              }}
              disabled={currentCardIndex === activeDeck.cards.length - 1}
              className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40 text-slate-200 text-xs font-bold flex items-center space-x-1"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Decks Grid */
        <div className="space-y-6">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search flashcard decks..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
            />
          </div>

          {decks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {decks.map((deck) => (
                <div
                  key={deck._id}
                  className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <span className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold text-xs uppercase">
                      {deck.subject?.code}
                    </span>
                    <h3 className="text-xl font-bold text-slate-100">{deck.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{deck.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-semibold">{deck.cards?.length || 0} Cards</span>
                    <button
                      onClick={() => handleStartPractice(deck)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md shadow-indigo-600/30"
                    >
                      Practice Deck →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No flashcard decks found"
              description="Practice flashcard decks will appear here when available."
              actionText={(user?.role === 'teacher' || user?.role === 'admin') ? "Create Flashcard Deck" : undefined}
              onAction={(user?.role === 'teacher' || user?.role === 'admin') ? () => setIsModalOpen(true) : undefined}
            />
          )}
        </div>
      )}

      {/* Modal for Creating Flashcard Deck */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Flashcard Deck" maxWidth="max-w-2xl">
        <form onSubmit={handleCreateDeckSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Deck Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Operating Systems Deadlock Conditions"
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

          {/* Cards List Inputs */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-200 text-sm">Flashcards ({cards.length})</h4>
              <button
                type="button"
                onClick={handleAddCardField}
                className="px-3 py-1 rounded-xl bg-slate-800 text-indigo-300 text-xs font-bold"
              >
                + Add Card
              </button>
            </div>

            {cards.map((c, i) => (
              <div key={i} className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                <p className="text-xs font-bold text-indigo-400">Card #{i + 1}</p>
                <input
                  type="text"
                  required
                  value={c.front}
                  onChange={(e) => handleCardChange(i, 'front', e.target.value)}
                  placeholder="Front Question / Term"
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs"
                />
                <textarea
                  required
                  rows={2}
                  value={c.back}
                  onChange={(e) => handleCardChange(i, 'back', e.target.value)}
                  placeholder="Back Answer / Definition"
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs"
                />
                <input
                  type="text"
                  value={c.hint}
                  onChange={(e) => handleCardChange(i, 'hint', e.target.value)}
                  placeholder="Optional Hint"
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs"
                />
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
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30"
            >
              Save Deck
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Flashcards;
