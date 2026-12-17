import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  MonthlyRevenueRowDto,
  TopCustomerRowDto,
} from './dto/report-response.dto.js';

/**
 * Reports are easier in plain SQL than in Prisma's query API, so they use
 * $queryRaw. The tagged template sends ${values} as query parameters ($1, $2),
 * never glued into the SQL string, so there is no SQL injection here.
 * ($queryRawUnsafe with string concatenation would be the dangerous version.)
 */
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async monthlyRevenue(year: number): Promise<MonthlyRevenueRowDto[]> {
    const from = new Date(Date.UTC(year, 0, 1));
    const to = new Date(Date.UTC(year + 1, 0, 1));
    const rows = await this.prisma.$queryRaw<
      { month: string; orders: number; revenue_cents: bigint }[]
    >`
      SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') AS month,
             COUNT(*)::int                                       AS orders,
             SUM(total_cents)::bigint                            AS revenue_cents
      FROM orders
      WHERE status <> 'CANCELLED'
        AND created_at >= ${from} AND created_at < ${to}
      GROUP BY 1
      ORDER BY 1`;
    // SUM() comes back as bigint, which JSON can't serialize
    return rows.map((r) => ({
      month: r.month,
      orders: r.orders,
      revenueCents: Number(r.revenue_cents),
    }));
  }

  async topCustomers(limit: number): Promise<TopCustomerRowDto[]> {
    const rows = await this.prisma.$queryRaw<
      {
        customer_id: number;
        name: string;
        orders: number;
        spent_cents: bigint;
      }[]
    >`
      SELECT u.id                       AS customer_id,
             u.name,
             COUNT(o.id)::int           AS orders,
             SUM(o.total_cents)::bigint AS spent_cents
      FROM users u
      JOIN orders o ON o.customer_id = u.id
      WHERE o.status <> 'CANCELLED'
      GROUP BY u.id, u.name
      ORDER BY spent_cents DESC
      LIMIT ${limit}`;
    return rows.map((r) => ({
      customerId: r.customer_id,
      name: r.name,
      orders: r.orders,
      spentCents: Number(r.spent_cents),
    }));
  }
}
