import { Link } from 'react-router-dom';

const SECTIONS = [
  {
    title: 'Using AROHA',
    body: 'Use the platform for personal, educational purposes. Provide accurate account information and keep your credentials secure.',
  },
  {
    title: 'Content',
    body: 'Academic content is provided for study support. Only published, verified material is shown to students. Question papers and sources are attributed where known, and unverified or extracted material is marked as such.',
  },
  {
    title: 'Acceptable use',
    body: 'Do not attempt to misuse the platform, interfere with its operation, or redistribute restricted content without permission.',
  },
  {
    title: 'Availability',
    body: 'AROHA is provided as-is during its pilot phase. We do not guarantee that any content is complete, error-free, or a substitute for official course materials or academic advice.',
  },
];

export default function TermsPage() {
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
        <h1 className="aroha-heading mt-3 text-4xl">Terms of Use</h1>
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