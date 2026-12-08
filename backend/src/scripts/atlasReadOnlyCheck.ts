/**
 * Read-only Atlas check. Does not update or delete documents.
 * Refuses any URI that mentions Mubarak.
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI ?? '';
  if (/mubarak/i.test(uri)) {
    throw new Error('Refusing to connect: URI refers to Mubarak');
  }
  const dbName = uri.match(/\/([A-Za-z0-9_-]+)(\?|$)/)?.[1] ?? '';
  if (dbName !== 'dasi_lms') {
    throw new Error(`Refusing to connect: database is ${dbName || 'missing'}, expected dasi_lms`);
  }
  if (!uri.startsWith('mongodb+srv://') && !uri.startsWith('mongodb://')) {
    throw new Error('MONGODB_URI is not a MongoDB connection string');
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;
  if (!db) throw new Error('Connected without a database handle');
  const names = (await db.listCollections().toArray()).map((item) => item.name).sort();
  const wanted = [
    'users',
    'courses',
    'payments',
    'subscriptions',
    'notifications',
    'coursematerials',
    'institutionsettings',
    'enrollments',
    'auditlogs',
    'refreshtokens',
  ];
  const indexes: Record<string, string[]> = {};
  for (const name of names) {
    const listed = await db.collection(name).indexes();
    indexes[name] = listed.map((index) => index.name ?? JSON.stringify(index.key));
  }
  const counts: Record<string, number | null> = {};
  for (const name of wanted) {
    counts[name] = names.includes(name) ? await db.collection(name).countDocuments() : null;
  }
  const oneTime = names.includes('subscriptions')
    ? await db.collection('subscriptions').countDocuments({ billingType: 'one_time', status: 'active' })
    : null;
  const coursePricing = names.includes('courses')
    ? await db
        .collection('courses')
        .find({}, { projection: { title: 1, pricingModel: 1, monthlyPriceKes: 1, status: 1, _id: 0 } })
        .toArray()
    : [];
  const paymentStates = names.includes('payments')
    ? await db.collection('payments').aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray()
    : [];
  const roles = names.includes('users')
    ? await db.collection('users').aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]).toArray()
    : [];
  console.log(
    JSON.stringify(
      {
        connected: true,
        database: db.databaseName,
        collectionsPresent: wanted.filter((name) => names.includes(name)),
        collectionsMissing: wanted.filter((name) => !names.includes(name)),
        counts,
        activeOneTimeSubscriptions: oneTime,
        roles,
        coursePricing,
        paymentStates,
        collectionsAll: names,
        indexes,
      },
      null,
      2,
    ),
  );
  await mongoose.disconnect();
}

void main().catch(async (error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown connection error';
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : undefined;
  console.log(JSON.stringify({ connected: false, message, code }, null, 2));
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});