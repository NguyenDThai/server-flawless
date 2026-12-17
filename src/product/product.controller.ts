import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from 'src/auth/jwt.guard';
import { CreateProduct } from 'src/product/dtos/create.product.dto';
import { UpdateProduct } from 'src/product/dtos/update.product.dto';
import { ProductService } from 'src/product/product.service';

@Controller('product')
export class ProductController {
  constructor(private productService: ProductService) {}

  @Post('/add')
  @UseInterceptors(FileInterceptor('image'))
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: CreateProduct,
  ) {
    return this.productService.create(body, file);
  }

  @Get()
  allProduct() {
    return this.productService.allProduct();
  }
  // Lấy tất cả sản phẩm có isFeature true để hiển thị sản phẩm mới về
  @Get('/feature')
  featuredProduct() {
    return this.productService.featuredProduct();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productService.findOne(Number(id));
  }

  @Put(':id')
  @UseInterceptors(FileInterceptor('image'))
  updateProduct(
    @Param('id') id: string,
    @Body() body: UpdateProduct,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.productService.update(Number(id), body, file);
  }

  @Get('/detail/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.productService.findBySlug(slug);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Req() req, @Param('id', ParseIntPipe) id: number) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không có quyền xóa sản phẩm');
    }

    return this.productService.remove(id);
  }
}
