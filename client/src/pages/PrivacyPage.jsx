import { Link } from 'react-router-dom';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-lg font-bold text-slate-900">AROHA</Link>
          <Link to="/" className="text-sm text-slate-600 hover:text-slate-900">Back to home</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold text-slate-900">Privacy</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: 26 December 2026</p>

        <section className="prose max-w-none mt-8 space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">What we collect</h2>
          <p>
            We collect the account details you provide (your email address and password), the academic
            profile you choose to share, your learning progress, bookmarks and any feedback you submit
            about content.
          </p>
          <h2 className="text-xl font-semibold text-slate-900">How we use it</h2>
          <p>
            We use these details to provide account access, show you applicable subjects and content,
            track your learning, and operate and improve the platform. We do not sell personal data.
          </p>
          <h2 className="text-xl font-semibold text-slate-900">Retention and access</h2>
          <p>
            We keep account data for as long as your account is active. Administrators may inspect
            account records only where permitted and logged by the platform. You can request access to
            or deletion of your account data by contacting the platform administrator.
          </p>
          <h2 className="text-xl font-semibold text-slate-900">Your choices</h2>
          <p>
            You can update your profile, clear your bookmarks, and delete your account through the
            application or by contacting your administrator.
          </p>
        </section>
      </main>
    </div>
  );
}