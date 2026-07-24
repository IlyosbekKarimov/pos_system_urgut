import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  create(restaurantId: string, dto: CreateMenuItemDto) {
    return this.prisma.menuItem.create({
      data: {
        restaurantId,
        name: dto.name,
        price: dto.price,
        category: dto.category,
        imageUrl: dto.imageUrl ?? null,
        hasHalfPortion: dto.hasHalfPortion ?? false,
        halfPortionPrice: dto.halfPortionPrice ?? null,
      },
    });
  }

  /**
   * @param onlyAvailable when true, hides stop-listed items (for waiter app).
   */
  findAll(restaurantId: string, category?: string, onlyAvailable = false) {
    const where: Prisma.MenuItemWhereInput = { restaurantId };
    if (category) where.category = category;
    if (onlyAvailable) where.isAvailable = true;
    return this.prisma.menuItem.findMany({
      where,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  async findOne(restaurantId: string, id: string) {
    const item = await this.prisma.menuItem.findFirst({
      where: { id, restaurantId },
    });
    if (!item) throw new NotFoundException('Taom topilmadi');
    return item;
  }

  async update(restaurantId: string, id: string, dto: UpdateMenuItemDto) {
    await this.findOne(restaurantId, id);
    return this.prisma.menuItem.update({ where: { id }, data: dto });
  }

  /** Stop-list toggle — oshxonada taom tugaganda. */
  async setAvailability(restaurantId: string, id: string, isAvailable: boolean) {
    await this.findOne(restaurantId, id);
    return this.prisma.menuItem.update({
      where: { id },
      data: { isAvailable },
    });
  }

  async remove(restaurantId: string, id: string) {
    await this.findOne(restaurantId, id);
    return this.prisma.menuItem.delete({ where: { id } });
  }
}
