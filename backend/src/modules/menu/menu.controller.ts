import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseBoolPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/tenant-id.decorator';
import { imageMulterOptions } from '../../common/multer.config';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { MenuService } from './menu.service';

@ApiTags('menu')
@ApiBearerAuth()
@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Roles(UserRole.ADMIN)
  @Post()
  create(
    @TenantId() restaurantId: string,
    @Body() dto: CreateMenuItemDto,
  ) {
    return this.menuService.create(restaurantId, dto);
  }

  /** Upload a dish image; returns a URL to store in the menu item. */
  @Roles(UserRole.ADMIN)
  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', imageMulterOptions))
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Fayl yuklanmadi');
    return { url: `/uploads/${file.filename}` };
  }

  @Get()
  findAll(
    @TenantId() restaurantId: string,
    @Query('category') category?: string,
    @Query('available') available?: string,
  ) {
    return this.menuService.findAll(restaurantId, category, available === 'true');
  }

  @Get(':id')
  findOne(
    @TenantId() restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.menuService.findOne(restaurantId, id);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id')
  update(
    @TenantId() restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.menuService.update(restaurantId, id, dto);
  }

  // Stop-list: KITCHEN/ADMIN can flip availability on the fly.
  @Roles(UserRole.ADMIN, UserRole.KITCHEN, UserRole.CASHIER)
  @Patch(':id/availability/:isAvailable')
  setAvailability(
    @TenantId() restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('isAvailable', ParseBoolPipe) isAvailable: boolean,
  ) {
    return this.menuService.setAvailability(restaurantId, id, isAvailable);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(
    @TenantId() restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.menuService.remove(restaurantId, id);
  }
}
