import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    restaurantId: string,
    opts: { actionType?: string; limit?: number; offset?: number },
  ) {
    const where: Prisma.AuditLogWhereInput = { restaurantId };
    if (opts.actionType) where.actionType = opts.actionType;

    const take = Math.min(opts.limit ?? 50, 200);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        include: { user: { select: { name: true, role: true } } },
        orderBy: { createdAt: 'desc' },
        take,
        skip: opts.offset ?? 0,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { items, total };
  }

  /** Distinct action types present (for the filter dropdown). */
  async actionTypes(restaurantId: string) {
    const rows = await this.prisma.auditLog.findMany({
      where: { restaurantId },
      distinct: ['actionType'],
      select: { actionType: true },
    });
    return rows.map((r) => r.actionType);
  }
}
