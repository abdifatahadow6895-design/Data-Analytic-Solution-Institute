import {
  Award,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  HelpCircle,
  LayoutDashboard,
  Library,
  MessageSquare,
  Settings,
  TrendingUp,
  Video,
} from 'lucide-react';
import type { NavSection } from '@/types/navigation';

export const studentNav: NavSection[] = [
  {
    title: 'Learn',
    items: [
      { label: 'Dashboard', path: '/student', icon: LayoutDashboard, status: 'ready' },
      { label: 'Available Courses', path: '/student/catalog', icon: Library, status: 'ready' },
      { label: 'My Courses', path: '/student/courses', icon: BookOpen, status: 'ready' },
      { label: 'Subscriptions', path: '/student/subscription', icon: ClipboardList, status: 'ready' },
      { label: 'Payments', path: '/student/payments', icon: ClipboardCheck, status: 'ready' },
      { label: 'Live Sessions', path: '/student/live-sessions', icon: Video, status: 'ready' },
      { label: 'Assignments', path: '/student/assignments', icon: ClipboardList, status: 'ready' },
      { label: 'Exams & Quizzes', path: '/student/quizzes', icon: ClipboardCheck, status: 'ready' },
      { label: 'Certificates', path: '/student/certificates', icon: Award, status: 'ready' },
      { label: 'Progress & Analytics', path: '/student/progress', icon: TrendingUp, status: 'ready' },
      { label: 'Resources', path: '/student/resources', icon: Library, status: 'ready' },
    ],
  },
  {
    title: 'Support',
    items: [
      { label: 'Messages', path: '/student/messages', icon: MessageSquare, status: 'ready' },
      { label: 'Support', path: '/student/support', icon: HelpCircle, status: 'ready' },
      { label: 'Settings', path: '/student/settings', icon: Settings, status: 'ready' },
    ],
  },
];
