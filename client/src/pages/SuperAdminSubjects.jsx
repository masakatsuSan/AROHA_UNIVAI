import { Link } from 'react-router-dom';

export function SuperAdminSubjects() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Global Subjects</h1>
        <p className="text-gray-600 mt-1">View and manage all subject records across universities</p>
      </header>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Subject</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Code</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">University</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Disciplines</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Offerings</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {[
              { name: 'Control Systems', code: 'EE301', university: 'MAKAUT', disciplines: ['EE'], offerings: 8, status: 'active' },
              { name: 'Power Systems', code: 'EE401', university: 'MAKAUT', disciplines: ['EE'], offerings: 6, status: 'active' },
              { name: 'Signals & Systems', code: 'ECE301', university: 'MAKAUT', disciplines: ['ECE', 'EE'], offerings: 10, status: 'active' },
              { name: 'Digital Electronics', code: 'ECE302', university: 'MAKAUT', disciplines: ['ECE'], offerings: 8, status: 'active' },
              { name: 'Data Structures', code: 'CSE201', university: 'MAKAUT', disciplines: ['CSE'], offerings: 12, status: 'active' },
              { name: 'Algorithms', code: 'CSE301', university: 'MAKAUT', disciplines: ['CSE'], offerings: 10, status: 'active' },
              { name: 'Electromagnetic Theory', code: 'EE302', university: 'MAKAUT', disciplines: ['EE', 'ECE'], offerings: 6, status: 'draft' },
            ].map((subj, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <Link to={`/super-admin/subjects/${subj.code}`} className="font-medium text-gray-900 hover:text-blue-600">
                    {subj.name}
                  </Link>
                </td>
                <td className="px-6 py-4 text-sm font-mono text-gray-700">{subj.code}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{subj.university}</td>
                <td className="px-6 py-4">
                  {subj.disciplines.map((d, i) => (
                    <span key={i} className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded mr-1">{d}</span>
                  ))}
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{subj.offerings}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 text-xs font-medium rounded ${subj.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {subj.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <Link to={`/super-admin/subjects/${subj.code}`} className="text-sm text-blue-600 hover:underline">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default SuperAdminSubjects;