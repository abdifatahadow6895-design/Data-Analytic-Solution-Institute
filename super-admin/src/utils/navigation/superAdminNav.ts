import {
  Activity,
  BarChart3,
  BookOpen,
  CreditCard,
  Gauge,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Settings,
  UserCog,
  ClipboardList,
  FileText,
  Video,
} from 'lucide-react';
import type { NavSection } from '@/types/navigation';
import type { UserRole } from '@/types';

/**
 * Sole management console navigation inside `super-admin/`.
 * All items are for the Super Admin role.
 */
export const superAdminNav: NavSection[] = [
  {
    title: 'Management',
    items: [
      { label: 'Dashboard', path: '/super-admin/dashboard', icon: LayoutDashboard, status: 'ready' },
      { label: 'Students', path: '/super-admin/students', icon: GraduationCap, status: 'ready' },
      { label: 'Teachers', path: '/super-admin/teachers', icon: UserCog, status: 'ready' },
      { label: 'Courses', path: '/super-admin/courses', icon: BookOpen, status: 'ready' },
      { label: 'Enrolments', path: '/super-admin/enrolments', icon: Activity, status: 'ready' },
      { label: 'Payments', path: '/super-admin/payments', icon: CreditCard, status: 'ready' },
      { label: 'Subscriptions', path: '/super-admin/subscriptions', icon: Activity, status: 'ready' },
      { label: 'Live Sessions', path: '/super-admin/live-sessions', icon: Video, status: 'ready' },
      { label: 'Course PDFs', path: '/super-admin/materials', icon: FileText, status: 'ready' },
      { label: 'Assessments', path: '/super-admin/assessments', icon: ClipboardList, status: 'ready' },
      { label: 'Reports & Analytics', path: '/super-admin/reports', icon: BarChart3, status: 'ready' },
    ],
  },
  {
    title: 'Control',
    items: [
      {
        label: 'Roles & Permissions',
        path: '/super-admin/roles',
        icon: KeyRound,
        status: 'ready',
        roles: ['super_admin'],
      },
      {
        label: 'System Management',
        path: '/super-admin/monitoring',
        icon: Gauge,
        status: 'ready',
        roles: ['super_admin'],
      },
      { label: 'Settings', path: '/super-admin/settings', icon: Settings, status: 'ready' },
    ],
  },
];

/** Filter nav sections for the signed-in Super Admin. */
export function filterManagementNav(role: UserRole): NavSection[] {
  return superAdminNav
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (!item.roles || item.roles.length === 0) return true;
        return item.roles.includes(role);
      }),
    }))
    .filter((section) => section.items.length > 0);
}
