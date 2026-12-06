export interface DemoCourse {
  slug: string;
  title: string;
  summary: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  topics: string[];
  format: string;
}

/** Titles and summaries only. Prices come from the API monthly fee, never from this file. */
export const DEMO_COURSES: DemoCourse[] = [
  {
    slug: 'advanced-excel',
    title: 'Advanced Excel',
    summary:
      'Advanced spreadsheet analytics — lookups, pivot tables, dashboards and workplace reporting with Excel.',
    level: 'Intermediate',
    duration: 'Monthly subscription · access while the subscription is active',
    topics: ['Pivot tables', 'Power Query', 'Dashboards', 'Reporting'],
    format: 'Recorded lessons · live classes · materials',
  },
  {
    slug: 'kobotoolbox',
    title: 'KoboToolbox',
    summary:
      'Design and deploy digital data collection forms for field research and M&E workflows with KoboToolbox.',
    level: 'Beginner',
    duration: 'Monthly subscription · access while the subscription is active',
    topics: ['XLSForm', 'Mobile data collection', 'Validation', 'Export'],
    format: 'Recorded lessons · field guides',
  },
  {
    slug: 'spss',
    title: 'SPSS',
    summary: 'Statistical analysis for research and evaluation — descriptive stats, tests, and reporting in SPSS.',
    level: 'Intermediate',
    duration: 'Monthly subscription · access while the subscription is active',
    topics: ['Variable view', 'Crosstabs', 'Inferential tests', 'Output'],
    format: 'Recorded lessons · exercises',
  },
  {
    slug: 'tableau',
    title: 'Tableau',
    summary: 'Interactive dashboards and visual analytics for stakeholders using Tableau.',
    level: 'Intermediate',
    duration: 'Monthly subscription · access while the subscription is active',
    topics: ['Connections', 'Calculated fields', 'Dashboards', 'Stories'],
    format: 'Recorded lessons · projects',
  },
  {
    slug: 'sql',
    title: 'SQL',
    summary:
      'Query relational databases — SELECT, joins, aggregations, and analysis patterns for everyday analytics.',
    level: 'Beginner',
    duration: 'Monthly subscription · access while the subscription is active',
    topics: ['SELECT', 'Joins', 'Aggregations', 'Data quality'],
    format: 'Recorded lessons · practice labs',
  },
  {
    slug: 'power-bi',
    title: 'Power BI',
    summary: 'Build data models, DAX measures, and publish reports with Microsoft Power BI.',
    level: 'Intermediate',
    duration: 'Monthly subscription · access while the subscription is active',
    topics: ['Power Query', 'Data model', 'DAX', 'Publishing'],
    format: 'Recorded lessons · capstone',
  },
];

export function getDemoCourse(slug: string): DemoCourse | undefined {
  return DEMO_COURSES.find((c) => c.slug === slug);
}

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}