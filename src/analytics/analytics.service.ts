import { Injectable } from '@nestjs/common';
import { OrderStatus } from 'generated/prisma/enums';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardAnalytics(range: '7d' | '30d' | '12m' = '7d') {
    const now = new Date();
    const startDate = new Date();

    if (range === '7d') {
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
    } else if (range === '30d') {
      startDate.setDate(now.getDate() - 29);
      startDate.setHours(0, 0, 0, 0);
    } else {
      startDate.setMonth(now.getMonth() - 11);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
    }

    const [
      revenueAgg,
      totalOrders,
      totalUsers,
      totalProducts,
      statusGroups,
      ordersInRange,
      topSellingRaw,
    ] = await Promise.all([
      // Tổng doanh thu không tính đơn hủy
      this.prisma.order.aggregate({
        where: { status: { not: OrderStatus.CANCELLED } },
        _sum: { totalAmount: true },
      }),

      //   tổng số đơn hàng
      this.prisma.order.count(),

      //   Tổng số user
      this.prisma.user.count({ where: { role: 'USER' } }),

      //   Tổng số sản phẩm
      this.prisma.product.count(),

      //   Đếm đơn hàng theo từng trạng thái
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { id: true },
      }),

      // 6. Đơn hàng trong khoảng thời gian để tính doanh thu theo ngày/tháng
      this.prisma.order.findMany({
        where: {
          createdAt: { gte: startDate },
          status: { not: OrderStatus.CANCELLED },
        },
        select: {
          createdAt: true,
          totalAmount: true,
        },
        orderBy: { createdAt: 'asc' },
      }),

      // 7. Top 5 sản phẩm bán chạy
      this.prisma.orderItem.groupBy({
        by: ['productId'],
        where: {
          order: { status: { not: OrderStatus.CANCELLED } },
        },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
    ]);

    // Gom doanh thu theo mốc thời gian (đầy đủ cả các ngày/tháng có doanh thu = 0)
    const revenueMap = new Map<string, number>();

    if (range === '12m') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
        revenueMap.set(key, 0);
      }
      for (const order of ordersInRange) {
        const d = new Date(order.createdAt);
        const key = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
        revenueMap.set(
          key,
          (revenueMap.get(key) ?? 0) + Number(order.totalAmount),
        );
      }
    } else {
      const days = range === '7d' ? 7 : 30;
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const key = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
        revenueMap.set(key, 0);
      }
      for (const order of ordersInRange) {
        const d = new Date(order.createdAt);
        const key = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

        revenueMap.set(
          key,
          (revenueMap.get(key) ?? 0) + Number(order.totalAmount),
        );
      }
    }

    const revenueSeries = Array.from(revenueMap.entries()).map(
      ([label, revenue]) => ({ label, revenue }),
    );

    // Gắn tên sản phẩm vào Top 5 bán chạy
    const productIds = topSellingRaw.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true },
    });
    const productNameMap = new Map(products.map((p) => [p.id, p.name]));

    const topProducts = topSellingRaw.map((item) => ({
      productId: item.productId,
      name: productNameMap.get(item.productId) ?? `SP #${item.productId}`,
      soldQuantity: item._sum.quantity ?? 0,
    }));

    return {
      summary: {
        totalRevenue: Number(revenueAgg._sum.totalAmount ?? 0),
        totalOrders,
        totalUsers,
        totalProducts,
      },
      revenueSeries,
      orderStatusStats: statusGroups.map((g) => ({
        status: g.status,
        count: g._count.id,
      })),

      topProducts,
    };
  }
}
