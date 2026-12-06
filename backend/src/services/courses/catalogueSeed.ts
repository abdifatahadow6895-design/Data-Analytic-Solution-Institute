import { Course } from '../../models/Course';
import { Lesson } from '../../models/Lesson';

export const OFFICIAL_COURSE_SLUGS = [
  'advanced-excel',
  'kobotoolbox',
  'spss',
  'tableau',
  'sql',
  'power-bi',
] as const;

/** Official DASI catalogue. Monthly price is not seeded — Super Admin must set it before checkout. */
const OFFICIAL_CATALOGUE = [
  {
    slug: 'advanced-excel',
    title: 'Advanced Excel',
    description:
      'Advanced spreadsheet analytics — lookups, pivot tables, dashboards and workplace reporting with Excel.',
    contentOverview: 'Pivot tables, advanced formulas, data models and executive-ready Excel dashboards.',
    duration: 'Monthly subscription · access while the subscription is active',
    level: 'Intermediate' as const,
    topics: ['Pivot tables', 'Power Query', 'Dashboards', 'Reporting'],
    learningOutcomes: [
      'Build analysis-ready workbooks',
      'Automate reporting with advanced formulas',
      'Present insights in stakeholder dashboards',
    ],
  },
  {
    slug: 'kobotoolbox',
    title: 'KoboToolbox',
    description:
      'Design and deploy digital data collection forms for field research and M&E workflows with KoboToolbox.',
    contentOverview: 'Form design, XLSForm basics, mobile collection, and exporting structured survey data.',
    duration: 'Monthly subscription · access while the subscription is active',
    level: 'Beginner' as const,
    topics: ['XLSForm', 'Mobile data collection', 'Validation', 'Export pipelines'],
    learningOutcomes: [
      'Publish reliable digital surveys',
      'Train enumerators on mobile capture',
      'Export clean datasets for analysis',
    ],
  },
  {
    slug: 'spss',
    title: 'SPSS',
    description:
      'Statistical analysis for social and institutional research using IBM SPSS — from descriptives to inference.',
    contentOverview: 'Variable setup, descriptive stats, hypothesis testing, and interpretable research outputs.',
    duration: 'Monthly subscription · access while the subscription is active',
    level: 'Intermediate' as const,
    topics: ['Variable view', 'Frequencies', 'T-tests', 'Regression basics'],
    learningOutcomes: [
      'Prepare SPSS datasets correctly',
      'Run appropriate statistical tests',
      'Interpret outputs for decision makers',
    ],
  },
  {
    slug: 'tableau',
    title: 'Tableau',
    description:
      'Interactive dashboards and visual analytics with Tableau Desktop for storytelling with data.',
    contentOverview: 'Connections, calculated fields, charts, dashboards and publishing workflows.',
    duration: 'Monthly subscription · access while the subscription is active',
    level: 'Intermediate' as const,
    topics: ['Data connections', 'Calculated fields', 'Dashboards', 'Storytelling'],
    learningOutcomes: [
      'Model data for interactive dashboards',
      'Design clear visual hierarchies',
      'Share insights with non-technical audiences',
    ],
  },
  {
    slug: 'sql',
    title: 'SQL',
    description:
      'Query relational databases for analysis — SELECT, joins, aggregations and data-quality checks.',
    contentOverview: 'Relational concepts, SQL queries, joins, filters and analyst-friendly patterns.',
    duration: 'Monthly subscription · access while the subscription is active',
    level: 'Beginner' as const,
    topics: ['SELECT', 'Joins', 'Aggregations', 'Data quality'],
    learningOutcomes: [
      'Write reliable analytical queries',
      'Join operational tables',
      'Validate results before reporting',
    ],
  },
  {
    slug: 'power-bi',
    title: 'Power BI',
    description:
      'Build business intelligence reports and dashboards with Microsoft Power BI for institutional KPIs.',
    contentOverview: 'Power Query, data modelling, DAX fundamentals, and interactive report design.',
    duration: 'Monthly subscription · access while the subscription is active',
    level: 'Intermediate' as const,
    topics: ['Power Query', 'Data model', 'DAX basics', 'Report design'],
    learningOutcomes: [
      'Transform messy data with Power Query',
      'Publish interactive institutional reports',
      'Measure KPIs with core DAX patterns',
    ],
  },
];

/**
 * Inserts any missing official course. Existing courses are left unchanged,
 * including Super Admin prices, billing model, status, and catalogue text.
 */
export async function syncOfficialCatalogue(): Promise<void> {
  for (const item of OFFICIAL_CATALOGUE) {
    const existing = await Course.findOne({ slug: item.slug }).select('_id');
    if (existing) continue;

    const course = await Course.create({
      title: item.title,
      slug: item.slug,
      description: item.description,
      contentOverview: item.contentOverview,
      duration: item.duration,
      level: item.level,
      topics: item.topics,
      learningOutcomes: item.learningOutcomes,
      pricingModel: 'monthly',
      monthlyPriceKes: 0,
      oneTimePriceKes: 0,
      currency: 'KES',
      status: 'published',
      isOfficialCatalogue: true,
    });

    await Lesson.create({
      course: course._id,
      title: `${item.title} — Orientation`,
      description: 'Protected introductory lesson unlocked after verified successful payment.',
      order: 1,
      isPublished: true,
    });
  }
}

export async function ensureCatalogueSeeded(): Promise<void> {
  await syncOfficialCatalogue();
}