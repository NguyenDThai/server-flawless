import {
  Controller,
  ForbiddenException,
  Get,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from 'src/auth/jwt.guard';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly AnalyticsService: AnalyticsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async getAnalytics(
    @Req() req,
    @Query('range') range: '7d' | '30d' | '12m' = '7d',
  ) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không có quyền truy cập');
    }

    const validRange = ['7d', '30d', '12m'].includes(range) ? range : '7d';
    return this.AnalyticsService.getDashboardAnalytics(validRange);
  }
}
