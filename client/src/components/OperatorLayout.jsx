import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  BookOpen,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

const navItems = [
  { path: '/ops', label: 'Overview', icon: LayoutGrid, end: true },
  { path: '/ops/subjects', label: 'Subjects & Units', icon: BookOpen },
  { path: '/ops/import', label: 'Bulk Import', icon: Upload },
  { path: '/ops/pyqs', label: 'PYQ Manager', icon: FileText },
  { path: '/ops/review-queue', label: 'Review Queue', icon: CheckCircle2 },
  { path: '/ops/content-gaps', label: 'Content Gaps', icon: AlertCircle },
];

function navClass({ isActive }) {
  return `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition whitespace-nowrap ${
    isActive
      ? 'bg-[#EBF2FF] font-medium text-[#2563EB]'
      : 'text-[#475569] hover:bg-[#EBF2FF]/60 hover:text-[#0A1628]'
  }`;
}

export function OperatorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="aroha-canvas flex min-h-screen text-[#0A1628]">
      {/* Persistent 236px Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 flex-col border-r border-[#E2ECFF] bg-[#F8FAFF] px-4 py-6 md:flex">
        <Link to="/ops" className="mb-7 block px-3">
          <span className="block text-lg font-semibold tracking-tight text-[#0A1628]">AROHA</span>
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#2563EB]">
            Department Admin
          </span>
        </Link>

        <nav aria-label="Department operations" className="flex-1 space-y-0.5 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon, end }) => (
            <NavLink key={path} to={path} end={end} className={navClass}>
              <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 space-y-2 border-t border-[#E2ECFF] pt-4">
          {user?.role === 'super_admin' && (
            <Link
              to="/super-admin"
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-[#2563EB] transition hover:bg-[#EBF2FF]"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Switch to Super Admin</span>
            </Link>
          )}
          <Link
            to="/app"
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#EBF2FF]/60 hover:text-[#2563EB]"
          >
            <span>Open Student View</span>
          </Link>
          <p className="truncate px-3 text-xs text-[#475569]">{user?.email}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[#475569] transition hover:bg-[#EBF2FF]/70 hover:text-[#0A1628]"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E2ECFF] bg-white/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E2ECFF] bg-white text-[#0A1628] md:hidden"
              aria-expanded={mobileMenuOpen}
              aria-controls="ops-mobile-nav"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <p className="text-sm">
              <span className="font-medium text-[#0A1628]">Department Workspace</span>
              <span className="mx-2 text-[#94A3B8]" aria-hidden="true">·</span>
              <span className="text-[#475569]">Drafts, Units & PYQs</span>
            </p>
          </div>
          <div className="hidden items-center gap-2.5 sm:flex">
            <Link to="/ops/import" className="aroha-btn-secondary py-2 text-xs">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bulk Import</span>
            </Link>
            <Link to="/ops/subjects" className="aroha-btn-primary py-2 text-xs">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Subjects & Units</span>
            </Link>
          </div>
        </header>

        {mobileMenuOpen && (
          <nav
            id="ops-mobile-nav"
            aria-label="Department operations mobile"
            className="border-b border-[#E2ECFF] bg-[#F8FAFF] px-4 py-4 md:hidden"
          >
            <div className="grid grid-cols-1 gap-1">
              {navItems.map(({ path, label, icon: Icon, end }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={end}
                  className={navClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
            <div className="mt-3 border-t border-[#E2ECFF] pt-3">
              <p className="truncate px-3 text-xs text-[#475569]">{user?.email}</p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[#475569] hover:bg-[#EBF2FF]"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Log out</span>
              </button>
            </div>
          </nav>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default OperatorLayout;
