import { Injectable } from '@nestjs/common';
import { OrderStatus, Prisma, TableStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export interface DayRevenue {
  date: string;
  revenue: number;
  orders: number;
}
export interface PaymentSlice {
  type: string;
  count: number;
  sum: number;
}
export interface HourRevenue {
  hour: number;
  revenue: number;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Admin dashboard: KPIs + chart series for one restaurant. */
  async adminSummary(restaurantId: string) {
    const since = startOfToday();
    const rid = Prisma.sql`${restaurantId}::uuid`;

    const [
      revenue,
      paidCount,
      ordersToday,
      activeOrders,
      tables,
      topRaw,
      revenue7d,
      payments,
      hourly,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: { restaurantId, status: OrderStatus.PAID, paidAt: { gte: since } },
        _sum: { finalAmount: true },
      }),
      this.prisma.order.count({
        where: { restaurantId, status: OrderStatus.PAID, paidAt: { gte: since } },
      }),
      this.prisma.order.count({ where: { restaurantId, createdAt: { gte: since } } }),
      this.prisma.order.count({
        where: {
          restaurantId,
          status: {
            in: [
              OrderStatus.PENDING,
              OrderStatus.PREPARING,
              OrderStatus.READY,
              OrderStatus.SERVED,
            ],
          },
        },
      }),
      this.prisma.table.groupBy({
        by: ['status'],
        where: { restaurantId },
        _count: true,
      }),
      this.prisma.orderItem.groupBy({
        by: ['menuItemId'],
        where: { order: { restaurantId, createdAt: { gte: since } } },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 6,
      }),
      // ── chart series (raw SQL for date/hour bucketing) ──
      this.prisma.$queryRaw<DayRevenue[]>`
        SELECT to_char(g.d, 'YYYY-MM-DD') AS date,
               COALESCE(SUM(o.final_amount), 0)::float8 AS revenue,
               COUNT(o.id)::int AS orders
        FROM generate_series(current_date - interval '6 days', current_date, interval '1 day') AS g(d)
        LEFT JOIN orders o
          ON o.restaurant_id = ${rid}
         AND o.status = 'PAID'
         AND date_trunc('day', o.paid_at) = g.d
        GROUP BY g.d ORDER BY g.d`,
      this.prisma.$queryRaw<PaymentSlice[]>`
        SELECT payment_type::text AS type, COUNT(*)::int AS count,
               COALESCE(SUM(final_amount), 0)::float8 AS sum
        FROM orders
        WHERE restaurant_id = ${rid} AND status = 'PAID' AND paid_at >= ${since}
        GROUP BY payment_type`,
      this.prisma.$queryRaw<HourRevenue[]>`
        SELECT EXTRACT(HOUR FROM paid_at)::int AS hour,
               COALESCE(SUM(final_amount), 0)::float8 AS revenue
        FROM orders
        WHERE restaurant_id = ${rid} AND status = 'PAID' AND paid_at >= ${since}
        GROUP BY 1 ORDER BY 1`,
    ]);

    const names = await this.prisma.menuItem.findMany({
      where: { id: { in: topRaw.map((t) => t.menuItemId) } },
      select: { id: true, name: true },
    });
    const nameById = new Map(names.map((n) => [n.id, n.name]));
    const tableCount = (s: TableStatus) =>
      tables.find((t) => t.status === s)?._count ?? 0;

    return {
      todayRevenue: revenue._sum.finalAmount ?? 0,
      paidOrdersToday: paidCount,
      ordersToday,
      activeOrders,
      tables: {
        total: tables.reduce((a, t) => a + t._count, 0),
        free: tableCount(TableStatus.FREE),
        occupied: tableCount(TableStatus.OCCUPIED),
        billRequested: tableCount(TableStatus.BILL_REQUESTED),
      },
      topItems: topRaw.map((t) => ({
        name: nameById.get(t.menuItemId) ?? 'Nomaʼlum',
        quantity: Number(t._sum.quantity ?? 0),
      })),
      // charts
      revenue7d,
      paymentBreakdown: payments,
      hourlyToday: hourly,
    };
  }

  /** Platform dashboard for SUPERADMIN. */
  async platformSummary() {
    const since = startOfToday();
    const in30 = new Date();
    in30.setDate(in30.getDate() + 30);

    const [total, active, expiringSoon, users, ordersToday, revenue7d, topRestaurants] =
      await Promise.all([
        this.prisma.restaurant.count(),
        this.prisma.restaurant.count({ where: { isActive: true } }),
        this.prisma.restaurant.count({
          where: { isActive: true, expiresAt: { lte: in30 } },
        }),
        this.prisma.user.count({ where: { isDeleted: false } }),
        this.prisma.order.count({ where: { createdAt: { gte: since } } }),
        this.prisma.$queryRaw<DayRevenue[]>`
          SELECT to_char(g.d, 'YYYY-MM-DD') AS date,
                 COALESCE(SUM(o.final_amount), 0)::float8 AS revenue,
                 COUNT(o.id)::int AS orders
          FROM generate_series(current_date - interval '6 days', current_date, interval '1 day') AS g(d)
          LEFT JOIN orders o ON o.status = 'PAID' AND date_trunc('day', o.paid_at) = g.d
          GROUP BY g.d ORDER BY g.d`,
        this.prisma.$queryRaw<{ name: string; revenue: number }[]>`
          SELECT r.name, COALESCE(SUM(o.final_amount), 0)::float8 AS revenue
          FROM restaurants r
          LEFT JOIN orders o
            ON o.restaurant_id = r.id AND o.status = 'PAID' AND o.paid_at >= ${since}
          GROUP BY r.id, r.name ORDER BY revenue DESC LIMIT 5`,
      ]);

    const restaurants = await this.prisma.restaurant.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        subdomain: true,
        isActive: true,
        expiresAt: true,
        _count: { select: { users: true } },
      },
    });

    return {
      totalRestaurants: total,
      activeRestaurants: active,
      expiringSoon,
      totalUsers: users,
      ordersToday,
      revenue7d,
      topRestaurants,
      restaurants,
    };
  }
}
