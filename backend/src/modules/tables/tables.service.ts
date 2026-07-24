import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TableStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { CreateTableDto } from './dto/create-table.dto';
import { UpdateTableStatusDto } from './dto/update-table-status.dto';

/**
 * All queries are tenant-scoped by restaurantId — the cornerstone of
 * multi-tenant data isolation.
 */
@Injectable()
export class TablesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventsGateway,
  ) {}

  async create(restaurantId: string, dto: CreateTableDto) {
    const table = await this.prisma.table.create({
      data: {
        restaurantId,
        tableNumber: dto.tableNumber,
        hallName: dto.hallName ?? undefined,
      },
    });
    this.events.emitTablesChanged(restaurantId);
    return table;
  }

  findAll(restaurantId: string, hallName?: string) {
    const where: Prisma.TableWhereInput = { restaurantId };
    if (hallName) where.hallName = hallName;
    return this.prisma.table.findMany({
      where,
      orderBy: [{ hallName: 'asc' }, { tableNumber: 'asc' }],
    });
  }

  async findOne(restaurantId: string, id: string) {
    const table = await this.prisma.table.findFirst({
      where: { id, restaurantId },
    });
    if (!table) throw new NotFoundException('Stol topilmadi');
    return table;
  }

  async updateStatus(
    restaurantId: string,
    id: string,
    dto: UpdateTableStatusDto,
  ) {
    await this.findOne(restaurantId, id);
    const updated = await this.prisma.table.update({
      where: { id },
      data: { status: dto.status },
    });
    this.events.emitTablesChanged(restaurantId);
    return updated;
  }

  async remove(restaurantId: string, id: string) {
    const table = await this.findOne(restaurantId, id);
    if (table.status === TableStatus.OCCUPIED) {
      throw new NotFoundException('Band stolni oʻchirib boʻlmaydi');
    }
    return this.prisma.table.delete({ where: { id } });
  }
}
