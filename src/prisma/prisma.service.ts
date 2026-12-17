import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * One PrismaClient for the whole app (each client has its own connection pool).
 * Set PRISMA_LOG_QUERIES=true to print every SQL statement, which is how the
 * N+1 problem in the orders list was found.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger('Prisma');

  constructor() {
    const logQueries = process.env.PRISMA_LOG_QUERIES === 'true';
    super({
      adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL,
        // pool size: Prisma 7 takes this from the pg driver, not from ?connection_limit=
        max: Number(process.env.DB_POOL_MAX ?? 10),
      }),
      log: logQueries ? [{ emit: 'event', level: 'query' }] : [],
    });

    if (logQueries) {
      (this as unknown as PrismaClient<'query'>).$on('query', (e) => {
        this.logger.debug(`${e.query} ${e.params} +${e.duration}ms`);
      });
    }
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
