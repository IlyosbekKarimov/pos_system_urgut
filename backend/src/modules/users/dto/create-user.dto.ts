import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

/**
 * Create a staff member.
 * - ADMIN: restaurantId is forced to the caller's tenant (body value ignored).
 * - SUPERADMIN: must pass restaurantId (which restaurant the user belongs to).
 */
export class CreateUserDto {
  @ApiProperty({ example: 'Alisher Karimov' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'cashier01' })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({ example: 'StrongPass123' })
  @IsString()
  @MinLength(4)
  password: string;

  @ApiProperty({ enum: UserRole, example: UserRole.CASHIER })
  @IsEnum(UserRole)
  role: UserRole;

  @ApiProperty({ required: false, description: 'SUPERADMIN uchun majburiy' })
  @IsOptional()
  @IsUUID()
  restaurantId?: string;
}
