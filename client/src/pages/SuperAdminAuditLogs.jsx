export function SuperAdminAuditLogs() {
  return (
    <div className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-gray-600 mt-1">Track all administrative actions and system events</p>
        </div>
        <div className="flex gap-3">
          <select className="px-3 py-2 border border-gray-300 rounded-md">
            <option>All Actions</option>
            <option>User Management</option>
            <option>Content Changes</option>
            <option>Permission Changes</option>
          </select>
          <input type="date" className="px-3 py-2 border border-gray-300 rounded-md" />
        </div>
      </header>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Timestamp</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Actor</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Action</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Target</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Details</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">IP Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {[
              { time: '2024-01-15 14:32:10', actor: 'superadmin@makaut.ac.in', action: 'Created Subject', target: 'Control Systems (EE301)', details: 'Subject created with EE discipline scope', ip: '192.168.1.100' },
              { time: '2024-01-15 14:28:45', actor: 'operator1@makaut.ac.in', action: 'Published Theory', target: 'Transfer Function', details: 'Version 3 published after review', ip: '192.168.1.105' },
              { time: '2024-01-15 14:15:20', actor: 'superadmin@makaut.ac.in', action: 'Invited Operator', target: 'operator4@makaut.ac.in', details: 'Assigned to ECE department', ip: '192.168.1.100' },
              { time: '2024-01-15 13:52:10', actor: 'operator2@makaut.ac.in', action: 'Mapped PYQ', target: 'PYQ #1234 → Signals & Systems', details: 'Mapped 2022 Q5 to Fourier Series topic', ip: '192.168.1.105' },
              { time: '2024-01-15 13:30:05', actor: 'superadmin@makaut.ac.in', action: 'Suspended Operator', target: 'operator3@makaut.ac.in', details: 'Policy violation - unauthorized content changes', ip: '192.168.1.100' },
              { time: '2024-01-15 12:45:30', actor: 'operator1@makaut.ac.in', action: 'Created Unit', target: 'Unit 5 - State Space', details: 'Draft created for Control Systems', ip: '192.168.1.105' },
              { time: '2024-01-15 11:20:15', actor: 'superadmin@makaut.ac.in', action: 'Updated Permissions', target: 'operator1@makaut.ac.in', details: 'Added Power Systems to assignment', ip: '192.168.1.100' },
            ].map((log, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-mono text-gray-700">{log.time}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{log.actor}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded">{log.action}</span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{log.target}</td>
                <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{log.details}</td>
                <td className="px-6 py-4 text-sm font-mono text-gray-500">{log.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-center gap-2">
        <button className="px-4 py-2 border border-gray-300 rounded-md text-gray-600 hover:bg-gray-100 disabled:opacity-50" disabled>Previous</button>
        <span className="flex items-center px-4 text-sm text-gray-600">Page 1 of 12</span>
        <button className="px-4 py-2 border border-gray-300 rounded-md text-gray-600 hover:bg-gray-100">Next</button>
      </div>
    </div>
  );
}

export default SuperAdminAuditLogs;