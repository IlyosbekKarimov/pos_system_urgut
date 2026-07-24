import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderItemStatus, OrderStatus, Prisma, TableStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { AuthenticatedUser } from '../../common/interfaces/jwt-payload.interface';
import { AddItemsDto } from './dto/add-items.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderItemInputDto } from './dto/order-item-input.dto';
import { PayOrderDto } from './dto/pay-order.dto';

const Decimal = Prisma.Decimal;
type DecimalT = Prisma.Decimal;

/** Server-resolved order line, ready to persist (trusted pricing). */
interface ResolvedItem {
  menuItemId: string;
  quantity: DecimalT;
  isHalf: boolean;
  priceAtOrder: DecimalT;
  note: string | null;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventsGateway,
  ) {}

  /**
   * Open a new order on a table.
   * Runs in one transaction: create order + items, recompute totals,
   * mark the table OCCUPIED and link it as the table's current order.
   */
  async create(actor: AuthenticatedUser, dto: CreateOrderDto) {
    const restaurantId = this.tenant(actor);

    const order = await this.prisma.$transaction(async (tx) => {
      const [table, restaurant] = await Promise.all([
        tx.table.findFirst({ where: { id: dto.tableId, restaurantId } }),
        tx.restaurant.findUnique({ where: { id: restaurantId } }),
      ]);
      if (!table) throw new NotFoundException('Stol topilmadi');
      if (table.currentOrderId) {
        throw new BadRequestException(
          'Bu stolda allaqachon faol buyurtma bor',
        );
      }

      // Default service charge comes from the restaurant's settings.
      const servicePercent =
        dto.servicePercent ?? restaurant?.servicePercent ?? 10;

      const itemsData = await this.buildItemsData(tx, restaurantId, dto.items);
      const totals = this.computeTotals(itemsData, 0, servicePercent);

      const created = await tx.order.create({
        data: {
          restaurantId,
          tableId: dto.tableId,
          waiterId: actor.id,
          status: OrderStatus.PENDING,
          servicePercent,
          totalAmount: totals.total,
          finalAmount: totals.final,
          items: {
            create: itemsData.map((i) => ({
              quantity: i.quantity,
              isHalf: i.isHalf,
              priceAtOrder: i.priceAtOrder,
              note: i.note,
              menuItem: { connect: { id: i.menuItemId } },
            })),
          },
        },
        include: { items: true },
      });

      await tx.table.update({
        where: { id: table.id },
        data: { status: TableStatus.OCCUPIED, currentOrderId: created.id },
      });

      await this.writeAudit(tx, actor, 'OPEN_ORDER', {
        description: `${table.tableNumber}-stolda yangi buyurtma ochildi`,
      });

      return created;
    });

    this.notify(restaurantId);
    return order;
  }

  /** "Dopis" — append items to an open order, then recompute totals. */
  async addItems(actor: AuthenticatedUser, orderId: string, dto: AddItemsDto) {
    const restaurantId = this.tenant(actor);

    const result = await this.prisma.$transaction(async (tx) => {
      const order = await this.getOpenOrder(tx, restaurantId, orderId);
      const newItems = await this.buildItemsData(tx, restaurantId, dto.items);

      await tx.orderItem.createMany({
        data: newItems.map((i) => ({ ...i, orderId })),
      });

      return this.recompute(tx, actor, orderId, order.discountPercent);
    });

    this.notify(restaurantId);
    return result;
  }

  /**
   * Close & pay an order.
   * TRIGGER LOGIC: when an order becomes PAID, its table is automatically
   * released back to FREE and unlinked (currentOrderId = null) — atomically.
   */
  async pay(actor: AuthenticatedUser, orderId: string, dto: PayOrderDto) {
    const restaurantId = this.tenant(actor);

    const paidOrder = await this.prisma.$transaction(async (tx) => {
      const order = await this.getOpenOrder(tx, restaurantId, orderId);

      const totals = this.computeTotals(
        order.items.map((i) => ({
          priceAtOrder: i.priceAtOrder,
          quantity: i.quantity,
        })),
        dto.discountPercent ?? order.discountPercent,
        order.servicePercent,
      );

      const paid = await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.PAID,
          paymentType: dto.paymentType,
          discountPercent: dto.discountPercent ?? order.discountPercent,
          totalAmount: totals.total,
          finalAmount: totals.final,
          paidAt: new Date(),
        },
        include: { items: true },
      });

      // ↓↓↓ The automatic "order PAID → table FREE" release.
      await tx.table.update({
        where: { id: order.tableId },
        data: { status: TableStatus.FREE, currentOrderId: null },
      });

      await this.writeAudit(tx, actor, 'CLOSE_ORDER', {
        description: `Buyurtma toʻlandi (${dto.paymentType}), yakuniy summa: ${paid.finalAmount}`,
      });

      return paid;
    });

    this.notify(restaurantId);
    return paidOrder;
  }

  async cancel(actor: AuthenticatedUser, orderId: string, reason: string) {
    const restaurantId = this.tenant(actor);
    const cancelled = await this.prisma.$transaction(async (tx) => {
      const order = await this.getOpenOrder(tx, restaurantId, orderId);
      const result = await tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CANCELLED },
      });
      await tx.table.update({
        where: { id: order.tableId },
        data: { status: TableStatus.FREE, currentOrderId: null },
      });
      await this.writeAudit(tx, actor, 'CANCEL_ORDER', {
        description: `Buyurtma bekor qilindi. Sabab: ${reason}`,
      });
      return result;
    });

    this.notify(restaurantId);
    return cancelled;
  }

  /** Push realtime order + table updates to the tenant's connected clients. */
  private notify(restaurantId: string) {
    this.events.emitOrdersChanged(restaurantId);
    this.events.emitTablesChanged(restaurantId);
  }

  /** Active kitchen tickets (FIFO — oldest first). */
  kitchenActive(restaurantId: string) {
    return this.prisma.order.findMany({
      where: {
        restaurantId,
        status: {
          in: [OrderStatus.PENDING, OrderStatus.PREPARING, OrderStatus.READY],
        },
      },
      include: {
        items: { include: { menuItem: { select: { name: true } } } },
        table: { select: { tableNumber: true } },
        waiter: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Kitchen/waiter move an order through PREPARING → READY → SERVED. */
  async setOrderStatus(
    actor: AuthenticatedUser,
    orderId: string,
    status: OrderStatus,
  ) {
    const restaurantId = this.tenant(actor);
    const allowed: OrderStatus[] = [
      OrderStatus.PREPARING,
      OrderStatus.READY,
      OrderStatus.SERVED,
    ];
    if (!allowed.includes(status)) {
      throw new BadRequestException('Bu yerdan faqat oshxona holatlari oʻzgaradi');
    }
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurantId },
    });
    if (!order) throw new NotFoundException('Buyurtma topilmadi');
    if (
      order.status === OrderStatus.PAID ||
      order.status === OrderStatus.CANCELLED
    ) {
      throw new BadRequestException('Buyurtma yopilgan');
    }
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status },
    });
    this.events.emitOrdersChanged(restaurantId);
    return updated;
  }

  /** Update a single dish's cooking status (per-item KDS). */
  async setItemStatus(
    actor: AuthenticatedUser,
    orderId: string,
    itemId: string,
    status: OrderItemStatus,
  ) {
    const restaurantId = this.tenant(actor);
    const item = await this.prisma.orderItem.findFirst({
      where: { id: itemId, orderId, order: { restaurantId } },
    });
    if (!item) throw new NotFoundException('Taom topilmadi');
    const updated = await this.prisma.orderItem.update({
      where: { id: itemId },
      data: { itemStatus: status },
    });
    this.events.emitOrdersChanged(restaurantId);
    return updated;
  }

  findAll(restaurantId: string, status?: OrderStatus) {
    const where: Prisma.OrderWhereInput = { restaurantId };
    if (status) where.status = status;
    return this.prisma.order.findMany({
      where,
      include: {
        // Include dish names so the cashier sees what was ordered in the list.
        items: { include: { menuItem: { select: { name: true } } } },
        table: true,
        waiter: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(restaurantId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, restaurantId },
      include: { items: { include: { menuItem: true } }, table: true, waiter: true },
    });
    if (!order) throw new NotFoundException('Buyurtma topilmadi');
    return order;
  }

  // ── helpers ───────────────────────────────────────────────

  /** Guarantee the caller has a tenant (orders are restaurant-scoped). */
  private tenant(actor: AuthenticatedUser): string {
    if (!actor.restaurantId) {
      throw new ForbiddenException(
        'Buyurtma amali restoranga bogʻliq — platforma admini uchun emas',
      );
    }
    return actor.restaurantId;
  }

  private async getOpenOrder(
    tx: Prisma.TransactionClient,
    restaurantId: string,
    orderId: string,
  ) {
    const order = await tx.order.findFirst({
      where: { id: orderId, restaurantId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Buyurtma topilmadi');
    if (order.status === OrderStatus.PAID || order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Buyurtma allaqachon yopilgan');
    }
    return order;
  }

  /** Resolve each line's unit price from the menu (server-trusted pricing). */
  private async buildItemsData(
    tx: Prisma.TransactionClient,
    restaurantId: string,
    items: OrderItemInputDto[],
  ): Promise<ResolvedItem[]> {
    const menuItems = await tx.menuItem.findMany({
      where: { id: { in: items.map((i) => i.menuItemId) }, restaurantId },
    });
    const byId = new Map(menuItems.map((m) => [m.id, m]));

    return items.map((input) => {
      const menuItem = byId.get(input.menuItemId);
      if (!menuItem) {
        throw new BadRequestException(`Taom topilmadi: ${input.menuItemId}`);
      }
      if (!menuItem.isAvailable) {
        throw new BadRequestException(`"${menuItem.name}" stop-listda`);
      }
      const isHalf = input.isHalf ?? false;
      if (isHalf && !menuItem.hasHalfPortion) {
        throw new BadRequestException(`"${menuItem.name}" yarim porsiya emas`);
      }
      const unitPrice =
        isHalf && menuItem.halfPortionPrice
          ? menuItem.halfPortionPrice
          : menuItem.price;

      return {
        menuItemId: menuItem.id,
        quantity: new Decimal(input.quantity),
        isHalf,
        priceAtOrder: unitPrice,
        note: input.note ?? null,
      };
    });
  }

  private computeTotals(
    items: { priceAtOrder: DecimalT; quantity: DecimalT }[],
    discountPercent: number,
    servicePercent: number,
  ): { total: DecimalT; final: DecimalT } {
    const total = items.reduce(
      (sum, i) => sum.add(i.priceAtOrder.mul(i.quantity)),
      new Decimal(0),
    );
    // final = total * (1 - discount%) * (1 + service%)
    const afterDiscount = total.mul(new Decimal(100 - discountPercent).div(100));
    const final = afterDiscount.mul(new Decimal(100 + servicePercent).div(100));
    return { total, final: final.toDecimalPlaces(2) };
  }

  /** Reload items and persist fresh totals. */
  private async recompute(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedUser,
    orderId: string,
    discountPercent: number,
  ) {
    const fresh = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true },
    });
    const totals = this.computeTotals(
      fresh.items,
      discountPercent,
      fresh.servicePercent,
    );
    return tx.order.update({
      where: { id: orderId },
      data: { totalAmount: totals.total, finalAmount: totals.final },
      include: { items: true },
    });
  }

  private writeAudit(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedUser,
    actionType: string,
    { description }: { description: string },
  ) {
    return tx.auditLog.create({
      data: {
        restaurantId: this.tenant(actor),
        userId: actor.id,
        actionType,
        description,
      },
    });
  }
}
