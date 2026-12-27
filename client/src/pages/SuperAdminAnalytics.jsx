export function SuperAdminAnalytics() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Learning Analytics</h1>
        <p className="text-gray-600 mt-1">Amazon/Flipkart/FAANG-style behavioural product analytics adapted to student learning</p>
      </header>

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Student Activity</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Daily Active Users', value: '1,234', trend: '+12%', color: 'blue' },
            { label: 'Weekly Active Users', value: '4,567', trend: '+8%', color: 'green' },
            { label: 'Monthly Active Users', value: '12,345', trend: '+5%', color: 'purple' },
            { label: 'Avg Session Duration', value: '18 min', trend: '+2 min', color: 'amber' },
          ].map((item) => (
            <div key={item.label} className="p-6 bg-white border border-gray-200 rounded-xl">
              <p className="text-sm text-gray-500">{item.label}</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{item.value}</p>
              <p className="text-sm text-green-600 mt-2">{item.trend} vs last week</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Learning Behaviour</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Topics Completed Today', value: '2,341' },
            { label: 'PYQs Practised Today', value: '5,678' },
            { label: 'Bookmarks Created', value: '890' },
            { label: 'Search Queries', value: '1,234' },
          ].map((item) => (
            <div key={item.label} className="p-6 bg-white border border-gray-200 rounded-xl">
              <p className="text-sm text-gray-500">{item.label}</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Content Analytics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Most Visited Topic', value: 'Transfer Function', views: '1,234' },
            { label: 'Least Visited Topic', value: 'Laplace Transforms', views: '45' },
            { label: 'High Abandonment', value: 'State Space Analysis', rate: '67%' },
            { label: 'Content Completion', value: 'EE Dept', rate: '78%' },
          ].map((item) => (
            <div key={item.label} className="p-6 bg-white border border-gray-200 rounded-xl">
              <p className="text-sm text-gray-500">{item.label}</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{item.value}</p>
              <p className="text-sm text-gray-600 mt-1">{item.views || item.rate}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Navigation Patterns</h2>
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <p className="text-gray-600">Navigation flow visualization would be rendered here (Sankey diagram or similar)</p>
          <div className="mt-4 space-y-2 text-sm">
            <p>Subject → Unit → Chapter → Topic → Theory (65%)</p>
            <p>Subject → Unit → Chapter → Topic → PYQs (20%)</p>
            <p>Search → Topic → Theory (10%)</p>
            <p>Direct URL → Topic → Theory (5%)</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default SuperAdminAnalytics;