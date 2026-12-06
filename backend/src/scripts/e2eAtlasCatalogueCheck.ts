/**
 * Read-only catalogue verification against configured MONGODB_URI.
 * Does not delete or mutate existing business data except catalogue upsert sync.
 */
import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { ensureCatalogueSeeded, OFFICIAL_COURSE_SLUGS } from '../services/courses/catalogueSeed';
import { Course } from '../models/Course';

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI ?? '';
  const dbMatch = uri.match(/\/([a-zA-Z0-9_-]+)(\?|$)/);
  const dbName = dbMatch?.[1] ?? 'unknown';
  const isAtlas = uri.includes('mongodb+srv://');
  const isMubarak = /mubarak/i.test(uri);

  console.log(JSON.stringify({ check: 'env', dbName, isAtlas, isMubarak }, null, 2));
  if (isMubarak) {
    throw new Error('Refusing to run: URI appears to reference Mubarak');
  }
  if (dbName !== 'dasi_lms') {
    throw new Error(`Expected database dasi_lms, got ${dbName}`);
  }

  await connectDatabase();
  await ensureCatalogueSeeded();

  const courses = await Course.find({ isOfficialCatalogue: true, slug: { $in: [...OFFICIAL_COURSE_SLUGS] } })
    .sort({ title: 1 })
    .lean();

  const report = courses.map((c) => ({
    title: c.title,
    slug: c.slug,
    status: c.status,
    pricingModel: c.pricingModel,
    oneTimePriceKes: c.oneTimePriceKes,
    published: c.status === 'published',
  }));

  console.log(
    JSON.stringify(
      {
        check: 'official_catalogue',
        expectedCount: OFFICIAL_COURSE_SLUGS.length,
        foundCount: report.length,
        allFiveThousand: report.every((c) => c.oneTimePriceKes === 5000),
        allOneTime: report.every((c) => c.pricingModel === 'one_time'),
        courses: report,
      },
      null,
      2,
    ),
  );

  if (report.length !== OFFICIAL_COURSE_SLUGS.length) {
    process.exitCode = 1;
  }
  if (!report.every((c) => c.oneTimePriceKes === 5000)) {
    process.exitCode = 1;
  }

  await disconnectDatabase();
}

void main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});