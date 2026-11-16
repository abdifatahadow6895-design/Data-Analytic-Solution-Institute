import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
  Video,
} from 'lucide-react';
import type { NavSection } from '@/types/navigation';

export const teacherNav: NavSection[] = [
  {
    title: 'Teaching',
    items: [
      { label: 'Dashboard', path: '/teacher', icon: LayoutDashboard, status: 'ready' },
      { label: 'My Courses', path: '/teacher/courses', icon: BookOpen, status: 'ready' },
      { label: 'Classes & Schedule', path: '/teacher/schedule', icon: CalendarDays, status: 'ready' },
      { label: 'Live Sessions', path: '/teacher/live-sessions', icon: Video, status: 'ready' },
      { label: 'Students', path: '/teacher/students', icon: Users, status: 'ready' },
      { label: 'Assignments', path: '/teacher/assignments', icon: ClipboardList, status: 'ready' },
      { label: 'Quizzes & Exams', path: '/teacher/quizzes', icon: ClipboardCheck, status: 'ready' },
      { label: 'Grades & Progress', path: '/teacher/grades', icon: BarChart3, status: 'ready' },
      { label: 'Resources', path: '/teacher/resources', icon: FileText, status: 'ready' },
    ],
  },
  {
    title: 'Engage',
    items: [
      { label: 'Communication', path: '/teacher/communication', icon: MessageSquare, status: 'ready' },
      { label: 'Reports & Analytics', path: '/teacher/reports', icon: BarChart3, status: 'ready' },
      { label: 'Settings', path: '/teacher/settings', icon: Settings, status: 'ready' },
    ],
  },
];
