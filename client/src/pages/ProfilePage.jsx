import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  Users,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { AvatarPickerModal } from '../components/AvatarPickerModal.jsx';
import { getInitials } from '../utils/avatarImage.js';

const YEAR_OPTIONS = [
  '',
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
  'Alumni',
];

const EMPTY_FORM = {
  fullName: '',
  nickname: '',
  bio: '',
  location: { city: '', state: '', country: 'India' },
  avatarSource: 'none',
  avatarId: null,
  avatarDataUrl: null,
  avatarPreviewUrl: null,
  isProfilePublic: false,
  academicSnapshot: {
    institutionId: '',
    universityName: '',
    collegeName: '',
    programmeName: '',
    branchName: '',
    yearLabel: '',
    semesterNumber: '',
  },
  socialLinks: {
    linkedin: '',
    x: '',
    youtube: '',
    github: '',
  },
};

export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [originalNickname, setOriginalNickname] = useState('');
  const [studentProfile, setStudentProfile] = useState(null);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [handleState, setHandleState] = useState({ status: 'idle', message: '' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return undefined;
    }
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [accountRes, instRes] = await Promise.all([
          api.getMyAccountProfile(),
          api.listInstitutions({ limit: 100 }).catch(() => ({ data: { items: [] } })),
        ]);
        if (!mounted) return;
        const u = accountRes.data?.user || {};
        const sp = accountRes.data?.studentProfile || null;
        setStudentProfile(sp);
        setInstitutions(instRes.data?.items || instRes.data || []);
        setOriginalNickname(u.nickname || '');
        setForm({
          fullName: u.fullName || '',
          nickname: u.nickname || '',
          bio: u.bio || '',
          location: {
            city: u.location?.city || '',
            state: u.location?.state || '',
            country: u.location?.country || 'India',
          },
          avatarSource: u.avatarSource || 'none',
          avatarId: u.avatarId || null,
          avatarDataUrl: null,
          avatarPreviewUrl: u.avatarUrl || null,
          isProfilePublic: Boolean(u.isProfilePublic),
          academicSnapshot: {
            institutionId: u.academicSnapshot?.institutionId || '',
            universityName: u.academicSnapshot?.universityName || '',
            collegeName: u.academicSnapshot?.collegeName || '',
            programmeName: u.academicSnapshot?.programmeName || '',
            branchName: u.academicSnapshot?.branchName || '',
            yearLabel: u.academicSnapshot?.yearLabel || '',
            semesterNumber: u.academicSnapshot?.semesterNumber || '',
          },
          socialLinks: {
            linkedin: u.socialLinks?.linkedin || '',
            x: u.socialLinks?.x || '',
            youtube: u.socialLinks?.youtube || '',
            github: u.socialLinks?.github || '',
          },
        });
      } catch (err) {
        if (!mounted) return;
        setError(err.message || 'Could not load profile details.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [user]);

  // Debounced live handle availability check
  useEffect(() => {
    const cleaned = form.nickname.trim().toLowerCase();
    if (!cleaned) {
      setHandleState({ status: 'idle', message: '' });
      return undefined;
    }
    if (cleaned === originalNickname) {
      setHandleState({ status: 'current', message: 'Your current handle' });
      return undefined;
    }
    setHandleState({ status: 'checking', message: 'Checking availability...' });
    const timer = setTimeout(async () => {
      try {
        const res = await api.checkHandleAvailability(cleaned);
        if (res.data?.available) {
          setHandleState({ status: 'available', message: 'Handle is available' });
        } else {
          setHandleState({ status: 'taken', message: res.data?.reason || 'Handle unavailable' });
        }
      } catch {
        setHandleState({ status: 'idle', message: '' });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [form.nickname, originalNickname]);

  const personalUrl = useMemo(() => {
    const handle = form.nickname.trim().toLowerCase();
    if (!handle) return '';
    return `${window.location.origin}/@${handle}`;
  }, [form.nickname]);

  const handleCopyLink = async () => {
    if (!personalUrl) return;
    try {
      await navigator.clipboard.writeText(personalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleUniversitySelect = (value) => {
    if (!value) {
      setForm((prev) => ({
        ...prev,
        academicSnapshot: { ...prev.academicSnapshot, institutionId: '', universityName: '' },
      }));
      return;
    }
    const found = institutions.find((i) => String(i._id) === value);
    setForm((prev) => ({
      ...prev,
      academicSnapshot: {
        ...prev.academicSnapshot,
        institutionId: found ? found._id : '',
        universityName: found ? found.name : value,
      },
    }));
  };

  const handleAvatarApply = ({ avatarSource, avatarId, avatarDataUrl, previewUrl }) => {
    setForm((prev) => ({
      ...prev,
      avatarSource,
      avatarId,
      avatarDataUrl,
      avatarPreviewUrl: previewUrl,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (handleState.status === 'taken') {
      setError(handleState.message || 'Choose an available handle before saving.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        nickname: form.nickname.trim().toLowerCase() || null,
        bio: form.bio.trim(),
        isProfilePublic: form.isProfilePublic,
        location: {
          city: form.location.city.trim(),
          state: form.location.state.trim(),
          country: form.location.country.trim() || 'India',
        },
        academicSnapshot: {
          institutionId: form.academicSnapshot.institutionId || null,
          universityName: form.academicSnapshot.universityName.trim(),
          collegeName: form.academicSnapshot.collegeName.trim(),
          programmeName: form.academicSnapshot.programmeName.trim(),
          branchName: form.academicSnapshot.branchName.trim(),
          yearLabel: form.academicSnapshot.yearLabel,
          semesterNumber: form.academicSnapshot.semesterNumber
            ? Number(form.academicSnapshot.semesterNumber)
            : null,
        },
        socialLinks: {
          linkedin: form.socialLinks.linkedin.trim(),
          x: form.socialLinks.x.trim(),
          youtube: form.socialLinks.youtube.trim(),
          github: form.socialLinks.github.trim(),
        },
      };

      if (form.avatarSource === 'none') {
        payload.avatarSource = 'none';
      } else if (form.avatarSource === 'gallery' && form.avatarId) {
        payload.avatarSource = 'gallery';
        payload.avatarId = form.avatarId;
      } else if (form.avatarSource === 'upload' && form.avatarDataUrl) {
        payload.avatarSource = 'upload';
        payload.avatarDataUrl = form.avatarDataUrl;
      }

      const res = await api.updateMyAccountProfile(payload);
      const updated = res.data?.user;
      if (updated) {
        setOriginalNickname(updated.nickname || '');
        setForm((prev) => ({
          ...prev,
          fullName: updated.fullName || '',
          nickname: updated.nickname || '',
          avatarSource: updated.avatarSource || 'none',
          avatarId: updated.avatarId || null,
          avatarDataUrl: null,
          avatarPreviewUrl: updated.avatarUrl || null,
        }));
        updateUser({
          fullName: updated.fullName,
          nickname: updated.nickname,
          avatarUrl: updated.avatarUrl,
        });
      }
      setSuccessMsg('Profile saved.');
    } catch (err) {
      setError(err.message || 'Failed to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading profile...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl">
        <header className="border-b border-[#E2ECFF] pb-8">
          <p className="aroha-eyebrow">Settings &amp; Account</p>
          <h2 className="aroha-heading mt-3 text-3xl sm:text-4xl">Profile &amp; Settings</h2>
          <p className="mt-3 text-base text-[#475569]">
            You are exploring AROHA as a guest. Progress and bookmarks are stored locally in this browser.
          </p>
        </header>

        <div className="divide-y divide-[#E2ECFF]">
          <section className="flex flex-wrap items-center justify-between gap-6 py-8">
            <div className="max-w-md">
              <h3 className="text-base font-semibold text-[#0A1628]">Claim your student profile</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                Sign in or create a student account to edit your bio, upload or pick an avatar, reserve your /@nickname link, and join university waitlists.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login" className="aroha-btn-primary">
                <span>Sign in</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <Link to="/register" className="aroha-btn-secondary">
                Create account
              </Link>
            </div>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-6 py-8">
            <div className="max-w-md">
              <h3 className="text-base font-semibold text-[#0A1628]">Legal &amp; privacy</h3>
              <p className="mt-1.5 text-sm text-[#475569]">
                Review how AROHA handles academic records and local browser preferences.
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm font-medium text-[#2563EB]">
              <Link to="/privacy" className="hover:underline">Privacy</Link>
              <span className="text-[#94A3B8]" aria-hidden="true">·</span>
              <Link to="/terms" className="hover:underline">Terms</Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  const initials = getInitials(form.fullName, user.email);
  const selectedUniversityValue = form.academicSnapshot.institutionId || form.academicSnapshot.universityName || '';

  return (
    <div className="mx-auto max-w-3xl">
      <header className="border-b border-[#E2ECFF] pb-8">
        <p className="aroha-eyebrow">Profile &amp; Identity</p>
        <h2 className="aroha-heading mt-3 text-3xl sm:text-4xl">Profile &amp; Settings</h2>
        <p className="mt-3 max-w-xl text-base text-[#475569]">
          Manage how you appear across AROHA, reserve your personal profile link, and keep your university details up to date.
        </p>
      </header>

      <form onSubmit={handleSave} className="divide-y divide-[#E2ECFF]">
        {/* Identity & Avatar */}
        <section aria-labelledby="heading-identity" className="space-y-6 py-8">
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setAvatarModalOpen(true)}
              aria-label="Change profile photo or avatar"
              className="focus-ring group relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[#E2ECFF] bg-[#EBF2FF] text-[#2563EB]"
            >
              {form.avatarPreviewUrl ? (
                <img
                  src={form.avatarPreviewUrl}
                  alt={form.fullName || 'Profile avatar'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-xl font-semibold">
                  {initials}
                </span>
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-[#0A1628]/45 text-white opacity-0 transition group-hover:opacity-100">
                <Camera className="h-5 w-5" strokeWidth={1.75} />
              </span>
            </button>

            <div className="min-w-0 flex-1">
              <h3 id="heading-identity" className="text-base font-semibold text-[#0A1628]">
                {form.fullName || 'Add your name'}
              </h3>
              <p className="mt-0.5 truncate text-sm text-[#475569]">
                {user.email}
                {form.nickname && (
                  <>
                    <span className="mx-1.5 text-[#94A3B8]">·</span>
                    <span className="text-[#2563EB]">@{form.nickname.trim().toLowerCase()}</span>
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setAvatarModalOpen(true)}
                className="aroha-btn-secondary mt-3 py-1.5 text-xs"
              >
                Choose avatar or upload photo
              </button>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-fullname" className="mb-1.5 block text-xs font-medium text-[#475569]">
                Full name
              </label>
              <input
                id="profile-fullname"
                type="text"
                maxLength={80}
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="e.g., Ananya Chatterjee"
                className="aroha-input"
              />
            </div>

            <div>
              <label htmlFor="profile-nickname" className="mb-1.5 block text-xs font-medium text-[#475569]">
                Unique handle
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-sm text-[#94A3B8]">@</span>
                <input
                  id="profile-nickname"
                  type="text"
                  maxLength={30}
                  value={form.nickname}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      nickname: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
                    }))
                  }
                  placeholder="your-handle"
                  className="aroha-input pl-7"
                />
              </div>
              {handleState.message && (
                <p
                  className={`mt-1.5 text-xs ${
                    handleState.status === 'available' || handleState.status === 'current'
                      ? 'text-[#2563EB]'
                      : handleState.status === 'taken'
                        ? 'text-red-700'
                        : 'text-[#94A3B8]'
                  }`}
                >
                  {handleState.message}
                </p>
              )}
            </div>
          </div>

          {/* Personal Link & Privacy Toggle */}
          <div className="rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#2563EB]">
                  Personal Profile Link
                </p>
                {personalUrl ? (
                  <p className="mt-1 truncate text-sm font-medium text-[#0A1628]">
                    {personalUrl}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-[#475569]">
                    Set a unique handle above to claim your shareable AROHA card.
                  </p>
                )}
              </div>
              {personalUrl && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="aroha-btn-secondary py-1.5 text-xs"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy link'}</span>
                  </button>
                  <Link
                    to={`/@${form.nickname.trim().toLowerCase()}`}
                    className="aroha-btn-secondary py-1.5 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Preview card</span>
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-4 border-t border-[#E2ECFF] pt-4">
              <div className="flex items-start gap-2.5">
                {form.isProfilePublic ? (
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" strokeWidth={1.75} />
                ) : (
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]" strokeWidth={1.75} />
                )}
                <div>
                  <p className="text-sm font-medium text-[#0A1628]">
                    {form.isProfilePublic ? 'Public profile card enabled' : 'Profile card is private'}
                  </p>
                  <p className="text-xs text-[#475569]">
                    {form.isProfilePublic
                      ? 'Anyone with your link sees your name, bio, location, academics, and social links. Your email is never shown.'
                      : 'Visitors to your link only see that this handle is reserved and private.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.isProfilePublic}
                aria-label="Toggle public profile card visibility"
                onClick={() => setForm((p) => ({ ...p, isProfilePublic: !p.isProfilePublic }))}
                className={`focus-ring relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                  form.isProfilePublic ? 'bg-[#2563EB]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                    form.isProfilePublic ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="profile-bio" className="text-xs font-medium text-[#475569]">
                Bio
              </label>
              <span className="text-xs tabular-nums text-[#94A3B8]">
                {form.bio.length}/280
              </span>
            </div>
            <textarea
              id="profile-bio"
              rows={3}
              maxLength={280}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              placeholder="A brief note about what you study, build, or prepare for..."
              className="aroha-input resize-none"
            />
          </div>
        </section>

        {/* Location */}
        <section aria-labelledby="heading-location" className="space-y-5 py-8">
          <h3 id="heading-location" className="aroha-eyebrow">Location</h3>
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="profile-city" className="mb-1.5 block text-xs font-medium text-[#475569]">
                City
              </label>
              <input
                id="profile-city"
                type="text"
                maxLength={60}
                value={form.location.city}
                onChange={(e) =>
                  setForm((p) => ({ ...p, location: { ...p.location, city: e.target.value } }))
                }
                placeholder="Kolkata"
                className="aroha-input"
              />
            </div>
            <div>
              <label htmlFor="profile-state" className="mb-1.5 block text-xs font-medium text-[#475569]">
                State
              </label>
              <input
                id="profile-state"
                type="text"
                maxLength={60}
                value={form.location.state}
                onChange={(e) =>
                  setForm((p) => ({ ...p, location: { ...p.location, state: e.target.value } }))
                }
                placeholder="West Bengal"
                className="aroha-input"
              />
            </div>
            <div>
              <label htmlFor="profile-country" className="mb-1.5 block text-xs font-medium text-[#475569]">
                Country
              </label>
              <input
                id="profile-country"
                type="text"
                maxLength={60}
                value={form.location.country}
                onChange={(e) =>
                  setForm((p) => ({ ...p, location: { ...p.location, country: e.target.value } }))
                }
                placeholder="India"
                className="aroha-input"
              />
            </div>
          </div>
        </section>

        {/* Academic Details */}
        <section aria-labelledby="heading-academic" className="space-y-5 py-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="heading-academic" className="aroha-eyebrow">Academic Details</h3>
            {user.role === 'student' && (
              <Link to="/app/onboarding" className="text-xs font-medium text-[#2563EB] hover:underline">
                {studentProfile?.status === 'completed' ? 'Update syllabus mapping' : 'Complete syllabus onboarding'}
              </Link>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-university" className="mb-1.5 block text-xs font-medium text-[#475569]">
                University
              </label>
              <select
                id="profile-university"
                value={selectedUniversityValue}
                onChange={(e) => handleUniversitySelect(e.target.value)}
                className="aroha-input bg-white"
              >
                <option value="">Select university</option>
                {institutions.map((inst) => (
                  <option key={inst._id} value={inst._id}>
                    {inst.name}
                  </option>
                ))}
                <option value="MAKAUT">MAKAUT (West Bengal)</option>
                <option value="Jadavpur University">Jadavpur University</option>
                <option value="IIEST Shibpur">IIEST Shibpur</option>
                <option value="Anna University">Anna University</option>
                <option value="VTU">VTU (Visvesvaraya Technological University)</option>
                <option value="AKTU">AKTU</option>
                <option value="Savitribai Phule Pune University">Savitribai Phule Pune University</option>
              </select>
            </div>

            <div>
              <label htmlFor="profile-college" className="mb-1.5 block text-xs font-medium text-[#475569]">
                College
              </label>
              <input
                id="profile-college"
                type="text"
                maxLength={120}
                value={form.academicSnapshot.collegeName}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    academicSnapshot: { ...p.academicSnapshot, collegeName: e.target.value },
                  }))
                }
                placeholder="Your affiliated college"
                className="aroha-input"
              />
            </div>

            <div>
              <label htmlFor="profile-programme" className="mb-1.5 block text-xs font-medium text-[#475569]">
                Programme
              </label>
              <input
                id="profile-programme"
                type="text"
                maxLength={80}
                value={form.academicSnapshot.programmeName}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    academicSnapshot: { ...p.academicSnapshot, programmeName: e.target.value },
                  }))
                }
                placeholder="B.Tech"
                className="aroha-input"
              />
            </div>

            <div>
              <label htmlFor="profile-branch" className="mb-1.5 block text-xs font-medium text-[#475569]">
                Branch / Discipline
              </label>
              <input
                id="profile-branch"
                type="text"
                maxLength={80}
                value={form.academicSnapshot.branchName}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    academicSnapshot: { ...p.academicSnapshot, branchName: e.target.value },
                  }))
                }
                placeholder="Computer Science & Engineering"
                className="aroha-input"
              />
            </div>

            <div>
              <label htmlFor="profile-year" className="mb-1.5 block text-xs font-medium text-[#475569]">
                Year
              </label>
              <select
                id="profile-year"
                value={form.academicSnapshot.yearLabel}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    academicSnapshot: { ...p.academicSnapshot, yearLabel: e.target.value },
                  }))
                }
                className="aroha-input bg-white"
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr || 'empty'} value={yr}>
                    {yr || 'Select year'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-semester" className="mb-1.5 block text-xs font-medium text-[#475569]">
                Semester
              </label>
              <select
                id="profile-semester"
                value={form.academicSnapshot.semesterNumber}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    academicSnapshot: { ...p.academicSnapshot, semesterNumber: e.target.value },
                  }))
                }
                className="aroha-input bg-white"
              >
                <option value="">Select semester</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Social Links */}
        <section aria-labelledby="heading-socials" className="space-y-5 py-8">
          <div>
            <h3 id="heading-socials" className="aroha-eyebrow">Social Links</h3>
            <p className="mt-1.5 text-xs text-[#475569]">
              Use full <span className="font-medium text-[#0A1628]">https://</span> URLs for LinkedIn, X, YouTube, or GitHub.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="social-linkedin" className="mb-1.5 block text-xs font-medium text-[#475569]">
                LinkedIn
              </label>
              <input
                id="social-linkedin"
                type="url"
                value={form.socialLinks.linkedin}
                onChange={(e) =>
                  setForm((p) => ({ ...p, socialLinks: { ...p.socialLinks, linkedin: e.target.value } }))
                }
                placeholder="https://linkedin.com/in/username"
                className="aroha-input"
              />
            </div>
            <div>
              <label htmlFor="social-x" className="mb-1.5 block text-xs font-medium text-[#475569]">
                X (Twitter)
              </label>
              <input
                id="social-x"
                type="url"
                value={form.socialLinks.x}
                onChange={(e) =>
                  setForm((p) => ({ ...p, socialLinks: { ...p.socialLinks, x: e.target.value } }))
                }
                placeholder="https://x.com/username"
                className="aroha-input"
              />
            </div>
            <div>
              <label htmlFor="social-youtube" className="mb-1.5 block text-xs font-medium text-[#475569]">
                YouTube
              </label>
              <input
                id="social-youtube"
                type="url"
                value={form.socialLinks.youtube}
                onChange={(e) =>
                  setForm((p) => ({ ...p, socialLinks: { ...p.socialLinks, youtube: e.target.value } }))
                }
                placeholder="https://youtube.com/@channel"
                className="aroha-input"
              />
            </div>
            <div>
              <label htmlFor="social-github" className="mb-1.5 block text-xs font-medium text-[#475569]">
                GitHub
              </label>
              <input
                id="social-github"
                type="url"
                value={form.socialLinks.github}
                onChange={(e) =>
                  setForm((p) => ({ ...p, socialLinks: { ...p.socialLinks, github: e.target.value } }))
                }
                placeholder="https://github.com/username"
                className="aroha-input"
              />
            </div>
          </div>
        </section>

        {/* Save Bar */}
        <section className="flex flex-wrap items-center justify-between gap-4 py-6">
          <div className="min-w-0 flex-1">
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            {successMsg && (
              <p role="status" className="text-sm font-medium text-[#2563EB]">
                {successMsg}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={saving || handleState.status === 'taken'}
            className="aroha-btn-primary px-6 py-2.5 text-sm disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </section>
      </form>

      {/* Secondary Quiet Sections */}
      <div className="divide-y divide-[#E2ECFF] border-t border-[#E2ECFF]">
        <section className="flex flex-wrap items-center justify-between gap-4 py-7">
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" strokeWidth={1.75} />
            <div>
              <h3 className="text-sm font-semibold text-[#0A1628]">
                University Community Servers · Coming soon
              </h3>
              <p className="mt-1 text-xs text-[#475569]">
                Join the waitlist for verified Indian university study servers, branch rooms, and PYQ discussions.
              </p>
            </div>
          </div>
          <Link to="/app/community" className="aroha-btn-secondary py-2 text-xs">
            Explore waitlist
          </Link>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 py-7">
          <div>
            <h3 className="text-sm font-semibold text-[#0A1628]">Account email</h3>
            <p className="mt-1 text-xs text-[#475569]">
              {user.email} · {user.role} · Email changes are managed by your administrator.
            </p>
          </div>
        </section>
      </div>

      <AvatarPickerModal
        open={avatarModalOpen}
        currentSelection={{
          avatarSource: form.avatarSource,
          avatarId: form.avatarId,
          avatarUrl: form.avatarPreviewUrl,
        }}
        onClose={() => setAvatarModalOpen(false)}
        onApply={handleAvatarApply}
      />
    </div>
  );
}

export default ProfilePage;