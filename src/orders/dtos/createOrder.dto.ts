import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaymentMethod } from 'generated/prisma/enums';

export class CreateOrderDto {
  @IsString()
  receiverName!: string;

  @IsString()
  receiverPhone!: string;

  @IsString()
  shipppingAddress!: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsEnum(PaymentMethod, {
    message: 'Phương thức thanh toán không hợp lệ',
  })
  paymentMethod!: PaymentMethod;
}
