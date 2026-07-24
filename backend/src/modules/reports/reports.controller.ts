import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/tenant-id.decorator';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Roles(UserRole.ADMIN)
  @Get('summary')
  summary(@TenantId() restaurantId: string) {
    return this.reportsService.adminSummary(restaurantId);
  }

  @Roles(UserRole.SUPERADMIN)
  @Get('platform')
  platform() {
    return this.reportsService.platformSummary();
  }
}
