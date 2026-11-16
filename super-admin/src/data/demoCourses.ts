export interface DemoCourse {
  slug: string;
  title: string;
  summary: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  monthlyPriceKes: number;
  topics: string[];
  format: string;
}

/** Demonstration catalogue only — not loaded from the database yet. */
export const DEMO_COURSES: DemoCourse[] = [
  {
    slug: 'data-analytics-fundamentals',
    title: 'Data Analytics Fundamentals',
    summary:
      'Build analytical thinking with spreadsheets, cleaning workflows, and introductory visualization for institutional reporting.',
    level: 'Beginner',
    duration: '8 weeks · monthly access',
    monthlyPriceKes: 3500,
    topics: ['Excel / Google Sheets', 'Data cleaning', 'Charts', 'Basic KPIs'],
    format: 'Recorded lessons · live classes · PDF materials',
  },
  {
    slug: 'python-for-data-analysis',
    title: 'Python for Data Analysis',
    summary:
      'Use Python and Pandas to prepare datasets, automate analysis, and produce reproducible notebooks.',
    level: 'Intermediate',
    duration: '10 weeks · monthly access',
    monthlyPriceKes: 4500,
    topics: ['Python basics', 'Pandas', 'Notebooks', 'Data pipelines'],
    format: 'Recorded lessons · assignments · live clinics',
  },
  {
    slug: 'business-intelligence-reporting',
    title: 'Business Intelligence & Reporting',
    summary:
      'Design dashboards and stakeholder-ready reports that turn operational data into clear decisions.',
    level: 'Intermediate',
    duration: '8 weeks · monthly access',
    monthlyPriceKes: 4000,
    topics: ['Dashboard design', 'KPI frameworks', 'Storytelling', 'Reporting cadence'],
    format: 'Live classes · project studios · materials',
  },
  {
    slug: 'sql-for-analysts',
    title: 'SQL for Analysts',
    summary:
      'Query relational data confidently — joins, aggregations, and analysis patterns used in day-to-day analytics work.',
    level: 'Beginner',
    duration: '6 weeks · monthly access',
    monthlyPriceKes: 3200,
    topics: ['SELECT queries', 'Joins', 'Aggregations', 'Data quality checks'],
    format: 'Recorded lessons · practice labs',
  },
  {
    slug: 'data-visualization-storytelling',
    title: 'Data Visualization & Storytelling',
    summary:
      'Communicate insights with charts that leaders understand — clarity, colour, and narrative structure.',
    level: 'Intermediate',
    duration: '6 weeks · monthly access',
    monthlyPriceKes: 3800,
    topics: ['Chart selection', 'Visual hierarchy', 'Narratives', 'Presentation'],
    format: 'Workshops · critique sessions',
  },
  {
    slug: 'applied-machine-learning-intro',
    title: 'Applied Machine Learning Intro',
    summary:
      'An applied introduction to predictive modelling for analysts who already understand data preparation.',
    level: 'Advanced',
    duration: '10 weeks · monthly access',
    monthlyPriceKes: 5500,
    topics: ['Feature basics', 'Model evaluation', 'Ethics', 'Deployment awareness'],
    format: 'Recorded lessons · guided projects',
  },
];

export function getDemoCourse(slug: string): DemoCourse | undefined {
  return DEMO_COURSES.find((c) => c.slug === slug);
}

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}
