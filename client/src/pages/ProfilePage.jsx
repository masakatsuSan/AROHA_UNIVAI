import { useState, useEffect } from 'react';
import { api } from '../api.js';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
  });

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await api.getOnboardingProfile();
        if (!mounted) return;
        const p = res.data?.profile;
        setProfile(p);
        if (p) {
          setFormData({ email: user?.email || '' });
        }
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading profile...</p>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    setError(null);
    setSuccess(false);
    try {
      // Update email would require a separate endpoint
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const isOnboarded = profile?.status === 'completed';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <section aria-labelledby="heading-profile">
        <h2 id="heading-profile" className="text-2xl font-semibold text-gray-900">
          Profile
        </h2>
        <p className="mt-1 text-gray-600">
          Manage your account and academic information.
        </p>
      </section>

      <section aria-labelledby="heading-account" className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
        <h3 id="heading-account" className="text-lg font-semibold text-gray-900">
          Account
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              disabled
            />
            <p className="mt-1 text-sm text-gray-500">Email cannot be changed. Contact support if needed.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <input
              type="text"
              value={user?.role || 'student'}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
              disabled
            />
          </div>
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-md text-green-800 text-sm">
              Profile updated successfully.
            </div>
          )}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
              {error}
            </div>
          )}
        </form>
      </section>

      <section aria-labelledby="heading-academic" className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
        <h3 id="heading-academic" className="text-lg font-semibold text-gray-900">
          Academic Profile
        </h3>
        {isOnboarded ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">University</label>
              <p className="text-gray-900">{profile.collegeId?.institutionId?.name || 'MAKAUT'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">College</label>
              <p className="text-gray-900">{profile.collegeId?.name || 'Not specified'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">Programme</label>
              <p className="text-gray-900">{profile.programmeId?.name || 'Not specified'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">Branch</label>
              <p className="text-gray-900">{profile.disciplineId?.name || 'Not specified'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">Batch</label>
              <p className="text-gray-900">{profile.academicBatchId?.name || 'Not specified'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">Curriculum</label>
              <p className="text-gray-900">{profile.curriculumVersionId?.version || 'Not specified'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">Semester</label>
              <p className="text-gray-900">{profile.semesterNumber || 'Not specified'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">Status</label>
              <span className="inline-block px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                Completed
              </span>
            </div>
          </div>
        ) : (
          <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-blue-800 mb-4">
              Your academic profile is not complete. Please complete onboarding to unlock your subjects.
            </p>
<Link
              to="/subjects"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium inline-block"
            >
              Complete onboarding
            </Link>
          </div>
        )}
      </section>

      <section aria-labelledby="heading-danger" className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
        <h3 id="heading-danger" className="text-lg font-semibold text-gray-900">
          Danger Zone
        </h3>
        <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-lg">
          <div>
            <p className="font-medium text-red-800">Delete Account</p>
            <p className="text-sm text-red-600">Permanently delete your account and all associated data.</p>
          </div>
          <button
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium"
            disabled
          >
            Delete Account
          </button>
        </div>
        <p className="text-sm text-gray-500">
          Account deletion is not implemented in this version. Contact support for assistance.
        </p>
      </section>
    </div>
  );
}

export default ProfilePage;