/**
 * Official DASI catalogue report and optional insert of MISSING courses only.
 *
 * Read-only report (default):
 *   npm run catalogue:report
 *
 * Insert missing courses only (never overwrites existing rows). Requires explicit approval:
 *   APPLY_OFFICIAL_CATALOGUE_SEED=yes npm run catalogue:seed-missing
 *
 * Do not run the seed against production until it has been reviewed.
 */
import '../config/mongooseReadOnly';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { MONGOOSE_READ_ONLY_CONNECT_OPTIONS } from '../config/mongooseReadOnly';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { reportOfficialCatalogueGaps } from '../services/courses/catalogueReport';

dotenv.config();

const WRITE_COMMANDS = new Set([
  'insert',
  'update',
  'delete',
  'findAndModify',
  'createIndexes',
  'create',
  'drop',
  'dropIndexes',
  'createCollection',
  'bulkWrite',
]);

function databaseName(uri: string): string {
  const dbMatch = uri.match(/\/([a-zA-Z0-9_-]+)(\?|$)/);
  return dbMatch?.[1] ?? 'unknown';
}

function disableSchemaWrites() {
  mongoose.set('autoIndex', false);
  mongoose.set('autoCreate', false);
}

export async function runOfficialCatalogue(input: {
  apply: boolean;
  approved: boolean;
  mongodbUri: string;
  manageConnection?: boolean;
}) {
  disableSchemaWrites();
  if (/mubarak/i.test(input.mongodbUri)) {
    throw new Error('Refusing to run: URI appears to reference Mubarak');
  }
  if (input.apply && !input.approved) {
    throw new Error(
      'Refusing to insert courses. Set APPLY_OFFICIAL_CATALOGUE_SEED=yes and pass --apply after review.',
    );
  }

  const manageConnection = input.manageConnection ?? mongoose.connection.readyState === 0;
  if (manageConnection) {
    disableSchemaWrites();
    await connectDatabase(input.mongodbUri, { ...MONGOOSE_READ_ONLY_CONNECT_OPTIONS });
  }

  try {
    if (input.apply) {
      const { syncOfficialCatalogue } = await import('../services/courses/catalogueSeed');
      const result = await syncOfficialCatalogue({ apply: true });
      return {
        mode: 'seed-missing' as const,
        expectedCount: result.expectedCount,
        foundCount: result.foundCount,
        missing: result.missing,
        present: result.present,
        applied: result.applied,
        inserted: result.inserted,
      };
    }

    const result = await reportOfficialCatalogueGaps();
    return {
      mode: 'report' as const,
      expectedCount: result.expectedCount,
      foundCount: result.foundCount,
      missing: result.missing,
      present: result.present,
      applied: false,
      inserted: [] as Array<{ id: string; slug: string; title: string }>,
    };
  } finally {
    if (manageConnection && mongoose.connection.readyState !== 0) {
      await disconnectDatabase();
    }
  }
}

export { WRITE_COMMANDS };

async function main() {
  const uri = process.env.MONGODB_URI ?? '';
  const apply = process.argv.includes('--apply');
  const approved = process.env.APPLY_OFFICIAL_CATALOGUE_SEED === 'yes';

  console.log(
    JSON.stringify(
      {
        mode: apply ? 'seed-missing' : 'report',
        dbName: databaseName(uri),
        applyRequested: apply,
        applyApproved: approved,
        autoIndex: false,
        autoCreate: false,
      },
      null,
      2,
    ),
  );

  const result = await runOfficialCatalogue({
    apply,
    approved,
    mongodbUri: uri,
    manageConnection: true,
  });

  console.log(
    JSON.stringify(
      {
        expectedCount: result.expectedCount,
        foundCount: result.foundCount,
        missing: result.missing,
        present: result.present,
        applied: result.applied,
        inserted: result.inserted,
      },
      null,
      2,
    ),
  );

  if (!apply && result.missing.length > 0) {
    process.exitCode = 1;
  }
}

function isExecutedAsScript(): boolean {
  const entry = process.argv[1] ?? '';
  return entry.includes('officialCatalogue');
}

if (isExecutedAsScript()) {
  void main()
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    })
    .finally(async () => {
      if (mongoose.connection.readyState !== 0) {
        await disconnectDatabase();
      }
    });
}
