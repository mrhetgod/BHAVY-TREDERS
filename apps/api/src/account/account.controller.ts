import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LeadType } from '@prisma/client';
import { Request } from 'express';
import { AppRole } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { AccountService } from './account.service';
import { AccountBulkOrderDto } from './dto/account-bulk-order.dto';
import { AccountInquiryDto } from './dto/account-inquiry.dto';
import { CartItemDto } from './dto/cart-item.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { WishlistItemDto } from './dto/wishlist-item.dto';
import { AddressDefaultDto, AddressDto } from './dto/address.dto';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    role: AppRole;
  };
};

@ApiTags('Account')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, MutationOriginGuard)
@Controller()
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get('account/me')
  getProfile(@Req() request: AuthenticatedRequest) {
    return this.accountService.getProfile(request.user.userId);
  }

  @Patch('account/me')
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.accountService.updateProfile(request.user.userId, dto);
  }

  @Patch('account/me/mobile')
  updateMobile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.accountService.updateProfile(request.user.userId, dto);
  }

  @Get('account/addresses')
  getAddresses(@Req() request: AuthenticatedRequest) {
    return this.accountService.getAddresses(request.user.userId);
  }

  @Post('account/addresses')
  addAddress(@Req() request: AuthenticatedRequest, @Body() dto: AddressDto) {
    return this.accountService.addAddress(request.user.userId, dto);
  }

  @Patch('account/addresses/:id')
  updateAddress(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: AddressDto,
  ) {
    return this.accountService.updateAddress(request.user.userId, id, dto);
  }

  @Patch('account/addresses/:id/default')
  setDefaultAddress(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: AddressDefaultDto,
  ) {
    return this.accountService.setDefaultAddress(request.user.userId, id, dto);
  }

  @Delete('account/addresses/:id')
  deleteAddress(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.accountService.deleteAddress(request.user.userId, id);
  }

  @Get('cart')
  getCart(@Req() request: AuthenticatedRequest) {
    return this.accountService.getCart(request.user.userId);
  }

  @Post('cart')
  addCartItem(@Req() request: AuthenticatedRequest, @Body() dto: CartItemDto) {
    return this.accountService.addCartItem(request.user.userId, dto);
  }

  @Delete('cart')
  clearCart(@Req() request: AuthenticatedRequest) {
    return this.accountService.clearCart(request.user.userId);
  }

  @Delete('cart/:id')
  removeCartItem(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.accountService.removeCartItem(request.user.userId, id);
  }

  @Get('wishlist')
  getWishlist(@Req() request: AuthenticatedRequest) {
    return this.accountService.getWishlist(request.user.userId);
  }

  @Post('wishlist/toggle')
  toggleWishlistItem(
    @Req() request: AuthenticatedRequest,
    @Body() dto: WishlistItemDto,
  ) {
    return this.accountService.toggleWishlistItem(
      request.user.userId,
      dto.productSlug,
    );
  }

  @Get('account/inquiries')
  getInquiries(@Req() request: AuthenticatedRequest) {
    return this.accountService.getInquiries(request.user.userId, LeadType.RFQ);
  }

  @Post('account/inquiries')
  addInquiry(
    @Req() request: AuthenticatedRequest,
    @Body() dto: AccountInquiryDto,
  ) {
    return this.accountService.addInquiry(
      request.user.userId,
      dto,
      LeadType.RFQ,
    );
  }

  @Get('account/bulk-orders')
  getBulkOrders(@Req() request: AuthenticatedRequest) {
    return this.accountService.getBulkOrders(request.user.userId);
  }

  @Post('account/bulk-orders')
  addBulkOrder(
    @Req() request: AuthenticatedRequest,
    @Body() dto: AccountBulkOrderDto,
  ) {
    return this.accountService.addBulkOrder(request.user.userId, dto);
  }
}
