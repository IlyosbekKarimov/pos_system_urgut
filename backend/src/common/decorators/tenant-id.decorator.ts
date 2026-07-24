import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../interfaces/jwt-payload.interface';

/**
 * Returns the caller's tenant (restaurantId) as a guaranteed non-null string.
 *
 * Used on tenant-scoped endpoints (tables/menu/orders). A platform SUPERADMIN
 * has no tenant, so calling such an endpoint without one is a 403 — superadmins
 * operate on the platform (/restaurants, /users) instead.
 */
export const TenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const restaurantId = request.user?.restaurantId;
    if (!restaurantId) {
      throw new ForbiddenException(
        'Bu amal restoranga bogʻliq — platforma administratori uchun emas',
      );
    }
    return restaurantId;
  },
);
