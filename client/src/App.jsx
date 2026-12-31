import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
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
import { CommunityPage } from './pages/CommunityPage.jsx';
import { PublicProfilePage } from './pages/PublicProfilePage.jsx';
import { PyqLibraryPage } from './pages/PyqLibraryPage.jsx';
import { StudentTopicReader } from './pages/StudentTopicReader.jsx';
import { StudentSubjectOverview } from './pages/StudentSubjectOverview.jsx';
import { SubjectCatalogue } from './pages/SubjectCatalogue.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { OperatorLayout } from './components/OperatorLayout.jsx';
import { OperatorDashboard } from './pages/OperatorDashboard.jsx';
import { OperatorSubjectsPage } from './pages/OperatorSubjectsPage.jsx';
import { SubjectWorkspace } from './pages/SubjectWorkspace.jsx';
import { TopicEditor } from './pages/TopicEditor.jsx';
import { TopicContentEditor } from './pages/TopicContentEditor.jsx';
import { PyqManagerPage } from './pages/PyqManagerPage.jsx';
import { ReviewQueuePage } from './pages/ReviewQueuePage.jsx';
import { BulkImportPage } from './pages/BulkImportPage.jsx';
import { OnboardingPage } from './pages/OnboardingPage.jsx';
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
import { SuperAdminDepartments } from './pages/SuperAdminDepartments.jsx';
import { SuperAdminAcademicStructure } from './pages/SuperAdminAcademicStructure.jsx';
import { SuperAdminAvatars } from './pages/SuperAdminAvatars.jsx';
import { SuperAdminCommunityWaitlist } from './pages/SuperAdminCommunityWaitlist.jsx';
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

function WelcomeRedirect() {
  const { hash } = useLocation();
  return <Navigate to={{ pathname: '/', hash }} replace />;
}

function HandleRoute() {
  const { handle } = useParams();
  if (handle && handle.startsWith('@') && handle.length > 1) {
    return <PublicProfilePage />;
  }
  return <NotFound />;
}

export default function App() {
  return (
    <Router>
      <AnalyticsTracker />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/welcome" element={<WelcomeRedirect />} />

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

        <Route element={<StudentLayout />}>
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
          <Route path="/app/community" element={<CommunityPage />} />
          <Route path="/app/onboarding" element={<OnboardingPage />} />
          <Route path="/app/settings" element={<ProfilePage />} />
        </Route>

        <Route element={<OperatorGuard />}>
          <Route path="/ops" element={<OperatorLayout />}>
            <Route index element={<OperatorDashboard />} />
            <Route path="subjects" element={<OperatorSubjectsPage />} />
            <Route path="subjects/:subjectOfferingId" element={<SubjectWorkspace />} />
            <Route path="units/:unitId" element={<UnitEditor />} />
            <Route path="chapters/:chapterId" element={<ChapterEditor />} />
            <Route path="topics/:topicId/edit" element={<TopicEditor />} />
            <Route path="topics/:topicId/content" element={<TopicContentEditor />} />
            <Route path="pyqs" element={<PyqManagerPage />} />
            <Route path="import" element={<BulkImportPage />} />
            <Route path="review-queue" element={<ReviewQueuePage />} />
            <Route path="content-gaps" element={<ContentGaps />} />
          </Route>
          <Route path="/content-gaps" element={<Navigate to="/ops/content-gaps" replace />} />
        </Route>

        <Route path="/super-admin" element={
          <RoleRoute allowedRoles={['super_admin']}><SuperAdminDashboard /></RoleRoute>
        }>
          <Route index element={<SuperAdminOverview />} />
          <Route path="departments" element={<SuperAdminDepartments />} />
          <Route path="structure" element={<SuperAdminAcademicStructure />} />
          <Route path="students" element={<SuperAdminStudents />} />
          <Route path="operators" element={<SuperAdminOperators />} />
          <Route path="subjects" element={<SuperAdminSubjects />} />
          <Route path="subjects/:subjectOfferingId" element={<SubjectWorkspace />} />
          <Route path="units/:unitId" element={<UnitEditor />} />
          <Route path="chapters/:chapterId" element={<ChapterEditor />} />
          <Route path="topics/:topicId/edit" element={<TopicEditor />} />
          <Route path="topics/:topicId/content" element={<TopicContentEditor />} />
          <Route path="pyqs" element={<PyqManagerPage />} />
          <Route path="import" element={<BulkImportPage />} />
          <Route path="review-queue" element={<ReviewQueuePage />} />
          <Route path="analytics" element={<SuperAdminAnalytics />} />
          <Route path="content-gaps" element={<SuperAdminContentGaps />} />
          <Route path="permissions" element={<SuperAdminPermissions />} />
          <Route path="audit-logs" element={<SuperAdminAuditLogs />} />
          <Route path="avatars" element={<SuperAdminAvatars />} />
          <Route path="community-waitlist" element={<SuperAdminCommunityWaitlist />} />
          <Route path="settings" element={<SuperAdminSettings />} />
          <Route path="student360" element={<Student360 />} />
        </Route>

        <Route path="/:handle" element={<HandleRoute />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}