import { Link } from 'react-router-dom';

const SECTIONS = [
  {
    title: 'What we collect',
    body: 'We collect the account details you provide (your email address and password), the academic profile you choose to share, your learning progress, bookmarks, and any feedback you submit about content.',
  },
  {
    title: 'How we use it',
    body: 'We use these details to provide account access, show you applicable subjects and content, track your learning, and operate and improve the platform. We do not sell personal data.',
  },
  {
    title: 'Retention and access',
    body: 'We keep account data for as long as your account is active. Administrators may inspect account records only where permitted and logged by the platform. You can request access to or deletion of your account data by contacting the platform administrator.',
  },
  {
    title: 'Your choices',
    body: 'You can update your profile, clear your bookmarks, and delete your account through the application or by contacting your administrator.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="aroha-canvas min-h-screen">
      <header className="border-b border-[#E2ECFF] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="text-lg font-semibold tracking-tight text-[#0A1628]">AROHA</Link>
          <Link to="/" className="text-sm font-medium text-[#475569] transition hover:text-[#2563EB]">
            Back to home
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="aroha-eyebrow">Legal</p>
        <h1 className="aroha-heading mt-3 text-4xl">Privacy</h1>
        <p className="mt-3 text-sm tabular-nums text-[#94A3B8]">Last updated: 26 December 2026</p>

        <div className="mt-10 divide-y divide-[#E2ECFF] border-t border-[#E2ECFF]">
          {SECTIONS.map((sec) => (
            <section key={sec.title} className="py-7">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0A1628]">
                {sec.title}
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">{sec.body}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}