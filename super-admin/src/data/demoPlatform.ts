/** Demonstration records for dashboard presentation — clearly labelled in the UI. */

export interface DemoPerson {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'suspended' | 'pending';
  joined: string;
}

export interface DemoPayment {
  id: string;
  student: string;
  course: string;
  amount: string;
  status: 'success' | 'pending' | 'failed';
  date: string;
}

export interface DemoSubscription {
  id: string;
  student: string;
  course: string;
  status: 'active' | 'expired' | 'pending';
  renews: string;
}

export const DEMO_ADMINISTRATORS: DemoPerson[] = [
  { id: 'a1', name: 'Amina Hassan', email: 'admin@dasi.example', status: 'active', joined: '2026-01-12' },
  { id: 'a2', name: 'Daniel Kariuki', email: 'ops@dasi.example', status: 'active', joined: '2026-02-03' },
  { id: 'a3', name: 'Grace Wanjiru', email: 'grace.w@dasi.example', status: 'pending', joined: '2026-03-18' },
];

export const DEMO_TEACHERS: DemoPerson[] = [
  { id: 't1', name: 'James Otieno', email: 'james.o@dasi.example', status: 'active', joined: '2026-01-20' },
  { id: 't2', name: 'Mary Njeri', email: 'mary.n@dasi.example', status: 'active', joined: '2026-02-11' },
  { id: 't3', name: 'Peter Mwangi', email: 'peter.m@dasi.example', status: 'suspended', joined: '2025-11-04' },
  { id: 't4', name: 'Sarah Achieng', email: 'sarah.a@dasi.example', status: 'active', joined: '2026-03-01' },
];

export const DEMO_STUDENTS: DemoPerson[] = [
  { id: 's1', name: 'Fatuma Ali', email: 'fatuma@example.com', status: 'active', joined: '2026-03-02' },
  { id: 's2', name: 'Brian Omondi', email: 'brian.o@example.com', status: 'active', joined: '2026-03-05' },
  { id: 's3', name: 'Lilian Chebet', email: 'lilian.c@example.com', status: 'pending', joined: '2026-03-12' },
  { id: 's4', name: 'Kevin Mutua', email: 'kevin.m@example.com', status: 'active', joined: '2026-03-15' },
  { id: 's5', name: 'Nadia Yusuf', email: 'nadia.y@example.com', status: 'suspended', joined: '2026-02-22' },
];

export const DEMO_PAYMENTS: DemoPayment[] = [
  { id: 'p1', student: 'Fatuma Ali', course: 'Data Analytics Fundamentals', amount: 'KES 3,500', status: 'success', date: '2026-03-10' },
  { id: 'p2', student: 'Brian Omondi', course: 'Python for Data Analysis', amount: 'KES 4,500', status: 'pending', date: '2026-03-14' },
  { id: 'p3', student: 'Kevin Mutua', course: 'SQL for Analysts', amount: 'KES 3,200', status: 'failed', date: '2026-03-16' },
  { id: 'p4', student: 'Lilian Chebet', course: 'Business Intelligence & Reporting', amount: 'KES 4,000', status: 'success', date: '2026-03-18' },
];

export const DEMO_SUBSCRIPTIONS: DemoSubscription[] = [
  { id: 'sub1', student: 'Fatuma Ali', course: 'Data Analytics Fundamentals', status: 'active', renews: '2026-04-10' },
  { id: 'sub2', student: 'Brian Omondi', course: 'Python for Data Analysis', status: 'pending', renews: '—' },
  { id: 'sub3', student: 'Kevin Mutua', course: 'SQL for Analysts', status: 'expired', renews: '2026-03-01' },
  { id: 'sub4', student: 'Lilian Chebet', course: 'Business Intelligence & Reporting', status: 'active', renews: '2026-04-18' },
];

export const DEMO_AUDIT = [
  { id: 'l1', action: 'auth.login.success', actor: 'superadmin@dasi.example', at: '2026-03-20 09:12', success: true },
  { id: 'l2', action: 'auth.register.student', actor: 'fatuma@example.com', at: '2026-03-19 16:40', success: true },
  { id: 'l3', action: 'auth.register.privilege_escalation_blocked', actor: 'unknown', at: '2026-03-19 11:02', success: false },
  { id: 'l4', action: 'super_admin.dashboard.view', actor: 'superadmin@dasi.example', at: '2026-03-18 08:55', success: true },
];
