import { ApiProperty } from '@nestjs/swagger';
import { SubscriptionType } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateRestaurantDto {
  @ApiProperty({ example: 'Urgut Lazzat' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'urgut-lazzat', description: 'subdomain (a-z, 0-9, -)' })
  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'subdomain faqat kichik harf, raqam va tire boʻlishi mumkin',
  })
  subdomain: string;

  @ApiProperty({
    required: false,
    enum: SubscriptionType,
    default: SubscriptionType.MONTHLY,
  })
  @IsOptional()
  @IsEnum(SubscriptionType)
  subscriptionType?: SubscriptionType;

  @ApiProperty({
    required: false,
    example: '2026-12-31T00:00:00.000Z',
    description: 'MONTHLY/YEARLY uchun majburiy; LIFETIME uchun eʼtiborsiz',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ required: false, default: 10, description: 'standart xizmat haqi %' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  servicePercent?: number;

  @ApiProperty({ required: false, default: 'soʻm' })
  @IsOptional()
  @IsString()
  currency?: string;
}
