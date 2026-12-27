import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Open the link from your verification email.');
      return;
    }

    let active = true;
    api.verifyEmail(token)
      .then(() => {
        if (!active) return;
        setStatus('success');
        setMessage('Your email has been verified. You can log in now.');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(err.message || 'We could not verify that link. Please try again.');
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {status === 'loading' && (
          <>
            <span className="mx-auto inline-block h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-semibold text-slate-900">Verifying your email...</h1>
          </>
        )}
        {status === 'success' && (
          <>
            <h1 className="text-xl font-semibold text-slate-900">Email verified</h1>
            <p className="mt-3 text-sm text-slate-600">{message}</p>
            <Link to="/login" className="mt-6 inline-block rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700">
              Log in
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <h1 className="text-xl font-semibold text-slate-900">Verification failed</h1>
            <p role="alert" className="mt-3 text-sm text-red-700">{message}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link to="/login" className="rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700">
                Log in
              </Link>
              <Link to="/register" className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50">
                Create an account
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}