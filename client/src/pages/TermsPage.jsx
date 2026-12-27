import { Link } from 'react-router-dom';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-lg font-bold text-slate-900">AROHA</Link>
          <Link to="/" className="text-sm text-slate-600 hover:text-slate-900">Back to home</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold text-slate-900">Terms of Use</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: 26 December 2026</p>

        <section className="prose max-w-none mt-8 space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Using AROHA</h2>
          <p>
            Use the platform for personal, educational purposes. Provide accurate account information
            and keep your credentials secure.
          </p>
          <h2 className="text-xl font-semibold text-slate-900">Content</h2>
          <p>
            Academic content is provided for study support. Only published, verified material is shown
            to students. Question papers and sources are attributed where known, and unverified or
            extracted material is marked as such.
          </p>
          <h2 className="text-xl font-semibold text-slate-900">Acceptable use</h2>
          <p>
            Do not attempt to misuse the platform, interfere with its operation, or redistribute
            restricted content without permission.
          </p>
          <h2 className="text-xl font-semibold text-slate-900">Availability</h2>
          <p>
            AROHA is provided as-is during its pilot phase. We do not guarantee that any content is
            complete, error-free, or a substitute for official course materials or academic advice.
          </p>
        </section>
      </main>
    </div>
  );
}