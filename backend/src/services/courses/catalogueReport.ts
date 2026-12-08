import { Course } from '../../models/Course';
import {
  OFFICIAL_CATALOGUE,
  OFFICIAL_COURSE_SLUGS,
  OFFICIAL_COURSE_TITLES,
} from './catalogueDefinition';

export type OfficialCatalogueGap = {
  slug: string;
  title: string;
};

function matchesOfficialItem(
  row: { slug?: string; title?: string },
  item: { slug: string; title: string },
) {
  return row.slug === item.slug || row.title === item.title;
}

/** Read-only: reports which official courses already exist and which are missing. */
export async function reportOfficialCatalogueGaps() {
  const courses = await Course.find({
    $or: [{ slug: { $in: [...OFFICIAL_COURSE_SLUGS] } }, { title: { $in: [...OFFICIAL_COURSE_TITLES] } }],
  })
    .select('_id slug title status')
    .lean()
    .exec();

  const missing: OfficialCatalogueGap[] = OFFICIAL_CATALOGUE.filter(
    (item) => !courses.some((row) => matchesOfficialItem(row, item)),
  ).map((item) => ({ slug: item.slug, title: item.title }));

  return {
    expectedCount: OFFICIAL_COURSE_SLUGS.length,
    foundCount: OFFICIAL_COURSE_SLUGS.length - missing.length,
    missing,
    present: courses.map((row) => ({
      id: row._id.toString(),
      slug: row.slug,
      title: row.title,
      status: row.status,
    })),
  };
}
