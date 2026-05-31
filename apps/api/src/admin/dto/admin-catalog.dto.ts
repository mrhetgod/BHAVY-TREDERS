import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import {
  BulkOrderStatus,
  OrderStatus,
  PaymentStatus,
  StockStatus,
} from '@prisma/client';

export class ProductPayloadDto {
  @IsString()
  name!: string;

  @IsString()
  sku!: string;

  @IsString()
  brandId!: string;

  @IsString()
  categoryId!: string;

  @IsOptional()
  @IsString()
  supplierId?: string;

  @IsOptional()
  @IsString()
  imagePath?: string;

  @IsOptional()
  @IsString()
  dealerPriceNotes?: string;

  @IsString()
  shortDescription!: string;

  @IsString()
  overview!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  moq?: number;

  @IsString()
  unit!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  mrp?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  sellingPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  gstRate?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockQuantity?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  reorderLevel?: number;

  @IsOptional()
  @IsEnum(StockStatus)
  stockStatus?: StockStatus;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isBulkEligible?: boolean;

  @IsOptional()
  tags?: unknown;

  @IsOptional()
  features?: unknown;

  @IsOptional()
  industries?: unknown;

  @IsOptional()
  useCases?: unknown;

  @IsOptional()
  documents?: unknown;

  @IsOptional()
  specifications?: unknown;

  @IsOptional()
  variants?: unknown;
}

export class UpdateProductPayloadDto extends PartialType(ProductPayloadDto) {}

export class StockAdjustmentDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  quantity!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  reorderLevel?: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CategoryPayloadDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsString()
  summary!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class BrandPayloadDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  logoPath?: string;

  @IsOptional()
  categorySlugs?: unknown;

  @IsOptional()
  catalogLinks?: unknown;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class SupplierPayloadDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  contactName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateOrderStatusPayloadDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @IsOptional()
  @IsString()
  paymentMethod?: string;
}

export class UpdateBulkOrderStatusDto {
  @IsEnum(BulkOrderStatus)
  status!: BulkOrderStatus;
}

export class PasskeyResetReviewDto {
  @IsString()
  requestId!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
