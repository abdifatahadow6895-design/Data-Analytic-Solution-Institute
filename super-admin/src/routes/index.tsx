import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { InitialSetupPage } from '@/pages/auth/InitialSetupPage';

import { SuperAdminLayout } from '@/pages/super-admin/SuperAdminLayout';
import { SuperAdminDashboardPage } from '@/pages/super-admin/SuperAdminDashboardPage';
import { TeachersPage } from '@/pages/super-admin/TeachersPage';
import { StudentsPage } from '@/pages/super-admin/StudentsPage';
import { CoursesPage } from '@/pages/super-admin/CoursesPage';
import { EnrolmentsPage } from '@/pages/super-admin/EnrolmentsPage';
import { PaymentsPage } from '@/pages/super-admin/PaymentsPage';
import { SubscriptionsPage } from '@/pages/super-admin/SubscriptionsPage';
import { LiveSessionsPage } from '@/pages/super-admin/LiveSessionsPage';
import { MaterialsAdminPage } from '@/pages/super-admin/MaterialsAdminPage';
import { AssessmentsPage } from '@/pages/super-admin/AssessmentsPage';
import { ReportsPage } from '@/pages/super-admin/ReportsPage';
import { RolesPermissionsPage } from '@/pages/super-admin/RolesPermissionsPage';
import { SystemMonitoringPage } from '@/pages/super-admin/SystemMonitoringPage';
import { SettingsPage } from '@/pages/super-admin/SettingsPage';

/**
 * Sole management application inside `super-admin/`.
 * Only the `super_admin` role may access these routes.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/auth/login" replace />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/setup" element={<InitialSetupPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

        <Route
          path="/super-admin"
          element={
            <ProtectedRoute roles={['super_admin']}>
              <SuperAdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<SuperAdminDashboardPage />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="teachers" element={<TeachersPage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="enrolments" element={<EnrolmentsPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="subscriptions" element={<SubscriptionsPage />} />
          <Route path="live-sessions" element={<LiveSessionsPage />} />
          <Route path="materials" element={<MaterialsAdminPage />} />
          <Route path="assessments" element={<AssessmentsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="roles" element={<RolesPermissionsPage />} />
          <Route path="monitoring" element={<SystemMonitoringPage />} />

          {/* Path aliases */}
          <Route path="enrollments" element={<Navigate to="/super-admin/enrolments" replace />} />
          <Route path="users" element={<Navigate to="/super-admin/students" replace />} />
          <Route path="learning" element={<Navigate to="/super-admin/courses" replace />} />
          <Route path="administrators" element={<Navigate to="/super-admin/roles" replace />} />
          <Route path="branding" element={<Navigate to="/super-admin/settings" replace />} />
          <Route path="audit-logs" element={<Navigate to="/super-admin/monitoring" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/auth/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
