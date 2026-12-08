import '../src/config/mongooseReadOnly';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import os from 'node:os';
import path from 'node:path';
import { MONGOOSE_READ_ONLY_CONNECT_OPTIONS } from '../src/config/mongooseReadOnly';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { Course } from '../src/models/Course';
import { Lesson } from '../src/models/Lesson';
import { reportOfficialCatalogueGaps } from '../src/services/courses/catalogueReport';
import { runOfficialCatalogue, WRITE_COMMANDS } from '../src/scripts/officialCatalogue';

function spyOwnFunction(target: object, method: string) {
  const value = (target as Record<string, unknown>)[method];
  if (typeof value !== 'function') return null;
  return vi.spyOn(target as Record<string, (...args: unknown[]) => unknown>, method);
}

describe('Official catalogue report is read-only', () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongoose.set('autoIndex', false);
    mongoose.set('autoCreate', false);
    mongo = await MongoMemoryServer.create({
      instance: { launchTimeout: 120000 },
      binary: {
        downloadDir: path.join(os.homedir(), '.cache', 'mongodb-binaries'),
      },
    });
    await connectDatabase(mongo.getUri(), {
      ...MONGOOSE_READ_ONLY_CONNECT_OPTIONS,
      monitorCommands: true,
    });
  }, 180000);

  beforeEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      await collections[key].deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongo) await mongo.stop();
  });

  it('report mode never calls insertMany, create, update, delete, bulkWrite, or index creation', async () => {
    await Course.collection.insertOne({
      title: 'SQL',
      slug: 'sql',
      description: 'SQL',
      contentOverview: 'SQL',
      duration: 'Monthly',
      level: 'Beginner',
      learningOutcomes: [],
      topics: [],
      pricingModel: 'monthly',
      monthlyPriceKes: 0,
      oneTimePriceKes: 0,
      isOfficialCatalogue: true,
      currency: 'KES',
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const commands: string[] = [];
    const client = mongoose.connection.getClient();
    const onCommand = (event: { commandName: string }) => {
      commands.push(event.commandName);
    };
    client.on('commandStarted', onCommand);

    const spies = [
      'insertMany',
      'create',
      'updateOne',
      'updateMany',
      'deleteOne',
      'deleteMany',
      'bulkWrite',
      'createIndexes',
      'syncIndexes',
      'ensureIndexes',
    ].flatMap((method) => [spyOwnFunction(Course, method), spyOwnFunction(Lesson, method)]);

    const collectionSpies = [
      'insertMany',
      'insertOne',
      'updateOne',
      'updateMany',
      'deleteOne',
      'deleteMany',
      'bulkWrite',
      'createIndex',
      'createIndexes',
    ].flatMap((method) => [
      spyOwnFunction(Course.collection, method),
      spyOwnFunction(Lesson.collection, method),
    ]);

    try {
      const report = await reportOfficialCatalogueGaps();
      expect(report.foundCount).toBe(1);
      expect(report.missing.map((row) => row.title)).toEqual([
        'Advanced Excel',
        'KoboToolbox',
        'SPSS',
        'Tableau',
        'Power BI',
      ]);

      const cli = await runOfficialCatalogue({
        apply: false,
        approved: true,
        mongodbUri: mongo.getUri(),
        manageConnection: false,
      });
      expect(cli.mode).toBe('report');
      expect(cli.applied).toBe(false);
      expect(cli.inserted).toEqual([]);
      expect(cli.missing).toHaveLength(5);

      for (const spy of [...spies, ...collectionSpies]) {
        if (spy) expect(spy).not.toHaveBeenCalled();
      }
      expect(commands.filter((name) => WRITE_COMMANDS.has(name))).toEqual([]);
    } finally {
      client.off('commandStarted', onCommand);
      vi.restoreAllMocks();
    }
  });

  it('does not invoke syncOfficialCatalogue in report mode', async () => {
    const seed = await import('../src/services/courses/catalogueSeed');
    const spy = vi.spyOn(seed, 'syncOfficialCatalogue');
    await runOfficialCatalogue({
      apply: false,
      approved: true,
      mongodbUri: mongo.getUri(),
      manageConnection: false,
    });
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
