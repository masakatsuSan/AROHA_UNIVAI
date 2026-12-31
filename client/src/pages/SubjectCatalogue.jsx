import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowRight, Cpu, Activity, Zap, Sigma, GraduationCap } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';

const FALLBACK_BRANCHES = [
  { id: 'all', label: 'All Branches', icon: GraduationCap },
  { id: 'ee', label: 'Electrical (EE)', icon: Zap, match: ['EE', 'Control'] },
  { id: 'ece', label: 'Electronics (ECE)', icon: Activity, match: ['EC', 'Signals', 'Digital'] },
  { id: 'math', label: 'Mathematics', icon: Sigma, match: ['BS-M', 'Math'] },
  { id: 'cse', label: 'Computer Science (CSE)', icon: Cpu, match: ['CS', 'Algo', 'Data'] },
];

export function SubjectCatalogue() {
  const { user } = useAuth();
  const [offerings, setOfferings] = useState([]);
  const [hierarchy, setHierarchy] = useState(null);
  const [selectedUniId, setSelectedUniId] = useState('');
  const [selectedProgId, setSelectedProgId] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState('all');
  const [selectedYearId, setSelectedYearId] = useState('all');
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const client = user ? api : guestApi;
        const [offeringsRes, hierarchyRes] = await Promise.all([
          client.listApplicableSubjectOfferings(),
          typeof api.getAcademicHierarchy === 'function'
            ? api.getAcademicHierarchy().catch(() => null)
            : Promise.resolve(null),
        ]);
        if (!mounted) return;
        setOfferings(offeringsRes.data?.items || []);
        const h = hierarchyRes?.data || null;
        if (h && (h.universities?.length || h.departments?.length)) {
          setHierarchy(h);
          if (h.universities?.length) setSelectedUniId(h.universities[0]._id);
          if (h.programs?.length) setSelectedProgId(h.programs[0]._id);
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
        <p className="text-sm text-[#475569]">Loading your subjects...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Could not load your subjects</p>
        <p className="mt-2 text-sm text-[#475569]">{error}</p>
      </div>
    );
  }

  const hasDynamicHierarchy = Boolean(hierarchy && hierarchy.universities?.length > 0);
  const dynamicUniversities = hasDynamicHierarchy ? hierarchy.universities : [];
  const dynamicPrograms = hasDynamicHierarchy
    ? (hierarchy.programs || []).filter((p) => !selectedUniId || String(p.institutionId) === String(selectedUniId))
    : [];
  const dynamicDepartments = hasDynamicHierarchy
    ? (hierarchy.departments || []).filter((d) => !selectedUniId || String(d.institutionId) === String(selectedUniId))
    : [];
  const dynamicYears = hasDynamicHierarchy
    ? (hierarchy.academicYears || []).filter((y) => !selectedUniId || String(y.institutionId) === String(selectedUniId))
    : [];
  const dynamicSemesters = hasDynamicHierarchy
    ? (hierarchy.semesters || []).filter((s) => {
        if (selectedUniId && String(s.institutionId) !== String(selectedUniId)) return false;
        if (selectedYearId !== 'all' && String(s.academicYearId) !== String(selectedYearId)) return false;
        return true;
      })
    : [];

  // Build visible offerings list dynamically when DB hierarchy has published offerings, else fall back cleanly
  const dynamicSubjects = hasDynamicHierarchy
    ? (hierarchy.subjects || []).filter((s) => {
        if (selectedUniId && String(s.institutionId) !== String(selectedUniId)) return false;
        if (selectedDeptId !== 'all' && String(s.disciplineId) !== String(selectedDeptId)) return false;
        if (selectedSemester !== 'all' && Number(s.semesterNumber) !== Number(selectedSemester)) return false;
        if (selectedYearId !== 'all' && s.academicYearId && String(s.academicYearId) !== String(selectedYearId)) return false;
        return true;
      })
    : [];

  const activeFallbackBranch = FALLBACK_BRANCHES.find((b) => b.id === selectedDeptId);
  const filteredOfferings = hasDynamicHierarchy && dynamicSubjects.length > 0
    ? dynamicSubjects.map((s) => {
        const primaryOffering = s.offerings?.[0];
        return {
          _id: primaryOffering?._id || s._id,
          subjectId: s,
          semesterNumber: primaryOffering?.semesterNumber || s.semesterNumber,
          availabilityScope: primaryOffering?.availabilityScope || 'university_wide',
        };
      })
    : selectedDeptId === 'all' || !activeFallbackBranch?.match
      ? offerings
      : offerings.filter((so) => {
          const text = `${so.subjectId?.title || ''} ${so.subjectId?.subjectCode || ''}`.toLowerCase();
          return activeFallbackBranch.match.some((kw) => text.includes(kw.toLowerCase()));
        });

  return (
    <div className="space-y-12">
      {/* Header */}
      <section aria-labelledby="heading-subjects" className="border-b border-[#E2ECFF] pb-8">
        <p className="aroha-eyebrow">Syllabus Explorer</p>
        <h2 id="heading-subjects" className="aroha-heading mt-3 text-3xl sm:text-4xl">
          My Subjects
        </h2>
        <p className="mt-3 max-w-xl text-base text-[#475569]">
          Select your university, program, department, year, and semester to explore published subjects organized by unit, chapter, and topic.
        </p>
      </section>

      {/* Dynamic Multi-Level Selector */}
      <section className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
        <div>
          <p className="aroha-eyebrow mb-4">University</p>
          <div className="space-y-3">
            {hasDynamicHierarchy ? (
              dynamicUniversities.map((uni) => {
                const isActive = selectedUniId === uni._id;
                return (
                  <button
                    key={uni._id}
                    type="button"
                    onClick={() => {
                      setSelectedUniId(uni._id);
                      setSelectedProgId('');
                      setSelectedDeptId('all');
                      setSelectedYearId('all');
                      setSelectedSemester('all');
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl border px-5 py-4 text-left transition ${
                      isActive
                        ? 'border-[#2563EB] bg-white'
                        : 'border-[#E2ECFF] bg-[#F8FAFF] hover:border-[#93C5FD]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0A1628]">{uni.name}</p>
                      <p className="text-xs text-[#475569]">{uni.code}</p>
                    </div>
                    {isActive && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-white">
                        <Check className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <>
                <div className="flex items-center justify-between rounded-2xl border border-[#2563EB] bg-white px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-[#0A1628]">MAKAUT</p>
                    <p className="text-xs text-[#475569]">West Bengal · Active syllabus</p>
                  </div>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-[#E2ECFF] bg-[#F8FAFF] px-5 py-4 opacity-80">
                  <div>
                    <p className="text-sm font-medium text-[#475569]">Other Universities</p>
                    <p className="text-xs text-[#94A3B8]">Configurable by Super Admin</p>
                  </div>
                </div>
              </>
            )}
          </div>

          {dynamicPrograms.length > 0 && (
            <div className="mt-6">
              <p className="aroha-eyebrow mb-3">Program</p>
              <div className="flex flex-wrap gap-2">
                {dynamicPrograms.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => setSelectedProgId(p._id)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                      selectedProgId === p._id
                        ? 'border-[#2563EB] bg-[#EBF2FF] text-[#2563EB]'
                        : 'border-[#E2ECFF] bg-white text-[#475569] hover:border-[#93C5FD]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <p className="aroha-eyebrow mb-4">Department / Branch</p>
            {hasDynamicHierarchy && dynamicDepartments.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setSelectedDeptId('all')}
                  className={`focus-ring flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${
                    selectedDeptId === 'all'
                      ? 'border-[#2563EB] bg-[#EBF2FF] text-[#0A1628]'
                      : 'border-[#E2ECFF] bg-white text-[#475569] hover:border-[#93C5FD] hover:text-[#0A1628]'
                  }`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white text-[#2563EB]">
                    <GraduationCap className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium">All Departments</span>
                </button>
                {dynamicDepartments.map((dept) => {
                  const isActive = selectedDeptId === dept._id;
                  return (
                    <button
                      key={dept._id}
                      type="button"
                      onClick={() => setSelectedDeptId(dept._id)}
                      className={`focus-ring flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${
                        isActive
                          ? 'border-[#2563EB] bg-[#EBF2FF] text-[#0A1628]'
                          : 'border-[#E2ECFF] bg-white text-[#475569] hover:border-[#93C5FD] hover:text-[#0A1628]'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-xs font-semibold ${
                          isActive ? 'bg-white text-[#2563EB]' : 'bg-[#EBF2FF] text-[#2563EB]'
                        }`}
                      >
                        {dept.code}
                      </span>
                      <span className="text-sm font-medium truncate">{dept.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {FALLBACK_BRANCHES.map(({ id, label, icon: Icon }) => {
                  const isActive = selectedDeptId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedDeptId(id)}
                      className={`focus-ring flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${
                        isActive
                          ? 'border-[#2563EB] bg-[#EBF2FF] text-[#0A1628]'
                          : 'border-[#E2ECFF] bg-white text-[#475569] hover:border-[#93C5FD] hover:text-[#0A1628]'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${
                          isActive ? 'bg-white text-[#2563EB]' : 'bg-[#EBF2FF] text-[#2563EB]'
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium">{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {(dynamicYears.length > 0 || dynamicSemesters.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {dynamicYears.length > 0 && (
                <div>
                  <p className="aroha-eyebrow mb-2">Academic Year</p>
                  <select
                    value={selectedYearId}
                    onChange={(e) => {
                      setSelectedYearId(e.target.value);
                      setSelectedSemester('all');
                    }}
                    aria-label="Select academic year"
                    className="aroha-input"
                  >
                    <option value="all">All Years</option>
                    {dynamicYears.map((y) => (
                      <option key={y._id} value={y._id}>{y.label}</option>
                    ))}
                  </select>
                </div>
              )}
              {dynamicSemesters.length > 0 && (
                <div>
                  <p className="aroha-eyebrow mb-2">Semester</p>
                  <select
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                    aria-label="Select semester"
                    className="aroha-input"
                  >
                    <option value="all">All Semesters</option>
                    {dynamicSemesters.map((s) => (
                      <option key={s._id} value={s.semesterNumber}>{s.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Hairline-Divided Subject Rows */}
      <section aria-labelledby="heading-subject-list">
        <div className="mb-4 flex items-center justify-between">
          <p id="heading-subject-list" className="aroha-eyebrow">
            Subjects · <span className="tabular-nums">{filteredOfferings.length}</span>
          </p>
          {(selectedDeptId !== 'all' || selectedYearId !== 'all' || selectedSemester !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedDeptId('all');
                setSelectedYearId('all');
                setSelectedSemester('all');
              }}
              className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
            >
              Clear filters
            </button>
          )}
        </div>

        {filteredOfferings.length === 0 ? (
          <div className="rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center">
            <p className="font-medium text-[#0A1628]">No subjects available</p>
            <p className="mt-2 text-sm text-[#475569]">
              {selectedDeptId !== 'all'
                ? 'No published subjects match this selection yet. Try clearing filters.'
                : 'Your academic profile does not match any currently applicable subject offerings. Please complete your onboarding or check with your administrator.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2ECFF] border-y border-[#E2ECFF]">
            {filteredOfferings.map((so) => {
              const subjectTitle = so.subjectId?.title || 'Subject';
              const code = so.subjectId?.subjectCode || '';
              return (
                <Link
                  key={so._id}
                  to={`/subjects/${so._id}`}
                  className="group flex flex-wrap items-center justify-between gap-4 py-5 transition hover:bg-[#FFFFFF]/70 sm:px-3"
                >
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-semibold tracking-tight text-[#0A1628] transition group-hover:text-[#2563EB]">
                      {subjectTitle}
                    </h3>
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#475569] tabular-nums">
                      <span>{code || 'MAKAUT'}</span>
                      {so.semesterNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Semester {so.semesterNumber}</span>
                        </>
                      )}
                      {so.availabilityScope && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{so.availabilityScope.replace(/_/g, ' ')}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB]">
                    <span>Open syllabus</span>
                    <ArrowRight
                      className="h-4 w-4 transition group-hover:translate-x-0.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default SubjectCatalogue;
