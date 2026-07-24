import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateMenuItemDto {
  @ApiProperty({ example: 'Qoʻy goʻshtli shashlik' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 25000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @ApiProperty({ example: 'Shashliklar' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ required: false, example: 'https://…/shashlik.jpg' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  hasHalfPortion?: boolean;

  @ApiProperty({ required: false, example: 13000 })
  @ValidateIf((o) => o.hasHalfPortion === true)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  halfPortionPrice?: number;
}
