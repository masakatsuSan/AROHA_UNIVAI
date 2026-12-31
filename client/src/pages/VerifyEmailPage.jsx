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
    <div className="aroha-canvas flex min-h-screen items-center justify-center px-4 py-16">
      <div className="aroha-card-sm w-full max-w-md p-8 text-center">
        {status === 'loading' && (
          <>
            <span
              className="mx-auto inline-block h-8 w-8 animate-spin rounded-full border-2 border-[#E2ECFF] border-t-[#2563EB]"
              aria-hidden="true"
            />
            <h1 className="aroha-heading mt-5 text-2xl">Verifying your email...</h1>
          </>
        )}
        {status === 'success' && (
          <>
            <p className="aroha-eyebrow">Verified</p>
            <h1 className="aroha-heading mt-2 text-3xl">Email verified</h1>
            <p className="mt-3 text-sm text-[#475569]">{message}</p>
            <Link to="/login" className="aroha-btn-primary mt-6">
              Log in
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <p className="aroha-eyebrow">Verification</p>
            <h1 className="aroha-heading mt-2 text-3xl">Verification failed</h1>
            <p role="alert" className="mt-3 text-sm text-[#475569]">{message}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link to="/login" className="aroha-btn-primary">
                Log in
              </Link>
              <Link to="/register" className="aroha-btn-secondary">
                Create an account
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}