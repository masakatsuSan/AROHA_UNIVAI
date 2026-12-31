import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../contexts/AuthContext.jsx';

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export function OnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [colleges, setColleges] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [disciplines, setDisciplines] = useState([]);
  const [batches, setBatches] = useState([]);
  const [curricula, setCurricula] = useState([]);
  const [hasExisting, setHasExisting] = useState(false);

  const [form, setForm] = useState({
    collegeId: '',
    programmeId: '',
    disciplineId: '',
    academicBatchId: '',
    curriculumVersionId: '',
    semesterNumber: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return undefined;
    }
    const isStaff = user.role === 'super_admin' || user.role === 'operator';
    if (isStaff) {
      setLoading(false);
      return undefined;
    }
    let mounted = true;
    async function load() {
      try {
        const [
          collegesRes,
          programmesRes,
          disciplinesRes,
          batchesRes,
          curriculaRes,
          profileRes,
        ] = await Promise.all([
          api.listColleges({ limit: 100 }),
          api.listProgrammes({ limit: 100 }),
          api.listDisciplines({ limit: 100 }),
          api.listAcademicBatches({ limit: 100 }),
          api.listCurriculumVersions({ limit: 100 }),
          api.getOnboardingProfile().catch((err) => {
            if (err?.status === 404) return null;
            throw err;
          }),
        ]);
        if (!mounted) return;
        setColleges(collegesRes.data?.items || []);
        setProgrammes(programmesRes.data?.items || []);
        setDisciplines(disciplinesRes.data?.items || []);
        setBatches(batchesRes.data?.items || []);
        setCurricula(curriculaRes.data?.items || []);

        const existing = profileRes?.data?.profile;
        if (existing) {
          setHasExisting(existing.status === 'completed');
          setForm({
            collegeId: existing.collegeId?._id || existing.collegeId || '',
            programmeId: existing.programmeId?._id || existing.programmeId || '',
            disciplineId: existing.disciplineId?._id || existing.disciplineId || '',
            academicBatchId: existing.academicBatchId?._id || existing.academicBatchId || '',
            curriculumVersionId: existing.curriculumVersionId?._id || existing.curriculumVersionId || '',
            semesterNumber: existing.semesterNumber ? String(existing.semesterNumber) : '',
          });
        }
      } catch (err) {
        if (mounted) setError(err.message || 'Could not load academic options.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [user]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        collegeId: form.collegeId,
        programmeId: form.programmeId,
        disciplineId: form.disciplineId,
        academicBatchId: form.academicBatchId,
        curriculumVersionId: form.curriculumVersionId,
        semesterNumber: parseInt(form.semesterNumber, 10),
      };
      if (hasExisting) {
        await api.updateOnboarding(payload);
      } else {
        await api.submitOnboarding(payload);
      }
      setSuccess('Academic profile saved.');
      setTimeout(() => navigate('/subjects'), 600);
    } catch (err) {
      setError(err.message || 'Failed to save academic profile.');
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading academic options...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl border-b border-[#E2ECFF] py-8">
        <p className="aroha-eyebrow">Academic Profile</p>
        <h2 className="aroha-heading mt-3 text-3xl">Explore first, configure later.</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
          You can browse subjects, theory notes, and PYQs right away without signing in. Sign in when you want to save your college, branch, and semester profile to your account.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/subjects" className="aroha-btn-primary">
            Browse Syllabus
          </Link>
          <Link to="/login" className="aroha-btn-secondary">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const noOptions =
    colleges.length === 0 &&
    programmes.length === 0 &&
    disciplines.length === 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header>
        <h2 className="text-2xl font-semibold text-gray-900">Academic Profile</h2>
        <p className="mt-1 text-gray-600">
          Select your college, programme, branch, batch, curriculum version, and current semester.
        </p>
      </header>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-md text-sm">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="p-4 bg-green-50 border border-green-200 text-green-800 rounded-md text-sm">
          {success}
        </div>
      )}

      {noOptions ? (
        <div className="p-6 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg text-sm">
          No colleges, programmes, or disciplines are available in the catalogue yet. Please contact an administrator once the database is populated.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-lg p-6 space-y-5">
          <div>
            <label htmlFor="onb-college" className="block text-sm font-medium text-gray-700 mb-1">
              College *
            </label>
            <select
              id="onb-college"
              required
              value={form.collegeId}
              onChange={(e) => handleChange('collegeId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">Select college</option>
              {colleges.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} {c.code ? `(${c.code})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="onb-programme" className="block text-sm font-medium text-gray-700 mb-1">
              Programme *
            </label>
            <select
              id="onb-programme"
              required
              value={form.programmeId}
              onChange={(e) => handleChange('programmeId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">Select programme</option>
              {programmes.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="onb-discipline" className="block text-sm font-medium text-gray-700 mb-1">
              Branch / Discipline *
            </label>
            <select
              id="onb-discipline"
              required
              value={form.disciplineId}
              onChange={(e) => handleChange('disciplineId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">Select branch</option>
              {disciplines.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} {d.code ? `(${d.code})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onb-batch" className="block text-sm font-medium text-gray-700 mb-1">
                Academic Batch *
              </label>
              <select
                id="onb-batch"
                required
                value={form.academicBatchId}
                onChange={(e) => handleChange('academicBatchId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="">Select batch</option>
                {batches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name || `${b.startYear}-${b.endYear}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="onb-curriculum" className="block text-sm font-medium text-gray-700 mb-1">
                Curriculum Version *
              </label>
              <select
                id="onb-curriculum"
                required
                value={form.curriculumVersionId}
                onChange={(e) => handleChange('curriculumVersionId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="">Select curriculum</option>
                {curricula.map((cv) => (
                  <option key={cv._id} value={cv._id}>
                    {cv.version || cv.name || cv.label || cv._id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="onb-semester" className="block text-sm font-medium text-gray-700 mb-1">
              Semester *
            </label>
            <select
              id="onb-semester"
              required
              value={form.semesterNumber}
              onChange={(e) => handleChange('semesterNumber', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">Select semester</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/app')}
              className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : hasExisting ? 'Update Profile' : 'Save & Continue'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default OnboardingPage;
