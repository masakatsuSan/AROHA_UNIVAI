import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(email.trim(), password);
      setRegistered(true);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (registered) {
    return (
      <div className="aroha-canvas flex min-h-screen items-center justify-center px-4 py-16">
        <div className="aroha-card-sm w-full max-w-md p-8 text-center">
          <p className="aroha-eyebrow">Verification Sent</p>
          <h1 className="aroha-heading mt-3 text-3xl">Check your email</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            We sent a verification link to{' '}
            <span className="font-medium text-[#0A1628]">{email}</span>. Verify your account, then log in to continue.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link to="/login" className="aroha-btn-primary">
              Go to login
            </Link>
            <Link to="/app" className="aroha-btn-secondary">
              Explore app
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="aroha-canvas flex min-h-screen items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="text-lg font-semibold tracking-tight text-[#0A1628]">
            AROHA
          </Link>
          <p className="aroha-eyebrow mt-6">Get Started</p>
          <h1 className="aroha-heading mt-2 text-3xl">Create your account</h1>
          <p className="mt-2 text-sm text-[#475569]">
            Start with a free student account to sync your academic profile and progress.
          </p>
        </div>

        <form className="aroha-card-sm space-y-5 p-8" onSubmit={handleSubmit}>
          {error && (
            <p role="alert" className="rounded-xl border border-[#93C5FD] bg-[#EBF2FF] px-4 py-3 text-sm text-[#0A1628]">
              {error}
            </p>
          )}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#475569]">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="aroha-input"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-[#475569]">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="aroha-input"
              placeholder="At least 8 characters"
            />
            <p className="mt-1.5 text-xs text-[#94A3B8]">At least 8 characters.</p>
          </div>
          <button type="submit" disabled={loading} className="aroha-btn-primary w-full py-3">
            <span>{loading ? 'Creating account...' : 'Create account'}</span>
            {!loading && <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-2 text-sm text-[#475569]">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#2563EB] hover:underline">
              Log in
            </Link>
          </p>
          <Link to="/app" className="text-xs text-[#94A3B8] hover:text-[#2563EB]">
            Continue exploring without signing in
          </Link>
        </div>
      </div>
    </div>
  );
}