import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrderStatus, UserRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/tenant-id.decorator';
import { AuthenticatedUser } from '../../common/interfaces/jwt-payload.interface';
import { AddItemsDto } from './dto/add-items.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { PayOrderDto } from './dto/pay-order.dto';
import {
  UpdateItemStatusDto,
  UpdateOrderStatusDto,
} from './dto/update-status.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Roles(UserRole.WAITER, UserRole.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Yangi buyurtma ochish' })
  create(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(actor, dto);
  }

  @Get()
  findAll(
    @TenantId() restaurantId: string,
    @Query('status') status?: OrderStatus,
  ) {
    return this.ordersService.findAll(restaurantId, status);
  }

  @Roles(UserRole.KITCHEN, UserRole.WAITER, UserRole.ADMIN)
  @Get('kitchen')
  @ApiOperation({ summary: 'KDS — faol oshxona tiketlari' })
  kitchen(@TenantId() restaurantId: string) {
    return this.ordersService.kitchenActive(restaurantId);
  }

  @Roles(UserRole.KITCHEN, UserRole.WAITER, UserRole.ADMIN)
  @Patch(':id/status')
  @ApiOperation({ summary: 'Oshxona holati (PREPARING/READY/SERVED)' })
  setStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.setOrderStatus(actor, id, dto.status);
  }

  @Roles(UserRole.KITCHEN, UserRole.WAITER, UserRole.ADMIN)
  @Patch(':id/items/:itemId/status')
  @ApiOperation({ summary: 'Bitta taom holati (KDS)' })
  setItemStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() dto: UpdateItemStatusDto,
  ) {
    return this.ordersService.setItemStatus(actor, id, itemId, dto.status);
  }

  @Get(':id')
  findOne(
    @TenantId() restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ordersService.findOne(restaurantId, id);
  }

  @Roles(UserRole.WAITER, UserRole.ADMIN)
  @Patch(':id/items')
  @ApiOperation({ summary: 'Dopis — buyurtmaga taom qoʻshish' })
  addItems(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddItemsDto,
  ) {
    return this.ordersService.addItems(actor, id, dto);
  }

  @Roles(UserRole.CASHIER, UserRole.ADMIN)
  @Patch(':id/pay')
  @ApiOperation({ summary: 'Buyurtmani yopish/toʻlash → stol avtomatik FREE' })
  pay(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PayOrderDto,
  ) {
    return this.ordersService.pay(actor, id, dto);
  }

  @Roles(UserRole.CASHIER, UserRole.ADMIN)
  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Buyurtmani bekor qilish (sabab bilan)' })
  cancel(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.ordersService.cancel(actor, id, reason ?? 'sabab korsatilmadi');
  }
}
