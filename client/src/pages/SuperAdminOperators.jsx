import { useState, useEffect } from 'react';
import { api } from '../api.js';

export function SuperAdminOperators() {
  const [admins, setAdmins] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [createForm, setCreateForm] = useState({
    fullName: '',
    email: '',
    password: '',
    departmentId: '',
  });
  const [assignOpId, setAssignOpId] = useState('');
  const [assignSubjId, setAssignSubjId] = useState('');
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState('');

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [adminsRes, deptRes, invRes, assignRes, subjRes] = await Promise.all([
        api.listAdmins(),
        api.listDisciplines({ limit: 100 }),
        api.listInvitations(),
        api.listAssignments(),
        api.listSubjects({ limit: 100 }),
      ]);
      setAdmins(adminsRes.data?.admins || []);
      setDepartments(deptRes.data?.items || []);
      setInvitations(invRes.data?.invitations || invRes.data?.items || []);
      setAssignments(assignRes.data?.assignments || []);
      setSubjects(subjRes.data?.items || []);
    } catch (err) {
      setError(err.message || 'Could not load department admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.createAdmin({
        fullName: createForm.fullName.trim() || undefined,
        email: createForm.email.trim(),
        password: createForm.password,
        departmentId: createForm.departmentId || undefined,
      });
      setCreateForm({ fullName: '', email: '', password: '', departmentId: '' });
      setMessage('Department admin account created.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to create admin account.');
    } finally {
      setBusy(false);
    }
  };

  const handleChangeDepartment = async (adminId, departmentId) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.updateAdmin(adminId, { departmentId: departmentId || null });
      setMessage('Admin department assignment updated.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to update department.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSuspend = async (op) => {
    const id = op._id || op.id;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (op.status === 'suspended') {
        await api.reactivateOperator(id);
        setMessage('Department admin reactivated.');
      } else {
        await api.suspendOperator(id);
        setMessage('Department admin suspended and active sessions revoked.');
      }
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to update admin status.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || resetPassword.length < 8) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.resetAdminPassword(resetTarget._id || resetTarget.id, resetPassword);
      setResetTarget(null);
      setResetPassword('');
      setMessage('Password reset and existing sessions revoked.');
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignOpId || !assignSubjId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.createAssignment({ operatorId: assignOpId, subjectId: assignSubjId });
      setAssignOpId('');
      setAssignSubjId('');
      setMessage('Subject assigned to admin.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to create assignment.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeAssignment = async (assignment) => {
    const opId = assignment.operatorId?._id || assignment.operatorId;
    const subjId = assignment.subjectId?._id || assignment.subjectId;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.revokeAssignment(opId, subjId);
      setMessage('Assignment revoked.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to revoke assignment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[#E2ECFF] pb-6">
        <p className="aroha-eyebrow">Operations Teams · EE / ECE / CSE</p>
        <h1 className="aroha-heading mt-2 text-3xl">Department Admins</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Create independent department admins, assign department ownership, monitor live workload, and manage account access.
        </p>
      </header>

      {error && (
        <div role="alert" className="aroha-card-sm border-[#93C5FD] bg-[#EBF2FF]/60 p-4 text-sm text-[#0A1628]">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="aroha-card-sm bg-[#EBF2FF] p-4 text-sm text-[#2563EB]">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleCreateAdmin} className="aroha-card-sm space-y-3 p-6">
          <h2 className="text-base font-semibold text-[#0A1628]">Create Department Admin</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Full name (e.g. EE Operations)"
              value={createForm.fullName}
              onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
              className="aroha-input"
            />
            <select
              value={createForm.departmentId}
              onChange={(e) => setCreateForm({ ...createForm, departmentId: e.target.value })}
              aria-label="Department"
              className="aroha-input"
            >
              <option value="">Assign department</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.code} · {d.name}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="email"
              required
              placeholder="admin@university.edu"
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              className="aroha-input"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Initial password (min 8 chars)"
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              className="aroha-input"
            />
          </div>
          <button type="submit" disabled={busy} className="aroha-btn-primary py-2 text-xs">
            Create Admin Account
          </button>
        </form>

        <form onSubmit={handleAssign} className="aroha-card-sm space-y-3 p-6">
          <h2 className="text-base font-semibold text-[#0A1628]">Direct Subject Assignment</h2>
          <p className="text-xs text-[#475569]">
            Admins already own every subject inside their assigned department. Use this for cross-assigned subjects.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              required
              value={assignOpId}
              onChange={(e) => setAssignOpId(e.target.value)}
              aria-label="Select admin"
              className="aroha-input"
            >
              <option value="">Select admin</option>
              {admins.map((op) => (
                <option key={op._id || op.id} value={op._id || op.id}>
                  {op.email}
                </option>
              ))}
            </select>
            <select
              required
              value={assignSubjId}
              onChange={(e) => setAssignSubjId(e.target.value)}
              aria-label="Select subject"
              className="aroha-input"
            >
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.subjectCode ? `${s.subjectCode} — ` : ''}{s.title || s.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={busy || admins.length === 0 || subjects.length === 0}
            className="aroha-btn-secondary py-2 text-xs disabled:opacity-50"
          >
            Assign Subject
          </button>
        </form>
      </div>

      {resetTarget && (
        <form onSubmit={handleResetPassword} className="aroha-card-sm flex flex-wrap items-center gap-3 bg-[#F8FAFF] p-5">
          <p className="text-sm font-medium text-[#0A1628]">
            Reset password for <span className="text-[#2563EB]">{resetTarget.email}</span>
          </p>
          <input
            type="password"
            required
            minLength={8}
            placeholder="New password (min 8 chars)"
            value={resetPassword}
            onChange={(e) => setResetPassword(e.target.value)}
            className="aroha-input max-w-xs"
          />
          <button type="submit" disabled={busy} className="aroha-btn-primary py-2 text-xs">
            Confirm Reset
          </button>
          <button
            type="button"
            onClick={() => { setResetTarget(null); setResetPassword(''); }}
            className="text-xs font-medium text-[#475569] hover:text-[#0A1628]"
          >
            Cancel
          </button>
        </form>
      )}

      {loading ? (
        <div className="aroha-card-sm p-8 text-center text-sm text-[#475569]">Loading department admins...</div>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#0A1628]">Admin Accounts ({admins.length})</h2>
            {admins.length === 0 ? (
              <div className="aroha-card-sm p-6 text-sm text-[#475569]">
                No department admin accounts created yet. Create EE, ECE, and CSE admins above.
              </div>
            ) : (
              <div className="aroha-card-sm overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                    <tr>
                      <th className="px-5 py-3">Admin</th>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Subjects</th>
                      <th className="px-5 py-3">Published</th>
                      <th className="px-5 py-3">Pending</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECFF]">
                    {admins.map((op) => (
                      <tr key={op._id || op.id} className="hover:bg-[#F8FAFF]">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-[#0A1628]">{op.fullName || 'Department Admin'}</p>
                          <p className="text-xs text-[#475569]">{op.email}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            value={op.department?._id || ''}
                            onChange={(e) => handleChangeDepartment(op._id || op.id, e.target.value)}
                            aria-label={`Department for ${op.email}`}
                            className="aroha-input py-1.5 text-xs"
                          >
                            <option value="">Unassigned</option>
                            {departments.map((d) => (
                              <option key={d._id} value={d._id}>{d.code}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{op.workload?.subjects ?? 0}</td>
                        <td className="px-5 py-3.5 tabular-nums text-[#2563EB]">{op.workload?.publishedTheory ?? 0}</td>
                        <td className="px-5 py-3.5 tabular-nums text-[#475569]">{op.workload?.pendingReview ?? 0}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            op.status === 'suspended'
                              ? 'border border-[#E2ECFF] bg-[#F8FAFF] text-[#475569]'
                              : 'bg-[#EBF2FF] text-[#2563EB]'
                          }`}>
                            {op.status || 'active'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 flex flex-wrap gap-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleSuspend(op)}
                            className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                          >
                            {op.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setResetTarget(op)}
                            className="text-xs font-medium text-[#475569] hover:text-[#0A1628]"
                          >
                            Reset access
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#0A1628]">Direct Subject Assignments ({assignments.length})</h2>
            {assignments.length === 0 ? (
              <div className="aroha-card-sm p-6 text-sm text-[#475569]">
                No direct subject overrides configured.
              </div>
            ) : (
              <div className="aroha-card-sm overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                    <tr>
                      <th className="px-5 py-3">Admin</th>
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-5 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECFF]">
                    {assignments.map((a) => (
                      <tr key={a._id}>
                        <td className="px-5 py-3 text-[#0A1628]">
                          {a.operatorId?.email || a.operatorEmail || String(a.operatorId)}
                        </td>
                        <td className="px-5 py-3 text-[#475569]">
                          {a.subjectCode ? `${a.subjectCode} · ` : ''}
                          {a.subjectName || a.subjectId?.title || String(a.subjectId)}
                        </td>
                        <td className="px-5 py-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRevokeAssignment(a)}
                            className="text-xs font-medium text-[#475569] hover:text-[#0A1628]"
                          >
                            Revoke
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {invitations.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[#0A1628]">Pending Invitations ({invitations.length})</h2>
              <div className="aroha-card-sm overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                    <tr>
                      <th className="px-5 py-3">Email</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECFF]">
                    {invitations.map((inv) => (
                      <tr key={inv._id}>
                        <td className="px-5 py-3 text-[#0A1628]">{inv.email}</td>
                        <td className="px-5 py-3 text-[#475569]">{inv.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default SuperAdminOperators;