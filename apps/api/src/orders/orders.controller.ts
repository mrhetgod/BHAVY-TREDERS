import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { AppRole } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PublicFormProtectionService } from '../common/security/public-form-protection.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    role: AppRole;
  };
};

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly formProtection: PublicFormProtectionService,
  ) {}

  @Roles(
    AppRole.REGISTERED_CUSTOMER,
    AppRole.PERMANENT_CUSTOMER,
    AppRole.DEALER_DISTRIBUTOR,
    AppRole.ADMIN,
    AppRole.SUPER_ADMIN,
  )
  @UseGuards(JwtAuthGuard, RolesGuard, MutationOriginGuard)
  @Post()
  createOrder(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.createOrder(request.user, dto);
  }

  @Post('guest')
  async createGuestOrder(@Body() dto: CreateOrderDto, @Req() request: Request) {
    await this.formProtection.verify(
      dto.turnstileToken,
      request.ip,
      'guest-checkout',
    );
    return this.ordersService.createOrder(null, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, MutationOriginGuard)
  @Get()
  getOrders(@Req() request: AuthenticatedRequest) {
    return this.ordersService.getOrdersForUser(request.user);
  }

  @Roles(AppRole.ADMIN, AppRole.SUPER_ADMIN, AppRole.SALES_EXECUTIVE)
  @UseGuards(JwtAuthGuard, RolesGuard, MutationOriginGuard)
  @Patch(':id/status')
  updateOrderStatus(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateOrderStatus(request.user, id, dto.status);
  }
}
