import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { ArrowRight } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';

function CompletionRing({ percent }) {
  const size = 128;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative mx-auto flex h-32 w-32 items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EBF2FF"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#2563EB"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
          {clamped}%
        </span>
        <span className="text-[11px] text-[#475569]">Complete</span>
      </div>
    </div>
  );
}

CompletionRing.propTypes = {
  percent: PropTypes.number.isRequired,
};

export function ProgressPage() {
  const { user } = useAuth();
  const [offerings, setOfferings] = useState([]);
  const [subjectSummaries, setSubjectSummaries] = useState([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isStaff = user?.role === 'super_admin' || user?.role === 'operator';

  useEffect(() => {
    let mounted = true;
    async function loadOfferings() {
      try {
        const client = user ? api : guestApi;
        const res = await client.listApplicableSubjectOfferings();
        if (!mounted) return;
        const items = res.data?.items || [];
        setOfferings(items);
        if (items.length > 0 && !selectedOfferingId) {
          setSelectedOfferingId(items[0]._id);
        }

        if (isStaff) {
          setSubjectSummaries([]);
          return;
        }

        const summaries = await Promise.all(
          items.slice(0, 4).map(async (offering) => {
            try {
              const pRes = await client.getProgress(offering._id);
              const topics = pRes.data?.topics || [];
              const done = topics.filter((t) => t.status === 'completed').length;
              const pct = topics.length > 0 ? Math.round((done / topics.length) * 100) : 0;
              return {
                id: offering._id,
                title: offering.subjectId?.title || 'Subject',
                pct,
                done,
                total: topics.length,
              };
            } catch {
              return {
                id: offering._id,
                title: offering.subjectId?.title || 'Subject',
                pct: 0,
                done: 0,
                total: 0,
              };
            }
          })
        );
        if (mounted) setSubjectSummaries(summaries);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadOfferings();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isStaff]);

  useEffect(() => {
    if (!selectedOfferingId || isStaff) {
      if (isStaff) setProgress({ topics: [], lastLocation: {} });
      return;
    }
    let mounted = true;
    async function loadProgress() {
      try {
        const client = user ? api : guestApi;
        const res = await client.getProgress(selectedOfferingId);
        if (!mounted) return;
        setProgress(res.data || { topics: [], lastLocation: {} });
      } catch (err) {
        if (mounted) setError(err.message);
      }
    }
    loadProgress();
    return () => { mounted = false; };
  }, [selectedOfferingId, user, isStaff]);

  if (loading && !offerings.length) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading progress...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Could not load progress</p>
        <p className="mt-2 text-sm text-[#475569]">{error}</p>
      </div>
    );
  }

  if (offerings.length === 0) {
    return (
      <div className="aroha-card-sm p-12 text-center">
        <p className="font-medium text-[#0A1628]">No subjects available</p>
        <p className="mt-2 text-sm text-[#475569]">
          Complete your academic profile to see your applicable subjects and track progress.
        </p>
        <Link to="/app/onboarding" className="aroha-btn-primary mt-6">
          Complete Profile
        </Link>
      </div>
    );
  }

  const allTopics = progress?.topics || [];
  const completedTopics = allTopics.filter((t) => t.status === 'completed');
  const inProgressTopics = allTopics.filter((t) => t.status === 'in_progress');
  const notStartedTopics = allTopics.filter((t) => t.status === 'not_started');
  const totalTopics = completedTopics.length + inProgressTopics.length + notStartedTopics.length;
  const completionPercentage = totalTopics > 0 ? Math.round((completedTopics.length / totalTopics) * 100) : 0;
  const pendingCount = inProgressTopics.length + notStartedTopics.length;
  const goalTarget = Math.min(100, Math.max(25, Math.ceil((completionPercentage + 15) / 5) * 5));

  const recentActivity = [...completedTopics, ...inProgressTopics]
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))
    .slice(0, 5);

  return (
    <div className="space-y-10">
      <section
        aria-labelledby="heading-progress"
        className="flex flex-wrap items-end justify-between gap-6 border-b border-[#E2ECFF] pb-8"
      >
        <div>
          <p className="aroha-eyebrow">Progress &amp; Analytics</p>
          <h2 id="heading-progress" className="aroha-heading mt-3 text-3xl sm:text-4xl">
            Know exactly where you stand.
          </h2>
          <p className="mt-3 text-base text-[#475569]">
            Track completed topics, momentum, and subject progress in one place.
          </p>
        </div>

        <div className="min-w-[220px]">
          <label htmlFor="progress-subject" className="aroha-eyebrow mb-2 block">
            Subject Focus
          </label>
          <select
            id="progress-subject"
            value={selectedOfferingId || ''}
            onChange={(e) => setSelectedOfferingId(e.target.value)}
            className="aroha-input"
          >
            {offerings.map((offering) => (
              <option key={offering._id} value={offering._id}>
                {offering.subjectId?.title || 'Subject'}
                {offering.semesterNumber ? ` · Sem ${offering.semesterNumber}` : ''}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 4-Card Asymmetric Bento Grid (matches Landing Section 7) */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-12">
        {/* 1. Completion Ring */}
        <div className="aroha-card-sm flex flex-col justify-between p-6 sm:col-span-5">
          <p className="text-sm font-semibold text-[#0A1628]">Completion</p>
          <div className="my-5">
            <CompletionRing percent={completionPercentage} />
          </div>
          <div className="grid grid-cols-2 divide-x divide-[#E2ECFF] border-t border-[#E2ECFF] pt-4 text-center">
            <div>
              <p className="text-lg font-semibold tabular-nums text-[#0A1628]">
                {completedTopics.length}
              </p>
              <p className="text-xs text-[#475569]">Completed</p>
            </div>
            <div>
              <p className="text-lg font-semibold tabular-nums text-[#0A1628]">
                {pendingCount}
              </p>
              <p className="text-xs text-[#475569]">Remaining</p>
            </div>
          </div>
        </div>

        {/* 2. Subject-wise Progress Bars */}
        <div className="aroha-card-sm flex flex-col justify-between p-6 sm:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#0A1628]">Subject-wise Progress</p>
            <span className="rounded-full bg-[#EBF2FF] px-3 py-1 text-[11px] font-medium text-[#2563EB]">
              Active
            </span>
          </div>

          <div className="mt-6 space-y-5">
            {subjectSummaries.map((subj) => (
              <div key={subj.id}>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0A1628]">{subj.title}</span>
                  <span className="font-semibold tabular-nums text-[#2563EB]">{subj.pct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBF2FF]">
                  <div
                    className="h-full rounded-full bg-[#2563EB] transition-all"
                    style={{ width: `${subj.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Recent Activity Timeline */}
        <div className="aroha-card-sm p-6 sm:col-span-7">
          <p className="text-sm font-semibold text-[#0A1628]">Recent Activity</p>
          {recentActivity.length === 0 ? (
            <p className="mt-4 text-sm text-[#475569]">
              No completed topics yet. Open any topic and mark it complete to build your study timeline.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-[#E2ECFF]">
              {recentActivity.map((topic) => (
                <li key={topic.topicId} className="flex items-center justify-between gap-4 py-3 text-xs">
                  <Link
                    to={`/subjects/${selectedOfferingId}/chapter/${topic.chapterSlug}/topic/${topic.slug}`}
                    className="flex min-w-0 items-center gap-3 font-medium text-[#0A1628] transition hover:text-[#2563EB]"
                  >
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        topic.status === 'completed' ? 'bg-[#2563EB]' : 'bg-[#93C5FD]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{topic.topicTitle || 'Topic'}</span>
                  </Link>
                  <span className="shrink-0 tabular-nums text-[#475569]">
                    {topic.completedAt ? new Date(topic.completedAt).toLocaleDateString() : 'In progress'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 4. Single Solid Royal Blue Goal Card */}
        <div className="flex flex-col justify-between rounded-2xl bg-[#2563EB] p-6 text-white shadow-glass sm:col-span-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#EBF2FF]">
              Goal
            </p>
            <p className="mt-3 font-display text-2xl font-semibold leading-snug tracking-tight text-white">
              Aim for {goalTarget}% mastery in this subject
            </p>
            <p className="mt-2 text-xs text-[#EBF2FF]">
              {completedTopics.length} of {totalTopics} topics completed so far.
            </p>
          </div>
          <Link
            to={`/subjects/${selectedOfferingId}`}
            className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#2563EB] transition hover:bg-[#EBF2FF]"
          >
            <span>Continue</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Hairline Topic Breakdown */}
      <section aria-labelledby="heading-topics">
        <h3 id="heading-topics" className="aroha-eyebrow mb-4">
          All Topics
        </h3>
        <div className="divide-y divide-[#E2ECFF] border-y border-[#E2ECFF]">
          {allTopics.map((topic) => {
            const statusLabel =
              topic.status === 'completed'
                ? 'Completed'
                : topic.status === 'in_progress'
                  ? 'In progress'
                  : 'Not started';
            const badgeStyle =
              topic.status === 'completed'
                ? 'bg-[#EBF2FF] text-[#2563EB]'
                : topic.status === 'in_progress'
                  ? 'bg-[#F8FAFF] text-[#0A1628] border border-[#93C5FD]'
                  : 'bg-[#F8FAFF] text-[#475569] border border-[#E2ECFF]';
            return (
              <Link
                key={topic.topicId}
                to={`/subjects/${selectedOfferingId}/chapter/${topic.chapterSlug}/topic/${topic.slug}`}
                className="group flex items-center justify-between gap-4 py-4 transition hover:bg-[#FFFFFF]/70 sm:px-3"
              >
                <span className="text-sm font-medium text-[#0A1628] transition group-hover:text-[#2563EB]">
                  {topic.topicTitle || 'Topic'}
                </span>
                <div className="flex shrink-0 items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${badgeStyle}`}>
                    {statusLabel}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#2563EB]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default ProgressPage;