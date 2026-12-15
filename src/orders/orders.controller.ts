/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  Controller,
  Req,
  Post,
  UseGuards,
  Body,
  Param,
  ParseIntPipe,
  Patch,
  Get,
  ForbiddenException,
} from '@nestjs/common';
import { OrderStatus } from 'generated/prisma/enums';
import { JwtAuthGuard } from 'src/auth/jwt.guard';
import { CreateOrderDto } from 'src/orders/dtos/createOrder.dto';
import { OrdersService } from 'src/orders/orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orderService: OrdersService) {}

  @UseGuards(JwtAuthGuard)
  @Post('checkout')
  async checkout(@Req() req, @Body() dto: CreateOrderDto) {
    const userId = req.user.id;
    return await this.orderService.checkout(userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getOrder(@Req() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không có quyền truy cập');
    }

    return await this.orderService.getOrder();
  }

  // Cập nhật trạng thái đơn hàng cho admin
  @UseGuards(JwtAuthGuard)
  @Patch(':id/status')
  async updateOrderStatus(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: OrderStatus,
  ) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không có quyền thực hiện');
    }
    return await this.orderService.updateOrderStatus(id, status);
  }

  @UseGuards(JwtAuthGuard)
  @Get('my-orders')
  async getMyOrder(@Req() req) {
    const userId = req.user.id;

    return await this.orderService.getMyOrders(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/cancel')
  async cancelOrder(@Req() req, @Param('id', ParseIntPipe) id: number) {
    return await this.orderService.cancelOrder(req.user.id, id);
  }
}
