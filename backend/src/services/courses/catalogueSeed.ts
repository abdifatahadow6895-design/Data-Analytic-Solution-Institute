import { Course } from '../../models/Course';
import { Lesson } from '../../models/Lesson';

/** Temporary placeholder prices — Super Admin can change these in the dashboard. */
const CATALOGUE = [
  {
    slug: 'data-analytics-fundamentals',
    title: 'Standard Data Analysis',
    description:
      'Build analytical thinking with spreadsheets, cleaning workflows, and introductory visualization for institutional reporting.',
    contentOverview:
      'Spreadsheets, data cleaning labs, charting fundamentals, and KPI reporting workshops with monthly live clinics.',
    duration: '8 weeks · monthly access',
    level: 'Beginner' as const,
    monthlyPriceKes: 2000,
    topics: ['Excel / Google Sheets', 'Data cleaning', 'Charts', 'Basic KPIs'],
    learningOutcomes: [
      'Clean and structure operational datasets',
      'Build stakeholder-ready charts',
      'Report basic institutional KPIs',
    ],
  },
  {
    slug: 'sql-for-analysts',
    title: 'SQL for Analysts',
    description:
      'Query relational data confidently — joins, aggregations, and analysis patterns used in day-to-day analytics work.',
    contentOverview: 'SELECT fundamentals, joins, aggregations, and data-quality checks with practice labs.',
    duration: '6 weeks · monthly access',
    level: 'Beginner' as const,
    monthlyPriceKes: 2000,
    topics: ['SELECT queries', 'Joins', 'Aggregations', 'Data quality checks'],
    learningOutcomes: [
      'Write reliable SELECT queries',
      'Join multi-table datasets',
      'Validate analytical results',
    ],
  },
  {
    slug: 'python-for-data-analysis',
    title: 'Python for Data Analysis',
    description:
      'Use Python and Pandas to prepare datasets, automate analysis, and produce reproducible notebooks.',
    contentOverview:
      'Python basics, Pandas workflows, notebooks, and automation patterns for analyst productivity.',
    duration: '10 weeks · monthly access',
    level: 'Intermediate' as const,
    monthlyPriceKes: 3000,
    topics: ['Python basics', 'Pandas', 'Notebooks', 'Data pipelines'],
    learningOutcomes: [
      'Prepare datasets with Pandas',
      'Automate repetitive analysis tasks',
      'Produce reproducible notebooks',
    ],
  },
  {
    slug: 'business-intelligence-reporting',
    title: 'Advanced Data Analysis',
    description:
      'Design dashboards and stakeholder-ready reports that turn operational data into clear decisions.',
    contentOverview:
      'Dashboard design studios, KPI frameworks, storytelling practice, and reporting cadence planning.',
    duration: '8 weeks · monthly access',
    level: 'Intermediate' as const,
    monthlyPriceKes: 3000,
    topics: ['Dashboard design', 'KPI frameworks', 'Storytelling', 'Reporting cadence'],
    learningOutcomes: [
      'Design decision-ready dashboards',
      'Frame KPIs for leadership audiences',
      'Tell clear data stories',
    ],
  },
  {
    slug: 'data-visualization-storytelling',
    title: 'Data Visualization & Storytelling',
    description:
      'Communicate insights with charts that leaders understand — clarity, colour, and narrative structure.',
    contentOverview: 'Chart selection workshops, visual hierarchy, narrative structure, and presentation critique.',
    duration: '6 weeks · monthly access',
    level: 'Intermediate' as const,
    monthlyPriceKes: 3500,
    topics: ['Chart selection', 'Visual hierarchy', 'Narratives', 'Presentation'],
    learningOutcomes: [
      'Choose charts that match the question',
      'Build clear visual hierarchy',
      'Present insights with narrative structure',
    ],
  },
  {
    slug: 'applied-machine-learning-intro',
    title: 'Applied Machine Learning Intro',
    description:
      'An applied introduction to predictive modelling for analysts who already understand data preparation.',
    contentOverview:
      'Feature basics, model evaluation, ethics awareness, and deployment considerations for analysts.',
    duration: '10 weeks · monthly access',
    level: 'Advanced' as const,
    monthlyPriceKes: 5000,
    topics: ['Feature basics', 'Model evaluation', 'Ethics', 'Deployment awareness'],
    learningOutcomes: [
      'Prepare features for predictive models',
      'Evaluate model performance honestly',
      'Recognise ethical and deployment risks',
    ],
  },
];

/** Upserts the published catalogue when empty so students can browse and pay. */
export async function ensureCatalogueSeeded(): Promise<void> {
  const count = await Course.countDocuments({});
  if (count > 0) return;

  for (const item of CATALOGUE) {
    const course = await Course.create({
      ...item,
      currency: 'KES',
      status: 'published',
    });
    await Lesson.create({
      course: course._id,
      title: `${item.title} — Orientation`,
      description: 'Protected introductory lesson unlocked after verified successful payment.',
      order: 1,
      isPublished: true,
      videoUrl: undefined,
    });
  }
}
