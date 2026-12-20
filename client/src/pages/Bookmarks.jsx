import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, FolderDown, MessageSquare, HelpCircle, Brain, ArrowRight } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const Bookmarks = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBookmarks = async () => {
    try {
      const { data } = await API.get('/bookmarks');
      setBookmarks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const handleRemoveBookmark = async (itemType, itemRef) => {
    try {
      await API.post('/bookmarks/toggle', { itemType, itemRef });
      fetchBookmarks();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <LoadingSpinner text="Fetching saved bookmarks..." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
          <Bookmark className="w-8 h-8 text-indigo-400" />
          <span>Saved Bookmarks</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Quickly access your bookmarked study resources, questions, quizzes, and flashcards.
        </p>
      </div>

      {bookmarks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookmarks.map((b) => {
            const item = b.itemRef;
            if (!item) return null;

            return (
              <div key={b._id} className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-extrabold uppercase">
                      {b.itemType}
                    </span>
                    <button
                      onClick={() => handleRemoveBookmark(b.itemType, item._id)}
                      className="text-xs text-rose-400 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <h4 className="font-bold text-slate-100 text-base">{item.title}</h4>
                  <p className="text-xs text-slate-400 line-clamp-2">{item.description || item.body}</p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500">{item.subject?.code}</span>
                  <Link
                    to={
                      b.itemType === 'Resource'
                        ? `/resources/${item._id}`
                        : b.itemType === 'Question'
                        ? `/discussions/${item._id}`
                        : `/quizzes`
                    }
                    className="text-indigo-400 font-bold hover:underline flex items-center"
                  >
                    View Item <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No bookmarks saved" description="Bookmark resources and discussions to access them anytime." />
      )}
    </div>
  );
};

export default Bookmarks;
