export function SuperAdminContentGaps() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Content Gap Analysis</h1>
        <p className="text-gray-600 mt-1">Identify missing theory, PYQs, and broken mappings across the curriculum</p>
      </header>

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Missing Theory', value: '23', color: 'red', desc: 'Published topics without theory' },
            { label: 'Missing PYQs', value: '67', color: 'amber', desc: 'Topics with no mapped PYQs' },
            { label: 'Unverified PYQs', value: '12', color: 'blue', desc: 'PYQs pending verification' },
            { label: 'Broken Mappings', value: '5', color: 'purple', desc: 'Invalid topic-PYQ links' },
          ].map((item) => (
            <div key={item.label} className="p-6 bg-white border border-gray-200 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{item.label}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{item.value}</p>
                  <p className="text-sm text-gray-600 mt-1">{item.desc}</p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${item.color === 'red' ? 'bg-red-100' : item.color === 'amber' ? 'bg-amber-100' : item.color === 'blue' ? 'bg-blue-100' : 'bg-purple-100'}`}>
                  <span className={`text-2xl ${item.color === 'red' ? 'text-red-700' : item.color === 'amber' ? 'text-amber-700' : item.color === 'blue' ? 'text-blue-700' : 'text-purple-700'}`}>
                    {item.color === 'red' ? '📝' : item.color === 'amber' ? '❓' : item.color === 'blue' ? '✓' : '🔗'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Missing Theory by Department</h2>
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Department</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Total Topics</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Published</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Missing Theory</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {[
                { dept: 'Electrical Engineering', total: 450, published: 380, missing: 45, completion: '84%' },
                { dept: 'Electronics & Communication', total: 420, published: 395, missing: 25, completion: '94%' },
                { dept: 'Computer Science & Engineering', total: 380, published: 360, missing: 20, completion: '95%' },
              ].map((dept, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{dept.dept}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{dept.total}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{dept.published}</td>
                  <td className="px-6 py-4 text-sm text-red-600 font-medium">{dept.missing}</td>
                  <td className="px-6 py-4">
                    <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: dept.completion }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Topics Without PYQs (Top 10)</h2>
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Topic</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Subject</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Unit</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Views</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {[
                { topic: 'State Space Analysis', subject: 'Control Systems', unit: 'Unit 4', views: 1234, priority: 'High' },
                { topic: 'Laplace Transforms', subject: 'Signals & Systems', unit: 'Unit 2', views: 987, priority: 'High' },
                { topic: 'Fourier Series', subject: 'Signals & Systems', unit: 'Unit 3', views: 876, priority: 'Medium' },
                { topic: 'Power Factor Correction', subject: 'Power Systems', unit: 'Unit 3', views: 654, priority: 'Medium' },
                { topic: 'Synchronous Machines', subject: 'Electrical Machines', unit: 'Unit 4', views: 543, priority: 'Medium' },
              ].map((item, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{item.topic}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{item.subject}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{item.unit}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{item.views}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${item.priority === 'High' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                      {item.priority}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Search Queries with No Results</h2>
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="space-y-2">
            {[
              'Nyquist stability criterion examples',
              'Bode plot phase margin calculation',
              'Root locus sketching rules',
              'Compensator design lead lag',
              'State transition matrix properties',
            ].map((query, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-700">&quot;{query}&quot;</span>
                <span className="text-sm text-gray-500">3 searches this week</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default SuperAdminContentGaps;