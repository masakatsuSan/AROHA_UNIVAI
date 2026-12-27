import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

const navItems = [
  { path: '/super-admin', label: 'Overview', end: true },
  { path: '/super-admin/students', label: 'Students' },
  { path: '/super-admin/operators', label: 'Operators' },
  { path: '/super-admin/subjects', label: 'Subjects' },
  { path: '/super-admin/analytics', label: 'Analytics' },
  { path: '/super-admin/content-gaps', label: 'Content gaps' },
  { path: '/super-admin/permissions', label: 'Permissions' },
  { path: '/super-admin/audit-logs', label: 'Audit logs' },
  { path: '/super-admin/settings', label: 'Settings' },
  { path: '/super-admin/student360', label: 'Student 360' },
];

function navClass(isActive) {
  return `block rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;
}

export function SuperAdminDashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="border-b border-slate-200 p-4">
          <Link to="/super-admin" className="text-xl font-bold text-slate-900">AROHA</Link>
          <p className="mt-1 text-sm text-slate-500">Super Admin</p>
        </div>
        <nav aria-label="Super admin" className="flex-1 space-y-1 p-4">
          {navItems.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.end} className={navClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-4">
          <p className="truncate px-3 text-sm text-slate-600">{user?.email}</p>
          <button
            type="button"
            onClick={() => logout()}
            className="mt-2 w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}

export default SuperAdminDashboard;