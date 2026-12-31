import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Hash, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../contexts/AuthContext.jsx';

const POPULAR_INDIAN_UNIVERSITIES = [
  'MAKAUT (West Bengal)',
  'Jadavpur University',
  'IIEST Shibpur',
  'NIT Durgapur',
  'Anna University',
  'VTU (Visvesvaraya Technological University)',
  'AKTU',
  'Savitribai Phule Pune University',
  'Mumbai University',
  'Delhi Technological University',
];

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Alumni'];

export function CommunityPage() {
  const { user } = useAuth();
  const [institutions, setInstitutions] = useState([]);
  const [myEntries, setMyEntries] = useState([]);
  const [selectedUni, setSelectedUni] = useState('');
  const [customUni, setCustomUni] = useState('');
  const [branch, setBranch] = useState('');
  const [yearLabel, setYearLabel] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    api
      .listInstitutions({ limit: 100 })
      .then((res) => {
        if (!active) return;
        setInstitutions(res.data?.items || res.data || []);
      })
      .catch(() => {});

    if (user) {
      api
        .getMyWaitlist()
        .then((res) => {
          if (!active) return;
          setMyEntries(res.data?.items || []);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [user]);

  const universityOptions = [
    ...institutions.map((i) => ({ id: i._id, name: i.name })),
    ...POPULAR_INDIAN_UNIVERSITIES.filter(
      (name) => !institutions.some((i) => i.name.toLowerCase() === name.toLowerCase())
    ).map((name) => ({ id: '', name })),
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const isOther = selectedUni === '__other__';
    const uniName = (isOther ? customUni : selectedUni).trim();
    if (!uniName) {
      setError('Select your university or enter its name.');
      return;
    }

    const matchedInst = institutions.find((i) => i.name === uniName);
    setSubmitting(true);
    try {
      const res = await api.joinCommunityWaitlist({
        institutionId: matchedInst?._id || null,
        universityName: uniName,
        branch: branch.trim(),
        yearLabel,
        note: note.trim(),
      });
      const entry = res.data?.entry;
      if (entry) {
        setMyEntries((prev) => {
          const filtered = prev.filter((item) => item.universityName !== entry.universityName);
          return [entry, ...filtered];
        });
      }
      setSuccess(`You are on the waitlist for ${uniName}.`);
      setNote('');
      if (isOther) setCustomUni('');
    } catch (err) {
      setError(err.message || 'Could not join the waitlist.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <header className="border-b border-[#E2ECFF] pb-8">
        <p className="aroha-eyebrow">Community · Coming Soon</p>
        <h1 className="aroha-heading mt-3 text-3xl sm:text-5xl">
          Indian university servers, built for engineering study.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#475569]">
          A focused, Discord-inspired server network inside AROHA — organized by university, branch, and semester. Every campus server goes through admin approval before opening so study rooms stay verified and noise-free.
        </p>
      </header>

      {/* Feature Preview — clean editorial columns without clutter */}
      <section aria-labelledby="heading-preview" className="grid gap-8 border-b border-[#E2ECFF] pb-10 sm:grid-cols-3">
        <div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#2563EB]">
            <Building2 className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <h2 id="heading-preview" className="mt-4 text-base font-semibold text-[#0A1628]">
            Campus Servers
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Dedicated hubs for MAKAUT, Jadavpur, VTU, Anna University, AKTU, and more Indian universities.
          </p>
        </div>

        <div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#2563EB]">
            <Hash className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <h3 className="mt-4 text-base font-semibold text-[#0A1628]">
            Branch &amp; PYQ Channels
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Structured channels tied to real syllabus modules, lab prep, and past year question threads.
          </p>
        </div>

        <div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#2563EB]">
            <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <h3 className="mt-4 text-base font-semibold text-[#0A1628]">
            Admin-Approved Access
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Super Admins review demand and verify university moderators before launching each server.
          </p>
        </div>
      </section>

      {/* Waitlist Form */}
      <section aria-labelledby="heading-waitlist" className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="aroha-eyebrow">Early Access</p>
          <h2 id="heading-waitlist" className="aroha-heading mt-2 text-2xl sm:text-3xl">
            Request your university server
          </h2>
          <p className="mt-2 text-sm text-[#475569]">
            Tell us which Indian university and branch you study in. We launch servers in order of verified student demand.
          </p>

          {!user ? (
            <div className="mt-6 rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] p-6">
              <p className="text-sm text-[#475569]">
                Sign in with your AROHA student account to reserve your spot on the university waitlist.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link to="/login" className="aroha-btn-primary py-2 text-xs">
                  <span>Sign in</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link to="/register" className="aroha-btn-secondary py-2 text-xs">
                  Create account
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="waitlist-uni" className="mb-1.5 block text-xs font-medium text-[#475569]">
                  University
                </label>
                <select
                  id="waitlist-uni"
                  value={selectedUni}
                  onChange={(e) => setSelectedUni(e.target.value)}
                  className="aroha-input bg-white"
                  required
                >
                  <option value="">Select university</option>
                  {universityOptions.map((opt) => (
                    <option key={opt.name} value={opt.name}>
                      {opt.name}
                    </option>
                  ))}
                  <option value="__other__">Other Indian university...</option>
                </select>
              </div>

              {selectedUni === '__other__' && (
                <div>
                  <label htmlFor="waitlist-custom-uni" className="mb-1.5 block text-xs font-medium text-[#475569]">
                    University name
                  </label>
                  <input
                    id="waitlist-custom-uni"
                    type="text"
                    maxLength={140}
                    value={customUni}
                    onChange={(e) => setCustomUni(e.target.value)}
                    placeholder="Enter your university name"
                    className="aroha-input"
                    required
                  />
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="waitlist-branch" className="mb-1.5 block text-xs font-medium text-[#475569]">
                    Branch
                  </label>
                  <input
                    id="waitlist-branch"
                    type="text"
                    maxLength={80}
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="e.g., CSE, ECE, ME"
                    className="aroha-input"
                  />
                </div>
                <div>
                  <label htmlFor="waitlist-year" className="mb-1.5 block text-xs font-medium text-[#475569]">
                    Year
                  </label>
                  <select
                    id="waitlist-year"
                    value={yearLabel}
                    onChange={(e) => setYearLabel(e.target.value)}
                    className="aroha-input bg-white"
                  >
                    <option value="">Select year</option>
                    {YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="waitlist-note" className="mb-1.5 block text-xs font-medium text-[#475569]">
                  What channels should we launch first? (optional)
                </label>
                <textarea
                  id="waitlist-note"
                  rows={2}
                  maxLength={280}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Sem 4 DBMS PYQ threads, placement prep..."
                  className="aroha-input resize-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
              {success && (
                <p role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB]">
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>{success}</span>
                </p>
              )}

              <button type="submit" disabled={submitting} className="aroha-btn-primary py-2.5 text-sm">
                {submitting ? 'Submitting...' : 'Join waitlist'}
              </button>
            </form>
          )}
        </div>

        {/* User's Saved Requests */}
        <aside className="border-t border-[#E2ECFF] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <h3 className="aroha-eyebrow">Your Waitlist Requests</h3>
          {!user ? (
            <p className="mt-4 text-sm text-[#475569]">
              Sign in to view your saved university server requests.
            </p>
          ) : myEntries.length === 0 ? (
            <p className="mt-4 text-sm text-[#475569]">
              You have not joined a university server waitlist yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#E2ECFF]">
              {myEntries.map((entry) => (
                <li key={entry._id} className="py-3.5">
                  <p className="text-sm font-semibold text-[#0A1628]">{entry.universityName}</p>
                  <p className="mt-1 text-xs text-[#475569]">
                    {[entry.branch, entry.yearLabel, entry.status === 'approved' ? 'Approved' : 'Waitlisted']
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </section>
    </div>
  );
}

export default CommunityPage;
