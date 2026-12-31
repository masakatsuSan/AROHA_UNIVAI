import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../api.js';

export function ReviewQueuePage() {
  const { pathname } = useLocation();
  const basePath = pathname.startsWith('/super-admin') ? '/super-admin' : '/ops';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getReviewQueue();
      setItems(res.data?.items || res.data?.queue || []);
    } catch (err) {
      setError(err.message || 'Could not load review queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleAction = async (item, action) => {
    const topicId = item.topicId?._id || item.topicId;
    const versionId = item._id || item.versionId;
    setBusyId(versionId);
    setError(null);
    setMessage(null);
    try {
      if (action === 'approve') {
        await api.approveVersion(topicId, versionId, { comment: 'Verified and approved.' });
        setMessage('Version approved.');
      } else if (action === 'requestChanges') {
        await api.requestChanges(topicId, versionId, { comment: 'Please revise and resubmit.' });
        setMessage('Requested changes on draft.');
      } else if (action === 'publish') {
        await api.publishTheoryContent(topicId, {
          version: item.version,
          changeSummary: item.changeSummary || `Published version ${item.version}`,
        });
        setMessage('Version published live to students.');
      }
      await loadQueue();
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div>
          <p className="aroha-eyebrow">Editorial Quality Gate</p>
          <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">Review Queue</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#475569]">
            Inspect submitted theory versions, request revisions, approve accuracy, or publish verified content live.
          </p>
        </div>
        <Link to={`${basePath}/subjects`} className="aroha-btn-secondary py-2 text-xs">
          Subjects & Units
        </Link>
      </header>

      {error && (
        <div role="alert" className="aroha-card-sm bg-[#EBF2FF] p-4 text-sm text-[#0A1628] ring-1 ring-[#2563EB]/25">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="aroha-card-sm bg-[#EBF2FF] p-4 text-sm font-medium text-[#2563EB]">
          {message}
        </div>
      )}

      {loading ? (
        <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">
          Loading review queue...
        </div>
      ) : items.length === 0 ? (
        <div className="aroha-card-sm p-12 text-center">
          <CheckCircle2 className="mx-auto h-7 w-7 text-[#93C5FD]" strokeWidth={1.75} aria-hidden="true" />
          <p className="mt-3 font-medium text-[#0A1628]">All caught up</p>
          <p className="mt-1 text-sm text-[#475569]">
            No theory versions are currently awaiting review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const topicId = item.topicId?._id || item.topicId;
            const versionId = item._id || item.versionId;
            const isBusy = busyId === versionId;
            return (
              <article
                key={versionId}
                className="aroha-card-sm flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="space-y-1">
                  <p className="font-medium text-[#0A1628]">
                    {item.topicId?.title || item.topicTitle || `Topic ${topicId}`}
                  </p>
                  <p className="text-xs text-[#475569]">
                    Version {item.version || 1} · {item.status || 'in_review'}
                    {item.changeSummary ? ` · ${item.changeSummary}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`${basePath}/topics/${topicId}/content`}
                    className="aroha-btn-secondary py-1.5 text-xs"
                  >
                    Open Editor
                  </Link>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(item, 'requestChanges')}
                    className="aroha-btn-secondary py-1.5 text-xs disabled:opacity-50"
                  >
                    Request Changes
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(item, 'approve')}
                    className="aroha-btn-secondary py-1.5 text-xs text-[#2563EB] disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(item, 'publish')}
                    className="aroha-btn-primary py-1.5 text-xs disabled:opacity-50"
                  >
                    Publish
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ReviewQueuePage;
