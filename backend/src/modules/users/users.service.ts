import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, User, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../../common/interfaces/jwt-payload.interface';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

// Never leak the hash to clients.
const safeSelect = {
  id: true,
  name: true,
  username: true,
  role: true,
  restaurantId: true,
  isDeleted: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async create(actor: AuthenticatedUser, dto: CreateUserDto) {
    const restaurantId = this.resolveTenant(actor, dto.restaurantId);

    if (dto.role === UserRole.SUPERADMIN && actor.role !== UserRole.SUPERADMIN) {
      throw new ForbiddenException('SUPERADMIN yaratish mumkin emas');
    }

    const exists = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });
    if (exists) throw new ConflictException('Bunday username band');

    const passwordHash = await bcrypt.hash(
      dto.password,
      this.config.get<number>('security.bcryptSaltRounds') ?? 10,
    );

    return this.prisma.user.create({
      data: {
        name: dto.name,
        username: dto.username,
        passwordHash,
        role: dto.role,
        restaurantId,
      },
      select: safeSelect,
    });
  }

  /** ADMIN sees own staff; SUPERADMIN may scope by ?restaurantId. */
  findAll(actor: AuthenticatedUser, restaurantId?: string) {
    const where: Prisma.UserWhereInput = { isDeleted: false };
    if (actor.role === UserRole.SUPERADMIN) {
      if (restaurantId) where.restaurantId = restaurantId;
    } else {
      where.restaurantId = actor.restaurantId;
    }
    return this.prisma.user.findMany({
      where,
      select: safeSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(actor: AuthenticatedUser, id: string, dto: UpdateUserDto) {
    await this.assertManageable(actor, id);
    const data: Prisma.UserUpdateInput = { name: dto.name, role: dto.role };
    if (dto.password) {
      data.passwordHash = await bcrypt.hash(
        dto.password,
        this.config.get<number>('security.bcryptSaltRounds') ?? 10,
      );
    }
    return this.prisma.user.update({ where: { id }, data, select: safeSelect });
  }

  /** Soft delete — preserves history & audit trails. */
  async remove(actor: AuthenticatedUser, id: string) {
    if (actor.id === id) {
      throw new BadRequestException('Oʻzingizni oʻchira olmaysiz');
    }
    await this.assertManageable(actor, id);
    return this.prisma.user.update({
      where: { id },
      data: { isDeleted: true },
      select: safeSelect,
    });
  }

  // ── helpers ───────────────────────────────────────────────

  private resolveTenant(
    actor: AuthenticatedUser,
    bodyRestaurantId?: string,
  ): string | null {
    if (actor.role === UserRole.SUPERADMIN) {
      // SUPERADMIN may create another platform SUPERADMIN (no tenant) or
      // staff for a specific restaurant.
      return bodyRestaurantId ?? null;
    }
    if (!actor.restaurantId) {
      throw new ForbiddenException('Restoran aniqlanmadi');
    }
    return actor.restaurantId; // pinned to caller's tenant
  }

  /** Ensure the target user exists and is within the actor's scope. */
  private async assertManageable(actor: AuthenticatedUser, id: string) {
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target || target.isDeleted) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }
    if (
      actor.role !== UserRole.SUPERADMIN &&
      target.restaurantId !== actor.restaurantId
    ) {
      throw new ForbiddenException('Boshqa restoran xodimini boshqara olmaysiz');
    }
    return target as User;
  }
}
