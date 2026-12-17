import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import slugify from 'slugify';
import { CloudinaryService } from 'src/cloudinary/cloudinary.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateProduct } from 'src/product/dtos/create.product.dto';
import { UpdateProduct } from 'src/product/dtos/update.product.dto';

@Injectable()
export class ProductService {
  constructor(
    private prisma: PrismaService,
    private cloudinaryService: CloudinaryService,
  ) {}

  async create(body: CreateProduct, file: Express.Multer.File) {
    const uploadResult: any = await this.cloudinaryService.uploadImage(file);

    return this.prisma.product.create({
      data: {
        ...body,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        image: uploadResult,
        slug: slugify(body.name, { lower: true }),
      },
    });
  }

  allProduct() {
    return this.prisma.product.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: number) {
    const product = this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async update(
    id: number,
    body: Partial<UpdateProduct>,
    file?: Express.Multer.File,
  ) {
    let imageUrl: string | undefined;

    // Nếu có upload ảnh mới
    if (file) {
      const uploadResult: any = await this.cloudinaryService.uploadImage(file);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      imageUrl = uploadResult;
    }

    return this.prisma.product.update({
      where: { id },
      data: { ...body, ...(imageUrl && { image: imageUrl }) },
    });
  }

  // San pham noi bat
  featuredProduct() {
    return this.prisma.product.findMany({
      where: {
        isFeatured: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 8,
    });
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: { category: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const relatedProducts = await this.prisma.product.findMany({
      where: { categoryId: product.categoryId, id: { not: product.id } },
      take: 4,
    });

    return {
      product,
      relatedProducts,
    };
  }

  async remove(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            orderItems: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    if (product._count.orderItems > 0) {
      throw new BadRequestException(
        'Không thể xóa sản phẩm đã có trong đơn hàng',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      // Xóa sản phẩm khỏi giỏ hàng của người dùng (nếu có) trước

      await tx.cartItem.deleteMany({
        where: { productId: id },
      });

      await tx.product.delete({
        where: { id },
      });
    });

    return { message: 'Xóa sản phẩm thành công' };
  }
}
