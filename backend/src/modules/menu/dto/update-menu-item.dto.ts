import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateMenuItemDto } from './create-menu-item.dto';

export class UpdateMenuItemDto extends PartialType(CreateMenuItemDto) {
  @ApiProperty({ required: false, description: 'stop-list: false = sotuvda yoʻq' })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
