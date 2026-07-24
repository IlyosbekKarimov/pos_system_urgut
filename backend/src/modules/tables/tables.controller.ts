import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/tenant-id.decorator';
import { CreateTableDto } from './dto/create-table.dto';
import { UpdateTableStatusDto } from './dto/update-table-status.dto';
import { TablesService } from './tables.service';

@ApiTags('tables')
@ApiBearerAuth()
@Controller('tables')
export class TablesController {
  constructor(private readonly tablesService: TablesService) {}

  @Roles(UserRole.ADMIN)
  @Post()
  create(
    @TenantId() restaurantId: string,
    @Body() dto: CreateTableDto,
  ) {
    return this.tablesService.create(restaurantId, dto);
  }

  // Any authenticated staff can view the floor plan.
  @Get()
  findAll(
    @TenantId() restaurantId: string,
    @Query('hall') hall?: string,
  ) {
    return this.tablesService.findAll(restaurantId, hall);
  }

  @Get(':id')
  findOne(
    @TenantId() restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tablesService.findOne(restaurantId, id);
  }

  @Roles(UserRole.ADMIN, UserRole.CASHIER, UserRole.WAITER)
  @Patch(':id/status')
  updateStatus(
    @TenantId() restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTableStatusDto,
  ) {
    return this.tablesService.updateStatus(restaurantId, id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(
    @TenantId() restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tablesService.remove(restaurantId, id);
  }
}
