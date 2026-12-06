import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PublicLayout } from '@/components/layout/PublicLayout';

import { LandingPage } from '@/pages/public/LandingPage';
import { AboutPage } from '@/pages/public/AboutPage';
import { CourseCatalogPage } from '@/pages/public/CourseCatalogPage';
import { CourseDetailsPage } from '@/pages/public/CourseDetailsPage';
import { InstructorsPage } from '@/pages/public/InstructorsPage';
import { InstructorDetailPage } from '@/pages/public/InstructorDetailPage';
import { SuccessStoriesPage } from '@/pages/public/SuccessStoriesPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterAndPayPage } from '@/pages/auth/RegisterAndPayPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { TeacherRegisterPage } from '@/pages/auth/TeacherRegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';

import { TeacherLayout } from '@/pages/teacher/TeacherLayout';
import { TeacherOverviewPage } from '@/pages/teacher/TeacherOverviewPage';
import { CoursesPage as TeacherCoursesPage } from '@/pages/teacher/CoursesPage';
import { CourseCreatePage as TeacherCourseCreatePage } from '@/pages/teacher/CourseCreatePage';
import { StudentsPage as TeacherStudentsPage } from '@/pages/teacher/StudentsPage';
import { MaterialsPage as TeacherMaterialsPage } from '@/pages/teacher/MaterialsPage';
import { LessonsPage as TeacherLessonsPage } from '@/pages/teacher/LessonsPage';
import { LiveClassesPage as TeacherLiveClassesPage } from '@/pages/teacher/LiveClassesPage';
import { LiveSessionsPage as TeacherLiveSessionsPage } from '@/pages/teacher/LiveSessionsPage';
import { AttendancePage as TeacherAttendancePage } from '@/pages/teacher/AttendancePage';
import { AssignmentsPage as TeacherAssignmentsPage } from '@/pages/teacher/AssignmentsPage';
import { MessagesPage as TeacherMessagesPage } from '@/pages/teacher/MessagesPage';
import { AnnouncementsPage as TeacherAnnouncementsPage } from '@/pages/teacher/AnnouncementsPage';
import { SubscriptionsPage as TeacherSubscriptionsPage } from '@/pages/teacher/SubscriptionsPage';
import { ProfilePage as TeacherProfilePage } from '@/pages/teacher/ProfilePage';
import { SettingsPage as TeacherSettingsPage } from '@/pages/teacher/SettingsPage';
import { SchedulePage as TeacherSchedulePage } from '@/pages/teacher/SchedulePage';
import { QuizzesPage as TeacherQuizzesPage } from '@/pages/teacher/QuizzesPage';
import { GradesPage as TeacherGradesPage } from '@/pages/teacher/GradesPage';
import { ResourcesPage as TeacherResourcesPage } from '@/pages/teacher/ResourcesPage';
import { CommunicationPage as TeacherCommunicationPage } from '@/pages/teacher/CommunicationPage';
import { ReportsPage as TeacherReportsPage } from '@/pages/teacher/ReportsPage';

import { StudentLayout } from '@/pages/student/StudentLayout';
import { StudentOverviewPage } from '@/pages/student/StudentOverviewPage';
import { CatalogPage as StudentCatalogPage } from '@/pages/student/CatalogPage';
import { CoursesPage as StudentCoursesPage } from '@/pages/student/CoursesPage';
import { SubscriptionPage as StudentSubscriptionPage } from '@/pages/student/SubscriptionPage';
import { PaymentsPage as StudentPaymentsPage } from '@/pages/student/PaymentsPage';
import { PaymentHistoryPage as StudentPaymentHistoryPage } from '@/pages/student/PaymentHistoryPage';
import { LessonsPage as StudentLessonsPage } from '@/pages/student/LessonsPage';
import { MaterialsPage as StudentMaterialsPage } from '@/pages/student/MaterialsPage';
import { LiveSessionsPage as StudentLiveSessionsPage } from '@/pages/student/LiveSessionsPage';
import { AssignmentsPage as StudentAssignmentsPage } from '@/pages/student/AssignmentsPage';
import { ProgressPage as StudentProgressPage } from '@/pages/student/ProgressPage';
import { MessagesPage as StudentMessagesPage } from '@/pages/student/MessagesPage';
import { NotificationsPage as StudentNotificationsPage } from '@/pages/student/NotificationsPage';
import { ProfilePage as StudentProfilePage } from '@/pages/student/ProfilePage';
import { SettingsPage as StudentSettingsPage } from '@/pages/student/SettingsPage';
import { QuizzesPage as StudentQuizzesPage } from '@/pages/student/QuizzesPage';
import { CertificatesPage as StudentCertificatesPage } from '@/pages/student/CertificatesPage';
import { ResourcesPage as StudentResourcesPage } from '@/pages/student/ResourcesPage';
import { SupportPage as StudentSupportPage } from '@/pages/student/SupportPage';

/**
 * Main frontend application:
 * - Public institutional website
 * - Student portal
 * - Teacher portal
 *
 * Super Admin lives in the separate `super-admin/` application.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route element={<PublicLayout />}>
          <Route path="/about" element={<AboutPage />} />
          <Route path="/courses" element={<CourseCatalogPage />} />
          <Route path="/courses/:slug" element={<CourseDetailsPage />} />
          <Route path="/instructors" element={<InstructorsPage />} />
          <Route path="/instructors/:slug" element={<InstructorDetailPage />} />
          <Route path="/success-stories" element={<SuccessStoriesPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register-and-pay" element={<RegisterAndPayPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register-teacher" element={<TeacherRegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        {/* Legacy aliases */}
        <Route path="/auth/login" element={<Navigate to="/login" replace />} />
        <Route path="/auth/register" element={<Navigate to="/register-and-pay" replace />} />

        <Route
          path="/teacher"
          element={
            <ProtectedRoute roles={['teacher']}>
              <TeacherLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<TeacherOverviewPage />} />
          <Route path="courses" element={<TeacherCoursesPage />} />
          <Route path="courses/new" element={<TeacherCourseCreatePage />} />
          <Route path="schedule" element={<TeacherSchedulePage />} />
          <Route path="students" element={<TeacherStudentsPage />} />
          <Route path="materials" element={<TeacherMaterialsPage />} />
          <Route path="lessons" element={<TeacherLessonsPage />} />
          <Route path="live-classes" element={<TeacherLiveClassesPage />} />
          <Route path="live-sessions" element={<TeacherLiveSessionsPage />} />
          <Route path="attendance" element={<TeacherAttendancePage />} />
          <Route path="assignments" element={<TeacherAssignmentsPage />} />
          <Route path="quizzes" element={<TeacherQuizzesPage />} />
          <Route path="grades" element={<TeacherGradesPage />} />
          <Route path="resources" element={<TeacherResourcesPage />} />
          <Route path="communication" element={<TeacherCommunicationPage />} />
          <Route path="reports" element={<TeacherReportsPage />} />
          <Route path="messages" element={<TeacherMessagesPage />} />
          <Route path="announcements" element={<TeacherAnnouncementsPage />} />
          <Route path="subscriptions" element={<TeacherSubscriptionsPage />} />
          <Route path="profile" element={<TeacherProfilePage />} />
          <Route path="settings" element={<TeacherSettingsPage />} />
        </Route>

        <Route
          path="/student"
          element={
            <ProtectedRoute roles={['student']}>
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentOverviewPage />} />
          <Route path="catalog" element={<StudentCatalogPage />} />
          <Route path="courses" element={<StudentCoursesPage />} />
          <Route path="subscription" element={<StudentSubscriptionPage />} />
          <Route path="payments" element={<StudentPaymentsPage />} />
          <Route path="payments/history" element={<StudentPaymentHistoryPage />} />
          <Route path="lessons" element={<StudentLessonsPage />} />
          <Route path="materials" element={<StudentMaterialsPage />} />
          <Route path="live-classes" element={<Navigate to="/student/live-sessions" replace />} />
          <Route path="live-sessions" element={<StudentLiveSessionsPage />} />
          <Route path="assignments" element={<StudentAssignmentsPage />} />
          <Route path="quizzes" element={<StudentQuizzesPage />} />
          <Route path="certificates" element={<StudentCertificatesPage />} />
          <Route path="resources" element={<StudentResourcesPage />} />
          <Route path="progress" element={<StudentProgressPage />} />
          <Route path="messages" element={<StudentMessagesPage />} />
          <Route path="support" element={<StudentSupportPage />} />
          <Route path="notifications" element={<StudentNotificationsPage />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="settings" element={<StudentSettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
