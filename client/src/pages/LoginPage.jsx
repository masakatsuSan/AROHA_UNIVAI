import { useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

function GoogleMark() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

function ProgressRingMini({ percent = 68 }) {
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - percent / 100);
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
      <svg className="h-11 w-11 -rotate-90" viewBox="0 0 42 42" aria-hidden="true">
        <circle
          cx="21"
          cy="21"
          r={radius}
          fill="none"
          stroke="#EBF2FF"
          strokeWidth="3.5"
        />
        <circle
          cx="21"
          cy="21"
          r={radius}
          fill="none"
          stroke="#2563EB"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <span className="absolute font-sans text-[10px] font-semibold tabular-nums text-[#0A1628]">
        {percent}%
      </span>
    </div>
  );
}

ProgressRingMini.propTypes = {
  percent: PropTypes.number,
};

function MiniStepResponseCurve() {
  return (
    <svg
      viewBox="0 0 92 44"
      className="h-11 w-[92px] shrink-0"
      aria-hidden="true"
    >
      <line x1="6" y1="36" x2="88" y2="36" stroke="#CBD5E1" strokeWidth="1" />
      <line x1="6" y1="6" x2="6" y2="36" stroke="#CBD5E1" strokeWidth="1" />
      <line
        x1="6"
        y1="14"
        x2="88"
        y2="14"
        stroke="#93C5FD"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <path
        d="M6 36 C 14 36, 18 10, 28 8 C 35 6.5, 38 17, 47 16 C 55 15, 60 13.4, 70 14 L 88 14"
        fill="none"
        stroke="#2563EB"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function LoginPage({
  onGoogleSignIn,
  onLogin,
  onForgotPassword,
  onCreateAccount,
  onContinueAsGuest,
}) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setInfo('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password to continue.');
      return;
    }

    setIsLoading(true);
    try {
      if (typeof onLogin === 'function') {
        await onLogin({ email: trimmedEmail, password });
      } else {
        await login(trimmedEmail, password);
        const redirectTo = location.state?.from?.pathname || '/dashboard';
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = () => {
    setError('');
    if (typeof onGoogleSignIn === 'function') {
      onGoogleSignIn();
      return;
    }
    setInfo('Google sign-in is coming soon. Please log in with your email and password below.');
  };

  const handleForgot = () => {
    setError('');
    if (typeof onForgotPassword === 'function') {
      onForgotPassword();
      return;
    }
    setInfo('Password resets are handled by your department admin or support team.');
  };

  const handleCreate = (event) => {
    if (typeof onCreateAccount === 'function') {
      event.preventDefault();
      onCreateAccount();
    }
  };

  const handleGuest = (event) => {
    if (typeof onContinueAsGuest === 'function') {
      event.preventDefault();
      onContinueAsGuest();
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 bg-[#FFFFFF] font-sans text-[#0A1628] lg:grid-cols-12">
      {/* Left Panel — Atmospheric Soul & Frosted 3-Card Product Preview */}
      <aside className="relative hidden overflow-hidden border-r border-[#E2ECFF] bg-gradient-to-br from-[#F4F8FF] to-[#EBF2FF] p-12 lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        {/* Soft translucent SVG silk wave overlays */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 900"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d="M0,180 C220,90 420,280 800,150 L800,0 L0,0 Z"
            fill="rgba(37, 99, 235, 0.08)"
          />
          <path
            d="M0,620 C240,510 460,720 800,560 L800,900 L0,900 Z"
            fill="rgba(37, 99, 235, 0.10)"
          />
          <path
            d="M0,740 C260,640 520,830 800,690 L800,900 L0,900 Z"
            fill="rgba(37, 99, 235, 0.14)"
          />
        </svg>

        {/* Top-left Brand Wordmark */}
        <div className="relative z-10">
          <Link
            to="/"
            className="focus-ring inline-block text-xl font-bold tracking-tight text-[#0A1628]"
          >
            AROHA
          </Link>
        </div>

        {/* Hero Statement + Staggered 3-Card Frosted Collage */}
        <div className="relative z-10 my-10 space-y-10">
          <h2 className="aroha-heading text-[44px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#0A1628]">
            Study with clarity,
            <br />
            not chaos.
          </h2>

          <div className="relative mx-auto flex max-w-[460px] flex-col gap-5 py-2">
            {/* Card 1 — Top-left Progress Pill */}
            <div className="aroha-float-slow flex w-fit items-center gap-3.5 rounded-2xl border border-[#E2ECFF] bg-white/85 px-5 py-3.5 shadow-[0_14px_36px_-14px_rgba(37,99,235,0.14)] backdrop-blur-md">
              <ProgressRingMini percent={68} />
              <div>
                <p className="text-xs font-medium text-[#475569]">Overall ·</p>
                <p className="text-sm font-semibold tabular-nums text-[#0A1628]">
                  48 Completed
                </p>
              </div>
            </div>

            {/* Card 2 — Center Offset Formula & Step Response */}
            <div className="aroha-float-mid ml-8 flex items-center justify-between gap-5 rounded-2xl border border-[#E2ECFF] bg-white/85 px-6 py-5 shadow-[0_14px_36px_-14px_rgba(37,99,235,0.14)] backdrop-blur-md xl:ml-14">
              <div>
                <p className="text-sm font-semibold text-[#0A1628]">Transfer Function</p>
                <div className="mt-2.5 flex items-center gap-2 font-display text-lg italic text-[#0A1628]">
                  <span>G(s)</span>
                  <span className="not-italic text-[#475569]">=</span>
                  <span className="inline-flex flex-col items-center leading-none">
                    <span className="border-b border-[#0A1628]/40 px-1 pb-0.5">C(s)</span>
                    <span className="px-1 pt-0.5">R(s)</span>
                  </span>
                </div>
              </div>
              <MiniStepResponseCurve />
            </div>

            {/* Card 3 — Bottom-right Solved PYQ Badge */}
            <div className="aroha-float-late ml-auto flex w-fit flex-wrap items-center gap-2.5 rounded-2xl border border-[#E2ECFF] bg-white/85 px-5 py-3.5 shadow-[0_14px_36px_-14px_rgba(37,99,235,0.14)] backdrop-blur-md">
              <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.06em] text-[#2563EB]">
                MAKAUT · 2023
              </span>
              <span className="text-xs font-semibold text-[#0A1628]">
                Steady state error · Solved
              </span>
            </div>
          </div>
        </div>

        {/* Bottom-left Quiet Testimonial */}
        <blockquote className="relative z-10 max-w-md space-y-1">
          <p className="font-sans text-sm leading-relaxed text-[#475569]">
            &ldquo;Finally stopped bouncing between 10 tabs before exams.&rdquo;
          </p>
          <footer className="font-sans text-xs font-medium text-[#94A3B8]">
            — Electrical Eng., 6th Sem.
          </footer>
        </blockquote>
      </aside>

      {/* Right Panel — Calm Auth Form */}
      <main className="flex flex-col items-center justify-center bg-[#FFFFFF] p-6 sm:p-12 lg:col-span-6">
        {/* Compact mobile wordmark */}
        <div className="mb-8 w-full max-w-[380px] text-center lg:hidden">
          <Link
            to="/"
            className="focus-ring inline-block text-xl font-bold tracking-tight text-[#0A1628]"
          >
            AROHA
          </Link>
        </div>

        <div className="w-full max-w-[380px]">
          {/* Centered Header */}
          <div className="text-center">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
              STUDENT ACCOUNT
            </p>
            <h1 className="aroha-heading mt-2 text-4xl font-semibold text-[#0A1628]">
              Welcome back.
            </h1>
            <p className="mt-2 font-sans text-sm text-[#475569]">
              Continue to your syllabus, theory, and PYQs.
            </p>
          </div>

          {/* Primary Social Auth */}
          <div className="mt-8">
            <button
              type="button"
              onClick={handleGoogle}
              className="focus-ring flex w-full items-center justify-center gap-2.5 rounded-full border border-[#E2ECFF] bg-white py-3 font-sans text-sm font-medium text-[#0A1628] transition hover:bg-[#F8FAFF]"
            >
              <GoogleMark />
              <span>Continue with Google</span>
            </button>
          </div>

          {/* Hairline Divider */}
          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[#E2ECFF]" />
            <span className="font-sans text-xs text-[#94A3B8]">or</span>
            <span className="h-px flex-1 bg-[#E2ECFF]" />
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#93C5FD] bg-[#EBF2FF] px-4 py-3 font-sans text-xs font-medium text-[#0A1628]"
              >
                {error}
              </p>
            )}
            {info && (
              <p
                role="status"
                className="rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] px-4 py-3 font-sans text-xs text-[#475569]"
              >
                {info}
              </p>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block font-sans text-xs font-medium text-[#475569]"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#E2ECFF] bg-white px-4 py-3 font-sans text-sm text-[#0A1628] placeholder-[#94A3B8] outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="font-sans text-xs font-medium text-[#475569]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleForgot}
                  className="focus-ring font-sans text-xs font-medium text-[#2563EB] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#E2ECFF] bg-white py-3 pl-4 pr-11 font-sans text-sm text-[#0A1628] placeholder-[#94A3B8] outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#94A3B8] transition hover:text-[#475569]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="focus-ring mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] py-3 font-sans text-sm font-medium text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{isLoading ? 'Logging in...' : 'Log in'}</span>
              {!isLoading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-7 flex flex-col items-center gap-2.5 text-center font-sans">
            <p className="text-sm text-[#475569]">
              New to AROHA?{' '}
              <Link
                to="/register"
                onClick={handleCreate}
                className="font-medium text-[#2563EB] hover:underline"
              >
                Create an account
              </Link>
            </p>
            <Link
              to="/app"
              onClick={handleGuest}
              className="text-xs text-[#94A3B8] transition hover:text-[#475569]"
            >
              Continue exploring without signing in
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

LoginPage.propTypes = {
  onGoogleSignIn: PropTypes.func,
  onLogin: PropTypes.func,
  onForgotPassword: PropTypes.func,
  onCreateAccount: PropTypes.func,
  onContinueAsGuest: PropTypes.func,
};