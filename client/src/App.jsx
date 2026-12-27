import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { StudentLayout } from './components/LayoutRoutes.jsx';
import { PublicRoute, RoleRoute, OperatorGuard } from './components/ProtectedRoute.jsx';
import { useAuth } from './contexts/AuthContext.jsx';
import { analytics } from './analytics.js';
import { useEffect } from 'react';
import { Student360 } from './pages/Student360.jsx';
import { ContentGaps } from './pages/ContentGaps.jsx';
import LandingPage from './pages/LandingPage.jsx';
import NotFound from './pages/NotFound.jsx';
import { TopicPyqsPage } from './pages/TopicPyqsPage.jsx';
import { UnitOverviewPage } from './pages/UnitOverviewPage.jsx';
import { ChapterTopicBrowser } from './pages/ChapterTopicBrowser.jsx';
import { BookmarksPage } from './pages/BookmarksPage.jsx';
import { ProgressPage } from './pages/ProgressPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { PyqLibraryPage } from './pages/PyqLibraryPage.jsx';
import { StudentTopicReader } from './pages/StudentTopicReader.jsx';
import { StudentSubjectOverview } from './pages/StudentSubjectOverview.jsx';
import { SubjectCatalogue } from './pages/SubjectCatalogue.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { OperatorDashboard } from './pages/OperatorDashboard.jsx';
import { SubjectWorkspace } from './pages/SubjectWorkspace.jsx';
import { TopicEditor } from './pages/TopicEditor.jsx';
import { UnitEditor } from './pages/UnitEditor.jsx';
import { ChapterEditor } from './pages/ChapterEditor.jsx';
import { SuperAdminDashboard } from './pages/SuperAdminDashboard.jsx';
import { SuperAdminOverview } from './pages/SuperAdminOverview.jsx';
import { SuperAdminStudents } from './pages/SuperAdminStudents.jsx';
import { SuperAdminOperators } from './pages/SuperAdminOperators.jsx';
import { SuperAdminSubjects } from './pages/SuperAdminSubjects.jsx';
import { SuperAdminAnalytics } from './pages/SuperAdminAnalytics.jsx';
import { SuperAdminContentGaps } from './pages/SuperAdminContentGaps.jsx';
import { SuperAdminPermissions } from './pages/SuperAdminPermissions.jsx';
import { SuperAdminAuditLogs } from './pages/SuperAdminAuditLogs.jsx';
import { SuperAdminSettings } from './pages/SuperAdminSettings.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';
import PrivacyPage from './pages/PrivacyPage.jsx';
import TermsPage from './pages/TermsPage.jsx';

function AnalyticsTracker() {
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    analytics.init({ user });
  }, [user]);

  useEffect(() => {
    analytics.track('route_changed', { path: location.pathname });
  }, [location]);

  return null;
}

function DashboardRedirect() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  const target = user.role === 'super_admin'
    ? '/super-admin'
    : user.role === 'operator'
      ? '/ops'
      : '/app';

  return <Navigate to={target} replace />;
}

export default function App() {
  return (
    <Router>
      <AnalyticsTracker />
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={
          <PublicRoute><LoginPage /></PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute><RegisterPage /></PublicRoute>
        } />
        <Route path="/verify-email" element={
          <PublicRoute><VerifyEmailPage /></PublicRoute>
        } />
        <Route path="/privacy" element={
          <PublicRoute><PrivacyPage /></PublicRoute>
        } />
        <Route path="/terms" element={
          <PublicRoute><TermsPage /></PublicRoute>
        } />

        <Route path="/dashboard" element={<DashboardRedirect />} />

        <Route element={
          <RoleRoute allowedRoles={['student']}><StudentLayout /></RoleRoute>
        }>
          <Route path="/app" element={<HomePage />} />
          <Route path="/subjects" element={<SubjectCatalogue />} />
          <Route path="/subjects/:offeringId" element={<StudentSubjectOverview />} />
          <Route path="/subjects/:offeringId/unit/:unitSlug" element={<UnitOverviewPage />} />
          <Route path="/subjects/:offeringId/chapter/:chapterSlug" element={<ChapterTopicBrowser />} />
          <Route path="/subjects/:offeringId/chapter/:chapterSlug/topic/:topicSlug" element={<StudentTopicReader />} />
          <Route path="/subjects/:offeringId/chapter/:chapterSlug/topic/:topicSlug/pyqs" element={<TopicPyqsPage />} />
          <Route path="/app/pyqs" element={<PyqLibraryPage />} />
          <Route path="/app/progress" element={<ProgressPage />} />
          <Route path="/app/bookmarks" element={<BookmarksPage />} />
          <Route path="/app/settings" element={<ProfilePage />} />
        </Route>

        <Route element={<OperatorGuard />}>
          <Route path="/ops" element={<OperatorDashboard />} />
          <Route path="/ops/subjects/:subjectOfferingId" element={<SubjectWorkspace />} />
          <Route path="/ops/units/:unitId" element={<UnitEditor />} />
          <Route path="/ops/chapters/:chapterId" element={<ChapterEditor />} />
          <Route path="/ops/topics/:topicId/edit" element={<TopicEditor />} />
          <Route path="/ops/topics/:topicId/content" element={<TopicEditor />} />
          <Route path="/content-gaps" element={<ContentGaps />} />
        </Route>

        <Route element={
          <RoleRoute allowedRoles={['super_admin']}><SuperAdminDashboard /></RoleRoute>
        }>
          <Route index element={<SuperAdminOverview />} />
          <Route path="students" element={<SuperAdminStudents />} />
          <Route path="operators" element={<SuperAdminOperators />} />
          <Route path="subjects" element={<SuperAdminSubjects />} />
          <Route path="analytics" element={<SuperAdminAnalytics />} />
          <Route path="content-gaps" element={<SuperAdminContentGaps />} />
          <Route path="permissions" element={<SuperAdminPermissions />} />
          <Route path="audit-logs" element={<SuperAdminAuditLogs />} />
          <Route path="settings" element={<SuperAdminSettings />} />
          <Route path="student360" element={<Student360 />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}