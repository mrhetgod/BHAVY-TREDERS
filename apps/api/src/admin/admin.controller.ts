import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  LeadType,
  NotificationStatus,
  PasskeyResetStatus,
  StockStatus,
} from '@prisma/client';
import { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { AppRole } from '../common/enums/role.enum';
import { AdminIpGuard } from '../common/guards/admin-ip.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { AdminService } from './admin.service';
import {
  BrandPayloadDto,
  CategoryPayloadDto,
  ProductPayloadDto,
  PasskeyResetReviewDto,
  StockAdjustmentDto,
  SupplierPayloadDto,
  UpdateBulkOrderStatusDto,
  UpdateOrderStatusPayloadDto,
  UpdateProductPayloadDto,
} from './dto/admin-catalog.dto';

type AdminRequest = Request & {
  user: {
    userId: string;
    role: AppRole;
  };
};

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, AdminIpGuard, MutationOriginGuard)
@Roles(AppRole.ADMIN, AppRole.SUPER_ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('customers')
  listCustomers(@Query('search') search?: string) {
    return this.adminService.listCustomers(search);
  }

  @Get('products')
  listProducts(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('brandId') brandId?: string,
    @Query('supplierId') supplierId?: string,
    @Query('stockStatus') stockStatus?: StockStatus,
    @Query('isActive') isActive?: string,
  ) {
    return this.adminService.listProducts({
      search,
      categoryId,
      brandId,
      supplierId,
      stockStatus,
      isActive,
    });
  }

  @Get('products/:id')
  getProduct(@Param('id') id: string) {
    return this.adminService.getProduct(id);
  }

  @Post('products')
  createProduct(@Req() request: AdminRequest, @Body() dto: ProductPayloadDto) {
    return this.adminService.createProduct(request.user, dto);
  }

  @Patch('products/:id')
  updateProduct(
    @Req() request: AdminRequest,
    @Param('id') id: string,
    @Body() dto: UpdateProductPayloadDto,
  ) {
    return this.adminService.updateProduct(request.user, id, dto);
  }

  @Delete('products/:id')
  deleteProduct(@Req() request: AdminRequest, @Param('id') id: string) {
    return this.adminService.deleteProduct(request.user, id);
  }

  @Patch('products/:id/stock')
  setStock(
    @Req() request: AdminRequest,
    @Param('id') id: string,
    @Body() dto: StockAdjustmentDto,
  ) {
    return this.adminService.setStock(request.user, id, dto);
  }

  @Get('inventory')
  getInventory() {
    return this.adminService.getInventory();
  }

  @Get('categories')
  listCategories() {
    return this.adminService.listCategories();
  }

  @Post('categories')
  createCategory(
    @Req() request: AdminRequest,
    @Body() dto: CategoryPayloadDto,
  ) {
    return this.adminService.createCategory(request.user, dto);
  }

  @Patch('categories/:id')
  updateCategory(
    @Req() request: AdminRequest,
    @Param('id') id: string,
    @Body() dto: CategoryPayloadDto,
  ) {
    return this.adminService.updateCategory(request.user, id, dto);
  }

  @Delete('categories/:id')
  deleteCategory(@Req() request: AdminRequest, @Param('id') id: string) {
    return this.adminService.deleteCategory(request.user, id);
  }

  @Get('brands')
  listBrands() {
    return this.adminService.listBrands();
  }

  @Post('brands')
  createBrand(@Req() request: AdminRequest, @Body() dto: BrandPayloadDto) {
    return this.adminService.createBrand(request.user, dto);
  }

  @Patch('brands/:id')
  updateBrand(
    @Req() request: AdminRequest,
    @Param('id') id: string,
    @Body() dto: BrandPayloadDto,
  ) {
    return this.adminService.updateBrand(request.user, id, dto);
  }

  @Delete('brands/:id')
  deleteBrand(@Req() request: AdminRequest, @Param('id') id: string) {
    return this.adminService.deleteBrand(request.user, id);
  }

  @Get('suppliers')
  listSuppliers() {
    return this.adminService.listSuppliers();
  }

  @Post('suppliers')
  createSupplier(
    @Req() request: AdminRequest,
    @Body() dto: SupplierPayloadDto,
  ) {
    return this.adminService.createSupplier(request.user, dto);
  }

  @Patch('suppliers/:id')
  updateSupplier(
    @Req() request: AdminRequest,
    @Param('id') id: string,
    @Body() dto: SupplierPayloadDto,
  ) {
    return this.adminService.updateSupplier(request.user, id, dto);
  }

  @Delete('suppliers/:id')
  deleteSupplier(@Req() request: AdminRequest, @Param('id') id: string) {
    return this.adminService.deleteSupplier(request.user, id);
  }

  @Get('orders')
  listOrders() {
    return this.adminService.listOrders();
  }

  @Patch('orders/:id')
  updateOrder(
    @Req() request: AdminRequest,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusPayloadDto,
  ) {
    return this.adminService.updateOrder(request.user, id, dto);
  }

  @Get('payments')
  listPayments() {
    return this.adminService.listPayments();
  }

  @Get('bulk-orders')
  listBulkOrders() {
    return this.adminService.listBulkOrders();
  }

  @Get('leads')
  listLeads(@Query('type') type?: LeadType) {
    return this.adminService.listLeads(type);
  }

  @Get('notify-requests')
  listNotifyRequests() {
    return this.adminService.listNotifyRequests();
  }

  @Get('notifications')
  listNotifications(@Query('status') status?: NotificationStatus) {
    return this.adminService.listNotifications(status);
  }

  @Get('passkey-reset-requests')
  listPasskeyResetRequests(@Query('status') status?: PasskeyResetStatus) {
    return this.adminService.listPasskeyResetRequests(status);
  }

  @Get('security-logs')
  listSecurityLogs() {
    return this.adminService.listSecurityLogs();
  }

  @Post('passkey-reset/approve')
  approvePasskeyReset(
    @Req() request: AdminRequest,
    @Body() dto: PasskeyResetReviewDto,
  ) {
    return this.adminService.approvePasskeyReset(request.user, dto);
  }

  @Post('passkey-reset/reject')
  rejectPasskeyReset(
    @Req() request: AdminRequest,
    @Body() dto: PasskeyResetReviewDto,
  ) {
    return this.adminService.rejectPasskeyReset(request.user, dto);
  }

  @Post('notifications/:id/retry')
  retryNotification(@Param('id') id: string) {
    return this.adminService.retryNotification(id);
  }

  @Patch('bulk-orders/:id/status')
  updateBulkOrder(
    @Req() request: AdminRequest,
    @Param('id') id: string,
    @Body() dto: UpdateBulkOrderStatusDto,
  ) {
    return this.adminService.updateBulkOrder(request.user, id, dto);
  }

  @Get('reports')
  getReports() {
    return this.adminService.getReports();
  }
}
