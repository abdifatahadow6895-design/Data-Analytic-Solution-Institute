/**
 * Opt-in migration: replace payments.transactionReference_1 with a partial unique index
 * on non-empty strings. Does not activate payments or send email.
 *
 * Default is dry-run. Mutating indexes requires --apply.
 * Live Atlas also requires --confirm-live (never pass that for isolated tests).
 *
 *   npx tsx src/scripts/migratePaymentTransactionReferenceIndex.ts
 *   npx tsx src/scripts/migratePaymentTransactionReferenceIndex.ts --apply
 *
 * Isolated restore example:
 *   MONGODB_URI=mongodb://127.0.0.1:27027/dasi_lms_restore_check npx tsx ... --apply
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import {
  TRANSACTION_REFERENCE_INDEX_NAME,
  TRANSACTION_REFERENCE_INDEX_OPTIONS,
} from '../models/Payment';

const ALLOWED_DBS = new Set(['dasi_lms', 'dasi_lms_restore_check']);

function parseArgs(argv: string[]) {
  return {
    apply: argv.includes('--apply'),
    confirmLive: argv.includes('--confirm-live'),
  };
}

function databaseNameFromUri(uri: string): string {
  return uri.match(/\/([A-Za-z0-9_-]+)(\?|$)/)?.[1] ?? '';
}

function isLoopbackUri(uri: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(uri);
}

function redact(_uri: string): string {
  return '[REDACTED_URI]';
}

async function inspectPayments(db: mongoose.mongo.Db) {
  const payments = db.collection('payments');
  const total = await payments.countDocuments();
  const pendingIds = (
    await payments.find({ status: 'pending' }).project({ _id: 1 }).toArray()
  ).map((doc) => String(doc._id));
  const emptyOrNullFilter = {
    $or: [{ transactionReference: { $type: 'null' } }, { transactionReference: '' }],
  };
  const emptyOrNull = await payments.countDocuments(emptyOrNullFilter);
  const missing = await payments.countDocuments({
    transactionReference: { $exists: false },
  });
  const nonempty = await payments.countDocuments({
    transactionReference: { $type: 'string', $gt: '' },
  });
  const duplicates = await payments
    .aggregate<{ _id: string; n: number }>([
      { $match: { transactionReference: { $type: 'string', $gt: '' } } },
      { $group: { _id: '$transactionReference', n: { $sum: 1 } } },
      { $match: { n: { $gt: 1 } } },
    ])
    .toArray();
  const indexes = await payments.indexes();
  const current = indexes.find((index) => index.name === TRANSACTION_REFERENCE_INDEX_NAME);
  return {
    total,
    pendingCount: pendingIds.length,
    pendingIds,
    emptyOrNull,
    missing,
    nonempty,
    duplicates,
    currentIndex: current
      ? {
          name: current.name,
          unique: Boolean(current.unique),
          sparse: Boolean(current.sparse),
          partialFilterExpression: current.partialFilterExpression ?? null,
        }
      : null,
  };
}

function indexMatchesTarget(
  index: { unique?: boolean; sparse?: boolean; partialFilterExpression?: unknown } | null,
): boolean {
  if (!index?.unique) return false;
  if (index.sparse) return false;
  return JSON.stringify(index.partialFilterExpression) === JSON.stringify(
    TRANSACTION_REFERENCE_INDEX_OPTIONS.partialFilterExpression,
  );
}

async function main() {
  const { apply, confirmLive } = parseArgs(process.argv.slice(2));
  dotenv.config();
  const uri = process.env.MONGODB_URI ?? '';

  if (/mubarak/i.test(uri)) {
    throw new Error('Refusing to connect: URI refers to Mubarak');
  }
  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    throw new Error('MONGODB_URI is not a MongoDB connection string');
  }

  const dbName = databaseNameFromUri(uri);
  if (!ALLOWED_DBS.has(dbName)) {
    throw new Error(`Refusing database ${dbName || 'missing'}; expected dasi_lms or dasi_lms_restore_check`);
  }

  const liveHost = !isLoopbackUri(uri);
  if (liveHost && !confirmLive) {
    throw new Error(
      'Refusing a non-loopback MongoDB host. Isolated restore uses localhost. Live Atlas requires --confirm-live.',
    );
  }
  if (liveHost && dbName !== 'dasi_lms') {
    throw new Error('Live hosts may only target dasi_lms');
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;
  if (!db) throw new Error('Connected without a database handle');
  if (!ALLOWED_DBS.has(db.databaseName)) {
    throw new Error(`Connected to unexpected database ${db.databaseName}`);
  }

  const before = await inspectPayments(db);
  const report = {
    uri: redact(uri),
    database: db.databaseName,
    apply,
    confirmLive,
    before,
  };

  if (before.duplicates.length > 0) {
    console.log(JSON.stringify({ ...report, ok: false, error: 'Duplicate non-empty transactionReference values' }, null, 2));
    await mongoose.disconnect();
    process.exit(2);
  }

  if (!apply) {
    console.log(
      JSON.stringify(
        {
          ...report,
          ok: true,
          dryRun: true,
          plan: [
            before.emptyOrNull > 0
              ? `Unset ${before.emptyOrNull} null or empty transactionReference field(s)`
              : 'No null or empty transactionReference fields to unset',
            `Drop ${TRANSACTION_REFERENCE_INDEX_NAME} if it exists`,
            'Create unique partial index on non-empty transactionReference strings',
            'Re-count pending payments and confirm ids are unchanged',
          ],
        },
        null,
        2,
      ),
    );
    await mongoose.disconnect();
    return;
  }

  const payments = db.collection('payments');
  let unsetResult = { matchedCount: 0, modifiedCount: 0 };
  if (before.emptyOrNull > 0) {
    const updated = await payments.updateMany(
      { $or: [{ transactionReference: { $type: 'null' } }, { transactionReference: '' }] },
      { $unset: { transactionReference: '' } },
    );
    unsetResult = { matchedCount: updated.matchedCount, modifiedCount: updated.modifiedCount };
  }

  const existing = (await payments.indexes()).find((index) => index.name === TRANSACTION_REFERENCE_INDEX_NAME);
  let dropped = false;
  if (existing && !indexMatchesTarget(existing)) {
    await payments.dropIndex(TRANSACTION_REFERENCE_INDEX_NAME);
    dropped = true;
  }

  if (!indexMatchesTarget((await payments.indexes()).find((index) => index.name === TRANSACTION_REFERENCE_INDEX_NAME) ?? null)) {
    await payments.createIndex({ transactionReference: 1 }, { ...TRANSACTION_REFERENCE_INDEX_OPTIONS });
  }

  const after = await inspectPayments(db);
  const pendingIntact =
    before.pendingCount === after.pendingCount &&
    before.pendingIds.slice().sort().join(',') === after.pendingIds.slice().sort().join(',');
  const totalIntact = before.total === after.total;
  const verified = indexMatchesTarget(after.currentIndex);

  console.log(
    JSON.stringify(
      {
        ...report,
        ok: verified && pendingIntact && totalIntact,
        dryRun: false,
        unsetResult,
        droppedPreviousIndex: dropped,
        after,
        pendingPaymentsPreserved: pendingIntact,
        documentCountPreserved: totalIntact,
        indexVerified: verified,
      },
      null,
      2,
    ),
  );

  await mongoose.disconnect();
  if (!verified || !pendingIntact || !totalIntact) process.exit(3);
}

void main().catch(async (error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown migration error';
  console.log(JSON.stringify({ ok: false, message }, null, 2));
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
