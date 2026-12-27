import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('topics');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await api.listBookmarks();
        if (!mounted) return;
        setBookmarks(res.data?.items || []);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  const handleRemoveBookmark = async (bookmarkId) => {
    try {
      await api.removeBookmark(bookmarkId);
      setBookmarks(prev => prev.filter(b => b._id !== bookmarkId));
    } catch (err) {
      console.error('Remove bookmark failed:', err);
    }
  };

  const topicBookmarks = bookmarks.filter(b => b.entityType === 'topic');
  const pyqBookmarks = bookmarks.filter(b => b.entityType === 'pyq');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading bookmarks...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-red-600 mb-2">Could not load bookmarks</p>
        <p className="text-sm text-gray-600">{error}</p>
      </div>
    );
  }

  const currentBookmarks = activeTab === 'topics' ? topicBookmarks : pyqBookmarks;

  return (
    <div className="space-y-6">
      <section aria-labelledby="heading-bookmarks">
        <h2 id="heading-bookmarks" className="text-2xl font-semibold text-gray-900">
          Bookmarks
        </h2>
        <p className="mt-1 text-gray-600">
          Your saved topics and questions for quick access.
        </p>
      </section>

      <div className="border-b border-gray-200">
        <nav className="flex gap-4" aria-label="Bookmark tabs">
          <button
            onClick={() => setActiveTab('topics')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === 'topics'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Topics ({topicBookmarks.length})
          </button>
          <button
            onClick={() => setActiveTab('pyqs')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === 'pyqs'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Questions ({pyqBookmarks.length})
          </button>
        </nav>
      </div>

      {currentBookmarks.length === 0 ? (
        <div className="p-12 bg-white border border-gray-200 rounded-lg text-center">
          <p className="text-gray-700 font-medium text-lg mb-2">
            No {activeTab === 'topics' ? 'topic' : 'question'} bookmarks yet
          </p>
          <p className="text-sm text-gray-600 mb-6">
            {activeTab === 'topics'
              ? 'Save topics you want to revisit by clicking the bookmark button on any topic page.'
              : 'Save questions for revision by clicking the bookmark button on any PYQ page.'}
          </p>
          <Link
            to="/app/subjects"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium"
          >
            Browse Subjects
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {currentBookmarks.map((bookmark) => (
            <div
              key={bookmark._id}
              className="p-4 bg-white border border-gray-200 rounded-lg flex items-center justify-between gap-4"
            >
              <div className="flex-1 min-w-0">
                {activeTab === 'topics' && bookmark.topicId && (
                  <Link
                    to={`/subjects/${bookmark.subjectOfferingId}/chapter/${bookmark.topicId?.chapterSlug || ''}/topic/${bookmark.topicId?.slug || ''}`}
                    className="font-medium text-gray-900 hover:text-blue-700"
                  >
                    {bookmark.topicId?.title || 'Topic'}
                  </Link>
                )}
                {activeTab === 'pyqs' && bookmark.pyqId && (
                  <div className="font-medium text-gray-900">
                    {bookmark.pyqId?.questionText?.substring(0, 100)}...
                  </div>
                )}
                <p className="text-sm text-gray-500 mt-1">
                  {bookmark.subjectOfferingId?.subjectId?.title || 'Subject'} ·{' '}
                  {bookmark.createdAt ? new Date(bookmark.createdAt).toLocaleDateString() : 'Saved'}
                </p>
              </div>
              <button
                onClick={() => handleRemoveBookmark(bookmark._id)}
                className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded border border-red-200"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default BookmarksPage;