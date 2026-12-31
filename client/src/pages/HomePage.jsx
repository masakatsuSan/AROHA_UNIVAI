import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Cpu, Activity, Sigma, FileText, BarChart3 } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';

const SUBJECT_ICONS = [Activity, Cpu, BookOpen, Sigma];

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [offerings, setOfferings] = useState([]);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        if (!user) {
          const [offeringsRes, resumeRes] = await Promise.all([
            guestApi.listApplicableSubjectOfferings(),
            guestApi.getResume(),
          ]);
          if (!mounted) return;
          setProfile(null);
          setOfferings(offeringsRes?.data?.items || []);
          setResume(resumeRes?.data?.resume || null);
          return;
        }
        const isStaff = user.role === 'super_admin' || user.role === 'operator';
        if (isStaff) {
          const offeringsRes = await api.listApplicableSubjectOfferings().catch(() => null);
          if (!mounted) return;
          setProfile(null);
          setOfferings(offeringsRes?.data?.items || []);
          setResume(null);
          return;
        }
        const [profileRes, offeringsRes, resumeRes] = await Promise.all([
          api.getOnboardingProfile().catch((err) => {
            if (err?.status === 404) return null;
            throw err;
          }),
          api.listApplicableSubjectOfferings(),
          api.getResume().catch((err) => {
            if (err?.status === 404) return null;
            throw err;
          }),
        ]);
        if (!mounted) return;
        setProfile(profileRes?.data?.profile || null);
        setOfferings(offeringsRes?.data?.items || []);
        setResume(resumeRes?.data?.resume || null);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading your dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Could not load your dashboard</p>
        <p className="mt-2 text-sm text-[#475569]">{error}</p>
      </div>
    );
  }

  const isStaff = user?.role === 'super_admin' || user?.role === 'operator';
  const isOnboarded = !user || isStaff || profile?.status === 'completed';

  return (
    <div className="space-y-12">
      {/* Page Header */}
      <section
        aria-labelledby="heading-home"
        className="flex flex-wrap items-end justify-between gap-6 border-b border-[#E2ECFF] pb-8"
      >
        <div className="max-w-2xl">
          <p className="aroha-eyebrow">MAKAUT · Engineering Workspace</p>
          <h2 id="heading-home" className="aroha-heading mt-3 text-3xl sm:text-4xl">
            {user
              ? `Welcome back, ${user.email?.split('@')[0] || 'Student'}`
              : 'Learn what actually matters.'}
          </h2>
          <p className="mt-3 text-base text-[#475569]">
            {!user
              ? 'One structured syllabus at a time. Open any subject for concise theory, formula boxes, and topic-linked PYQs.'
              : isStaff
                ? 'You are previewing the student workspace as an administrator.'
                : isOnboarded
                  ? 'You are all set. Continue learning with your subjects.'
                  : 'Complete your academic profile to unlock your subjects.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isStaff && (
            <Link
              to={user?.role === 'super_admin' ? '/super-admin' : '/ops'}
              className="aroha-btn-primary"
            >
              <span>
                {user?.role === 'super_admin' ? 'Back to Super Admin' : 'Back to Department Ops'}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          )}
          <Link to="/subjects" className={isStaff ? 'aroha-btn-secondary' : 'aroha-btn-primary'}>
            <span>Explore Syllabus</span>
            {!isStaff && <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
          </Link>
          <Link to="/app/pyqs" className="aroha-btn-secondary">
            <span>PYQ Bank</span>
          </Link>
        </div>
      </section>

      {user && !isOnboarded && (
        <section
          aria-labelledby="heading-onboarding"
          className="aroha-card-sm flex flex-wrap items-center justify-between gap-6 bg-[#F8FAFF] p-6 sm:p-8"
        >
          <div className="max-w-xl">
            <p className="aroha-eyebrow">Academic Profile</p>
            <h3 id="heading-onboarding" className="aroha-heading mt-2 text-2xl">
              Academic profile needed
            </h3>
            <p className="mt-2 text-sm text-[#475569]">
              Tell us your college, programme, branch, batch, curriculum and semester so we can show you applicable subjects.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/app/onboarding')}
            className="aroha-btn-primary"
          >
            <span>Complete onboarding</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </section>
      )}

      {resume && (
        <section aria-labelledby="heading-resume">
          <div className="mb-4 flex items-center justify-between">
            <p id="heading-resume" className="aroha-eyebrow">
              Continue learning
            </p>
          </div>
          <div className="aroha-card-sm flex flex-wrap items-center justify-between gap-6 p-6 sm:p-8">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#475569]">Pick up where you left off</p>
              <Link
                to={`/subjects/${resume.subjectOfferingId}/chapter/${resume.chapterSlug}/topic/${resume.topicSlug}`}
                className="aroha-heading mt-2 block text-2xl transition hover:text-[#2563EB]"
              >
                {resume.topicTitle || 'Resume topic'}
              </Link>
              <p className="mt-1.5 text-sm text-[#475569]">Continue where you left off</p>
            </div>
            <Link
              to={`/subjects/${resume.subjectOfferingId}/chapter/${resume.chapterSlug}/topic/${resume.topicSlug}`}
              className="aroha-btn-primary"
            >
              <span>Resume</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* Subjects List */}
      <section aria-labelledby="heading-explore-subjects">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="aroha-eyebrow">{resume ? 'All Subjects' : 'Continue learning'}</p>
            <h3 id="heading-explore-subjects" className="aroha-heading mt-1.5 text-2xl">
              Your engineering syllabus
            </h3>
          </div>
          {offerings.length > 0 && (
            <Link
              to="/subjects"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] transition hover:text-[#1D4ED8]"
            >
              <span>View syllabus</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          )}
        </div>

        {offerings.length === 0 ? (
          <div className="aroha-card-sm p-10 text-center">
            <p className="font-medium text-[#0A1628]">No available subjects yet</p>
            <p className="mt-2 text-sm text-[#475569]">
              {isOnboarded
                ? 'Your profile is complete. Check back later or contact your administrator.'
                : 'Complete your academic profile to see your applicable subjects.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {offerings.map((so, idx) => {
              const Icon = SUBJECT_ICONS[idx % SUBJECT_ICONS.length];
              return (
                <Link
                  key={so._id}
                  to={`/subjects/${so._id}`}
                  className="aroha-card-sm group flex items-start justify-between gap-4 p-6 transition hover:border-[#93C5FD]"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#EBF2FF] text-[#2563EB]">
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#475569] tabular-nums">
                        {so.subjectId?.subjectCode || 'Core'}
                        {so.semesterNumber ? ` · Semester ${so.semesterNumber}` : ''}
                      </p>
                      <h4 className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0A1628] transition group-hover:text-[#2563EB]">
                        {so.subjectId?.title || 'Subject'}
                      </h4>
                    </div>
                  </div>
                  <ArrowRight
                    className="mt-2 h-4 w-4 shrink-0 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#2563EB]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Quiet Quick Links Strip */}
      <section className="grid gap-5 border-t border-[#E2ECFF] pt-10 sm:grid-cols-2">
        <Link
          to="/app/pyqs"
          className="flex items-start gap-4 rounded-2xl border border-[#E2ECFF] bg-[#FFFFFF]/80 p-6 transition hover:border-[#93C5FD]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EBF2FF] text-[#2563EB]">
            <FileText className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h4 className="text-sm font-semibold text-[#0A1628]">PYQ Practice Bank</h4>
            <p className="mt-1 text-sm text-[#475569]">
              Filter verified previous-year questions by subject, year, marks, and difficulty.
            </p>
          </div>
        </Link>

        <Link
          to="/app/progress"
          className="flex items-start gap-4 rounded-2xl border border-[#E2ECFF] bg-[#FFFFFF]/80 p-6 transition hover:border-[#93C5FD]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EBF2FF] text-[#2563EB]">
            <BarChart3 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h4 className="text-sm font-semibold text-[#0A1628]">Progress &amp; Analytics</h4>
            <p className="mt-1 text-sm text-[#475569]">
              Track completed topics, study momentum, and your weekly goal in one calm view.
            </p>
          </div>
        </Link>
      </section>
    </div>
  );
}

export default HomePage;
