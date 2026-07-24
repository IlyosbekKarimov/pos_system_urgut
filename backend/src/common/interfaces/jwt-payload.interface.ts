import { UserRole } from '@prisma/client';

/**
 * Decoded JWT payload. Carries tenant + role so every guarded request
 * already knows "who" and "which restaurant" without a DB round-trip.
 */
export interface JwtPayload {
  sub: string; // user id
  username: string;
  role: UserRole;
  restaurantId: string | null; // null for platform-level SUPERADMIN
  iat?: number;
  exp?: number;
}

/**
 * Shape attached to `request.user` after JwtStrategy validates a token.
 */
export interface AuthenticatedUser {
  id: string;
  username: string;
  role: UserRole;
  restaurantId: string | null; // null for platform-level SUPERADMIN
}
