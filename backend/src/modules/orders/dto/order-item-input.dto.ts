import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class OrderItemInputDto {
  @ApiProperty()
  @IsUUID()
  menuItemId: string;

  @ApiProperty({ example: 1.5, description: 'porsiya soni (kasrli boʻlishi mumkin)' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  quantity: number;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  isHalf?: boolean;

  @ApiProperty({ required: false, example: 'achchiq qilmang' })
  @IsOptional()
  @IsString()
  note?: string;
}
