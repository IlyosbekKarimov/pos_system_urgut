import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  AuthenticatedUser,
  JwtPayload,
} from '../../../common/interfaces/jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.secret'),
    });
  }

  /**
   * Runs on every authenticated request. We re-check the user so a
   * deactivated/deleted account (or expired tenant subscription) is
   * rejected even while the token is still technically valid.
   */
  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, isDeleted: false },
      include: { restaurant: true },
    });

    if (!user) {
      throw new UnauthorizedException('Foydalanuvchi topilmadi yoki oʻchirilgan');
    }

    // Platform SUPERADMIN has no tenant; skip the subscription check for them.
    if (user.restaurant) {
      if (!user.restaurant.isActive) {
        throw new UnauthorizedException('Restoran faol emas');
      }
      // LIFETIME subscriptions have no expiry (expiresAt is null).
      if (user.restaurant.expiresAt && user.restaurant.expiresAt < new Date()) {
        throw new UnauthorizedException('Restoran obunasi muddati tugagan');
      }
    }

    return {
      id: user.id,
      username: user.username,
      role: user.role,
      restaurantId: user.restaurantId,
    };
  }
}
