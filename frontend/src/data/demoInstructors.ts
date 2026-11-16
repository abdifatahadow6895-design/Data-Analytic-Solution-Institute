/**
 * Instructor directory placeholders.
 * Do not treat these as confirmed institutional staff until DASI provides approved profiles.
 */

export interface DemoInstructor {
  slug: string;
  displayName: string;
  title: string;
  qualifications: string[];
  expertise: string[];
  biography: string;
  experience: string;
  coursesTaught: string[];
  schedule: string;
  placeholder: true;
}

export const DEMO_INSTRUCTORS: DemoInstructor[] = [
  {
    slug: 'instructor-profile-01',
    displayName: 'Instructor profile (pending confirmation)',
    title: 'Analytics programme instructor — placeholder',
    qualifications: [
      'Qualifications to be published after institutional approval',
    ],
    expertise: ['Data preparation', 'Business reporting', 'Spreadsheet analytics'],
    biography:
      'This profile is a layout placeholder. Full name, photograph, biography and credentials will appear once Data Analytic Solution Institute provides approved instructor information.',
    experience: 'Experience summary pending institutional confirmation.',
    coursesTaught: ['Data Analytics Fundamentals', 'SQL for Analysts'],
    schedule: 'Live-class schedule pending assignment.',
    placeholder: true,
  },
  {
    slug: 'instructor-profile-02',
    displayName: 'Instructor profile (pending confirmation)',
    title: 'Python & analytics instructor — placeholder',
    qualifications: [
      'Qualifications to be published after institutional approval',
    ],
    expertise: ['Python for analysis', 'Notebooks', 'Applied analytics'],
    biography:
      'Placeholder biography only. No personal identity is claimed. Replace with an official DASI instructor record before public launch.',
    experience: 'Experience summary pending institutional confirmation.',
    coursesTaught: ['Python for Data Analysis', 'Applied Machine Learning Intro'],
    schedule: 'Live-class schedule pending assignment.',
    placeholder: true,
  },
  {
    slug: 'instructor-profile-03',
    displayName: 'Instructor profile (pending confirmation)',
    title: 'Business intelligence instructor — placeholder',
    qualifications: [
      'Qualifications to be published after institutional approval',
    ],
    expertise: ['Dashboards', 'KPI design', 'Data storytelling'],
    biography:
      'Placeholder profile for directory layout. Do not present this as a real staff member.',
    experience: 'Experience summary pending institutional confirmation.',
    coursesTaught: ['Business Intelligence & Reporting', 'Data Visualization & Storytelling'],
    schedule: 'Live-class schedule pending assignment.',
    placeholder: true,
  },
];

export function getDemoInstructor(slug: string) {
  return DEMO_INSTRUCTORS.find((i) => i.slug === slug);
}
