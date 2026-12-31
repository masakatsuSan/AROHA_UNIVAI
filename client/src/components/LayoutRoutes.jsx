import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  BookOpen,
  FileText,
  BarChart3,
  Bookmark,
  Settings,
  Search,
  User,
  Menu,
  X,
  LogOut,
  Shield,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useSession } from './ProtectedRoute.jsx';

const NAV_ITEMS = [
  { to: '/app', label: 'Overview', icon: Home, end: true },
  { to: '/subjects', label: 'Syllabus', icon: BookOpen },
  { to: '/app/pyqs', label: 'PYQ Bank', icon: FileText },
  { to: '/app/progress', label: 'Progress', icon: BarChart3 },
  { to: '/app/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { to: '/app/community', label: 'Community', icon: Users },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

function getContextLabel(pathname) {
  if (pathname === '/' || pathname === '/app') return 'Overview · Engineering Workspace';
  if (pathname === '/subjects') return 'Syllabus · MAKAUT Explorer';
  if (pathname.includes('/pyqs') && pathname.includes('/topic/')) return 'Topic Practice · Linked PYQs';
  if (pathname.includes('/topic/')) return 'Topic Reader · Theory & Formulas';
  if (pathname.includes('/chapter/')) return 'Syllabus · Chapter Topics';
  if (pathname.includes('/unit/')) return 'Syllabus · Unit Overview';
  if (pathname.startsWith('/subjects/')) return 'Syllabus · Subject Overview';
  if (pathname === '/app/pyqs') return 'PYQ Bank · Question Archive';
  if (pathname === '/app/progress') return 'Progress · Study Analytics';
  if (pathname === '/app/bookmarks') return 'Bookmarks · Saved Items';
  if (pathname === '/app/community') return 'Community · Indian University Servers';
  if (pathname === '/app/onboarding') return 'Academic Profile · Setup';
  if (pathname === '/app/settings') return 'Settings · Account & Preferences';
  return 'AROHA · Engineering Workspace';
}

function sidebarLinkClass({ isActive }) {
  return `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition whitespace-nowrap ${
    isActive
      ? 'bg-[#EBF2FF] text-[#2563EB] font-medium'
      : 'text-[#475569] hover:bg-[#EBF2FF]/60 hover:text-[#0A1628]'
  }`;
}

export function StudentLayout() {
  const { user, checked } = useSession();
  const { logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!checked) {
    return (
      <div className="aroha-canvas flex min-h-screen items-center justify-center">
        <p className="text-sm text-[#475569]" role="status">
          Loading workspace...
        </p>
      </div>
    );
  }

  const contextLabel = getContextLabel(location.pathname);
  const contextParts = contextLabel.split(' · ');

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="aroha-canvas flex min-h-screen text-[#0A1628]">
      {/* Desktop 220px Fixed Left Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className="sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col border-r border-[#E2ECFF] bg-[#F8FAFF] px-4 py-6 md:flex"
      >
        <Link
          to="/"
          className="focus-ring mb-8 flex items-center px-3 text-lg font-semibold tracking-tight text-[#0A1628] whitespace-nowrap"
        >
          AROHA
        </Link>

        <nav aria-label="Primary" className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={sidebarLinkClass}>
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2 border-t border-[#E2ECFF] pt-4">
          {user?.role === 'super_admin' && (
            <Link
              to="/super-admin"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#2563EB] transition hover:bg-[#EBF2FF]"
            >
              <Shield className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Admin Console</span>
            </Link>
          )}
          {user?.role === 'operator' && (
            <Link
              to="/ops"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#2563EB] transition hover:bg-[#EBF2FF]"
            >
              <Shield className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Operator Desk</span>
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#475569] transition hover:bg-[#EBF2FF]/70 hover:text-[#0A1628]"
            >
              <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Log out</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="aroha-btn-primary w-full py-2 text-xs"
            >
              Sign in
            </Link>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Workspace Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E2ECFF] bg-[#FFFFFF]/85 px-4 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="workspace-mobile-nav"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E2ECFF] bg-white text-[#0A1628] md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" strokeWidth={1.75} /> : <Menu className="h-4 w-4" strokeWidth={1.75} />}
            </button>

            <Link to="/" className="text-base font-semibold tracking-tight text-[#0A1628] md:hidden">
              AROHA
            </Link>

            <p className="hidden min-w-0 items-center gap-2 truncate text-sm md:flex">
              <span className="font-medium text-[#0A1628]">{contextParts[0]}</span>
              {contextParts[1] && (
                <>
                  <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                  <span className="truncate text-[#475569]">{contextParts[1]}</span>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/app/pyqs"
              aria-label="Search PYQ bank"
              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2ECFF] bg-white text-[#475569] transition hover:bg-[#F8FAFF] hover:text-[#2563EB]"
            >
              <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>

            <Link
              to={user ? '/app/settings' : '/login'}
              aria-label={user ? 'Account settings' : 'Sign in'}
              className="focus-ring inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#E2ECFF] bg-[#EBF2FF] text-[#2563EB] transition hover:bg-[#E2ECFF]"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName || 'Profile'}
                  className="h-full w-full object-cover"
                />
              ) : user?.fullName ? (
                <span className="text-xs font-semibold uppercase">
                  {user.fullName.slice(0, 1)}
                </span>
              ) : user?.email ? (
                <span className="text-xs font-semibold uppercase">
                  {user.email.slice(0, 1)}
                </span>
              ) : (
                <User className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </Link>
          </div>
        </header>

        {/* Mobile Drawer Nav */}
        {mobileOpen && (
          <nav
            id="workspace-mobile-nav"
            aria-label="Mobile navigation"
            className="border-b border-[#E2ECFF] bg-[#F8FAFF] px-4 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  className={sidebarLinkClass}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
            <div className="mt-3 border-t border-[#E2ECFF] pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#475569] hover:bg-[#EBF2FF]"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Log out</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="aroha-btn-primary w-full py-2 text-xs"
                >
                  Sign in
                </Link>
              )}
            </div>
          </nav>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default StudentLayout;