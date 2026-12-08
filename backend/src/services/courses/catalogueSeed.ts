import { Course } from '../../models/Course';
import { Lesson } from '../../models/Lesson';
import { OFFICIAL_CATALOGUE } from './catalogueDefinition';
import { reportOfficialCatalogueGaps } from './catalogueReport';

export {
  OFFICIAL_CATALOGUE,
  OFFICIAL_COURSE_SLUGS,
  OFFICIAL_COURSE_TITLES,
} from './catalogueDefinition';
export { reportOfficialCatalogueGaps, type OfficialCatalogueGap } from './catalogueReport';

export type SyncOfficialCatalogueResult = Awaited<ReturnType<typeof reportOfficialCatalogueGaps>> & {
  applied: boolean;
  inserted: Array<{ id: string; slug: string; title: string }>;
};

/**
 * Inserts missing official courses only when `{ apply: true }`.
 * Existing courses are never updated, deleted, or duplicated.
 */
export async function syncOfficialCatalogue(options?: {
  apply?: boolean;
}): Promise<SyncOfficialCatalogueResult> {
  const report = await reportOfficialCatalogueGaps();
  if (!options?.apply) {
    return { ...report, applied: false, inserted: [] };
  }

  const inserted: Array<{ id: string; slug: string; title: string }> = [];
  for (const gap of report.missing) {
    const item = OFFICIAL_CATALOGUE.find((row) => row.slug === gap.slug);
    if (!item) continue;
    const existing = await Course.findOne({
      $or: [{ slug: item.slug }, { title: item.title }],
    }).select('_id');
    if (existing) continue;

    const course = await Course.create({
      title: item.title,
      slug: item.slug,
      description: item.description,
      contentOverview: item.contentOverview,
      duration: item.duration,
      level: item.level,
      topics: [...item.topics],
      learningOutcomes: [...item.learningOutcomes],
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
    inserted.push({ id: course._id.toString(), slug: course.slug, title: course.title });
  }

  const after = await reportOfficialCatalogueGaps();
  return { ...after, applied: true, inserted };
}
