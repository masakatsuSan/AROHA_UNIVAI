import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="aroha-canvas flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="aroha-eyebrow tabular-nums">Error 404</p>
        <h1 className="aroha-heading mt-3 text-4xl">Page not found</h1>
        <p className="mt-3 text-sm text-[#475569]">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <Link to="/app" className="aroha-btn-primary">
            <span>Open workspace</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <Link to="/" className="aroha-btn-secondary">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}