import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ArrowRight } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export function BookmarksPage() {
  const { user } = useAuth();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('topics');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const client = user ? api : guestApi;
        const res = await client.listBookmarks();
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
  }, [user]);

  const handleRemoveBookmark = async (bookmarkId) => {
    try {
      const client = user ? api : guestApi;
      await client.removeBookmark(bookmarkId);
      setBookmarks((prev) => prev.filter((b) => b._id !== bookmarkId));
    } catch (err) {
      console.error('Remove bookmark failed:', err);
    }
  };

  const topicBookmarks = bookmarks.filter((b) => b.entityType === 'topic');
  const pyqBookmarks = bookmarks.filter((b) => b.entityType === 'pyq');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading bookmarks...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Could not load bookmarks</p>
        <p className="mt-2 text-sm text-[#475569]">{error}</p>
      </div>
    );
  }

  const currentBookmarks = activeTab === 'topics' ? topicBookmarks : pyqBookmarks;

  return (
    <div className="space-y-10">
      <section aria-labelledby="heading-bookmarks">
        <p className="aroha-eyebrow">Saved Collection</p>
        <h2 id="heading-bookmarks" className="aroha-heading mt-3 text-3xl sm:text-4xl">
          Bookmarks
        </h2>
        <p className="mt-3 text-base text-[#475569]">
          Your saved topics and previous-year questions for quick revision.
        </p>
      </section>

      {/* Underline Tabs Only */}
      <div className="border-b border-[#E2ECFF]">
        <nav className="flex gap-8" aria-label="Bookmark tabs">
          <button
            type="button"
            onClick={() => setActiveTab('topics')}
            className={`-mb-px border-b-2 pb-3 text-sm font-medium transition tabular-nums ${
              activeTab === 'topics'
                ? 'border-[#2563EB] text-[#2563EB]'
                : 'border-transparent text-[#475569] hover:text-[#0A1628]'
            }`}
          >
            Topics ({topicBookmarks.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pyqs')}
            className={`-mb-px border-b-2 pb-3 text-sm font-medium transition tabular-nums ${
              activeTab === 'pyqs'
                ? 'border-[#2563EB] text-[#2563EB]'
                : 'border-transparent text-[#475569] hover:text-[#0A1628]'
            }`}
          >
            Questions ({pyqBookmarks.length})
          </button>
        </nav>
      </div>

      {currentBookmarks.length === 0 ? (
        <div className="aroha-card-sm p-12 text-center">
          <p className="font-medium text-[#0A1628]">
            No {activeTab === 'topics' ? 'topic' : 'question'} bookmarks yet
          </p>
          <p className="mt-2 text-sm text-[#475569]">
            {activeTab === 'topics'
              ? 'Save topics you want to revisit by clicking Bookmark on any topic page.'
              : 'Save questions for revision by clicking Bookmark on any PYQ page.'}
          </p>
          <Link to="/subjects" className="aroha-btn-primary mt-6">
            <span>Browse Syllabus</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#E2ECFF] border-y border-[#E2ECFF]">
          {currentBookmarks.map((bookmark) => (
            <div
              key={bookmark._id}
              className="flex flex-wrap items-center justify-between gap-4 py-5 sm:px-3"
            >
              <div className="min-w-0 flex-1">
                {activeTab === 'topics' && bookmark.topicId && (
                  <Link
                    to={`/subjects/${bookmark.subjectOfferingId}/chapter/${bookmark.topicId?.chapterSlug || ''}/topic/${bookmark.topicId?.slug || ''}`}
                    className="font-display text-xl font-semibold text-[#0A1628] transition hover:text-[#2563EB]"
                  >
                    {bookmark.topicId?.title || 'Topic'}
                  </Link>
                )}
                {activeTab === 'pyqs' && bookmark.pyqId && (
                  <p className="text-[15px] font-medium text-[#0A1628]">
                    {bookmark.pyqId?.questionText?.substring(0, 140)}
                    {(bookmark.pyqId?.questionText?.length || 0) > 140 ? '…' : ''}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#475569] tabular-nums">
                  {bookmark.subjectTitle || bookmark.subjectOfferingId?.subjectId?.title || 'Subject'}
                  {' · '}
                  {bookmark.createdAt ? new Date(bookmark.createdAt).toLocaleDateString() : 'Saved'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveBookmark(bookmark._id)}
                className="aroha-btn-secondary py-2 text-xs text-[#475569] hover:text-[#0A1628]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default BookmarksPage;