import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PublicBulkOrderDto } from './dto/bulk-order.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { NotifyRequestDto } from './dto/notify-request.dto';
import { PublicService } from './public.service';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import { PublicFormProtectionService } from '../common/security/public-form-protection.service';

type OptionalAuthRequest = Request & { user?: { userId: string } | null };

@ApiTags('Public')
@Controller('public')
export class PublicController {
  constructor(
    private readonly publicService: PublicService,
    private readonly formProtection: PublicFormProtectionService,
  ) {}

  @Get('health')
  getHealth() {
    return this.publicService.getHealth();
  }

  @Get('overview')
  getOverview() {
    return this.publicService.getOverview();
  }

  @Get('categories')
  getCategories() {
    return this.publicService.getCategories();
  }

  @Get('brands')
  getBrands() {
    return this.publicService.getBrands();
  }

  @Get('products')
  getProducts(
    @Query('category') category?: string,
    @Query('brand') brand?: string,
    @Query('tag') tag?: string,
    @Query('search') search?: string,
  ) {
    return this.publicService.getProducts({ category, brand, tag, search });
  }

  @Get('products/:slug')
  getProductBySlug(@Param('slug') slug: string) {
    return this.publicService.getProductBySlug(slug);
  }

  @Get('brands/:slug')
  getBrandBySlug(@Param('slug') slug: string) {
    return this.publicService.getBrandBySlug(slug);
  }

  @Post('leads')
  @UseGuards(OptionalJwtAuthGuard, MutationOriginGuard)
  async createLead(
    @Body() dto: CreateLeadDto,
    @Req() request: OptionalAuthRequest,
  ) {
    await this.formProtection.verify(
      dto.turnstileToken,
      request.ip,
      `lead-${dto.type.toLowerCase()}`,
    );
    return this.publicService.createLead(dto, request.user?.userId);
  }

  @Post('bulk-orders')
  @UseGuards(OptionalJwtAuthGuard, MutationOriginGuard)
  async createBulkOrder(
    @Body() dto: PublicBulkOrderDto,
    @Req() request: OptionalAuthRequest,
  ) {
    await this.formProtection.verify(
      dto.turnstileToken,
      request.ip,
      'bulk-order',
    );
    return this.publicService.createBulkOrder(dto, request.user?.userId);
  }

  @Post('notify-me')
  @UseGuards(OptionalJwtAuthGuard, MutationOriginGuard)
  async createNotifyRequest(
    @Body() dto: NotifyRequestDto,
    @Req() request: OptionalAuthRequest,
  ) {
    await this.formProtection.verify(
      dto.turnstileToken,
      request.ip,
      'notify-me',
    );
    return this.publicService.createNotifyRequest(dto, request.user?.userId);
  }
}
