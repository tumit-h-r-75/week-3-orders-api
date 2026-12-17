// Shows the N+1 problem on the orders list and the fix, by counting the SQL
// queries Prisma sends.   npx tsx scripts/n-plus-one.ts
import { createCountingPrisma } from './lib/prisma.js';

const { prisma, counter } = createCountingPrisma();
const PAGE = 50;

async function measure(label: string, fn: () => Promise<unknown>) {
  counter.queries = 0;
  const t = performance.now();
  await fn();
  const ms = (performance.now() - t).toFixed(1);
  console.log(
    `${label.padEnd(44)} ${String(counter.queries).padStart(3)} queries  ${ms} ms`,
  );
}

async function main() {
  await prisma.$queryRaw`SELECT 1`; // warm up the connection

  // Before: load a page of orders, then ask for each order's customer one by one
  await measure(`naive: ${PAGE} orders + customer per order`, async () => {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: PAGE,
    });
    for (const o of orders) {
      await prisma.user.findUnique({
        where: { id: o.customerId },
        select: { name: true },
      });
    }
  });

  // After: let Prisma load the customers for the whole page together
  await measure('fixed: include customer', async () => {
    await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: PAGE,
      include: { customer: { select: { id: true, name: true } } },
    });
  });

  // What GET /v1/orders actually runs (select + _count of items)
  await measure('API list query (select + _count)', async () => {
    await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: PAGE,
      select: {
        id: true,
        status: true,
        totalCents: true,
        createdAt: true,
        customer: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
    });
  });

  console.log('\nSQL for the fixed version:');
  const { prisma: printing } = createCountingPrisma(true);
  await printing.order.findMany({
    orderBy: { createdAt: 'desc' },
    take: PAGE,
    include: { customer: { select: { id: true, name: true } } },
  });
  await printing.$disconnect();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
