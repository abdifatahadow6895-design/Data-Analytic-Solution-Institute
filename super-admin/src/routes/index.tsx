import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';

import { SuperAdminLayout } from '@/pages/super-admin/SuperAdminLayout';
import { SuperAdminDashboardPage } from '@/pages/super-admin/SuperAdminDashboardPage';
import { TeachersPage } from '@/pages/super-admin/TeachersPage';
import { StudentsPage } from '@/pages/super-admin/StudentsPage';
import { CoursesPage } from '@/pages/super-admin/CoursesPage';
import { EnrolmentsPage } from '@/pages/super-admin/EnrolmentsPage';
import { PaymentsPage } from '@/pages/super-admin/PaymentsPage';
import { SubscriptionsPage } from '@/pages/super-admin/SubscriptionsPage';
import { LiveSessionsPage } from '@/pages/super-admin/LiveSessionsPage';
import { ReportsPage } from '@/pages/super-admin/ReportsPage';
import { RolesPermissionsPage } from '@/pages/super-admin/RolesPermissionsPage';
import { SystemMonitoringPage } from '@/pages/super-admin/SystemMonitoringPage';
import { SettingsPage } from '@/pages/super-admin/SettingsPage';

/** Management roles that share the consolidated Super Admin console. */
const MANAGEMENT_ROLES = ['super_admin', 'admin'] as const;

/**
 * Single management application inside `super-admin/`.
 * Legacy `/admin/*` paths redirect into `/super-admin/*`.
 * The `admin` database role is preserved; elevated pages stay Super Admin only.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/auth/login" replace />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

        <Route
          path="/super-admin"
          element={
            <ProtectedRoute roles={[...MANAGEMENT_ROLES]}>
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
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />

          {/* Super Admin elevated controls */}
          <Route
            path="roles"
            element={
              <ProtectedRoute roles={['super_admin']}>
                <RolesPermissionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="monitoring"
            element={
              <ProtectedRoute roles={['super_admin']}>
                <SystemMonitoringPage />
              </ProtectedRoute>
            }
          />

          {/* Legacy Super Admin paths kept as aliases */}
          <Route path="enrollments" element={<Navigate to="/super-admin/enrolments" replace />} />
          <Route path="users" element={<Navigate to="/super-admin/students" replace />} />
          <Route path="learning" element={<Navigate to="/super-admin/courses" replace />} />
          <Route path="administrators" element={<Navigate to="/super-admin/roles" replace />} />
          <Route path="branding" element={<Navigate to="/super-admin/settings" replace />} />
          <Route path="audit-logs" element={<Navigate to="/super-admin/monitoring" replace />} />
        </Route>

        {/* Legacy Admin console → consolidated Super Admin routes */}
        <Route path="/admin" element={<Navigate to="/super-admin/dashboard" replace />} />
        <Route path="/admin/students" element={<Navigate to="/super-admin/students" replace />} />
        <Route path="/admin/teachers" element={<Navigate to="/super-admin/teachers" replace />} />
        <Route path="/admin/courses" element={<Navigate to="/super-admin/courses" replace />} />
        <Route
          path="/admin/enrollments"
          element={<Navigate to="/super-admin/enrolments" replace />}
        />
        <Route path="/admin/payments" element={<Navigate to="/super-admin/payments" replace />} />
        <Route
          path="/admin/subscriptions"
          element={<Navigate to="/super-admin/subscriptions" replace />}
        />
        <Route
          path="/admin/live-sessions"
          element={<Navigate to="/super-admin/live-sessions" replace />}
        />
        <Route path="/admin/classes" element={<Navigate to="/super-admin/live-sessions" replace />} />
        <Route path="/admin/reports" element={<Navigate to="/super-admin/reports" replace />} />
        <Route path="/admin/settings" element={<Navigate to="/super-admin/settings" replace />} />
        <Route path="/admin/*" element={<Navigate to="/super-admin/dashboard" replace />} />

        <Route path="*" element={<Navigate to="/auth/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
