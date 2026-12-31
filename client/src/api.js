const API_BASE = '/api/v1';

let inMemoryAccessToken = null;
let refreshPromise = null;

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

async function tryRefreshToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) {
          setAccessToken(null);
          return null;
        }
        const data = await res.json();
        const nextToken = data?.data?.accessToken || null;
        setAccessToken(nextToken);
        return nextToken;
      })
      .catch(() => {
        setAccessToken(null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request(path, options = {}, retried = false) {
  const { headers: customHeaders, ...restOptions } = options;
  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };
  if (inMemoryAccessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...restOptions,
    headers,
  });

  if (
    res.status === 401 &&
    !retried &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const newToken = await tryRefreshToken();
    if (newToken) {
      return request(path, options, true);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : {};
  if (!res.ok) {
    const details = Array.isArray(data.error?.details) ? data.error.details : [];
    const detailText = details
      .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
      .filter(Boolean)
      .join(' · ');
    const baseMessage = data.error?.message || 'Request failed';
    const err = new Error(detailText ? `${baseMessage} — ${detailText}` : baseMessage);
    err.status = res.status;
    err.code = data.error?.code;
    err.details = details;
    throw err;
  }
  return data;
}

export const api = {
  // Subjects
  listSubjects: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/Subject?${qs}`);
  },
  getSubject: (id) => request(`/catalogue/Subject/${id}`),
  createSubject: (body) =>
    request('/catalogue/Subject', { method: 'POST', body: JSON.stringify(body) }),
  updateSubject: (id, body) =>
    request(`/catalogue/Subject/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  // Subject Offerings
  listSubjectOfferings: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/SubjectOffering?${qs}`);
  },
  getSubjectOffering: (id) => request(`/catalogue/SubjectOffering/${id}`),
  createSubjectOffering: (body) =>
    request('/catalogue/SubjectOffering', { method: 'POST', body: JSON.stringify(body) }),
  updateSubjectOffering: (id, body) =>
    request(`/catalogue/SubjectOffering/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Units
  listUnits: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/Unit?${qs}`);
  },
  getUnit: (id) => request(`/catalogue/Unit/${id}`),
  createUnit: (body) =>
    request('/catalogue/Unit', { method: 'POST', body: JSON.stringify(body) }),
  updateUnit: (id, body) =>
    request(`/catalogue/Unit/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  reorderUnits: (subjectOfferingId, ordering) =>
    request(
      `/catalogue/Unit/${subjectOfferingId}/reorder`,
      { method: 'POST', body: JSON.stringify({ ordering }) }
    ),

  // Chapters
  listChapters: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/Chapter?${qs}`);
  },
  getChapter: (id) => request(`/catalogue/Chapter/${id}`),
  createChapter: (body) =>
    request('/catalogue/Chapter', { method: 'POST', body: JSON.stringify(body) }),
  updateChapter: (id, body) =>
    request(`/catalogue/Chapter/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  reorderChapters: (unitId, ordering) =>
    request(
      `/catalogue/Chapter/${unitId}/reorder`,
      { method: 'POST', body: JSON.stringify({ ordering }) }
    ),

  // Topics
  listTopics: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/Topic?${qs}`);
  },
  getTopic: (id) => request(`/catalogue/Topic/${id}`),
  createTopic: (body) =>
    request('/catalogue/Topic', { method: 'POST', body: JSON.stringify(body) }),
  updateTopic: (id, body) =>
    request(`/catalogue/Topic/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  reorderTopics: (chapterId, ordering) =>
    request(
      `/catalogue/Topic/${chapterId}/reorder`,
      { method: 'POST', body: JSON.stringify({ ordering }) }
    ),

  // Unit tree & offering helper
  ensureSubjectOffering: (subjectId) =>
    request(`/catalogue/subjects/${subjectId}/offering`, { method: 'POST' }),
  getUnitTree: (subjectOfferingId) =>
    request(`/catalogue/units/tree/${subjectOfferingId}`),

  // Theory content
  createTheoryContent: (topicId, body) =>
    request(`/catalogue/theory/${topicId}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getTheoryContent: (topicId) => request(`/catalogue/theory/${topicId}`),
  getTheoryContentPreview: (topicId) =>
    request(`/catalogue/theory/${topicId}/preview`),
  getTheoryContentVersions: (topicId) =>
    request(`/catalogue/theory/${topicId}/versions`),
  publishTheoryContent: (topicId, body) =>
    request(`/catalogue/theory/${topicId}/publish`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  autosaveTheoryContent: (topicId, versionId, body) =>
    request(`/catalogue/theory/${topicId}/version/${versionId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  compareTheoryContentVersions: (topicId, versionId, otherVersionId) =>
    request(
      `/catalogue/theory/${topicId}/version/${versionId}/compare/${otherVersionId}`
    ),
  createDraftFromVersion: (topicId, versionId, body) =>
    request(
      `/catalogue/theory/${topicId}/version/${versionId}/reuse`,
      { method: 'POST', body: JSON.stringify(body) }
    ),
  submitForReview: (topicId, versionId, body) =>
    request(
      `/catalogue/theory/${topicId}/version/${versionId}/submit`,
      { method: 'POST', body: JSON.stringify(body) }
    ),
  requestChanges: (topicId, versionId, body) =>
    request(
      `/catalogue/theory/${topicId}/version/${versionId}/request-changes`,
      { method: 'POST', body: JSON.stringify(body) }
    ),
  approveVersion: (topicId, versionId, body) =>
    request(
      `/catalogue/theory/${topicId}/version/${versionId}/approve`,
      { method: 'POST', body: JSON.stringify(body) }
    ),
  archiveVersion: (topicId, versionId, body) =>
    request(
      `/catalogue/theory/${topicId}/version/${versionId}/archive`,
      { method: 'POST', body: JSON.stringify(body) }
    ),
  getReviewQueue: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/theory/review-queue?${qs}`);
  },

  // Assignments
  verifyEmail: (token) =>
    request('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) }),
  listAssignments: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/auth/assignments${qs ? `?${qs}` : ''}`);
  },
  createAssignment: (body) =>
    request('/auth/assignments', { method: 'POST', body: JSON.stringify(body) }),
  revokeAssignment: (operatorId, subjectId) =>
    request(`/auth/assignments/${operatorId}/${subjectId}`, { method: 'DELETE' }),
  listAssignmentsForSubject: (subjectId) =>
    request(`/auth/assignments/subject/${subjectId}`),
  listUsers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/auth/users${qs ? `?${qs}` : ''}`);
  },

  // Operators
  suspendOperator: (operatorId) =>
    request(`/auth/operators/${operatorId}/suspend`, { method: 'POST' }),
  reactivateOperator: (operatorId) =>
    request(`/auth/operators/${operatorId}/reactivate`, { method: 'POST' }),

  // Invitations
  listInvitations: () => request('/auth/invitations'),
  createInvitation: (body) =>
    request('/auth/invitations', { method: 'POST', body: JSON.stringify(body) }),
  revokeInvitation: (invitationId) =>
    request(`/auth/invitations/${invitationId}`, { method: 'DELETE' }),
  acceptInvitation: (body) =>
    request('/auth/invitations/accept', { method: 'POST', body: JSON.stringify(body) }),

  // Audit logs
  listAuditLogs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/auth/audit-logs?${qs}`);
  },

  // Student onboarding
  submitOnboarding: (body) =>
    request('/auth/onboarding', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getOnboardingProfile: () => request('/auth/profile'),
  updateOnboarding: (body) =>
    request('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Account profile, handles, curated avatars, and community waitlist
  getMyAccountProfile: () => request('/auth/me/profile'),
  updateMyAccountProfile: (body) =>
    request('/auth/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  checkHandleAvailability: (nickname) => {
    const qs = new URLSearchParams({ nickname: nickname || '' }).toString();
    return request(`/auth/handles/check?${qs}`);
  },
  getPublicProfile: (nickname) =>
    request(`/auth/public-profile/${encodeURIComponent(nickname)}`),
  listAvatars: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/auth/avatars${qs ? `?${qs}` : ''}`);
  },
  createAvatar: (body) =>
    request('/auth/avatars', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateAvatar: (avatarId, body) =>
    request(`/auth/avatars/${avatarId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteAvatar: (avatarId) =>
    request(`/auth/avatars/${avatarId}`, { method: 'DELETE' }),
  getMyWaitlist: () => request('/auth/community/waitlist/me'),
  joinCommunityWaitlist: (body) =>
    request('/auth/community/waitlist', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listCommunityWaitlist: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/auth/community/waitlist${qs ? `?${qs}` : ''}`);
  },
  updateWaitlistStatus: (entryId, status) =>
    request(`/auth/community/waitlist/${entryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Applicable subject offerings (student-facing)
  listApplicableSubjectOfferings: () =>
    request('/catalogue/subject-offerings/applicable'),

  // Student published catalog (published-only, scoped to student's offerings)
  getStudentCatalog: (subjectOfferingId) =>
    request(`/catalogue/student/catalog/${subjectOfferingId}`),

  // Resolve a subject/unit/chapter/topic slug path to document IDs (published-only)
  resolveCataloguePath: (params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/resolve?${qs}`);
  },

  // Student progress + resume (scoped to the authenticated student)
  getProgress: (subjectOfferingId) =>
    request(`/catalogue/progress/${subjectOfferingId}`),
  saveProgress: (subjectOfferingId, body) =>
    request(`/catalogue/progress/${subjectOfferingId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  getResume: () => request('/catalogue/resume'),

  // Student bookmarks (private to the authenticated student)
  addBookmark: (body) =>
    request('/catalogue/bookmarks', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  removeBookmark: (id) =>
    request(`/catalogue/bookmarks/${id}`, { method: 'DELETE' }),
  listBookmarks: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/bookmarks?${qs}`);
  },

  // Student content feedback / content reports
  createContentReport: (body) =>
    request('/catalogue/content-reports', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listContentReports: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/content-reports?${qs}`);
  },
  getContentReport: (id) => request(`/catalogue/content-reports/${id}`),
  reviewContentReport: (id, body) =>
    request(`/catalogue/content-reports/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Scoped search across applicable subjects/topics/PYQs
  searchContent: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/search?${qs}`);
  },

  // Catalogue lookup lists (onboarding & admin)
  listInstitutions: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/Institution?${qs}`);
  },
  createInstitution: (body) =>
    request('/catalogue/Institution', { method: 'POST', body: JSON.stringify(body) }),
  updateInstitution: (id, body) =>
    request(`/catalogue/Institution/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listColleges: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/College?${qs}`);
  },
  listProgrammes: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/Programme?${qs}`);
  },
  createProgramme: (body) =>
    request('/catalogue/Programme', { method: 'POST', body: JSON.stringify(body) }),
  updateProgramme: (id, body) =>
    request(`/catalogue/Programme/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listDisciplines: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/Discipline?${qs}`);
  },
  createDiscipline: (body) =>
    request('/catalogue/Discipline', { method: 'POST', body: JSON.stringify(body) }),
  updateDiscipline: (id, body) =>
    request(`/catalogue/Discipline/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listAcademicYears: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/AcademicYear?${qs}`);
  },
  createAcademicYear: (body) =>
    request('/catalogue/AcademicYear', { method: 'POST', body: JSON.stringify(body) }),
  updateAcademicYear: (id, body) =>
    request(`/catalogue/AcademicYear/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listSemesters: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/Semester?${qs}`);
  },
  createSemester: (body) =>
    request('/catalogue/Semester', { method: 'POST', body: JSON.stringify(body) }),
  updateSemester: (id, body) =>
    request(`/catalogue/Semester/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listAcademicBatches: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/AcademicBatch?${qs}`);
  },
  listCurriculumVersions: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/CurriculumVersion?${qs}`);
  },
  createCurriculumVersion: (body) =>
    request('/catalogue/CurriculumVersion', { method: 'POST', body: JSON.stringify(body) }),
  updateCurriculumVersion: (id, body) =>
    request(`/catalogue/CurriculumVersion/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  // Dynamic academic hierarchy & dashboards
  getAcademicHierarchy: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/hierarchy${qs ? `?${qs}` : ''}`);
  },
  getGlobalOverview: () => request('/catalogue/admin/overview'),
  getDepartmentDashboard: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/admin/department-dashboard${qs ? `?${qs}` : ''}`);
  },
  getBulkImportMeta: () => request('/catalogue/admin/import/meta'),
  bulkImport: (payload) =>
    request('/catalogue/admin/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Department admin management (Super Admin)
  listAdmins: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/auth/admins${qs ? `?${qs}` : ''}`);
  },
  createAdmin: (body) =>
    request('/auth/admins', { method: 'POST', body: JSON.stringify(body) }),
  updateAdmin: (id, body) =>
    request(`/auth/admins/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  resetAdminPassword: (id, newPassword) =>
    request(`/auth/admins/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),

  // PYQs CRUD & mapping
  listPyqs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/pyqs${qs ? `?${qs}` : ''}`);
  },
  createPyq: (body) =>
    request('/catalogue/pyqs', { method: 'POST', body: JSON.stringify(body) }),
  updatePyq: (id, body) =>
    request(`/catalogue/pyqs/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  mapPyqToTopic: (pyqId, topicId, body) =>
    request(`/catalogue/pyqs/${pyqId}/topics/${topicId}`, {
      method: 'POST',
      ...(body ? { body: JSON.stringify(body) } : {}),
    }),
  unmapPyqFromTopic: (pyqId, topicId) =>
    request(`/catalogue/pyqs/${pyqId}/topics/${topicId}`, { method: 'DELETE' }),
  bulkLinkPyqMappings: (pyqId, mappings) =>
    request(`/catalogue/pyqs/${pyqId}/mappings/bulk`, {
      method: 'POST',
      body: JSON.stringify({ mappings }),
    }),
  getSubjectPyqCoverage: (subjectId) =>
    request(`/catalogue/subjects/${subjectId}/pyq-coverage`),

  // PYQs by topic
  getPyqsByTopic: (topicId, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/topics/${topicId}/pyqs?${qs}`);
  },

  // Search PYQs with filters
  searchPyqs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/search?${qs}`);
  },

  // Analytics
  getAnalyticsSummary: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/analytics/summary${qs ? `?${qs}` : ''}`);
  },
  listAnalyticsEvents: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/analytics/events${qs ? `?${qs}` : ''}`);
  },

  // Student 360 (super_admin only)
  recordStudent360Access: (body) =>
    request('/student360/access', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listStudent360AccessLogs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/student360/access-logs?${qs}`);
  },

  // Content gap and operator quality analytics
  getContentGapSummary: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/content-gaps/summary?${qs}`);
  },
  getMissingTheoryTopics: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/content-gaps/missing-theory?${qs}`);
  },
  getTopicsWithoutPyqs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/content-gaps/missing-pyq?${qs}`);
  },
  getUnverifiedPyqs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/content-gaps/unverified-pyq?${qs}`);
  },
  getBrokenMappings: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/content-gaps/broken-mapping?${qs}`);
  },
  getNoResultSearches: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/content-gaps/no-result-search?${qs}`);
  },
  getContentFeedback: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/content-gaps/content-feedback?${qs}`);
  },
  getOperatorQuality: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/content-gaps/operator-quality?${qs}`);
  },
};
