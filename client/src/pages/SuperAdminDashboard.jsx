import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Building2,
  Layers,
  BookOpen,
  Users,
  GraduationCap,
  BarChart3,
  AlertCircle,
  ShieldCheck,
  ScrollText,
  Settings,
  UserCheck,
  LogOut,
  Menu,
  X,
  Upload,
  FileText,
  CheckCircle2,
  Image as ImageIcon,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

const navItems = [
  { path: '/super-admin', label: 'Overview', icon: LayoutGrid, end: true },
  { path: '/super-admin/departments', label: 'Departments', icon: Building2 },
  { path: '/super-admin/structure', label: 'Academic Structure', icon: Layers },
  { path: '/super-admin/subjects', label: 'Subjects & Units', icon: BookOpen },
  { path: '/super-admin/import', label: 'Bulk Import', icon: Upload },
  { path: '/super-admin/pyqs', label: 'PYQ Manager', icon: FileText },
  { path: '/super-admin/review-queue', label: 'Review Queue', icon: CheckCircle2 },
  { path: '/super-admin/operators', label: 'Department Admins', icon: Users },
  { path: '/super-admin/students', label: 'Students', icon: GraduationCap },
  { path: '/super-admin/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/super-admin/content-gaps', label: 'Content Gaps', icon: AlertCircle },
  { path: '/super-admin/permissions', label: 'Permissions', icon: ShieldCheck },
  { path: '/super-admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { path: '/super-admin/avatars', label: 'Avatar Gallery', icon: ImageIcon },
  { path: '/super-admin/community-waitlist', label: 'Community Waitlist', icon: MessageSquare },
  { path: '/super-admin/student360', label: 'Student 360', icon: UserCheck },
  { path: '/super-admin/settings', label: 'Settings', icon: Settings },
];

function navClass({ isActive }) {
  return `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition whitespace-nowrap ${
    isActive
      ? 'bg-[#EBF2FF] font-medium text-[#2563EB]'
      : 'text-[#475569] hover:bg-[#EBF2FF]/60 hover:text-[#0A1628]'
  }`;
}

export function SuperAdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="aroha-canvas flex min-h-screen text-[#0A1628]">
      {/* Fixed 236px Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 flex-col border-r border-[#E2ECFF] bg-[#F8FAFF] px-4 py-6 md:flex">
        <Link to="/super-admin" className="mb-7 block px-3">
          <span className="block text-lg font-semibold tracking-tight text-[#0A1628]">AROHA</span>
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#2563EB]">
            Super Admin
          </span>
        </Link>

        <nav aria-label="Super admin" className="flex-1 space-y-0.5 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon, end }) => (
            <NavLink key={path} to={path} end={end} className={navClass}>
              <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 space-y-2 border-t border-[#E2ECFF] pt-4">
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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E2ECFF] bg-[#FFFFFF]/85 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E2ECFF] bg-white text-[#0A1628] md:hidden"
              aria-expanded={mobileMenuOpen}
              aria-controls="super-admin-mobile-nav"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <p className="text-sm">
              <span className="font-medium text-[#0A1628]">Control Center</span>
              <span className="mx-2 text-[#94A3B8]" aria-hidden="true">·</span>
              <span className="text-[#475569]">Dynamic Academic Operations</span>
            </p>
          </div>
          <Link
            to="/super-admin/review-queue"
            className="aroha-btn-secondary hidden py-2 text-xs sm:inline-flex"
          >
            Review Queue
          </Link>
        </header>

        {mobileMenuOpen && (
          <nav
            id="super-admin-mobile-nav"
            aria-label="Super admin mobile"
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

export default SuperAdminDashboard;