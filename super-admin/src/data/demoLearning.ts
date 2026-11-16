/** Demonstration learning records for the Student dashboard — labelled in the UI. */

export interface DemoEnrollment {
  slug: string;
  title: string;
  level: string;
  progress: number;
  nextLesson: string;
  instructor: string;
  status: 'active' | 'expired';
}

export interface DemoLiveClass {
  id: string;
  course: string;
  title: string;
  when: string;
  mode: string;
}

export interface DemoAssignment {
  id: string;
  course: string;
  title: string;
  due: string;
  status: 'pending' | 'submitted' | 'graded';
}

export interface DemoActivity {
  id: string;
  label: string;
  meta: string;
  at: string;
}

export const DEMO_ENROLLMENTS: DemoEnrollment[] = [
  {
    slug: 'data-analytics-fundamentals',
    title: 'Data Analytics Fundamentals',
    level: 'Beginner',
    progress: 62,
    nextLesson: 'Cleaning messy spreadsheet data',
    instructor: 'Demonstration instructor',
    status: 'active',
  },
  {
    slug: 'python-for-data-analysis',
    title: 'Python for Data Analysis',
    level: 'Intermediate',
    progress: 28,
    nextLesson: 'Pandas Series and DataFrames',
    instructor: 'Demonstration instructor',
    status: 'active',
  },
  {
    slug: 'sql-for-analysts',
    title: 'SQL for Analysts',
    level: 'Beginner',
    progress: 85,
    nextLesson: 'Window functions practice lab',
    instructor: 'Demonstration instructor',
    status: 'active',
  },
];

export const DEMO_LIVE_CLASSES: DemoLiveClass[] = [
  {
    id: 'lc1',
    course: 'Data Analytics Fundamentals',
    title: 'KPI dashboard clinic',
    when: 'Tue 18 Mar · 18:00 EAT',
    mode: 'Google Meet (demo)',
  },
  {
    id: 'lc2',
    course: 'Python for Data Analysis',
    title: 'Notebook walkthrough',
    when: 'Thu 20 Mar · 19:00 EAT',
    mode: 'Google Meet (demo)',
  },
];

export const DEMO_ASSIGNMENTS: DemoAssignment[] = [
  {
    id: 'as1',
    course: 'SQL for Analysts',
    title: 'Join practice set',
    due: 'Due in 3 days',
    status: 'pending',
  },
  {
    id: 'as2',
    course: 'Data Analytics Fundamentals',
    title: 'Chart critique worksheet',
    due: 'Due in 6 days',
    status: 'pending',
  },
];

export const DEMO_ACTIVITIES: DemoActivity[] = [
  {
    id: 'act1',
    label: 'Completed lesson: Introduction to KPIs',
    meta: 'Data Analytics Fundamentals',
    at: 'Yesterday',
  },
  {
    id: 'act2',
    label: 'Downloaded PDF: Cleaning checklist',
    meta: 'Data Analytics Fundamentals',
    at: '2 days ago',
  },
  {
    id: 'act3',
    label: 'Opened live-class recording',
    meta: 'Python for Data Analysis',
    at: '3 days ago',
  },
];

/** Demo enrollment/registration trend for Admin analytics charts. */
export const DEMO_ENROLLMENT_TREND = {
  labels: ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
  values: [12, 18, 15, 24, 31, 28],
};

export const DEMO_REVENUE_TREND = {
  labels: ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
  values: [42, 55, 48, 67, 72, 81],
};

export const DEMO_COURSE_PERFORMANCE = {
  labels: ['Fund.', 'Python', 'BI', 'SQL', 'Viz', 'ML'],
  values: [92, 78, 65, 88, 70, 54],
};

/** Relative teaching engagement index for Admin analytics — demonstration only. */
export const DEMO_TEACHER_PERFORMANCE = {
  labels: ['T1', 'T2', 'T3', 'T4', 'T5'],
  values: [86, 74, 91, 68, 79],
};
