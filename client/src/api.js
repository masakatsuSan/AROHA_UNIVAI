const API_BASE = '/api/v1';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error?.message || 'Request failed');
    err.status = res.status;
    err.code = data.error?.code;
    err.details = data.error?.details;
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

  // Unit tree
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
  listAssignments: () => request('/auth/assignments'),
  createAssignment: (body) =>
    request('/auth/assignments', { method: 'POST', body: JSON.stringify(body) }),
  revokeAssignment: (subjectId) =>
    request(`/auth/assignments/${subjectId}`, { method: 'DELETE' }),
  listAssignmentsForSubject: (subjectId) =>
    request(`/auth/assignments/subject/${subjectId}`),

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
