// PrismaClient for the stand-alone scripts (seed, demos). The API uses
// PrismaService instead; this is the same setup without Nest.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';

export function createPrisma() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
}

/** Same as createPrisma, but counts (and optionally prints) every SQL query. */
export function createCountingPrisma(print = false) {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    log: [{ emit: 'event', level: 'query' }],
  });
  const counter = { queries: 0 };
  prisma.$on('query', (e) => {
    counter.queries++;
    if (print)
      console.log(`  [sql] ${e.query.replace(/\s+/g, ' ').slice(0, 140)}`);
  });
  return { prisma, counter };
}
