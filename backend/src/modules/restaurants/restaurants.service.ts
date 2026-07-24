import { Injectable, NotFoundException } from '@nestjs/common';
import { SubscriptionType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';

/**
 * Platform-level (SUPERADMIN) management of tenants.
 */
@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateRestaurantDto) {
    const type = dto.subscriptionType ?? SubscriptionType.MONTHLY;
    return this.prisma.restaurant.create({
      data: {
        name: dto.name,
        subdomain: dto.subdomain,
        subscriptionType: type,
        expiresAt: this.resolveExpiry(type, dto.expiresAt, true),
        isActive: dto.isActive ?? true,
        servicePercent: dto.servicePercent ?? 10,
        currency: dto.currency ?? 'soʻm',
      },
    });
  }

  /** Explicit activate/deactivate (SUPERADMIN). */
  async setActive(id: string, isActive: boolean) {
    await this.findOne(id);
    return this.prisma.restaurant.update({ where: { id }, data: { isActive } });
  }

  /**
   * LIFETIME → null (no expiry). MONTHLY/YEARLY → provided date, or a sensible
   * default window on create so a tenant is never left without an expiry.
   */
  private resolveExpiry(
    type: SubscriptionType | undefined,
    expiresAt: string | undefined,
    onCreate = false,
  ): Date | null | undefined {
    if (type === SubscriptionType.LIFETIME) return null;
    if (expiresAt) return new Date(expiresAt);
    if (onCreate) {
      const d = new Date();
      d.setDate(d.getDate() + (type === SubscriptionType.YEARLY ? 365 : 30));
      return d;
    }
    return undefined; // leave unchanged on update
  }

  /** The caller's own restaurant (any staff role). */
  getCurrent(restaurantId: string) {
    return this.findOne(restaurantId);
  }

  /** Admin updates own restaurant settings (service %, name, currency). */
  async updateSettings(restaurantId: string, dto: UpdateRestaurantDto) {
    await this.findOne(restaurantId);
    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        name: dto.name,
        servicePercent: dto.servicePercent,
        currency: dto.currency,
      },
    });
  }

  findAll() {
    return this.prisma.restaurant.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
    });
    if (!restaurant) throw new NotFoundException('Restoran topilmadi');
    return restaurant;
  }

  async update(id: string, dto: UpdateRestaurantDto) {
    await this.findOne(id);
    return this.prisma.restaurant.update({
      where: { id },
      data: {
        name: dto.name,
        subdomain: dto.subdomain,
        isActive: dto.isActive,
        subscriptionType: dto.subscriptionType,
        servicePercent: dto.servicePercent,
        currency: dto.currency,
        expiresAt: this.resolveExpiry(dto.subscriptionType, dto.expiresAt),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    // Soft-deactivate instead of hard delete (data retention).
    return this.prisma.restaurant.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
