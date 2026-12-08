/**
 * Read-only catalogue verification against configured MONGODB_URI.
 * Does not insert, update, or delete records.
 */
import '../config/mongooseReadOnly';
import dotenv from 'dotenv';
import { MONGOOSE_READ_ONLY_CONNECT_OPTIONS } from '../config/mongooseReadOnly';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { OFFICIAL_COURSE_SLUGS } from '../services/courses/catalogueDefinition';
import { reportOfficialCatalogueGaps } from '../services/courses/catalogueReport';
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

  await connectDatabase(process.env.MONGODB_URI, { ...MONGOOSE_READ_ONLY_CONNECT_OPTIONS });
  const gaps = await reportOfficialCatalogueGaps();
  const courses = await Course.find({
    $or: [{ slug: { $in: [...OFFICIAL_COURSE_SLUGS] } }, { isOfficialCatalogue: true }],
  })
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
        expectedCount: gaps.expectedCount,
        foundCount: gaps.foundCount,
        missing: gaps.missing,
        courses: report,
      },
      null,
      2,
    ),
  );

  if (gaps.missing.length > 0) {
    process.exitCode = 1;
  }

  await disconnectDatabase();
}

void main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
