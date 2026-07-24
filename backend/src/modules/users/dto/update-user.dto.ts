import { ApiProperty, PartialType } from '@nestjs/swagger';
import { OmitType } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { CreateUserDto } from './create-user.dto';

/** Update name/role; password optional; username & tenant are immutable here. */
export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['password', 'username', 'restaurantId'] as const),
) {
  @ApiProperty({ required: false, example: 'NewStrongPass123' })
  @IsOptional()
  @IsString()
  @MinLength(4)
  password?: string;
}
