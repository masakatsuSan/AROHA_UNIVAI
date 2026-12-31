import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import PropTypes from 'prop-types';
import { useAuth } from '../contexts/AuthContext.jsx';

function FullScreenMessage({ message = 'Loading session...' }) {
  return (
    <div className="min-h-screen bg-[#F6F9FF] flex items-center justify-center px-4">
      <div className="text-center" role="status" aria-live="polite">
        <span className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-[#E2ECFF] border-t-[#2563EB]" aria-hidden="true" />
        <p className="mt-3 text-sm text-[#475569]">{message}</p>
      </div>
    </div>
  );
}

FullScreenMessage.propTypes = {
  message: PropTypes.string,
};

export function useSession() {
  const { user, loading, refresh } = useAuth();
  const [checked, setChecked] = useState(false);
  const attemptedRefresh = useRef(false);

  useEffect(() => {
    if (loading) return undefined;

    if (user) {
      setChecked(true);
      return undefined;
    }

    if (attemptedRefresh.current) {
      setChecked(true);
      return undefined;
    }

    attemptedRefresh.current = true;
    let active = true;

    Promise.resolve(refresh())
      .catch(() => {
        // Refresh failed; the session is treated as ended below.
      })
      .finally(() => {
        if (active) setChecked(true);
      });

    return () => {
      active = false;
    };
  }, [loading, user, refresh]);

  return { user, checked };
}

export function ProtectedRoute({ children }) {
  const { user, checked } = useSession();

  if (!checked) return <FullScreenMessage />;
  if (!user) return <Navigate to="/login" replace />;

  return children;
}

ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
};

export function PublicRoute({ children }) {
  const { user, checked } = useSession();

  if (!checked) return <FullScreenMessage />;
  if (user) return <Navigate to="/dashboard" replace />;

  return children;
}

PublicRoute.propTypes = {
  children: PropTypes.node.isRequired,
};

export function RoleRoute({ allowedRoles, children }) {
  const { user, checked } = useSession();

  if (!checked) return <FullScreenMessage />;
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/dashboard" replace />;

  return children;
}

export function OperatorGuard() {
  return (
    <RoleRoute allowedRoles={['operator', 'super_admin']}>
      <Outlet />
    </RoleRoute>
  );
}

RoleRoute.propTypes = {
  allowedRoles: PropTypes.arrayOf(PropTypes.string).isRequired,
  children: PropTypes.node.isRequired,
};

export default ProtectedRoute;