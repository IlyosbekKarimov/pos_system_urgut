import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/tenant-id.decorator';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { RestaurantsService } from './restaurants.service';

@ApiTags('restaurants')
@ApiBearerAuth()
@Roles(UserRole.SUPERADMIN) // tenant management is platform-owner only
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  // ── Tenant self-service (must be declared before ':id') ──

  @Roles(UserRole.ADMIN, UserRole.CASHIER, UserRole.WAITER, UserRole.KITCHEN)
  @Get('current')
  getCurrent(@TenantId() restaurantId: string) {
    return this.restaurantsService.getCurrent(restaurantId);
  }

  @Roles(UserRole.ADMIN)
  @Patch('current')
  updateCurrent(
    @TenantId() restaurantId: string,
    @Body() dto: UpdateRestaurantDto,
  ) {
    return this.restaurantsService.updateSettings(restaurantId, dto);
  }

  // ── Platform owner (SUPERADMIN) ──

  @Post()
  create(@Body() dto: CreateRestaurantDto) {
    return this.restaurantsService.create(dto);
  }

  @Get()
  findAll() {
    return this.restaurantsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.restaurantsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRestaurantDto,
  ) {
    return this.restaurantsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.restaurantsService.remove(id);
  }
}
