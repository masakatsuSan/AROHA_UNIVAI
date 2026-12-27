import { useState } from 'react';
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import PropTypes from 'prop-types';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useSession } from './ProtectedRoute.jsx';

function navLinkClass(isActive) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;
}

function LogoutButton() {
  const { logout } = useAuth();
  return (
    <button
      type="button"
      onClick={() => logout()}
      className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
    >
      Log out
    </button>
  );
}

function RoleHome({ role }) {
  if (role === 'super_admin') return <Navigate to="/super-admin" replace />;
  if (role === 'operator') return <Navigate to="/ops" replace />;
  return <Navigate to="/app" replace />;
}

RoleHome.propTypes = {
  role: PropTypes.string,
};

export function StudentLayout() {
  const { user, checked } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!checked) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-600" role="status">Loading session...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'student') return <RoleHome role={user.role} />;

  const primary = '/app';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-4">
            <Link to={primary} className="text-lg font-bold text-slate-900">AROHA</Link>
            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              <NavLink to="/app" className={navLinkClass}>Home</NavLink>
              <NavLink to="/subjects" className={navLinkClass}>Subjects</NavLink>
              <NavLink to="/app/pyqs" className={navLinkClass}>PYQs</NavLink>
              <NavLink to="/app/progress" className={navLinkClass}>Progress</NavLink>
              <NavLink to="/app/bookmarks" className={navLinkClass}>Bookmarks</NavLink>
              <NavLink to="/app/settings" className={navLinkClass}>Settings</NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-slate-600 sm:block">{user.email}</span>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 md:hidden"
              aria-expanded={menuOpen}
              aria-controls="student-mobile-nav"
              aria-label="Toggle navigation"
            >
              Menu
            </button>
            <LogoutButton />
          </div>
        </div>
        {menuOpen && (
          <nav id="student-mobile-nav" aria-label="Mobile" className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              <NavLink to="/app" className={navLinkClass} onClick={() => setMenuOpen(false)}>Home</NavLink>
              <NavLink to="/subjects" className={navLinkClass} onClick={() => setMenuOpen(false)}>Subjects</NavLink>
              <NavLink to="/app/pyqs" className={navLinkClass} onClick={() => setMenuOpen(false)}>PYQs</NavLink>
              <NavLink to="/app/progress" className={navLinkClass} onClick={() => setMenuOpen(false)}>Progress</NavLink>
              <NavLink to="/app/bookmarks" className={navLinkClass} onClick={() => setMenuOpen(false)}>Bookmarks</NavLink>
              <NavLink to="/app/settings" className={navLinkClass} onClick={() => setMenuOpen(false)}>Settings</NavLink>
            </div>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}

export default StudentLayout;