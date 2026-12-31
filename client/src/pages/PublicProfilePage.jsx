import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, MapPin, ArrowLeft, ExternalLink } from 'lucide-react';
import { api } from '../api.js';
import { getInitials } from '../utils/avatarImage.js';

function isSafeHttpsUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function PublicProfilePage() {
  const { handle } = useParams();
  const nickname = String(handle || '').replace(/^@/, '').toLowerCase();
  const [state, setState] = useState({ loading: true, error: '', isPrivate: false, profile: null });

  useEffect(() => {
    let active = true;
    setState({ loading: true, error: '', isPrivate: false, profile: null });
    api
      .getPublicProfile(nickname)
      .then((res) => {
        if (!active) return;
        const data = res.data || {};
        setState({
          loading: false,
          error: '',
          isPrivate: Boolean(data.isPrivate),
          profile: data.profile || null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          loading: false,
          error: err?.status === 404 ? 'not_found' : err.message || 'Could not load profile.',
          isPrivate: false,
          profile: null,
        });
      });
    return () => {
      active = false;
    };
  }, [nickname]);

  return (
    <div className="aroha-canvas flex min-h-screen flex-col text-[#0A1628]">
      <header className="flex h-16 items-center justify-between border-b border-[#E2ECFF] bg-white/85 px-6 backdrop-blur-md">
        <Link to="/" className="text-lg font-semibold tracking-tight text-[#0A1628]">
          AROHA
        </Link>
        <Link
          to="/app"
          className="focus-ring inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] transition hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Workspace</span>
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 py-16">
        {state.loading ? (
          <p className="text-center text-sm text-[#475569]">Loading profile...</p>
        ) : state.error === 'not_found' ? (
          <div className="rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center">
            <p className="aroha-eyebrow">Profile Not Found</p>
            <h1 className="aroha-heading mt-3 text-3xl">@{nickname}</h1>
            <p className="mt-3 text-sm text-[#475569]">
              No AROHA student profile uses this handle yet.
            </p>
            <Link to="/app" className="aroha-btn-primary mt-6 inline-flex py-2.5 text-sm">
              Return to AROHA
            </Link>
          </div>
        ) : state.error ? (
          <div className="rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center">
            <p className="text-sm text-[#475569]">{state.error}</p>
          </div>
        ) : state.isPrivate ? (
          <div className="aroha-surface rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF2FF] text-[#2563EB]">
              <Lock className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <p className="aroha-eyebrow mt-5">Private Profile</p>
            <h1 className="aroha-heading mt-2 text-3xl">@{nickname}</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              This handle is reserved on AROHA. The student has kept their profile card private.
            </p>
          </div>
        ) : (
          <article className="aroha-surface rounded-2xl border border-[#E2ECFF] bg-white p-8 sm:p-10">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border border-[#E2ECFF] bg-[#EBF2FF] text-[#2563EB]">
                {state.profile.avatarUrl ? (
                  <img
                    src={state.profile.avatarUrl}
                    alt={state.profile.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-2xl font-semibold">
                    {getInitials(state.profile.fullName, state.profile.nickname)}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#2563EB]">@{state.profile.nickname}</p>
                <h1 className="aroha-heading mt-1 text-3xl sm:text-4xl">
                  {state.profile.fullName}
                </h1>
                {state.profile.location && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#475569]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" strokeWidth={1.75} />
                    <span>{state.profile.location}</span>
                  </p>
                )}
              </div>
            </div>

            {state.profile.bio && (
              <p className="mt-6 text-base leading-relaxed text-[#475569]">
                {state.profile.bio}
              </p>
            )}

            {/* Academic unboxed dot-separated metadata */}
            {(() => {
              const a = state.profile.academics || {};
              const line = [
                a.universityName,
                a.collegeName,
                a.programmeName,
                a.branchName,
                a.yearLabel || (a.semesterNumber ? `Semester ${a.semesterNumber}` : ''),
              ].filter(Boolean);
              if (line.length === 0) return null;
              return (
                <div className="mt-6 border-t border-[#E2ECFF] pt-5">
                  <p className="aroha-eyebrow">Academics</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#0A1628]">
                    {line.join(' · ')}
                  </p>
                </div>
              );
            })()}

            {/* Safe external social links */}
            {(() => {
              const s = state.profile.socialLinks || {};
              const links = [
                { key: 'linkedin', label: 'LinkedIn', url: s.linkedin },
                { key: 'x', label: 'X', url: s.x },
                { key: 'youtube', label: 'YouTube', url: s.youtube },
                { key: 'github', label: 'GitHub', url: s.github },
              ].filter((item) => isSafeHttpsUrl(item.url));
              if (links.length === 0) return null;
              return (
                <div className="mt-6 border-t border-[#E2ECFF] pt-5">
                  <p className="aroha-eyebrow">Links</p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {links.map((item) => (
                      <a
                        key={item.key}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aroha-btn-secondary py-1.5 text-xs"
                      >
                        <span>{item.label}</span>
                        <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                      </a>
                    ))}
                  </div>
                </div>
              );
            })()}
          </article>
        )}
      </main>
    </div>
  );
}

export default PublicProfilePage;
