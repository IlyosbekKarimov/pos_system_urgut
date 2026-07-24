import { ApiProperty } from '@nestjs/swagger';
import { OrderItemStatus, OrderStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus, example: OrderStatus.READY })
  @IsEnum(OrderStatus)
  status: OrderStatus;
}

export class UpdateItemStatusDto {
  @ApiProperty({ enum: OrderItemStatus, example: OrderItemStatus.READY })
  @IsEnum(OrderItemStatus)
  status: OrderItemStatus;
}
